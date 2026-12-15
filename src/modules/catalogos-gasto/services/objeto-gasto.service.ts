import { HttpError } from '../../../shared/http-error';
import {
  buscarObjetoGastoPorCodigo,
  listarObjetosGasto as listarObjetosGastoRepository,
} from '../repositories/objeto-gasto.repository';
import type {
  ObjetoGastoCatalogo,
  ObjetoGastoDto,
} from '../types/objeto-gasto.types';

function toDto(objeto: ObjetoGastoCatalogo): ObjetoGastoDto {
  return {
    objeto_gasto_id: objeto.objeto_gasto_id,
    codigo: objeto.codigo ?? '',
    nombre: objeto.nombre ?? '',
  };
}

export async function listarObjetosGasto(): Promise<ObjetoGastoDto[]> {
  const objetos = await listarObjetosGastoRepository();
  return objetos.map(toDto);
}

export async function obtenerObjetoGastoPorCodigo(
  codigo: string,
): Promise<ObjetoGastoDto> {
  const objeto = await buscarObjetoGastoPorCodigo(codigo);
  if (!objeto) {
    throw new HttpError(
      400,
      `El objeto de gasto "${codigo}" no existe en el catálogo`,
    );
  }
  return toDto(objeto);
}
