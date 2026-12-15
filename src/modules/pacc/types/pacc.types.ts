/** Item del PACC tal como lo consume la pantalla de jefes. */
export interface PacItemDto {
  id: string;
  correlativo_poa: string;
  obj_gasto: string;
  descripcion: string;
  cantidad: number;
  valor_unitario: number;
  valor_total: number;
  periodo: string;
  estado: string;
  observaciones: string;
  imagenUrl: string;
}

export interface PacItemInput {
  correlativo_poa: string;
  obj_gasto: string;
  descripcion: string;
  cantidad: number;
  valor_unitario: number;
  valor_total?: number;
  periodo: string;
  estado: string;
  observaciones?: string;
  imagenUrl?: string;
}

export interface CrearPacItemInput extends PacItemInput {
  unidad_id: string;
}

export interface EnviarPaccInput {
  unidad_id: string;
}

export interface EnviarPaccResult {
  count: number;
  transaccion_id: string;
}

export interface PaccConRelaciones {
  pacc_id: string;
  correlativo_poa: string | null;
  descripcion: string | null;
  cantidad: number | null;
  precio_unitario: number | null;
  precio_total: number | null;
  periodo: number | null;
  url_imagen: string | null;
  unidad_id: string | null;
  objeto_gasto: { codigo: string | null } | null;
  estado_pacc_id: { descripcion: string | null } | null;
}

export interface PaccPaginado {
  data: PacItemDto[];
  pagination: {
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
