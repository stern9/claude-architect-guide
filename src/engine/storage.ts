import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction } from 'idb';
import { z } from 'zod';
import {
  CONTENT_PACK_VERSION,
  ProgressBackupSchema,
  type AttemptRecord,
  type ExamDraft,
  type ExamResult,
  type ProgressBackup,
  type ProgressBackupV2,
  type TaskFsrsState,
} from '../types/content';

type ToggleIdKey = 'completedBriefIds' | 'completedLabIds' | 'flaggedQuestionIds';
type LabSteps = NonNullable<ProgressBackup['completedLabSteps']>;
type StudyMeta = Pick<ProgressBackup, ToggleIdKey> & { completedLabSteps: LabSteps };
type ExamMeta = {
  examDraft: ExamDraft | null;
  examResults: ExamResult[];
  checkpointReleased: boolean;
};
type ProgressMeta = StudyMeta & ExamMeta;

// Existing UI callers can still initialize progress with the original fields.
export type Progress = Pick<ProgressBackup, 'attempts' | 'fsrsByTask'> & StudyMeta & Partial<ExamMeta>;
export type StoredProgress = Progress & ExamMeta;

interface ProgressDb extends DBSchema {
  attempts: { key: string; value: AttemptRecord };
  fsrs: { key: string; value: TaskFsrsState };
  meta: { key: keyof ProgressMeta; value: ProgressMeta[keyof ProgressMeta] };
}

const databaseName = 'ccarf-guide-v1';
const DB_VERSION = 1;
const stores = ['attempts', 'fsrs', 'meta'] as const;

function emptyProgress(): StoredProgress {
  return {
    attempts: [],
    fsrsByTask: {},
    completedBriefIds: [],
    completedLabIds: [],
    flaggedQuestionIds: [],
    completedLabSteps: {},
    examDraft: null,
    examResults: [],
    checkpointReleased: false,
  };
}

let memory = emptyProgress();
let database: Promise<IDBPDatabase<ProgressDb> | null> | undefined;
let usingMemory = false;

export function isStorageVolatile(): boolean {
  try {
    return usingMemory || typeof globalThis.indexedDB === 'undefined';
  } catch {
    return true;
  }
}

async function getDatabase(): Promise<IDBPDatabase<ProgressDb> | null> {
  try {
    if (typeof indexedDB === 'undefined') {
      usingMemory = true;
      return null;
    }

    database ??= openDB<ProgressDb>(databaseName, DB_VERSION, {
      upgrade(db) {
        db.createObjectStore('attempts', { keyPath: 'id' });
        db.createObjectStore('fsrs', { keyPath: 'taskId' });
        db.createObjectStore('meta');
      },
      blocking(_, __, event) {
        (event.target as IDBDatabase).close();
        database = undefined;
      },
      terminated() {
        database = undefined;
      },
    }).catch(() => null);
    const db = await database;
    usingMemory = db === null;
    return db;
  } catch {
    usingMemory = true;
    return null;
  }
}

async function readProgress(
  transaction: IDBPTransaction<ProgressDb, typeof stores, 'readonly' | 'readwrite'>,
): Promise<StoredProgress> {
  const meta = transaction.objectStore('meta');
  const readMeta = <K extends keyof ProgressMeta>(key: K) =>
    meta.get(key) as Promise<ProgressMeta[K] | undefined>;
  const [attempts, states, briefs, labs, flags, steps, examDraft, examResults, released] = await Promise.all([
    transaction.objectStore('attempts').getAll(),
    transaction.objectStore('fsrs').getAll(),
    readMeta('completedBriefIds'),
    readMeta('completedLabIds'),
    readMeta('flaggedQuestionIds'),
    readMeta('completedLabSteps'),
    readMeta('examDraft'),
    readMeta('examResults'),
    readMeta('checkpointReleased'),
  ]);
  return {
    attempts,
    fsrsByTask: Object.fromEntries(states.map((state) => [state.taskId, state])),
    completedBriefIds: Array.isArray(briefs) ? briefs : [],
    completedLabIds: Array.isArray(labs) ? labs : [],
    flaggedQuestionIds: Array.isArray(flags) ? flags : [],
    completedLabSteps: steps && !Array.isArray(steps) ? steps : {},
    examDraft: examDraft ?? null,
    examResults: Array.isArray(examResults) ? examResults : [],
    checkpointReleased: released === true,
  };
}

