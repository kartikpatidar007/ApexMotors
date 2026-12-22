export interface TurnstileVerificationResult {
  success: boolean;
  skipped?: boolean;
  errorCodes?: string[];
}

export function isTurnstileConfigured(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.TURNSTILE_SECRET_KEY.trim() !== '');
}

export function extractTurnstileToken(ctx: any): string | null {
  const headerToken = ctx?.request?.headers?.['x-turnstile-token'];
  if (typeof headerToken === 'string' && headerToken.trim() !== '') {
    return headerToken.trim();
  }

  const body = ctx?.request?.body as Record<string, any> | undefined;
  const direct = body?.turnstileToken ?? body?.data?.turnstileToken;
  if (typeof direct === 'string' && direct.trim() !== '') {
    return direct.trim();
  }

  return null;
}

export function getClientIp(ctx: any): string | undefined {
  const cfConnectingIp = ctx?.request?.headers?.['cf-connecting-ip'];
  if (typeof cfConnectingIp === 'string' && cfConnectingIp.trim() !== '') {
    return cfConnectingIp.trim();
  }
  const forwarded = ctx?.request?.headers?.['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim() !== '') {
    return forwarded.split(',')[0].trim();
  }
  return ctx?.request?.ip || undefined;
}

export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string
): Promise<TurnstileVerificationResult> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return { success: true, skipped: true };
  }

  if (!token || token.trim() === '') {
    return { success: false, errorCodes: ['missing-input-response'] };
  }

  const form = new URLSearchParams();
  form.append('secret', secret);
  form.append('response', token.trim());
  if (remoteIp) {
    form.append('remoteip', remoteIp);
  }

  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });

    if (!res.ok) {
      return { success: false, errorCodes: [`http-${res.status}`] };
    }

    const data = (await res.json()) as {
      success?: boolean;
      hostname?: string;
      'error-codes'?: string[];
    };

    if (!data.success) {
      return { success: false, errorCodes: data['error-codes'] || ['verification-failed'] };
    }

    const allowedHostsRaw = process.env.TURNSTILE_ALLOWED_HOSTNAMES;
    if (allowedHostsRaw && allowedHostsRaw.trim() !== '' && data.hostname) {
      const allowedHosts = allowedHostsRaw
        .split(',')
        .map((h) => h.trim().toLowerCase())
        .filter(Boolean);
      if (allowedHosts.length > 0 && !allowedHosts.includes(data.hostname.toLowerCase())) {
        return { success: false, errorCodes: ['hostname-mismatch'] };
      }
    }

    return { success: true };
  } catch {
    return { success: false, errorCodes: ['turnstile-network-error'] };
  }
}

/**
 * Verifies Cloudflare Turnstile when TURNSTILE_SECRET_KEY is configured.
 * Sends a 400/403 response on ctx and returns false when verification fails.
 */
export async function requireTurnstile(ctx: any): Promise<boolean> {
  if (!isTurnstileConfigured()) {
    return true;
  }

  const token = extractTurnstileToken(ctx);
  if (!token) {
    ctx.badRequest('Security verification (CAPTCHA) is required. Please complete the challenge.');
    return false;
  }

  const result = await verifyTurnstileToken(token, getClientIp(ctx));
  if (!result.success) {
    ctx.forbidden('Security verification failed or expired. Please try again.');
    return false;
  }

  return true;
}
