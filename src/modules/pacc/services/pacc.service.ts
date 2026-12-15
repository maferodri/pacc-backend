import { randomUUID } from 'node:crypto';
import { HttpError } from '../../../shared/http-error';
import { obtenerUnidadPorId } from '../../organizacion/services/unidad.service';
import { obtenerObjetoGastoPorCodigo } from '../../catalogos-gasto/services/objeto-gasto.service';
import {
  actualizarPacc as actualizarPaccRepository,
  buscarEstadoPorDescripcion,
  buscarPaccPorId,
  buscarVersionActiva,
  contarPaccPorUnidad,
  crearPacc as crearPaccRepository,
  crearTransaccion,
  eliminarPacc as eliminarPaccRepository,
  listarPacc as listarPaccRepository,
} from '../repositories/pacc.repository';
import type {
  CrearPacItemInput,
  EnviarPaccInput,
  EnviarPaccResult,
  PacItemDto,
  PacItemInput,
  PaccConRelaciones,
  PaccPaginado,
} from '../types/pacc.types';

const PERIODOS: Record<number, string> = {
  1: 'IPAC',
  2: 'IIPAC',
  3: 'IIIPAC',
};

function periodoATexto(periodo: number | null): string {
  return periodo !== null ? PERIODOS[periodo] ?? '' : '';
}

function textoAPeriodo(periodo: string): number {
  const normalizado = periodo.trim().toUpperCase().replace(/[-_\s]/g, '');
  if (normalizado === 'IPAC' || normalizado === 'IPACC' || normalizado === 'I') return 1;
  if (normalizado === 'IIPAC' || normalizado === 'IIPACC' || normalizado === 'II') return 2;
  if (normalizado === 'IIIPAC' || normalizado === 'IIIPACC' || normalizado === 'III') return 3;

  throw new HttpError(400, `Periodo inválido: "${periodo}"`);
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

function validarItem(input: PacItemInput) {
  const correlativoPoa = String(input.correlativo_poa ?? '').trim();
  if (!correlativoPoa) {
    throw new HttpError(400, 'El correlativo POA es requerido');
  }

  const descripcion = String(input.descripcion ?? '').trim();
  if (!descripcion) {
    throw new HttpError(400, 'La descripción es requerida');
  }

  const objGasto = String(input.obj_gasto ?? '').trim();
  if (!objGasto) {
    throw new HttpError(400, 'El objeto de gasto es requerido');
  }

  const cantidad = Number(input.cantidad);
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    throw new HttpError(400, 'La cantidad debe ser un entero mayor a cero');
  }

  const valorUnitario = Number(input.valor_unitario);
  if (!Number.isFinite(valorUnitario) || valorUnitario < 0) {
    throw new HttpError(400, 'El valor unitario debe ser un monto válido');
  }

  const periodo = textoAPeriodo(String(input.periodo ?? ''));

  const estado = String(input.estado ?? '').trim();
  if (!estado) {
    throw new HttpError(400, 'El estado es requerido');
  }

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

async function resolverCatalogo(input: PacItemInput) {
  const validado = validarItem(input);
  const [objetoGasto, estado] = await Promise.all([
    obtenerObjetoGastoPorCodigo(validado.objGasto),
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
  const pageSize = Math.min(1000, Math.max(1, Math.floor(params.pageSize) || 10));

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
  });

  return toDto(creado);
}

export async function actualizarPacItem(
  paccId: string,
  input: PacItemInput,
): Promise<PacItemDto> {
  const existente = await buscarPaccPorId(paccId);
  if (!existente) throw new HttpError(404, 'Item del PACC no encontrado');

  const { validado, objetoGastoId, estadoId } = await resolverCatalogo(input);

  const actualizado = await actualizarPaccRepository(paccId, {
    objeto_gasto_id: objetoGastoId,
    estado_id: estadoId,
    correlativo_poa: validado.correlativoPoa,
    descripcion: validado.descripcion,
    cantidad: validado.cantidad,
    precio_unitario: validado.valorUnitario,
    precio_total: validado.valorTotal,
    periodo: validado.periodo,
    url_imagen: validado.imagenUrl,
  });

  return toDto(actualizado);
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
