import React, { useCallback, useEffect, useRef, useState } from 'react';
import { KeyRound, Loader2, Lock, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  LICENSE_SUPPORT_EMAIL,
  StoredLicense,
  clearStoredLicense,
  isWithinOfflineGrace,
  loadStoredLicense,
  needsSilentRecheck,
  saveStoredLicense,
  verifyLicenseWithServer,
} from '../utils/license';
import { AnimatedContent } from './ui/animated-content';
import { AppButton } from './ui/app-button';
import { MaloxieLogoMark } from './ui/maloxie-logo';

interface LicenseGateProps {
  children: (ctx: {
    license: StoredLicense;
    manageLicense: () => void;
  }) => React.ReactNode;
}

const POLL_INTERVAL_MS = 60 * 60 * 1000; // Check hourly whether 24h silent re-check is due

export const LicenseGate: React.FC<LicenseGateProps> = ({ children }) => {
  const [license, setLicense] = useState<StoredLicense | null>(() => loadStoredLicense());
  const [checkingStartup, setCheckingStartup] = useState<boolean>(() => {
    const stored = loadStoredLicense();
    if (!stored) return false;
    // Block startup only if outside the 7-day offline grace window
    return !isWithinOfflineGrace(stored);
  });
  const [lockedReason, setLockedReason] = useState<string | null>(null);
  const [keyInput, setKeyInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [retryingSaved, setRetryingSaved] = useState(false);
  const [offlineBanner, setOfflineBanner] = useState<string | null>(null);

  const checkingRef = useRef(false);
  const licenseRef = useRef<StoredLicense | null>(license);
  licenseRef.current = license;

  const lockWithReason = useCallback((reason: string, clearKey: boolean) => {
    if (clearKey) {
      clearStoredLicense();
      setLicense(null);
    }
    setLockedReason(reason);
    setCheckingStartup(false);
    setOfflineBanner(null);
  }, []);

  const runSilentRecheck = useCallback(
    async (target: StoredLicense, forceEvenIfRecent = false) => {
      if (checkingRef.current) return;
      if (!forceEvenIfRecent && !needsSilentRecheck(target)) {
        return;
      }

      checkingRef.current = true;
      try {
        const result = await verifyLicenseWithServer(target.licenseKey, false);
        // Ignore stale result if the user switched/cleared their license mid-flight
        if (licenseRef.current?.licenseKey !== target.licenseKey) return;

        if (result.status === 'valid') {
          const updated: StoredLicense = {
            licenseKey: target.licenseKey,
            planName: result.planName,
            isSubscription: result.isSubscription,
            lastVerifiedAt: Date.now(),
          };
          saveStoredLicense(updated);
          setLicense(updated);
          setLockedReason(null);
          setOfflineBanner(null);
          setCheckingStartup(false);
        } else if (result.status === 'invalid') {
          lockWithReason(result.reason, true);
        } else {
          if (isWithinOfflineGrace(target)) {
            setOfflineBanner(
              'Offline grace active — your license will re-verify automatically when online.'
            );
            setCheckingStartup(false);
          } else {
            lockWithReason(
              'It has been more than 7 days since your last online license check. Please reconnect to verify your license key.',
              false
            );
          }
        }
      } finally {
        checkingRef.current = false;
      }
    },
    [lockWithReason]
  );

  // Silent startup re-check
  useEffect(() => {
    const stored = loadStoredLicense();
    if (!stored) {
      setCheckingStartup(false);
      return;
    }

    const isOnline = typeof navigator === 'undefined' || navigator.onLine;
    if (!isOnline) {
      if (isWithinOfflineGrace(stored)) {
        setOfflineBanner(
          'Offline mode — license verified within the last 7 days.'
        );
        setCheckingStartup(false);
      } else {
        lockWithReason(
          'It has been more than 7 days since your last online license check. Please reconnect to the internet to continue.',
          false
        );
      }
      return;
    }

    void runSilentRecheck(stored, true);
  }, [lockWithReason, runSilentRecheck]);

  // Periodic 24h silent re-check while online + reconnect re-check
  useEffect(() => {
    const handleOnline = () => {
      const current = licenseRef.current;
      if (!current) return;
      if (needsSilentRecheck(current) || lockedReason) {
        void runSilentRecheck(current, true);
      } else {
        setOfflineBanner(null);
      }
    };

    const intervalId = window.setInterval(() => {
      const current = licenseRef.current;
      if (!current) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (!isWithinOfflineGrace(current)) {
          lockWithReason(
            'It has been more than 7 days since your last online license check. Please reconnect to the internet to continue.',
            false
          );
        }
        return;
      }
      if (needsSilentRecheck(current)) {
        void runSilentRecheck(current, false);
      }
    }, POLL_INTERVAL_MS);

    window.addEventListener('online', handleOnline);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('online', handleOnline);
    };
  }, [lockWithReason, lockedReason, runSilentRecheck]);

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyInput.trim();
    if (!trimmed) {
      setLockedReason('Please enter the license key from your Gumroad receipt email.');
      return;
    }

    setLockedReason(null);
    setSubmitting(true);
    try {
      const result = await verifyLicenseWithServer(trimmed, true);
      if (result.status === 'valid') {
        const next: StoredLicense = {
          licenseKey: trimmed,
          planName: result.planName,
          isSubscription: result.isSubscription,
          lastVerifiedAt: Date.now(),
        };
        saveStoredLicense(next);
        setLicense(next);
        setKeyInput('');
        setLockedReason(null);
        setOfflineBanner(null);
      } else {
        setLockedReason(result.reason);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleRetrySavedLicense = async () => {
    if (!license) return;
    setRetryingSaved(true);
    try {
      await runSilentRecheck(license, true);
    } finally {
      setRetryingSaved(false);
    }
  };

  const handleManageLicense = useCallback(() => {
    clearStoredLicense();
    setLicense(null);
    setKeyInput('');
    setLockedReason(null);
    setOfflineBanner(null);
    setCheckingStartup(false);
  }, []);

  if (checkingStartup) {
    return (
      <div className="relative z-20 min-h-screen w-full flex items-center justify-center p-6">
        <div className="glass-board-hero rounded-2xl px-6 py-5 flex items-center gap-3 text-sm text-blue-100/90">
          <Loader2 className="w-4 h-4 text-sky-300 animate-spin shrink-0" />
          <span>Verifying your Maloxie license...</span>
        </div>
      </div>
    );
  }

  const graceExpiredLock =
    Boolean(license) && !isWithinOfflineGrace(license!) && Boolean(lockedReason);

  if (!license || graceExpiredLock) {
    return (
      <div className="relative z-20 min-h-screen w-full flex items-center justify-center p-4 sm:p-6">
        <AnimatedContent distance={32} duration={0.65} delay={0.04} className="w-full max-w-md">
          <div className="glass-board-hero rounded-2xl p-6 sm:p-8 space-y-5">
            {/* Brand Lockup */}
            <div className="flex items-center gap-4 select-none">
              <MaloxieLogoMark className="h-14 w-auto max-w-[78px]" />
              <div>
                <h1 className="font-display font-bold text-3xl tracking-tight text-white">
                  Maloxie
                </h1>
                <p className="text-xs text-blue-200/75">Body Progress Studio</p>
              </div>
            </div>

            {/* Prompt */}
            <div className="space-y-1.5 border-t border-white/12 pt-4">
              <div className="flex items-center gap-2 text-sky-300 text-xs font-medium">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>License Required</span>
              </div>
              <h2 className="font-display font-semibold text-lg text-white">
                Unlock your app
              </h2>
              <p className="text-sm text-blue-100/80 leading-relaxed">
                Enter the license key from your Gumroad receipt email to activate and unlock Maloxie on this device.
              </p>
            </div>

            {/* Error / Status Banner */}
            {lockedReason && (
              <div
                role="alert"
                className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs sm:text-sm text-rose-100 leading-relaxed"
              >
                {lockedReason}
              </div>
            )}

            {/* Quick Retry for Saved Key Past 7-Day Grace */}
            {graceExpiredLock && license && (
              <div className="rounded-xl bg-white/6 border border-white/12 px-4 py-3 space-y-2.5">
                <p className="text-xs text-blue-100/80">
                  Saved plan: <span className="font-semibold text-white">{license.planName}</span>
                </p>
                <div className="flex gap-2">
                  <AppButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    disabled={retryingSaved || submitting}
                    onClick={() => void handleRetrySavedLicense()}
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 shrink-0 ${retryingSaved ? 'animate-spin' : ''}`}
                    />
                    <span>{retryingSaved ? 'Checking...' : 'Re-verify Saved Key'}</span>
                  </AppButton>
                </div>
              </div>
            )}

            {/* License Key Form */}
            <form onSubmit={(e) => void handleUnlockSubmit(e)} className="space-y-3.5">
              <div>
                <label
                  htmlFor="gumroad-license-input"
                  className="flex items-center gap-1.5 text-xs font-medium text-blue-100/85 mb-1.5"
                >
                  <KeyRound className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>Gumroad License Key</span>
                </label>
                <input
                  id="gumroad-license-input"
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                  disabled={submitting}
                  className="w-full px-3.5 py-2.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20 transition-colors"
                />
              </div>

              <AppButton
                type="submit"
                variant="primary"
                size="md"
                fullWidth
                disabled={submitting || !keyInput.trim()}
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Verifying...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Unlock App</span>
                  </>
                )}
              </AppButton>
            </form>

            {/* Support Email Footer */}
            <div className="pt-4 border-t border-white/10 text-center space-y-1">
              <p className="text-xs text-blue-200/65">
                Need help finding your key or switching devices?
              </p>
              <a
                href={`mailto:${LICENSE_SUPPORT_EMAIL}?subject=${encodeURIComponent('Maloxie License Help')}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-sky-200 transition-colors"
              >
                <Mail className="w-3.5 h-3.5 shrink-0" />
                <span>{LICENSE_SUPPORT_EMAIL}</span>
              </a>
            </div>
          </div>
        </AnimatedContent>
      </div>
    );
  }

  return (
    <>
      {offlineBanner && (
        <div
          role="status"
          aria-live="polite"
          className="sr-only"
        >
          {offlineBanner}
        </div>
      )}
      {children({
        license,
        manageLicense: handleManageLicense,
      })}
    </>
  );
};
