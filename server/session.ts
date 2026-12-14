import crypto from 'node:crypto';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import prisma from './db.ts';

const accessMaxAge = 15 * 60 * 1000;
const refreshMaxAge = 7 * 24 * 60 * 60 * 1000;

const baseCookie = {
  httpOnly: true,
  secure: process.env.COOKIE_SECURE !== 'false',
  sameSite: 'lax' as const,
};

const accessCookieOptions = {
  ...baseCookie,
  maxAge: accessMaxAge,
  path: '/',
};

const refreshCookieOptions = {
  ...baseCookie,
  maxAge: refreshMaxAge,
  path: '/refresh',
};

const hashRefresh = (raw: string) =>
  crypto.createHash('sha256').update(raw).digest('hex');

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

const setAuthCookies = (
  res: Response,
  userId: number,
  sessionId: number,
  refreshRaw: string,
) => {
  const token = jwt.sign(
    { userId, sessionId },
    process.env.JWT_SECRET as string,
    { expiresIn: '15m' },
  );
  res.cookie('token', token, accessCookieOptions);
  res.cookie('refresh', refreshRaw, refreshCookieOptions);
};

const clearAuthCookies = (res: Response) => {
  res.clearCookie('token', {
    httpOnly: accessCookieOptions.httpOnly,
    secure: accessCookieOptions.secure,
    sameSite: accessCookieOptions.sameSite,
    path: accessCookieOptions.path,
  });
  res.clearCookie('refresh', {
    httpOnly: refreshCookieOptions.httpOnly,
    secure: refreshCookieOptions.secure,
    sameSite: refreshCookieOptions.sameSite,
    path: refreshCookieOptions.path,
  });
};

const startSession = async (res: Response, userId: number) => {
  const refreshRaw = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + refreshMaxAge);
  const session = await prisma.session.create({
    data: {
      userId,
      tokenHash: hashRefresh(refreshRaw),
      expiresAt,
    },
  });
  setAuthCookies(res, userId, session.id, refreshRaw);
};

const rotateSession = async (refreshRaw: string) => {
  const tokenHash = hashRefresh(refreshRaw);
  const current = await prisma.session.findUnique({ where: { tokenHash } });
  if (!current) {
    // A token one rotation old came back: two holders share this session, so it ends.
    await prisma.session.deleteMany({ where: { previousHash: tokenHash } });
    return null;
  }
  if (current.expiresAt <= new Date()) {
    return null;
  }
  const nextRaw = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + refreshMaxAge);
  const updated = await prisma.session.updateMany({
    where: { id: current.id, tokenHash },
    data: {
      tokenHash: hashRefresh(nextRaw),
      previousHash: tokenHash,
      expiresAt,
    },
  });
  if (updated.count !== 1) {
    return null;
  }
  return {
    userId: current.userId,
    sessionId: current.id,
    refreshRaw: nextRaw,
  };
};

const findLiveSession = async (sessionId: number, userId: number) => {
  return prisma.session.findFirst({
    where: {
      id: sessionId,
      userId,
      expiresAt: { gt: new Date() },
    },
  });
};

const endSession = async (req: Request, res: Response) => {
  const token = readCookie(req, 'token');
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as {
        userId?: number;
        sessionId?: number;
      };
      if (decoded.userId && decoded.sessionId) {
        await prisma.session.deleteMany({
          where: { id: decoded.sessionId, userId: decoded.userId },
        });
      }
    } catch {
      // An expired access token still clears the cookies below.
    }
  }
  clearAuthCookies(res);
};

export {
  readCookie,
  setAuthCookies,
  startSession,
  rotateSession,
  findLiveSession,
  endSession,
};
