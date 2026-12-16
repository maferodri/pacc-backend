import { NextFunction, Request, Response } from 'express';
import { listarUnidadesActivas } from '../services/unidad.service';

export async function listarUnidades(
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