export async function loadAllProgress(): Promise<StoredProgress> {
  const db = await getDatabase();
  if (!db) return structuredClone(memory);

  const transaction = db.transaction(stores, 'readonly');
  const [progress] = await Promise.all([readProgress(transaction), transaction.done]);
  return progress;
}

export async function saveExamDraft(draft: ExamDraft | null): Promise<void> {
  const db = await getDatabase();
  if (db) await db.put('meta', draft, 'examDraft');
  else memory.examDraft = structuredClone(draft);
}

export async function discardExamDraft(
  { releaseCheckpoint = false }: { releaseCheckpoint?: boolean } = {},
): Promise<StoredProgress> {
  const db = await getDatabase();
  if (!db) {
    memory = {
      ...memory,
      examDraft: null,
      checkpointReleased: memory.checkpointReleased || releaseCheckpoint,
    };
    return structuredClone(memory);
  }

  const transaction = db.transaction(stores, 'readwrite');
  const meta = transaction.objectStore('meta');
  // Queue the snapshot after both writes so the caller sees the committed state.
  const [, , progress] = await Promise.all([
    meta.put(null, 'examDraft'),
    releaseCheckpoint ? meta.put(true, 'checkpointReleased') : undefined,
    readProgress(transaction),
    transaction.done,
  ]);
  return progress;
}

interface FinalizeExamInput {
  attempts: readonly AttemptRecord[];
  fsrsUpdates: readonly TaskFsrsState[];
  result: ExamResult;
  releaseCheckpoint: boolean;
}

export async function finalizeExamSession(input: FinalizeExamInput): Promise<StoredProgress> {
  const { attempts, fsrsUpdates, result, releaseCheckpoint } = structuredClone(input);
  const db = await getDatabase();
  if (!db) {
    if (memory.examResults.some(({ id }) => id === result.id)) return structuredClone(memory);

    const attemptsById = new Map(memory.attempts.map((attempt) => [attempt.id, attempt]));
    for (const attempt of attempts) attemptsById.set(attempt.id, attempt);
    memory = {
      ...memory,
      attempts: [...attemptsById.values()],
      fsrsByTask: {
        ...memory.fsrsByTask,
        ...Object.fromEntries(fsrsUpdates.map((state) => [state.taskId, state])),
      },
      examDraft: null,
      examResults: [...memory.examResults, result],
      checkpointReleased: memory.checkpointReleased || releaseCheckpoint,
    };
    return structuredClone(memory);
  }

  const transaction = db.transaction(stores, 'readwrite');
  const write = async () => {
    try {
      const existing = await readProgress(transaction);
      // A retry must not overwrite later FSRS reviews or clear a newer draft.
      if (existing.examResults.some(({ id }) => id === result.id)) return existing;

      const attemptStore = transaction.objectStore('attempts');
      const fsrsStore = transaction.objectStore('fsrs');
      const meta = transaction.objectStore('meta');
      for (const attempt of attempts) await attemptStore.put(attempt);
      for (const state of fsrsUpdates) await fsrsStore.put(state);
      await meta.put([...existing.examResults, result], 'examResults');
      if (releaseCheckpoint) await meta.put(true, 'checkpointReleased');
      await meta.put(null, 'examDraft');
      return await readProgress(transaction);
    } catch (error) {
      // A synchronous request error also needs to roll back preceding writes.
      try {
        transaction.abort();
      } catch {
        // A failed request can already have aborted the transaction.
      }
      throw error;
    }
  };

  const [progress] = await Promise.all([write(), transaction.done]);
  return progress;
}

export async function saveAttempt(attempt: AttemptRecord): Promise<void> {
  const db = await getDatabase();
  if (db) {
    await db.put('attempts', attempt);
    return;
  }

  const index = memory.attempts.findIndex(({ id }) => id === attempt.id);
  if (index === -1) memory.attempts.push(structuredClone(attempt));
  else memory.attempts[index] = structuredClone(attempt);
}

