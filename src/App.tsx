import { useEffect, useLayoutEffect, useState } from 'react';
import {
  User,
  browserPopupRedirectResolver,
  getRedirectResult,
  onAuthStateChanged,
  signOut,
} from 'firebase/auth';
import {
  Camera,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  Orbit,
  Plus,
  Target,
  X,
} from 'lucide-react';
import { GoalsSizesView } from './components/GoalsSizesView';
import { IntroOverlay } from './components/IntroOverlay';
import { LogsView } from './components/LogsView';
import { MaloxieAiView } from './components/MaloxieAiView';
import { OverviewView } from './components/OverviewView';
import { PhotosCompareView } from './components/PhotosCompareView';
import { SignInScreen } from './components/SignInScreen';
import { SoapBubbleMaterial } from './components/soap-bubble';
import { AppButton, AppIconButton } from './components/ui/app-button';
import { Crosshair } from './components/ui/crosshair';
import { LiquidMetal } from './components/ui/liquid-metal';
import { MaloxieLogoMark } from './components/ui/maloxie-logo';
import Strands from './components/ui/strands';
import { WeeklyCheckInModal } from './components/WeeklyCheckInModal';
import { auth } from './firebase';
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
import { getEmptyTrackerState } from './utils/storage';
import { generateId } from './utils/units';

type NavTab = 'overview' | 'logs' | 'photos' | 'goals' | 'assistant';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'logs', label: 'Logs & Measures', icon: ClipboardList },
  { id: 'photos', label: 'Photos & Compare', icon: Camera },
  { id: 'goals', label: 'Goals & Sizes', icon: Target },
  { id: 'assistant', label: 'Maloxie AI', icon: Orbit },
];

