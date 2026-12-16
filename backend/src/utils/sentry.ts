import * as Sentry from '@sentry/node';

let initialized = false;

export function initBackendSentry() {
  if (initialized) return;
  const dsn = process.env.SENTRY_DSN;
  if (!dsn || dsn.trim() === '') return;

  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT || process.env.NODE_ENV || 'development',
    tracesSampleRate: 0.2,
  });
  initialized = true;
}

export function captureBackendException(error: unknown, context?: Record<string, unknown>) {
  if (!initialized) return;
  Sentry.withScope((scope) => {
    if (context) {
      scope.setExtras(context);
    }
    Sentry.captureException(error);
  });
}
