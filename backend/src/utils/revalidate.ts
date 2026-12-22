export async function triggerFrontendRevalidation(paths: string[] = ['/']) {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
  const secret =
    process.env.REVALIDATE_SECRET ||
    (process.env.NODE_ENV !== 'production' ? 'dev-revalidate-secret' : '');

  if (!secret) {
    return;
  }

  try {
    await fetch(`${frontendUrl}/api/revalidate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-revalidate-secret': secret,
      },
      body: JSON.stringify({ paths }),
    });
  } catch {
    // Non-blocking: frontend may not be running during CLI/tests
  }
}
