import { randomUUID } from 'node:crypto';
import type { Prisma } from '../../../generated/prisma/client';
import { prisma } from '../../../config/prisma';

const USUARIO_INCLUDE = {
  Roles: { select: { rol_id: true, nombre: true } },
  Usuario_unidad: {
    where: { activo: true },
    select: {
      activo: true,
      Unidad_administrativa: { select: { unidad_id: true, nombre: true } },
    },
  },
} as const;

function construirWhere(params: {
  search?: string;
  rol?: string;
  estado?: string;
}): Prisma.UsuariosWhereInput {
  const where: Prisma.UsuariosWhereInput = {};

  if (params.estado === 'Activo') where.activo = true;
  if (params.estado === 'Inactivo') where.activo = false;

  if (params.rol) {
    where.Roles = { some: { nombre: params.rol } };
  }

  if (params.search) {
    const search = params.search;
    where.OR = [
      { primer_nombre: { contains: search } },
      { segundo_nombre: { contains: search } },
      { primer_apellido: { contains: search } },
      { segundo_apellido: { contains: search } },
      { correo: { contains: search } },
      { Roles: { some: { nombre: { contains: search } } } },
      {
        Usuario_unidad: {
          some: {
            activo: true,
            Unidad_administrativa: { is: { nombre: { contains: search } } },
          },
        },
      },
    ];
  }

  return where;
}

export async function listarUsuarios(params: {
  search?: string;
  rol?: string;
  estado?: string;
  skip: number;
  take: number;
}) {
  const where = construirWhere(params);

  const [total, items] = await Promise.all([
    prisma.usuarios.count({ where }),
    prisma.usuarios.findMany({
      where,
      include: USUARIO_INCLUDE,
      orderBy: [{ primer_apellido: 'asc' }, { primer_nombre: 'asc' }],
      skip: params.skip,
      take: params.take,
    }),
  ]);

  return { total, items };
}

export async function buscarUsuarioPorId(usuarioId: string) {
  return prisma.usuarios.findUnique({
    where: { usuario_id: usuarioId },
    include: USUARIO_INCLUDE,
  });
}

export async function buscarUsuarioPorCorreo(correo: string) {
  return prisma.usuarios.findFirst({
    where: { correo },
  });
}

export async function buscarUsuarioPorCorreoExcluyendo(
  correo: string,
  usuarioId: string,
) {
  return prisma.usuarios.findFirst({
    where: { correo, NOT: { usuario_id: usuarioId } },
  });
}

export async function buscarRolPorNombre(nombre: string) {
  return prisma.roles.findFirst({
    where: { nombre },
  });
}

export async function crearUsuario(data: {
  usuario_id: string;
  primer_nombre: string;
  segundo_nombre: string | null;
  primer_apellido: string;
  segundo_apellido: string | null;
  correo: string;
  rol_id: string;
  unidad_id: string;
}) {
  return prisma.usuarios.create({
    data: {
      usuario_id: data.usuario_id,
      primer_nombre: data.primer_nombre,
      segundo_nombre: data.segundo_nombre,
      primer_apellido: data.primer_apellido,
      segundo_apellido: data.segundo_apellido,
      correo: data.correo,
      activo: true,
      fecha_registro: new Date(),
      Roles: { connect: [{ rol_id: data.rol_id }] },
      Usuario_unidad: {
        create: {
          usuario_unidad_id: randomUUID(),
          unidad_id: data.unidad_id,
          fecha_asignacion: new Date(),
          activo: true,
        },
      },
    },
    include: USUARIO_INCLUDE,
  });
}

export async function actualizarUsuario(
  usuarioId: string,
  data: {
    primer_nombre: string;
    segundo_nombre: string | null;
    primer_apellido: string;
    segundo_apellido: string | null;
    correo: string;
    rol_ids: string[];
  },
) {
  return prisma.usuarios.update({
    where: { usuario_id: usuarioId },
    data: {
      primer_nombre: data.primer_nombre,
      segundo_nombre: data.segundo_nombre,
      primer_apellido: data.primer_apellido,
      segundo_apellido: data.segundo_apellido,
      correo: data.correo,
      Roles: { set: data.rol_ids.map((rol_id) => ({ rol_id })) },
    },
    include: USUARIO_INCLUDE,
  });
}

export async function desactivarUsuario(usuarioId: string) {
  return prisma.usuarios.update({
    where: { usuario_id: usuarioId },
    data: { activo: false },
    include: USUARIO_INCLUDE,
  });
}

export async function activarUsuario(usuarioId: string) {
  return prisma.usuarios.update({
    where: { usuario_id: usuarioId },
    data: { activo: true },
    include: USUARIO_INCLUDE,
  });
}
