import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GUMROAD_VERIFY_URL = 'https://api.gumroad.com/v2/licenses/verify';
const GUMROAD_TIMEOUT_MS = 10_000;
const MAX_LICENSE_KEY_LENGTH = 200;

interface AllowedSubscriptionPlan {
  readonly id: string;
  readonly label: string;
  readonly priceLabel: string;
}

const ALLOWED_SUBSCRIPTION_PLANS: readonly AllowedSubscriptionPlan[] = [
  {
    id: 'kc4SBrOqtKjEfDe16bmPeA==',
    label: 'Maloxie Body',
    priceLabel: '$3.33/mo',
  },
  {
    id: 'Pf_gKi4l-4WOXY_g7O4lnQ==',
    label: 'All 5 Apps Monthly',
    priceLabel: '$13/mo',
  },
  {
    id: 'dZWTbmLNHnCwENImfaXOdA==',
    label: 'All-Access Monthly',
    priceLabel: '$20/mo',
  },
];

// Explicitly rejected standalone product ID that does not include Maloxie Body
const REJECTED_FORGE_STANDALONE_ID = 'OQi8FwmE5SMYj6sqoY18Mw==';

interface GumroadPurchase {
  product_id?: string | null;
  email?: string | null;
  refunded?: boolean;
  chargebacked?: boolean;
  subscription_failed_at?: string | null;
  subscription_ended_at?: string | null;
  subscription_cancelled_at?: string | null;
  current_period_ends_at?: string | null;
}

interface GumroadVerifyResponse {
  success?: boolean;
  purchase?: GumroadPurchase;
  message?: string;
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 40;
const rateBuckets = new Map<string, RateLimitBucket>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  if (rateBuckets.size > 1000) {
    for (const [key, bucket] of rateBuckets.entries()) {
      if (bucket.resetAt <= now) {
        rateBuckets.delete(key);
      }
    }
  }
  const existing = rateBuckets.get(ip);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }
  existing.count += 1;
  return existing.count > RATE_LIMIT_MAX_REQUESTS;
}

function isNonEmptyTimestamp(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0;
}

async function callGumroadVerify(
  productId: string,
  licenseKey: string
): Promise<{ status: number; data: GumroadVerifyResponse }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GUMROAD_TIMEOUT_MS);

  try {
    const body = new URLSearchParams({
      product_id: productId,
      license_key: licenseKey,
      increment_uses_count: 'false',
    });

    const response = await fetch(GUMROAD_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
      signal: controller.signal,
    });

    let data: GumroadVerifyResponse = {};
    try {
      const parsed = await response.json();
      if (parsed && typeof parsed === 'object') {
        data = parsed as GumroadVerifyResponse;
      }
    } catch {
      data = {};
    }

    return { status: response.status, data };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.post('/api/verify-license', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({
        valid: false,
        reason: 'Too many verification attempts. Please wait a minute and try again.',
      });
      return;
    }

    const rawKey = req.body?.licenseKey;
    if (typeof rawKey !== 'string') {
      res.status(400).json({
        valid: false,
        reason: 'Please enter the license key from your Gumroad receipt email.',
      });
      return;
    }

    const licenseKey = rawKey.trim();
    if (!licenseKey) {
      res.status(400).json({
        valid: false,
        reason: 'Please enter the license key from your Gumroad receipt email.',
      });
      return;
    }

    if (licenseKey.length > MAX_LICENSE_KEY_LENGTH) {
      res.status(400).json({
        valid: false,
        reason: 'The license key entered is invalid. Please check your Gumroad subscription receipt.',
      });
      return;
    }

    let matchedPlan: AllowedSubscriptionPlan | null = null;
    let matchedData: GumroadVerifyResponse | null = null;

    for (const plan of ALLOWED_SUBSCRIPTION_PLANS) {
      try {
        const result = await callGumroadVerify(plan.id, licenseKey);

        if (result.status >= 500) {
          res.status(503).json({
            valid: false,
            reason: 'Unable to reach Gumroad right now. Please try again shortly.',
          });
          return;
        }

        if (result.data.success === true) {
          matchedPlan = plan;
          matchedData = result.data;
          break;
        }
      } catch {
        res.status(503).json({
          valid: false,
          reason: 'Unable to reach Gumroad right now. Please check your connection and try again.',
        });
        return;
      }
    }

    if (!matchedPlan || !matchedData) {
      res.status(403).json({
        valid: false,
        reason:
          'This key does not match an active Maloxie Body monthly subscription. Maloxie Body requires a monthly subscription (standalone Maloxie Forge and unrecognised keys are not accepted).',
      });
      return;
    }

    const purchase: GumroadPurchase = matchedData.purchase ?? {};

    // Defensive check against Forge standalone or mismatched product IDs
    if (purchase.product_id === REJECTED_FORGE_STANDALONE_ID) {
      res.status(403).json({
        valid: false,
        reason:
          'This license key is for Maloxie Forge standalone and does not include Maloxie Body. Subscribe to Maloxie Body or All-Access Monthly to unlock.',
      });
      return;
    }

    if (
      typeof purchase.product_id === 'string' &&
      purchase.product_id.trim().length > 0 &&
      purchase.product_id !== matchedPlan.id
    ) {
      res.status(403).json({
        valid: false,
        reason: 'This license key does not match an eligible Maloxie Body monthly subscription.',
      });
      return;
    }

    if (purchase.refunded === true) {
      res.status(403).json({
        valid: false,
        reason: 'This subscription has been refunded. Please resubscribe to regain access.',
      });
      return;
    }

    if (purchase.chargebacked === true) {
      res.status(403).json({
        valid: false,
        reason: 'This subscription has been revoked due to a chargeback.',
      });
      return;
    }

    if (isNonEmptyTimestamp(purchase.subscription_failed_at)) {
      res.status(403).json({
        valid: false,
        reason:
          'Your monthly subscription payment failed. Please update your billing details on Gumroad to restore access.',
      });
      return;
    }

    if (isNonEmptyTimestamp(purchase.subscription_ended_at)) {
      res.status(403).json({
        valid: false,
        reason: 'Your monthly subscription has ended. Please resubscribe to continue using Maloxie Body.',
      });
      return;
    }

    const isCancelled = isNonEmptyTimestamp(purchase.subscription_cancelled_at);
    if (isCancelled && isNonEmptyTimestamp(purchase.current_period_ends_at)) {
      const periodEndMs = new Date(purchase.current_period_ends_at).getTime();
      if (!Number.isNaN(periodEndMs) && periodEndMs <= Date.now()) {
        res.status(403).json({
          valid: false,
          reason:
            'Your cancelled subscription period has ended. Please resubscribe to keep using Maloxie Body.',
        });
        return;
      }
    }

    res.status(200).json({
      valid: true,
      planName: matchedPlan.label,
      priceLabel: matchedPlan.priceLabel,
      cancelled: isCancelled,
      email: typeof purchase.email === 'string' ? purchase.email : null,
    });
  });

  // Return JSON 404 for unknown API routes so they never fall through to the SPA HTML
  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ valid: false, reason: 'API endpoint not found.' });
  });

  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maloxie Body server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
