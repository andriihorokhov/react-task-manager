import express from 'express';
import helmet from 'helmet';
import router from './router.ts';
import cors from 'cors';
import { pathToFileURL } from 'node:url';
import { requestLog } from './log.ts';

const app = express();
app.set('trust proxy', 2);
app.disable('x-powered-by');
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    strictTransportSecurity:
      process.env.COOKIE_SECURE === 'false' ? false : undefined,
  }),
);
app.use(requestLog);
app.use(express.json());
app.use(
  cors({
    credentials: true,
    origin: process.env.CORS_ORIGIN,
  }),
);
app.use(router);

export default app;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.env.PORT || !process.env.JWT_SECRET) {
    throw new Error('PORT or JWT_SECRET is not set');
  }
  app.listen(process.env.PORT, () => {
    console.log(`Server is running on port ${process.env.PORT}`);
  });
}