export default function App() {
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [syncReady, setSyncReady] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const [state, setState] = useState<TrackerState>(() => getEmptyTrackerState('imperial'));
  const [photoSets, setPhotoSets] = useState<ProgressPhotoSet[]>([]);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [reduceEffects, setReduceEffects] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('maloxie_reduce_effects_v1');
      if (saved === 'true') return true;
      if (saved === 'false') return false;
      return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });
  const [showIntro, setShowIntro] = useState(() => !reduceEffects);
  const [introRevealKey, setIntroRevealKey] = useState(0);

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

  // Firebase Auth listener + redirect result recovery
  useEffect(() => {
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
        setState(getEmptyTrackerState('imperial'));
        setPhotoSets([]);
      } else {
        setAuthError(null);
      }
    });

    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Firestore workspace bootstrap & real-time sync
  useEffect(() => {
    if (!authReady || !authUser) return;

    let cancelled = false;
    let unsubTracker: (() => void) | null = null;
    setSyncReady(false);
    setSyncError(null);

    ensureUserWorkspaceAndProfile(authUser)
      .then(() => {
        if (cancelled) return;
        unsubTracker = subscribeUserTracker(authUser.uid, {
          onWorkspace: (patch) => {
            setState((prev) => ({
              ...prev,
              unitSystem: patch.unitSystem,
              isSampleData: patch.isSampleData,
              goals: patch.goals,
            }));
          },
          onWeightLogs: (weightLogs) => {
            setState((prev) => ({ ...prev, weightLogs }));
          },
          onMeasurementLogs: (measurementLogs) => {
            setState((prev) => ({ ...prev, measurementLogs }));
          },
          onClothingSizes: (clothingSizes) => {
            setState((prev) => ({ ...prev, clothingSizes }));
          },
          onWins: (wins) => {
            setState((prev) => ({ ...prev, wins }));
          },
          onPhotoSets: (sets) => {
            setPhotoSets(sets);
          },
        });
        setSyncReady(true);
      })
      .catch((err) => {
        if (cancelled) return;
        setSyncError(
          err instanceof Error ? err.message : 'Unable to connect to your cloud workspace.'
        );
      });

    return () => {
      cancelled = true;
      if (unsubTracker) unsubTracker();
    };
  }, [authReady, authUser]);

  const uid = authUser?.uid;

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
    setPhotoSets((prev) => {
      const exists = prev.some((p) => p.id === set.id);
      const next = exists ? prev.map((p) => (p.id === set.id ? set : p)) : [...prev, set];
      return next.sort((a, b) => b.date.localeCompare(a.date));
    });
    if (uid) await savePhotoSetInDb(uid, set);
  };

  const handleDeletePhotoSet = async (id: string) => {
    setPhotoSets((prev) => prev.filter((p) => p.id !== id));
    if (uid) await deletePhotoSetInDb(uid, id);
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
    if (uid) await clearAllUserDataInDb(uid, state.unitSystem);
  };

  const handleRestoreSampleData = async () => {
    if (uid) await restoreSampleUserDataInDb(uid, state.unitSystem);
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

  const handleSignOut = async () => {
    setMobileMenuOpen(false);
    setCheckInOpen(false);
    await signOut(auth);
  };

  const currentNavLabel =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label || 'Overview';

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

      {/* Scrollable sidebar body so Sign Out never clips on tablet/landscape viewports */}
      <div className="flex-1 min-h-0 flex flex-col overflow-y-auto">
        {/* Navigation Links */}
        <nav className="px-3 py-3.5 space-y-1.5">
          {NAV_ITEMS.map((item) => {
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

        {/* Unit System & Visual Effects Preferences */}
        <div className="mt-auto px-4 py-3 border-t border-white/10 space-y-2 shrink-0">
          <span className="text-xs font-medium text-blue-200/70 block">Measurement Units</span>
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

          <span className="text-xs font-medium text-blue-200/70 block pt-0.5">Visual Effects</span>
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-white/8 border border-white/10 rounded-xl">
            <AppButton
              variant={!reduceEffects ? 'segment-active' : 'segment'}
              size="xs"
              fullWidth
              onClick={() => setReduceEffects(false)}
            >
              Full
            </AppButton>
            <AppButton
              variant={reduceEffects ? 'segment-active' : 'segment'}
              size="xs"
              fullWidth
              onClick={() => setReduceEffects(true)}
            >
              Reduced
            </AppButton>
          </div>
        </div>

        {/* Signed-In User Account & Sign Out */}
        {authUser && (
          <div className="px-4 py-3 border-t border-white/10 space-y-2.5 shrink-0">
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
            <AppButton
              variant="ghost"
              size="xs"
              fullWidth
              onClick={handleSignOut}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </AppButton>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <SoapBubbleMaterial
      environment="studio"
      wobble={reduceEffects ? 0 : 0.45}
      speed={reduceEffects ? 0 : 0.85}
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

        {!authReady ? (
          <div className="relative z-20 min-h-screen w-full flex items-center justify-center p-6">
            <div className="glass-board rounded-2xl px-6 py-5 text-sm text-blue-100/85">
              Checking your session...
            </div>
          </div>
        ) : !authUser ? (
          <SignInScreen
            initialError={authError}
            reduceEffects={reduceEffects}
            onToggleReduceEffects={() => setReduceEffects((prev) => !prev)}
            onSignedIn={(user) => {
              setAuthError(null);
              setAuthUser(user);
              setAuthReady(true);
            }}
          />
        ) : syncError ? (
          <div className="relative z-20 min-h-screen w-full flex items-center justify-center p-6">
            <div className="glass-board rounded-2xl max-w-md w-full p-6 space-y-4">
              <h2 className="font-display font-bold text-xl text-white">
                Workspace Sync Error
              </h2>
              <p className="text-sm text-blue-100/80 leading-relaxed break-words">
                {syncError}
              </p>
              <div className="flex items-center gap-3">
                <AppButton variant="primary" size="sm" onClick={() => window.location.reload()}>
                  Retry
                </AppButton>
                <AppButton variant="secondary" size="sm" onClick={handleSignOut}>
                  Sign Out
                </AppButton>
              </div>
            </div>
          </div>
        ) : !syncReady ? (
          <div className="relative z-20 min-h-screen w-full flex items-center justify-center p-6">
            <div className="glass-board rounded-2xl px-6 py-5 text-sm text-blue-100/85">
              Loading your Maloxie cloud workspace...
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
                <div className="relative w-64 max-w-[80vw] h-full z-10">
                  <AppIconButton
                    aria-label="Close navigation menu"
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
              <header className="h-16 glass-board rounded-2xl px-4 sm:px-6 flex items-center justify-between gap-8 sticky top-3 sm:top-4 lg:top-5 z-30">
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

                <AppButton
                  variant="primary"
                  size="sm"
                  onClick={() => setCheckInOpen(true)}
                  className="shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Weekly Check-In
                </AppButton>
              </header>

              {/* Viewport Container */}
              <main className="flex-1 max-w-[1400px] w-full mx-auto">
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

                {activeTab === 'assistant' && (
                  <MaloxieAiView
                    state={state}
                    photoSets={photoSets}
                    reducedEffects={reduceEffects}
                    onNavigate={setActiveTab}
                    onOpenWeeklyCheckIn={() => setCheckInOpen(true)}
                  />
                )}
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
                  <span>Maloxie AI</span>
                </AppButton>
              </div>
            )}

            {/* Weekly Check-In Modal */}
            <WeeklyCheckInModal
              isOpen={checkInOpen}
              unit={state.unitSystem}
              onClose={() => setCheckInOpen(false)}
              onSubmitCheckIn={handleWeeklyCheckInSubmit}
            />
          </>
        )}

        {/* Glass Slab Logo Scatter Intro */}
        <IntroOverlay
          isOpen={showIntro}
          reducedEffects={reduceEffects}
          onComplete={() => {
            setShowIntro(false);
            setIntroRevealKey((k) => (k === 0 ? 1 : k));
          }}
        />
      </div>
    </SoapBubbleMaterial>
  );
}
