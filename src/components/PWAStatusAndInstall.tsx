import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Download, ExternalLink, Monitor, Smartphone, WifiOff, X } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import { AppButton, AppIconButton } from './ui/app-button';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

// Capture beforeinstallprompt globally at module load so early Android Chrome events are never missed
let sharedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let sharedInstalled = false;
const promptListeners = new Set<() => void>();

function notifyPromptListeners() {
  promptListeners.forEach((cb) => cb());
}

if (typeof window !== 'undefined') {
  const isAlreadyStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  sharedInstalled = Boolean(isAlreadyStandalone);

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    sharedDeferredPrompt = e as BeforeInstallPromptEvent;
    notifyPromptListeners();
  });

  window.addEventListener('appinstalled', () => {
    sharedInstalled = true;
    sharedDeferredPrompt = null;
    notifyPromptListeners();
  });
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return isOnline;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => sharedDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState(() => sharedInstalled);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) {
      sharedInstalled = true;
      setIsInstalled(true);
    }

    const ua = window.navigator.userAgent.toLowerCase();
    const isAppleTouch =
      /iphone|ipad|ipod/.test(ua) ||
      (ua.includes('macintosh') && navigator.maxTouchPoints > 1);
    const isAndroidDevice = /android/.test(ua);
    setIsIOS(isAppleTouch);
    setIsAndroid(isAndroidDevice);

    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    const syncShared = () => {
      setDeferredPrompt(sharedDeferredPrompt);
      setIsInstalled(sharedInstalled);
    };

    promptListeners.add(syncShared);
    syncShared();

    return () => {
      promptListeners.delete(syncShared);
    };
  }, []);

  const install = async () => {
    const promptEvent = sharedDeferredPrompt || deferredPrompt;
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      sharedInstalled = true;
      sharedDeferredPrompt = null;
      notifyPromptListeners();
      return true;
    }
    return false;
  };

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isIOS,
    isAndroid,
    isInIframe,
    install,
  };
}

type GuideTab = 'android' | 'ios' | 'desktop';

export const PWAInstallButton: React.FC<{ fullWidth?: boolean }> = ({ fullWidth = false }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, isInIframe, install } = usePWAInstall();
  const { t } = useLanguage();
  const [showGuide, setShowGuide] = useState(false);
  const [guideTab, setGuideTab] = useState<GuideTab>('android');

  useEffect(() => {
    if (isAndroid) setGuideTab('android');
    else if (isIOS) setGuideTab('ios');
    else setGuideTab('desktop');
  }, [isAndroid, isIOS]);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    if (isAndroid) setGuideTab('android');
    else if (isIOS) setGuideTab('ios');
    else setGuideTab('desktop');
    setShowGuide(true);
  };

  const title =
    guideTab === 'android'
      ? t.installAndroidTitle
      : guideTab === 'ios'
      ? t.installIosTitle
      : t.installDesktopTitle;

  const step1 =
    guideTab === 'android'
      ? t.installAndroidStep1
      : guideTab === 'ios'
      ? t.installIosStep1
      : t.installDesktopStep1;

  const step2 =
    guideTab === 'android'
      ? t.installAndroidStep2
      : guideTab === 'ios'
      ? t.installIosStep2
      : t.installDesktopStep2;

  return (
    <>
      <AppButton
        variant="secondary"
        size="xs"
        fullWidth={fullWidth}
        onClick={() => void handleInstallClick()}
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{t.installApp}</span>
      </AppButton>

      {showGuide &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            data-theme="dark"
            className="fixed inset-0 z-[75] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowGuide(false)}
          >
            <div
              className="glass-board-hero rounded-2xl max-w-sm w-full p-5 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src="/apple-touch-icon.png"
                    alt="Maloxie icon"
                    className="w-8 h-8 rounded-lg border border-white/15 shrink-0"
                  />
                  <h3 className="font-display font-semibold text-base text-white truncate">
                    {title}
                  </h3>
                </div>
                <AppIconButton
                  iconSize="sm"
                  aria-label={t.close}
                  onClick={() => setShowGuide(false)}
                >
                  <X className="w-4 h-4" />
                </AppIconButton>
              </div>

              {/* Platform Switcher: Android, iOS, Desktop */}
              <div className="grid grid-cols-3 gap-1 p-1 bg-white/8 border border-white/10 rounded-xl">
                <AppButton
                  variant={guideTab === 'android' ? 'segment-active' : 'segment'}
                  size="xs"
                  fullWidth
                  onClick={() => setGuideTab('android')}
                >
                  <Smartphone className="w-3 h-3 shrink-0" />
                  <span>Android</span>
                </AppButton>
                <AppButton
                  variant={guideTab === 'ios' ? 'segment-active' : 'segment'}
                  size="xs"
                  fullWidth
                  onClick={() => setGuideTab('ios')}
                >
                  <Smartphone className="w-3 h-3 shrink-0" />
                  <span>iOS</span>
                </AppButton>
                <AppButton
                  variant={guideTab === 'desktop' ? 'segment-active' : 'segment'}
                  size="xs"
                  fullWidth
                  onClick={() => setGuideTab('desktop')}
                >
                  <Monitor className="w-3 h-3 shrink-0" />
                  <span>Desktop</span>
                </AppButton>
              </div>

              <div className="space-y-2 text-sm text-blue-100/85 leading-relaxed">
                <p>{step1}</p>
                <p>{step2}</p>
              </div>

              {isInstallable && (
                <AppButton
                  variant="primary"
                  size="sm"
                  fullWidth
                  onClick={() => {
                    void install().then((ok) => {
                      if (ok) setShowGuide(false);
                    });
                  }}
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.installApp}</span>
                </AppButton>
              )}

              {isInIframe && !isInstallable && guideTab !== 'ios' && (
                <a
                  href={typeof window !== 'undefined' ? window.location.href : '#'}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-sky-400/35 bg-sky-400/15 hover:bg-sky-400/25 px-3.5 py-2 text-xs font-medium text-sky-100 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.installOpenNewTab}</span>
                </a>
              )}

              <AppButton
                variant={isInstallable ? 'ghost' : 'primary'}
                size="sm"
                fullWidth
                onClick={() => setShowGuide(false)}
              >
                {t.close}
              </AppButton>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { t } = useLanguage();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-[65] glass-board-hero rounded-xl px-3.5 py-2 flex items-center gap-2 text-xs font-medium text-amber-200 border border-amber-400/35 shadow-xl max-w-[calc(100vw-2rem)]"
    >
      <WifiOff className="w-3.5 h-3.5 text-amber-300 shrink-0" />
      <span>{t.offlineBanner}</span>
    </div>
  );
};
