export type TipoVersionPacc = 'ORIGINAL' | 'COPIA' | 'RESTAURACION';

/** Versión del PACC tal como la consume `configuracion/historial-versiones`. */
export interface VersionPaccDto {
  id: string;
  versionNumber: number;
  name: string;
  type: TipoVersionPacc;
  reason: string;
  createdBy: string;
  createdAt: string;
  isCurrent: boolean;
  isEditable: boolean;
  /** Versión base/anterior de la que parte esta versión. */
  restoredFromId: string | null;
  year: number | null;
}

export interface CrearVersionInput {
  name?: string;
  reason?: string;
  usuarioId?: string;
}

export interface ListarVersionesParams {
  page: number;
  pageSize: number;
  anio?: string;
}

export interface VersionRow {
  version_id: string;
  version_base_id: string | null;
  nombre: string | null;
  tipo: string | null;
  descripcion: string | null;
  version_activa: boolean | null;
  usuario_registra: string | null;
  fecha_registro: Date | null;
  anio: number | null;
}

export interface VersionPaccPaginado {
  data: VersionPaccDto[];
  pagination: {
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
