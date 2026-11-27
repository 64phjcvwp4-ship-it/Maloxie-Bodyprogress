import { useEffect, useState } from 'react';
import {
  Camera,
  ClipboardList,
  LayoutDashboard,
  Menu,
  Plus,
  Target,
  X,
} from 'lucide-react';
import { GoalsSizesView } from './components/GoalsSizesView';
import { IntroOverlay } from './components/IntroOverlay';
import { LogsView } from './components/LogsView';
import { OverviewView } from './components/OverviewView';
import { PhotosCompareView } from './components/PhotosCompareView';
import { SoapBubbleMaterial } from './components/soap-bubble';
import { AppButton, AppIconButton } from './components/ui/app-button';
import { Crosshair } from './components/ui/crosshair';
import { LiquidMetal } from './components/ui/liquid-metal';
import { MaloxieLogoMark } from './components/ui/maloxie-logo';
import { WeeklyCheckInModal } from './components/WeeklyCheckInModal';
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
  clearAllPhotoSetsFromDb,
  deletePhotoSetFromDb,
  getEmptyTrackerState,
  getSamplePhotoSets,
  getSampleTrackerState,
  loadPhotoSets,
  loadTrackerState,
  savePhotoSetToDb,
  saveTrackerState,
} from './utils/storage';
import { generateId } from './utils/units';

type NavTab = 'overview' | 'logs' | 'photos' | 'goals';

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'logs', label: 'Logs & Measures', icon: ClipboardList },
  { id: 'photos', label: 'Photos & Compare', icon: Camera },
  { id: 'goals', label: 'Goals & Sizes', icon: Target },
];

