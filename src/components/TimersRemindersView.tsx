import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Timer,
  Trash2,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  BrowserNotificationState,
  HabitCadence,
  HabitReminder,
  PersistedTimerState,
  dispatchBrowserNotification,
  getNotificationPermission,
  loadHabitReminders,
  loadTimerState,
  requestBrowserNotificationPermission,
  saveHabitReminders,
  saveTimerState,
} from '../utils/notifications';
import { generateId } from '../utils/units';
import { AnimatedContent } from './ui/animated-content';
import { AppButton, AppIconButton } from './ui/app-button';

interface TimersRemindersViewProps {
  onToast?: (message: string) => void;
}

const PRESET_SECONDS = [
  { label: '60s', sec: 60 },
  { label: '90s', sec: 90 },
  { label: '2m', sec: 120 },
  { label: '5m', sec: 300 },
  { label: '10m', sec: 600 },
];

function formatTimerMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const TimersRemindersView: React.FC<TimersRemindersViewProps> = ({ onToast }) => {
  const { t } = useLanguage();
  const [permission, setPermission] = useState<BrowserNotificationState>(() =>
    getNotificationPermission()
  );
  const [timer, setTimer] = useState<PersistedTimerState>(() => loadTimerState());
  const [customMinutes, setCustomMinutes] = useState('');

  const [reminders, setReminders] = useState<HabitReminder[]>(() => loadHabitReminders());
  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('');
  const [newCadence, setNewCadence] = useState<HabitCadence>('daily');

  // Sync live countdown every 1s only while running & mounted
  useEffect(() => {
    if (!timer.running || timer.endTimestampMs === null) return;

    const tick = () => {
      const nextRemaining = Math.max(0, Math.ceil((timer.endTimestampMs! - Date.now()) / 1000));
      if (nextRemaining <= 0) {
        const finished: PersistedTimerState = {
          ...timer,
          remainingSec: 0,
          running: false,
          endTimestampMs: null,
        };
        setTimer(finished);
        saveTimerState(finished);
      } else {
        setTimer((prev) => ({ ...prev, remainingSec: nextRemaining }));
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [timer.running, timer.endTimestampMs]);

  const updateAndSaveTimer = (next: PersistedTimerState) => {
    setTimer(next);
    saveTimerState(next);
  };

  const handleSelectPreset = (sec: number) => {
    updateAndSaveTimer({
      ...timer,
      durationSec: sec,
      remainingSec: sec,
      running: false,
      endTimestampMs: null,
    });
  };

  const handleStartPause = async () => {
    if (permission === 'default') {
      const res = await requestBrowserNotificationPermission();
      setPermission(res);
    }

    if (timer.running) {
      const remaining =
        timer.endTimestampMs !== null
          ? Math.max(0, Math.ceil((timer.endTimestampMs - Date.now()) / 1000))
          : timer.remainingSec;
      updateAndSaveTimer({
        ...timer,
        remainingSec: remaining,
        running: false,
        endTimestampMs: null,
      });
    } else {
      const startSec = timer.remainingSec > 0 ? timer.remainingSec : timer.durationSec;
      updateAndSaveTimer({
        ...timer,
        remainingSec: startSec,
        running: true,
        endTimestampMs: Date.now() + startSec * 1000,
      });
    }
  };

  const handleReset = () => {
    updateAndSaveTimer({
      ...timer,
      remainingSec: timer.durationSec,
      running: false,
      endTimestampMs: null,
    });
  };

  const handleApplyCustomMinutes = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = parseFloat(customMinutes);
    if (Number.isNaN(mins) || mins <= 0) return;
    const sec = Math.max(5, Math.min(7200, Math.round(mins * 60)));
    handleSelectPreset(sec);
  };

  const handleEnableNotifications = async () => {
    const res = await requestBrowserNotificationPermission();
    setPermission(res);
    if (res === 'granted') {
      await dispatchBrowserNotification(
        'Maloxie Notifications Active',
        'Timers and habit reminders will alert you right here.',
        'maloxie-notif-test'
      );
      onToast?.('Notifications enabled');
    }
  };

  const handleTestNotification = async () => {
    if (permission === 'default') {
      const res = await requestBrowserNotificationPermission();
      setPermission(res);
    }
    await dispatchBrowserNotification(
      'Maloxie Test Alert',
      'Your workout timers and habit reminders are working properly.',
      'maloxie-notif-test'
    );
    onToast?.('Maloxie Test Alert');
  };

  const persistReminders = (next: HabitReminder[]) => {
    setReminders(next);
    saveHabitReminders(next);
  };

  const handleAddReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    if (permission === 'default') {
      const res = await requestBrowserNotificationPermission();
      setPermission(res);
    }
    const created: HabitReminder = {
      id: generateId(),
      title: trimmed,
      time: newTime || '08:00',
      cadence: newCadence,
      enabled: true,
    };
    persistReminders([created, ...reminders]);
    setNewTitle('');
    setNewTime('');
  };

  const toggleReminder = async (id: string) => {
    const target = reminders.find((r) => r.id === id);
    if (target && !target.enabled && permission === 'default') {
      const res = await requestBrowserNotificationPermission();
      setPermission(res);
    }
    persistReminders(
      reminders.map((r) => (r.id === id ? { ...r, enabled: !r.enabled } : r))
    );
  };

  const deleteReminder = (id: string) => {
    persistReminders(reminders.filter((r) => r.id !== id));
  };

  const progressPct =
    timer.durationSec > 0
      ? Math.max(0, Math.min(100, ((timer.durationSec - timer.remainingSec) / timer.durationSec) * 100))
      : 0;

  return (
    <div className="space-y-6">
      {/* Header Banner + Permission Control */}
      <AnimatedContent
        trigger="mount"
        distance={24}
        duration={0.55}
        className="glass-board-hero rounded-2xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="space-y-1 max-w-2xl">
          <h2 className="font-display font-bold text-xl sm:text-2xl text-white">
            {t.timersAndHabitsTitle}
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/80 leading-relaxed">
            {t.timersAndHabitsSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="glass-subcard rounded-xl px-3 py-2 flex items-center gap-2 text-xs">
            {permission === 'granted' ? (
              <BellRing className="w-4 h-4 text-emerald-300 shrink-0" />
            ) : (
              <BellOff className="w-4 h-4 text-amber-300 shrink-0" />
            )}
            <span className="text-blue-200/75">{t.notificationsStatus}:</span>
            <span
              className={`font-medium ${
                permission === 'granted' ? 'text-emerald-300' : 'text-amber-200'
              }`}
            >
              {permission === 'granted'
                ? t.notificationsGranted
                : permission === 'denied'
                  ? t.notificationsDenied
                  : permission === 'unsupported'
                    ? t.notificationsUnsupported
                    : t.notificationsDefault}
            </span>
          </div>

          {permission !== 'granted' && permission !== 'unsupported' && (
            <AppButton
              variant="primary"
              size="sm"
              onClick={() => void handleEnableNotifications()}
            >
              <Bell className="w-4 h-4" />
              <span>{t.enableNotifications}</span>
            </AppButton>
          )}

          <AppButton
            variant="secondary"
            size="sm"
            onClick={() => void handleTestNotification()}
          >
            <BellRing className="w-4 h-4" />
            <span>{t.testNotification}</span>
          </AppButton>
        </div>
      </AnimatedContent>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Workout & Rest Countdown Timer */}
        <AnimatedContent
          trigger="mount"
          delay={0.08}
          distance={26}
          duration={0.6}
          className="lg:col-span-5 glass-board rounded-2xl p-5 space-y-5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Timer className="w-4 h-4 text-sky-300" />
                <h3 className="text-base font-semibold text-white">{t.workoutRestTimer}</h3>
              </div>
              <p className="text-xs text-blue-200/70 mt-0.5">{t.workoutRestSubtitle}</p>
            </div>
            <span
              className={`shrink-0 whitespace-nowrap text-xs font-medium px-2.5 py-1 rounded-lg border ${
                timer.running
                  ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                  : 'bg-white/8 border-white/15 text-blue-200/80'
              }`}
            >
              {timer.running
                ? t.timerRunning
                : timer.durationSec > 0 && timer.remainingSec < timer.durationSec
                  ? t.timerPaused
                  : t.timerReady}
            </span>
          </div>

          {/* Digital Countdown Display */}
          <div className="glass-subcard rounded-2xl p-6 text-center space-y-3">
            <div className="font-mono-num text-5xl sm:text-6xl font-bold tracking-tight text-white">
              {formatTimerMmSs(timer.remainingSec)}
            </div>
            <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-sky-400 to-indigo-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Timer Label */}
          <div>
            <label
              htmlFor="timer-label-input"
              className="block text-xs font-medium text-blue-100/80 mb-1"
            >
              {t.timerLabelInput}
            </label>
            <input
              id="timer-label-input"
              type="text"
              value={timer.label}
              placeholder={t.timerLabelPlaceholder}
              onChange={(e) => updateAndSaveTimer({ ...timer, label: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl focus:outline-none focus:border-sky-400"
            />
          </div>

          {/* Preset Duration Chips */}
          <div className="grid grid-cols-5 gap-1.5">
            {PRESET_SECONDS.map((preset) => (
              <AppButton
                key={preset.sec}
                variant={timer.durationSec === preset.sec ? 'segment-active' : 'segment'}
                size="xs"
                fullWidth
                onClick={() => handleSelectPreset(preset.sec)}
                className="font-mono-num"
              >
                {preset.label}
              </AppButton>
            ))}
          </div>

          {/* Custom Minutes */}
          <form onSubmit={handleApplyCustomMinutes} className="flex items-end gap-2">
            <div className="flex-1 min-w-0">
              <label
                htmlFor="timer-custom-minutes"
                className="block text-xs font-medium text-blue-100/80 mb-1"
              >
                {t.customMinutes}
              </label>
              <input
                id="timer-custom-minutes"
                type="number"
                step="0.5"
                min="0.1"
                max="120"
                placeholder="3"
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl font-mono-num focus:outline-none focus:border-sky-400"
              />
            </div>
            <AppButton type="submit" variant="secondary" size="sm">
              Set
            </AppButton>
          </form>

          {/* Controls */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <AppButton
              variant="primary"
              size="md"
              fullWidth
              disabled={!timer.running && timer.remainingSec <= 0 && timer.durationSec <= 0}
              onClick={() => void handleStartPause()}
            >
              {timer.running ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>{t.pauseTimer}</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>
                    {timer.remainingSec < timer.durationSec && timer.remainingSec > 0
                      ? t.resumeTimer
                      : t.startTimer}
                  </span>
                </>
              )}
            </AppButton>
            <AppButton
              variant="ghost"
              size="md"
              fullWidth
              disabled={timer.durationSec <= 0}
              onClick={handleReset}
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.resetTimer}</span>
            </AppButton>
          </div>
        </AnimatedContent>

        {/* Right: Habit & Check-In Reminders */}
        <AnimatedContent
          trigger="mount"
          delay={0.14}
          distance={26}
          duration={0.6}
          className="lg:col-span-7 glass-board rounded-2xl p-5 space-y-5"
        >
          <div>
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-300" />
              <h3 className="text-base font-semibold text-white">{t.habitRemindersTitle}</h3>
            </div>
            <p className="text-xs text-blue-200/70 mt-0.5">{t.habitRemindersSubtitle}</p>
          </div>

          <form onSubmit={(e) => void handleAddReminder(e)} className="space-y-2.5 pb-4 border-b border-white/10">
            <div className="min-w-0">
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder={t.reminderTitlePlaceholder}
                className="w-full min-w-0 px-3 py-2 text-sm bg-white/8 border border-white/15 text-white placeholder:text-blue-200/40 rounded-xl focus:outline-none focus:border-sky-400"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex-1 min-w-[124px]">
                <input
                  type="time"
                  required
                  aria-label={t.reminderTimeLabel}
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="w-full min-w-0 max-w-full block px-3 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl font-mono-num focus:outline-none focus:border-sky-400"
                />
              </div>
              <div className="flex-1 min-w-[128px]">
                <select
                  value={newCadence}
                  onChange={(e) => setNewCadence(e.target.value as HabitCadence)}
                  className="w-full min-w-0 px-2.5 py-2 text-sm bg-white/8 border border-white/15 text-white rounded-xl focus:outline-none focus:border-sky-400"
                >
                  <option value="daily" className="bg-[#091534]">
                    {t.reminderCadenceDaily}
                  </option>
                  <option value="weekly" className="bg-[#091534]">
                    {t.reminderCadenceWeekly}
                  </option>
                </select>
              </div>
              <div className="w-full sm:w-auto sm:shrink-0">
                <AppButton type="submit" variant="primary" size="sm" fullWidth>
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>{t.addReminder}</span>
                </AppButton>
              </div>
            </div>
          </form>

          <div className="space-y-3">
            {reminders.length === 0 ? (
              <div className="py-8 px-4 text-center text-sm text-blue-200/70 border border-dashed border-white/15 rounded-xl">
                No habit reminders added yet. Enter a habit title, time, and cadence above to create your own.
              </div>
            ) : (
              reminders.map((rem) => (
              <div
                key={rem.id}
                className="glass-subcard rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-white">{rem.title}</span>
                    <span className="font-mono-num text-xs text-sky-300 bg-sky-400/12 border border-sky-300/25 px-2 py-0.5 rounded-md">
                      {rem.time}
                    </span>
                    <span className="text-xs text-blue-200/70">
                      {rem.cadence === 'daily' ? t.reminderCadenceDaily : t.reminderCadenceWeekly}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <AppButton
                    variant={rem.enabled ? 'segment-active' : 'segment'}
                    size="xs"
                    onClick={() => void toggleReminder(rem.id)}
                  >
                    {rem.enabled ? t.activeLabel : t.pausedLabel}
                  </AppButton>
                  <AppButton
                    variant="ghost"
                    size="xs"
                    onClick={() => {
                      void dispatchBrowserNotification(
                        `Maloxie Reminder: ${rem.title}`,
                        `Scheduled ${rem.cadence} habit at ${rem.time}`,
                        `maloxie-habit-${rem.id}`
                      );
                      onToast?.(rem.title);
                    }}
                  >
                    {t.triggerNow}
                  </AppButton>
                  <AppIconButton
                    variant="danger"
                    iconSize="sm"
                    aria-label={`${t.deleteLabel} ${rem.title}`}
                    onClick={() => deleteReminder(rem.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </AppIconButton>
                </div>
              </div>
              ))
            )}
          </div>
        </AnimatedContent>
      </div>
    </div>
  );
};
