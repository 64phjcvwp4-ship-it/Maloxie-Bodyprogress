import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError, isOfflineError } from '../firebase';
import {
  ClothingSizeEntry,
  GoalSettings,
  MeasurementEntry,
  MeasurementKey,
  ProgressPhotoSet,
  TrackerState,
  UnitSystem,
  WeightEntry,
  WinNote,
} from '../types/tracker';
import {
  getEmptyTrackerState,
  getSamplePhotoSets,
  getSampleTrackerState,
  loadPhotoSets,
  loadTrackerState,
} from './storage';
import { todayIsoDate } from './units';

const VALID_ID_RE = /^[a-zA-Z0-9_-]+$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MEASUREMENT_KEYS: MeasurementKey[] = [
  'chest',
  'waist',
  'hips',
  'arms',
  'thighs',
  'shoulders',
  'neck',
  'calves',
];

function sanitizeId(id: string): string {
  const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned && VALID_ID_RE.test(cleaned) ? cleaned : `id_${Date.now()}`;
}

function sanitizeIsoDate(date: string | undefined): string {
  if (date && ISO_DATE_RE.test(date)) return date;
  return todayIsoDate();
}

function clampString(val: string | undefined, maxLen: number): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  if (!trimmed) return undefined;
  return trimmed.slice(0, maxLen);
}

function sanitizeMeasurementValues(
  values: Partial<Record<MeasurementKey, number>> | undefined
): Partial<Record<MeasurementKey, number>> {
  const out: Partial<Record<MeasurementKey, number>> = {};
  if (!values) return out;
  for (const key of MEASUREMENT_KEYS) {
    const num = values[key];
    if (typeof num === 'number' && Number.isFinite(num) && num > 0 && num <= 400) {
      out[key] = Number(num.toFixed(2));
    }
  }
  return out;
}

function sanitizeGoals(goals: GoalSettings): GoalSettings {
  const out: GoalSettings = {
    goalTitle: (goals.goalTitle || 'My Body Progress Goal').trim().slice(0, 120) || 'My Body Progress Goal',
    targetMeasurementsCm: sanitizeMeasurementValues(goals.targetMeasurementsCm),
    showBmiCalculator: Boolean(goals.showBmiCalculator),
  };

  if (typeof goals.targetWeightKg === 'number' && Number.isFinite(goals.targetWeightKg) && goals.targetWeightKg > 0 && goals.targetWeightKg <= 500) {
    out.targetWeightKg = Number(goals.targetWeightKg.toFixed(2));
  }
  if (typeof goals.targetBodyFatPct === 'number' && Number.isFinite(goals.targetBodyFatPct) && goals.targetBodyFatPct >= 1 && goals.targetBodyFatPct <= 80) {
    out.targetBodyFatPct = Number(goals.targetBodyFatPct.toFixed(2));
  }
  if (typeof goals.heightCm === 'number' && Number.isFinite(goals.heightCm) && goals.heightCm >= 50 && goals.heightCm <= 300) {
    out.heightCm = Number(goals.heightCm.toFixed(2));
  }
  if (goals.targetDate && ISO_DATE_RE.test(goals.targetDate)) {
    out.targetDate = goals.targetDate;
  }

  return out;
}

function buildWeightPayload(uid: string, entry: Omit<WeightEntry, 'id'>) {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    date: sanitizeIsoDate(entry.date),
    weightKg: Math.min(500, Math.max(1, Number(entry.weightKg.toFixed(2)))),
  };

  if (typeof entry.bodyFatPct === 'number' && Number.isFinite(entry.bodyFatPct) && entry.bodyFatPct >= 1 && entry.bodyFatPct <= 80) {
    payload.bodyFatPct = Number(entry.bodyFatPct.toFixed(2));
  }
  if (typeof entry.energy === 'number' && entry.energy >= 1 && entry.energy <= 5) {
    payload.energy = Math.round(entry.energy);
  }
  const clothesFit = clampString(entry.clothesFit, 240);
  if (clothesFit) payload.clothesFit = clothesFit;
  const notes = clampString(entry.notes, 600);
  if (notes) payload.notes = notes;
  if (entry.cadence === 'daily' || entry.cadence === 'weekly') {
    payload.cadence = entry.cadence;
  }

  return payload;
}