export default function App() {
  const [state, setState] = useState<TrackerState>(() => loadTrackerState());
  const [photoSets, setPhotoSets] = useState<ProgressPhotoSet[]>([]);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [introRevealKey, setIntroRevealKey] = useState(0);

  useEffect(() => {
    saveTrackerState(state);
  }, [state]);

  useEffect(() => {
    let mounted = true;
    loadPhotoSets(state.isSampleData).then((sets) => {
      if (mounted) setPhotoSets(sets);
    });
    return () => {
      mounted = false;
    };
  }, [state.isSampleData]);

  const setUnitSystem = (unitSystem: UnitSystem) => {
    setState((prev) => ({ ...prev, unitSystem }));
  };

  const handleAddWeight = (entry: Omit<WeightEntry, 'id'>) => {
    const created: WeightEntry = { ...entry, id: generateId() };
    setState((prev) => ({
      ...prev,
      weightLogs: [...prev.weightLogs, created],
    }));
  };

  const handleDeleteWeight = (id: string) => {
    setState((prev) => ({
      ...prev,
      weightLogs: prev.weightLogs.filter((w) => w.id !== id),
    }));
  };

  const handleAddMeasurement = (entry: Omit<MeasurementEntry, 'id'>) => {
    const created: MeasurementEntry = { ...entry, id: generateId() };
    setState((prev) => ({
      ...prev,
      measurementLogs: [...prev.measurementLogs, created],
    }));
  };

  const handleDeleteMeasurement = (id: string) => {
    setState((prev) => ({
      ...prev,
      measurementLogs: prev.measurementLogs.filter((m) => m.id !== id),
    }));
  };

  const handleSavePhotoSet = async (set: ProgressPhotoSet) => {
    await savePhotoSetToDb(set);
    setPhotoSets((prev) => {
      const exists = prev.some((p) => p.id === set.id);
      const next = exists ? prev.map((p) => (p.id === set.id ? set : p)) : [...prev, set];
      return next.sort((a, b) => b.date.localeCompare(a.date));
    });
  };

  const handleDeletePhotoSet = async (id: string) => {
    await deletePhotoSetFromDb(id);
    setPhotoSets((prev) => prev.filter((p) => p.id !== id));
  };

  const handleUpdateGoals = (goals: GoalSettings) => {
    setState((prev) => ({ ...prev, goals }));
  };

  const handleAddClothingSize = (entry: Omit<ClothingSizeEntry, 'id'>) => {
    const created: ClothingSizeEntry = { ...entry, id: generateId() };
    setState((prev) => ({
      ...prev,
      clothingSizes: [...prev.clothingSizes, created],
    }));
  };

  const handleDeleteClothingSize = (id: string) => {
    setState((prev) => ({
      ...prev,
      clothingSizes: prev.clothingSizes.filter((c) => c.id !== id),
    }));
  };

  const handleAddWin = (win: Omit<WinNote, 'id'>) => {
    const created: WinNote = { ...win, id: generateId() };
    setState((prev) => ({
      ...prev,
      wins: [...prev.wins, created],
    }));
  };

  const handleTogglePinWin = (id: string) => {
    setState((prev) => ({
      ...prev,
      wins: prev.wins.map((w) => (w.id === id ? { ...w, pinned: !w.pinned } : w)),
    }));
  };

  const handleDeleteWin = (id: string) => {
    setState((prev) => ({
      ...prev,
      wins: prev.wins.filter((w) => w.id !== id),
    }));
  };

  const handleClearAllData = async () => {
    await clearAllPhotoSetsFromDb();
    setPhotoSets([]);
    setState((prev) => getEmptyTrackerState(prev.unitSystem));
  };

  const handleRestoreSampleData = async () => {
    await clearAllPhotoSetsFromDb();
    const sample = getSampleTrackerState();
    setState(sample);
    setPhotoSets(getSamplePhotoSets());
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
    setState((prev) => {
      const nextWeightLogs =
        payload.weightKg !== undefined
          ? [
              ...prev.weightLogs,
              {
                id: generateId(),
                date: payload.date,
                weightKg: payload.weightKg,
                bodyFatPct: payload.bodyFatPct,
                energy: payload.energy,
                clothesFit: payload.clothesFit,
                notes: payload.notes,
                cadence: 'weekly' as const,
              },
            ]
          : prev.weightLogs;

      const nextMeasureLogs =
        Object.keys(payload.measurementsCm).length > 0
          ? [
              ...prev.measurementLogs,
              {
                id: generateId(),
                date: payload.date,
                valuesCm: payload.measurementsCm,
                notes: payload.notes,
              },
            ]
          : prev.measurementLogs;

      const nextWins =
        payload.winTitle && payload.winContent
          ? [
              ...prev.wins,
              {
                id: generateId(),
                date: payload.date,
                category: 'win' as const,
                title: payload.winTitle,
                content: payload.winContent,
                pinned: false,
              },
            ]
          : prev.wins;

      return {
        ...prev,
        weightLogs: nextWeightLogs,
        measurementLogs: nextMeasureLogs,
        wins: nextWins,
      };
    });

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

  const currentNavLabel =
    NAV_ITEMS.find((item) => item.id === activeTab)?.label || 'Overview';

  const SidebarContent = (
    <div className="flex flex-col h-full glass-board rounded-2xl overflow-hidden">
      {/* Brand Lockup (static non-button display, transparent background) */}
      <div className="px-5 py-4 border-b border-white/10 flex items-center gap-3.5 shrink-0 select-none">
        <MaloxieLogoMark className="h-12 w-auto max-w-[68px]" />
        <span className="font-display font-bold text-2xl tracking-tight text-white whitespace-nowrap shrink-0">
          Maloxie
        </span>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-5 space-y-2">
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

      {/* Unit System Preference */}
      <div className="p-4 border-t border-white/10 space-y-2.5">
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
      </div>
    </div>
  );

  return (
    <SoapBubbleMaterial environment="studio" wobble={0.45} speed={0.85}>
      <div
        data-theme="dark"
        className="min-h-screen text-white flex relative p-3 sm:p-4 lg:p-5 gap-5"
      >
        {/* Full-Website Live Liquid Metal Midnight Blue Background */}
        <LiquidMetal
          variant="midnight"
          speed={0.75}
          trackWindowPointer
          className="fixed inset-0 w-screen h-screen z-0 pointer-events-none"
        />

        {/* Interactive Crosshair Cursor with Target Lock & Live Coordinates */}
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

      {/* Floating Desktop Midnight Blue Glass Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-5 h-[calc(100vh-2.5rem)] z-20">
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
        </main>
      </div>

      {/* Weekly Check-In Modal */}
      <WeeklyCheckInModal
        isOpen={checkInOpen}
        unit={state.unitSystem}
        onClose={() => setCheckInOpen(false)}
        onSubmitCheckIn={handleWeeklyCheckInSubmit}
      />

      {/* Glass Slab Logo Scatter Intro */}
      <IntroOverlay
        isOpen={showIntro}
        onComplete={() => {
          setShowIntro(false);
          setIntroRevealKey((k) => (k === 0 ? 1 : k));
        }}
      />
      </div>
    </SoapBubbleMaterial>
  );
}
