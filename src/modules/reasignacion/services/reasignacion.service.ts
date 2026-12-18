import { randomUUID } from 'node:crypto';
import type { Prisma } from '../../../generated/prisma/client';
import { HttpError } from '../../../shared/http-error';
import {
  buscarEstadoPorDescripcion,
  buscarUsuarioPorCorreo,
  buscarUsuarioPorId,
  buscarVersionActiva,
  crearEstadoPacc,
  ejecutarTraslado,
  listarEstadosPacc,
  listarObjetosGastoCatalogo,
  listarPaccPorIds,
  listarUnidadesPorIds,
} from '../repositories/reasignacion.repository';
import type {
  CrearTrasladoInput,
  MovimientoResultadoDto,
  PaccItemTrasladoRow,
  ResultadoTrasladoDto,
} from '../types/reasignacion.types';

const lempiras = new Intl.NumberFormat('es-HN', {
  style: 'currency',
  currency: 'HNL',
  maximumFractionDigits: 2,
});

function esUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function texto(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function redondear2(value: number): number {
  return Math.round(value * 100) / 100;
}

function centavos(value: number): number {
  return Math.round(value * 100);
}

function esMultiploExacto(monto: number, precioUnitario: number): boolean {
  const montoCentavos = centavos(monto);
  const precioCentavos = centavos(precioUnitario);
  return (
    precioCentavos > 0 &&
    montoCentavos > 0 &&
    montoCentavos % precioCentavos === 0
  );
}

function textoAPeriodo(valor: string): number | null {
  const normalizado = valor.trim().toUpperCase().replace(/-/g, '');
  if (normalizado === 'IPAC') return 1;
  if (normalizado === 'IIPAC') return 2;
  if (normalizado === 'IIIPAC') return 3;
  return null;
}

function etiquetaItem(item: PaccItemTrasladoRow): string {
  const poa = item.correlativo_poa?.trim() || '';
  const descripcion = item.descripcion?.trim() || '';
  const partes = [poa, descripcion].filter(Boolean);
  return partes.length > 0 ? partes.join(' — ') : 'Ítem PACC';
}

function etiquetaCuenta(item: PaccItemTrasladoRow): string {
  const codigo = item.objeto_gasto?.codigo?.trim() || '';
  const nombre = item.objeto_gasto?.nombre?.trim() || '';
  const objeto = [codigo, nombre].filter(Boolean).join(' — ');
  const unidad = item.Unidad_administrativa?.nombre?.trim() || '';
  return [unidad, objeto].filter(Boolean).join(' · ') || 'cuenta';
}

function obtenerEstadoPorDescripcionOcrear(
  descripcion: string,
): Promise<{ estado_pacc_id: number; descripcion: string | null }> {
  return buscarEstadoPorDescripcion(descripcion).then(
    (estado) => estado ?? crearEstadoPacc(descripcion),
  );
}

async function resolverUsuarioRegistra(
  referencia: unknown,
): Promise<string | null> {
  const valor = texto(referencia);
  if (!valor) return null;

  if (esUuid(valor)) {
    const porId = await buscarUsuarioPorId(valor);
    if (porId) return porId.usuario_id;
  }

  const porCorreo = await buscarUsuarioPorCorreo(valor);
  return porCorreo?.usuario_id ?? null;
}

type OrigenPreparado = {
  item: PaccItemTrasladoRow;
  monto: number;
  cantidadResultante: number;
  precioTotalResultante: number;
};

type DestinoPreparado = {
  item: PaccItemTrasladoRow;
  monto: number;
  cantidadResultante: number;
  precioTotalResultante: number;
};

type NuevoItemCrudo = {
  monto: number;
  correlativoPoa: string;
  objetoCodigo: string;
  descripcion: string;
  unidadMedida: string;
  precioUnitario: number;
  periodo: string;
  estado: string;
  numCompra: string;
  imagenUrl: string;
};

type NuevoPreparado = {
  paccId: string;
  unidadId: string;
  objetoGastoId: number;
  estadoId: number;
  correlativoPoa: string;
  descripcion: string;
  unidadMedida: string;
  precioUnitario: number;
  periodo: number;
  numeroCompra: number | null;
  imagenUrl: string | null;
  monto: number;
  cantidadResultante: number;
  precioTotalResultante: number;
};

type DatosTraslado = {
  origenesCrudos: { paccId: string; monto: number }[];
  destinosCrudos: {
    unidadId: string;
    items: { paccId: string; monto: number }[];
    nuevos: NuevoItemCrudo[];
  }[];
  motivo: string;
};

function parsearInput(input: CrearTrasladoInput) {
  const body = input as unknown as Record<string, unknown>;
  const errores: string[] = [];

  const motivo = texto(body.motivo);

  const origenesRaw = Array.isArray(body.origenes) ? body.origenes : [];
  const destinosRaw = Array.isArray(body.destinos) ? body.destinos : [];

  const origenes: { paccId: string; monto: number }[] = [];
  for (const raw of origenesRaw) {
    const fila = (raw ?? {}) as Record<string, unknown>;
    const paccId = texto(fila.paccId);
    const monto = Number(fila.monto);
    if (!paccId && !texto(fila.monto)) continue;
    if (!paccId) {
      errores.push('Selecciona un ítem de origen.');
      continue;
    }
    if (!Number.isFinite(monto) || monto <= 0) {
      errores.push('Ingresa un monto mayor a cero para extraer del ítem.');
      continue;
    }
    origenes.push({ paccId, monto });
  }

  const destinos: {
    unidadId: string;
    items: { paccId: string; monto: number }[];
    nuevos: NuevoItemCrudo[];
  }[] = [];

  for (const rawDestino of destinosRaw) {
    const grupo = (rawDestino ?? {}) as Record<string, unknown>;
    const unidadId = texto(grupo.unidadId);
    const itemsRaw = Array.isArray(grupo.items) ? grupo.items : [];
    const nuevosRaw = Array.isArray(grupo.nuevos) ? grupo.nuevos : [];
    const items: { paccId: string; monto: number }[] = [];
    const nuevos: NuevoItemCrudo[] = [];

    for (const rawItem of itemsRaw) {
      const fila = (rawItem ?? {}) as Record<string, unknown>;
      const paccId = texto(fila.paccId);
      const monto = Number(fila.monto);
      if (!paccId && !texto(fila.monto)) continue;
      if (!paccId) {
        errores.push('Selecciona un ítem de destino.');
        continue;
      }
      if (!Number.isFinite(monto) || monto <= 0) {
        errores.push('Ingresa un monto mayor a cero para recibir en el ítem.');
        continue;
      }
      items.push({ paccId, monto });
    }

    for (const rawNuevo of nuevosRaw) {
      const fila = (rawNuevo ?? {}) as Record<string, unknown>;
      const monto = Number(fila.monto);
      if (!Number.isFinite(monto) || monto <= 0) {
        errores.push(
          'Ingresa un monto mayor a cero para recibir en el nuevo ítem.',
        );
        continue;
      }
      nuevos.push({
        monto,
        correlativoPoa: texto(fila.correlativoPoa),
        objetoCodigo: texto(fila.objetoCodigo),
        descripcion: texto(fila.descripcion),
        unidadMedida: texto(fila.unidadMedida),
        precioUnitario: Number(fila.precioUnitario),
        periodo: texto(fila.periodo),
        estado: texto(fila.estado),
        numCompra:
          fila.numCompra === null || fila.numCompra === undefined
            ? ''
            : String(fila.numCompra).trim(),
        imagenUrl: texto(fila.imagenUrl),
      });
    }

    if (!unidadId && items.length === 0 && nuevos.length === 0) continue;
    if (!unidadId) {
      errores.push('Selecciona una unidad administrativa de destino.');
      continue;
    }
    if (items.length === 0 && nuevos.length === 0) continue;
    destinos.push({ unidadId, items, nuevos });
  }

  const datos: DatosTraslado = {
    origenesCrudos: origenes,
    destinosCrudos: destinos,
    motivo,
  };
  return { datos, errores };
}

function validarYConstruir(
  datos: DatosTraslado,
  itemsPorId: Map<string, PaccItemTrasladoRow>,
  versionActivaId: string,
  unidadesValidas: Set<string>,
  objetoIdPorReferencia: Map<string, number>,
  estadoIdPorDescripcion: Map<string, number>,
) {
  const errores: string[] = [];

  if (!datos.motivo) {
    errores.push('El motivo de ajuste es requerido.');
  } else if (datos.motivo.length < 10) {
    errores.push('El motivo de ajuste debe tener al menos 10 caracteres.');
  }

  if (datos.origenesCrudos.length === 0) {
    errores.push('Agrega al menos un ítem de origen.');
  }

  const idsOrigen = datos.origenesCrudos.map((fila) => fila.paccId);
  if (new Set(idsOrigen).size !== idsOrigen.length) {
    errores.push('No puedes seleccionar el mismo ítem de origen más de una vez.');
  }
  const origenSet = new Set(idsOrigen);

  const origenesPreparados: OrigenPreparado[] = [];
  let origenesValidos = datos.origenesCrudos.length > 0;

  for (const fila of datos.origenesCrudos) {
    if (!esUuid(fila.paccId)) {
      errores.push('El ítem de origen seleccionado no es válido.');
      origenesValidos = false;
      continue;
    }

    const item = itemsPorId.get(fila.paccId);
    if (!item || item.version_id !== versionActivaId) {
      errores.push(
        'El ítem de origen seleccionado no existe en la versión activa del PACC.',
      );
      origenesValidos = false;
      continue;
    }

    const etiqueta = etiquetaItem(item);
    const precioUnitario = Number(item.precio_unitario ?? 0);
    const cantidadActual = Number(item.cantidad ?? 0);
    const precioTotalActual = Number(item.precio_total ?? 0);

    if (!Number.isFinite(precioUnitario) || precioUnitario <= 0) {
      errores.push(
        `El ítem ${etiqueta} no tiene un precio unitario válido para recalcular su cantidad.`,
      );
      origenesValidos = false;
      continue;
    }

    if (fila.monto > precioTotalActual + 0.005) {
      errores.push(
        `El monto a extraer de ${etiqueta} supera su saldo comprometido (${lempiras.format(
          precioTotalActual,
        )}).`,
      );
      origenesValidos = false;
      continue;
    }

    if (!esMultiploExacto(fila.monto, precioUnitario)) {
      errores.push(
        `El monto a extraer de ${etiqueta} debe ser un múltiplo exacto de su precio unitario (${lempiras.format(
          precioUnitario,
        )}).`,
      );
      origenesValidos = false;
      continue;
    }

    const unidadesExtraidas =
      centavos(fila.monto) / centavos(precioUnitario);

    const cantidadResultante = Math.max(0, cantidadActual - unidadesExtraidas);
    const precioTotalResultante =
      cantidadResultante === 0
        ? 0
        : redondear2(cantidadResultante * precioUnitario);

    origenesPreparados.push({
      item,
      monto: fila.monto,
      cantidadResultante,
      precioTotalResultante,
    });
  }

  const todosDestinosExistentes = datos.destinosCrudos.flatMap((grupo) =>
    grupo.items.map((item) => ({ ...item, unidadId: grupo.unidadId })),
  );
  const todosNuevos = datos.destinosCrudos.flatMap((grupo) =>
    grupo.nuevos.map((nuevo) => ({ ...nuevo, unidadId: grupo.unidadId })),
  );

  if (todosDestinosExistentes.length + todosNuevos.length === 0) {
    errores.push('Agrega al menos un ítem de destino.');
  }

  const idsDestino = todosDestinosExistentes.map((fila) => fila.paccId);
  if (new Set(idsDestino).size !== idsDestino.length) {
    errores.push('No puedes seleccionar el mismo ítem de destino más de una vez.');
  }

  if (idsDestino.some((id) => origenSet.has(id))) {
    errores.push('El ítem de destino no puede ser uno de los ítems de origen.');
  }

  const destinosPreparados: DestinoPreparado[] = [];
  const nuevosPreparados: NuevoPreparado[] = [];
  let destinosValidos =
    todosDestinosExistentes.length + todosNuevos.length > 0;

  for (const fila of todosDestinosExistentes) {
    if (!esUuid(fila.unidadId)) {
      errores.push('La unidad administrativa de destino no es válida.');
      destinosValidos = false;
      continue;
    }
    if (!esUuid(fila.paccId)) {
      errores.push('El ítem de destino seleccionado no es válido.');
      destinosValidos = false;
      continue;
    }

    const item = itemsPorId.get(fila.paccId);
    if (!item || item.version_id !== versionActivaId) {
      errores.push(
        'El ítem de destino seleccionado no existe en la versión activa del PACC.',
      );
      destinosValidos = false;
      continue;
    }

    if (item.unidad_id !== fila.unidadId) {
      errores.push(
        `El ítem ${etiquetaItem(item)} no pertenece a la unidad administrativa seleccionada.`,
      );
      destinosValidos = false;
      continue;
    }

    const etiqueta = etiquetaItem(item);
    const precioUnitario = Number(item.precio_unitario ?? 0);
    const cantidadActual = Number(item.cantidad ?? 0);

    if (!Number.isFinite(precioUnitario) || precioUnitario <= 0) {
      errores.push(
        `El ítem ${etiqueta} no tiene un precio unitario válido para recalcular su cantidad.`,
      );
      destinosValidos = false;
      continue;
    }

    if (!esMultiploExacto(fila.monto, precioUnitario)) {
      errores.push(
        `El monto a recibir en ${etiqueta} debe ser un múltiplo exacto de su precio unitario (${lempiras.format(
          precioUnitario,
        )}).`,
      );
      destinosValidos = false;
      continue;
    }

    const unidadesRecibidas =
      centavos(fila.monto) / centavos(precioUnitario);
    if (unidadesRecibidas <= 0) {
      destinosValidos = false;
      continue;
    }

    const cantidadResultante = cantidadActual + unidadesRecibidas;
    const precioTotalResultante = redondear2(cantidadResultante * precioUnitario);

    destinosPreparados.push({
      item,
      monto: fila.monto,
      cantidadResultante,
      precioTotalResultante,
    });
  }

  for (const nuevo of todosNuevos) {
    const etiqueta = `${nuevo.correlativoPoa || 'Nuevo ítem'} — ${
      nuevo.descripcion || 'Sin descripción'
    }`;
    let nuevoValido = true;

    const unidadValida = esUuid(nuevo.unidadId) && unidadesValidas.has(nuevo.unidadId);
    if (!unidadValida) {
      errores.push('La unidad administrativa de destino no es válida.');
      nuevoValido = false;
    }

    if (!nuevo.correlativoPoa) {
      errores.push('El correlativo POA es requerido para el nuevo ítem.');
      nuevoValido = false;
    }

    const objetoGastoId = objetoIdPorReferencia.get(nuevo.objetoCodigo);
    if (!nuevo.objetoCodigo || objetoGastoId === undefined) {
      errores.push(
        `El objeto de gasto "${nuevo.objetoCodigo || ''}" no existe en el catálogo.`,
      );
      nuevoValido = false;
    }

    if (!nuevo.descripcion) {
      errores.push('La descripción es requerida para el nuevo ítem.');
      nuevoValido = false;
    }

    if (!nuevo.unidadMedida) {
      errores.push('La unidad de medida es requerida para el nuevo ítem.');
      nuevoValido = false;
    }

    const precioUnitario = Number(nuevo.precioUnitario);
    if (!Number.isFinite(precioUnitario) || precioUnitario <= 0) {
      errores.push(
        `El nuevo ítem ${etiqueta} no tiene un precio unitario válido mayor a cero.`,
      );
      nuevoValido = false;
    }

    const periodo = textoAPeriodo(nuevo.periodo);
    if (periodo === null) {
      errores.push(`El periodo del nuevo ítem ${etiqueta} no es válido.`);
      nuevoValido = false;
    }

    const estadoId = estadoIdPorDescripcion.get(nuevo.estado);
    if (!nuevo.estado || estadoId === undefined) {
      errores.push(
        `El estado "${nuevo.estado || ''}" no existe en el flujo del PACC.`,
      );
      nuevoValido = false;
    }

    let numeroCompra: number | null = null;
    if (nuevo.numCompra.trim()) {
      const numero = Number(nuevo.numCompra);
      if (!Number.isInteger(numero) || numero <= 0) {
        errores.push(
          `El número de compra del nuevo ítem ${etiqueta} debe ser un número entero mayor a cero.`,
        );
        nuevoValido = false;
      } else {
        numeroCompra = numero;
      }
    }

    let cantidadResultante = 0;
    let precioTotalResultante = 0;
    if (Number.isFinite(precioUnitario) && precioUnitario > 0) {
      if (!esMultiploExacto(nuevo.monto, precioUnitario)) {
        errores.push(
          `El monto a recibir en ${etiqueta} debe ser un múltiplo exacto de su precio unitario (${lempiras.format(
            precioUnitario,
          )}).`,
        );
        nuevoValido = false;
      } else {
        cantidadResultante =
          centavos(nuevo.monto) / centavos(precioUnitario);
        if (cantidadResultante <= 0) {
          nuevoValido = false;
        } else {
          precioTotalResultante = redondear2(
            cantidadResultante * precioUnitario,
          );
        }
      }
    }

    if (
      !nuevoValido ||
      objetoGastoId === undefined ||
      periodo === null ||
      estadoId === undefined
    ) {
      destinosValidos = false;
      continue;
    }

    nuevosPreparados.push({
      paccId: randomUUID(),
      unidadId: nuevo.unidadId,
      objetoGastoId,
      estadoId,
      correlativoPoa: nuevo.correlativoPoa,
      descripcion: nuevo.descripcion,
      unidadMedida: nuevo.unidadMedida,
      precioUnitario,
      periodo,
      numeroCompra,
      imagenUrl: nuevo.imagenUrl || null,
      monto: nuevo.monto,
      cantidadResultante,
      precioTotalResultante,
    });
  }

  if (origenesValidos && destinosValidos) {
    const totalExtraido = datos.origenesCrudos.reduce(
      (acc, fila) => acc + fila.monto,
      0,
    );
    const totalRecibido =
      todosDestinosExistentes.reduce((acc, fila) => acc + fila.monto, 0) +
      todosNuevos.reduce((acc, fila) => acc + fila.monto, 0);

    if (centavos(totalExtraido) !== centavos(totalRecibido)) {
      errores.push(
        `El total recibido (${lempiras.format(
          totalRecibido,
        )}) debe ser igual al total extraído (${lempiras.format(
          totalExtraido,
        )}).`,
      );
    }
  }

  return {
    errores,
    origenesPreparados,
    destinosPreparados,
    nuevosPreparados,
  };
}

export async function crearTraslado(
  input: CrearTrasladoInput,
): Promise<ResultadoTrasladoDto> {
  const { datos, errores: erroresParseo } = parsearInput(input);

  const body = input as unknown as Record<string, unknown>;
  const usuarioRegistra = await resolverUsuarioRegistra(
    body.usuarioId ?? body.usuario_id,
  );

  const version = await buscarVersionActiva();
  if (!version) {
    throw new HttpError(400, 'No hay una versión activa del PACC.');
  }

  const paccIds = [
    ...datos.origenesCrudos.map((fila) => fila.paccId),
    ...datos.destinosCrudos.flatMap((grupo) =>
      grupo.items.map((item) => item.paccId),
    ),
  ].filter((id) => esUuid(id));

  const unidadIds = [
    ...new Set(
      datos.destinosCrudos
        .map((grupo) => grupo.unidadId)
        .filter((id) => esUuid(id)),
    ),
  ];

  const [items, unidades, objetosGasto, estados] = await Promise.all([
    listarPaccPorIds([...new Set(paccIds)]),
    listarUnidadesPorIds(unidadIds),
    listarObjetosGastoCatalogo(),
    listarEstadosPacc(),
  ]);

  const itemsPorId = new Map(items.map((item) => [item.pacc_id, item]));
  const unidadesValidas = new Set(unidades.map((unidad) => unidad.unidad_id));
  const objetoIdPorReferencia = new Map<string, number>();
  for (const objeto of objetosGasto) {
    if (objeto.codigo) objetoIdPorReferencia.set(objeto.codigo, objeto.objeto_gasto_id);
    if (objeto.nombre) objetoIdPorReferencia.set(objeto.nombre, objeto.objeto_gasto_id);
  }
  const estadoIdPorDescripcion = new Map<string, number>();
  for (const estado of estados) {
    if (estado.descripcion) {
      estadoIdPorDescripcion.set(estado.descripcion.trim(), estado.estado_pacc_id);
    }
  }

  const {
    errores,
    origenesPreparados,
    destinosPreparados,
    nuevosPreparados,
  } = validarYConstruir(
    datos,
    itemsPorId,
    version.version_id,
    unidadesValidas,
    objetoIdPorReferencia,
    estadoIdPorDescripcion,
  );

  const todosErrores = [...erroresParseo, ...errores];
  if (todosErrores.length > 0) {
    throw new HttpError(400, todosErrores.join('\n'));
  }

  const estadoCancelado = await obtenerEstadoPorDescripcionOcrear('Cancelado');
  const estadoPlanificado = await obtenerEstadoPorDescripcionOcrear('Planificado');

  const transaccionId = randomUUID();
  const fechaRegistro = new Date();

  const actualizaciones = [
    ...origenesPreparados.map((origen) => {
      const cancelado = origen.cantidadResultante === 0;
      const estadoId = cancelado
        ? estadoCancelado.estado_pacc_id
        : (origen.item.estado_id ?? estadoPlanificado.estado_pacc_id);
      return {
        pacc_id: origen.item.pacc_id,
        cantidad: origen.cantidadResultante,
        precio_total: origen.precioTotalResultante,
        estado_id: estadoId,
      };
    }),
    ...destinosPreparados.map((destino) => {
      const estabaCancelado =
        destino.item.estado_pacc_id?.descripcion === 'Cancelado';
      const estadoId = estabaCancelado
        ? estadoPlanificado.estado_pacc_id
        : (destino.item.estado_id ?? estadoPlanificado.estado_pacc_id);
      return {
        pacc_id: destino.item.pacc_id,
        cantidad: destino.cantidadResultante,
        precio_total: destino.precioTotalResultante,
        estado_id: estadoId,
      };
    }),
  ];

  const nuevosPacc: Prisma.PaccCreateManyInput[] = nuevosPreparados.map(
    (nuevo) => ({
      pacc_id: nuevo.paccId,
      unidad_id: nuevo.unidadId,
      version_id: version.version_id,
      objeto_gasto_id: nuevo.objetoGastoId,
      estado_id: nuevo.estadoId,
      correlativo_poa: nuevo.correlativoPoa,
      descripcion: nuevo.descripcion,
      cantidad: nuevo.cantidadResultante,
      unidad_medida: nuevo.unidadMedida,
      precio_unitario: nuevo.precioUnitario,
      precio_total: nuevo.precioTotalResultante,
      periodo: nuevo.periodo,
      numero_compra: nuevo.numeroCompra,
      url_imagen: nuevo.imagenUrl,
      usuario_registra: usuarioRegistra,
      fecha_registro: fechaRegistro,
    }),
  );

  // Justificación automática del sistema: una transacción por traslado que
  // agrupa todos los movimientos de ítems con la justificación ingresada.
  const movimientos = [
    ...origenesPreparados.map((origen) => ({
      movimiento_id: randomUUID(),
      transaccion_id: transaccionId,
      pacc_id: origen.item.pacc_id,
      es_entrada: false,
      monto: redondear2(origen.monto),
      usuario_registra: usuarioRegistra,
      fecha_registro: fechaRegistro,
    })),
    ...destinosPreparados.map((destino) => ({
      movimiento_id: randomUUID(),
      transaccion_id: transaccionId,
      pacc_id: destino.item.pacc_id,
      es_entrada: true,
      monto: redondear2(destino.monto),
      usuario_registra: usuarioRegistra,
      fecha_registro: fechaRegistro,
    })),
    ...nuevosPreparados.map((nuevo) => ({
      movimiento_id: randomUUID(),
      transaccion_id: transaccionId,
      pacc_id: nuevo.paccId,
      es_entrada: true,
      monto: redondear2(nuevo.monto),
      usuario_registra: usuarioRegistra,
      fecha_registro: fechaRegistro,
    })),
  ];

  await ejecutarTraslado({
    transaccion: {
      transaccion_id: transaccionId,
      version_base_id: version.version_id,
      justificacion: datos.motivo,
      usuario_registra: usuarioRegistra,
    },
    actualizaciones,
    nuevosPacc,
    movimientos,
  });

  const movimientosResultado: MovimientoResultadoDto[] = origenesPreparados.map(
    (origen) => ({
      etiqueta: `${etiquetaItem(origen.item)} (${etiquetaCuenta(origen.item)})`,
      antes: redondear2(Number(origen.item.precio_total ?? 0)),
      despues: origen.precioTotalResultante,
    }),
  );

  const destinosResultado: MovimientoResultadoDto[] = [
    ...destinosPreparados.map((destino) => ({
      etiqueta: `${etiquetaItem(destino.item)} (${etiquetaCuenta(destino.item)})`,
      antes: redondear2(Number(destino.item.precio_total ?? 0)),
      despues: destino.precioTotalResultante,
    })),
    ...nuevosPreparados.map((nuevo) => ({
      etiqueta: `${nuevo.correlativoPoa} — ${nuevo.descripcion}`,
      antes: 0,
      despues: nuevo.precioTotalResultante,
    })),
  ];

  const total = redondear2(
    origenesPreparados.reduce((acc, origen) => acc + origen.monto, 0),
  );

  return {
    total,
    motivo: datos.motivo,
    movimientos: movimientosResultado,
    destinos: destinosResultado,
  };
}
