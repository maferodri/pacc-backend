import { randomUUID } from 'node:crypto';
import type { Prisma } from '../../../generated/prisma/client';
import { prisma } from '../../../config/prisma';

export const ESTRUCTURA_INCLUDE = {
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
} as const;

function esUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function construirWhere(params: {
  search?: string;
  estado?: string;
}): Prisma.EstructuraWhereInput {
  const where: Prisma.EstructuraWhereInput = {};

  if (params.estado === 'activa') where.activo = true;
  if (params.estado === 'inactiva') where.activo = false;

  if (params.search) {
    const search = params.search;
    const OR: Prisma.EstructuraWhereInput[] = [
      { codigo: { contains: search } },
      { descripcion: { contains: search } },
      {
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
    ];

    if (esUuid(search)) OR.push({ estructura_id: search });
    where.OR = OR;
  }

  return where;
}

export async function listarEstructuras(params: {
  search?: string;
  estado?: string;
  skip: number;
  take: number;
}) {
  const where = construirWhere(params);

  const [total, items] = await Promise.all([
    prisma.estructura.count({ where }),
    prisma.estructura.findMany({
      where,
      include: ESTRUCTURA_INCLUDE,
      orderBy: { codigo: 'asc' },
      skip: params.skip,
      take: params.take,
    }),
  ]);

  return { total, items };
}

export async function buscarEstructuraPorId(estructuraId: string) {
  return prisma.estructura.findUnique({
    where: { estructura_id: estructuraId },
    include: ESTRUCTURA_INCLUDE,
  });
}

export async function buscarEstructuraPorCodigo(
  codigo: string,
  excluirId?: string,
) {
  return prisma.estructura.findFirst({
    where: {
      codigo,
      ...(excluirId ? { NOT: { estructura_id: excluirId } } : {}),
    },
  });
}

export async function crearEstructura(data: {
  codigo: string;
  descripcion: string;
  activo: boolean;
}) {
  return prisma.estructura.create({
    data: {
      estructura_id: randomUUID(),
      codigo: data.codigo,
      descripcion: data.descripcion,
      activo: data.activo,
      fecha_registro: new Date(),
    },
    include: ESTRUCTURA_INCLUDE,
  });
}

export async function actualizarEstructura(
  estructuraId: string,
  data: {
    codigo: string;
    descripcion: string;
    activo: boolean;
  },
) {
  return prisma.estructura.update({
    where: { estructura_id: estructuraId },
    data: {
      codigo: data.codigo,
      descripcion: data.descripcion,
      activo: data.activo,
    },
    include: ESTRUCTURA_INCLUDE,
  });
}

export async function cambiarEstadoEstructura(
  estructuraId: string,
  activo: boolean,
) {
  return prisma.estructura.update({
    where: { estructura_id: estructuraId },
    data: { activo },
    include: ESTRUCTURA_INCLUDE,
  });
}
