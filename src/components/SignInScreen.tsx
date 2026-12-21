import React, { useMemo, useState } from 'react';
import {
  User,
  browserPopupRedirectResolver,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import { ArrowRight, ExternalLink, Globe, LifeBuoy, RefreshCw, ShieldCheck, WifiOff } from 'lucide-react';
import { auth, googleAccountSwitchProvider, googleProvider } from '../firebase';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLanguage, LANGUAGE_OPTIONS } from '../i18n/translations';
import { PWAInstallButton, useOnlineStatus } from './PWAStatusAndInstall';
import { SupportModal } from './SupportModal';
import { AnimatedContent } from './ui/animated-content';
import { AppButton } from './ui/app-button';
import { MaloxieLogoMark } from './ui/maloxie-logo';

interface SignInScreenProps {
  onSignedIn?: (user: User) => void;
  onContinueOffline?: () => void;
  initialError?: string | null;
  reduceEffects?: boolean;
  onToggleReduceEffects?: () => void;
}

export const SignInScreen: React.FC<SignInScreenProps> = ({
  onSignedIn,
  onContinueOffline,
  initialError = null,
  reduceEffects = false,
  onToggleReduceEffects,
}) => {
  const { language, setLanguage, t } = useLanguage();
  const isOnline = useOnlineStatus();
  const [signingIn, setSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);
  const [showFallbackHelp, setShowFallbackHelp] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const isInIframe = useMemo(() => {
    try {
      return typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      return true;
    }
  }, []);

  const handleGoogleSignIn = async (chooseAccount = false) => {
    setErrorMsg(null);
    setSigningIn(true);
    try {
      const provider = chooseAccount ? googleAccountSwitchProvider : googleProvider;
      const credential = await signInWithPopup(
        auth,
        provider,
        browserPopupRedirectResolver
      );
      if (credential?.user) {
        onSignedIn?.(credential.user);
      }
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      const rawMessage = err instanceof Error ? err.message : '';

      setShowFallbackHelp(true);

      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setErrorMsg(
          isInIframe
            ? 'Sign-in did not finish inside the embedded preview popup. Try opening Maloxie in a new tab below and signing in there.'
            : 'Sign-in popup was closed before completing. Try again or use Redirect Sign-In below.'
        );
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(
          isInIframe
            ? 'Your browser blocked the sign-in popup. Allow popups or open Maloxie in a new tab below.'
            : 'Your browser blocked the sign-in popup. Use Redirect Sign-In below instead.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setErrorMsg(
          `This domain (${window.location.hostname}) is not yet authorized in Firebase Authentication (${code}).`
        );
      } else {
        setErrorMsg(
          `Google sign-in could not complete${code ? ` (${code})` : ''}. ${rawMessage || 'Please try again.'}`
        );
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleRedirectSignIn = async () => {
    setErrorMsg(null);
    setSigningIn(true);
    try {
      await signInWithRedirect(auth, googleAccountSwitchProvider, browserPopupRedirectResolver);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      setErrorMsg(`Redirect sign-in failed${code ? ` (${code})` : ''}. Please try again.`);
      setSigningIn(false);
    }
  };

  const activeError = errorMsg || initialError;

  return (
    <div className="relative z-20 min-h-screen w-full flex items-center justify-center p-4 sm:p-6">
      <AnimatedContent distance={32} duration={0.65} delay={0.05} className="w-full max-w-md">
        <div className="glass-board-hero rounded-2xl p-6 sm:p-8 space-y-6">
          {/* Static Transparent Brand Header */}
          <div className="flex items-center gap-4 select-none">
            <MaloxieLogoMark className="h-14 w-auto max-w-[78px]" />
            <div>
              <h1 className="font-display font-bold text-3xl tracking-tight text-white">
                Maloxie
              </h1>
              <p className="text-xs text-blue-200/75">{t.signInTagline}</p>
            </div>
          </div>

          {/* Core Sign-In Prompt */}
          <div className="space-y-2 border-t border-white/12 pt-5">
            <h2 className="font-display font-semibold text-xl text-white">
              {t.signInTitle}
            </h2>
            <p className="text-sm text-blue-100/80 leading-relaxed">
              {t.signInDescription}
            </p>
            <p className="text-xs text-sky-300/85 leading-relaxed">
              {t.persistentSessionNote}
            </p>
          </div>

          {activeError && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs sm:text-sm text-rose-100 leading-relaxed">
              {activeError}
            </div>
          )}

          {/* Primary Google Sign-In Actions */}
          <div className="space-y-2.5">
            <AppButton
              variant="primary"
              size="md"
              fullWidth
              onClick={() => void handleGoogleSignIn(false)}
              disabled={signingIn}
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
                />
              </svg>
              <span>{signingIn ? t.signingIn : t.continueWithGoogle}</span>
              {!signingIn && <ArrowRight className="w-4 h-4" />}
            </AppButton>

            <AppButton
              variant="ghost"
              size="xs"
              fullWidth
              onClick={() => void handleGoogleSignIn(true)}
              disabled={signingIn}
            >
              <RefreshCw className="w-3.5 h-3.5 shrink-0" />
              <span>{t.switchAccount}</span>
            </AppButton>

            {(showFallbackHelp || isInIframe) && (
              <div className="pt-1 flex flex-col gap-2">
                {!isInIframe ? (
                  <AppButton
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => void handleRedirectSignIn()}
                    disabled={signingIn}
                  >
                    <span>{t.redirectSignIn}</span>
                  </AppButton>
                ) : (
                  <a
                    href={typeof window !== 'undefined' ? window.location.href : '#'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] px-4 py-2.5 text-xs font-medium text-sky-200 hover:text-white transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span>{t.openInNewTab}</span>
                  </a>
                )}
              </div>
            )}

            <div className="flex items-start gap-2.5 text-xs text-blue-200/70 pt-1">
              <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
              <span className="leading-relaxed">{t.privacyNote}</span>
            </div>

            {onContinueOffline && (
              <div className="pt-3 border-t border-white/10 space-y-2">
                <AppButton
                  variant={!isOnline ? 'primary' : 'secondary'}
                  size="sm"
                  fullWidth
                  onClick={onContinueOffline}
                  disabled={signingIn}
                >
                  <WifiOff className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.continueOffline}</span>
                </AppButton>
                <p className="text-[11px] text-blue-200/65 text-center leading-snug">
                  {t.offlineHint}
                </p>
              </div>
            )}

            {/* Language Selector */}
            <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-3">
              <label
                htmlFor="signin-language-select"
                className="flex items-center gap-1.5 text-xs text-blue-200/75"
              >
                <Globe className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                <span>{t.languageLabel}</span>
              </label>
              <select
                id="signin-language-select"
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="px-2.5 py-1.5 text-xs bg-white/8 border border-white/15 text-white rounded-xl focus:outline-none focus:border-sky-400"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code} className="bg-[#091534] text-white">
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            {onToggleReduceEffects && (
              <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-3">
                <span className="text-xs text-blue-200/70">{t.visualEffects}</span>
                <div className="grid grid-cols-2 gap-1 p-1 bg-white/8 border border-white/10 rounded-xl">
                  <AppButton
                    variant={!reduceEffects ? 'segment-active' : 'segment'}
                    size="xs"
                    onClick={() => reduceEffects && onToggleReduceEffects()}
                  >
                    {t.effectsFull}
                  </AppButton>
                  <AppButton
                    variant={reduceEffects ? 'segment-active' : 'segment'}
                    size="xs"
                    onClick={() => !reduceEffects && onToggleReduceEffects()}
                  >
                    {t.effectsReduced}
                  </AppButton>
                </div>
              </div>
            )}

            <div className="pt-2.5 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
              <PWAInstallButton />
              <AppButton
                variant="ghost"
                size="xs"
                onClick={() => setSupportOpen(true)}
              >
                <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
                <span>{t.contactSupport}</span>
              </AppButton>
            </div>
          </div>
        </div>
      </AnimatedContent>

      <SupportModal
        isOpen={supportOpen}
        onClose={() => setSupportOpen(false)}
      />
    </div>
  );
};
