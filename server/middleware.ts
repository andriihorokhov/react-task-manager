import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ZodError } from 'zod';
import { Prisma } from '../prisma/generated/client.ts';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { findLiveSession } from './session.ts';

const limiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // limit each IP to 5 requests per windowMs
  skip: () => {
    return process.env.npm_lifecycle_event === 'test'
      ? true
      : (false as boolean);
  },
});

const demoLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 5,
  keyGenerator: (req) => {
    const bucket = req.header('x-demo-bucket');
    if (process.env.npm_lifecycle_event === 'test' && bucket) {
      return bucket;
    }
    return ipKeyGenerator(req.ip ?? '');
  },
});

const isTestRun = () => process.env.npm_lifecycle_event === 'test';

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { error: 'Too many requests, please try again later.' },
  skip: (req) => {
    if (!isTestRun()) {
      return false;
    }
    return !req.header('x-register-bucket');
  },
  keyGenerator: (req) => {
    const bucket = req.header('x-register-bucket');
    if (isTestRun() && bucket) {
      return bucket;
    }
    return ipKeyGenerator(req.ip ?? '');
  },
});

export const rateLimitMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  limiter(req, res, next);
};

export const demoRateLimitMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  demoLimiter(req, res, next);
};

export const registerRateLimitMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  registerLimiter(req, res, next);
};

const resetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: { error: 'Too many requests, please try again later.' },
  skip: (req) => {
    if (!isTestRun()) {
      return false;
    }
    return !req.header('x-reset-bucket');
  },
  keyGenerator: (req) => {
    const bucket = req.header('x-reset-bucket');
    if (isTestRun() && bucket) {
      return bucket;
    }
    return ipKeyGenerator(req.ip ?? '');
  },
});

export const resetRateLimitMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  resetLimiter(req, res, next);
};

const getErrorMiddleware = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: 'Validation error',
      message: 'Invalid request body',
    });
    return;
  }
  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === 'P2002'
  ) {
    res.status(409).json({
      error: 'Database error',
      message: 'Email already exists',
    });
    return;
  }
  res.status(500).json({
    error: 'Internal server error',
    message: 'Internal server error',
  });
  return;
};

const readCookie = (req: Request, name: string) => {
  const parts = req.headers.cookie?.split('; ') ?? [];
  for (const part of parts) {
    const [key, ...rest] = part.split('=');
    if (key === name) {
      return rest.join('=');
    }
  }
  return undefined;
};

const getTokenMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  const token = readCookie(req, 'token');
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {
      userId?: number;
      sessionId?: number;
    };
    if (!decoded.userId || !decoded.sessionId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    const session = await findLiveSession(decoded.sessionId, decoded.userId);
    if (!session) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    (req as Request & { user?: { userId?: number } }).user = {
      userId: decoded.userId,
    };
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    next(error);
  }
};

export { getErrorMiddleware, getTokenMiddleware };
