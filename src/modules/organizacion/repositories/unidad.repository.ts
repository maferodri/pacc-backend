import { prisma } from '../../../config/prisma';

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
