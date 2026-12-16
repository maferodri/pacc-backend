import { HttpError } from '../../../shared/http-error';
import {
  actualizarEstructura as actualizarEstructuraRepository,
  buscarEstructuraPorCodigo,
  buscarEstructuraPorId,
  cambiarEstadoEstructura,
  crearEstructura as crearEstructuraRepository,
  listarEstructuras as listarEstructurasRepository,
} from '../repositories/estructura.repository';
import type {
  ActualizarEstructuraInput,
  CrearEstructuraInput,
  EstructuraConRelaciones,
  EstructuraDto,
  EstructurasPaginado,
  ListarEstructurasParams,
} from '../types/estructura.types';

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

function toDto(estructura: EstructuraConRelaciones): EstructuraDto {
  const usuario = estructura.Usuarios;

  return {
    id: estructura.estructura_id,
    codigo: estructura.codigo ?? '',
    descripcion: estructura.descripcion ?? '',
    activo: estructura.activo ?? false,
    usuarioRegistraId: estructura.usuario_registra ?? '',
    usuarioRegistra: usuario
      ? {
          id: usuario.usuario_id,
          nombre: nombreCompleto(usuario),
          correo: usuario.correo ?? '',
        }
      : null,
    fechaRegistro: estructura.fecha_registro
      ? estructura.fecha_registro.toISOString().slice(0, 10)
      : '',
  };
}

export async function listarEstructuras(
  params: ListarEstructurasParams,
): Promise<EstructurasPaginado> {
  const page = Math.max(1, Math.floor(params.page) || 1);
  const pageSize = Math.min(
    200,
    Math.max(1, Math.floor(params.pageSize) || 10),
  );
  const search = texto(params.search);
  const estado = texto(params.estado);

  const { total, items } = await listarEstructurasRepository({
    search: search || undefined,
    estado: estado || undefined,
    skip: (page - 1) * pageSize,
    take: pageSize,
  });

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return {
    data: items.map(toDto),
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

export async function crearEstructura(
  input: CrearEstructuraInput,
): Promise<EstructuraDto> {
  const codigo = texto(input.codigo).toUpperCase();
  const descripcion = texto(input.descripcion);
  const activo = typeof input.activo === 'boolean' ? input.activo : true;

  if (!codigo) {
    throw new HttpError(400, 'Ingresa el código de la estructura.');
  }
  if (!descripcion) {
    throw new HttpError(400, 'Ingresa la descripción de la estructura.');
  }

  const duplicado = await buscarEstructuraPorCodigo(codigo);
  if (duplicado) {
    throw new HttpError(400, 'Ya existe una estructura con ese código.');
  }

  const creada = await crearEstructuraRepository({
    codigo,
    descripcion,
    activo,
  });

  return toDto(creada);
}

export async function actualizarEstructura(
  estructuraId: string,
  input: ActualizarEstructuraInput,
): Promise<EstructuraDto> {
  const existente = await buscarEstructuraPorId(estructuraId);
  if (!existente) {
    throw new HttpError(404, 'Estructura no encontrada.');
  }

  const codigo = texto(input.codigo).toUpperCase();
  const descripcion = texto(input.descripcion);
  const activo =
    typeof input.activo === 'boolean'
      ? input.activo
      : (existente.activo ?? true);

  if (!codigo) {
    throw new HttpError(400, 'Ingresa el código de la estructura.');
  }
  if (!descripcion) {
    throw new HttpError(400, 'Ingresa la descripción de la estructura.');
  }

  const duplicado = await buscarEstructuraPorCodigo(codigo, estructuraId);
  if (duplicado) {
    throw new HttpError(400, 'Ya existe una estructura con ese código.');
  }

  const actualizada = await actualizarEstructuraRepository(estructuraId, {
    codigo,
    descripcion,
    activo,
  });

  return toDto(actualizada);
}

export async function activarEstructura(
  estructuraId: string,
): Promise<EstructuraDto> {
  const existente = await buscarEstructuraPorId(estructuraId);
  if (!existente) {
    throw new HttpError(404, 'Estructura no encontrada.');
  }

  const actualizada = await cambiarEstadoEstructura(estructuraId, true);
  return toDto(actualizada);
}

export async function desactivarEstructura(
  estructuraId: string,
): Promise<EstructuraDto> {
  const existente = await buscarEstructuraPorId(estructuraId);
  if (!existente) {
    throw new HttpError(404, 'Estructura no encontrada.');
  }

  const actualizada = await cambiarEstadoEstructura(estructuraId, false);
  return toDto(actualizada);
}
