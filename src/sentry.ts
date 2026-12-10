import * as Sentry from '@sentry/nextjs';

const initSentry = () => {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) {
    return;
  }
  Sentry.init({
    dsn,
    tracesSampleRate: 0,
  });
};

export { initSentry };
