import { NextFunction, Request, Response } from 'express';
import {
  actualizarPacItem,
  crearPacItem,
  eliminarPacItem,
  enviarPacc,
  listarPaccConsolidado,
  listarPacItems,
  obtenerPacItem,
} from '../services/pacc.service';
import type {
  CrearPacItemInput,
  EnviarPaccInput,
  PaccActualizarInput,
} from '../types/pacc.types';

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
    const result = await listarPacItems({
      unidadId: textoQuery(req.query.unidad_id),
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 10,
    });
    res.json({ ...result, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

export async function listarConsolidado(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await listarPaccConsolidado({
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 10,
      search: textoQuery(req.query.search),
      departamento: textoQuery(req.query.departamento),
      objetoGasto: textoQuery(req.query.objeto_gasto),
      periodo: textoQuery(req.query.periodo),
      estado: textoQuery(req.query.estado),
      correlativoPoa: textoQuery(req.query.correlativo_poa),
      versionId: textoQuery(req.query.version_id),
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
    const item = await obtenerPacItem(String(req.params.id));
    res.json({ data: item, success: true, error: '' });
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
    const item = await crearPacItem(req.body as CrearPacItemInput);
    res.status(201).json({ data: item, success: true, error: '' });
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
    const item = await actualizarPacItem(
      String(req.params.id),
      req.body as PaccActualizarInput,
    );
    res.json({ data: item, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

export async function eliminar(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    await eliminarPacItem(String(req.params.id));
    res.json({ data: null, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}

export async function enviar(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = await enviarPacc(req.body as EnviarPaccInput);
    res.json({ data: result, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}