export async function saveTaskFsrs(state: TaskFsrsState): Promise<void> {
  const db = await getDatabase();
  if (db) await db.put('fsrs', state);
  else memory.fsrsByTask = { ...memory.fsrsByTask, [state.taskId]: structuredClone(state) };
}

function toggleId(ids: string[], id: string): string[] {
  return ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id];
}

async function toggleMeta(key: ToggleIdKey, id: string): Promise<boolean> {
  const db = await getDatabase();
  if (!db) {
    memory[key] = toggleId(memory[key], id);
    return memory[key].includes(id);
  }

  const transaction = db.transaction('meta', 'readwrite');
  const update = async () => {
    const current = await transaction.store.get(key) as string[] | undefined;
    const ids = toggleId(Array.isArray(current) ? current : [], id);
    await transaction.store.put(ids, key);
    return ids.includes(id);
  };
  const [isSet] = await Promise.all([update(), transaction.done]);
  return isSet;
}

export function toggleBriefCompleted(id: string): Promise<boolean> {
  return toggleMeta('completedBriefIds', id);
}

export async function markBriefCompleted(taskId: string): Promise<string[]> {
  const db = await getDatabase();
  if (!db) {
    if (!memory.completedBriefIds.includes(taskId)) memory.completedBriefIds.push(taskId);
    return [...memory.completedBriefIds];
  }

  const transaction = db.transaction('meta', 'readwrite');
  const update = async () => {
    const current = await transaction.store.get('completedBriefIds');
    const ids = Array.isArray(current) ? current as string[] : [];
    if (!ids.includes(taskId)) {
      ids.push(taskId);
      await transaction.store.put(ids, 'completedBriefIds');
    }
    return ids;
  };
  const [ids] = await Promise.all([update(), transaction.done]);
  return ids;
}

export function toggleLabCompleted(id: string): Promise<boolean> {
  return toggleMeta('completedLabIds', id);
}

export async function toggleLabStep(labId: string, stepIndex: number): Promise<LabSteps> {
  if (!labId || !Number.isInteger(stepIndex) || stepIndex < 0) {
    throw new RangeError('A lab ID and a nonnegative integer step index are required.');
  }

  const toggle = (current: LabSteps): LabSteps => {
    const steps = Object.hasOwn(current, labId) ? current[labId] : [];
    const updated = steps.includes(stepIndex)
      ? steps.filter((step) => step !== stepIndex)
      : [...steps, stepIndex];
    const next = { ...current, [labId]: updated };
    if (updated.length === 0) delete next[labId];
    return next;
  };

  const db = await getDatabase();
  if (!db) {
    memory.completedLabSteps = toggle(memory.completedLabSteps);
    return structuredClone(memory.completedLabSteps);
  }

  const transaction = db.transaction('meta', 'readwrite');
  const update = async () => {
    const current = await transaction.store.get('completedLabSteps') as LabSteps | undefined;
    const next = toggle(current && !Array.isArray(current) ? current : {});
    await transaction.store.put(next, 'completedLabSteps');
    return next;
  };
  const [steps] = await Promise.all([update(), transaction.done]);
  return steps;
}

export function toggleQuestionFlagged(id: string): Promise<boolean> {
  return toggleMeta('flaggedQuestionIds', id);
}

export async function clearAllProgress(): Promise<void> {
  const db = await getDatabase();
  if (db) {
    const transaction = db.transaction(stores, 'readwrite');
    await Promise.all([
      ...stores.map((name) => transaction.objectStore(name).clear()),
      transaction.done,
    ]);
  }
  memory = emptyProgress();
}

export function exportProgressBackup({
  attempts,
  fsrsByTask,
  completedBriefIds,
  completedLabIds,
  flaggedQuestionIds,
  completedLabSteps,
  examResults = [],
  checkpointReleased = false,
}: Progress): ProgressBackupV2 {
  return structuredClone({
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    contentVersion: CONTENT_PACK_VERSION,
    attempts,
    fsrsByTask,
    completedBriefIds,
    completedLabIds,
    flaggedQuestionIds,
    completedLabSteps,
    examResults,
    checkpointReleased,
  });
}

