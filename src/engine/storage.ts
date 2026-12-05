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
  type SprintSettings,
  type TaskFsrsState,
} from '../types/content';

type ToggleIdKey = 'completedBriefIds' | 'completedLabIds' | 'flaggedQuestionIds' | 'sprintDoneStepIds';
type LabSteps = NonNullable<ProgressBackup['completedLabSteps']>;
type StudyMeta = Pick<ProgressBackup, 'completedBriefIds' | 'completedLabIds' | 'flaggedQuestionIds'> & {
  completedLabSteps: LabSteps;
};
type ExamMeta = {
  examDraft: ExamDraft | null;
  examResults: ExamResult[];
  checkpointReleased: boolean;
};
/** 7-Day Sprint state. `sprint === null` means the learner has not answered the setup question yet. */
type SprintMeta = {
  sprint: SprintSettings | null;
  sprintDoneStepIds: string[];
  openedBriefIds: string[];
};
type ProgressMeta = StudyMeta & ExamMeta & SprintMeta;

// Existing UI callers can still initialize progress with the original fields.
export type Progress = Pick<ProgressBackup, 'attempts' | 'fsrsByTask'> & StudyMeta & Partial<ExamMeta> & Partial<SprintMeta>;
export type StoredProgress = Progress & ExamMeta & SprintMeta;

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
    sprint: null,
    sprintDoneStepIds: [],
    openedBriefIds: [],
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
  const [
    attempts, states, briefs, labs, flags, steps, examDraft, examResults, released, sprint, sprintDone, opened,
  ] = await Promise.all([
    transaction.objectStore('attempts').getAll(),
    transaction.objectStore('fsrs').getAll(),
    readMeta('completedBriefIds'),
    readMeta('completedLabIds'),
    readMeta('flaggedQuestionIds'),
    readMeta('completedLabSteps'),
    readMeta('examDraft'),
    readMeta('examResults'),
    readMeta('checkpointReleased'),
    readMeta('sprint'),
    readMeta('sprintDoneStepIds'),
    readMeta('openedBriefIds'),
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
    sprint: sprint && typeof sprint === 'object' && !Array.isArray(sprint) ? sprint : null,
    sprintDoneStepIds: Array.isArray(sprintDone) ? sprintDone : [],
    openedBriefIds: Array.isArray(opened) ? opened : [],
  };
}

export async function loadAllProgress(): Promise<StoredProgress> {
  const db = await getDatabase();
  if (!db) return structuredClone(memory);

  const transaction = db.transaction(stores, 'readonly');
  const [progress] = await Promise.all([readProgress(transaction), transaction.done]);
  return progress;
}

/** What makes one exam sitting distinct from another (two tabs can race on the one draft slot). */
export type ExamDraftIdentity = Pick<ExamDraft, 'mode' | 'formId' | 'startedAt'>;

export function isSameExamDraft(
  a: ExamDraftIdentity | null | undefined,
  b: ExamDraftIdentity | null | undefined,
): boolean {
  if (!a || !b) return false;
  return a.mode === b.mode && (a.formId ?? null) === (b.formId ?? null) && a.startedAt === b.startedAt;
}

/** The one result id a sitting can ever be recorded under. */
export function examResultId(sitting: Pick<ExamDraft, 'mode' | 'startedAt'>): string {
  return `exam-${sitting.mode}-${sitting.startedAt}`;
}

export function draftRevision(draft: Pick<ExamDraft, 'revision'> | null | undefined): number {
  return draft?.revision ?? 0;
}

/** True once the one Cold Checkpoint sitting was used (submitted, discarded or abandoned). */
export function isCheckpointSpent(progress: Pick<StoredProgress, 'checkpointReleased' | 'examResults'>): boolean {
  return progress.checkpointReleased || progress.examResults.some(({ mode }) => mode === 'checkpoint');
}

/**
 * Runs one read-modify-write of the whole progress record atomically: in a single IndexedDB
 * transaction, or synchronously against the in-memory fallback. `plan` must be synchronous so
 * the IndexedDB transaction can't auto-commit halfway; it returns the writes to apply.
 */
interface ProgressWrites {
  attempts?: readonly AttemptRecord[];
  fsrs?: readonly TaskFsrsState[];
  meta?: Partial<ProgressMeta>;
}

