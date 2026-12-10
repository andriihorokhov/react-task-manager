import crypto from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const requestLog = (req: Request, res: Response, next: NextFunction) => {
  const requestId = crypto.randomUUID();
  res.setHeader('x-request-id', requestId);
  const started = Date.now();
  res.on('finish', () => {
    if (process.env.npm_lifecycle_event === 'test') {
      return;
    }
    const level = res.statusCode >= 500 ? 'error' : 'info';
    const line = JSON.stringify({
      level,
      requestId,
      method: req.method,
      path: req.path,
      status: res.statusCode,
      ms: Date.now() - started,
    });
    if (level === 'error') {
      console.error(line);
      return;
    }
    console.info(line);
  });
  next();
};

export { requestLog };
