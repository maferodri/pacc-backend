import { Router } from 'express';
import {
  actualizar,
  crear,
  desactivar,
  listar,
} from '../controllers/usuario.controller';

export const seguridadRouter = Router();

/**
 * Endpoints de gestión de usuarios (pantalla de super administrador).
 *  GET   /api/seguridad/usuarios?page=&pageSize=&search=&rol=&estado=
 *  POST  /api/seguridad/usuarios
 *  PUT   /api/seguridad/usuarios/:id
 *  PATCH /api/seguridad/usuarios/:id/desactivar
 */
seguridadRouter.get('/usuarios', listar);
seguridadRouter.post('/usuarios', crear);
seguridadRouter.put('/usuarios/:id', actualizar);
seguridadRouter.patch('/usuarios/:id/desactivar', desactivar);
