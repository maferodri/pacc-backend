import { Router } from 'express';
import {
  activar,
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
 *  PATCH /api/seguridad/usuarios/:id/activar
 */
seguridadRouter.get('/usuarios', listar);
seguridadRouter.post('/usuarios', crear);
seguridadRouter.put('/usuarios/:id', actualizar);
seguridadRouter.patch('/usuarios/:id/desactivar', desactivar);
seguridadRouter.patch('/usuarios/:id/activar', activar);
