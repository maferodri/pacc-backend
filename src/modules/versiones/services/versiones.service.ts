import { randomUUID } from 'node:crypto';
import { HttpError } from '../../../shared/http-error';
import {
  buscarUsuariosPorIds,
  buscarUsuarioIdPorCorreo,
  buscarUsuarioIdPorId,
  buscarVersionActiva as buscarVersionActivaRepository,
  buscarVersionPorId,
  contarVersionesDerivadas,
  crearVersionConCopia,
  listarVersiones as listarVersionesRepository,
  listarVersionesParaNumero,
  volverVersionAnterior,
} from '../repositories/versiones.repository';
import type {
  CrearVersionInput,
  ListarVersionesParams,
  TipoVersionPacc,
  VersionPaccDto,
  VersionPaccPaginado,
  VersionRow,
} from '../types/versiones.types';

const TIPOS_VERSION: TipoVersionPacc[] = [
  'ORIGINAL',
  'COPIA',
  'RESTAURACION',
];

function texto(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function esUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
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

function normalizarTipo(tipo: string | null): TipoVersionPacc {
  const normalizado = texto(tipo).toUpperCase();
  return TIPOS_VERSION.includes(normalizado as TipoVersionPacc)
    ? (normalizado as TipoVersionPacc)
    : 'ORIGINAL';
}

function validarAnio(anio: number | null): number {
  if (typeof anio !== 'number' || !Number.isInteger(anio) || anio <= 0) {
    throw new HttpError(400, 'La versión no tiene un año válido.');
  }
  return anio;
}

function validarMotivo(value: unknown): string {
  const motivo = texto(value);
  if (!motivo) {
    throw new HttpError(400, 'El motivo es requerido.');
  }
  if (motivo.length < 10) {
    throw new HttpError(400, 'El motivo debe tener al menos 10 caracteres.');
  }
  return motivo;
}

function construirMapaNombres(
  usuarios: {
    usuario_id: string;
    primer_nombre: string | null;
    segundo_nombre: string | null;
    primer_apellido: string | null;
    segundo_apellido: string | null;
  }[],
): Map<string, string> {
  return new Map(
    usuarios.map((usuario) => [
      usuario.usuario_id,
      nombreCompleto(usuario),
    ]),
  );
}

/**
 * Calcula el número de versión recorriendo la cadena `version_base_id`
 * (la cadena se mantiene lineal: V1 -> V2 -> V3...).
 */
async function obtenerMapaNumerosVersiones(): Promise<Map<string, number>> {
  const versiones = await listarVersionesParaNumero();
  const porId = new Map(versiones.map((v) => [v.version_id, v]));
  const numeros = new Map<string, number>();

  const calcular = (versionId: string, visitando: Set<string>): number => {
    const cacheado = numeros.get(versionId);
    if (cacheado !== undefined) return cacheado;

    const version = porId.get(versionId);
    if (!version) return 0;

    if (visitando.has(versionId)) return 1;
    visitando.add(versionId);

    const numero = version.version_base_id
      ? calcular(version.version_base_id, visitando) + 1
      : 1;

    visitando.delete(versionId);
    numeros.set(versionId, numero);
    return numero;
  };

  for (const version of versiones) {
    calcular(version.version_id, new Set());
  }

  return numeros;
}

function toDto(
  version: VersionRow,
  versionNumber: number,
  usuarioId: string | null,
  nombresUsuarios: Map<string, string>,
): VersionPaccDto {
  const isCurrent = version.version_activa ?? false;
  return {
    id: version.version_id,
    versionNumber,
    name: version.nombre ?? '',
    type: normalizarTipo(version.tipo),
    reason: version.descripcion ?? '',
    createdBy:
      usuarioId !== null ? (nombresUsuarios.get(usuarioId) ?? '') : '',
    createdAt: version.fecha_registro
      ? version.fecha_registro.toISOString()
      : '',
    isCurrent,
    isEditable: isCurrent,
    restoredFromId: version.version_base_id ?? null,
    year: version.anio ?? null,
  };
}

function paginacion(total: number, page: number, pageSize: number) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  return {
    pageNumber: page,
    pageSize,
    totalCount: total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}

async function resolverUsuarioRegistra(
  referencia: unknown,
): Promise<string | null> {
  const valor = texto(referencia);
  if (!valor) return null;

  if (esUuid(valor)) {
    const porId = await buscarUsuarioIdPorId(valor);
    if (porId) return porId.usuario_id;
  }

  const porCorreo = await buscarUsuarioIdPorCorreo(valor);
  return porCorreo?.usuario_id ?? null;
}

async function buscarVersionExistente(versionId: string, mensaje: string) {
  if (!esUuid(versionId)) throw new HttpError(404, mensaje);
  const version = await buscarVersionPorId(versionId);
  if (!version) throw new HttpError(404, mensaje);
  return version;
}

async function construirDto(version: VersionRow): Promise<VersionPaccDto> {
  const [numeros, usuarios] = await Promise.all([
    obtenerMapaNumerosVersiones(),
    version.usuario_registra
      ? buscarUsuariosPorIds([version.usuario_registra])
      : Promise.resolve([]),
  ]);

  return toDto(
    version,
    numeros.get(version.version_id) ?? 0,
    version.usuario_registra,
    construirMapaNombres(usuarios),
  );
}

export async function listarVersiones(
  params: ListarVersionesParams,
): Promise<VersionPaccPaginado> {
  const page = Math.max(1, Math.floor(params.page) || 1);
  const pageSize = Math.min(
    200,
    Math.max(1, Math.floor(params.pageSize) || 10),
  );

  let anio: number | undefined;
  const anioTexto = texto(params.anio);
  if (anioTexto) {
    const parsed = Number(anioTexto);
    if (!Number.isInteger(parsed) || parsed <= 0) {
      throw new HttpError(400, 'El año debe ser un número entero válido.');
    }
    anio = parsed;
  }

  const [todas, numeros] = await Promise.all([
    listarVersionesRepository({ anio }),
    obtenerMapaNumerosVersiones(),
  ]);

  const ordenadas = [...todas].sort((a, b) => {
    const diferencia =
      (numeros.get(b.version_id) ?? 0) - (numeros.get(a.version_id) ?? 0);
    if (diferencia !== 0) return diferencia;
    return b.version_id.localeCompare(a.version_id);
  });

  const total = ordenadas.length;
  const items = ordenadas.slice((page - 1) * pageSize, page * pageSize);

  const usuarioIds = [
    ...new Set(
      items
        .map((item) => item.usuario_registra)
        .filter((id): id is string => id !== null),
    ),
  ];
  const usuarios = await buscarUsuariosPorIds(usuarioIds);
  const nombresUsuarios = construirMapaNombres(usuarios);

  return {
    data: items.map((item) =>
      toDto(
        item,
        numeros.get(item.version_id) ?? 0,
        item.usuario_registra,
        nombresUsuarios,
      ),
    ),
    pagination: paginacion(total, page, pageSize),
  };
}

export async function obtenerVersionActiva(): Promise<VersionPaccDto> {
  const version = await buscarVersionActivaRepository();
  if (!version) {
    throw new HttpError(404, 'No hay una versión activa del PACC.');
  }
  return construirDto(version);
}

export async function crearVersion(
  input: CrearVersionInput,
): Promise<VersionPaccDto> {
  const name = texto(input.name);
  if (!name) {
    throw new HttpError(400, 'El nombre de la nueva versión es requerido.');
  }

  const reason = validarMotivo(input.reason);
  const activa = await buscarVersionActivaRepository();
  if (!activa) {
    throw new HttpError(400, 'No hay una versión activa del PACC.');
  }

  const anio = validarAnio(activa.anio);
  const usuarioRegistra = await resolverUsuarioRegistra(input.usuarioId);

  const creada = await crearVersionConCopia({
    versionId: randomUUID(),
    versionBaseId: activa.version_id,
    nombre: name,
    descripcion: reason,
    anio,
    usuarioRegistra,
  });

  return construirDto(creada);
}

/**
 * Restauración paso a paso: solo se puede volver a la versión que es base de
 * la vigente actual. Descarta la vigente y reactiva la anterior.
 */
export async function restaurarVersion(
  versionId: string,
): Promise<VersionPaccDto> {
  const activa = await buscarVersionActivaRepository();
  if (!activa) {
    throw new HttpError(404, 'No hay una versión activa del PACC.');
  }

  if (!activa.version_base_id) {
    throw new HttpError(
      400,
      'La versión vigente no tiene una versión anterior.',
    );
  }

  const objetivo = await buscarVersionExistente(
    versionId,
    'Versión no encontrada.',
  );

  if (objetivo.version_id !== activa.version_base_id) {
    throw new HttpError(
      400,
      'Solo se puede volver a la versión inmediatamente anterior.',
    );
  }

  const derivadas = await contarVersionesDerivadas(activa.version_id);
  if (derivadas > 0) {
    throw new HttpError(
      400,
      'La versión vigente tiene versiones posteriores dependientes.',
    );
  }

  const actualizada = await volverVersionAnterior({
    versionActualId: activa.version_id,
    versionAnteriorId: objetivo.version_id,
  });

  return construirDto(actualizada);
}
