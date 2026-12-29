export interface StoredLicense {
  licenseKey: string;
  planName: string;
  isSubscription: boolean;
  lastVerifiedAt: number;
}

export type VerifyLicenseResult =
  | {
      status: 'valid';
      planName: string;
      isSubscription: boolean;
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

export const LICENSE_STORAGE_KEY = 'maloxie_license_v1';
export const LICENSE_RECHECK_INTERVAL_MS = 24 * 60 * 60 * 1000; // 24 hours
export const LICENSE_OFFLINE_GRACE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const LICENSE_SUPPORT_EMAIL = 'maloxieforge@gmail.com';

export function loadStoredLicense(): StoredLicense | null {
  try {
    const raw = localStorage.getItem(LICENSE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredLicense>;
    if (
      typeof parsed.licenseKey !== 'string' ||
      !parsed.licenseKey.trim() ||
      typeof parsed.planName !== 'string' ||
      typeof parsed.isSubscription !== 'boolean' ||
      typeof parsed.lastVerifiedAt !== 'number' ||
      !Number.isFinite(parsed.lastVerifiedAt)
    ) {
      return null;
    }
    return {
      licenseKey: parsed.licenseKey.trim(),
      planName: parsed.planName,
      isSubscription: parsed.isSubscription,
      lastVerifiedAt: parsed.lastVerifiedAt,
    };
  } catch {
    return null;
  }
}

export function saveStoredLicense(license: StoredLicense): void {
  try {
    localStorage.setItem(LICENSE_STORAGE_KEY, JSON.stringify(license));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearStoredLicense(): void {
  try {
    localStorage.removeItem(LICENSE_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function isWithinOfflineGrace(license: StoredLicense, now = Date.now()): boolean {
  const age = now - license.lastVerifiedAt;
  return age >= 0 && age <= LICENSE_OFFLINE_GRACE_MS;
}

export function needsSilentRecheck(license: StoredLicense, now = Date.now()): boolean {
  return now - license.lastVerifiedAt >= LICENSE_RECHECK_INTERVAL_MS;
}

export async function verifyLicenseWithServer(
  licenseKey: string,
  isActivation: boolean
): Promise<VerifyLicenseResult> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      status: 'unreachable',
      reason: 'You appear to be offline. Connect to the internet to verify your license key.',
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
        isActivation,
      }),
    });

    let data: {
      valid?: unknown;
      planName?: unknown;
      isSubscription?: unknown;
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
            : 'Unable to reach the license server right now. Please try again shortly.',
      };
    }

    if (response.ok && data.valid === true) {
      return {
        status: 'valid',
        planName: typeof data.planName === 'string' ? data.planName : 'Maloxie',
        isSubscription: Boolean(data.isSubscription),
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
          : 'This license key could not be verified. Please check your Gumroad receipt email.',
    };
  } catch {
    return {
      status: 'unreachable',
      reason: 'Unable to reach the license server right now. Please check your connection and try again.',
    };
  }
}
