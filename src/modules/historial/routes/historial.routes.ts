import { Router } from 'express';
import { listar, obtener } from '../controllers/historial.controller';

export const historialRouter = Router();

/**
 * Historial de movimientos y reasignaciones de presupuesto.
 *  GET /api/historial/movimientos?page=&pageSize=&departamento=&desde=&hasta=&estado=&search=
 *  GET /api/historial/movimientos/:id
 */
historialRouter.get('/movimientos', listar);
historialRouter.get('/movimientos/:id', obtener);
