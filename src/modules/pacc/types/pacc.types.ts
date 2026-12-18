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

/** Item del PACC consolidado (pantalla de administración). */
export interface PaccConsolidadoDto {
  id: string;
  departamento: string;
  correlativo_poa: string;
  objeto_gasto: string;
  objeto_gasto_codigo: string;
  descripcion: string;
  cantidad: number;
  unidad: string;
  precio_unitario: number;
  precio_total: number;
  periodo: string;
  estado: string;
  num_compra: string;
  imagen_url: string;
  version_id: string;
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

export interface PacConsolidadoInput {
  correlativo_poa: string;
  objeto_gasto_codigo?: string;
  objeto_gasto?: string;
  obj_gasto?: string;
  descripcion: string;
  cantidad: number;
  unidad?: string;
  unidad_medida?: string;
  precio_unitario?: number;
  valor_unitario?: number;
  precio_total?: number;
  valor_total?: number;
  periodo: string;
  estado: string;
  num_compra?: string | number | null;
  numero_compra?: string | number | null;
  imagen_url?: string;
  url_imagen?: string;
  imagenUrl?: string;
  justificacion: string;
}

/** El PUT acepta tanto el payload de jefes como el del consolidado. */
export type PaccActualizarInput = PacItemInput | PacConsolidadoInput;

export interface CrearPacItemInput extends PacItemInput {
  unidad_id: string;
  unidad_medida?: string;
  unidad?: string;
  numero_compra?: string | number | null;
  num_compra?: string | number | null;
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
  objeto_gasto_id: number | null;
  estado_id: number | null;
  correlativo_poa: string | null;
  descripcion: string | null;
  cantidad: number | null;
  unidad_medida: string | null;
  precio_unitario: number | null;
  precio_total: number | null;
  periodo: number | null;
  numero_compra: number | null;
  url_imagen: string | null;
  unidad_id: string | null;
  version_id: string | null;
  Unidad_administrativa: { nombre: string | null } | null;
  objeto_gasto: { codigo: string | null; nombre: string | null } | null;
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

export interface PaccConsolidadoPaginado {
  data: PaccConsolidadoDto[];
  totalPrecio: number;
  pagination: {
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
