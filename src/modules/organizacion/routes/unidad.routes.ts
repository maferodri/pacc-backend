import { Router } from 'express';
import {
  activar,
  actualizar,
  crear,
  desactivar,
  listar,
  listarOpciones,
} from '../controllers/unidad.controller';
import { estructuraRouter } from './estructura.routes';

export const organizacionRouter = Router();

/**
 * Estructuras organizativas (pantalla `sadmin/estructuras`).
 *  GET    /api/organizacion/estructuras?page=&pageSize=&search=&estado=
 *  POST   /api/organizacion/estructuras
 *  PUT    /api/organizacion/estructuras/:id
 *  PATCH  /api/organizacion/estructuras/:id/activar
 *  PATCH  /api/organizacion/estructuras/:id/desactivar
 */
organizacionRouter.use('/estructuras', estructuraRouter);

/**
 * Unidades administrativas.
 *  GET    /api/organizacion/unidades/opciones -> activas para selectores
 *  GET    /api/organizacion/unidades?page=&pageSize=&search=&estado=
 *  POST   /api/organizacion/unidades
 *  PUT    /api/organizacion/unidades/:id
 *  PATCH  /api/organizacion/unidades/:id/activar
 *  PATCH  /api/organizacion/unidades/:id/desactivar
 */
organizacionRouter.get('/unidades/opciones', listarOpciones);
organizacionRouter.get('/unidades', listar);
organizacionRouter.post('/unidades', crear);
organizacionRouter.put('/unidades/:id', actualizar);
organizacionRouter.patch('/unidades/:id/activar', activar);
organizacionRouter.patch('/unidades/:id/desactivar', desactivar);