function buildMeasurementPayload(uid: string, entry: Omit<MeasurementEntry, 'id'>) {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    date: sanitizeIsoDate(entry.date),
    valuesCm: sanitizeMeasurementValues(entry.valuesCm),
  };
  const notes = clampString(entry.notes, 600);
  if (notes) payload.notes = notes;
  return payload;
}

function buildClothingSizePayload(uid: string, entry: Omit<ClothingSizeEntry, 'id'>) {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    date: sanitizeIsoDate(entry.date),
    category: entry.category,
    sizeLabel: (entry.sizeLabel || 'M').trim().slice(0, 40) || 'M',
    fit: entry.fit,
  };
  const notes = clampString(entry.notes, 400);
  if (notes) payload.notes = notes;
  return payload;
}

function buildWinPayload(uid: string, entry: Omit<WinNote, 'id'>) {
  const payload: Record<string, unknown> = {
    ownerId: uid,
    date: sanitizeIsoDate(entry.date),
    category: entry.category,
    title: (entry.title || 'Progress Milestone').trim().slice(0, 120) || 'Progress Milestone',
    content: (entry.content || 'Logged milestone').trim().slice(0, 1000) || 'Logged milestone',
  };
  if (typeof entry.pinned === 'boolean') {
    payload.pinned = entry.pinned;
  }
  return payload;
}

function buildPhotoSetPayload(uid: string, photoSet: ProgressPhotoSet) {
  const photos: Record<string, string> = {};
  for (const angle of ['front', 'side', 'back'] as const) {
    const val = photoSet.photos?.[angle];
    if (typeof val === 'string' && val.length > 0 && val.length <= 360000) {
      photos[angle] = val;
    }
  }

  const payload: Record<string, unknown> = {
    ownerId: uid,
    date: sanitizeIsoDate(photoSet.date),
    photos,
  };
  const label = clampString(photoSet.label, 100);
  if (label) payload.label = label;
  const notes = clampString(photoSet.notes, 500);
  if (notes) payload.notes = notes;
  return payload;
}

