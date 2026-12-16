import { randomUUID } from 'node:crypto';
import { HttpError } from '../../../shared/http-error';
import { obtenerUnidadPorId } from '../../organizacion/services/unidad.service';
import {
  activarUsuario as activarUsuarioRepository,
  actualizarUsuario as actualizarUsuarioRepository,
  buscarRolPorNombre,
  buscarUsuarioPorCorreo,
  buscarUsuarioPorCorreoExcluyendo,
  buscarUsuarioPorId,
  crearUsuario as crearUsuarioRepository,
  desactivarUsuario as desactivarUsuarioRepository,
  listarUsuarios as listarUsuariosRepository,
} from '../repositories/usuario.repository';
import type {
  ActualizarUsuarioInput,
  CrearUsuarioInput,
  EstadoUsuario,
  ListarUsuariosParams,
  UsuarioDto,
  UsuariosConRelaciones,
  UsuariosPaginado,
} from '../types/usuario.types';

function texto(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function estadoDe(activo: boolean | null): EstadoUsuario {
  return activo === false ? 'Inactivo' : 'Activo';
}

function toDto(usuario: UsuariosConRelaciones): UsuarioDto {
  const correo = usuario.correo ?? '';
  const departamento = usuario.Usuario_unidad
    .map((uu) => uu.Unidad_administrativa?.nombre)
    .filter((nombre): nombre is string => Boolean(nombre))
    .join(', ');

  return {
    id: usuario.usuario_id,
    primerNombre: usuario.primer_nombre ?? '',
    segundoNombre: usuario.segundo_nombre ?? '',
    primerApellido: usuario.primer_apellido ?? '',
    segundoApellido: usuario.segundo_apellido ?? '',
    correo,
    cuenta: correo.split('@')[0] ?? '',
    departamento,
    roles: usuario.Roles.map((rol) => rol.nombre).filter(
      (nombre): nombre is string => Boolean(nombre),
    ),
    estado: estadoDe(usuario.activo),
  };
}

function validarCorreo(correo: string) {
  if (!correo) {
    throw new HttpError(400, 'Ingresa el correo institucional.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    throw new HttpError(400, 'Ingresa un correo institucional válido.');
  }
}

function paginacionVacia(page: number, pageSize: number): UsuariosPaginado {
  return {
    data: [],
    pagination: {
      pageNumber: page,
      pageSize,
      totalCount: 0,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: page > 1,
    },
  };
}

export async function listarUsuarios(
  params: ListarUsuariosParams,
): Promise<UsuariosPaginado> {
  const page = Math.max(1, Math.floor(params.page) || 1);
  const pageSize = Math.min(
    200,
    Math.max(1, Math.floor(params.pageSize) || 10),
  );
  const search = texto(params.search);
  const rol = texto(params.rol);
  const estado = texto(params.estado);

  // En la base solo existe el booleano `activo`: no hay estado "Bloqueado".
  if (estado === 'Bloqueado') {
    return paginacionVacia(page, pageSize);
  }

  const { total, items } = await listarUsuariosRepository({
    search: search || undefined,
    rol: rol || undefined,
    estado: estado || undefined,
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    data: items.map(toDto),
    pagination: {
      pageNumber: page,
      pageSize,
      totalCount: total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

export async function crearUsuario(
  input: CrearUsuarioInput,
): Promise<UsuarioDto> {
  const primerNombre = texto(input.primerNombre);
  const segundoNombre = texto(input.segundoNombre);
  const primerApellido = texto(input.primerApellido);
  const segundoApellido = texto(input.segundoApellido);
  const correo = texto(input.correo).toLowerCase();
  const unidadId = texto(input.unidad_id);
  const rolNombre = texto(input.rol);

  if (!primerNombre) {
    throw new HttpError(400, 'Ingresa el primer nombre.');
  }
  if (!primerApellido) {
    throw new HttpError(400, 'Ingresa el primer apellido.');
  }
  validarCorreo(correo);

  if (!unidadId) {
    throw new HttpError(400, 'Selecciona la unidad administrativa.');
  }
  if (!rolNombre) {
    throw new HttpError(400, 'Selecciona el rol del usuario.');
  }

  const existente = await buscarUsuarioPorCorreo(correo);
  if (existente) {
    throw new HttpError(400, 'Ya existe un usuario con ese correo.');
  }

  const unidad = await obtenerUnidadPorId(unidadId);
  if (!unidad.activo) {
    throw new HttpError(
      400,
      'La unidad administrativa seleccionada no está activa.',
    );
  }

  const rol = await buscarRolPorNombre(rolNombre);
  if (!rol) {
    throw new HttpError(400, `El rol "${rolNombre}" no existe.`);
  }

  const creado = await crearUsuarioRepository({
    usuario_id: randomUUID(),
    primer_nombre: primerNombre,
    segundo_nombre: segundoNombre || null,
    primer_apellido: primerApellido,
    segundo_apellido: segundoApellido || null,
    correo,
    rol_id: rol.rol_id,
    unidad_id: unidad.unidad_id,
  });

  return toDto(creado);
}

export async function actualizarUsuario(
  usuarioId: string,
  input: ActualizarUsuarioInput,
): Promise<UsuarioDto> {
  const existente = await buscarUsuarioPorId(usuarioId);
  if (!existente) {
    throw new HttpError(404, 'Usuario no encontrado.');
  }

  const primerNombre = texto(input.primerNombre);
  const segundoNombre = texto(input.segundoNombre);
  const primerApellido = texto(input.primerApellido);
  const segundoApellido = texto(input.segundoApellido);
  const correo = texto(input.correo).toLowerCase();

  if (!primerNombre) {
    throw new HttpError(400, 'Ingresa el primer nombre.');
  }
  if (!primerApellido) {
    throw new HttpError(400, 'Ingresa el primer apellido.');
  }
  validarCorreo(correo);

  const roles = Array.isArray(input.roles)
    ? [...new Set(input.roles.map(texto).filter(Boolean))]
    : [];
  if (roles.length === 0) {
    throw new HttpError(400, 'Selecciona al menos un rol para el usuario.');
  }

  const duplicado = await buscarUsuarioPorCorreoExcluyendo(correo, usuarioId);
  if (duplicado) {
    throw new HttpError(400, 'Ya existe un usuario con ese correo.');
  }

  const rolIds: string[] = [];
  for (const rolNombre of roles) {
    const rol = await buscarRolPorNombre(rolNombre);
    if (!rol) {
      throw new HttpError(400, `El rol "${rolNombre}" no existe.`);
    }
    rolIds.push(rol.rol_id);
  }

  const actualizado = await actualizarUsuarioRepository(usuarioId, {
    primer_nombre: primerNombre,
    segundo_nombre: segundoNombre || null,
    primer_apellido: primerApellido,
    segundo_apellido: segundoApellido || null,
    correo,
    rol_ids: rolIds,
  });

  return toDto(actualizado);
}

export async function desactivarUsuario(
  usuarioId: string,
): Promise<UsuarioDto> {
  const existente = await buscarUsuarioPorId(usuarioId);
  if (!existente) {
    throw new HttpError(404, 'Usuario no encontrado.');
  }

  const actualizado = await desactivarUsuarioRepository(usuarioId);
  return toDto(actualizado);
}

export async function activarUsuario(
  usuarioId: string,
): Promise<UsuarioDto> {
  const existente = await buscarUsuarioPorId(usuarioId);
  if (!existente) {
    throw new HttpError(404, 'Usuario no encontrado.');
  }

  const actualizado = await activarUsuarioRepository(usuarioId);
  return toDto(actualizado);
}
