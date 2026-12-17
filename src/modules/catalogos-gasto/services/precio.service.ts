import { HttpError } from '../../../shared/http-error';
import {
  actualizarPreciosProductos,
  buscarProductosPorIds,
  listarProductosPrecios,
  listarUnidadesPrecios as listarUnidadesPreciosRepository,
} from '../repositories/precio.repository';
import type {
  ActualizarPreciosInput,
  ActualizarPreciosResult,
  ItemPrecioDto,
  ListarPreciosParams,
  PrecioPaginado,
  ProductoConRelaciones,
} from '../types/precio.types';

function texto(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function validarScope(scope: unknown, requerido: boolean): void {
  const valor = texto(scope).toUpperCase();
  if (!valor) {
    if (requerido) {
      throw new HttpError(400, 'El alcance es requerido');
    }
    return;
  }
  if (valor !== 'GLOBAL') {
    throw new HttpError(
      400,
      'El alcance debe ser GLOBAL (catálogo de precios recomendados)',
    );
  }
}

function validarPrecio(valor: unknown): number {
  const precio = Number(valor);
  if (!Number.isFinite(precio) || precio < 0) {
    throw new HttpError(400, 'El precio debe ser un monto válido');
  }
  if (Math.abs(precio * 100 - Math.round(precio * 100)) > 1e-6) {
    throw new HttpError(400, 'El precio debe tener como máximo 2 decimales');
  }
  return precio;
}

function toDto(producto: ProductoConRelaciones): ItemPrecioDto {
  const unidad =
    producto.Pacc.find((item) => (item.unidad_medida ?? '').trim().length > 0)
      ?.unidad_medida ?? '';

  return {
    id: String(producto.producto_id),
    name: producto.nombre ?? '',
    expenseObjectCode: producto.objeto_gasto?.codigo ?? '',
    expenseObjectName: producto.objeto_gasto?.nombre ?? '',
    unit: unidad,
    currentGlobalPrice: Number(producto.precio_unitario ?? 0),
    origin: 'Catálogo',
    isCommitted: false,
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

export async function listarPrecios(
  params: ListarPreciosParams,
): Promise<PrecioPaginado> {
  validarScope(params.scope, false);

  const page = Math.max(1, Math.floor(params.page) || 1);
  const pageSize = Math.min(
    200,
    Math.max(1, Math.floor(params.pageSize) || 10),
  );

  const { total, items } = await listarProductosPrecios({
    search: params.search?.trim() || undefined,
    group: params.group?.trim() || undefined,
    subgroup: params.subgroup?.trim() || undefined,
    expenseObject: params.expenseObject?.trim() || undefined,
    unit: params.unit?.trim() || undefined,
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  return {
    data: items.map(toDto),
    pagination: paginacion(total, page, pageSize),
  };
}

export async function listarUnidadesPrecios(): Promise<string[]> {
  return listarUnidadesPreciosRepository();
}

export async function actualizarPrecios(
  input: ActualizarPreciosInput,
): Promise<ActualizarPreciosResult> {
  validarScope(input.scope, true);

  if (!Array.isArray(input.changes) || input.changes.length === 0) {
    throw new HttpError(400, 'Debes indicar al menos un cambio de precio');
  }

  const cambios = input.changes.map((cambio) => {
    const idTexto = String(cambio?.itemId ?? '').trim();
    const itemId = Number(idTexto);
    if (!idTexto || !Number.isInteger(itemId) || itemId <= 0) {
      throw new HttpError(400, 'El identificador del producto no es válido');
    }
    return {
      itemId,
      newPrice: validarPrecio(cambio?.newPrice),
    };
  });

  const idsUnicos = [...new Set(cambios.map((cambio) => cambio.itemId))];
  const existentes = await buscarProductosPorIds(idsUnicos);
  const existentesSet = new Set(existentes.map((item) => item.producto_id));
  const faltante = idsUnicos.find((id) => !existentesSet.has(id));
  if (faltante !== undefined) {
    throw new HttpError(404, `Producto no encontrado: ${faltante}`);
  }

  const justificacion = texto(input.justification) || undefined;
  const updated = await actualizarPreciosProductos(cambios, justificacion);

  return { updated };
}
