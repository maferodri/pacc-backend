export interface UnidadAdministrativaDto {
  unidad_id: string;
  nombre: string;
  descripcion: string;
  techo_presupuesto: number | null;
  fecha_pacc: string | null;
  activo: boolean;
}
