import { randomUUID } from 'node:crypto';
import type { Prisma } from '../../../generated/prisma/client';
import { prisma } from '../../../config/prisma';
import { buscarEstructuraPorId } from './estructura.repository';

const UNIDAD_ADMIN_INCLUDE = {
  Estructura: {
    select: { estructura_id: true, codigo: true },
  },
  Usuario_unidad: {
    where: { activo: true },
    select: {
      Usuarios: {
        select: {
          usuario_id: true,
          primer_nombre: true,
          segundo_nombre: true,
          primer_apellido: true,
          segundo_apellido: true,
          correo: true,
        },
      },
    },
  },
} as const;

function esUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export async function listarUnidadesActivas() {
  return prisma.unidad_administrativa.findMany({
    where: { activo: true },
    orderBy: { nombre: 'asc' },
  });
}

export async function obtenerUnidadPorId(unidadId: string) {
  return prisma.unidad_administrativa.findUnique({
    where: { unidad_id: unidadId },
  });
}

function construirWhereAdmin(params: {
  search?: string;
  estado?: string;
}): Prisma.Unidad_administrativaWhereInput {
  const where: Prisma.Unidad_administrativaWhereInput = {};

  if (params.estado === 'activa') where.activo = true;
  if (params.estado === 'inactiva') where.activo = false;

  if (params.search) {
    const search = params.search;
    const OR: Prisma.Unidad_administrativaWhereInput[] = [
      { nombre: { contains: search } },
      { descripcion: { contains: search } },
      {
        Estructura: {
          is: {
            OR: [
              { codigo: { contains: search } },
              { descripcion: { contains: search } },
            ],
          },
        },
      },
      {
        Usuario_unidad: {
          some: {
            activo: true,
            Usuarios: {
              is: {
                OR: [
                  { primer_nombre: { contains: search } },
                  { segundo_nombre: { contains: search } },
                  { primer_apellido: { contains: search } },
                  { segundo_apellido: { contains: search } },
                  { correo: { contains: search } },
                ],
              },
            },
          },
        },
      },
    ];

    if (esUuid(search)) OR.push({ unidad_id: search });
    where.OR = OR;
  }

  return where;
}

export async function listarUnidadesAdmin(params: {
  search?: string;
  estado?: string;
  skip: number;
  take: number;
}) {
  const where = construirWhereAdmin(params);

  const [total, items] = await Promise.all([
    prisma.unidad_administrativa.count({ where }),
    prisma.unidad_administrativa.findMany({
      where,
      include: UNIDAD_ADMIN_INCLUDE,
      orderBy: { nombre: 'asc' },
      skip: params.skip,
      take: params.take,
    }),
  ]);

  return { total, items };
}

export async function buscarUnidadAdminPorId(unidadId: string) {
  return prisma.unidad_administrativa.findUnique({
    where: { unidad_id: unidadId },
    include: UNIDAD_ADMIN_INCLUDE,
  });
}

export async function buscarEstructuraExistente(estructuraId: string) {
  return buscarEstructuraPorId(estructuraId);
}

export async function buscarUsuariosExistentes(usuarioIds: string[]) {
  if (usuarioIds.length === 0) return [];
  return prisma.usuarios.findMany({
    where: { usuario_id: { in: usuarioIds } },
    select: { usuario_id: true },
  });
}

export async function crearUnidadAdmin(
  data: {
    nombre: string;
    descripcion: string;
    estructuraId: string;
    techoPresupuesto: number;
    fechaPacc: Date;
    activa: boolean;
  },
  usuarioIds: string[],
) {
  return prisma.unidad_administrativa.create({
    data: {
      unidad_id: randomUUID(),
      nombre: data.nombre,
      descripcion: data.descripcion,
      estructura_id: data.estructuraId,
      techo_presupuesto: data.techoPresupuesto,
      fecha_pacc: data.fechaPacc,
      activo: data.activa,
      ...(usuarioIds.length > 0
        ? {
            Usuario_unidad: {
              create: usuarioIds.map((usuarioId) => ({
                usuario_unidad_id: randomUUID(),
                usuario_id: usuarioId,
                fecha_asignacion: new Date(),
                activo: true,
              })),
            },
          }
        : {}),
    },
    include: UNIDAD_ADMIN_INCLUDE,
  });
}

export async function actualizarUnidadAdmin(
  unidadId: string,
  data: {
    nombre: string;
    descripcion: string;
    estructuraId: string;
    techoPresupuesto: number;
    fechaPacc: Date;
    activa: boolean;
  },
  usuarioIds: string[],
) {
  return prisma.$transaction(async (tx) => {
    await tx.unidad_administrativa.update({
      where: { unidad_id: unidadId },
      data: {
        nombre: data.nombre,
        descripcion: data.descripcion,
        estructura_id: data.estructuraId,
        techo_presupuesto: data.techoPresupuesto,
        fecha_pacc: data.fechaPacc,
        activo: data.activa,
      },
    });

    const actuales = await tx.usuario_unidad.findMany({
      where: { unidad_id: unidadId },
    });
    const actualesPorUsuario = new Map(
      actuales
        .filter((actual) => actual.usuario_id !== null)
        .map((actual) => [actual.usuario_id as string, actual]),
    );
    const objetivo = new Set(usuarioIds);

    for (const usuarioId of usuarioIds) {
      const actual = actualesPorUsuario.get(usuarioId);
      if (actual) {
        if (!actual.activo) {
          await tx.usuario_unidad.update({
            where: { usuario_unidad_id: actual.usuario_unidad_id },
            data: { activo: true, fecha_fin: null },
          });
        }
      } else {
        await tx.usuario_unidad.create({
          data: {
            usuario_unidad_id: randomUUID(),
            unidad_id: unidadId,
            usuario_id: usuarioId,
            fecha_asignacion: new Date(),
            activo: true,
          },
        });
      }
    }

    for (const actual of actuales) {
      if (
        actual.activo &&
        actual.usuario_id &&
        !objetivo.has(actual.usuario_id)
      ) {
        await tx.usuario_unidad.update({
          where: { usuario_unidad_id: actual.usuario_unidad_id },
          data: { activo: false, fecha_fin: new Date() },
        });
      }
    }

    return tx.unidad_administrativa.findUniqueOrThrow({
      where: { unidad_id: unidadId },
      include: UNIDAD_ADMIN_INCLUDE,
    });
  });
}

export async function cambiarEstadoUnidad(unidadId: string, activo: boolean) {
  return prisma.unidad_administrativa.update({
    where: { unidad_id: unidadId },
    data: { activo },
    include: UNIDAD_ADMIN_INCLUDE,
  });
}
