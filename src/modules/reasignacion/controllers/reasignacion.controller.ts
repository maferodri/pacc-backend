import { NextFunction, Request, Response } from 'express';
import { crearTraslado } from '../services/reasignacion.service';
import type { CrearTrasladoInput } from '../types/reasignacion.types';

/**
 * POST /api/reasignacion/traslados
 * Body: { origenes: [{ paccId, monto }], destinos: [{ unidadId, items: [{ paccId, monto }] }], motivo }
 */
export async function trasladar(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const resultado = await crearTraslado(req.body as CrearTrasladoInput);
    res.status(201).json({ data: resultado, success: true, error: '' });
  } catch (error) {
    next(error);
  }
}
