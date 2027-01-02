export interface StoredLicense {
  licenseKey: string;
  planName: string;
  priceLabel?: string;
  cancelled?: boolean;
  lastChecked: number;
}

export type VerifyLicenseResult =
  | {
      status: 'valid';
      planName: string;
      priceLabel?: string;
      cancelled: boolean;
      email: string | null;
    }
  | {
      status: 'invalid';
      reason: string;
    }
  | {
      status: 'unreachable';
      reason: string;
    };

export interface SubscriptionPlanOption {
  readonly id: string;
  readonly name: string;
  readonly price: string;
  readonly description: string;
  readonly checkoutUrl: string;
  readonly highlight?: boolean;
}

export const SUBSCRIPTION_PLANS: readonly SubscriptionPlanOption[] = [
  {
    id: 'maloxie-body',
    name: 'Maloxie Body',
    price: '$3.33/mo',
    description: 'Full access to Maloxie Body tracker, photos, goals, and cloud sync.',
    checkoutUrl: 'https://mullerman4.gumroad.com/l/gkccth?wanted=true',
  },
  {
    id: 'all-5-apps',
    name: 'All 5 Apps Monthly',
    price: '$13/mo',
    description: 'Maloxie Body plus all 4 companion apps in the Maloxie suite.',
    checkoutUrl: 'https://mullerman4.gumroad.com/l/nigvod?wanted=true',
    highlight: true,
  },
  {
    id: 'all-access',
    name: 'All-Access Monthly',
    price: '$20/mo',
    description: 'All 5 apps plus Maloxie Forge included in one monthly plan.',
    checkoutUrl: 'https://mullerman4.gumroad.com/l/ggelx?wanted=true',
  },
];

// Bumped storage key version so any previous cached license keys are cleared
export const LICENSE_STORAGE_KEY = 'maloxie_monthly_sub_v2';
const LEGACY_LICENSE_STORAGE_KEY = 'maloxie_license_v1';

export const LICENSE_RECHECK_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const LICENSE_OFFLINE_GRACE_MS = 3 * 24 * 60 * 60 * 1000; // 3 days brief offline grace
export const LICENSE_SUPPORT_EMAIL = 'maloxieforge@gmail.com';

function purgeLegacyLicenseKey(): void {
  try {
    localStorage.removeItem(LEGACY_LICENSE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function loadStoredLicense(): StoredLicense | null {
  purgeLegacyLicenseKey();
  try {
    const raw = localStorage.getItem(LICENSE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLicense>;
    if (
      typeof parsed.licenseKey !== 'string' ||
      !parsed.licenseKey.trim() ||
      typeof parsed.planName !== 'string' ||
      !parsed.planName.trim() ||
      typeof parsed.lastChecked !== 'number' ||
      !Number.isFinite(parsed.lastChecked)
    ) {
      return null;
    }
    return {
      licenseKey: parsed.licenseKey.trim(),
      planName: parsed.planName.trim(),
      priceLabel: typeof parsed.priceLabel === 'string' ? parsed.priceLabel : undefined,
      cancelled: Boolean(parsed.cancelled),
      lastChecked: parsed.lastChecked,
    };
  } catch {
    return null;
  }
}

export function saveStoredLicense(license: StoredLicense): void {
  purgeLegacyLicenseKey();
  try {
    localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(license));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredLicense(): void {
  purgeLegacyLicenseKey();
  try {
    localStorage.removeItem(LICENSE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function isWithinOfflineGrace(license: StoredLicense, now = Date.now()): boolean {
  const age = now - license.lastChecked;
  return age >= 0 && age <= LICENSE_OFFLINE_GRACE_MS;
}

export function needsSilentRecheck(license: StoredLicense, now = Date.now()): boolean {
  return now - license.lastChecked >= LICENSE_RECHECK_INTERVAL_MS;
}

export async function verifyLicenseWithServer(licenseKey: string): Promise<VerifyLicenseResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      status: 'unreachable',
      reason: 'You appear to be offline. Connect to the internet to verify your subscription.',
    };
  }

  try {
    const response = await fetch('/api/verify-license', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        licenseKey: licenseKey.trim(),
      }),
    });

    let data: {
      valid?: unknown;
      planName?: unknown;
      priceLabel?: unknown;
      cancelled?: unknown;
      email?: unknown;
      reason?: unknown;
    } = {};

    try {
      const parsed = await response.json();
      if (parsed && typeof parsed === 'object') {
        data = parsed as typeof data;
      }
    } catch {
      data = {};
    }

    if (response.status === 503 || response.status >= 500) {
      return {
        status: 'unreachable',
        reason:
          typeof data.reason === 'string' && data.reason
            ? data.reason
            : 'Unable to reach the subscription server right now. Please try again shortly.',
      };
    }

    if (response.ok && data.valid === true) {
      return {
        status: 'valid',
        planName: typeof data.planName === 'string' ? data.planName : 'Maloxie Body',
        priceLabel: typeof data.priceLabel === 'string' ? data.priceLabel : undefined,
        cancelled: Boolean(data.cancelled),
        email: typeof data.email === 'string' ? data.email : null,
      };
    }

    if (response.status === 429) {
      return {
        status: 'unreachable',
        reason:
          typeof data.reason === 'string' && data.reason
            ? data.reason
            : 'Too many verification attempts. Please wait a minute and try again.',
      };
    }

    return {
      status: 'invalid',
      reason:
        typeof data.reason === 'string' && data.reason
          ? data.reason
          : 'This license key does not match an active monthly subscription.',
    };
  } catch {
    return {
      status: 'unreachable',
      reason: 'Unable to reach the subscription server right now. Please check your connection and try again.',
    };
  }
}