export function exportProgressJson(progress: Progress): string {
  return JSON.stringify(exportProgressBackup(progress));
}

export function formatBackupImportError(err: unknown): string {
  if (err instanceof z.ZodError || err instanceof SyntaxError) {
    return 'Choose a valid CCAR-F backup file saved from this app.';
  }
  return 'The backup could not be restored. Try choosing the file again.';
}

function lastReviewTime(state: TaskFsrsState): number {
  return state.lastReview ? Date.parse(state.lastReview) : -Infinity;
}

function planMerge(existing: StoredProgress, backup: ProgressBackup) {
  const ids = new Set(existing.attempts.map(({ id }) => id));
  const attempts = backup.attempts.filter(({ id }) => {
    if (ids.has(id)) return false;
    ids.add(id);
    return true;
  });
  const states = Object.values(backup.fsrsByTask).filter((incoming) => {
    const current = existing.fsrsByTask[incoming.taskId];
    return !current || lastReviewTime(incoming) > lastReviewTime(current);
  });
  const completedLabSteps = new Map(Object.entries(existing.completedLabSteps));
  for (const [labId, steps] of Object.entries(backup.completedLabSteps ?? {})) {
    completedLabSteps.set(labId, [...new Set([...(completedLabSteps.get(labId) ?? []), ...steps])]);
  }
  const examResults = new Map(existing.examResults.map((result) => [result.id, result]));
  for (const result of backup.examResults ?? []) {
    if (!examResults.has(result.id)) examResults.set(result.id, result);
  }
  const meta: Omit<ProgressMeta, 'examDraft'> = {
    completedBriefIds: [...new Set([...existing.completedBriefIds, ...backup.completedBriefIds])],
    completedLabIds: [...new Set([...existing.completedLabIds, ...backup.completedLabIds])],
    flaggedQuestionIds: [...new Set([...existing.flaggedQuestionIds, ...backup.flaggedQuestionIds])],
    completedLabSteps: Object.fromEntries(completedLabSteps),
    examResults: [...examResults.values()],
    checkpointReleased: existing.checkpointReleased || backup.checkpointReleased === true,
  };

  return { attempts, states, meta, importedAttempts: attempts.length, mergedTasks: states.length };
}

export async function importProgressJson(
  backupJson: string,
): Promise<{ importedAttempts: number; mergedTasks: number }> {
  const backup = ProgressBackupSchema.parse(JSON.parse(backupJson));
  const db = await getDatabase();
  if (!db) {
    const { attempts, states, meta, importedAttempts, mergedTasks } = planMerge(memory, backup);
    memory = {
      ...memory,
      attempts: [...memory.attempts, ...attempts],
      fsrsByTask: { ...memory.fsrsByTask, ...Object.fromEntries(states.map((state) => [state.taskId, state])) },
      ...meta,
    };
    return { importedAttempts, mergedTasks };
  }

  const transaction = db.transaction(stores, 'readwrite');
  const write = async () => {
    const existing = await readProgress(transaction);
    const metaStore = transaction.objectStore('meta');
    const { attempts, states, meta, importedAttempts, mergedTasks } = planMerge(existing, backup);
    await Promise.all([
      ...attempts.map((attempt) => transaction.objectStore('attempts').add(attempt)),
      ...states.map((state) => transaction.objectStore('fsrs').put(state)),
      metaStore.put(meta.completedBriefIds, 'completedBriefIds'),
      metaStore.put(meta.completedLabIds, 'completedLabIds'),
      metaStore.put(meta.flaggedQuestionIds, 'flaggedQuestionIds'),
      metaStore.put(meta.completedLabSteps, 'completedLabSteps'),
      metaStore.put(meta.examResults, 'examResults'),
      metaStore.put(meta.checkpointReleased, 'checkpointReleased'),
    ]);
    return { importedAttempts, mergedTasks };
  };

  const [result] = await Promise.all([write(), transaction.done]);
  return result;
}

export const importProgressBackup = importProgressJson;

export async function requestPersistentStorage(): Promise<boolean> {
  try {
    return (await globalThis.navigator?.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
