import { prisma } from '../../../config/prisma';

export async function listarObjetosGasto() {
  return prisma.objeto_gasto.findMany({
    where: { codigo: { not: null } },
    orderBy: { codigo: 'asc' },
  });
}

export async function buscarObjetoGastoPorCodigo(codigo: string) {
  return prisma.objeto_gasto.findFirst({
    where: { codigo },
  });
}

export async function buscarObjetoGastoPorNombre(nombre: string) {
  return prisma.objeto_gasto.findFirst({
    where: { nombre },
  });
}
