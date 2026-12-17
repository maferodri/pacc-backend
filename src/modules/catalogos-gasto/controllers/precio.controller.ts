import { NextFunction, Request, Response } from 'express';
import {
  actualizarPrecios,
  listarPrecios,
  listarUnidadesPrecios,
} from '../services/precio.service';
import type { ActualizarPreciosInput } from '../types/precio.types';

function textoQuery(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : undefined;
}

export async function listarPreciosController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await listarPrecios({
      scope: textoQuery(req.query.scope),
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 10,
      search: textoQuery(req.query.search),
      group: textoQuery(req.query.group),
      subgroup: textoQuery(req.query.subgroup),
      expenseObject: textoQuery(req.query.expenseObject),
      unit: textoQuery(req.query.unit),
      status: textoQuery(req.query.status),
    });
    res.json({ ...result, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

export async function listarUnidadesPreciosController(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const unidades = await listarUnidadesPrecios();
    res.json({ data: unidades, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

export async function actualizarPreciosController(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await actualizarPrecios(
      req.body as ActualizarPreciosInput,
    );
    res.json({ data: result, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}
