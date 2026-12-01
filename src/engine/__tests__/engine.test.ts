import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONTENT_PACK_VERSION,
  DOMAINS,
  SCENARIOS,
  type AttemptRecord,
  type QuestionItem,
} from '../../types/content';
import {
  buildScenarioSprint,
  buildSmartQueue,
  clearAllProgress,
  computeReadiness,
  evaluateAnswer,
  exportProgressBackup,
  formatBackupImportError,
  importProgressBackup,
  isStorageVolatile,
  isTaskDue,
  loadAllProgress,
  requestPersistentStorage,
  saveAttempt,
  saveTaskFsrs,
  scheduleTaskReview,
  suggestRating,
  toggleBriefCompleted,
  toggleLabCompleted,
  toggleLabStep,
  toggleQuestionFlagged,
} from '../index';

const now = new Date('2026-11-29T12:00:00Z');
const yesterday = new Date('2026-11-28T12:00:00Z');
const tomorrow = new Date('2026-11-30T12:00:00Z');
const primaryTrap = 'wrong-layer-or-scope';
const distractorTrap = 'prompt-as-guarantee';

function question(id: string, overrides: Partial<QuestionItem> = {}): QuestionItem {
  return {
    id,
    taskId: '1.1',
    domainId: DOMAINS[0].id,
    scenarioId: SCENARIOS[0].id,
    variant: 'standalone',
    selectCount: 1,
    scenarioBrief: 'A support agent checks whether a refund is permitted.',
    stem: 'Where should the mandatory refund check run?',
    decisiveConstraint: 'Identity verification is mandatory.',
    options: [
      { id: 'A', text: 'Gate the refund operation in code.', isCorrect: true, rationale: 'The system enforces the prerequisite.' },
      { id: 'B', text: 'Add another reminder to the prompt.', isCorrect: false, rationale: 'The model can miss an instruction.', trapIfWrong: distractorTrap },
      { id: 'C', text: 'Add an example of a verified refund.', isCorrect: false, rationale: 'Examples do not ensure verification.', trapIfWrong: distractorTrap },
      { id: 'D', text: 'Add a log entry after the refund.', isCorrect: false, rationale: 'The operation has already happened.', trapIfWrong: primaryTrap },
    ],
    primaryTrap,
    driftStatus: 'aligned',
    citations: [],
    ...overrides,
  };
}

function attempt(
  id: string,
  item = question('question-1'),
  overrides: Partial<AttemptRecord> = {},
): AttemptRecord {
  return {
    id,
    questionId: item.id,
    taskId: item.taskId,
    domainId: item.domainId,
    scenarioId: item.scenarioId,
    selectedOptionIds: ['A'],
    correctOptionIds: ['A'],
    isCorrect: true,
    missedTraps: [],
    elapsedMs: 90_000,
    mode: 'daily',
    contentVersion: CONTENT_PACK_VERSION,
    timestamp: yesterday.toISOString(),
    ...overrides,
  };
}

const taskIds = [7, 5, 6, 6, 6].flatMap((count, domain) =>
  Array.from({ length: count }, (_, index) => `${domain + 1}.${index + 1}`),
);

describe('answer scoring', () => {
  it('scores single-choice answers by exact set and deduplicates traps', () => {
    const item = question('single');
    expect(evaluateAnswer(item, ['A', 'A'])).toEqual({
      isCorrect: true,
      correctOptionIds: ['A'],
      missedCorrectIds: [],
      extraWrongIds: [],
      missedTraps: [],
    });
    expect(evaluateAnswer(item, ['A', 'B', 'C', 'B'])).toEqual({
      isCorrect: false,
      correctOptionIds: ['A'],
      missedCorrectIds: [],
      extraWrongIds: ['B', 'C'],
      missedTraps: [distractorTrap],
    });
  });

  it('scores multiple responses all or nothing and falls back to the primary trap', () => {
    const base = question('multi');
    const item = {
      ...base,
      selectCount: 2,
      options: base.options.map((option) =>
        option.id === 'D' ? { ...option, isCorrect: true, trapIfWrong: undefined } : option,
      ),
    };
    expect(evaluateAnswer(item, ['D', 'A']).isCorrect).toBe(true);
    expect(evaluateAnswer(item, ['A'])).toMatchObject({
      isCorrect: false,
      missedCorrectIds: ['D'],
      missedTraps: [primaryTrap],
    });
    expect(evaluateAnswer(item, ['D', 'Z'])).toMatchObject({
      isCorrect: false,
      missedCorrectIds: ['A'],
      extraWrongIds: ['Z'],
      missedTraps: [primaryTrap],
    });
  });
});

