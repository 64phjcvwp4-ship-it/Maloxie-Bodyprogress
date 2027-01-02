import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Play,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  LICENSE_SUPPORT_EMAIL,
  SUBSCRIPTION_PLANS,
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

const DEMO_MODE_KEY = 'maloxie_demo_mode_v1';

interface LicenseGateProps {
  children: (ctx: {
    license: StoredLicense | null;
    isDemo: boolean;
    switchLicenseKey: () => void;
    enterDemo: () => void;
    exitDemoToPaywall: () => void;
  }) => React.ReactNode;
}

const POLL_INTERVAL_MS = 60 * 60 * 1000; // Check hourly whether 24h silent re-check is due

export const LicenseGate: React.FC<LicenseGateProps> = ({ children }) => {
  const [license, setLicense] = useState<StoredLicense | null>(() => loadStoredLicense());
  const [isDemo, setIsDemo] = useState<boolean>(() => {
    try {
      return localStorage.getItem(DEMO_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [checkingStartup, setCheckingStartup] = useState<boolean>(() => {
    const stored = loadStoredLicense();
    if (!stored) return false;
    // Block startup only if outside the brief offline grace window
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
    setIsDemo(false);
    try {
      localStorage.removeItem(DEMO_MODE_KEY);
    } catch {
      // Ignore storage errors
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
        const result = await verifyLicenseWithServer(target.licenseKey);
        // Ignore stale result if the user switched/cleared their key mid-flight
        if (licenseRef.current?.licenseKey !== target.licenseKey) return;

        if (result.status === 'valid') {
          const updated: StoredLicense = {
            licenseKey: target.licenseKey,
            planName: result.planName,
            priceLabel: result.priceLabel,
            cancelled: result.cancelled,
            lastChecked: Date.now(),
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
              'Offline grace active — your monthly subscription will re-verify automatically when online.'
            );
            setCheckingStartup(false);
          } else {
            lockWithReason(
              'Please reconnect to the internet to confirm your active monthly subscription.',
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
          'Offline mode — subscription verified within the last 3 days.'
        );
        setCheckingStartup(false);
      } else {
        lockWithReason(
          'Please reconnect to the internet to confirm your active monthly subscription.',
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
            'Please reconnect to the internet to confirm your active monthly subscription.',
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
      const result = await verifyLicenseWithServer(trimmed);
      if (result.status === 'valid') {
        const next: StoredLicense = {
          licenseKey: trimmed,
          planName: result.planName,
          priceLabel: result.priceLabel,
          cancelled: result.cancelled,
          lastChecked: Date.now(),
        };
        saveStoredLicense(next);
        try {
          localStorage.removeItem(DEMO_MODE_KEY);
        } catch {
          // Ignore storage errors
        }
        setIsDemo(false);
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

  const handleSwitchLicenseKey = useCallback(() => {
    clearStoredLicense();
    setLicense(null);
    setIsDemo(false);
    try {
      localStorage.removeItem(DEMO_MODE_KEY);
    } catch {
      // Ignore storage errors
    }
    setKeyInput('');
    setLockedReason(null);
    setOfflineBanner(null);
    setCheckingStartup(false);
  }, []);

  const handleEnterDemo = useCallback(() => {
    try {
      localStorage.setItem(DEMO_MODE_KEY, 'true');
    } catch {
      // Ignore storage errors
    }
    setLockedReason(null);
    setIsDemo(true);
  }, []);

  const handleExitDemoToPaywall = useCallback(() => {
    try {
      localStorage.removeItem(DEMO_MODE_KEY);
    } catch {
      // Ignore storage errors
    }
    setIsDemo(false);
    setLockedReason(null);
  }, []);

  if (checkingStartup) {
    return (
      <div className="relative z-20 min-h-screen w-full flex items-center justify-center p-6">
        <div className="glass-board-hero rounded-2xl px-6 py-5 flex items-center gap-3 text-sm text-blue-100/90">
          <Loader2 className="w-4 h-4 text-sky-300 animate-spin shrink-0" />
          <span>Verifying your monthly subscription...</span>
        </div>
      </div>
    );
  }

  const graceExpiredLock =
    Boolean(license) && !isWithinOfflineGrace(license!) && Boolean(lockedReason);

  const showPaywall = (!license || graceExpiredLock) && !isDemo;

  if (showPaywall) {
    return (
      <div className="relative z-20 min-h-screen w-full flex items-center justify-center p-4 sm:p-6">
        <AnimatedContent
          distance={28}
          duration={0.6}
          delay={0.04}
          className="w-full max-w-4xl"
        >
          <div className="glass-board-hero rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Left Zone: Brand, License Unlock, Free Demo */}
            <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-5">
              <div className="space-y-5">
                {/* Brand Lockup */}
                <div className="flex items-center gap-4 select-none">
                  <MaloxieLogoMark className="h-13 w-auto max-w-[74px]" />
                  <div>
                    <h1 className="font-display font-bold text-3xl tracking-tight text-white">
                      Maloxie Body
                    </h1>
                    <p className="text-xs text-blue-200/75">
                      Monthly subscription required for saved data & cloud sync
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5 border-t border-white/12 pt-4">
                  <div className="flex items-center gap-2 text-sky-300 text-xs font-medium">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span>Active Monthly Subscription</span>
                  </div>
                  <h2 className="font-display font-semibold text-xl text-white">
                    Unlock with your license key
                  </h2>
                  <p className="text-sm text-blue-100/80 leading-relaxed">
                    Already subscribed? Paste the license key from your Gumroad receipt email to access your private logs, photos, and goals.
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

                {/* Quick Retry for Saved Key Past Offline Grace */}
                {graceExpiredLock && license && (
                  <div className="glass-subcard rounded-xl px-4 py-3 space-y-2.5">
                    <p className="text-xs text-blue-100/80">
                      Saved plan:{' '}
                      <span className="font-semibold text-white">
                        {license.planName}
                        {license.priceLabel ? ` · ${license.priceLabel}` : ''}
                      </span>
                    </p>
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
                )}

                {/* License Key Form */}
                <form onSubmit={(e) => void handleUnlockSubmit(e)} className="space-y-3">
                  <div>
                    <label
                      htmlFor="subscription-license-input"
                      className="flex items-center gap-1.5 text-xs font-medium text-blue-100/85 mb-1.5"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      <span>License Key</span>
                    </label>
                    <input
                      id="subscription-license-input"
                      type="text"
                      autoComplete="off"
                      spellCheck={false}
                      placeholder="XXXXXXXX-XXXXXXXX-XXXXXXXX-XXXXXXXX"
                      value={keyInput}
                      onChange={(e) => setKeyInput(e.target.value)}
                      disabled={submitting}
                      className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num focus:outline-none focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20 transition-colors"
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
                        <span>Unlock</span>
                      </>
                    )}
                  </AppButton>
                </form>

                {/* Free Demo Option (Sample data only) */}
                <div className="pt-1">
                  <AppButton
                    variant="secondary"
                    size="md"
                    fullWidth
                    disabled={submitting}
                    onClick={handleEnterDemo}
                  >
                    <Play className="w-4 h-4 shrink-0" />
                    <span>Try Free Demo (Sample Data)</span>
                  </AppButton>
                </div>
              </div>

              {/* Support Email Footer */}
              <div className="pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-200/65">
                <span>Need billing help?</span>
                <a
                  href={`mailto:${LICENSE_SUPPORT_EMAIL}?subject=${encodeURIComponent('Maloxie Body Subscription Help')}`}
                  className="inline-flex items-center gap-1.5 font-medium text-sky-300 hover:text-sky-200 transition-colors"
                >
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>{LICENSE_SUPPORT_EMAIL}</span>
                </a>
              </div>
            </div>

            {/* Right Zone: Monthly Subscription Plans */}
            <div className="lg:col-span-6 p-6 sm:p-8 border-t lg:border-t-0 lg:border-l border-white/12 bg-slate-950/25 flex flex-col justify-between gap-4">
              <div className="space-y-1.5">
                <h3 className="font-display font-semibold text-lg text-white">
                  Choose a monthly plan
                </h3>
                <p className="text-xs text-blue-200/75 leading-relaxed">
                  Subscribe securely on Gumroad. Cancel anytime — access continues through the end of your paid month.
                </p>
              </div>

              <div className="space-y-3 flex-1 flex flex-col justify-center">
                {SUBSCRIPTION_PLANS.map((plan) => (
                  <div
                    key={plan.id}
                    className={`rounded-xl p-4 border transition-colors ${
                      plan.highlight
                        ? 'bg-sky-500/12 border-sky-300/40'
                        : 'bg-white/5 border-white/12'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <h4 className="font-display font-semibold text-base text-white">
                        {plan.name}
                      </h4>
                      <span className="font-mono-num font-semibold text-sm text-sky-200 whitespace-nowrap shrink-0">
                        {plan.price}
                      </span>
                    </div>
                    <p className="text-xs text-blue-100/75 mt-1 leading-relaxed">
                      {plan.description}
                    </p>
                    <a
                      href={plan.checkoutUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center justify-center gap-2 w-full min-h-[42px] px-4 py-2 text-xs font-semibold rounded-xl bg-white/10 hover:bg-sky-400/25 border border-white/15 hover:border-sky-300/50 text-white transition-colors whitespace-nowrap"
                    >
                      <span>Subscribe — {plan.price}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  </div>
                ))}
              </div>

              <p className="text-[11px] text-blue-200/60 leading-relaxed">
                Standalone Maloxie Forge keys do not unlock Maloxie Body. Use All-Access Monthly for all 5 apps plus Forge.
              </p>
            </div>
          </div>
        </AnimatedContent>
      </div>
    );
  }

  return (
    <>
      {offlineBanner && !isDemo && (
        <div role="status" aria-live="polite" className="sr-only">
          {offlineBanner}
        </div>
      )}
      {children({
        license: isDemo ? null : license,
        isDemo,
        switchLicenseKey: handleSwitchLicenseKey,
        enterDemo: handleEnterDemo,
        exitDemoToPaywall: handleExitDemoToPaywall,
      })}
    </>
  );
};
