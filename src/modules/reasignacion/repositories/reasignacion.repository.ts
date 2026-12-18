import type { Prisma } from '../../../generated/prisma/client';
import { prisma } from '../../../config/prisma';
import { HttpError } from '../../../shared/http-error';

const PACC_TRASLADO_INCLUDE = {
  Unidad_administrativa: { select: { nombre: true } },
  objeto_gasto: { select: { codigo: true, nombre: true } },
  estado_pacc_id: { select: { descripcion: true } },
} as const;

export async function buscarVersionActiva() {
  return prisma.version.findFirst({
    where: { version_activa: true },
    orderBy: { fecha_registro: 'desc' },
  });
}

export async function listarPaccPorIds(paccIds: string[]) {
  if (paccIds.length === 0) return [];
  return prisma.pacc.findMany({
    where: { pacc_id: { in: paccIds } },
    include: PACC_TRASLADO_INCLUDE,
  });
}

export async function buscarEstadoPorDescripcion(descripcion: string) {
  return prisma.estado_pacc_id.findFirst({ where: { descripcion } });
}

export async function buscarUsuarioPorId(usuarioId: string) {
  return prisma.usuarios.findUnique({
    where: { usuario_id: usuarioId },
    select: { usuario_id: true },
  });
}

export async function buscarUsuarioPorCorreo(correo: string) {
  return prisma.usuarios.findFirst({
    where: { correo },
    select: { usuario_id: true },
  });
}

export async function listarUnidadesPorIds(unidadIds: string[]) {
  if (unidadIds.length === 0) return [];
  return prisma.unidad_administrativa.findMany({
    where: { unidad_id: { in: unidadIds } },
    select: { unidad_id: true },
  });
}

export async function listarObjetosGastoCatalogo() {
  return prisma.objeto_gasto.findMany({
    select: { objeto_gasto_id: true, codigo: true, nombre: true },
  });
}

export async function listarEstadosPacc() {
  return prisma.estado_pacc_id.findMany({
    select: { estado_pacc_id: true, descripcion: true },
  });
}

export async function crearEstadoPacc(descripcion: string) {
  return prisma.estado_pacc_id.create({ data: { descripcion } });
}

export async function ejecutarTraslado(data: {
  transaccion: {
    transaccion_id: string;
    version_base_id: string | null;
    justificacion: string;
    usuario_registra: string | null;
  };
  actualizaciones: {
    pacc_id: string;
    cantidad: number;
    precio_total: number;
    estado_id: number;
  }[];
  nuevosPacc: Prisma.PaccCreateManyInput[];
  movimientos: Prisma.movimiento_presupuestoCreateManyInput[];
}) {
  return prisma.$transaction(async (tx) => {
    await tx.transaccion.create({
      data: {
        ...data.transaccion,
        fecha_registro: new Date(),
      },
    });

    for (const nuevo of data.nuevosPacc) {
      await tx.pacc.create({ data: nuevo });
    }

    for (const actualizacion of data.actualizaciones) {
      const resultado = await tx.pacc.updateMany({
        where: { pacc_id: actualizacion.pacc_id },
        data: {
          cantidad: actualizacion.cantidad,
          precio_total: actualizacion.precio_total,
          estado_id: actualizacion.estado_id,
        },
      });

      if (resultado.count === 0) {
        throw new HttpError(
          409,
          'El ítem del PACC ya no existe o fue modificado. Intenta nuevamente.',
        );
      }
    }

    if (data.movimientos.length > 0) {
      await tx.movimiento_presupuesto.createMany({
        data: data.movimientos,
      });
    }
  });
}