async function seedUserCollections(
  uid: string,
  state: TrackerState,
  photoSets: ProgressPhotoSet[]
): Promise<void> {
  const totalDocs =
    state.weightLogs.length +
    state.measurementLogs.length +
    state.clothingSizes.length +
    state.wins.length +
    photoSets.length;
  if (totalDocs === 0) return;

  const batch = writeBatch(db);
  const ts = serverTimestamp();

  for (const w of state.weightLogs) {
    const ref = doc(db, 'users', uid, 'weightLogs', sanitizeId(w.id));
    batch.set(ref, {
      ...buildWeightPayload(uid, w),
      createdAt: ts,
      updatedAt: ts,
    });
  }

  for (const m of state.measurementLogs) {
    const ref = doc(db, 'users', uid, 'measurementLogs', sanitizeId(m.id));
    batch.set(ref, {
      ...buildMeasurementPayload(uid, m),
      createdAt: ts,
      updatedAt: ts,
    });
  }

  for (const c of state.clothingSizes) {
    const ref = doc(db, 'users', uid, 'clothingSizes', sanitizeId(c.id));
    batch.set(ref, {
      ...buildClothingSizePayload(uid, c),
      createdAt: ts,
      updatedAt: ts,
    });
  }

  for (const win of state.wins) {
    const ref = doc(db, 'users', uid, 'wins', sanitizeId(win.id));
    batch.set(ref, {
      ...buildWinPayload(uid, win),
      createdAt: ts,
      updatedAt: ts,
    });
  }

  for (const ps of photoSets) {
    const ref = doc(db, 'users', uid, 'photoSets', sanitizeId(ps.id));
    batch.set(ref, {
      ...buildPhotoSetPayload(uid, ps),
      createdAt: ts,
      updatedAt: ts,
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/seed`);
  }
}

export async function ensureUserWorkspaceAndProfile(user: User): Promise<void> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return;
  }

  const uid = user.uid;
  const workspaceRef = doc(db, 'users', uid);
  const profileRef = doc(db, 'users', uid, 'private', 'profile');

  let workspaceExists = false;
  try {
    const snap = await getDoc(workspaceRef);
    workspaceExists = snap.exists();
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (!workspaceExists) {
    const localState = loadTrackerState();
    const hasCustomLocalEntries =
      !localState.isSampleData &&
      (localState.weightLogs.length > 0 ||
        localState.measurementLogs.length > 0 ||
        localState.clothingSizes.length > 0 ||
        localState.wins.length > 0 ||
        localState.goals.targetWeightKg !== undefined ||
        localState.goals.targetBodyFatPct !== undefined ||
        localState.goals.heightCm !== undefined ||
        Boolean(localState.goals.targetDate) ||
        Object.keys(localState.goals.targetMeasurementsCm || {}).length > 0);

    const initialState = hasCustomLocalEntries
      ? localState
      : getEmptyTrackerState(localState.unitSystem === 'metric' ? 'metric' : 'imperial');
    const initialPhotos = hasCustomLocalEntries ? await loadPhotoSets(false) : [];

    try {
      await setDoc(workspaceRef, {
        ownerId: uid,
        unitSystem: initialState.unitSystem === 'metric' ? 'metric' : 'imperial',
        isSampleData: false,
        goals: sanitizeGoals(initialState.goals),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
    }

    await seedUserCollections(uid, initialState, initialPhotos);
  }

  // Upsert isolated PII profile document
  const email = (user.email || 'member@maloxie.app').slice(0, 254);
  const displayName = (user.displayName || 'Maloxie Member').slice(0, 120);
  const photoURL =
    user.photoURL && user.photoURL.length <= 512 ? user.photoURL : undefined;

  let profileExists = false;
  try {
    const pSnap = await getDoc(profileRef);
    profileExists = pSnap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}/private/profile`);
  }

  const profileFields: Record<string, unknown> = {
    email,
    displayName,
    updatedAt: serverTimestamp(),
  };
  if (photoURL) {
    profileFields.photoURL = photoURL;
  }

  try {
    if (!profileExists) {
      await setDoc(profileRef, {
        ownerId: uid,
        ...profileFields,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(profileRef, profileFields);
    }
  } catch (error) {
    handleFirestoreError(
      error,
      profileExists ? OperationType.UPDATE : OperationType.CREATE,
      `users/${uid}/private/profile`
    );
  }
}

export function subscribeUserTracker(
  uid: string,
  callbacks: {
    onWorkspace: (patch: Pick<TrackerState, 'unitSystem' | 'isSampleData' | 'goals'>) => void;
    onWeightLogs: (logs: WeightEntry[]) => void;
    onMeasurementLogs: (logs: MeasurementEntry[]) => void;
    onClothingSizes: (sizes: ClothingSizeEntry[]) => void;
    onWins: (wins: WinNote[]) => void;
    onPhotoSets: (sets: ProgressPhotoSet[]) => void;
  }
): () => void {
  const unsubs: (() => void)[] = [];

  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (!snap.exists()) return;
        const data = snap.data();
        callbacks.onWorkspace({
          unitSystem: data.unitSystem === 'metric' ? 'metric' : 'imperial',
          isSampleData: Boolean(data.isSampleData),
          goals: sanitizeGoals((data.goals || getEmptyTrackerState().goals) as GoalSettings),
        });
      },
      (error) => {
        if (isOfflineError(error)) return;
        handleFirestoreError(error, OperationType.GET, `users/${uid}`);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'weightLogs'), where('ownerId', '==', uid)),
      (snap) => {
        const rows: WeightEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            date: String(data.date || todayIsoDate()),
            weightKg: Number(data.weightKg || 0),
            bodyFatPct: typeof data.bodyFatPct === 'number' ? data.bodyFatPct : undefined,
            energy: typeof data.energy === 'number' ? (data.energy as WeightEntry['energy']) : undefined,
            clothesFit: typeof data.clothesFit === 'string' ? data.clothesFit : undefined,
            notes: typeof data.notes === 'string' ? data.notes : undefined,
            cadence: data.cadence === 'daily' || data.cadence === 'weekly' ? data.cadence : undefined,
          };
        });
        callbacks.onWeightLogs(rows);
      },
      (error) => {
        if (isOfflineError(error)) return;
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/weightLogs`);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'measurementLogs'), where('ownerId', '==', uid)),
      (snap) => {
        const rows: MeasurementEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            date: String(data.date || todayIsoDate()),
            valuesCm: (data.valuesCm || {}) as Partial<Record<MeasurementKey, number>>,
            notes: typeof data.notes === 'string' ? data.notes : undefined,
          };
        });
        callbacks.onMeasurementLogs(rows);
      },
      (error) => {
        if (isOfflineError(error)) return;
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/measurementLogs`);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'clothingSizes'), where('ownerId', '==', uid)),
      (snap) => {
        const rows: ClothingSizeEntry[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            date: String(data.date || todayIsoDate()),
            category: data.category,
            sizeLabel: String(data.sizeLabel || ''),
            fit: data.fit,
            notes: typeof data.notes === 'string' ? data.notes : undefined,
          };
        });
        callbacks.onClothingSizes(rows);
      },
      (error) => {
        if (isOfflineError(error)) return;
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/clothingSizes`);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'wins'), where('ownerId', '==', uid)),
      (snap) => {
        const rows: WinNote[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            date: String(data.date || todayIsoDate()),
            category: data.category,
            title: String(data.title || ''),
            content: String(data.content || ''),
            pinned: Boolean(data.pinned),
          };
        });
        callbacks.onWins(rows);
      },
      (error) => {
        if (isOfflineError(error)) return;
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/wins`);
      }
    )
  );

  unsubs.push(
    onSnapshot(
      query(collection(db, 'users', uid, 'photoSets'), where('ownerId', '==', uid)),
      (snap) => {
        const rows: ProgressPhotoSet[] = snap.docs
          .map((d) => {
            const data = d.data();
            return {
              id: d.id,
              date: String(data.date || todayIsoDate()),
              label: typeof data.label === 'string' ? data.label : undefined,
              notes: typeof data.notes === 'string' ? data.notes : undefined,
              photos: (data.photos || {}) as ProgressPhotoSet['photos'],
            };
          })
          .sort((a, b) => b.date.localeCompare(a.date));
        callbacks.onPhotoSets(rows);
      },
      (error) => {
        if (isOfflineError(error)) return;
        handleFirestoreError(error, OperationType.LIST, `users/${uid}/photoSets`);
      }
    )
  );

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function updateUnitSystemInDb(uid: string, unitSystem: UnitSystem): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      unitSystem,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateGoalsInDb(uid: string, goals: GoalSettings): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      goals: sanitizeGoals(goals),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function addWeightLogInDb(
  uid: string,
  id: string,
  entry: Omit<WeightEntry, 'id'>
): Promise<void> {
  const docId = sanitizeId(id);
  const path = `users/${uid}/weightLogs/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'weightLogs', docId), {
      ...buildWeightPayload(uid, entry),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteWeightLogInDb(uid: string, id: string): Promise<void> {
  const docId = sanitizeId(id);
  const path = `users/${uid}/weightLogs/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'weightLogs', docId));
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addMeasurementLogInDb(
  uid: string,
  id: string,
  entry: Omit<MeasurementEntry, 'id'>
): Promise<void> {
  const docId = sanitizeId(id);
  const path = `users/${uid}/measurementLogs/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'measurementLogs', docId), {
      ...buildMeasurementPayload(uid, entry),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMeasurementLogInDb(uid: string, id: string): Promise<void> {
  const docId = sanitizeId(id);
  const path = `users/${uid}/measurementLogs/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'measurementLogs', docId));
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addClothingSizeInDb(
  uid: string,
  id: string,
  entry: Omit<ClothingSizeEntry, 'id'>
): Promise<void> {
  const docId = sanitizeId(id);
  const path = `users/${uid}/clothingSizes/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'clothingSizes', docId), {
      ...buildClothingSizePayload(uid, entry),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteClothingSizeInDb(uid: string, id: string): Promise<void> {
  const docId = sanitizeId(id);
  const path = `users/${uid}/clothingSizes/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'clothingSizes', docId));
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function addWinNoteInDb(
  uid: string,
  id: string,
  entry: Omit<WinNote, 'id'>
): Promise<void> {
  const docId = sanitizeId(id);
  const path = `users/${uid}/wins/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'wins', docId), {
      ...buildWinPayload(uid, entry),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function togglePinWinInDb(uid: string, id: string, pinned: boolean): Promise<void> {
  const docId = sanitizeId(id);
  const path = `users/${uid}/wins/${docId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'wins', docId), {
      pinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWinNoteInDb(uid: string, id: string): Promise<void> {
  const docId = sanitizeId(id);
  const path = `users/${uid}/wins/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'wins', docId));
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePhotoSetInDb(
  uid: string,
  photoSet: ProgressPhotoSet,
  isExisting?: boolean
): Promise<void> {
  const docId = sanitizeId(photoSet.id);
  const path = `users/${uid}/photoSets/${docId}`;
  const ref = doc(db, 'users', uid, 'photoSets', docId);
  try {
    const payload = buildPhotoSetPayload(uid, photoSet);
    let exists = isExisting;
    if (exists === undefined) {
      const snap = await getDoc(ref);
      exists = snap.exists();
    }
    if (exists) {
      await updateDoc(ref, {
        date: payload.date,
        photos: payload.photos,
        ...(payload.label !== undefined ? { label: payload.label } : {}),
        ...(payload.notes !== undefined ? { notes: payload.notes } : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePhotoSetInDb(uid: string, id: string): Promise<void> {
  const docId = sanitizeId(id);
  const path = `users/${uid}/photoSets/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'photoSets', docId));
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

async function deleteAllSubcollectionDocs(uid: string, subcol: string): Promise<void> {
  const path = `users/${uid}/${subcol}`;
  try {
    const snap = await getDocs(query(collection(db, 'users', uid, subcol), where('ownerId', '==', uid)));
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllUserDataInDb(uid: string, unitSystem: UnitSystem): Promise<void> {
  await Promise.all([
    deleteAllSubcollectionDocs(uid, 'weightLogs'),
    deleteAllSubcollectionDocs(uid, 'measurementLogs'),
    deleteAllSubcollectionDocs(uid, 'clothingSizes'),
    deleteAllSubcollectionDocs(uid, 'wins'),
    deleteAllSubcollectionDocs(uid, 'photoSets'),
  ]);

  const empty = getEmptyTrackerState(unitSystem);
  try {
    await updateDoc(doc(db, 'users', uid), {
      isSampleData: false,
      unitSystem: empty.unitSystem,
      goals: sanitizeGoals(empty.goals),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function restoreSampleUserDataInDb(uid: string, unitSystem: UnitSystem): Promise<void> {
  await clearAllUserDataInDb(uid, unitSystem);
  const sample = { ...getSampleTrackerState(), unitSystem };
  const samplePhotos = getSamplePhotoSets();

  try {
    await updateDoc(doc(db, 'users', uid), {
      isSampleData: true,
      unitSystem: sample.unitSystem,
      goals: sanitizeGoals(sample.goals),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineError(error)) return;
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  await seedUserCollections(uid, sample, samplePhotos);
}