describe('FSRS reviews', () => {
  it('round-trips task state through successive reviews and checks the exact due time', () => {
    expect(isTaskDue(undefined, now)).toBe(true);
    const first = scheduleTaskReview(undefined, '1.1', 'again', now);
    expect(first).toMatchObject({ taskId: '1.1', reps: 1, lastReview: now.toISOString() });
    expect(first.stability).toBeGreaterThan(0);
    expect(isTaskDue(first, now)).toBe(false);
    const due = new Date(first.due);
    expect(isTaskDue(first, due)).toBe(true);

    const next = scheduleTaskReview(first, '1.1', 'good', due);
    expect(next).toMatchObject({ taskId: '1.1', reps: 2, lastReview: first.due });
    expect(new Date(next.due).getTime()).toBeGreaterThan(due.getTime());

    const lapse = scheduleTaskReview(next, '1.1', 'again', new Date(next.due));
    expect(lapse.lapses).toBe(next.lapses + 1);
  });

  it('suggests ratings from correctness and pacing', () => {
    expect(suggestRating(false, 500)).toBe('again');
    expect(suggestRating(true, 121_000)).toBe('hard');
    expect(suggestRating(true, 60_000)).toBe('good');
    expect(suggestRating(true, 30_000)).toBe('easy');
  });
});

describe('study queues', () => {
  it('prioritizes due tasks, switches the stem after a miss and interleaves scenarios', () => {
    const due = question('due');
    const secondDue = question('second-due', { taskId: '1.2' });
    const missed = question('missed', { taskId: '1.3', variant: 'base' });
    const variant = question('alternative', { taskId: '1.3', variant: 'flipped', scenarioId: SCENARIOS[1].id });
    const unseen = question('unseen', { taskId: '1.4', scenarioId: SCENARIOS[2].id });
    const noReview = question('not-due', { taskId: '1.5', scenarioId: SCENARIOS[3].id });
    const oldMiss = question('old-miss', { taskId: '1.6' });
    const recovered = question('recovered', { taskId: '1.7' });
    const review = scheduleTaskReview(undefined, due.taskId, 'good', yesterday);
    const queue = buildSmartQueue(
      [unseen, noReview, secondDue, missed, due, variant, oldMiss, recovered],
      {
        [due.taskId]: { ...review, due: yesterday.toISOString() },
        [secondDue.taskId]: { ...review, taskId: secondDue.taskId, due: now.toISOString() },
        [noReview.taskId]: { ...review, taskId: noReview.taskId, due: tomorrow.toISOString() },
      },
      [
        attempt('miss', missed, { isCorrect: false }),
        attempt('old-miss', oldMiss, { isCorrect: false, timestamp: '2026-11-01T12:00:00Z' }),
        attempt('recovered', recovered, { timestamp: now.toISOString() }),
        attempt('recovered-miss', recovered, { isCorrect: false }),
      ],
      10,
      now,
    );
    expect(queue.map(({ id }) => id)).toEqual([due.id, variant.id, secondDue.id, unseen.id]);
  });

  it('samples unseen tasks according to blueprint weights', () => {
    const questions = taskIds.map((taskId) => {
      const domain = Number(taskId[0]) - 1;
      return question(`question-${taskId}`, {
        taskId,
        domainId: DOMAINS[domain].id,
        scenarioId: SCENARIOS[domain].id,
      });
    });
    const queue = buildSmartQueue(questions, {}, [], 10, now);
    expect(DOMAINS.map(({ id }) => queue.filter(({ domainId }) => domainId === id).length))
      .toEqual([3, 2, 2, 2, 1]);
  });

  it('builds capped scenario sprints from the selected scenarios', () => {
    const first = question('first');
    const second = question('second');
    const third = question('third', { scenarioId: SCENARIOS[1].id });
    const excluded = question('excluded', { scenarioId: SCENARIOS[2].id });
    expect(buildScenarioSprint(
      [first, second, excluded, third],
      [first.scenarioId, third.scenarioId],
      2,
    )).toEqual([first, third]);
    expect(buildScenarioSprint([first], [], 2)).toEqual([]);
  });
});

