import { randomUUID } from 'node:crypto';
import { HttpError } from '../../../shared/http-error';
import { obtenerUnidadPorId } from '../../organizacion/services/unidad.service';
import { obtenerObjetoGastoPorReferencia } from '../../catalogos-gasto/services/objeto-gasto.service';
import {
  actualizarPacc as actualizarPaccRepository,
  buscarEstadoPorDescripcion,
  buscarPaccPorId,
  buscarVersionActiva,
  buscarVersionPorId,
  contarPaccPorUnidad,
  crearPacc as crearPaccRepository,
  crearTransaccion,
  eliminarPacc as eliminarPaccRepository,
  listarPacc as listarPaccRepository,
  listarPaccConsolidado as listarPaccConsolidadoRepository,
} from '../repositories/pacc.repository';
import type {
  CrearPacItemInput,
  EnviarPaccInput,
  EnviarPaccResult,
  PacItemDto,
  PacItemInput,
  PaccActualizarInput,
  PaccConRelaciones,
  PaccConsolidadoDto,
  PaccConsolidadoPaginado,
  PaccPaginado,
} from '../types/pacc.types';

const PERIODOS: Record<number, string> = {
  1: 'IPAC',
  2: 'IIPAC',
  3: 'IIIPAC',
};

function esUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function periodoATexto(periodo: number | null): string {
  return periodo !== null ? PERIODOS[periodo] ?? '' : '';
}

function textoAPeriodo(periodo: string): number {
  const normalizado = periodo.trim().toUpperCase().replace(/[-_\s]/g, '');
  if (normalizado === 'IPAC' || normalizado === 'IPACC' || normalizado === 'I')
    return 1;
  if (normalizado === 'IIPAC' || normalizado === 'IIPACC' || normalizado === 'II')
    return 2;
  if (
    normalizado === 'IIIPAC' ||
    normalizado === 'IIIPACC' ||
    normalizado === 'III'
  )
    return 3;

  throw new HttpError(400, `Periodo inválido: "${periodo}"`);
}

function validarCorrelativo(valor: unknown): string {
  const correlativo = String(valor ?? '').trim();
  if (!correlativo) {
    throw new HttpError(400, 'El correlativo POA es requerido');
  }
  return correlativo;
}

function validarDescripcion(valor: unknown): string {
  const descripcion = String(valor ?? '').trim();
  if (!descripcion) {
    throw new HttpError(400, 'La descripción es requerida');
  }
  return descripcion;
}

function validarCantidad(valor: unknown): number {
  const cantidad = Number(valor);
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    throw new HttpError(400, 'La cantidad debe ser un entero mayor a cero');
  }
  return cantidad;
}

function validarPrecioUnitario(valor: unknown): number {
  const precio = Number(valor);
  if (!Number.isFinite(precio) || precio < 0) {
    throw new HttpError(400, 'El valor unitario debe ser un monto válido');
  }
  if (Math.abs(precio * 100 - Math.round(precio * 100)) > 1e-6) {
    throw new HttpError(
      400,
      'El valor unitario debe tener como máximo 2 decimales',
    );
  }
  return precio;
}

function validarEstado(valor: unknown): string {
  const estado = String(valor ?? '').trim();
  if (!estado) {
    throw new HttpError(400, 'El estado es requerido');
  }
  return estado;
}

function toDto(item: PaccConRelaciones): PacItemDto {
  return {
    id: item.pacc_id,
    correlativo_poa: item.correlativo_poa ?? '',
    obj_gasto: item.objeto_gasto?.codigo ?? '',
    descripcion: item.descripcion ?? '',
    cantidad: item.cantidad ?? 0,
    valor_unitario: Number(item.precio_unitario ?? 0),
    valor_total: Number(item.precio_total ?? 0),
    periodo: periodoATexto(item.periodo),
    estado: item.estado_pacc_id?.descripcion ?? '',
    observaciones: '',
    imagenUrl: item.url_imagen ?? '',
  };
}

