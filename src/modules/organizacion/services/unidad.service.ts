import { HttpError } from '../../../shared/http-error';
import {
  actualizarUnidadAdmin,
  buscarEstructuraExistente,
  buscarUnidadAdminPorId,
  buscarUsuariosExistentes,
  cambiarEstadoUnidad,
  crearUnidadAdmin,
  listarUnidadesActivas as listarUnidadesRepository,
  listarUnidadesAdmin as listarUnidadesAdminRepository,
  obtenerUnidadPorId as obtenerUnidadRepository,
} from '../repositories/unidad.repository';
import type {
  ListarUnidadesParams,
  UnidadAdministrativaDto,
  UnidadAdminDto,
  UnidadConRelaciones,
  UnidadInput,
  UnidadesPaginado,
} from '../types/unidad.types';

function texto(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function nombreCompleto(usuario: {
  primer_nombre: string | null;
  segundo_nombre: string | null;
  primer_apellido: string | null;
  segundo_apellido: string | null;
}): string {
  return [
    usuario.primer_nombre,
    usuario.segundo_nombre,
    usuario.primer_apellido,
    usuario.segundo_apellido,
  ]
    .map((parte) => parte?.trim() ?? '')
    .filter(Boolean)
    .join(' ');
}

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

function toAdminDto(unidad: UnidadConRelaciones): UnidadAdminDto {
  const usuarios = unidad.Usuario_unidad.map((asignacion) => asignacion.Usuarios)
    .filter((usuario): usuario is NonNullable<typeof usuario> => usuario !== null)
    .map((usuario) => ({
      id: usuario.usuario_id,
      nombre: nombreCompleto(usuario),
      correo: usuario.correo ?? '',
    }));

  return {
    id: unidad.unidad_id,
    nombre: unidad.nombre ?? '',
    descripcion: unidad.descripcion ?? '',
    estructuraId: unidad.estructura_id ?? '',
    estructuraCodigo: unidad.Estructura?.codigo ?? '',
    techoPresupuesto: Number(unidad.techo_presupuesto ?? 0),
    fechaPacc: unidad.fecha_pacc
      ? unidad.fecha_pacc.toISOString().slice(0, 10)
      : '',
    activa: unidad.activo ?? false,
    usuarios,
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

export async function listarUnidadesAdmin(
  params: ListarUnidadesParams,
): Promise<UnidadesPaginado> {
  const page = Math.max(1, Math.floor(params.page) || 1);
  const pageSize = Math.min(
    200,
    Math.max(1, Math.floor(params.pageSize) || 10),
  );
  const search = texto(params.search);
  const estado = texto(params.estado);

  const { total, items } = await listarUnidadesAdminRepository({
    search: search || undefined,
    estado: estado || undefined,
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    data: items.map(toAdminDto),
    pagination: {
      pageNumber: page,
      pageSize,
      totalCount: total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    },
  };
}

interface DatosUnidadValidados {
  nombre: string;
  descripcion: string;
  estructuraId: string;
  techoPresupuesto: number;
  fechaPacc: Date;
  activa: boolean;
  usuarioIds: string[];
}

async function validarUnidad(
  input: UnidadInput,
  activaPorDefecto: boolean,
): Promise<DatosUnidadValidados> {
  const nombre = texto(input.nombre);
  if (!nombre) {
    throw new HttpError(400, 'Ingresa el nombre de la unidad.');
  }

  const estructuraId = texto(input.estructuraId);
  if (!estructuraId) {
    throw new HttpError(400, 'Selecciona la estructura a la que pertenece.');
  }
  const estructura = await buscarEstructuraExistente(estructuraId);
  if (!estructura) {
    throw new HttpError(400, 'La estructura seleccionada no existe.');
  }

  const techoPresupuesto = Number(input.techoPresupuesto);
  if (!Number.isFinite(techoPresupuesto) || techoPresupuesto < 0) {
    throw new HttpError(400, 'Ingresa un techo presupuestario válido.');
  }

  const fechaPaccTexto = texto(input.fechaPacc);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fechaPaccTexto)) {
    throw new HttpError(400, 'Selecciona la fecha límite para actualizar el PACC.');
  }
  const fechaPacc = new Date(`${fechaPaccTexto}T00:00:00.000Z`);
  if (Number.isNaN(fechaPacc.getTime())) {
    throw new HttpError(400, 'Selecciona una fecha límite válida para el PACC.');
  }

  const activa =
    typeof input.activa === 'boolean' ? input.activa : activaPorDefecto;

  const usuarioIds = Array.isArray(input.usuarioIds)
    ? [...new Set(input.usuarioIds.map(texto).filter(Boolean))]
    : [];

  if (usuarioIds.length > 0) {
    const existentes = await buscarUsuariosExistentes(usuarioIds);
    if (existentes.length !== usuarioIds.length) {
      throw new HttpError(
        400,
        'Uno o más usuarios seleccionados no existen.',
      );
    }
  }

  return {
    nombre,
    descripcion: texto(input.descripcion),
    estructuraId,
    techoPresupuesto,
    fechaPacc,
    activa,
    usuarioIds,
  };
}

export async function crearUnidad(input: UnidadInput): Promise<UnidadAdminDto> {
  const datos = await validarUnidad(input, true);
  const { usuarioIds, ...campos } = datos;

  const creada = await crearUnidadAdmin(campos, usuarioIds);
  return toAdminDto(creada);
}

export async function actualizarUnidad(
  unidadId: string,
  input: UnidadInput,
): Promise<UnidadAdminDto> {
  const existente = await buscarUnidadAdminPorId(unidadId);
  if (!existente) {
    throw new HttpError(404, 'Unidad administrativa no encontrada.');
  }

  const datos = await validarUnidad(input, existente.activo ?? true);
  const { usuarioIds, ...campos } = datos;

  const actualizada = await actualizarUnidadAdmin(
    unidadId,
    campos,
    usuarioIds,
  );
  return toAdminDto(actualizada);
}

export async function activarUnidad(
  unidadId: string,
): Promise<UnidadAdminDto> {
  const existente = await buscarUnidadAdminPorId(unidadId);
  if (!existente) {
    throw new HttpError(404, 'Unidad administrativa no encontrada.');
  }

  const actualizada = await cambiarEstadoUnidad(unidadId, true);
  return toAdminDto(actualizada);
}

export async function desactivarUnidad(
  unidadId: string,
): Promise<UnidadAdminDto> {
  const existente = await buscarUnidadAdminPorId(unidadId);
  if (!existente) {
    throw new HttpError(404, 'Unidad administrativa no encontrada.');
  }

  const actualizada = await cambiarEstadoUnidad(unidadId, false);
  return toAdminDto(actualizada);
}
