import { randomUUID } from 'node:crypto';
import { prisma } from '../../config/prisma';

/**
 * Login PROVISIONAL (sin contraseña ni JWT): solo devuelve el usuario
 * seleccionado de una lista. Debe reemplazarse por autenticación real.
 */

export type UsuarioLogin = {
  usuario_id: string;
  nombre_completo: string;
  correo: string | null;
  activo: boolean | null;
  roles: { rol_id: string; nombre: string | null }[];
  unidades: { unidad_id: string; nombre: string | null }[];
};

/** Usuarios activos para poblar la lista seleccionable del login. */
export async function listarUsuariosLogin(): Promise<UsuarioLogin[]> {
  const usuarios = await prisma.usuarios.findMany({
    where: { activo: true },
    orderBy: [{ primer_apellido: 'asc' }, { primer_nombre: 'asc' }],
    select: {
      usuario_id: true,
      primer_nombre: true,
      segundo_nombre: true,
      primer_apellido: true,
      segundo_apellido: true,
      correo: true,
      activo: true,
      Roles: { select: { rol_id: true, nombre: true } },
      Usuario_unidad: {
        where: { activo: true },
        select: { Unidad_administrativa: { select: { unidad_id: true, nombre: true } } },
      },
    },
  });

  return usuarios.map((u) => ({
    usuario_id: u.usuario_id,
    nombre_completo: [
      u.primer_nombre,
      u.segundo_nombre,
      u.primer_apellido,
      u.segundo_apellido,
    ]
      .filter(Boolean)
      .join(' '),
    correo: u.correo,
    activo: u.activo,
    roles: u.Roles.map((r) => ({ rol_id: r.rol_id, nombre: r.nombre })),
    unidades: u.Usuario_unidad
      .map((uu) => uu.Unidad_administrativa)
      .filter((unidad): unidad is { unidad_id: string; nombre: string | null } => unidad !== null),
  }));
}

export type SesionLogin = UsuarioLogin & { token: string };

/** "Inicia sesión" como el usuario indicado. Token opaco temporal. */
export async function iniciarSesion(usuarioId: string): Promise<SesionLogin | null> {
  const [usuario] = (await listarUsuariosLogin()).filter((u) => u.usuario_id === usuarioId);
  if (!usuario) return null;
  return { ...usuario, token: randomUUID() };
}
