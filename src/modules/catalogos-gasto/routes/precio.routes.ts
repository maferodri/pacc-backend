import { Router } from 'express';
import {
  actualizarPreciosController,
  listarPreciosController,
  listarUnidadesPreciosController,
} from '../controllers/precio.controller';

export const preciosRouter = Router();

/**
 * Endpoints del catálogo de precios recomendados (scope GLOBAL).
 *  GET  /api/catalogos-gasto/precios?scope=GLOBAL&page=&pageSize=&search=&group=&subgroup=&expenseObject=&unit=
 *  GET  /api/catalogos-gasto/precios/unidades
 *  POST /api/catalogos-gasto/precios/actualizar
 */
preciosRouter.get('/precios', listarPreciosController);
preciosRouter.get('/precios/unidades', listarUnidadesPreciosController);
preciosRouter.post('/precios/actualizar', actualizarPreciosController);
