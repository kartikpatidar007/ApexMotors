import { afterEach, describe, expect, it, vi } from 'vitest';
import { escapeHtml } from '../src/utils/email';
import { isDemoCheckoutAllowed } from '../src/utils/stripe';
import {
  extractTurnstileToken,
  requireTurnstile,
  verifyTurnstileToken,
} from '../src/utils/turnstile';

describe('Security Helpers', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it('escapes HTML special characters in email templates', () => {
    expect(escapeHtml('<script>alert("xss")</script> & \'test\'')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;'
    );
  });

  it('blocks demo checkout in production and defaults to disabled when unset', () => {
    delete process.env.STRIPE_ALLOW_DEMO_CHECKOUT;
    process.env.NODE_ENV = 'development';
    expect(isDemoCheckoutAllowed()).toBe(false);

    process.env.STRIPE_ALLOW_DEMO_CHECKOUT = 'true';
    expect(isDemoCheckoutAllowed()).toBe(true);

    process.env.NODE_ENV = 'production';
    expect(isDemoCheckoutAllowed()).toBe(false);
  });

  it('extracts Turnstile tokens from header or request body', () => {
    expect(
      extractTurnstileToken({ request: { headers: { 'x-turnstile-token': 'hdr-tok' }, body: {} } })
    ).toBe('hdr-tok');
    expect(
      extractTurnstileToken({ request: { headers: {}, body: { turnstileToken: 'body-tok' } } })
    ).toBe('body-tok');
    expect(extractTurnstileToken({ request: { headers: {}, body: {} } })).toBeNull();
  });

  it('skips Turnstile when TURNSTILE_SECRET_KEY is unset and enforces it when configured', async () => {
    delete process.env.TURNSTILE_SECRET_KEY;
    const skipped = await verifyTurnstileToken(null);
    expect(skipped).toEqual({ success: true, skipped: true });

    process.env.TURNSTILE_SECRET_KEY = 'test-secret';
    const missing = await verifyTurnstileToken('');
    expect(missing.success).toBe(false);

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ success: true, hostname: 'apexmotors.example.com' }),
      })
    );
    process.env.TURNSTILE_ALLOWED_HOSTNAMES = 'apexmotors.example.com';
    const valid = await verifyTurnstileToken('valid-token', '1.2.3.4');
    expect(valid).toEqual({ success: true });

    process.env.TURNSTILE_ALLOWED_HOSTNAMES = 'other.example.com';
    const mismatch = await verifyTurnstileToken('valid-token', '1.2.3.4');
    expect(mismatch).toEqual({ success: false, errorCodes: ['hostname-mismatch'] });
  });

  it('rejects missing Turnstile token on ctx when configured', async () => {
    process.env.TURNSTILE_SECRET_KEY = 'test-secret';
    const badRequest = vi.fn();
    const ok = await requireTurnstile({
      request: { headers: {}, body: {} },
      badRequest,
      forbidden: vi.fn(),
    });
    expect(ok).toBe(false);
    expect(badRequest).toHaveBeenCalledTimes(1);
  });
});