describe('readiness', () => {
  it('uses first attempts by timestamp to compute unseen accuracy across all 15 draws', () => {
    const questions = SCENARIOS.map(({ id }, index) => question(`question-${index}`, { scenarioId: id }));
    const firstAttempts = questions.map((item, index) =>
      attempt(`first-${index}`, item, { isCorrect: index !== 0 }),
    );
    const retry = attempt('retry', questions[0], { timestamp: now.toISOString() });
    const summary = computeReadiness([retry, ...firstAttempts], taskIds, [], []);

    expect(summary).toMatchObject({
      status: 'building',
      totalAccuracy: 6 / 7,
      unseenAccuracy: 5 / 6,
      coveredTasks: 1,
      allDraws: 15,
      testedDraws: 15,
    });
    expect(summary.byScenario[SCENARIOS[0].id]).toMatchObject({
      unseenAccuracy: 0,
      attemptCount: 2,
    });
    expect(summary.byDomain[DOMAINS[0].id]).toMatchObject({
      coverage: 1 / 7,
      coveredTasks: 1,
      totalTasks: 7,
      unseenAccuracy: 5 / 6,
      attemptCount: 7,
    });
    expect(new Set(summary.draws.map(({ scenarioIds }) => scenarioIds.join(','))).size).toBe(15);
    expect(summary.draws.every(({ scenarioIds }) => scenarioIds.length === 4)).toBe(true);
    expect(summary.worstDraw?.accuracy).toBe(0.75);
    expect(summary.draws.filter(({ accuracy }) => accuracy === 1)).toHaveLength(5);
  });

  it('flags incomplete draws and reports pacing and missed-trap frequency', () => {
    const attempts = SCENARIOS.slice(0, 4).map(({ id }, index) =>
      attempt(`attempt-${index}`, question(`question-${index}`, { scenarioId: id }), {
        isCorrect: index >= 2,
        missedTraps: index === 0 ? [distractorTrap, distractorTrap, primaryTrap] : [distractorTrap],
        elapsedMs: [30_000, 90_000, 120_000, 240_000][index],
      }),
    );
    const summary = computeReadiness(attempts, taskIds, ['1.1', '1.1'], ['lab-1']);
    expect(summary).toMatchObject({
      allDraws: 15,
      testedDraws: 1,
      worstDraw: { accuracy: 0.5, untestedScenarioIds: [] },
      pacing: { medianMs: 105_000, meanMs: 120_000, targetMs: 120_000 },
      completedBriefCount: 1,
      completedLabCount: 1,
      missFingerprint: [
        { trap: distractorTrap, count: 2, percentage: 100 },
        { trap: primaryTrap, count: 1, percentage: 50 },
      ],
    });
    expect(summary.draws.filter(({ accuracy }) => accuracy === null)).toHaveLength(14);
    expect(computeReadiness(attempts.slice(0, 3), taskIds, [], []).worstDraw).toBeNull();
  });

  it('requires coverage of all 30 tasks, sufficient unseen accuracy in each domain and target pace', () => {
    const attempts = taskIds.map((taskId, index) =>
      attempt(`attempt-${index}`, question(`question-${index}`, {
        taskId,
        domainId: DOMAINS[Number(taskId[0]) - 1].id,
        scenarioId: SCENARIOS[index % SCENARIOS.length].id,
      }), { elapsedMs: 120_000 }),
    );
    expect(computeReadiness(attempts, taskIds, [], []).status).toBe('exam-ready');
    expect(computeReadiness(attempts.slice(0, 29), taskIds, [], []).status).toBe('progressing');
    expect(computeReadiness(attempts.slice(0, 14), taskIds, [], []).status).toBe('building');
    expect(computeReadiness(
      attempts.map((record) => ({ ...record, isCorrect: !['2.1', '2.2'].includes(record.taskId) })),
      taskIds, [], [],
    ).status).toBe('progressing');
    expect(computeReadiness(
      attempts.map((record) => ({ ...record, elapsedMs: 121_000 })),
      taskIds, [], [],
    ).status).toBe('progressing');
  });
});

