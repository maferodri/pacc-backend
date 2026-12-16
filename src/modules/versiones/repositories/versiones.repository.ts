import { randomUUID } from 'node:crypto';
import type { Prisma } from '../../../generated/prisma/client';
import { prisma } from '../../../config/prisma';

export async function listarVersiones(params: { anio?: number }) {
  const where: Prisma.VersionWhereInput = {};
  if (params.anio !== undefined) where.anio = params.anio;

  return prisma.version.findMany({
    where,
    orderBy: [{ fecha_registro: 'desc' }, { version_id: 'desc' }],
  });
}

/** Metadatos de todas las versiones para derivar el número desde la cadena base. */
export async function listarVersionesParaNumero() {
  return prisma.version.findMany({
    select: { version_id: true, version_base_id: true },
  });
}

export async function buscarVersionPorId(versionId: string) {
  return prisma.version.findUnique({ where: { version_id: versionId } });
}

export async function buscarVersionActiva() {
  return prisma.version.findFirst({
    where: { version_activa: true },
    orderBy: [{ fecha_registro: 'desc' }, { version_id: 'desc' }],
  });
}

export async function contarVersionesDerivadas(versionId: string) {
  return prisma.version.count({
    where: { version_base_id: versionId },
  });
}

export async function buscarUsuarioIdPorId(usuarioId: string) {
  return prisma.usuarios.findUnique({
    where: { usuario_id: usuarioId },
    select: { usuario_id: true },
  });
}

export async function buscarUsuarioIdPorCorreo(correo: string) {
  return prisma.usuarios.findFirst({
    where: { correo },
    select: { usuario_id: true },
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

export async function crearVersionConCopia(data: {
  versionId: string;
  versionBaseId: string;
  nombre: string;
  descripcion: string;
  anio: number;
  usuarioRegistra: string | null;
}) {
  return prisma.$transaction(async (tx) => {
    await tx.version.updateMany({
      where: { version_activa: true },
      data: { version_activa: false },
    });

    const version = await tx.version.create({
      data: {
        version_id: data.versionId,
        version_base_id: data.versionBaseId,
        nombre: data.nombre,
        tipo: 'COPIA',
        descripcion: data.descripcion,
        version_activa: true,
        anio: data.anio,
        usuario_registra: data.usuarioRegistra,
        fecha_registro: new Date(),
      },
    });

    const itemsOrigen = await tx.pacc.findMany({
      where: { version_id: data.versionBaseId },
    });

    if (itemsOrigen.length > 0) {
      await tx.pacc.createMany({
        data: itemsOrigen.map((item) => ({
          pacc_id: randomUUID(),
          producto_id: item.producto_id,
          unidad_id: item.unidad_id,
          objeto_gasto_id: item.objeto_gasto_id,
          objeto_especifico_id: item.objeto_especifico_id,
          subgrupo_id: item.subgrupo_id,
          grupo_id: item.grupo_id,
          version_id: data.versionId,
          descripcion: item.descripcion,
          correlativo_poa: item.correlativo_poa,
          cantidad: item.cantidad,
          unidad_medida: item.unidad_medida,
          precio_unitario: item.precio_unitario,
          precio_total: item.precio_total,
          periodo: item.periodo,
          estado_id: item.estado_id,
          numero_compra: item.numero_compra,
          url_imagen: item.url_imagen,
          usuario_registra: item.usuario_registra,
          fecha_registro: item.fecha_registro,
        })),
      });
    }

    return version;
  });
}

/**
 * Vuelve a la versión anterior: descarta la vigente actual (sus ítems PACC y
 * referencias) y reactiva la versión anterior.
 */
export async function volverVersionAnterior(params: {
  versionActualId: string;
  versionAnteriorId: string;
}) {
  return prisma.$transaction(async (tx) => {
    const itemsActuales = await tx.pacc.findMany({
      where: { version_id: params.versionActualId },
      select: { pacc_id: true },
    });
    const paccIds = itemsActuales.map((item) => item.pacc_id);

    if (paccIds.length > 0) {
      await tx.movimiento_presupuesto.updateMany({
        where: { pacc_id: { in: paccIds } },
        data: { pacc_id: null },
      });
      await tx.pacc.deleteMany({
        where: { version_id: params.versionActualId },
      });
    }

    await tx.transaccion.updateMany({
      where: { version_base_id: params.versionActualId },
      data: { version_base_id: null },
    });

    await tx.version.delete({
      where: { version_id: params.versionActualId },
    });

    return tx.version.update({
      where: { version_id: params.versionAnteriorId },
      data: { version_activa: true },
    });
  });
}
