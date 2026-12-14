/**
 * Permisos del sistema.
 *
 * Viven solo en código (no hay tabla de permisos en la BD), replicando
 * lo definido en el frontend: `Frontend/src/views/sadmin/roles/schema.ts`.
 * Los roles de la BD se describen incluyendo los permisos que otorgan.
 */
export const PERMISOS = [
  'Crear PACC',
  'Editar Consolidados',
  'Modificar Techos Presupuestarios',
  'Reasignar Presupuestos',
  'Extender Fechas Límite',
  'Manejar Usuarios',
] as const;

export type Permiso = (typeof PERMISOS)[number];
