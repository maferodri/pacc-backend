import type { Prisma } from '../../../generated/prisma/client';
import { prisma } from '../../../config/prisma';

const PACC_INCLUDE = {
  Unidad_administrativa: { select: { nombre: true } },
  objeto_gasto: { select: { codigo: true, nombre: true } },
  estado_pacc_id: { select: { descripcion: true } },
} as const;

function esUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export async function buscarVersionActiva() {
  return prisma.version.findFirst({
    where: { version_activa: true },
    orderBy: { fecha_registro: 'desc' },
  });
}

export async function buscarVersionPorId(versionId: string) {
  return prisma.version.findUnique({ where: { version_id: versionId } });
}

export async function buscarEstadoPorDescripcion(descripcion: string) {
  return prisma.estado_pacc_id.findFirst({ where: { descripcion } });
}

export async function listarPacc(params: {
  unidadId?: string;
  versionId?: string;
  skip: number;
  take: number;
}) {
  const where: Prisma.PaccWhereInput = {};
  if (params.unidadId) where.unidad_id = params.unidadId;
  if (params.versionId) where.version_id = params.versionId;

  const [total, items] = await Promise.all([
    prisma.pacc.count({ where }),
    prisma.pacc.findMany({
      where,
      include: PACC_INCLUDE,
      orderBy: { correlativo_poa: 'asc' },
      skip: params.skip,
      take: params.take,
    }),
  ]);

  return { total, items };
}

function construirWhereConsolidado(params: {
  versionId: string;
  search?: string;
  departamento?: string;
  objetoGasto?: string;
  periodo?: number;
  estado?: string;
  correlativoPoa?: string;
}): Prisma.PaccWhereInput {
  const where: Prisma.PaccWhereInput = { version_id: params.versionId };

  if (params.search) {
    where.OR = [
      { correlativo_poa: { contains: params.search } },
      { descripcion: { contains: params.search } },
      { unidad_medida: { contains: params.search } },
      {
        Unidad_administrativa: {
          is: { nombre: { contains: params.search } },
        },
      },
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
      {
        estado_pacc_id: {
          is: { descripcion: { contains: params.search } },
        },
      },
    ];
  }

  if (params.departamento) {
    if (esUuid(params.departamento)) {
      where.unidad_id = params.departamento;
    } else {
      where.Unidad_administrativa = {
        is: { nombre: { equals: params.departamento } },
      };
    }
  }

  if (params.objetoGasto) {
    where.objeto_gasto = {
      is: {
        OR: [
          { codigo: { equals: params.objetoGasto } },
          { nombre: { equals: params.objetoGasto } },
        ],
      },
    };
  }

  if (params.periodo !== undefined) where.periodo = params.periodo;

  if (params.estado) {
    where.estado_pacc_id = { is: { descripcion: { equals: params.estado } } };
  }

  if (params.correlativoPoa) {
    where.correlativo_poa = { contains: params.correlativoPoa };
  }

  return where;
}

export async function listarPaccConsolidado(params: {
  versionId: string;
  search?: string;
  departamento?: string;
  objetoGasto?: string;
  periodo?: number;
  estado?: string;
  correlativoPoa?: string;
  skip: number;
  take: number;
}) {
  const where = construirWhereConsolidado(params);

  const [total, suma, items] = await Promise.all([
    prisma.pacc.count({ where }),
    prisma.pacc.aggregate({
      where,
      _sum: { precio_total: true },
    }),
    prisma.pacc.findMany({
      where,
      include: PACC_INCLUDE,
      orderBy: [{ correlativo_poa: 'asc' }, { pacc_id: 'asc' }],
      skip: params.skip,
      take: params.take,
    }),
  ]);

  return { total, totalPrecio: Number(suma._sum.precio_total ?? 0), items };
}

export async function contarPaccPorUnidad(
  unidadId: string,
  versionId?: string,
) {
  return prisma.pacc.count({
    where: {
      unidad_id: unidadId,
      ...(versionId ? { version_id: versionId } : {}),
    },
  });
}

export async function buscarPaccPorId(paccId: string) {
  return prisma.pacc.findUnique({
    where: { pacc_id: paccId },
    include: PACC_INCLUDE,
  });
}

export async function crearPacc(data: {
  pacc_id: string;
  unidad_id: string;
  version_id: string | null;
  objeto_gasto_id: number;
  estado_id: number;
  correlativo_poa: string;
  descripcion: string;
  cantidad: number;
  precio_unitario: number;
  precio_total: number;
  periodo: number;
  url_imagen: string | null;
  unidad_medida?: string | null;
  numero_compra?: number | null;
}) {
  return prisma.pacc.create({
    data: {
      ...data,
      fecha_registro: new Date(),
    },
    include: PACC_INCLUDE,
  });
}

export async function actualizarPacc(
  paccId: string,
  data: {
    objeto_gasto_id: number;
    estado_id: number;
    correlativo_poa: string;
    descripcion: string;
    cantidad: number;
    precio_unitario: number;
    precio_total: number;
    periodo: number;
    url_imagen?: string | null;
    unidad_medida?: string | null;
    numero_compra?: number | null;
  },
  justificacion?: {
    transaccion_id: string;
    version_base_id: string | null;
    justificacion: string;
  },
) {
  return prisma.$transaction(async (tx) => {
    const actualizado = await tx.pacc.update({
      where: { pacc_id: paccId },
      data,
      include: PACC_INCLUDE,
    });

    if (justificacion) {
      await tx.transaccion.create({
        data: {
          ...justificacion,
          fecha_registro: new Date(),
        },
      });
    }

    return actualizado;
  });
}

export async function eliminarPacc(paccId: string) {
  return prisma.pacc.delete({ where: { pacc_id: paccId } });
}

export async function crearTransaccion(data: {
  transaccion_id: string;
  version_base_id: string | null;
  justificacion: string;
}) {
  return prisma.transaccion.create({
    data: {
      ...data,
      fecha_registro: new Date(),
    },
  });
}
