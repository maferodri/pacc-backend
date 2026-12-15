import { Router } from 'express';
import { listarUnidades } from '../controllers/unidad.controller';

export const organizacionRouter = Router();

/** GET /api/organizacion/unidades -> unidades activas para el selector de la pantalla de jefes. */
organizacionRouter.get('/unidades', listarUnidades);
