import { Router } from 'express';
import {
  activar,
  actualizar,
  crear,
  desactivar,
  listar,
} from '../controllers/estructura.controller';

export const estructuraRouter = Router();

/**
 * Endpoints de estructuras organizativas (pantalla `sadmin/estructuras`).
 *  GET    /api/organizacion/estructuras?page=&pageSize=&search=&estado=
 *  POST   /api/organizacion/estructuras
 *  PUT    /api/organizacion/estructuras/:id
 *  PATCH  /api/organizacion/estructuras/:id/activar
 *  PATCH  /api/organizacion/estructuras/:id/desactivar
 */
estructuraRouter.get('/', listar);
estructuraRouter.post('/', crear);
estructuraRouter.put('/:id', actualizar);
estructuraRouter.patch('/:id/activar', activar);
estructuraRouter.patch('/:id/desactivar', desactivar);
