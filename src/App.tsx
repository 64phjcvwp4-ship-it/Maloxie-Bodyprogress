import { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  User,
  browserPopupRedirectResolver,
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Bell,
  Camera,
  ClipboardList,
  Compass,
  Globe,
  KeyRound,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  Orbit,
  Play,
  Plus,
  RefreshCw,
  Target,
  WifiOff,
  X,
} from 'lucide-react';
import { LicenseGate } from './components/LicenseGate';
import { OfflineIndicator, PWAInstallButton } from './components/PWAStatusAndInstall';
import { SignInScreen } from './components/SignInScreen';
import { SoapBubbleMaterial } from './components/soap-bubble';
import { AppButton, AppIconButton } from './components/ui/app-button';
import { Crosshair } from './components/ui/crosshair';
import { LiquidMetal } from './components/ui/liquid-metal';
import { MaloxieLogoMark } from './components/ui/maloxie-logo';
import Strands from './components/ui/strands';
import { auth, googleAccountSwitchProvider } from './firebase';
import { useLanguage } from './i18n/LanguageContext';
import { AppLanguage, LANGUAGE_OPTIONS } from './i18n/translations';
import {
  ClothingSizeEntry,
  GoalSettings,
  MeasurementEntry,
  MeasurementKey,
  PhotoAngle,
  ProgressPhotoSet,
  TrackerState,
  UnitSystem,
  WeightEntry,
  WinNote,
} from './types/tracker';
import {
  addClothingSizeInDb,
  addMeasurementLogInDb,
  addWeightLogInDb,
  addWinNoteInDb,
  clearAllUserDataInDb,
  deleteClothingSizeInDb,
  deleteMeasurementLogInDb,
  deletePhotoSetInDb,
  deleteWeightLogInDb,
  deleteWinNoteInDb,
  ensureUserWorkspaceAndProfile,
  restoreSampleUserDataInDb,
  savePhotoSetInDb,
  subscribeUserTracker,
  togglePinWinInDb,
  updateGoalsInDb,
  updateUnitSystemInDb,
} from './utils/firestoreSync';
import {
  dispatchBrowserNotification,
  loadHabitReminders,
  loadTimerState,
  saveHabitReminders,
  saveTimerState,
} from './utils/notifications';
import {
  clearAllPhotoSetsFromDb,
  clearCachedTrackerStateForUser,
  deletePhotoSetFromDb,
  getEmptyTrackerState,
  getSamplePhotoSets,
  getSampleTrackerState,
  loadCachedTrackerStateForUser,
  loadPhotoSets,
  loadTrackerState,
  saveCachedTrackerStateForUser,
  savePhotoSetToDb,
  saveTrackerState,
} from './utils/storage';
import { StoredLicense } from './utils/license';
import { generateId, todayIsoDate } from './utils/units';
import type { OnboardingPayload } from './components/CustomerOnboardingModal';

const OFFLINE_MODE_KEY = 'maloxie_offline_mode_v1';
const DEMO_MODE_KEY = 'maloxie_demo_mode_v1';
const DEMO_STATE_KEY = 'maloxie_demo_state_v1';
const ONBOARDING_DONE_PREFIX = 'maloxie_onboarding_done_v1_';

function getOnboardingDoneKey(uid?: string): string {
  return `${ONBOARDING_DONE_PREFIX}${uid || 'offline'}`;
}

function isOnboardingDone(uid?: string): boolean {
  try {
    return localStorage.getItem(getOnboardingDoneKey(uid)) === 'true';
  } catch {
    return false;
  }
}

function markOnboardingDone(uid?: string): void {
  try {
    localStorage.setItem(getOnboardingDoneKey(uid), 'true');
  } catch {
    // Ignore storage errors
  }
}

const OverviewView = lazy(() =>
  import('./components/OverviewView').then((m) => ({ default: m.OverviewView }))
);
const LogsView = lazy(() =>
  import('./components/LogsView').then((m) => ({ default: m.LogsView }))
);
const PhotosCompareView = lazy(() =>
  import('./components/PhotosCompareView').then((m) => ({ default: m.PhotosCompareView }))
);
const GoalsSizesView = lazy(() =>
  import('./components/GoalsSizesView').then((m) => ({ default: m.GoalsSizesView }))
);
const TimersRemindersView = lazy(() =>
  import('./components/TimersRemindersView').then((m) => ({ default: m.TimersRemindersView }))
);
const MaloxieAiView = lazy(() =>
  import('./components/MaloxieAiView').then((m) => ({ default: m.MaloxieAiView }))
);
const WeeklyCheckInModal = lazy(() =>
  import('./components/WeeklyCheckInModal').then((m) => ({ default: m.WeeklyCheckInModal }))
);
const IntroOverlay = lazy(() =>
  import('./components/IntroOverlay').then((m) => ({ default: m.IntroOverlay }))
);
const SupportModal = lazy(() =>
  import('./components/SupportModal').then((m) => ({ default: m.SupportModal }))
);
const CustomerOnboardingModal = lazy(() =>
  import('./components/CustomerOnboardingModal').then((m) => ({
    default: m.CustomerOnboardingModal,
  }))
);
const SubscriptionModal = lazy(() =>
  import('./components/SubscriptionModal').then((m) => ({
    default: m.SubscriptionModal,
  }))
);

type NavTab = 'overview' | 'logs' | 'photos' | 'goals' | 'reminders' | 'assistant';

interface MaloxieWorkspaceProps {
  license: StoredLicense | null;
  isDemo: boolean;
  onSwitchLicenseKey: () => void;
  onEnterDemo: () => void;
  onExitDemoToPaywall: () => void;
  reduceEffects: boolean;
  setReduceEffects: (next: boolean) => void;
}

