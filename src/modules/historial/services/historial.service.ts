import { HttpError } from '../../../shared/http-error';
import {
  buscarTransaccionPorId,
  buscarUsuariosPorIds,
  listarTransacciones,
} from '../repositories/historial.repository';
import type {
  ListarMovimientosParams,
  MovimientoDto,
  MovimientoItemDto,
  MovimientosPaginado,
} from '../types/historial.types';

const ESTADOS = ['Aprobado', 'Denegado'] as const;

type TransaccionConMovimientos = NonNullable<
  Awaited<ReturnType<typeof buscarTransaccionPorId>>
>;

type UsuarioNombre = {
  usuario_id: string;
  primer_nombre: string | null;
  segundo_nombre: string | null;
  primer_apellido: string | null;
  segundo_apellido: string | null;
};

function texto(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function esUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function redondear2(value: number): number {
  return Math.round(value * 100) / 100;
}

function nombreCompleto(usuario: UsuarioNombre): string {
  return [
    usuario.primer_nombre,
    usuario.segundo_nombre,
    usuario.primer_apellido,
    usuario.segundo_apellido,
  ]
    .map((parte) => parte?.trim() ?? '')
    .filter(Boolean)
    .join(' ');
}

function parsearFecha(valor: string | undefined, campo: string): Date | undefined {
  const textoValor = texto(valor);
  if (!textoValor) return undefined;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(textoValor)) {
    throw new HttpError(400, `La fecha "${campo}" no es válida.`);
  }
  const fecha = new Date(`${textoValor}T00:00:00.000Z`);
  if (Number.isNaN(fecha.getTime())) {
    throw new HttpError(400, `La fecha "${campo}" no es válida.`);
  }
  return fecha;
}

function periodoATexto(periodo: number | null | undefined): string {
  if (periodo === 1) return 'IPAC';
  if (periodo === 2) return 'IIPAC';
  if (periodo === 3) return 'IIIPAC';
  return '';
}

function toMovimientoItem(movimiento: {
  movimiento_id: string;
  es_entrada: boolean | null;
  monto: number | null;
  Pacc: {
    pacc_id: string;
    correlativo_poa: string | null;
    descripcion: string | null;
    cantidad: number | null;
    unidad_medida: string | null;
    precio_unitario: number | null;
    precio_total: number | null;
    periodo: number | null;
    numero_compra: number | null;
    url_imagen: string | null;
    Unidad_administrativa: { unidad_id: string; nombre: string | null } | null;
    objeto_gasto: {
      objeto_gasto_id: number;
      codigo: string | null;
      nombre: string | null;
    } | null;
    estado_pacc_id: { descripcion: string | null } | null;
  } | null;
}): MovimientoItemDto {
  const pacc = movimiento.Pacc;
  const objeto = pacc?.objeto_gasto;
  const objetoId =
    objeto?.objeto_gasto_id !== undefined && objeto?.objeto_gasto_id !== null
      ? String(objeto.objeto_gasto_id)
      : (pacc?.pacc_id ?? movimiento.movimiento_id);

  return {
    objeto_id: objetoId,
    pacc_id: pacc?.pacc_id ?? '',
    objeto_gasto_codigo: objeto?.codigo ?? '',
    objeto_gasto_nombre: objeto?.nombre ?? '',
    correlativo_poa: pacc?.correlativo_poa ?? '',
    descripcion: pacc?.descripcion ?? '',
    unidad_nombre: pacc?.Unidad_administrativa?.nombre ?? '',
    cantidad: Number(pacc?.cantidad ?? 0),
    unidad_medida: pacc?.unidad_medida ?? '',
    precio_unitario: redondear2(Number(pacc?.precio_unitario ?? 0)),
    precio_total: redondear2(Number(pacc?.precio_total ?? 0)),
    periodo: periodoATexto(pacc?.periodo),
    estado: pacc?.estado_pacc_id?.descripcion ?? '',
    num_compra:
      pacc?.numero_compra !== null && pacc?.numero_compra !== undefined
        ? String(pacc.numero_compra)
        : '',
    imagen_url: pacc?.url_imagen ?? '',
    monto: redondear2(Number(movimiento.monto ?? 0)),
  };
}

