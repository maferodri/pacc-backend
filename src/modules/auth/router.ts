import { Router } from 'express';
import { iniciarSesion, listarUsuariosLogin } from './service';

/**
 * Endpoints del login provisional.
 *  GET  /auth/usuarios  -> lista seleccionable de usuarios activos
 *  POST /auth/login     -> { usuario_id } responde la sesión simulada
 */
export const authRouter = Router();

authRouter.get('/usuarios', async (_req, res, next) => {
  try {
    const usuarios = await listarUsuariosLogin();
    res.json({ data: usuarios });
  } catch (error) {
    next(error);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const { usuario_id } = req.body as { usuario_id?: unknown };

    if (typeof usuario_id !== 'string' || usuario_id.length === 0) {
      res.status(400).json({ success: false, message: 'usuario_id es requerido' });
      return;
    }

    const sesion = await iniciarSesion(usuario_id);

    if (!sesion) {
      res.status(404).json({ success: false, message: 'Usuario no encontrado o inactivo' });
      return;
    }

    res.json({ data: sesion });
  } catch (error) {
    next(error);
  }
});
