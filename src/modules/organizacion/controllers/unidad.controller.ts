import { NextFunction, Request, Response } from 'express';
import {
  activarUnidad,
  actualizarUnidad,
  crearUnidad,
  desactivarUnidad,
  listarUnidadesActivas,
  listarUnidadesAdmin,
} from '../services/unidad.service';
import type { UnidadInput } from '../types/unidad.types';

function textoQuery(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : undefined;
}

/** GET /api/organizacion/unidades/opciones -> unidades activas para selectores. */
export async function listarOpciones(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const unidades = await listarUnidadesActivas();
    res.json({ data: unidades, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

/** GET /api/organizacion/unidades?page=&pageSize=&search=&estado= */
export async function listar(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await listarUnidadesAdmin({
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 10,
      search: textoQuery(req.query.search),
      estado: textoQuery(req.query.estado),
    });
    res.json({ ...result, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

export async function crear(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const unidad = await crearUnidad(req.body as UnidadInput);
    res.status(201).json({ data: unidad, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

export async function actualizar(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const unidad = await actualizarUnidad(
      String(req.params.id),
      req.body as UnidadInput,
    );
    res.json({ data: unidad, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

export async function activar(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const unidad = await activarUnidad(String(req.params.id));
    res.json({ data: unidad, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

export async function desactivar(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const unidad = await desactivarUnidad(String(req.params.id));
    res.json({ data: unidad, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}