describe('offline progress', () => {
  beforeEach(clearAllProgress);
  afterEach(async () => {
    vi.unstubAllGlobals();
    await clearAllProgress();
  });

  it('stores attempts, FSRS and independent settings in IndexedDB and clears them', async () => {
    expect(isStorageVolatile()).toBe(false);
    const record = attempt('attempt-1');
    const state = scheduleTaskReview(undefined, '1.1', 'good', now);
    await Promise.all([saveAttempt(record), saveTaskFsrs(state)]);
    expect(await Promise.all([
      toggleBriefCompleted('1.1'),
      toggleBriefCompleted('1.2'),
      toggleLabCompleted('lab-1'),
      toggleQuestionFlagged('question-1'),
    ])).toEqual([true, true, true, true]);
    expect(await toggleBriefCompleted('1.1')).toBe(false);
    expect(await loadAllProgress()).toEqual({
      attempts: [record],
      fsrsByTask: { '1.1': state },
      completedBriefIds: ['1.2'],
      completedLabIds: ['lab-1'],
      flaggedQuestionIds: ['question-1'],
      completedLabSteps: {},
    });
    await clearAllProgress();
    expect(await loadAllProgress()).toEqual({
      attempts: [], fsrsByTask: {}, completedBriefIds: [], completedLabIds: [], flaggedQuestionIds: [], completedLabSteps: {},
    });
  });

  it('toggles lab steps independently, including concurrent writes', async () => {
    expect(await Promise.all([
      toggleLabStep('lab-1', 0),
      toggleLabStep('lab-1', 2),
      toggleLabStep('lab-2', 0),
    ])).toEqual([
      { 'lab-1': [0] },
      { 'lab-1': [0, 2] },
      { 'lab-1': [0, 2], 'lab-2': [0] },
    ]);
    expect(await toggleLabStep('lab-1', 2)).toEqual({ 'lab-1': [0], 'lab-2': [0] });
    expect(await toggleLabStep('lab-2', 0)).toEqual({ 'lab-1': [0] });
    const progress = await loadAllProgress();
    expect(progress.completedLabSteps).toEqual({ 'lab-1': [0] });
    expect(progress.completedLabIds).toEqual([]);
  });

  it('round-trips JSON, deduplicates attempts and uses the latest FSRS lastReview', async () => {
    const record = attempt('attempt-1');
    const original = scheduleTaskReview(undefined, '1.1', 'good', yesterday);
    const older = scheduleTaskReview(undefined, '1.2', 'good', yesterday);
    const next = scheduleTaskReview(original, '1.1', 'hard', now);
    const sameTimestamp = { ...older, stability: older.stability + 10 };
    await Promise.all([saveAttempt(record), saveTaskFsrs(original), saveTaskFsrs(older)]);
    await toggleBriefCompleted('1.2');
    await toggleLabStep('lab-1', 0);

    const newRecord = attempt('attempt-2');
    const backup = exportProgressBackup({
      attempts: [{ ...record, isCorrect: false }, newRecord, newRecord],
      fsrsByTask: { '1.1': next, '1.2': sameTimestamp },
      completedBriefIds: ['1.1'],
      completedLabIds: [],
      flaggedQuestionIds: ['question-1'],
      completedLabSteps: { 'lab-1': [0, 1], 'lab-2': [2] },
    });
    const json = JSON.stringify(backup);

    expect(await Promise.all([importProgressBackup(json), importProgressBackup(json)])).toEqual([
      { importedAttempts: 1, mergedTasks: 1 },
      { importedAttempts: 0, mergedTasks: 0 },
    ]);
    const merged = await loadAllProgress();
    expect(merged).toEqual({
      attempts: [record, newRecord],
      fsrsByTask: { '1.1': next, '1.2': older },
      completedBriefIds: ['1.2', '1.1'],
      completedLabIds: [],
      flaggedQuestionIds: ['question-1'],
      completedLabSteps: { 'lab-1': [0, 1], 'lab-2': [2] },
    });
    await clearAllProgress();
    expect((await loadAllProgress()).completedLabSteps).toEqual({});
    expect(await importProgressBackup(JSON.stringify(exportProgressBackup(merged))))
      .toEqual({ importedAttempts: 2, mergedTasks: 2 });
    expect(await loadAllProgress()).toEqual(merged);
    expect(await importProgressBackup(JSON.stringify({
      ...backup, fsrsByTask: { '1.1': original },
    }))).toEqual({ importedAttempts: 0, mergedTasks: 0 });
    expect((await loadAllProgress()).fsrsByTask['1.1']).toEqual(next);
  });

  it('imports older v1 backups that omit lab steps', async () => {
    const backup = exportProgressBackup(await loadAllProgress());
    delete backup.completedLabSteps;
    expect(await importProgressBackup(JSON.stringify(backup))).toEqual({
      importedAttempts: 0, mergedTasks: 0,
    });
    expect((await loadAllProgress()).completedLabSteps).toEqual({});

    await toggleLabStep('lab-1', 0);
    await importProgressBackup(JSON.stringify(backup));
    expect((await loadAllProgress()).completedLabSteps).toEqual({ 'lab-1': [0] });
  });

  it('validates the entire backup before writing any progress', async () => {
    const backup = exportProgressBackup({
      attempts: [attempt('attempt-1')],
      fsrsByTask: {},
      completedBriefIds: [],
      completedLabIds: [],
      flaggedQuestionIds: [],
      completedLabSteps: {},
    });
    await expect(importProgressBackup('{invalid')).rejects.toThrow();
    await expect(importProgressBackup(JSON.stringify({ ...backup, schemaVersion: 2 }))).rejects.toThrow();
    await expect(importProgressBackup(JSON.stringify({
      ...backup,
      attempts: [...backup.attempts, { ...backup.attempts[0], elapsedMs: -1 }],
    }))).rejects.toThrow();
    await expect(importProgressBackup(JSON.stringify({
      ...backup, fsrsByTask: { '1.2': scheduleTaskReview(undefined, '1.1', 'good', now) },
    }))).rejects.toThrow('Task ID must match the FSRS record key');
    await expect(importProgressBackup(JSON.stringify({
      ...backup, completedLabSteps: { 'lab-1': [-1, 0.5] },
    }))).rejects.toThrow();
    expect((await loadAllProgress()).attempts).toEqual([]);
  });

  it('formats JSON and schema errors without exposing validation details', async () => {
    const message = 'Choose a valid CCAR-F backup file saved from this app.';
    for (const json of ['{invalid', '{}']) {
      const error = await importProgressBackup(json).catch((err: unknown) => err);
      expect(formatBackupImportError(error)).toBe(message);
    }
    expect(formatBackupImportError(new Error('internal storage error')))
      .toBe('The backup could not be restored. Try choosing the file again.');
  });

  it('falls back to in-memory progress when IndexedDB is unavailable', async () => {
    vi.stubGlobal('indexedDB', undefined);
    expect(isStorageVolatile()).toBe(true);
    const record = attempt('fallback-attempt');
    await saveAttempt(record);
    await toggleLabCompleted('lab-2');
    const steps = await toggleLabStep('lab-2', 1);
    steps['lab-2'].push(2);
    const progress = await loadAllProgress();
    expect(progress.attempts).toEqual([record]);
    expect(progress.completedLabIds).toEqual(['lab-2']);
    expect(progress.completedLabSteps).toEqual({ 'lab-2': [1] });
    progress.completedLabIds.length = 0;
    expect((await loadAllProgress()).completedLabIds).toEqual(['lab-2']);
    const json = JSON.stringify(exportProgressBackup(await loadAllProgress()));
    await clearAllProgress();
    expect((await loadAllProgress()).completedLabSteps).toEqual({});
    expect(await importProgressBackup(json)).toEqual({ importedAttempts: 1, mergedTasks: 0 });
    expect((await loadAllProgress()).completedLabIds).toEqual(['lab-2']);
    expect((await loadAllProgress()).completedLabSteps).toEqual({ 'lab-2': [1] });
    expect(isStorageVolatile()).toBe(true);
  });

  it('reports volatile storage after IndexedDB rejects the open request', async () => {
    const factory = new IDBFactory();
    await new Promise<void>((resolve, reject) => {
      const request = factory.open('ccarf-guide-v1', 2);
      request.onsuccess = () => {
        request.result.close();
        resolve();
      };
      request.onerror = () => reject(request.error);
    });
    vi.stubGlobal('indexedDB', factory);
    vi.resetModules();
    const storage = await import('../storage');
    expect(storage.isStorageVolatile()).toBe(false);
    await storage.toggleLabStep('lab-1', 0);
    expect(storage.isStorageVolatile()).toBe(true);
    expect((await storage.loadAllProgress()).completedLabSteps).toEqual({ 'lab-1': [0] });
  });

  it('requests persistent storage when supported and returns false on rejection', async () => {
    vi.stubGlobal('navigator', { storage: { persist: vi.fn().mockResolvedValue(true) } });
    await expect(requestPersistentStorage()).resolves.toBe(true);
    vi.stubGlobal('navigator', { storage: { persist: vi.fn().mockRejectedValue(new Error('unavailable')) } });
    await expect(requestPersistentStorage()).resolves.toBe(false);
    vi.stubGlobal('navigator', undefined);
    await expect(requestPersistentStorage()).resolves.toBe(false);
  });
});
