import { prisma } from '../../../config/prisma';

const PACC_INCLUDE = {
  objeto_gasto: { select: { codigo: true } },
  estado_pacc_id: { select: { descripcion: true } },
} as const;

export async function buscarVersionActiva() {
  return prisma.version.findFirst({
    where: { version_activa: true },
    orderBy: { fecha_registro: 'desc' },
  });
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
  const where: { unidad_id?: string; version_id?: string } = {};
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
    url_imagen: string | null;
  },
) {
  return prisma.pacc.update({
    where: { pacc_id: paccId },
    data,
    include: PACC_INCLUDE,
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
