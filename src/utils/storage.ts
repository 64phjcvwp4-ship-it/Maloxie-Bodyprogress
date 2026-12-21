import { ProgressPhotoSet, TrackerState } from '../types/tracker';

const STORAGE_KEY = 'maloxie_tracker_state_v1';
const DB_NAME = 'maloxie_photos_db';
const DB_VERSION = 1;
const PHOTO_STORE = 'photo_sets';

export function getSampleTrackerState(): TrackerState {
  return {
    unitSystem: 'imperial',
    isSampleData: true,
    goals: {
      goalTitle: '16-Week Body Recomposition',
      targetWeightKg: 68.0,
      targetBodyFatPct: 19.5,
      heightCm: 173,
      targetDate: '2026-12-31',
      showBmiCalculator: true,
      targetMeasurementsCm: {
        chest: 97.0,
        waist: 74.0,
        hips: 95.5,
        arms: 33.5,
        thighs: 55.0,
        shoulders: 112.0,
        neck: 35.5,
        calves: 36.5,
      },
    },
    weightLogs: [
      {
        id: 'w-1',
        date: '2026-09-01',
        weightKg: 75.4,
        bodyFatPct: 24.8,
        energy: 3,
        clothesFit: 'Work trousers feel snug at the waistband.',
        notes: 'Day 1 baseline check-in. Ready for steady consistency.',
        cadence: 'weekly',
      },
      {
        id: 'w-2',
        date: '2026-09-08',
        weightKg: 74.8,
        bodyFatPct: 24.5,
        energy: 3,
        clothesFit: 'Same fit, slightly less evening bloating.',
        notes: 'Hit 3 strength sessions and 8,500 daily avg steps.',
        cadence: 'weekly',
      },
      {
        id: 'w-3',
        date: '2026-09-15',
        weightKg: 74.1,
        bodyFatPct: 24.0,
        energy: 4,
        clothesFit: 'Button-down shirts drape cleaner across midsection.',
        notes: 'Morning energy noticeably steadier after prioritizing protein.',
        cadence: 'weekly',
      },
      {
        id: 'w-4',
        date: '2026-09-22',
        weightKg: 73.7,
        bodyFatPct: 23.7,
        energy: 4,
        clothesFit: 'Belt moved in one notch.',
        notes: 'Slight soreness from progressive overload, sleep solid.',
        cadence: 'weekly',
      },
      {
        id: 'w-5',
        date: '2026-09-29',
        weightKg: 73.0,
        bodyFatPct: 23.3,
        energy: 4,
        clothesFit: 'Denim waistband comfortable even seated.',
        notes: 'Month 1 wrapped up smoothly without crash dieting.',
        cadence: 'weekly',
      },
      {
        id: 'w-6',
        date: '2026-10-06',
        weightKg: 72.5,
        bodyFatPct: 22.9,
        energy: 4,
        clothesFit: 'Sleeves feel fuller around upper arms.',
        notes: 'Travel weekend handled well—kept hydration high.',
        cadence: 'weekly',
      },
      {
        id: 'w-7',
        date: '2026-10-13',
        weightKg: 72.1,
        bodyFatPct: 22.5,
        energy: 5,
        clothesFit: 'Old medium athletic tees fit comfortably again.',
        notes: 'Personal best on Romanian deadlifts and incline press.',
        cadence: 'weekly',
      },
      {
        id: 'w-8',
        date: '2026-10-20',
        weightKg: 71.4,
        bodyFatPct: 22.1,
        energy: 5,
        clothesFit: 'Chinos are noticeably looser through the hips.',
        notes: 'Zero afternoon slump this week.',
        cadence: 'weekly',
      },
      {
        id: 'w-9',
        date: '2026-10-27',
        weightKg: 71.0,
        bodyFatPct: 21.8,
        energy: 4,
        clothesFit: 'Dropped to a smaller belt setting cleanly.',
        notes: 'End of October check-in—steady downward slope.',
        cadence: 'weekly',
      },
      {
        id: 'w-10',
        date: '2026-11-03',
        weightKg: 70.6,
        bodyFatPct: 21.4,
        energy: 5,
        clothesFit: 'Tailored blazer closes effortlessly.',
        notes: 'Consistent morning weigh-ins + 4x training.',
        cadence: 'daily',
      },
      {
        id: 'w-11',
        date: '2026-11-10',
        weightKg: 70.1,
        bodyFatPct: 21.1,
        energy: 5,
        clothesFit: 'Jeans from spring now need a belt.',
        notes: 'Recovery feels quick between sessions.',
        cadence: 'weekly',
      },
      {
        id: 'w-12',
        date: '2026-11-17',
        weightKg: 69.8,
        bodyFatPct: 20.8,
        energy: 5,
        clothesFit: 'Medium joggers fit relaxed in waist, fitted in quads.',
        notes: 'Broke under 154 lbs / 70 kg milestone.',
        cadence: 'daily',
      },
      {
        id: 'w-13',
        date: '2026-11-24',
        weightKg: 69.3,
        bodyFatPct: 20.4,
        energy: 5,
        clothesFit: 'Tailored trousers feel roomy; shirts sit sharper on shoulders.',
        notes: 'Feeling strong heading into the final stretch.',
        cadence: 'weekly',
      },
    ],
    measurementLogs: [
      {
        id: 'm-1',
        date: '2026-09-01',
        valuesCm: {
          chest: 99.5,
          waist: 83.5,
          hips: 100.5,
          arms: 32.0,
          thighs: 58.0,
          shoulders: 110.5,
          neck: 36.8,
          calves: 36.2,
        },
        notes: 'Initial morning tape measurements.',
      },
      {
        id: 'm-2',
        date: '2026-09-29',
        valuesCm: {
          chest: 98.8,
          waist: 80.6,
          hips: 99.0,
          arms: 32.4,
          thighs: 57.2,
          shoulders: 111.0,
          neck: 36.4,
          calves: 36.3,
        },
        notes: 'Month 1 tape check: nearly 3 cm off waist.',
      },
      {
        id: 'm-3',
        date: '2026-10-27',
        valuesCm: {
          chest: 98.0,
          waist: 78.0,
          hips: 97.4,
          arms: 32.8,
          thighs: 56.3,
          shoulders: 111.4,
          neck: 36.0,
          calves: 36.4,
        },
        notes: 'Shoulders & arms trending up while waist drops.',
      },
      {
        id: 'm-4',
        date: '2026-11-24',
        valuesCm: {
          chest: 97.4,
          waist: 75.8,
          hips: 96.2,
          arms: 33.1,
          thighs: 55.6,
          shoulders: 111.8,
          neck: 35.7,
          calves: 36.5,
        },
        notes: 'Week 12 tape check—visible shoulder-to-waist taper.',
      },
    ],
    clothingSizes: [
      {
        id: 'c-1',
        date: '2026-09-01',
        category: 'bottoms',
        sizeLabel: '33" / L',
        fit: 'snug',
        notes: 'Waistband tight after meals.',
      },
      {
        id: 'c-2',
        date: '2026-09-01',
        category: 'tops',
        sizeLabel: 'Large',
        fit: 'just_right',
        notes: 'Comfortable through torso, slightly boxy.',
      },
      {
        id: 'c-3',
        date: '2026-10-20',
        category: 'bottoms',
        sizeLabel: '31" / M',
        fit: 'just_right',
        notes: 'Moved down two waist sizes comfortably.',
      },
      {
        id: 'c-4',
        date: '2026-11-17',
        category: 'tops',
        sizeLabel: 'Medium',
        fit: 'just_right',
        notes: 'Clean fit across chest and shoulders without pulling.',
      },
      {
        id: 'c-5',
        date: '2026-11-24',
        category: 'activewear',
        sizeLabel: 'Medium',
        fit: 'loose',
        notes: 'Training shorts and compression tops feel effortless.',
      },
    ],
    wins: [
      {
        id: 'win-1',
        date: '2026-11-24',
        category: 'milestone',
        title: 'Down 3 inches off waist since September',
        content: 'Tape measure showed 75.8 cm this morning—down 7.7 cm from Day 1 while arm measurement increased.',
        pinned: true,
      },
      {
        id: 'win-2',
        date: '2026-11-17',
        category: 'win',
        title: 'Crossed under 70 kg / 154 lbs',
        content: 'First time seeing 69 kg range in over two years, and energy during morning lifts is at an all-time high.',
        pinned: true,
      },
      {
        id: 'win-3',
        date: '2026-10-20',
        category: 'win',
        title: 'Wearing size Medium shirts cleanly',
        content: 'Dropped from Large to Medium without feeling restricted at the midsection.',
        pinned: false,
      },
      {
        id: 'win-4',
        date: '2026-09-29',
        category: 'motivation',
        title: 'Consistency beats intensity',
        content: 'Twelve straight weeks of Sunday morning check-ins. Even on slower weeks, the trend line tells the truth.',
        pinned: false,
      },
    ],
  };
}

