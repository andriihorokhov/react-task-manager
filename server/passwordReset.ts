import crypto, { scrypt } from 'node:crypto';
import { Resend } from 'resend';
import prisma from './db.ts';

const hourMs = 60 * 60 * 1000;

const sent: { to: string; url: string }[] = [];

const hashToken = (raw: string) =>
  crypto.createHash('sha256').update(raw).digest('hex');

const hashPassword = (password: string) =>
  new Promise<string>((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    scrypt(password, salt, 32, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(`${derivedKey.toString('hex')}:${salt}`);
    });
  });

const resetEmailsFor = (to: string) => sent.filter((item) => item.to === to);

const sendResetEmail = async (to: string, url: string) => {
  if (process.env.npm_lifecycle_event === 'test') {
    sent.push({ to, url });
    return;
  }
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    throw new Error('RESEND_API_KEY is not set');
  }
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: 'Task Manager <noreply@horokhov.dev>',
    to: [to],
    subject: 'Reset your password',
    text: `Use this link to reset your password. It works once and expires in one hour.\n\n${url}`,
  });
  if (error) {
    throw new Error(error.message);
  }
};

const issuePasswordReset = async (email: string) => {
  const user = await prisma.user.findFirst({ where: { email } });
  if (!user) {
    return;
  }
  const raw = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashToken(raw);
  const expiresAt = new Date(Date.now() + hourMs);
  await prisma.passwordReset.deleteMany({ where: { userId: user.id } });
  await prisma.passwordReset.create({
    data: { userId: user.id, tokenHash, expiresAt },
  });
  const origin = process.env.CORS_ORIGIN;
  if (!origin) {
    await prisma.passwordReset.deleteMany({ where: { tokenHash } });
    throw new Error('CORS_ORIGIN is not set');
  }
  try {
    await sendResetEmail(
      user.email,
      `${origin}/reset-password?token=${encodeURIComponent(raw)}`,
    );
  } catch (error) {
    await prisma.passwordReset.deleteMany({ where: { tokenHash } });
    throw error;
  }
};

const inFlight = new Set<Promise<void>>();

const logResetFailure = (error: unknown) => {
  if (process.env.npm_lifecycle_event === 'test') {
    return;
  }
  console.error(
    JSON.stringify({
      level: 'error',
      event: 'password_reset_failed',
      message: error instanceof Error ? error.message : String(error),
    }),
  );
};

const queuePasswordReset = (email: string) => {
  const run: Promise<void> = new Promise<void>((resolve) => {
    setImmediate(resolve);
  })
    .then(() => issuePasswordReset(email))
    .catch(logResetFailure)
    .finally(() => {
      inFlight.delete(run);
    });
  inFlight.add(run);
};

const passwordResetsSettled = async () => {
  await Promise.all(inFlight);
};

const applyPasswordReset = async (token: string, password: string) => {
  const tokenHash = hashToken(token);
  const row = await prisma.passwordReset.findUnique({ where: { tokenHash } });
  if (!row || row.expiresAt <= new Date()) {
    if (row) {
      await prisma.passwordReset.deleteMany({ where: { id: row.id } });
    }
    return false;
  }
  const passwordHash = await hashPassword(password);
  return prisma.$transaction(async (tx) => {
    const deleted = await tx.passwordReset.deleteMany({
      where: { id: row.id, tokenHash, expiresAt: { gt: new Date() } },
    });
    if (deleted.count !== 1) {
      return false;
    }
    await tx.user.update({
      where: { id: row.userId },
      data: { password: passwordHash },
    });
    await tx.session.deleteMany({ where: { userId: row.userId } });
    await tx.passwordReset.deleteMany({ where: { userId: row.userId } });
    return true;
  });
};

export {
  resetEmailsFor,
  queuePasswordReset,
  passwordResetsSettled,
  applyPasswordReset,
};