async function atomicProgressUpdate<T>(
  plan: (existing: StoredProgress) => { writes?: ProgressWrites; value: T },
): Promise<{ value: T; progress: StoredProgress }> {
  const db = await getDatabase();
  if (!db) {
    const { writes, value } = plan(structuredClone(memory));
    if (writes) {
      const next = structuredClone(writes);
      const attemptsById = new Map(memory.attempts.map((attempt) => [attempt.id, attempt]));
      for (const attempt of next.attempts ?? []) attemptsById.set(attempt.id, attempt);
      memory = {
        ...memory,
        ...next.meta,
        attempts: [...attemptsById.values()],
        fsrsByTask: {
          ...memory.fsrsByTask,
          ...Object.fromEntries((next.fsrs ?? []).map((state) => [state.taskId, state])),
        },
      };
    }
    return { value, progress: structuredClone(memory) };
  }

  const transaction = db.transaction(stores, 'readwrite');
  const write = async () => {
    try {
      const existing = await readProgress(transaction);
      const { writes, value } = plan(existing);
      if (!writes) return { value, progress: existing };
      const attemptStore = transaction.objectStore('attempts');
      const fsrsStore = transaction.objectStore('fsrs');
      const meta = transaction.objectStore('meta');
      for (const attempt of writes.attempts ?? []) await attemptStore.put(attempt);
      for (const state of writes.fsrs ?? []) await fsrsStore.put(state);
      for (const [key, metaValue] of Object.entries(writes.meta ?? {})) {
        await meta.put(metaValue as ProgressMeta[keyof ProgressMeta], key as keyof ProgressMeta);
      }
      return { value, progress: await readProgress(transaction) };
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
  const [outcome] = await Promise.all([write(), transaction.done]);
  return outcome;
}

/** Raw write of the draft slot (no identity check). Prefer createExamDraft / updateExamDraft. */
export async function saveExamDraft(draft: ExamDraft | null): Promise<void> {
  const db = await getDatabase();
  if (db) await db.put('meta', draft, 'examDraft');
  else memory.examDraft = structuredClone(draft);
}

export type CreateExamDraftOutcome =
  | { created: true; draft: ExamDraft; progress: StoredProgress }
  | { created: false; reason: 'occupied' | 'checkpoint-spent'; progress: StoredProgress };

/**
 * Starts a new exam only if no draft is stored (checked in the same transaction), so a
 * stale tab cannot overwrite an exam another tab is running. A Cold Checkpoint start is also
 * refused once the checkpoint was spent, whatever the starting tab believed.
 */
export async function createExamDraft(draft: ExamDraft): Promise<CreateExamDraftOutcome> {
  const next: ExamDraft = { ...structuredClone(draft), revision: 0 };
  const { value, progress } = await atomicProgressUpdate((existing) => {
    if (existing.examDraft) return { value: 'occupied' as const };
    if (next.mode === 'checkpoint' && isCheckpointSpent(existing)) return { value: 'checkpoint-spent' as const };
    return { value: 'created' as const, writes: { meta: { examDraft: next } } };
  });
  return value === 'created'
    ? { created: true, draft: next, progress }
    : { created: false, reason: value, progress };
}

export type UpdateExamDraftOutcome =
  | { saved: true; revision: number }
  | { saved: false; progress: StoredProgress };

/**
 * Saves answers/position for the exam in progress, but only while the stored draft is still
 * the same sitting at the same revision the caller last saw (`draft.revision`). On success the
 * stored revision goes up by one. Otherwise nothing is written and the authoritative progress
 * is returned so the caller can refresh.
 */
export async function updateExamDraft(draft: ExamDraft): Promise<UpdateExamDraftOutcome> {
  const { value, progress } = await atomicProgressUpdate((existing) => {
    const stored = existing.examDraft;
    if (!stored || !isSameExamDraft(stored, draft) || draftRevision(stored) !== draftRevision(draft)) {
      return { value: null };
    }
    const revision = draftRevision(stored) + 1;
    return { value: revision, writes: { meta: { examDraft: { ...structuredClone(draft), revision } } } };
  });
  return value === null ? { saved: false, progress } : { saved: true, revision: value };
}

/**
 * Clears the draft slot. With `expected`, it clears (and releases the checkpoint) only when
 * the stored draft is that same sitting, so a stale tab cannot discard another tab's exam.
 *
 * A started fixed mock is never discarded: that would erase the only record of a sitting whose
 * questions were already seen and make the next sitting look cold. It can only be resumed or
 * finalized (see finalizeExamSession, which also records sittings that can't be scored).
 */
export async function discardExamDraft(
  { releaseCheckpoint = false, expected }: {
    releaseCheckpoint?: boolean;
    expected?: ExamDraftIdentity;
  } = {},
): Promise<StoredProgress> {
  const { progress } = await atomicProgressUpdate((existing) => {
    const stored = existing.examDraft;
    if ((expected !== undefined && !isSameExamDraft(stored, expected)) || stored?.mode === 'fixed-mock') {
      return { value: null };
    }
    return {
      value: null,
      writes: {
        meta: {
          examDraft: null,
          ...(releaseCheckpoint || stored?.mode === 'checkpoint' ? { checkpointReleased: true } : {}),
        },
      },
    };
  });
  return progress;
}

export interface FinalizeExamArtifacts {
  attempts: readonly AttemptRecord[];
  fsrsUpdates: readonly TaskFsrsState[];
  result: ExamResult;
}

interface FinalizeExamInput {
  /** The sitting being finalized. */
  expected: ExamDraftIdentity;
  /**
   * The draft revision the caller last saved or loaded (after flushing its pending edits).
   * When given, a stored draft at a different revision means another tab or snapshot holds
   * newer answers, and the submit is refused as stale. Omit it only for deadline expiry, when
   * the stored answers are final whichever tab wrote them.
   */
  baseRevision?: number;
  /**
   * Scores the AUTHORITATIVE stored draft with the stored FSRS states. Called synchronously
   * inside the storage transaction; must not await.
   */
  build: (draft: ExamDraft, fsrsByTask: Readonly<Record<string, TaskFsrsState>>) => FinalizeExamArtifacts;
}

export type FinalizeExamOutcome =
  /** This call recorded the sitting. `draft` is the stored draft that was scored. */
  | { status: 'committed'; result: ExamResult; draft: ExamDraft; progress: StoredProgress }
  /** The sitting had already been recorded (a retry, another tab, or a restored backup). */
  | { status: 'already-committed'; result: ExamResult; progress: StoredProgress }
  /** The stored draft is a different sitting or a newer revision: nothing was written. */
  | { status: 'stale'; progress: StoredProgress };

/**
 * Records a finished sitting. Writes nothing unless the matching live draft is stored (at the
 * expected revision), or the sitting's result already exists, in which case that persisted
 * result is returned and the slot is cleared if it still holds the same sitting.
 */
export async function finalizeExamSession(input: FinalizeExamInput): Promise<FinalizeExamOutcome> {
  const { expected, baseRevision, build } = input;
  const id = examResultId(expected);
  type Value =
    | { status: 'committed'; result: ExamResult; draft: ExamDraft }
    | { status: 'already-committed'; result: ExamResult }
    | { status: 'stale' };
  const { value, progress } = await atomicProgressUpdate<Value>((existing) => {
    const stored = existing.examDraft;
    const sameSitting = isSameExamDraft(stored, expected);
    const committed = existing.examResults.find((result) => result.id === id);
    if (committed) {
      return {
        value: { status: 'already-committed', result: committed },
        // Never touch a newer, different draft; clear the slot only if it's this sitting.
        writes: sameSitting ? { meta: { examDraft: null } } : undefined,
      };
    }
    if (!stored || !sameSitting) return { value: { status: 'stale' } };
    if (baseRevision !== undefined && draftRevision(stored) !== baseRevision) return { value: { status: 'stale' } };

    const artifacts = build(structuredClone(stored), existing.fsrsByTask);
    const result: ExamResult = { ...structuredClone(artifacts.result), id };
    return {
      value: { status: 'committed', result, draft: stored },
      writes: {
        attempts: artifacts.attempts,
        fsrs: artifacts.fsrsUpdates,
        meta: {
          examResults: [...existing.examResults, result],
          examDraft: null,
          ...(stored.mode === 'checkpoint' ? { checkpointReleased: true } : {}),
        },
      },
    };
  });
  return { ...value, progress } as FinalizeExamOutcome;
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

/** Manually tick or untick a 7-Day Sprint step. */
export function toggleSprintStepDone(stepId: string): Promise<boolean> {
  return toggleMeta('sprintDoneStepIds', stepId);
}

export async function saveSprintSettings(settings: SprintSettings | null): Promise<void> {
  const db = await getDatabase();
  if (db) await db.put('meta', settings, 'sprint');
  else memory.sprint = structuredClone(settings);
}

/** Records that a lesson was opened (used to auto-complete "read the Domain N lessons" sprint steps). */
export async function markBriefOpened(taskId: string): Promise<boolean> {
  const db = await getDatabase();
  if (!db) {
    if (memory.openedBriefIds.includes(taskId)) return false;
    memory.openedBriefIds = [...memory.openedBriefIds, taskId];
    return true;
  }

  const transaction = db.transaction('meta', 'readwrite');
  const update = async () => {
    const current = await transaction.store.get('openedBriefIds');
    const ids = Array.isArray(current) ? current as string[] : [];
    if (ids.includes(taskId)) return false;
    await transaction.store.put([...ids, taskId], 'openedBriefIds');
    return true;
  };
  const [added] = await Promise.all([update(), transaction.done]);
  return added;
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
  sprint = null,
  sprintDoneStepIds = [],
  openedBriefIds = [],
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
    sprint,
    sprintDoneStepIds,
    openedBriefIds,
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

/** Keep whichever sprint setting was saved most recently. */
function newerSprint(current: SprintSettings | null, incoming: SprintSettings | null): SprintSettings | null {
  if (!current) return incoming;
  if (!incoming) return current;
  return Date.parse(incoming.updatedAt) > Date.parse(current.updatedAt) ? incoming : current;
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
    sprint: newerSprint(existing.sprint, backup.sprint ?? null),
    sprintDoneStepIds: [...new Set([...existing.sprintDoneStepIds, ...(backup.sprintDoneStepIds ?? [])])],
    openedBriefIds: [...new Set([...existing.openedBriefIds, ...(backup.openedBriefIds ?? [])])],
  };

  // A restored result for the very sitting still open locally means that sitting is over:
  // clear the slot so it can't get stuck (a different, newer draft is kept).
  const clearDraft = existing.examDraft !== null && examResults.has(examResultId(existing.examDraft));
  if (clearDraft && existing.examDraft?.mode === 'checkpoint') meta.checkpointReleased = true;

  return { attempts, states, meta, clearDraft, importedAttempts: attempts.length, mergedTasks: states.length };
}

export async function importProgressJson(
  backupJson: string,
): Promise<{ importedAttempts: number; mergedTasks: number }> {
  const backup = ProgressBackupSchema.parse(JSON.parse(backupJson));
  const db = await getDatabase();
  if (!db) {
    const { attempts, states, meta, clearDraft, importedAttempts, mergedTasks } = planMerge(memory, backup);
    memory = {
      ...memory,
      ...(clearDraft ? { examDraft: null } : {}),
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
    const { attempts, states, meta, clearDraft, importedAttempts, mergedTasks } = planMerge(existing, backup);
    await Promise.all([
      ...(clearDraft ? [metaStore.put(null, 'examDraft')] : []),
      ...attempts.map((attempt) => transaction.objectStore('attempts').add(attempt)),
      ...states.map((state) => transaction.objectStore('fsrs').put(state)),
      metaStore.put(meta.completedBriefIds, 'completedBriefIds'),
      metaStore.put(meta.completedLabIds, 'completedLabIds'),
      metaStore.put(meta.flaggedQuestionIds, 'flaggedQuestionIds'),
      metaStore.put(meta.completedLabSteps, 'completedLabSteps'),
      metaStore.put(meta.examResults, 'examResults'),
      metaStore.put(meta.checkpointReleased, 'checkpointReleased'),
      metaStore.put(meta.sprint, 'sprint'),
      metaStore.put(meta.sprintDoneStepIds, 'sprintDoneStepIds'),
      metaStore.put(meta.openedBriefIds, 'openedBriefIds'),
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
