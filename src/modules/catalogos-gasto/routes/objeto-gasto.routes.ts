import { Router } from 'express';
import { listarObjetos } from '../controllers/objeto-gasto.controller';

export const catalogosGastoRouter = Router();

/** GET /api/catalogos-gasto/objetos -> catálogo de objetos de gasto para comboboxes. */
catalogosGastoRouter.get('/objetos', listarObjetos);