function toConsolidadoDto(item: PaccConRelaciones): PaccConsolidadoDto {
  return {
    id: item.pacc_id,
    departamento: item.Unidad_administrativa?.nombre ?? '',
    correlativo_poa: item.correlativo_poa ?? '',
    objeto_gasto: item.objeto_gasto?.nombre ?? '',
    objeto_gasto_codigo: item.objeto_gasto?.codigo ?? '',
    descripcion: item.descripcion ?? '',
    cantidad: item.cantidad ?? 0,
    unidad: item.unidad_medida ?? '',
    precio_unitario: Number(item.precio_unitario ?? 0),
    precio_total: Number(item.precio_total ?? 0),
    periodo: periodoATexto(item.periodo),
    estado: item.estado_pacc_id?.descripcion ?? '',
    num_compra:
      item.numero_compra !== null && item.numero_compra !== undefined
        ? String(item.numero_compra)
        : '',
    imagen_url: item.url_imagen ?? '',
    version_id: item.version_id ?? '',
  };
}

function validarItem(input: PacItemInput) {
  const correlativoPoa = validarCorrelativo(input.correlativo_poa);
  const descripcion = validarDescripcion(input.descripcion);

  const objGasto = String(input.obj_gasto ?? '').trim();
  if (!objGasto) {
    throw new HttpError(400, 'El objeto de gasto es requerido');
  }

  const cantidad = validarCantidad(input.cantidad);
  const valorUnitario = validarPrecioUnitario(input.valor_unitario);
  const periodo = textoAPeriodo(String(input.periodo ?? ''));
  const estado = validarEstado(input.estado);

  const imagenUrl =
    typeof input.imagenUrl === 'string' ? input.imagenUrl.trim() : '';

  return {
    correlativoPoa,
    descripcion,
    objGasto,
    cantidad,
    valorUnitario,
    valorTotal: Math.round(cantidad * valorUnitario * 100) / 100,
    periodo,
    estado,
    imagenUrl: imagenUrl || null,
  };
}

function validarActualizacion(input: PaccActualizarInput) {
  const body = input as unknown as Record<string, unknown>;
  const esConsolidado = [
    'objeto_gasto_codigo',
    'precio_unitario',
    'unidad',
    'unidad_medida',
    'num_compra',
    'numero_compra',
    'imagen_url',
    'justificacion',
  ].some((clave) => clave in body);

  const correlativoPoa = validarCorrelativo(body.correlativo_poa);
  const descripcion = validarDescripcion(body.descripcion);

  const objetoReferencia = String(
    body.objeto_gasto_codigo ?? body.obj_gasto ?? body.objeto_gasto ?? '',
  ).trim();
  if (!objetoReferencia) {
    throw new HttpError(400, 'El objeto de gasto es requerido');
  }

  const cantidad = validarCantidad(body.cantidad);
  const valorUnitario = validarPrecioUnitario(
    body.precio_unitario ?? body.valor_unitario,
  );
  const periodo = textoAPeriodo(String(body.periodo ?? ''));
  const estado = validarEstado(body.estado);

  let unidadMedida: string | undefined;
  if ('unidad_medida' in body || 'unidad' in body) {
    const raw = body.unidad_medida ?? body.unidad;
    const unidad = typeof raw === 'string' ? raw.trim() : '';
    if (!unidad) {
      throw new HttpError(400, 'La unidad de medida es requerida');
    }
    unidadMedida = unidad;
  }

  let numeroCompra: number | null | undefined;
  if ('numero_compra' in body || 'num_compra' in body) {
    const raw = body.numero_compra ?? body.num_compra;
    if (
      raw === null ||
      raw === undefined ||
      (typeof raw === 'string' && raw.trim() === '')
    ) {
      numeroCompra = null;
    } else {
      const numero = Number(raw);
      if (!Number.isInteger(numero) || numero <= 0) {
        throw new HttpError(
          400,
          'El número de compra debe ser un número entero mayor a cero',
        );
      }
      numeroCompra = numero;
    }
  }

  let urlImagen: string | null | undefined;
  if ('url_imagen' in body || 'imagen_url' in body || 'imagenUrl' in body) {
    const raw = body.url_imagen ?? body.imagen_url ?? body.imagenUrl;
    urlImagen = typeof raw === 'string' && raw.trim() ? raw.trim() : null;
  }

  let justificacion: string | undefined;
  if (esConsolidado) {
    const texto =
      typeof body.justificacion === 'string' ? body.justificacion.trim() : '';
    if (texto.length > 300) {
      throw new HttpError(
        400,
        'La justificación no puede superar los 300 caracteres',
      );
    }
    justificacion = texto;
  }

  return {
    esConsolidado,
    correlativoPoa,
    descripcion,
    objetoReferencia,
    cantidad,
    valorUnitario,
    valorTotal: Math.round(cantidad * valorUnitario * 100) / 100,
    periodo,
    estado,
    unidadMedida,
    numeroCompra,
    urlImagen,
    justificacion,
  };
}

