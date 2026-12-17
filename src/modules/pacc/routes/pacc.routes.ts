import { Router } from 'express';
import {
  actualizar,
  crear,
  eliminar,
  enviar,
  listar,
  listarConsolidado,
  obtener,
} from '../controllers/pacc.controller';

export const paccRouter = Router();

/**
 * Endpoints del PACC de una unidad (pantalla de jefes) y del consolidado.
 *  GET    /api/pacc?unidad_id=&page=&pageSize=
 *  GET    /api/pacc/consolidado?page=&pageSize=&search=&departamento=&objeto_gasto=&periodo=&estado=&correlativo_poa=&version_id=
 *  GET    /api/pacc/:id
 *  POST   /api/pacc
 *  PUT    /api/pacc/:id
 *  DELETE /api/pacc/:id
 *  POST   /api/pacc/enviar
 */
paccRouter.get('/', listar);
paccRouter.get('/consolidado', listarConsolidado);
paccRouter.post('/enviar', enviar);
paccRouter.get('/:id', obtener);
paccRouter.post('/', crear);
paccRouter.put('/:id', actualizar);
paccRouter.delete('/:id', eliminar);
