import React, { useMemo, useState } from 'react';
import {
  User,
  browserPopupRedirectResolver,
  signInWithPopup,
  signInWithRedirect,
} from 'firebase/auth';
import { ArrowRight, KeyRound, LifeBuoy, Play, RefreshCw } from 'lucide-react';
import { auth, googleAccountSwitchProvider, googleProvider } from '../firebase';
import { useLanguage } from '../i18n/LanguageContext';
import { AppLanguage, LANGUAGE_OPTIONS } from '../i18n/translations';
import { SupportModal } from './SupportModal';
import { AnimatedContent } from './ui/animated-content';
import { AppButton } from './ui/app-button';
import { MaloxieLogoMark } from './ui/maloxie-logo';

interface SignInScreenProps {
  onSignedIn?: (user: User) => void;
  onUseDemo?: () => void;
  onManageLicense?: () => void;
  initialError?: string | null;
}

export const SignInScreen: React.FC<SignInScreenProps> = ({
  onSignedIn,
  onUseDemo,
  onManageLicense,
  initialError = null,
}) => {
  const { language, setLanguage, t } = useLanguage();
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
        <div className="glass-board-hero rounded-2xl p-6 sm:p-8 space-y-5">
          {/* Brand Logo & Name */}
          <div className="flex items-center gap-4 select-none">
            <MaloxieLogoMark className="h-14 w-auto max-w-[78px]" />
            <div>
              <h1 className="font-display font-bold text-3xl tracking-tight text-white">
                Maloxie
              </h1>
              <p className="text-xs text-blue-200/75">{t.signInTagline}</p>
            </div>
          </div>

          {/* What the App Does */}
          <div className="space-y-1.5 border-t border-white/12 pt-4">
            <h2 className="font-display font-semibold text-lg text-white">
              {t.signInTitle}
            </h2>
            <p className="text-sm text-blue-100/80 leading-relaxed">
              {t.signInDescription}
            </p>
          </div>

          {activeError && (
            <div className="rounded-xl bg-rose-500/15 border border-rose-400/35 px-4 py-3 text-xs sm:text-sm text-rose-100 leading-relaxed">
              {activeError}
            </div>
          )}

          {/* Sign-In & Demo Buttons */}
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

            {showFallbackHelp && !isInIframe && (
              <div className="pt-0.5 flex flex-col gap-2">
                <AppButton
                  variant="secondary"
                  size="sm"
                  fullWidth
                  onClick={() => void handleRedirectSignIn()}
                  disabled={signingIn}
                >
                  <span>{t.redirectSignIn}</span>
                </AppButton>
              </div>
            )}

            {onUseDemo && (
              <AppButton
                variant="secondary"
                size="md"
                fullWidth
                onClick={onUseDemo}
                disabled={signingIn}
              >
                <Play className="w-4 h-4 shrink-0" />
                <span>{t.useDemo}</span>
              </AppButton>
            )}
          </div>

          {/* Language Buttons */}
          <div className="pt-4 border-t border-white/10">
            <div
              role="group"
              aria-label={t.languageLabel}
              className="grid grid-cols-3 gap-1.5"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <AppButton
                  key={opt.code}
                  variant={language === opt.code ? 'segment-active' : 'segment'}
                  size="xs"
                  fullWidth
                  onClick={() => setLanguage(opt.code as AppLanguage)}
                >
                  {opt.nativeLabel}
                </AppButton>
              ))}
            </div>
          </div>

          {/* Report Issue & Manage License Buttons */}
          <div className="pt-3 border-t border-white/10 space-y-1.5">
            {onManageLicense && (
              <AppButton
                variant="ghost"
                size="xs"
                fullWidth
                onClick={onManageLicense}
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                <span>Manage Subscription / Switch License Key</span>
              </AppButton>
            )}
            <AppButton
              variant="ghost"
              size="xs"
              fullWidth
              onClick={() => setSupportOpen(true)}
            >
              <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
              <span>{t.contactSupport}</span>
            </AppButton>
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
