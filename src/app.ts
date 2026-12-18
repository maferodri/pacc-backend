import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { corsOptions } from './config/cors';
import { checkDatabase } from './shared/db';
import { errorHandler } from './shared/middlewares/error-handler';
import { authRouter } from './modules/auth/router';
import { organizacionRouter } from './modules/organizacion/routes/unidad.routes';
import { catalogosGastoRouter } from './modules/catalogos-gasto/routes/objeto-gasto.routes';
import { preciosRouter } from './modules/catalogos-gasto/routes/precio.routes';
import { paccRouter } from './modules/pacc/routes/pacc.routes';
import { seguridadRouter } from './modules/seguridad/routes/usuario.routes';
import { versionesRouter } from './modules/versiones/routes/versiones.routes';
import { reasignacionRouter } from './modules/reasignacion/routes/reasignacion.routes';
import { historialRouter } from './modules/historial/routes/historial.routes';

const app = express();

app.use(helmet());
app.use(cors(corsOptions));
app.use(morgan('dev'));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/auth', authRouter);
app.use('/api/organizacion', organizacionRouter);
app.use('/api/catalogos-gasto', catalogosGastoRouter);
app.use('/api/catalogos-gasto', preciosRouter);
app.use('/api/pacc', paccRouter);
app.use('/api/seguridad', seguridadRouter);
app.use('/api/versiones', versionesRouter);
app.use('/api/reasignacion', reasignacionRouter);
app.use('/api/historial', historialRouter);

app.get('/health/db', async (_req, res) => {
  try {
    await checkDatabase();
    res.json({ status: 'ok', db: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', db: 'disconnected' });
  }
});

app.use(errorHandler);

export default app;