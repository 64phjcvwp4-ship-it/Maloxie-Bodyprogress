export type HabitCadence = 'daily' | 'weekly';

export interface HabitReminder {
  id: string;
  title: string;
  time: string; // HH:MM (24h)
  cadence: HabitCadence;
  enabled: boolean;
  lastTriggeredDate?: string;
}

export interface PersistedTimerState {
  label: string;
  durationSec: number;
  remainingSec: number;
  running: boolean;
  endTimestampMs: number | null;
}

const TIMER_KEY = 'maloxie_timer_state_v1';
const REMINDERS_KEY = 'maloxie_habit_reminders_v1';

export const DEFAULT_HABIT_REMINDERS: HabitReminder[] = [
  {
    id: 'hab-weigh-in',
    title: 'Morning Weigh-In & Energy Check',
    time: '07:30',
    cadence: 'daily',
    enabled: false,
  },
  {
    id: 'hab-hydration',
    title: 'Afternoon Protein & Hydration Check',
    time: '15:00',
    cadence: 'daily',
    enabled: false,
  },
  {
    id: 'hab-weekly-photos',
    title: 'Sunday Weekly Check-In & Progress Photos',
    time: '09:00',
    cadence: 'weekly',
    enabled: false,
  },
];

export function loadTimerState(): PersistedTimerState {
  try {
    const raw = localStorage.getItem(TIMER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedTimerState>;
      const durationSec = typeof parsed.durationSec === 'number' && parsed.durationSec > 0 ? parsed.durationSec : 90;
      const running = Boolean(parsed.running);
      const endTimestampMs = typeof parsed.endTimestampMs === 'number' ? parsed.endTimestampMs : null;
      let remainingSec = typeof parsed.remainingSec === 'number' ? parsed.remainingSec : durationSec;
      if (running && endTimestampMs !== null) {
        remainingSec = Math.max(0, Math.ceil((endTimestampMs - Date.now()) / 1000));
      }
      return {
        label: typeof parsed.label === 'string' && parsed.label ? parsed.label : 'Rest Set',
        durationSec,
        remainingSec,
        running: running && remainingSec > 0,
        endTimestampMs: running && remainingSec > 0 ? endTimestampMs : null,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    label: 'Rest Set',
    durationSec: 90,
    remainingSec: 90,
    running: false,
    endTimestampMs: null,
  };
}

export function saveTimerState(state: PersistedTimerState): void {
  try {
    localStorage.setItem(TIMER_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}

export function loadHabitReminders(): HabitReminder[] {
  try {
    const raw = localStorage.getItem(REMINDERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_HABIT_REMINDERS;
}

export function saveHabitReminders(list: HabitReminder[]): void {
  try {
    localStorage.setItem(REMINDERS_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage write errors
  }
}

export function playSoftChime(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const notes = [587.33, 880]; // D5 -> A5 gentle chime
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.14);
      gain.gain.setValueAtTime(0.001, now + i * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.12, now + i * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.14);
      osc.stop(now + i * 0.14 + 0.45);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1000);
  } catch {
    // Ignore audio context restrictions
  }
}

export type BrowserNotificationState = NotificationPermission | 'unsupported';

export function getNotificationPermission(): BrowserNotificationState {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<BrowserNotificationState> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export async function dispatchBrowserNotification(
  title: string,
  body: string,
  tag?: string
): Promise<boolean> {
  playSoftChime();

  if (typeof window === 'undefined' || !('Notification' in window)) {
    return false;
  }
  if (Notification.permission !== 'granted') {
    return false;
  }

  const options: NotificationOptions = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/favicon-32x32.png',
    tag,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg) {
        await reg.showNotification(title, options);
        return true;
      }
    }
    new Notification(title, options);
    return true;
  } catch {
    try {
      new Notification(title, options);
      return true;
    } catch {
      return false;
    }
  }
}
