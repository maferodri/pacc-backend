import { randomUUID } from 'node:crypto';
import type { Prisma } from '../../../generated/prisma/client';
import { prisma } from '../../../config/prisma';

const PRODUCTO_INCLUDE = {
  objeto_gasto: {
    select: {
      codigo: true,
      nombre: true,
      objeto_especifico: {
        select: {
          Subgrupo_gasto: {
            select: {
              codigo: true,
              Grupo_gasto: { select: { codigo: true } },
            },
          },
        },
      },
    },
  },
  Pacc: {
    select: { unidad_medida: true },
    orderBy: { fecha_registro: 'desc' },
    take: 1,
  },
} as const;

export async function listarProductosPrecios(params: {
  search?: string;
  group?: string;
  subgroup?: string;
  expenseObject?: string;
  unit?: string;
  skip: number;
  take: number;
}) {
  const where: Prisma.productoWhereInput = {};

  if (params.search) {
    where.OR = [
      { nombre: { contains: params.search } },
      {
        objeto_gasto: {
          is: {
            OR: [
              { codigo: { contains: params.search } },
              { nombre: { contains: params.search } },
            ],
          },
        },
      },
    ];
  }

  const objetoGastoFiltros: Prisma.objeto_gastoWhereInput = {};
  if (params.expenseObject) {
    objetoGastoFiltros.OR = [
      { codigo: { equals: params.expenseObject } },
      { nombre: { equals: params.expenseObject } },
    ];
  }
  if (params.subgroup) {
    objetoGastoFiltros.objeto_especifico = {
      is: {
        Subgrupo_gasto: { is: { codigo: { equals: params.subgroup } } },
      },
    };
  }
  if (params.group) {
    objetoGastoFiltros.objeto_especifico = {
      is: {
        Subgrupo_gasto: {
          is: { Grupo_gasto: { is: { codigo: { equals: params.group } } } },
        },
      },
    };
  }
  if (Object.keys(objetoGastoFiltros).length > 0) {
    where.objeto_gasto = { is: objetoGastoFiltros };
  }

  if (params.unit) {
    where.Pacc = {
      some: { unidad_medida: { equals: params.unit } },
    };
  }

  const [total, items] = await Promise.all([
    prisma.producto.count({ where }),
    prisma.producto.findMany({
      where,
      include: PRODUCTO_INCLUDE,
      orderBy: [{ nombre: 'asc' }, { producto_id: 'asc' }],
      skip: params.skip,
      take: params.take,
    }),
  ]);

  return { total, items };
}

export async function listarUnidadesPrecios() {
  const unidades = await prisma.pacc.findMany({
    where: {
      unidad_medida: { not: null },
      producto_id: { not: null },
    },
    distinct: ['unidad_medida'],
    select: { unidad_medida: true },
    orderBy: { unidad_medida: 'asc' },
  });

  return unidades
    .map((item) => (item.unidad_medida ?? '').trim())
    .filter((unidad) => unidad.length > 0);
}

export async function buscarProductosPorIds(productoIds: number[]) {
  if (productoIds.length === 0) return [];
  return prisma.producto.findMany({
    where: { producto_id: { in: productoIds } },
    select: { producto_id: true },
  });
}

export async function actualizarPreciosProductos(
  changes: { itemId: number; newPrice: number }[],
  justificacion?: string,
) {
  return prisma.$transaction(async (tx) => {
    const fecha = new Date();

    for (const cambio of changes) {
      await tx.producto.update({
        where: { producto_id: cambio.itemId },
        data: {
          precio_unitario: cambio.newPrice,
          fecha_registro: fecha,
        },
      });
    }

    if (justificacion) {
      const versionActiva = await tx.version.findFirst({
        where: { version_activa: true },
        orderBy: [{ fecha_registro: 'desc' }, { version_id: 'desc' }],
      });

      await tx.transaccion.create({
        data: {
          transaccion_id: randomUUID(),
          version_base_id: versionActiva?.version_id ?? null,
          justificacion,
          fecha_registro: fecha,
        },
      });
    }

    return changes.length;
  });
}
