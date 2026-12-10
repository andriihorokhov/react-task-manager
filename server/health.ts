import type { Request, Response } from 'express';
import prisma from './db.ts';

const health = async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ ok: true });
  } catch {
    res.status(503).json({ ok: false });
  }
};

export { health };
