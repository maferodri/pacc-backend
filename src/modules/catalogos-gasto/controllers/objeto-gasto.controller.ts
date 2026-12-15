import { NextFunction, Request, Response } from 'express';
import { listarObjetosGasto } from '../services/objeto-gasto.service';

export async function listarObjetos(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const objetos = await listarObjetosGasto();
    res.json({ data: objetos, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}
