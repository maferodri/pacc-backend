import { HttpError } from '../../../shared/http-error';
import {
  listarUnidadesActivas as listarUnidadesRepository,
  obtenerUnidadPorId as obtenerUnidadRepository,
} from '../repositories/unidad.repository';
import type { UnidadAdministrativaDto } from '../types/unidad.types';

function toDto(unidad: {
  unidad_id: string;
  nombre: string | null;
  descripcion: string | null;
  techo_presupuesto: number | null;
  fecha_pacc: Date | null;
  activo: boolean | null;
}): UnidadAdministrativaDto {
  return {
    unidad_id: unidad.unidad_id,
    nombre: unidad.nombre ?? '',
    descripcion: unidad.descripcion ?? '',
    techo_presupuesto: unidad.techo_presupuesto ?? null,
    fecha_pacc: unidad.fecha_pacc
      ? unidad.fecha_pacc.toISOString().slice(0, 10)
      : null,
    activo: unidad.activo ?? false,
  };
}

export async function listarUnidadesActivas(): Promise<UnidadAdministrativaDto[]> {
  const unidades = await listarUnidadesRepository();
  return unidades.map(toDto);
}

export async function obtenerUnidadPorId(
  unidadId: string,
): Promise<UnidadAdministrativaDto> {
  const unidad = await obtenerUnidadRepository(unidadId);
  if (!unidad) {
    throw new HttpError(404, 'Unidad administrativa no encontrada');
  }
  return toDto(unidad);
}