export function getEmptyTrackerState(unitSystem: TrackerState['unitSystem'] = 'imperial'): TrackerState {
  return {
    unitSystem,
    isSampleData: false,
    weightLogs: [],
    measurementLogs: [],
    clothingSizes: [],
    goals: {
      goalTitle: 'My Body Progress Goal',
      showBmiCalculator: true,
      targetMeasurementsCm: {},
    },
    wins: [],
  };
}

export function getSamplePhotoSets(): ProgressPhotoSet[] {
  return [
    {
      id: 'ps-sample-1',
      date: '2026-09-01',
      label: 'Week 1 Baseline',
      notes: 'Starting check-in photos in morning natural light.',
      photos: {},
    },
    {
      id: 'ps-sample-2',
      date: '2026-10-13',
      label: 'Week 6 Midpoint',
      notes: 'Noticeable change in posture and midsection definition.',
      photos: {},
    },
    {
      id: 'ps-sample-3',
      date: '2026-11-24',
      label: 'Week 12 Current',
      notes: 'Clear waist taper and shoulder definition across all three angles.',
      photos: {},
    },
  ];
}

export function loadTrackerState(): TrackerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return getEmptyTrackerState();
    }
    const parsed = JSON.parse(raw) as Partial<TrackerState>;
    const fallback = getEmptyTrackerState(parsed.unitSystem || 'imperial');
    return {
      ...fallback,
      ...parsed,
      goals: {
        ...fallback.goals,
        ...(parsed.goals || {}),
      },
    };
  } catch {
    return getEmptyTrackerState();
  }
}

