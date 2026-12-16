import { NextFunction, Request, Response } from 'express';
import {
  activarUsuario,
  actualizarUsuario,
  crearUsuario,
  desactivarUsuario,
  listarUsuarios,
} from '../services/usuario.service';
import type {
  ActualizarUsuarioInput,
  CrearUsuarioInput,
} from '../types/usuario.types';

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
    const result = await listarUsuarios({
      page: Number(req.query.page) || 1,
      pageSize: Number(req.query.pageSize) || 10,
      search: textoQuery(req.query.search),
      rol: textoQuery(req.query.rol),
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
    const usuario = await crearUsuario(req.body as CrearUsuarioInput);
    res.status(201).json({ data: usuario, success: true, error: '' });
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
    const usuario = await actualizarUsuario(
      String(req.params.id),
      req.body as ActualizarUsuarioInput,
    );
    res.json({ data: usuario, success: true, error: '' });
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
    const usuario = await desactivarUsuario(String(req.params.id));
    res.json({ data: usuario, success: true, error: '' });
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
    const usuario = await activarUsuario(String(req.params.id));
    res.json({ data: usuario, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}
