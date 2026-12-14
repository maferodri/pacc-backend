/**
 * Permisos del sistema.
 *
 * Viven solo en código (no hay tabla de permisos en la BD). Los roles del
 * login están en `Frontend/src/shared/models/roles.ts`; aquí solo se detallan
 * los permisos que otorga cada uno y se guardan en la descripción del rol.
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