export function saveTrackerState(state: TrackerState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to persist tracker state', e);
  }
}

const USER_CACHE_PREFIX = 'maloxie_tracker_cache_v1_';

export function loadCachedTrackerStateForUser(uid: string): TrackerState | null {
  try {
    const raw = localStorage.getItem(`${USER_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<TrackerState>;
    const fallback = getEmptyTrackerState(parsed.unitSystem || 'imperial');
    return {
      ...fallback,
      ...parsed,
      goals: {
        ...fallback.goals,
        ...(parsed.goals || {}),
      },
    };
  } catch {
    return null;
  }
}

export function saveCachedTrackerStateForUser(uid: string, state: TrackerState): void {
  try {
    localStorage.setItem(`${USER_CACHE_PREFIX}${uid}`, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCachedTrackerStateForUser(uid: string): void {
  try {
    localStorage.removeItem(`${USER_CACHE_PREFIX}${uid}`);
  } catch {
    // Ignore storage errors
  }
}

function openPhotosDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(PHOTO_STORE)) {
        db.createObjectStore(PHOTO_STORE, { keyPath: 'id' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function loadPhotoSets(isSampleMode: boolean): Promise<ProgressPhotoSet[]> {
  try {
    const db = await openPhotosDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(PHOTO_STORE, 'readonly');
      const store = tx.objectStore(PHOTO_STORE);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result || []) as ProgressPhotoSet[];
        if (rows.length === 0 && isSampleMode) {
          resolve(getSamplePhotoSets());
        } else {
          resolve(rows.sort((a, b) => b.date.localeCompare(a.date)));
        }
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return isSampleMode ? getSamplePhotoSets() : [];
  }
}

export async function savePhotoSetToDb(photoSet: ProgressPhotoSet): Promise<void> {
  const db = await openPhotosDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, 'readwrite');
    const store = tx.objectStore(PHOTO_STORE);
    const req = store.put(photoSet);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function deletePhotoSetFromDb(id: string): Promise<void> {
  const db = await openPhotosDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, 'readwrite');
    const store = tx.objectStore(PHOTO_STORE);
    const req = store.delete(id);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export async function clearAllPhotoSetsFromDb(): Promise<void> {
  const db = await openPhotosDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, 'readwrite');
    const store = tx.objectStore(PHOTO_STORE);
    const req = store.clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

export function fileToCompressedDataUrl(file: File, maxDim = 860, quality = 0.74): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let q = quality;
        let out = canvas.toDataURL('image/jpeg', q);
        while (out.length > 350000 && q > 0.35) {
          q -= 0.1;
          out = canvas.toDataURL('image/jpeg', q);
        }
        resolve(out);
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}
