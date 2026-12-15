export interface ObjetoGastoDto {
  objeto_gasto_id: number;
  codigo: string;
  nombre: string;
}

export interface ObjetoGastoCatalogo {
  objeto_gasto_id: number;
  codigo: string | null;
  nombre: string | null;
}
