export interface UsuarioRegistraDto {
  id: string;
  nombre: string;
  correo: string;
}

/** Estructura tal como la consume la pantalla `sadmin/estructuras`. */
export interface EstructuraDto {
  id: string;
  codigo: string;
  descripcion: string;
  activo: boolean;
  usuarioRegistraId: string;
  usuarioRegistra: UsuarioRegistraDto | null;
  /** Formato "YYYY-MM-DD" */
  fechaRegistro: string;
}

export interface CrearEstructuraInput {
  codigo?: string;
  descripcion?: string;
  activo?: boolean;
}

export interface ActualizarEstructuraInput {
  codigo?: string;
  descripcion?: string;
  activo?: boolean;
}

export interface ListarEstructurasParams {
  page: number;
  pageSize: number;
  search?: string;
  estado?: string;
}

export interface EstructuraConRelaciones {
  estructura_id: string;
  codigo: string | null;
  descripcion: string | null;
  activo: boolean | null;
  usuario_registra: string | null;
  fecha_registro: Date | null;
  Usuarios: {
    usuario_id: string;
    primer_nombre: string | null;
    segundo_nombre: string | null;
    primer_apellido: string | null;
    segundo_apellido: string | null;
    correo: string | null;
  } | null;
}

export interface EstructurasPaginado {
  data: EstructuraDto[];
  pagination: {
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
