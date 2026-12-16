import { NextFunction, Request, Response } from 'express';
import { HttpError } from '../http-error';

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction,
) {
  const status = err instanceof HttpError ? err.status : 500;
  const message =
    err instanceof HttpError ? err.message : 'Error interno del servidor';

  if (status >= 500) console.error(err);

  res.status(status).json({ success: false, error: message, message });
}
