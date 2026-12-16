import { Router } from 'express';
import {
  activa,
  crear,
  listar,
  restaurar,
} from '../controllers/versiones.controller';

export const versionesRouter = Router();

/**
 * Endpoints de versiones del PACC (pantalla `configuracion/historial-versiones`).
 *  GET  /api/versiones?page=&pageSize=&anio=
 *  GET  /api/versiones/activa
 *  POST /api/versiones
 *  POST /api/versiones/:id/restaurar
 */
versionesRouter.get('/', listar);
versionesRouter.get('/activa', activa);
versionesRouter.post('/', crear);
versionesRouter.post('/:id/restaurar', restaurar);
