import type { Prisma } from '../../../generated/prisma/client';
import { prisma } from '../../../config/prisma';

const HISTORIAL_INCLUDE = {
  movimiento_presupuesto: {
    include: {
      Pacc: {
        include: {
          Unidad_administrativa: {
            select: { unidad_id: true, nombre: true },
          },
          objeto_gasto: {
            select: { objeto_gasto_id: true, codigo: true, nombre: true },
          },
          estado_pacc_id: {
            select: { descripcion: true },
          },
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

function whereUnidad(departamento: string): Prisma.PaccWhereInput {
  if (esUuid(departamento)) {
    return { unidad_id: departamento };
  }
  return {
    Unidad_administrativa: {
      is: { nombre: { equals: departamento } },
    },
  };
}

function construirWhere(params: {
  departamento?: string;
  desde?: Date;
  hasta?: Date;
  search?: string;
}): Prisma.TransaccionWhereInput {
  const where: Prisma.TransaccionWhereInput = {};

  if (params.desde || params.hasta) {
    where.fecha_registro = {
      ...(params.desde ? { gte: params.desde } : {}),
      ...(params.hasta ? { lte: params.hasta } : {}),
    };
  }

  if (params.departamento) {
    where.movimiento_presupuesto = {
      some: {
        Pacc: {
          is: whereUnidad(params.departamento),
        },
      },
    };
  }

  if (params.search) {
    const search = params.search;
    const paccOr: Prisma.PaccWhereInput[] = [
      { correlativo_poa: { contains: search } },
      { descripcion: { contains: search } },
      {
        Unidad_administrativa: {
          is: { nombre: { contains: search } },
        },
      },
      {
        objeto_gasto: {
          is: {
            OR: [
              { codigo: { contains: search } },
              { nombre: { contains: search } },
            ],
          },
        },
      },
    ];

    const OR: Prisma.TransaccionWhereInput[] = [
      { justificacion: { contains: search } },
      {
        movimiento_presupuesto: {
          some: {
            Pacc: {
              is: { OR: paccOr },
            },
          },
        },
      },
    ];
    if (esUuid(search)) OR.push({ transaccion_id: search });
    where.OR = OR;
  }

  return where;
}

export async function listarTransacciones(params: {
  departamento?: string;
  desde?: Date;
  hasta?: Date;
  search?: string;
  skip: number;
  take: number;
}) {
  const where = construirWhere(params);

  const [total, items] = await Promise.all([
    prisma.transaccion.count({ where }),
    prisma.transaccion.findMany({
      where,
      include: HISTORIAL_INCLUDE,
      orderBy: [{ fecha_registro: 'desc' }, { transaccion_id: 'desc' }],
      skip: params.skip,
      take: params.take,
    }),
  ]);

  return { total, items };
}

export async function buscarTransaccionPorId(transaccionId: string) {
  return prisma.transaccion.findUnique({
    where: { transaccion_id: transaccionId },
    include: HISTORIAL_INCLUDE,
  });
}

export async function buscarUsuariosPorIds(usuarioIds: string[]) {
  if (usuarioIds.length === 0) return [];
  return prisma.usuarios.findMany({
    where: { usuario_id: { in: usuarioIds } },
    select: {
      usuario_id: true,
      primer_nombre: true,
      segundo_nombre: true,
      primer_apellido: true,
      segundo_apellido: true,
    },
  });
}
