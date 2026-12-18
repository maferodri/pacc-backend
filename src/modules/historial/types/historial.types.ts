export interface MovimientoItemDto {
  objeto_id: string;
  pacc_id: string;
  objeto_gasto_codigo: string;
  objeto_gasto_nombre: string;
  correlativo_poa: string;
  descripcion: string;
  unidad_nombre: string;
  cantidad: number;
  unidad_medida: string;
  precio_unitario: number;
  precio_total: number;
  periodo: string;
  estado: string;
  num_compra: string;
  imagen_url: string;
  monto: number;
}

export interface MovimientoDto {
  id: string;
  fecha: string;
  departamento: string;
  unidades_origen: string[];
  unidades_destino: string[];
  monto_total: number;
  estado: 'Aprobado' | 'Denegado';
  destino_id: string;
  motivo: string;
  usuario: string;
  origenes: MovimientoItemDto[];
  destinos: MovimientoItemDto[];
}

export interface ListarMovimientosParams {
  page: number;
  pageSize: number;
  departamento?: string;
  desde?: string;
  hasta?: string;
  estado?: string;
  search?: string;
}

export interface MovimientosPaginado {
  data: MovimientoDto[];
  pagination: {
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
