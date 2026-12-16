import { NextFunction, Request, Response } from 'express';
import {
  activarEstructura,
  actualizarEstructura,
  crearEstructura,
  desactivarEstructura,
  listarEstructuras,
} from '../services/estructura.service';
import type {
  ActualizarEstructuraInput,
  CrearEstructuraInput,
} from '../types/estructura.types';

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
    const result = await listarEstructuras({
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
    const estructura = await crearEstructura(
      req.body as CrearEstructuraInput,
    );
    res.status(201).json({ data: estructura, success: true, error: '' });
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
    const estructura = await actualizarEstructura(
      String(req.params.id),
      req.body as ActualizarEstructuraInput,
    );
    res.json({ data: estructura, success: true, error: '' });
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
    const estructura = await activarEstructura(String(req.params.id));
    res.json({ data: estructura, success: true, error: '' });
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
    const estructura = await desactivarEstructura(String(req.params.id));
    res.json({ data: estructura, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}