function MaloxieWorkspace({
  license,
  isDemo,
  onSwitchLicenseKey,
  onEnterDemo,
  onExitDemoToPaywall,
  reduceEffects,
  setReduceEffects,
}: MaloxieWorkspaceProps) {
  const { language, setLanguage, t } = useLanguage();

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [switchingAccount, setSwitchingAccount] = useState(false);
  const [offlineMode, setOfflineMode] = useState<boolean>(() => {
    if (isDemo) return false;
    try {
      return localStorage.getItem(OFFLINE_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const demoMode = isDemo;
  const [localReady, setLocalReady] = useState(false);
  const [syncReady, setSyncReady] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [state, setState] = useState<TrackerState>(() => getEmptyTrackerState('imperial'));
  const [photoSets, setPhotoSets] = useState<ProgressPhotoSet[]>([]);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [subscriptionModalOpen, setSubscriptionModalOpen] = useState(false);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showIntro, setShowIntro] = useState(() => !reduceEffects);
  const [introRevealKey, setIntroRevealKey] = useState(0);

  const navItems = useMemo(
    () => [
      { id: 'overview' as const, label: t.navOverview, icon: LayoutDashboard },
      { id: 'logs' as const, label: t.navLogs, icon: ClipboardList },
      { id: 'photos' as const, label: t.navPhotos, icon: Camera },
      { id: 'goals' as const, label: t.navGoals, icon: Target },
      { id: 'reminders' as const, label: t.navReminders, icon: Bell },
      { id: 'assistant' as const, label: t.navAssistant, icon: Orbit },
    ],
    [t]
  );

  // Firebase Auth listener + redirect result recovery (disabled in free Demo Mode so real saved data stays gated)
  useEffect(() => {
    if (isDemo || !license) {
      setAuthUser(null);
      setAuthReady(true);
      setAuthError(null);
      return;
    }

    let active = true;

    getRedirectResult(auth, browserPopupRedirectResolver)
      .then((res) => {
        if (!active) return;
        if (res?.user) {
          setAuthUser(res.user);
          setAuthError(null);
        }
      })
      .catch((err: unknown) => {
        if (!active) return;
        const code =
          typeof err === 'object' && err !== null && 'code' in err
            ? String((err as { code?: unknown }).code)
            : '';
        if (code && code !== 'auth/no-auth-event') {
          setAuthError(`Sign-in redirect could not complete (${code}). Please try again.`);
        }
      });

    const unsub = onAuthStateChanged(auth, (user) => {
      if (!active) return;
      setAuthUser(user);
      setAuthReady(true);
      if (!user) {
        setSyncReady(false);
        setSyncError(null);
        const savedLocal = (() => {
          try {
            return localStorage.getItem(OFFLINE_MODE_KEY) === 'true';
          } catch {
            return false;
          }
        })();
        if (!savedLocal) {
          setState(getEmptyTrackerState('imperial'));
          setPhotoSets([]);
        }
      } else {
        setAuthError(null);
        setOfflineMode(false);
        try {
          localStorage.removeItem(OFFLINE_MODE_KEY);
          localStorage.removeItem(DEMO_MODE_KEY);
        } catch {
          // Ignore storage errors
        }
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, [isDemo, license]);

  // Notify once when the service worker finishes caching assets for offline use
  useEffect(() => {
    const onOfflineReady = () => {
      setToastMessage(t.offlineReadyToast);
    };
    window.addEventListener('maloxie:offline-ready', onOfflineReady);
    return () => window.removeEventListener('maloxie:offline-ready', onOfflineReady);
  }, [t.offlineReadyToast]);

  // Demo or Offline local-only hydration
  useEffect(() => {
    if (!authReady || authUser || (!offlineMode && !demoMode)) {
      setLocalReady(false);
      return;
    }

    if (demoMode) {
      let nextState = getSampleTrackerState();
      try {
        const raw = localStorage.getItem(DEMO_STATE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<TrackerState>;
          const fallback = getSampleTrackerState();
          nextState = {
            ...fallback,
            ...parsed,
            goals: { ...fallback.goals, ...(parsed.goals || {}) },
          };
        }
      } catch {
        nextState = getSampleTrackerState();
      }
      setState(nextState);
      setPhotoSets(getSamplePhotoSets());
      setLocalReady(true);
      setSyncReady(true);
      setSyncError(null);
      return;
    }

    let cancelled = false;
    const localState = loadTrackerState();
    setState(localState);

    void loadPhotoSets(false)
      .then((sets) => {
        if (cancelled) return;
        setPhotoSets(sets);
        setLocalReady(true);
        setSyncReady(true);
        setSyncError(null);
      })
      .catch(() => {
        if (cancelled) return;
        setPhotoSets([]);
        setLocalReady(true);
        setSyncReady(true);
        setSyncError(null);
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, authUser, offlineMode, demoMode]);

  // Persist demo or offline/local-only edits locally
  useEffect(() => {
    if (authUser || !localReady) return;
    if (demoMode) {
      try {
        localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(state));
      } catch {
        // Ignore storage quota errors
      }
    } else if (offlineMode) {
      saveTrackerState(state);
    }
  }, [offlineMode, demoMode, authUser, localReady, state]);

  // Firestore workspace bootstrap & real-time sync (non-blocking for offline usability)
  useEffect(() => {
    if (!authReady || !authUser) return;

    let cancelled = false;
    let unsubTracker: (() => void) | null = null;
    const uid = authUser.uid;
    setSyncError(null);

    const cached = loadCachedTrackerStateForUser(uid);
    if (cached) {
      setState(cached);
      setSyncReady(true);
    } else if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSyncReady(true);
    } else {
      setSyncReady(false);
    }

    const markReady = () => {
      if (!cancelled) setSyncReady(true);
    };

    const offlineFallbackTimer = window.setTimeout(markReady, 2200);

    unsubTracker = subscribeUserTracker(uid, {
      onWorkspace: (patch) => {
        if (cancelled) return;
        setState((prev) => ({
          ...prev,
          unitSystem: patch.unitSystem,
          isSampleData: patch.isSampleData,
          goals: patch.goals,
        }));
        markReady();
      },
      onWeightLogs: (weightLogs) => {
        if (cancelled) return;
        setState((prev) => ({ ...prev, weightLogs }));
      },
      onMeasurementLogs: (measurementLogs) => {
        if (cancelled) return;
        setState((prev) => ({ ...prev, measurementLogs }));
      },
      onClothingSizes: (clothingSizes) => {
        if (cancelled) return;
        setState((prev) => ({ ...prev, clothingSizes }));
      },
      onWins: (wins) => {
        if (cancelled) return;
        setState((prev) => ({ ...prev, wins }));
      },
      onPhotoSets: (sets) => {
        if (cancelled) return;
        setPhotoSets(sets);
      },
    });

    const runBootstrap = () => {
      if (cancelled || (typeof navigator !== 'undefined' && !navigator.onLine)) return;
      ensureUserWorkspaceAndProfile(authUser)
        .then(() => {
          markReady();
        })
        .catch(() => {
          // Keep cached/local workspace usable; will retry when back online
          markReady();
        });
    };

    runBootstrap();
    window.addEventListener('online', runBootstrap);

    return () => {
      cancelled = true;
      window.clearTimeout(offlineFallbackTimer);
      window.removeEventListener('online', runBootstrap);
      if (unsubTracker) unsubTracker();
    };
  }, [authReady, authUser]);

  // Mirror signed-in tracker state to per-user local cache for instant offline reloads
  useEffect(() => {
    if (!authUser || !syncReady) return;
    saveCachedTrackerStateForUser(authUser.uid, state);
  }, [authUser, syncReady, state]);

  // Global background watcher for workout timer completion & scheduled daily/weekly habits
  useEffect(() => {
    if (!toastMessage) return;
    const hideId = window.setTimeout(() => setToastMessage(null), 5500);
    return () => window.clearTimeout(hideId);
  }, [toastMessage]);

  useEffect(() => {
    if (!authUser && !offlineMode && !demoMode) return;

    const checkSchedule = () => {
      const timer = loadTimerState();
      if (timer.running && timer.endTimestampMs !== null && Date.now() >= timer.endTimestampMs) {
        saveTimerState({
          ...timer,
          remainingSec: 0,
          running: false,
          endTimestampMs: null,
        });
        const label = timer.label || t.workoutRestTimer;
        void dispatchBrowserNotification(
          `Maloxie Timer: ${label}`,
          t.timerCompletedToast,
          'maloxie-timer-complete'
        );
        setToastMessage(`${label}: ${t.timerCompletedToast}`);
      }

      const now = new Date();
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')}`;
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(
        2,
        '0'
      )}`;
      const isSunday = now.getDay() === 0;

      const reminders = loadHabitReminders();
      let updated = false;
      const nextReminders = reminders.map((rem) => {
        if (!rem.enabled || rem.time !== hhmm || rem.lastTriggeredDate === todayKey) {
          return rem;
        }
        if (rem.cadence === 'weekly' && !isSunday) {
          return rem;
        }
        updated = true;
        void dispatchBrowserNotification(
          `Maloxie Reminder: ${rem.title}`,
          `${rem.time} (${rem.cadence})`,
          `maloxie-habit-${rem.id}`
        );
        setToastMessage(rem.title);
        return { ...rem, lastTriggeredDate: todayKey };
      });

      if (updated) {
        saveHabitReminders(nextReminders);
      }
    };

    const intervalId = window.setInterval(checkSchedule, 1000);
    return () => window.clearInterval(intervalId);
  }, [authUser, offlineMode, demoMode, t.timerCompletedToast, t.workoutRestTimer]);

  const uid = authUser?.uid;

  // Automatically present customer onboarding once to brand-new users (empty workspace, not demo mode)
  useEffect(() => {
    if (!authReady || !syncReady || demoMode || showIntro) return;
    if (!authUser && !offlineMode) return;
    if (isOnboardingDone(uid)) return;

    const hasExistingData =
      state.isSampleData ||
      state.weightLogs.length > 0 ||
      state.measurementLogs.length > 0 ||
      state.clothingSizes.length > 0 ||
      state.wins.length > 0 ||
      state.goals.targetWeightKg !== undefined ||
      state.goals.heightCm !== undefined ||
      Object.keys(state.goals.targetMeasurementsCm || {}).length > 0;

    if (hasExistingData) {
      markOnboardingDone(uid);
      return;
    }

    // Small settle window when online so returning Firestore users don't flash onboarding before subcollections arrive
    const delayMs =
      authUser && (typeof navigator === 'undefined' || navigator.onLine) ? 550 : 120;
    const timerId = window.setTimeout(() => {
      if (!isOnboardingDone(uid)) {
        setOnboardingOpen(true);
      }
    }, delayMs);

    return () => window.clearTimeout(timerId);
  }, [
    authReady,
    syncReady,
    demoMode,
    showIntro,
    authUser,
    offlineMode,
    uid,
    state.isSampleData,
    state.weightLogs.length,
    state.measurementLogs.length,
    state.clothingSizes.length,
    state.wins.length,
    state.goals.targetWeightKg,
    state.goals.heightCm,
    state.goals.targetMeasurementsCm,
  ]);

  const setUnitSystem = (unitSystem: UnitSystem) => {
    setState((prev) => ({ ...prev, unitSystem }));
    if (uid) void updateUnitSystemInDb(uid, unitSystem);
  };

  const handleAddWeight = (entry: Omit<WeightEntry, 'id'>) => {
    const id = generateId();
    const created: WeightEntry = { ...entry, id };
    setState((prev) => ({
      ...prev,
      weightLogs: [...prev.weightLogs, created],
    }));
    if (uid) void addWeightLogInDb(uid, id, entry);
  };

  const handleDeleteWeight = (id: string) => {
    setState((prev) => ({
      ...prev,
      weightLogs: prev.weightLogs.filter((w) => w.id !== id),
    }));
    if (uid) void deleteWeightLogInDb(uid, id);
  };

  const handleAddMeasurement = (entry: Omit<MeasurementEntry, 'id'>) => {
    const id = generateId();
    const created: MeasurementEntry = { ...entry, id };
    setState((prev) => ({
      ...prev,
      measurementLogs: [...prev.measurementLogs, created],
    }));
    if (uid) void addMeasurementLogInDb(uid, id, entry);
  };

  const handleDeleteMeasurement = (id: string) => {
    setState((prev) => ({
      ...prev,
      measurementLogs: prev.measurementLogs.filter((m) => m.id !== id),
    }));
    if (uid) void deleteMeasurementLogInDb(uid, id);
  };

  const handleSavePhotoSet = async (set: ProgressPhotoSet) => {
    const isExisting = photoSets.some((p) => p.id === set.id);
    setPhotoSets((prev) => {
      const exists = prev.some((p) => p.id === set.id);
      const next = exists ? prev.map((p) => (p.id === set.id ? set : p)) : [...prev, set];
      return next.sort((a, b) => b.date.localeCompare(a.date));
    });
    if (uid) {
      const savePromise = savePhotoSetInDb(uid, set, isExisting);
      if (typeof navigator === 'undefined' || navigator.onLine) {
        await savePromise;
      } else {
        void savePromise;
      }
    } else if (!demoMode) {
      await savePhotoSetToDb(set);
    }
  };

  const handleDeletePhotoSet = async (id: string) => {
    setPhotoSets((prev) => prev.filter((p) => p.id !== id));
    if (uid) {
      const deletePromise = deletePhotoSetInDb(uid, id);
      if (typeof navigator === 'undefined' || navigator.onLine) {
        await deletePromise;
      } else {
        void deletePromise;
      }
    } else if (!demoMode) {
      await deletePhotoSetFromDb(id);
    }
  };

  const handleUpdateGoals = (goals: GoalSettings) => {
    setState((prev) => ({ ...prev, goals }));
    if (uid) void updateGoalsInDb(uid, goals);
  };

  const handleAddClothingSize = (entry: Omit<ClothingSizeEntry, 'id'>) => {
    const id = generateId();
    const created: ClothingSizeEntry = { ...entry, id };
    setState((prev) => ({
      ...prev,
      clothingSizes: [...prev.clothingSizes, created],
    }));
    if (uid) void addClothingSizeInDb(uid, id, entry);
  };

  const handleDeleteClothingSize = (id: string) => {
    setState((prev) => ({
      ...prev,
      clothingSizes: prev.clothingSizes.filter((c) => c.id !== id),
    }));
    if (uid) void deleteClothingSizeInDb(uid, id);
  };

  const handleAddWin = (win: Omit<WinNote, 'id'>) => {
    const id = generateId();
    const created: WinNote = { ...win, id };
    setState((prev) => ({
      ...prev,
      wins: [...prev.wins, created],
    }));
    if (uid) void addWinNoteInDb(uid, id, win);
  };

  const handleTogglePinWin = (id: string) => {
    const existing = state.wins.find((w) => w.id === id);
    const nextPinned = existing ? !existing.pinned : true;
    setState((prev) => ({
      ...prev,
      wins: prev.wins.map((w) => (w.id === id ? { ...w, pinned: !w.pinned } : w)),
    }));
    if (uid) void togglePinWinInDb(uid, id, nextPinned);
  };

  const handleDeleteWin = (id: string) => {
    setState((prev) => ({
      ...prev,
      wins: prev.wins.filter((w) => w.id !== id),
    }));
    if (uid) void deleteWinNoteInDb(uid, id);
  };

  const handleClearAllData = async () => {
    setPhotoSets([]);
    setState((prev) => getEmptyTrackerState(prev.unitSystem));
    try {
      if (demoMode) {
        localStorage.removeItem(DEMO_STATE_KEY);
      } else {
        localStorage.removeItem('maloxie_tracker_state_v1');
        if (uid) clearCachedTrackerStateForUser(uid);
        await clearAllPhotoSetsFromDb();
      }
    } catch {
      // Ignore local cleanup errors
    }
    if (uid) {
      const clearPromise = clearAllUserDataInDb(uid, state.unitSystem);
      if (typeof navigator === 'undefined' || navigator.onLine) {
        await clearPromise;
      } else {
        void clearPromise;
      }
    }
  };

  const handleRestoreSampleData = async () => {
    const sample = { ...getSampleTrackerState(), unitSystem: state.unitSystem };
    const samplePhotos = getSamplePhotoSets();
    setState(sample);
    setPhotoSets(samplePhotos);
    if (uid) {
      saveCachedTrackerStateForUser(uid, sample);
      const restorePromise = restoreSampleUserDataInDb(uid, state.unitSystem);
      if (typeof navigator === 'undefined' || navigator.onLine) {
        await restorePromise;
      } else {
        void restorePromise;
      }
    } else if (demoMode) {
      try {
        localStorage.setItem(DEMO_STATE_KEY, JSON.stringify(sample));
      } catch {
        // Ignore storage errors
      }
    } else {
      saveTrackerState(sample);
      await clearAllPhotoSetsFromDb().catch(() => {});
      await Promise.all(samplePhotos.map((ps) => savePhotoSetToDb(ps).catch(() => {})));
    }
  };

  const handleWeeklyCheckInSubmit = async (payload: {
    date: string;
    weightKg?: number;
    bodyFatPct?: number;
    energy: 1 | 2 | 3 | 4 | 5;
    clothesFit?: string;
    notes?: string;
    measurementsCm: Partial<Record<MeasurementKey, number>>;
    photos: Partial<Record<PhotoAngle, string>>;
    winTitle?: string;
    winContent?: string;
  }) => {
    if (payload.weightKg !== undefined) {
      handleAddWeight({
        date: payload.date,
        weightKg: payload.weightKg,
        bodyFatPct: payload.bodyFatPct,
        energy: payload.energy,
        clothesFit: payload.clothesFit,
        notes: payload.notes,
        cadence: 'weekly',
      });
    }

    if (Object.keys(payload.measurementsCm).length > 0) {
      handleAddMeasurement({
        date: payload.date,
        valuesCm: payload.measurementsCm,
        notes: payload.notes,
      });
    }

    if (payload.winTitle && payload.winContent) {
      handleAddWin({
        date: payload.date,
        category: 'win',
        title: payload.winTitle,
        content: payload.winContent,
        pinned: false,
      });
    }

    if (Object.keys(payload.photos).length > 0) {
      await handleSavePhotoSet({
        id: generateId(),
        date: payload.date,
        label: 'Weekly Check-In',
        notes: payload.clothesFit || payload.notes,
        photos: payload.photos,
      });
    }
  };

  const handleCompleteOnboarding = (payload: OnboardingPayload) => {
    setUnitSystem(payload.unitSystem);

    const nextGoals: GoalSettings = {
      ...state.goals,
      goalTitle: payload.goalTitle,
      ...(payload.targetWeightKg !== undefined ? { targetWeightKg: payload.targetWeightKg } : {}),
      ...(payload.heightCm !== undefined ? { heightCm: payload.heightCm } : {}),
      ...(payload.targetDate !== undefined ? { targetDate: payload.targetDate } : {}),
    };
    handleUpdateGoals(nextGoals);

    const today = todayIsoDate();
    if (payload.startWeightKg !== undefined) {
      handleAddWeight({
        date: today,
        weightKg: payload.startWeightKg,
        cadence: 'weekly',
        notes: 'Day 1 baseline from setup',
      });
    }

    if (Object.keys(payload.measurementsCm).length > 0) {
      handleAddMeasurement({
        date: today,
        valuesCm: payload.measurementsCm,
        notes: 'Day 1 baseline from setup',
      });
    }

    markOnboardingDone(uid);
    setOnboardingOpen(false);
    setActiveTab('overview');
    setToastMessage('Setup complete — welcome to Maloxie!');
  };

  const handleSkipOnboarding = () => {
    markOnboardingDone(uid);
    setOnboardingOpen(false);
  };

  const handleSwitchAccount = async () => {
    setSwitchingAccount(true);
    setAuthError(null);
    try {
      const credential = await signInWithPopup(
        auth,
        googleAccountSwitchProvider,
        browserPopupRedirectResolver
      );
      if (credential?.user) {
        setAuthUser(credential.user);
        setMobileMenuOpen(false);
      }
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      // Keep current signed-in user intact if they closed or cancelled account picker
      if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setToastMessage(
          `Could not switch account${code ? ` (${code})` : ''}.`
        );
      }
    } finally {
      setSwitchingAccount(false);
    }
  };

  const handleUseDemo = () => {
    try {
      localStorage.removeItem(OFFLINE_MODE_KEY);
    } catch {
      // Ignore storage errors
    }
    setAuthError(null);
    setSyncError(null);
    setOfflineMode(false);
    onEnterDemo();
  };

  const handleExitOfflineMode = () => {
    setMobileMenuOpen(false);
    setCheckInOpen(false);
    setOfflineMode(false);
    try {
      localStorage.removeItem(OFFLINE_MODE_KEY);
    } catch {
      // Ignore storage errors
    }
    if (demoMode) {
      onExitDemoToPaywall();
    }
  };

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    setCheckInOpen(false);
    setOfflineMode(false);
    try {
      localStorage.removeItem(OFFLINE_MODE_KEY);
    } catch {
      // Ignore storage errors
    }
    if (demoMode) {
      onExitDemoToPaywall();
      return;
    }
    await signOut(auth);
  };

  const currentNavLabel =
    navItems.find((item) => item.id === activeTab)?.label || t.navOverview;

  const userInitial =
    (authUser?.displayName || authUser?.email || 'M').trim().charAt(0).toUpperCase() || 'M';

  const SidebarContent = (
    <div className="flex flex-col h-full glass-board rounded-2xl overflow-hidden">
      {/* Brand Lockup (static non-button display, transparent background) */}
      <div className="px-5 py-3.5 border-b border-white/10 flex items-center gap-3.5 shrink-0 select-none">
        <MaloxieLogoMark className="h-11 w-auto max-w-[64px]" />
        <span className="font-display font-bold text-2xl tracking-tight text-white whitespace-nowrap shrink-0">
          Maloxie
        </span>
      </div>

      {/* Scrollable sidebar body so Sign Out & Switch Account never clip on tablet/landscape viewports */}
      <div className="flex-1 min-h-0 flex flex-col overflow-y-auto">
        {/* Navigation Links */}
        <nav className="px-3 py-3.5 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <AppButton
                key={item.id}
                variant={active ? 'nav-active' : 'nav'}
                size="nav"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </AppButton>
            );
          })}
        </nav>

        {/* Unit System, Language & Visual Effects Preferences */}
        <div className="mt-auto px-4 py-3 border-t border-white/10 space-y-2.5 shrink-0">
          <div>
            <span className="text-xs font-medium text-blue-200/70 block mb-1">
              {t.measurementUnits}
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-white/8 border border-white/10 rounded-xl">
              <AppButton
                variant={state.unitSystem === 'imperial' ? 'segment-active' : 'segment'}
                size="xs"
                fullWidth
                onClick={() => setUnitSystem('imperial')}
              >
                lbs · in
              </AppButton>
              <AppButton
                variant={state.unitSystem === 'metric' ? 'segment-active' : 'segment'}
                size="xs"
                fullWidth
                onClick={() => setUnitSystem('metric')}
              >
                kg · cm
              </AppButton>
            </div>
          </div>

          <div>
            <span className="text-xs font-medium text-blue-200/70 block mb-1">
              {t.visualEffects}
            </span>
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-white/8 border border-white/10 rounded-xl">
              <AppButton
                variant={!reduceEffects ? 'segment-active' : 'segment'}
                size="xs"
                fullWidth
                onClick={() => setReduceEffects(false)}
              >
                {t.effectsFull}
              </AppButton>
              <AppButton
                variant={reduceEffects ? 'segment-active' : 'segment'}
                size="xs"
                fullWidth
                onClick={() => setReduceEffects(true)}
              >
                {t.effectsReduced}
              </AppButton>
            </div>
          </div>

          <div>
            <label
              htmlFor="sidebar-language-select"
              className="flex items-center gap-1.5 text-xs font-medium text-blue-200/70 mb-1"
            >
              <Globe className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span>{t.languageLabel}</span>
            </label>
            <select
              id="sidebar-language-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value as AppLanguage)}
              className="w-full px-2.5 py-1.5 text-xs bg-white/8 border border-white/15 text-white rounded-xl focus:outline-none focus:border-sky-400"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code} className="bg-[#091534] text-white">
                  {opt.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5 pt-0.5">
            <PWAInstallButton fullWidth />
            <div className="rounded-xl bg-white/5 border border-white/10 px-2.5 py-2 space-y-1.5">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="text-blue-200/65">Plan</span>
                <span className="font-medium text-sky-200 truncate">
                  {demoMode
                    ? 'Free Demo'
                    : license
                      ? license.planName
                      : 'Maloxie Body'}
                </span>
              </div>
              {license?.cancelled && !demoMode && (
                <p className="text-[10px] text-amber-200/85 leading-snug">
                  Cancelled · active through paid period
                </p>
              )}
              <AppButton
                variant="ghost"
                size="xs"
                fullWidth
                onClick={() => {
                  setMobileMenuOpen(false);
                  setSubscriptionModalOpen(true);
                }}
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                <span>Manage Subscription</span>
              </AppButton>
              {!demoMode && (
                <AppButton
                  variant="ghost"
                  size="xs"
                  fullWidth
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSwitchLicenseKey();
                  }}
                >
                  <RefreshCw className="w-3 h-3 shrink-0" />
                  <span>Switch License Key</span>
                </AppButton>
              )}
            </div>
            <AppButton
              variant="ghost"
              size="xs"
              fullWidth
              onClick={() => {
                setMobileMenuOpen(false);
                setOnboardingOpen(true);
              }}
            >
              <Compass className="w-3.5 h-3.5 shrink-0" />
              <span>Setup Guide</span>
            </AppButton>
            <AppButton
              variant="ghost"
              size="xs"
              fullWidth
              onClick={() => {
                setMobileMenuOpen(false);
                setSupportOpen(true);
              }}
            >
              <LifeBuoy className="w-3.5 h-3.5 shrink-0" />
              <span>{t.contactSupport}</span>
            </AppButton>
          </div>
        </div>

        {/* Signed-In User Account, Switch Account & Sign Out */}
        {authUser ? (
          <div className="px-4 py-3 border-t border-white/10 space-y-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              {authUser.photoURL ? (
                <img
                  src={authUser.photoURL}
                  alt={authUser.displayName || 'Account avatar'}
                  referrerPolicy="no-referrer"
                  className="w-8 h-8 rounded-lg object-cover shrink-0 border border-white/15"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-sky-400/20 border border-sky-300/30 text-sky-200 font-display font-semibold text-xs flex items-center justify-center shrink-0">
                  {userInitial}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-white truncate">
                  {authUser.displayName || 'Maloxie Member'}
                </p>
                <p className="text-[11px] text-blue-200/65 truncate">{authUser.email}</p>
              </div>
            </div>
            <p className="text-[10px] text-sky-200/60 leading-snug">{t.stayedSignedInHint}</p>
            <div className="grid grid-cols-2 gap-1.5">
              <AppButton
                variant="secondary"
                size="xs"
                fullWidth
                disabled={switchingAccount}
                onClick={() => void handleSwitchAccount()}
              >
                <RefreshCw className="w-3 h-3 shrink-0" />
                <span className="truncate">
                  {switchingAccount ? t.switchingAccount : t.switchAccount}
                </span>
              </AppButton>
              <AppButton
                variant="ghost"
                size="xs"
                fullWidth
                onClick={handleSignOut}
              >
                <LogOut className="w-3 h-3 shrink-0" />
                <span className="truncate">{t.signOut}</span>
              </AppButton>
            </div>
          </div>
        ) : demoMode || offlineMode ? (
          <div className="px-4 py-3 border-t border-white/10 space-y-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border ${
                demoMode
                  ? 'bg-sky-400/15 border-sky-300/30 text-sky-200'
                  : 'bg-amber-400/15 border-amber-300/30 text-amber-200'
              }`}>
                {demoMode ? <Play className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-white truncate">
                  {demoMode ? t.demoModeTitle : t.offlineModeTitle}
                </p>
                <p className="text-[11px] text-blue-200/65 truncate">
                  {demoMode ? t.demoModeSubtitle : t.offlineModeSavedLocal}
                </p>
              </div>
            </div>
            <AppButton
              variant="secondary"
              size="xs"
              fullWidth
              onClick={handleExitOfflineMode}
            >
              {demoMode ? (
                <LogOut className="w-3 h-3 shrink-0" />
              ) : (
                <RefreshCw className="w-3 h-3 shrink-0" />
              )}
              <span className="truncate">{demoMode ? t.exitDemo : t.signInToSync}</span>
            </AppButton>
          </div>
        ) : null}
      </div>
    </div>
  );

  return (
    <>
      {(authUser || offlineMode || demoMode) && <OfflineIndicator />}

        {toastMessage && (authUser || offlineMode || demoMode) && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-4 right-4 z-[66] glass-board-hero rounded-xl px-4 py-2.5 flex items-center gap-2.5 text-xs font-medium text-sky-100 border border-sky-400/40 shadow-2xl max-w-[calc(100vw-2rem)]"
          >
            <Bell className="w-4 h-4 text-sky-300 shrink-0" />
            <span className="truncate">{toastMessage}</span>
            <button
              type="button"
              onClick={() => setToastMessage(null)}
              aria-label={t.close}
              className="text-blue-200/70 hover:text-white ml-1"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {!authReady ? (
          <div className="relative z-20 min-h-screen w-full flex items-center justify-center p-6">
            <div className="glass-board rounded-2xl px-6 py-5 text-sm text-blue-100/85">
              {t.sessionChecking}
            </div>
          </div>
        ) : !authUser && !offlineMode && !demoMode ? (
          <SignInScreen
            initialError={authError}
            onUseDemo={handleUseDemo}
            onManageLicense={() => setSubscriptionModalOpen(true)}
            onSignedIn={(user) => {
              setAuthError(null);
              setOfflineMode(false);
              try {
                localStorage.removeItem(OFFLINE_MODE_KEY);
                localStorage.removeItem(DEMO_MODE_KEY);
              } catch {
                // Ignore storage errors
              }
              setAuthUser(user);
              setAuthReady(true);
            }}
          />
        ) : syncError ? (
          <div className="relative z-20 min-h-screen w-full flex items-center justify-center p-6">
            <div className="glass-board rounded-2xl max-w-md w-full p-6 space-y-4">
              <h2 className="font-display font-bold text-xl text-white">
                {t.workspaceSyncError}
              </h2>
              <p className="text-sm text-blue-100/80 leading-relaxed break-words">
                {syncError}
              </p>
              <div className="flex items-center gap-3">
                <AppButton variant="primary" size="sm" onClick={() => window.location.reload()}>
                  {t.retry}
                </AppButton>
                <AppButton variant="secondary" size="sm" onClick={handleSignOut}>
                  {t.signOut}
                </AppButton>
              </div>
            </div>
          </div>
        ) : !syncReady ? (
          <div className="relative z-20 min-h-screen w-full flex items-center justify-center p-6">
            <div className="glass-board rounded-2xl px-6 py-5 text-sm text-blue-100/85">
              {t.loadingWorkspace}
            </div>
          </div>
        ) : (
          <>
            {/* Floating Desktop Midnight Blue Glass Sidebar */}
            <aside className="hidden lg:block w-64 shrink-0 sticky top-5 h-[calc(100dvh-2.5rem)] z-20">
              {SidebarContent}
            </aside>

            {/* Mobile Sidebar Drawer */}
            {mobileMenuOpen && (
              <div className="fixed inset-0 z-50 lg:hidden flex p-3">
                <div
                  className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
                  onClick={() => setMobileMenuOpen(false)}
                />
                <div className="relative w-64 max-w-[82vw] h-full z-10">
                  <AppIconButton
                    aria-label={t.close}
                    iconSize="sm"
                    onClick={() => setMobileMenuOpen(false)}
                    className="!absolute top-3.5 right-3 z-20"
                  >
                    <X className="w-4 h-4" />
                  </AppIconButton>
                  {SidebarContent}
                </div>
              </div>
            )}

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 relative z-10 gap-5">
              {/* Floating Midnight Blue Glass Top Bar */}
              <header className="h-16 glass-board rounded-2xl px-4 sm:px-6 flex items-center justify-between gap-4 sm:gap-8 sticky top-3 sm:top-4 lg:top-5 z-30">
                <div className="flex items-center gap-3 min-w-0">
                  <AppIconButton
                    aria-label="Open navigation menu"
                    iconSize="md"
                    onClick={() => setMobileMenuOpen(true)}
                    className="lg:hidden -ml-1"
                  >
                    <Menu className="w-5 h-5" />
                  </AppIconButton>
                  <div className="flex items-center gap-2 text-sm truncate">
                    <span className="text-blue-200/70 hidden sm:inline">Maloxie</span>
                    <span className="text-blue-200/40 hidden sm:inline" aria-hidden="true">
                      /
                    </span>
                    <h1 className="font-display font-semibold text-white text-base truncate">
                      {currentNavLabel}
                    </h1>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {demoMode && !authUser && (
                    <AppButton
                      variant="secondary"
                      size="sm"
                      onClick={() => onExitDemoToPaywall()}
                      aria-label="Subscribe or unlock with license key"
                      className="shrink-0"
                    >
                      <KeyRound className="w-4 h-4 shrink-0" />
                      <span>Subscribe / Unlock</span>
                    </AppButton>
                  )}
                  <AppButton
                    variant="ghost"
                    size="sm"
                    onClick={() => setSupportOpen(true)}
                    aria-label={t.contactSupport}
                    className="hidden sm:inline-flex"
                  >
                    <LifeBuoy className="w-4 h-4" />
                    <span className="hidden md:inline">{t.contactSupport}</span>
                  </AppButton>
                  <AppButton
                    variant="primary"
                    size="sm"
                    onClick={() => setCheckInOpen(true)}
                    className="shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{t.weeklyCheckIn}</span>
                  </AppButton>
                </div>
              </header>

              {/* Viewport Container */}
              <main className="flex-1 max-w-[1400px] w-full mx-auto">
                <Suspense
                  fallback={
                    <div className="glass-board rounded-2xl p-6 text-sm text-blue-100/75">
                      {t.loadingWorkspace}
                    </div>
                  }
                >
                  {activeTab === 'overview' && (
                    <OverviewView
                      key={`overview-${introRevealKey}`}
                      unit={state.unitSystem}
                      weightLogs={state.weightLogs}
                      measurementLogs={state.measurementLogs}
                      goals={state.goals}
                      wins={state.wins}
                      onAddWeight={handleAddWeight}
                      onOpenWeeklyCheckIn={() => setCheckInOpen(true)}
                      onNavigate={setActiveTab}
                    />
                  )}

                  {activeTab === 'logs' && (
                    <LogsView
                      unit={state.unitSystem}
                      weightLogs={state.weightLogs}
                      measurementLogs={state.measurementLogs}
                      goals={state.goals}
                      onAddWeight={handleAddWeight}
                      onDeleteWeight={handleDeleteWeight}
                      onAddMeasurement={handleAddMeasurement}
                      onDeleteMeasurement={handleDeleteMeasurement}
                    />
                  )}

                  {activeTab === 'photos' && (
                    <PhotosCompareView
                      unit={state.unitSystem}
                      photoSets={photoSets}
                      weightLogs={state.weightLogs}
                      measurementLogs={state.measurementLogs}
                      onSavePhotoSet={handleSavePhotoSet}
                      onDeletePhotoSet={handleDeletePhotoSet}
                    />
                  )}

                  {activeTab === 'goals' && (
                    <GoalsSizesView
                      unit={state.unitSystem}
                      goals={state.goals}
                      weightLogs={state.weightLogs}
                      measurementLogs={state.measurementLogs}
                      clothingSizes={state.clothingSizes}
                      wins={state.wins}
                      isSampleData={state.isSampleData}
                      onUpdateGoals={handleUpdateGoals}
                      onAddClothingSize={handleAddClothingSize}
                      onDeleteClothingSize={handleDeleteClothingSize}
                      onAddWin={handleAddWin}
                      onTogglePinWin={handleTogglePinWin}
                      onDeleteWin={handleDeleteWin}
                      onClearAllData={handleClearAllData}
                      onRestoreSampleData={handleRestoreSampleData}
                    />
                  )}

                  {activeTab === 'reminders' && (
                    <TimersRemindersView onToast={(msg) => setToastMessage(msg)} />
                  )}

                  {activeTab === 'assistant' && (
                    <MaloxieAiView
                      state={state}
                      photoSets={photoSets}
                      reducedEffects={reduceEffects}
                      onNavigate={setActiveTab}
                      onOpenWeeklyCheckIn={() => setCheckInOpen(true)}
                    />
                  )}
                </Suspense>
              </main>
            </div>

            {/* Floating Strands Launcher for Maloxie AI (desktop when viewing other tabs) */}
            {activeTab !== 'assistant' && !checkInOpen && !showIntro && (
              <div className="hidden md:block fixed bottom-6 right-6 z-30">
                <AppButton
                  variant="secondary"
                  size="sm"
                  onClick={() => setActiveTab('assistant')}
                  aria-label="Open Maloxie AI assistant"
                >
                  {!reduceEffects ? (
                    <span className="w-6 h-6 shrink-0 pointer-events-none">
                      <Strands
                        colors={['#38bdf8', '#818cf8', '#a5b4fc', '#e0f2fe', '#7dd3fc', '#2563eb', '#1e1b4b']}
                        count={2}
                        speed={0.95}
                        glass={true}
                        energy={0.7}
                        interactive={false}
                        clickPulse={false}
                        intro={false}
                        className="w-full h-full"
                      />
                    </span>
                  ) : (
                    <Orbit className="w-4 h-4 text-sky-300 shrink-0" />
                  )}
                  <span>{t.navAssistant}</span>
                </AppButton>
              </div>
            )}

            {/* Weekly Check-In Modal */}
            {checkInOpen && (
              <Suspense fallback={null}>
                <WeeklyCheckInModal
                  isOpen={checkInOpen}
                  unit={state.unitSystem}
                  onClose={() => setCheckInOpen(false)}
                  onSubmitCheckIn={handleWeeklyCheckInSubmit}
                />
              </Suspense>
            )}

            {/* Support / Issue Modal */}
            {supportOpen && (
              <Suspense fallback={null}>
                <SupportModal
                  isOpen={supportOpen}
                  userEmail={authUser?.email}
                  onClose={() => setSupportOpen(false)}
                />
              </Suspense>
            )}

            {/* Customer Onboarding Modal */}
            {onboardingOpen && (
              <Suspense fallback={null}>
                <CustomerOnboardingModal
                  isOpen={onboardingOpen}
                  initialUnit={state.unitSystem}
                  userName={authUser?.displayName}
                  planName={license?.planName || 'Maloxie Body'}
                  existingGoals={state.goals}
                  onChangeUnit={setUnitSystem}
                  onComplete={handleCompleteOnboarding}
                  onSkip={handleSkipOnboarding}
                />
              </Suspense>
            )}
          </>
        )}

        {/* Manage Subscription / Switch License Key Modal */}
        {subscriptionModalOpen && (
          <Suspense fallback={null}>
            <SubscriptionModal
              isOpen={subscriptionModalOpen}
              license={license}
              isDemo={demoMode}
              onClose={() => setSubscriptionModalOpen(false)}
              onSwitchLicenseKey={onSwitchLicenseKey}
            />
          </Suspense>
        )}

        {/* Metallic Paint Logo Intro (shown after sign-in or entering demo/offline) */}
        {showIntro && (authUser || offlineMode || demoMode) && (
          <Suspense fallback={null}>
            <IntroOverlay
              isOpen={showIntro}
              reducedEffects={reduceEffects}
              onComplete={() => {
                setShowIntro(false);
                setIntroRevealKey((k) => (k === 0 ? 1 : k));
              }}
            />
          </Suspense>
        )}
    </>
  );
}

export default function App() {
  const [reduceEffects, setReduceEffects] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('maloxie_reduce_effects_v1');
      if (saved === 'true') return true;
      if (saved === 'false') return false;
      return (
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      );
    } catch {
      return false;
    }
  });

  useLayoutEffect(() => {
    try {
      localStorage.setItem('maloxie_reduce_effects_v1', String(reduceEffects));
    } catch {
      // Ignore storage write errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.reducedEffects = reduceEffects ? 'true' : 'false';
    }
  }, [reduceEffects]);

  return (
    <SoapBubbleMaterial
      environment="studio"
      wobble={reduceEffects ? 0 : 0.24}
      speed={reduceEffects ? 0 : 0.55}
      paused={reduceEffects}
    >
      <div
        data-theme="dark"
        className="min-h-screen text-white flex relative p-3 sm:p-4 lg:p-5 gap-5"
      >
        {/* Full-Website Live Liquid Metal Midnight Blue Background (or static gradient when reduced) */}
        {!reduceEffects ? (
          <LiquidMetal
            variant="midnight"
            speed={0.75}
            trackWindowPointer
            className="fixed inset-0 w-screen h-screen z-0 pointer-events-none"
          />
        ) : (
          <div
            aria-hidden="true"
            className="fixed inset-0 w-screen h-screen z-0 pointer-events-none bg-[radial-gradient(ellipse_at_top_left,rgba(56,189,248,0.16),transparent_48%),radial-gradient(ellipse_at_bottom_right,rgba(129,140,248,0.18),transparent_52%),linear-gradient(160deg,#050b18_0%,#091635_55%,#060d22_100%)]"
          />
        )}

        {/* Interactive Crosshair Cursor with Target Lock & Live Coordinates */}
        {!reduceEffects && (
          <Crosshair
            color="#7dd3fc"
            opacity={0.48}
            fade={0.55}
            gap={10}
            thickness={1}
            smoothing={0.28}
            showCoordinates={true}
            targetEffect="lock"
            clickPulse={true}
          />
        )}

        <LicenseGate>
          {({ license, isDemo, switchLicenseKey, enterDemo, exitDemoToPaywall }) => (
            <MaloxieWorkspace
              license={license}
              isDemo={isDemo}
              onSwitchLicenseKey={switchLicenseKey}
              onEnterDemo={enterDemo}
              onExitDemoToPaywall={exitDemoToPaywall}
              reduceEffects={reduceEffects}
              setReduceEffects={setReduceEffects}
            />
          )}
        </LicenseGate>
      </div>
    </SoapBubbleMaterial>
  );
}
