import { Router } from 'express';
import { trasladar } from '../controllers/reasignacion.controller';

export const reasignacionRouter = Router();

/**
 * Reasignación de presupuesto entre ítems del PACC.
 *  POST /api/reasignacion/traslados
 *    body: { origenes: [{ paccId, monto }], destinos: [{ unidadId, items: [{ paccId, monto }] }], motivo }
 *    response: { data: ResultadoDto, success: true, error: '' }
 */
reasignacionRouter.post('/traslados', trasladar);
