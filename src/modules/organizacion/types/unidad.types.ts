/** Unidad activa para selectores (pantalla de jefes y formulario de usuarios). */
export interface UnidadAdministrativaDto {
  unidad_id: string;
  nombre: string;
  descripcion: string;
  techo_presupuesto: number | null;
  fecha_pacc: string | null;
  activo: boolean;
}

export interface UsuarioUnidadDto {
  id: string;
  nombre: string;
  correo: string;
}

/** Unidad tal como la consume la pantalla `sadmin/unidades`. */
export interface UnidadAdminDto {
  id: string;
  nombre: string;
  descripcion: string;
  estructuraId: string;
  estructuraCodigo: string;
  techoPresupuesto: number;
  /** Formato "YYYY-MM-DD" */
  fechaPacc: string;
  activa: boolean;
  usuarios: UsuarioUnidadDto[];
}

export interface UnidadInput {
  nombre?: string;
  descripcion?: string;
  estructuraId?: string;
  techoPresupuesto?: number | string;
  fechaPacc?: string;
  activa?: boolean;
  usuarioIds?: string[];
}

export interface ListarUnidadesParams {
  page: number;
  pageSize: number;
  search?: string;
  estado?: string;
}

export interface UnidadConRelaciones {
  unidad_id: string;
  estructura_id: string | null;
  nombre: string | null;
  descripcion: string | null;
  techo_presupuesto: number | null;
  fecha_pacc: Date | null;
  activo: boolean | null;
  Estructura: {
    estructura_id: string;
    codigo: string | null;
  } | null;
  Usuario_unidad: {
    Usuarios: {
      usuario_id: string;
      primer_nombre: string | null;
      segundo_nombre: string | null;
      primer_apellido: string | null;
      segundo_apellido: string | null;
      correo: string | null;
    } | null;
  }[];
}

export interface UnidadesPaginado {
  data: UnidadAdminDto[];
  pagination: {
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
