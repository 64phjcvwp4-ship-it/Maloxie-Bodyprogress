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

interface AllowedProduct {
  readonly id: string;
  readonly label: string;
  readonly isSubscription: boolean;
  readonly maxUses: number;
}

const ALLOWED_PRODUCTS: readonly AllowedProduct[] = [
  {
    id: 'fZAydQbapz1le2IQR2dZ9w==',
    label: 'Body Progress',
    isSubscription: false,
    maxUses: 3,
  },
  {
    id: 'Pf_gKi4l-4WOXY_g7O4lnQ==',
    label: 'All 5 Apps Monthly',
    isSubscription: true,
    maxUses: 18,
  },
  {
    id: 'dZWTbmLNHnCwENImfaXOdA==',
    label: 'All-Access Monthly',
    isSubscription: true,
    maxUses: 21,
  },
];

interface GumroadPurchase {
  email?: string | null;
  refunded?: boolean;
  chargebacked?: boolean;
  subscription_failed_at?: string | null;
  subscription_ended_at?: string | null;
  subscription_cancelled_at?: string | null;
}

interface GumroadVerifyResponse {
  success?: boolean;
  uses?: number;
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

async function callGumroadVerify(
  productId: string,
  licenseKey: string,
  incrementUses: boolean
): Promise<{ status: number; data: GumroadVerifyResponse }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), GUMROAD_TIMEOUT_MS);

  try {
    const body = new URLSearchParams({
      product_id: productId,
      license_key: licenseKey,
      increment_uses_count: incrementUses ? 'true' : 'false',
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
    const isActivation = req.body?.isActivation === true;

    if (typeof rawKey !== 'string') {
      res.status(400).json({
        valid: false,
        reason: 'Please enter your Gumroad license key.',
      });
      return;
    }

    const licenseKey = rawKey.trim();
    if (!licenseKey) {
      res.status(400).json({
        valid: false,
        reason: 'Please enter your Gumroad license key.',
      });
      return;
    }

    if (licenseKey.length > MAX_LICENSE_KEY_LENGTH) {
      res.status(400).json({
        valid: false,
        reason: 'The license key entered is invalid. Please check your Gumroad receipt email.',
      });
      return;
    }

    let matchedProduct: AllowedProduct | null = null;
    let matchedData: GumroadVerifyResponse | null = null;

    for (const product of ALLOWED_PRODUCTS) {
      try {
        const result = await callGumroadVerify(product.id, licenseKey, false);

        if (result.status >= 500) {
          res.status(503).json({
            valid: false,
            reason: 'Unable to reach Gumroad right now. Please try again shortly.',
          });
          return;
        }

        if (result.data.success === true) {
          matchedProduct = product;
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

    if (!matchedProduct || !matchedData) {
      res.status(403).json({
        valid: false,
        reason: 'Invalid license key for Maloxie. Please check your Gumroad receipt email.',
      });
      return;
    }

    const purchase: GumroadPurchase = matchedData.purchase ?? {};

    if (purchase.refunded === true) {
      res.status(403).json({
        valid: false,
        reason: 'This license key has been refunded and can no longer be used.',
      });
      return;
    }

    if (purchase.chargebacked === true) {
      res.status(403).json({
        valid: false,
        reason: 'This license key has been revoked due to a chargeback.',
      });
      return;
    }

    if (matchedProduct.isSubscription) {
      if (purchase.subscription_failed_at !== null && purchase.subscription_failed_at !== undefined) {
        res.status(403).json({
          valid: false,
          reason:
            'Your subscription payment failed. Please update your billing details on Gumroad to restore access.',
        });
        return;
      }

      if (purchase.subscription_ended_at !== null && purchase.subscription_ended_at !== undefined) {
        const endedAtMs = new Date(purchase.subscription_ended_at).getTime();
        if (!Number.isNaN(endedAtMs) && endedAtMs <= Date.now()) {
          res.status(403).json({
            valid: false,
            reason: 'Your subscription has ended. Please renew on Gumroad to keep using Maloxie.',
          });
          return;
        }
      }
    }

    if (typeof matchedData.uses === 'number') {
      if (isActivation && matchedData.uses >= matchedProduct.maxUses) {
        res.status(403).json({
          valid: false,
          reason: 'Activation limit reached for this license key.',
        });
        return;
      }
      if (!isActivation && matchedData.uses > matchedProduct.maxUses) {
        res.status(403).json({
          valid: false,
          reason: 'Activation limit reached for this license key.',
        });
        return;
      }
    }

    if (isActivation) {
      try {
        const activationResult = await callGumroadVerify(matchedProduct.id, licenseKey, true);

        if (activationResult.status >= 500) {
          res.status(503).json({
            valid: false,
            reason: 'Unable to finish activating your license right now. Please try again shortly.',
          });
          return;
        }

        if (activationResult.data.success !== true) {
          res.status(403).json({
            valid: false,
            reason: 'Could not activate this license key. Please double-check it or contact support.',
          });
          return;
        }
      } catch {
        res.status(503).json({
          valid: false,
          reason: 'Unable to reach Gumroad to complete activation. Please try again.',
        });
        return;
      }
    }

    res.status(200).json({
      valid: true,
      planName: matchedProduct.label,
      isSubscription: matchedProduct.isSubscription,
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
    console.log(`Maloxie server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
