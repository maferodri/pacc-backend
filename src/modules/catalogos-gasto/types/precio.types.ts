export type PrecioScope = 'GLOBAL';

export interface ItemPrecioDto {
  id: string;
  name: string;
  expenseObjectCode: string;
  expenseObjectName: string;
  unit: string;
  currentGlobalPrice: number;
  origin: string;
  isCommitted: boolean;
}

export interface ListarPreciosParams {
  scope?: string;
  page: number;
  pageSize: number;
  search?: string;
  group?: string;
  subgroup?: string;
  expenseObject?: string;
  unit?: string;
  status?: string;
}

export interface CambioPrecioInput {
  itemId: string | number;
  newPrice: number | string;
}

export interface ActualizarPreciosInput {
  scope?: string;
  changes?: CambioPrecioInput[];
  justification?: string;
}

export interface ActualizarPreciosResult {
  updated: number;
}

export interface PrecioPaginado {
  data: ItemPrecioDto[];
  pagination: {
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface ProductoConRelaciones {
  producto_id: number;
  nombre: string | null;
  precio_unitario: number | null;
  objeto_gasto: { codigo: string | null; nombre: string | null } | null;
  Pacc: { unidad_medida: string | null }[];
}