function toDto(
  transaccion: TransaccionConMovimientos,
  usuariosPorId: Map<string, string>,
): MovimientoDto {
  const movimientos = transaccion.movimiento_presupuesto;

  const origenes = movimientos
    .filter((movimiento) => movimiento.es_entrada !== true)
    .map(toMovimientoItem);
  const destinos = movimientos
    .filter((movimiento) => movimiento.es_entrada === true)
    .map(toMovimientoItem);

  const unidadesOrigen = [
    ...new Set(
      origenes
        .map((item) => item.unidad_nombre)
        .filter((nombre) => nombre.length > 0),
    ),
  ];
  const unidadesDestino = [
    ...new Set(
      destinos
        .map((item) => item.unidad_nombre)
        .filter((nombre) => nombre.length > 0),
    ),
  ];
  const unidades = [...new Set([...unidadesOrigen, ...unidadesDestino])];

  const montoTotal = origenes.reduce((acc, item) => acc + item.monto, 0);
  const montoRespaldo = destinos.reduce((acc, item) => acc + item.monto, 0);

  const usuario =
    transaccion.usuario_registra !== null
      ? (usuariosPorId.get(transaccion.usuario_registra) ?? '')
      : 'Sistema';

  return {
    id: transaccion.transaccion_id,
    fecha: transaccion.fecha_registro
      ? transaccion.fecha_registro.toISOString()
      : '',
    departamento: unidades.join(', '),
    unidades_origen: unidadesOrigen,
    unidades_destino: unidadesDestino,
    monto_total: redondear2(origenes.length > 0 ? montoTotal : montoRespaldo),
    estado: 'Aprobado',
    destino_id: destinos[0]?.objeto_id ?? origenes[0]?.objeto_id ?? '',
    motivo: transaccion.justificacion ?? '',
    usuario,
    origenes,
    destinos,
  };
}

function paginacion(total: number, page: number, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return {
    pageNumber: page,
    pageSize,
    totalCount: total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}

async function mapaUsuarios(transacciones: TransaccionConMovimientos[]) {
  const ids = [
    ...new Set(
      transacciones
        .map((transaccion) => transaccion.usuario_registra)
        .filter((id): id is string => id !== null),
    ),
  ];
  const usuarios = await buscarUsuariosPorIds(ids);
  return new Map(
    usuarios.map((usuario) => [
      usuario.usuario_id,
      nombreCompleto(usuario) || usuario.usuario_id,
    ]),
  );
}

export async function listarMovimientos(
  params: ListarMovimientosParams,
): Promise<MovimientosPaginado> {
  const page = Math.max(1, Math.floor(params.page) || 1);
  const pageSize = Math.min(
    200,
    Math.max(1, Math.floor(params.pageSize) || 10),
  );

  const estado = texto(params.estado);
  if (estado && !ESTADOS.includes(estado as (typeof ESTADOS)[number])) {
    throw new HttpError(400, 'El estado del movimiento no es válido.');
  }

  const desde = parsearFecha(params.desde, 'desde');
  const hasta = parsearFecha(params.hasta, 'hasta');
  if (desde && hasta && desde.getTime() > hasta.getTime()) {
    throw new HttpError(
      400,
      'La fecha "desde" no puede ser posterior a la fecha "hasta".',
    );
  }

  if (estado === 'Denegado') {
    return {
      data: [],
      pagination: paginacion(0, page, pageSize),
    };
  }

  const { total, items } = await listarTransacciones({
    departamento: texto(params.departamento) || undefined,
    desde,
    hasta,
    search: texto(params.search) || undefined,
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const usuarios = await mapaUsuarios(items);

  return {
    data: items.map((item) => toDto(item, usuarios)),
    pagination: paginacion(total, page, pageSize),
  };
}

export async function obtenerMovimiento(
  transaccionId: string,
): Promise<MovimientoDto> {
  const id = texto(transaccionId);
  if (!id || !esUuid(id)) {
    throw new HttpError(404, 'Movimiento no encontrado.');
  }

  const transaccion = await buscarTransaccionPorId(id);
  if (!transaccion) {
    throw new HttpError(404, 'Movimiento no encontrado.');
  }

  const usuarios = await mapaUsuarios([transaccion]);
  return toDto(transaccion, usuarios);
}
