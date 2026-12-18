import { NextFunction, Request, Response } from 'express';
import {
  listarMovimientos,
  obtenerMovimiento,
} from '../services/historial.service';

function textoQuery(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : undefined;
}

export async function listar(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await listarMovimientos({
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 10,
      departamento: textoQuery(req.query.departamento),
      desde: textoQuery(req.query.desde),
      hasta: textoQuery(req.query.hasta),
      estado: textoQuery(req.query.estado),
      search: textoQuery(req.query.search),
    });
    res.json({ ...result, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

export async function obtener(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const item = await obtenerMovimiento(String(req.params.id));
    res.json({ data: item, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}
