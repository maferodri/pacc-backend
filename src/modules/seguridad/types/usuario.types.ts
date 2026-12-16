export type EstadoUsuario = 'Activo' | 'Inactivo' | 'Bloqueado';

/** Usuario tal como lo consume la pantalla de gestión de usuarios. */
export interface UsuarioDto {
  id: string;
  primerNombre: string;
  segundoNombre: string;
  primerApellido: string;
  segundoApellido: string;
  correo: string;
  cuenta: string;
  departamento: string;
  roles: string[];
  estado: EstadoUsuario;
}

export interface CrearUsuarioInput {
  primerNombre?: string;
  segundoNombre?: string;
  primerApellido?: string;
  segundoApellido?: string;
  correo?: string;
  unidad_id?: string;
  rol?: string;
}

export interface ActualizarUsuarioInput {
  primerNombre?: string;
  segundoNombre?: string;
  primerApellido?: string;
  segundoApellido?: string;
  correo?: string;
  roles?: string[];
}

export interface ListarUsuariosParams {
  page: number;
  pageSize: number;
  search?: string;
  rol?: string;
  estado?: string;
}

export interface UsuariosConRelaciones {
  usuario_id: string;
  primer_nombre: string | null;
  segundo_nombre: string | null;
  primer_apellido: string | null;
  segundo_apellido: string | null;
  correo: string | null;
  activo: boolean | null;
  Roles: { rol_id: string; nombre: string | null }[];
  Usuario_unidad: {
    activo: boolean | null;
    Unidad_administrativa: { unidad_id: string; nombre: string | null } | null;
  }[];
}

export interface UsuariosPaginado {
  data: UsuarioDto[];
  pagination: {
    pageNumber: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}