async function resolverCatalogo(input: PacItemInput) {
  const validado = validarItem(input);
  const [objetoGasto, estado] = await Promise.all([
    obtenerObjetoGastoPorReferencia(validado.objGasto),
    buscarEstadoPorDescripcion(validado.estado),
  ]);

  if (!estado) {
    throw new HttpError(
      400,
      `El estado "${validado.estado}" no existe en el flujo del PACC`,
    );
  }

  return {
    validado,
    objetoGastoId: objetoGasto.objeto_gasto_id,
    estadoId: estado.estado_pacc_id,
  };
}

export async function listarPacItems(params: {
  unidadId?: string;
  page: number;
  pageSize: number;
}): Promise<PaccPaginado> {
  const page = Math.max(1, Math.floor(params.page) || 1);
  const pageSize = Math.min(
    1000,
    Math.max(1, Math.floor(params.pageSize) || 10),
  );

  const version = await buscarVersionActiva();
  const { total, items } = await listarPaccRepository({
    unidadId: params.unidadId,
    versionId: version?.version_id,
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    data: items.map(toDto),
    pagination: {
      pageNumber: page,
      pageSize,
      totalCount: total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

export async function listarPaccConsolidado(params: {
  page: number;
  pageSize: number;
  search?: string;
  departamento?: string;
  objetoGasto?: string;
  periodo?: string;
  estado?: string;
  correlativoPoa?: string;
  versionId?: string;
}): Promise<PaccConsolidadoPaginado> {
  const page = Math.max(1, Math.floor(params.page) || 1);
  const pageSize = Math.min(
    200,
    Math.max(1, Math.floor(params.pageSize) || 10),
  );

  let versionId: string;
  const versionSolicitada = params.versionId?.trim();
  if (versionSolicitada) {
    if (!esUuid(versionSolicitada)) {
      throw new HttpError(400, 'El identificador de versión no es válido');
    }
    const version = await buscarVersionPorId(versionSolicitada);
    if (!version) {
      throw new HttpError(404, 'Versión no encontrada');
    }
    versionId = version.version_id;
  } else {
    const activa = await buscarVersionActiva();
    if (!activa) {
      throw new HttpError(400, 'No hay una versión activa del PACC');
    }
    versionId = activa.version_id;
  }

  const periodoTexto = params.periodo?.trim();
  const periodo = periodoTexto ? textoAPeriodo(periodoTexto) : undefined;

  const { total, totalPrecio, items } = await listarPaccConsolidadoRepository({
    versionId,
    search: params.search?.trim() || undefined,
    departamento: params.departamento?.trim() || undefined,
    objetoGasto: params.objetoGasto?.trim() || undefined,
    periodo,
    estado: params.estado?.trim() || undefined,
    correlativoPoa: params.correlativoPoa?.trim() || undefined,
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    data: items.map(toConsolidadoDto),
    totalPrecio,
    pagination: {
      pageNumber: page,
      pageSize,
      totalCount: total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

export async function obtenerPacItem(paccId: string): Promise<PacItemDto> {
  const item = await buscarPaccPorId(paccId);
  if (!item) throw new HttpError(404, 'Item del PACC no encontrado');
  return toDto(item);
}

export async function crearPacItem(
  input: CrearPacItemInput,
): Promise<PacItemDto> {
  const unidadId = String(input.unidad_id ?? '').trim();
  if (!unidadId) {
    throw new HttpError(400, 'La unidad administrativa es requerida');
  }

  await obtenerUnidadPorId(unidadId);

  const version = await buscarVersionActiva();
  if (!version) {
    throw new HttpError(400, 'No hay una versión activa del PACC');
  }

  const { validado, objetoGastoId, estadoId } = await resolverCatalogo(input);

  const body = input as unknown as Record<string, unknown>;
  const unidadRaw = body.unidad_medida ?? body.unidad;
  const unidadMedida =
    typeof unidadRaw === 'string' && unidadRaw.trim()
      ? unidadRaw.trim()
      : null;

  let numeroCompra: number | null = null;
  const compraRaw = body.numero_compra ?? body.num_compra;
  if (
    compraRaw !== null &&
    compraRaw !== undefined &&
    !(typeof compraRaw === 'string' && compraRaw.trim() === '')
  ) {
    const numero = Number(compraRaw);
    if (!Number.isInteger(numero) || numero <= 0) {
      throw new HttpError(
        400,
        'El número de compra debe ser un número entero mayor a cero',
      );
    }
    numeroCompra = numero;
  }

  const creado = await crearPaccRepository({
    pacc_id: randomUUID(),
    unidad_id: unidadId,
    version_id: version.version_id,
    objeto_gasto_id: objetoGastoId,
    estado_id: estadoId,
    correlativo_poa: validado.correlativoPoa,
    descripcion: validado.descripcion,
    cantidad: validado.cantidad,
    precio_unitario: validado.valorUnitario,
    precio_total: validado.valorTotal,
    periodo: validado.periodo,
    url_imagen: validado.imagenUrl,
    unidad_medida: unidadMedida,
    numero_compra: numeroCompra,
  });

  return toDto(creado);
}

function centavos(valor: number | null | undefined): number {
  return Math.round(Number(valor ?? 0) * 100);
}

function mismoTexto(
  a: string | null | undefined,
  b: string | null | undefined,
): boolean {
  return (a ?? '').trim() === (b ?? '').trim();
}

function esSoloCambioEstado(
  existente: PaccConRelaciones,
  validado: ReturnType<typeof validarActualizacion>,
  objetoGastoId: number,
  estadoId: number,
  numeroCompra: number | null,
): boolean {
  if ((existente.estado_id ?? null) === estadoId) return false;
  if (!mismoTexto(validado.correlativoPoa, existente.correlativo_poa))
    return false;
  if (objetoGastoId !== (existente.objeto_gasto_id ?? null)) return false;
  if (!mismoTexto(validado.descripcion, existente.descripcion)) return false;
  if (validado.cantidad !== (existente.cantidad ?? 0)) return false;
  if (
    validado.unidadMedida !== undefined &&
    !mismoTexto(validado.unidadMedida, existente.unidad_medida)
  ) {
    return false;
  }
  if (centavos(validado.valorUnitario) !== centavos(existente.precio_unitario))
    return false;
  if (centavos(validado.valorTotal) !== centavos(existente.precio_total))
    return false;
  if (validado.periodo !== (existente.periodo ?? null)) return false;

  // Al pasar a Comprado, registrar el número de compra es parte del cambio.
  if (
    validado.estado !== 'Comprado' &&
    numeroCompra !== (existente.numero_compra ?? null)
  ) {
    return false;
  }

  if (
    validado.urlImagen !== undefined &&
    !mismoTexto(validado.urlImagen, existente.url_imagen)
  ) {
    return false;
  }

  return true;
}

export async function actualizarPacItem(
  paccId: string,
  input: PaccActualizarInput,
): Promise<PacItemDto | PaccConsolidadoDto> {
  const existente = await buscarPaccPorId(paccId);
  if (!existente) throw new HttpError(404, 'Item del PACC no encontrado');

  const validado = validarActualizacion(input);
  const [objetoGasto, estado] = await Promise.all([
    obtenerObjetoGastoPorReferencia(validado.objetoReferencia),
    buscarEstadoPorDescripcion(validado.estado),
  ]);

  if (!estado) {
    throw new HttpError(
      400,
      `El estado "${validado.estado}" no existe en el flujo del PACC`,
    );
  }

  let justificacion = validado.justificacion;
  const numeroCompraEfectivo =
    validado.numeroCompra !== undefined
      ? validado.numeroCompra
      : (existente.numero_compra ?? null);

  if (validado.esConsolidado) {
    if (
      estado.descripcion === 'Comprado' &&
      (numeroCompraEfectivo === null || numeroCompraEfectivo === undefined)
    ) {
      throw new HttpError(
        400,
        'El número de compra es obligatorio cuando el estado es Comprado',
      );
    }

    const soloEstado = esSoloCambioEstado(
      existente,
      validado,
      objetoGasto.objeto_gasto_id,
      estado.estado_pacc_id,
      numeroCompraEfectivo,
    );
    const textoJustificacion = (justificacion ?? '').trim();

    if (!soloEstado) {
      if (!textoJustificacion) {
        throw new HttpError(400, 'La justificación es requerida');
      }
      if (textoJustificacion.length < 10) {
        throw new HttpError(
          400,
          'La justificación debe tener al menos 10 caracteres',
        );
      }
    } else if (textoJustificacion && textoJustificacion.length < 10) {
      throw new HttpError(
        400,
        'La justificación debe tener al menos 10 caracteres',
      );
    }

    justificacion = textoJustificacion || undefined;
  }

  const actualizado = await actualizarPaccRepository(
    paccId,
    {
      objeto_gasto_id: objetoGasto.objeto_gasto_id,
      estado_id: estado.estado_pacc_id,
      correlativo_poa: validado.correlativoPoa,
      descripcion: validado.descripcion,
      cantidad: validado.cantidad,
      precio_unitario: validado.valorUnitario,
      precio_total: validado.valorTotal,
      periodo: validado.periodo,
      ...(validado.urlImagen !== undefined
        ? { url_imagen: validado.urlImagen }
        : {}),
      ...(validado.unidadMedida !== undefined
        ? { unidad_medida: validado.unidadMedida }
        : {}),
      ...(validado.numeroCompra !== undefined
        ? { numero_compra: validado.numeroCompra }
        : {}),
    },
    justificacion
      ? {
          transaccion_id: randomUUID(),
          version_base_id: existente.version_id,
          justificacion,
        }
      : undefined,
  );

  return validado.esConsolidado
    ? toConsolidadoDto(actualizado)
    : toDto(actualizado);
}

export async function eliminarPacItem(paccId: string): Promise<void> {
  const existente = await buscarPaccPorId(paccId);
  if (!existente) throw new HttpError(404, 'Item del PACC no encontrado');
  await eliminarPaccRepository(paccId);
}

export async function enviarPacc(
  input: EnviarPaccInput,
): Promise<EnviarPaccResult> {
  const unidadId = String(input.unidad_id ?? '').trim();
  if (!unidadId) {
    throw new HttpError(400, 'La unidad administrativa es requerida');
  }

  const unidad = await obtenerUnidadPorId(unidadId);
  const version = await buscarVersionActiva();

  const count = await contarPaccPorUnidad(unidadId, version?.version_id);
  if (count === 0) {
    throw new HttpError(400, 'No hay items del PACC para enviar');
  }

  const transaccion = await crearTransaccion({
    transaccion_id: randomUUID(),
    version_base_id: version?.version_id ?? null,
    justificacion: `Envío del PACC de la unidad ${unidad.nombre}`,
  });

  return { count, transaccion_id: transaccion.transaccion_id };
}
