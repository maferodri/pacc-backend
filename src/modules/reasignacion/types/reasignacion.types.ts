export interface TrasladoOrigenInput {
  paccId: string;
  monto: number | string;
}

export interface TrasladoDestinoItemInput {
  paccId: string;
  monto: number | string;
}

export interface TrasladoDestinoNuevoInput {
  monto: number | string;
  correlativoPoa?: string;
  objetoCodigo?: string;
  descripcion?: string;
  unidadMedida?: string;
  precioUnitario?: number | string;
  periodo?: string;
  estado?: string;
  numCompra?: string | number | null;
  imagenUrl?: string;
}

export interface TrasladoDestinoInput {
  unidadId: string;
  items: TrasladoDestinoItemInput[];
  nuevos?: TrasladoDestinoNuevoInput[];
}

export interface CrearTrasladoInput {
  origenes: TrasladoOrigenInput[];
  destinos: TrasladoDestinoInput[];
  motivo: string;
  usuarioId?: string | null;
}

export interface MovimientoResultadoDto {
  etiqueta: string;
  antes: number;
  despues: number;
}

export interface ResultadoTrasladoDto {
  total: number;
  motivo: string;
  movimientos: MovimientoResultadoDto[];
  destinos: MovimientoResultadoDto[];
}

export interface PaccItemTrasladoRow {
  pacc_id: string;
  unidad_id: string | null;
  version_id: string | null;
  objeto_gasto_id: number | null;
  estado_id: number | null;
  correlativo_poa: string | null;
  descripcion: string | null;
  cantidad: number | null;
  precio_unitario: number | null;
  precio_total: number | null;
  Unidad_administrativa: { nombre: string | null } | null;
  objeto_gasto: { codigo: string | null; nombre: string | null } | null;
  estado_pacc_id: { descripcion: string | null } | null;
}
