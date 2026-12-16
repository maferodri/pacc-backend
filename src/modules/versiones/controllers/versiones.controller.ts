import { NextFunction, Request, Response } from 'express';
import {
  crearVersion,
  listarVersiones,
  obtenerVersionActiva,
  restaurarVersion,
} from '../services/versiones.service';
import type { CrearVersionInput } from '../types/versiones.types';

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
    const result = await listarVersiones({
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 10,
      anio: textoQuery(req.query.anio),
    });
    res.json({ ...result, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

export async function activa(
  _req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const version = await obtenerVersionActiva();
    res.json({ data: version, success: true, error: '' });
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
    const version = await crearVersion(req.body as CrearVersionInput);
    res.status(201).json({ data: version, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

export async function restaurar(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const version = await restaurarVersion(String(req.params.id));
    res.json({ data: version, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}
