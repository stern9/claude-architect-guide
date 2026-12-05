import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ALL_TASK_BRIEFS, BASE_PRACTICE_QUESTIONS, SEALED_QUESTIONS, getQuestionById,
} from '../../data';
import { MOCK_SCENARIO_DRAWS, SLOT_MANIFEST } from '../../data/slot-manifest';
import {
  CONTENT_PACK_VERSION,
  DOMAINS,
  SCENARIOS,
  ProgressBackupSchema,
  getQuestionFamilyId,
  type AttemptRecord,
  type ExamDraft,
  type ExamResult,
  type QuestionItem,
  type TaskFsrsState,
} from '../../types/content';
import {
  buildColdCheckpoint,
  buildDueReviewQueue,
  buildExamSimulation,
  buildLessonCheck,
  buildScenarioSprint,
  buildSmartQueue,
  buildTrapDrill,
  clearAllProgress,
  computeDueReviewTasks,
  computeNextAppointment,
  computeReadiness,
  computeSessionPayoff,
  computeTodayMomentum,
  computeTopicMastery,
  discardExamDraft,
  evaluateAnswer,
  exportProgressBackup,
  exportProgressJson,
  examResultId,
  finalizeExamSession,
  formatBackupImportError,
  getEarlierMissedTaskIds,
  getLocalDateKey,
  importProgressBackup,
  importProgressJson,
  isStorageVolatile,
  isTaskDue,
  loadAllProgress,
  markBriefCompleted,
  practicePool,
  requestPersistentStorage,
  saveAttempt,
  saveExamDraft,
  saveTaskFsrs,
  scheduleTaskReview,
  scoreExamDraft,
  selectTodayHero,
  suggestRating,
  toggleBriefCompleted,
  toggleLabCompleted,
  toggleLabStep,
  toggleQuestionFlagged,
  type TodayHeroInput,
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

const examFields = {
  mode: 'checkpoint',
  startedAt: yesterday.toISOString(),
  questionIds: ['question-1'],
  drawnScenarios: [SCENARIOS[0].id],
  contentVersion: CONTENT_PACK_VERSION,
} as const;

const draft: ExamDraft = {
  ...examFields,
  questionIds: [...examFields.questionIds],
  drawnScenarios: [...examFields.drawnScenarios],
  deadlineAt: tomorrow.toISOString(),
  answers: { 'question-1': ['A'] },
  flags: ['question-1'],
  position: 0,
  attemptIds: { 'question-1': 'checkpoint-attempt' },
};

const result: ExamResult = {
  ...examFields,
  questionIds: [...examFields.questionIds],
  drawnScenarios: [...examFields.drawnScenarios],
  id: 'checkpoint-result',
  completedAt: now.toISOString(),
  durationMs: now.getTime() - yesterday.getTime(),
  totalQuestions: 1,
  correctCount: 1,
  answeredCount: 1,
  blankCount: 0,
  domainBreakdown: { [DOMAINS[0].id]: { correct: 1, total: 1 } },
};

const emptyExamProgress = {
  examDraft: null, examResults: [], checkpointReleased: false,
  sprint: null, sprintDoneStepIds: [], openedBriefIds: [],
};

const taskIds = [7, 5, 6, 6, 6].flatMap((count, domain) =>
  Array.from({ length: count }, (_, index) => `${domain + 1}.${index + 1}`),
);
const mockTimeMs = 120 * 60 * 1000;
const threeDaysMs = 3 * 24 * 60 * 60 * 1000;

function mockResult(overrides: Partial<ExamResult> = {}): ExamResult {
  return {
    ...result,
    id: 'mock-result',
    mode: 'mock',
    totalQuestions: 60,
    correctCount: 51,
    answeredCount: 60,
    durationMs: mockTimeMs,
    ...overrides,
  };
}

const slotQuestions = SLOT_MANIFEST.map(({ id, taskId, domainId, scenarioId, pool, selectCount }) =>
  question(id, { taskId, domainId, scenarioId, pool, selectCount }),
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

  it.each([60, 30])('scores blanks and incomplete selections against all %i exam items', (total) => {
    const base = question('multi');
    const items = Array.from({ length: total }, (_, index) => question(`exam-${index}`));
    items[1] = {
      ...base,
      selectCount: 2,
      options: base.options.map((option) => option.id === 'D' ? { ...option, isCorrect: true } : option),
    };
    const score = scoreExamDraft(items, { [items[0].id]: ['A'], [base.id]: ['A'], [items[2].id]: ['B'] });
    expect(score).toMatchObject({
      correctCount: 1, answeredCount: 2, blankCount: total - 2,
      domainBreakdown: { [DOMAINS[0].id]: { correct: 1, total } },
    });
    expect(score.perQuestion).toHaveLength(total);
    expect(score.perQuestion[1]).toMatchObject({ selected: ['A'], isComplete: false, isCorrect: false });
    expect(score.perQuestion[3]).toMatchObject({ selected: [], isComplete: false, isCorrect: false });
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

  it('clamps review timestamps when the device clock moves behind lastReview', () => {
    const first = scheduleTaskReview(undefined, '1.1', 'good', tomorrow);
    const earlier = new Date(tomorrow.getTime() - 60_000);
    const clamped = scheduleTaskReview(first, '1.1', 'good', earlier);
    expect(clamped.reps).toBe(2);
    expect(clamped.lastReview).toBe(first.lastReview);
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
        attempt('not-due', noReview),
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
    const ties = [0.1, 0.9, 0.2];
    expect(buildScenarioSprint(
      [first, second, excluded, third],
      [first.scenarioId, third.scenarioId],
      2, [], () => ties.shift()!,
    )).toEqual([first, third]);
    expect(buildScenarioSprint([first], [], 2)).toEqual([]);
  });

  it('reaches new items in caught-up tasks and orders filtered drills by latest exposure', () => {
    const recent = question('recent');
    const old = question('old');
    const unseen = question('unseen');
    const attempts = [
      attempt('recent', recent), attempt('old', old, { timestamp: '2026-11-01T00:00:00Z' }),
      attempt('older', recent, { timestamp: '2026-10-01T00:00:00Z' }),
    ];
    const pool = [recent, old, unseen];
    expect(buildScenarioSprint(pool, [unseen.scenarioId], 3, attempts, () => 0)).toEqual([unseen, old, recent]);
    expect(buildTrapDrill(pool, distractorTrap, 3, attempts, () => 0)).toEqual([unseen, old, recent]);
    const state = scheduleTaskReview(undefined, unseen.taskId, 'good', now);
    expect(buildSmartQueue(pool, { [unseen.taskId]: state }, attempts, 5, now)).toEqual([unseen]);
  });

  it('credits the current task when selecting an alternative for a reclassified miss', () => {
    const flipped = getQuestionById('q-4-5-batch-flipped')!;
    const alternative = question('batch-alternative', { taskId: '4.5', domainId: flipped.domainId });
    const unrelated = question('legacy-task', { taskId: '4.3', domainId: flipped.domainId });
    const miss = attempt('legacy-miss', flipped, { taskId: '4.3', isCorrect: false });
    expect(buildSmartQueue([unrelated, flipped, alternative], {}, [miss], 1, now)).toEqual([alternative]);
  });

  it('keeps sealed items out of unapproved pools and lets released pools include them', () => {
    const locked = practicePool({ checkpointReleased: false });
    const released = practicePool({ checkpointReleased: true });
    expect(locked.some(({ pool }) => pool === 'sealed')).toBe(false);
    expect(released.filter(({ pool }) => pool === 'sealed')).toEqual(SEALED_QUESTIONS);

    // Fall back to a manifest fixture if checkpoint authoring is still in progress.
    const sealed = SEALED_QUESTIONS[0] ?? slotQuestions.find(({ pool }) => pool === 'sealed')!;
    if (!released.includes(sealed)) released.push(sealed);
    const raw = [...released];
    expect(buildScenarioSprint(raw, [sealed.scenarioId], raw.length)).not.toContain(sealed);
    expect(buildTrapDrill(raw, sealed.primaryTrap, raw.length)).not.toContain(sealed);
    expect(buildSmartQueue(raw, {}, [], raw.length)).not.toContain(sealed);
    expect(buildLessonCheck([sealed], sealed.taskId, [])).toEqual([]);
    const due = { ...scheduleTaskReview(undefined, sealed.taskId, 'again', yesterday), due: now.toISOString() };
    expect(buildDueReviewQueue([sealed], { [sealed.taskId]: due }, [], 5, now)).toEqual([]);
    const draw = [...MOCK_SCENARIO_DRAWS.find((draw) => draw.includes(sealed.scenarioId))!];
    expect(buildExamSimulation([sealed], { drawnScenarios: draw }).questions).toEqual([]);
    expect(buildScenarioSprint(released, [sealed.scenarioId], released.length)).toContain(sealed);
    expect(buildTrapDrill(released, sealed.primaryTrap, released.length)).toContain(sealed);
    expect(buildSmartQueue(released, {}, [], released.length)).toContain(sealed);
    expect(buildLessonCheck(released, sealed.taskId, [], released.length)).toContain(sealed);
    const seenAlternatives = released.filter((item) => item.taskId === sealed.taskId && item.id !== sealed.id)
      .map((item) => attempt(item.id, item));
    expect(buildDueReviewQueue(released, { [sealed.taskId]: due }, seenAlternatives, 5, now)).toEqual([sealed]);
  });

  it('offers non-flipped checks from distinct families across all 30 lessons', () => {
    const pool = practicePool({});
    expect(ALL_TASK_BRIEFS.map(({ id }) => id).sort()).toEqual(taskIds);
    for (const taskId of taskIds) {
      const check = buildLessonCheck(pool, taskId, [], 2, () => 0);
      expect(check.length, taskId).toBeGreaterThan(0);
      expect(check.length, taskId).toBeLessThanOrEqual(2);
      expect(check.every((item) => item.taskId === taskId && item.variant !== 'flipped'), taskId).toBe(true);
      expect(new Set(check.map(getQuestionFamilyId)).size, taskId).toBe(check.length);
    }
  });

  it('ranks unseen and older checks before recent ones, using one stem per family', () => {
    const recent = question('recent');
    const older = question('older');
    const first = question('first', { pairId: 'shared' });
    const duplicate = question('second', { pairId: 'shared' });
    const flipped = question('flipped', { variant: 'flipped' });
    const pool = [recent, older, first, duplicate, flipped];
    const attempts = [attempt('latest', recent, { timestamp: now.toISOString() }), attempt('earlier', older)];
    expect(buildLessonCheck(pool, '1.1', attempts, undefined, () => 0)).toEqual([first, older]);
    expect(buildLessonCheck(pool, '1.1', attempts, 5, () => 0)).toEqual([first, older, recent]);
    expect(buildLessonCheck(pool, '1.2', attempts)).toEqual([]);
  });

  it('queues only due tasks after cooldown, preferring an alternative stem', () => {
    const seed = scheduleTaskReview(undefined, '1.1', 'good', yesterday);
    const ago = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString();
    const due = (taskId: string, due: string, lastReview?: string): TaskFsrsState =>
      ({ ...seed, taskId, due, lastReview });
    const fsrs = {
      '1.1': due('1.1', ago(0), ago(10)),
      '1.2': due('1.2', ago(1), ago(2)),
      '1.3': due('1.3', ago(5), ago(11)),
      '1.4': due('1.4', tomorrow.toISOString(), ago(60)),
      '1.6': due('1.6', ago(4)),
    };
    const recent = question('seen', { taskId: '1.3' });
    const alternative = question('alternate', { taskId: '1.3' });
    const pool = [...Object.keys(fsrs), '1.5'].filter((taskId) => taskId !== '1.3')
      .map((taskId) => question(`stem-${taskId}`, { taskId })).concat(recent, alternative);
    const attempts = [attempt('recent-miss', recent, { isCorrect: false, timestamp: ago(11) })];
    expect(computeDueReviewTasks(fsrs, now)).toEqual(['1.3', '1.6', '1.1']);
    const queue = buildDueReviewQueue(pool, fsrs, attempts, undefined, now, () => 0);
    expect(queue.map(({ id }) => id)).toEqual(['alternate', 'stem-1.6', 'stem-1.1']);
    expect(buildDueReviewQueue(pool, fsrs, attempts, 1, now)).toEqual([alternative]);
    expect(buildDueReviewQueue(pool, {}, attempts, 5, now)).toEqual([]);
  });
});

describe('exam question sets', () => {
  it('solves all 15 four-scenario draws with exact domain quotas and contiguous scenario blocks', () => {
    const pool = [...BASE_PRACTICE_QUESTIONS, ...slotQuestions.filter(({ pool }) => pool === 'practice')];
    expect(pool).toHaveLength(120);
    expect(MOCK_SCENARIO_DRAWS).toHaveLength(15);
    for (const draw of MOCK_SCENARIO_DRAWS) {
      const { questions, drawnScenarios } = buildExamSimulation(pool, { drawnScenarios: [...draw], rng: () => 0 });
      expect(drawnScenarios).toEqual(draw);
      expect(questions).toHaveLength(60);
      expect(new Set(questions.map(({ id }) => id)).size).toBe(60);
      expect(new Set(questions.map(getQuestionFamilyId)).size).toBe(60);
      expect(questions.every(({ variant }) => variant !== 'flipped')).toBe(true);
      expect(questions.map(({ scenarioId }) => scenarioId)).toEqual(draw.flatMap((id) => Array(15).fill(id)));
      expect(DOMAINS.map(({ id }) => questions.filter(({ domainId }) => domainId === id).length))
        .toEqual([16, 11, 12, 12, 9]);
    }
  });

  it('maximizes a partial draw within quotas and prefers unseen items in each cell', () => {
    const [first, second, third, fourth, outside] = SCENARIOS.map(({ id }) => id);
    const shared = question('shared-first', { scenarioId: first, pairId: 'shared' });
    const relocated = question('shared-second', { scenarioId: second, pairId: 'shared' });
    const recent = question('recent', { scenarioId: first });
    const older = question('older', { scenarioId: first });
    const fillers = Array.from({ length: 14 }, (_, index) => question(`unseen-${index}`, { scenarioId: first }));
    const pool = [shared, recent, older, ...fillers, relocated, question('outside', { scenarioId: outside })];
    const { questions } = buildExamSimulation(pool, {
      drawnScenarios: [first, second, third, fourth],
      rng: () => 0,
      attempts: [attempt('recent', recent, { timestamp: now.toISOString() }), attempt('older', older)],
    });
    expect(questions).toHaveLength(16);
    expect(questions.slice(0, 14)).toEqual(expect.arrayContaining(fillers));
    expect(questions.slice(14)).toEqual([older, relocated]);
  });

  it('groups all 30 sealed items into six checkpoint scenario blocks', () => {
    const { drawnScenarios, questions } = buildColdCheckpoint(slotQuestions, () => 0);
    expect(drawnScenarios).toEqual(SCENARIOS.map(({ id }) => id));
    expect(questions).toHaveLength(30);
    expect(questions.every(({ pool }) => pool === 'sealed')).toBe(true);
    expect(questions.map(({ scenarioId }) => scenarioId))
      .toEqual(drawnScenarios.flatMap((id) => Array(5).fill(id)));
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
    const simulations = [60_000, 105_000, 195_000].map((pace, index) =>
      mockResult({ id: `timed-${index}`, durationMs: pace * 60 }),
    );
    const summary = computeReadiness(attempts, taskIds, ['1.1', '1.1'], ['lab-1'], simulations);
    expect(summary).toMatchObject({
      allDraws: 15,
      testedDraws: 1,
      worstDraw: { accuracy: 0.5, untestedScenarioIds: [] },
      pacing: { medianMs: 105_000, meanMs: 120_000, targetMs: 120_000, simulationCount: 3 },
      completedBriefCount: 1,
      completedLabCount: 1,
      missFingerprint: [
        { trap: distractorTrap, count: 2, percentage: 100 },
        { trap: primaryTrap, count: 1, percentage: 50 },
      ],
    });
    expect(summary.draws.filter(({ accuracy }) => accuracy === null)).toHaveLength(14);
    expect(computeReadiness(attempts.slice(0, 3), taskIds, [], []).worstDraw).toBeNull();
    expect(computeReadiness(attempts).pacing).toMatchObject({ medianMs: 0, meanMs: 0, simulationCount: 0 });
  });

  function coldAttempts(): AttemptRecord[] {
    return Array.from({ length: 51 }, (_, index) => {
      const taskId = taskIds[(index + 29) % taskIds.length];
      return attempt(`cold-${index}`, question(`first-exposure-${index}`, {
        taskId,
        domainId: DOMAINS[Number(taskId[0]) - 1].id,
        scenarioId: SCENARIOS[index % SCENARIOS.length].id,
      }), {
        timestamp: new Date(yesterday.getTime() + index * 1_000).toISOString(),
        mode: index === 50 ? 'checkpoint' : 'daily',
        guessed: index <= 10,
      });
    });
  }

  it('requires 30 tasks, a passing timed simulation, and 40 correct recent first exposures for cold readiness', () => {
    const attempts = coldAttempts();
    const readiness = (records: AttemptRecord[], exams: ExamResult[]) => computeReadiness(records, taskIds, [], [], exams);
    const passed = mockResult();
    const summary = readiness(attempts, [passed]);
    expect(summary).toMatchObject({
      status: 'exam-ready',
      readinessTier: 'ready-cold',
      checklist: { allTasksAttempted: true, latestSimulationPassed: true, firstExposureTargetMet: true },
      last50FirstExposures: { count: 50, correct: 40, accuracy: 0.8 },
    });
    expect(summary.last50FirstExposures.attempts[0]).toMatchObject({ mode: 'checkpoint' });
    expect(summary.last50FirstExposures.attempts.at(-1)?.id).toBe('cold-1');
    expect(readiness(attempts.filter(({ taskId }) => taskId !== '5.6'), [passed]).readinessTier).toBe('building');
    expect(readiness(attempts.slice(2), [passed]).checklist.firstExposureTargetMet).toBe(false);
    expect(readiness(attempts, [{ ...passed, durationMs: mockTimeMs + 1 }]).readinessTier).toBe('building');
    expect(readiness(attempts, [{ ...passed, correctCount: 50 }]).readinessTier).toBe('building');
    expect(readiness([...attempts.slice(0, 50), { ...attempts[50], guessed: true }], [passed]))
      .toMatchObject({ readinessTier: 'building', last50FirstExposures: { count: 50, correct: 39 } });
  });

  it('keeps lesson checks in coverage and leaves their question families out of cold readiness', () => {
    const [first, ...remaining] = coldAttempts().slice(1);
    const lesson: AttemptRecord = { ...first, mode: 'lesson', guessed: false };
    const retry = { ...first, id: 'rehearsed', guessed: false, timestamp: now.toISOString() };
    const summary = computeReadiness([retry, lesson, ...remaining], taskIds, [], [], [mockResult()]);
    expect(summary).toMatchObject({
      readinessTier: 'building',
      coveredTasks: 30,
      unseenAttemptCount: 49,
      checklist: { allTasksAttempted: true, firstExposureTargetMet: false },
      last50FirstExposures: { count: 49, correct: 40 },
    });
    const lessonOnly = computeReadiness([lesson]);
    expect(lessonOnly.domainStats[lesson.domainId]).toMatchObject({ attemptCount: 1, unseenAttemptCount: 0 });
    expect(lessonOnly.scenarioStats[lesson.scenarioId]).toMatchObject({ attemptCount: 1, unseenAttemptCount: 0 });
  });

  it('requires the two latest timed passing mocks to be separated by at least three days for retained readiness', () => {
    const attempts = coldAttempts().slice(0, 30);
    const recent = mockResult();
    const older = mockResult({ id: 'older', completedAt: new Date(now.getTime() - threeDaysMs).toISOString() });
    const readiness = (...exams: ExamResult[]) => computeReadiness(attempts, taskIds, [], [], exams);
    expect(readiness(older, recent)).toMatchObject({
      readinessTier: 'ready-retained',
      checklist: { twoLatestSimulationsPassed: true, simulationsSpaced: true, simulationGapMs: threeDaysMs },
    });
    expect(readiness(recent, { ...older, completedAt: new Date(now.getTime() - threeDaysMs + 1).toISOString() }).readinessTier)
      .toBe('building');
    expect(readiness(recent, { ...older, correctCount: 50 }).readinessTier).toBe('building');
    expect(readiness(recent, { ...older, totalQuestions: 59 }).readinessTier).toBe('building');
    const intervening = mockResult({ id: 'failed', correctCount: 50, completedAt: yesterday.toISOString() });
    expect(readiness(older, recent, intervening).readinessTier).toBe('building');
  });

  it('joins current metadata and deduplicates variants using the earliest attempt in the family', () => {
    const flipped = getQuestionById('q-4-5-batch-flipped')!;
    const base = BASE_PRACTICE_QUESTIONS.find((item) => item.pairId === flipped.pairId && item.id !== flipped.id)!;
    const stale = attempt('legacy', flipped, { taskId: '4.3', domainId: DOMAINS[0].id, scenarioId: SCENARIOS[0].id });
    const first = computeReadiness([stale], ['4.3', '4.5']);
    expect(computeReadiness([stale], ['4.3']).coveredTasks).toBe(0);
    expect(first.coveredTasks).toBe(1);
    expect(first.last50FirstExposures.attempts[0]).toMatchObject({
      taskId: '4.5', domainId: flipped.domainId, scenarioId: flipped.scenarioId,
    });

    const retry = attempt('retry', base, { timestamp: now.toISOString() });
    const summary = computeReadiness([retry, { ...stale, guessed: true }]);
    expect(summary.last50FirstExposures).toMatchObject({ count: 1, correct: 0, attempts: [{ id: stale.id }] });
    expect(summary.domainStats[flipped.domainId]).toMatchObject({ attemptCount: 2, hasEnoughEvidence: false });
    expect(summary.scenarioStats[flipped.scenarioId].hasEnoughEvidence).toBe(false);
  });

  it.each([[26, 'strong'], [23, 'inconclusive'], [20, 'not-yet']] as const)(
    'reports a %i/30 checkpoint as %s without affecting readiness',
    (correctCount, band) => {
      const checkpoint = { ...result, totalQuestions: 30, correctCount };
      const summary = computeReadiness(coldAttempts(), taskIds, [], [], [checkpoint, mockResult()]);
      expect(summary.checkpointSummary).toEqual({ completed: true, correct: correctCount, total: 30, band });
      expect(summary.readinessTier).toBe('ready-cold');
    },
  );

  it('uses the provided question pool for coverage and marks eight first exposures as enough evidence', () => {
    const items = Array.from({ length: 8 }, (_, index) => question(`diagnostic-${index}`));
    const attempts = items.map((item) => attempt(item.id, item));
    const summary = computeReadiness(attempts, taskIds, [], [], [], items);
    expect(summary).toMatchObject({
      totalTasks: 1,
      checkpointSummary: { completed: false, correct: 0, total: 30, band: null },
    });
    expect(summary.domainStats[DOMAINS[0].id].hasEnoughEvidence).toBe(true);
    expect(summary.scenarioStats[SCENARIOS[0].id].hasEnoughEvidence).toBe(true);
  });
});

describe('study path', () => {
  const pool = practicePool({});
  const allBriefs = ALL_TASK_BRIEFS;
  const covered = taskIds.map((taskId) => attempt(taskId, question(`topic-${taskId}`, { taskId })));

  function heroInput(attempts: AttemptRecord[] = [], examResults: ExamResult[] = []): TodayHeroInput {
    return {
      attempts, completedBriefIds: [], examDraft: null, examResults, checkpointReleased: false,
      canStartCheckpoint: true, readiness: computeReadiness(attempts, taskIds, [], [], examResults),
      momentum: computeTodayMomentum(attempts, now), dueTasks: [], allBriefs, pool, now,
    };
  }

  it('counts only answered questions and distinct active days in the local seven-day window', () => {
    const localNow = new Date(2026, 2, 10, 12);
    const answered = Array.from({ length: 5 }, (_, index) =>
      attempt(String(index), undefined, { timestamp: new Date(2026, 2, 10, index).toISOString() }));
    const localAttempt = (id: string, date: Date, selectedOptionIds = ['A']) =>
      attempt(id, undefined, { timestamp: date.toISOString(), selectedOptionIds });
    const history = [
      localAttempt('timed-out', localNow, []),
      localAttempt('blank-day', new Date(2026, 2, 9), []),
      localAttempt('first-day', new Date(2026, 2, 4)),
      localAttempt('old', new Date(2026, 2, 3, 23, 59, 59)),
      localAttempt('future', new Date(2026, 2, 11)),
    ];
    expect(getLocalDateKey(new Date(2026, 2, 10, 23, 59))).toBe('2026-03-10');
    expect(computeTodayMomentum([...history, ...answered.slice(0, 4)], localNow)).toEqual({
      todayAnswered: 4, dailyGoal: 5, goalMet: false, activeDaysLast7: 2,
    });
    expect(computeTodayMomentum([...history, ...answered], localNow)).toEqual({
      todayAnswered: 5, dailyGoal: 5, goalMet: true, activeDaysLast7: 2,
    });
  });

  it('buckets later reviews by local day and caps the estimate for the earliest day', () => {
    const localNow = new Date(2026, 2, 10, 12);
    const seed = scheduleTaskReview(undefined, '1.1', 'good', localNow);
    const state = (due: Date) => ({ ...seed, due: due.toISOString() });
    const today = {
      '1.1': state(localNow),
      '1.2': state(new Date(2026, 2, 10, 23, 59)),
    };
    expect(computeNextAppointment(today, localNow)).toEqual({
      dueLaterTodayCount: 1, nextDayLabel: null, nextDayCount: 0, estimatedMinutes: 1,
    });
    const thursday = Object.fromEntries(taskIds.slice(2, 13).map((taskId) =>
      [taskId, { ...state(new Date(2026, 2, 12, 16)), taskId }]));
    expect(computeNextAppointment({ ...today, ...thursday }, localNow)).toEqual({
      dueLaterTodayCount: 1, nextDayLabel: 'Thursday', nextDayCount: 11, estimatedMinutes: 10,
    });
    expect(computeNextAppointment({
      ...today, ...thursday, '5.6': state(new Date(2026, 2, 11)),
    }, localNow)).toEqual({
      dueLaterTodayCount: 1, nextDayLabel: 'tomorrow', nextDayCount: 1, estimatedMinutes: 1,
    });
  });

  it('puts a draft first and offers Lesson 1.1 with a diagnostic on day one', () => {
    const input = { ...heroInput(), dueTasks: ['1.2'], allBriefs: [...allBriefs].reverse() };
    expect(selectTodayHero({ ...input, examDraft: draft })).toMatchObject({
      kind: 'resume-exam', primary: { kind: 'resume-exam', mode: 'checkpoint' }, secondary: null,
    });
    expect(selectTodayHero(input)).toMatchObject({
      kind: 'day-1', primary: { kind: 'next-lesson', taskId: '1.1', lessonCheckCount: 2 },
      secondary: { kind: 'diagnostic', questionCount: 5 },
    });
  });

  it('makes a met goal quiet and serves capped due reviews before lessons', () => {
    const input = { ...heroInput(covered.slice(0, 1)), dueTasks: taskIds.slice(0, 7), completedBriefIds: ['1.1'] };
    const momentum = { ...input.momentum, goalMet: true, todayAnswered: 5 };
    expect(selectTodayHero({ ...input, momentum })).toMatchObject({
      kind: 'goal-met', title: 'Done for today ✓', primary: null,
      secondary: { kind: 'due-reviews', label: 'Review 7 due topics', questionCount: 5 },
    });
    expect(selectTodayHero({ ...input, momentum, dueTasks: [] }).secondary).toMatchObject({
      kind: 'next-lesson', taskId: '1.2',
    });
    expect(selectTodayHero({ ...input, momentum, dueTasks: [], completedBriefIds: taskIds }).secondary)
      .toMatchObject({ kind: 'daily-practice', label: 'Practice 5 more' });
    expect(selectTodayHero(input)).toMatchObject({
      kind: 'due-reviews', primary: { taskIds: taskIds.slice(0, 5), questionCount: 5 },
      secondary: { kind: 'next-lesson', taskId: '1.2' },
    });
  });

  it('uses the real check size and offers uncovered topics once every brief is read', () => {
    const input = heroInput(covered.slice(0, 28));
    const onlyStem = question('single-check', { taskId: '3.4' });
    expect(selectTodayHero({
      ...input, completedBriefIds: taskIds.filter((id) => id !== '3.4'),
      pool: [onlyStem, { ...onlyStem, id: 'twist', variant: 'flipped' }],
    })).toMatchObject({
      kind: 'next-lesson', primary: { taskId: '3.4', lessonCheckCount: 1 },
    });
    expect(selectTodayHero({ ...input, completedBriefIds: taskIds })).toMatchObject({
      kind: 'uncovered-topics', primary: { taskIds: ['5.5', '5.6'], questionCount: 2 },
    });
  });

  it('promotes simulations when coverage is complete and the three-day cooldown has passed', () => {
    const failedMock = mockResult({ correctCount: 50 });
    const older = { ...failedMock, completedAt: new Date(now.getTime() - threeDaysMs).toISOString() };
    expect(selectTodayHero(heroInput(covered))).toMatchObject({
      kind: 'simulation', primary: { questionCount: 60, durationMinutes: 120 }, secondary: null,
    });
    expect(selectTodayHero(heroInput(covered, [older])).kind).toBe('simulation');
    expect(selectTodayHero(heroInput(covered, [failedMock]))).toMatchObject({
      kind: 'daily-practice', primary: { questionCount: 5 }, secondary: { kind: 'simulation' },
    });
  });

  it('offers the checkpoint only while eligible and falls back to daily practice afterward', () => {
    const input = heroInput(covered, [mockResult()]);
    expect(selectTodayHero(input)).toMatchObject({
      kind: 'checkpoint', primary: { questionCount: 30, durationMinutes: 60 },
    });
    const completed = heroInput(covered, [mockResult(), { ...result, totalQuestions: 30 }]);
    for (const blocked of [completed, { ...input, checkpointReleased: true }, { ...input, canStartCheckpoint: false }]) {
      expect(selectTodayHero(blocked)).toMatchObject({ kind: 'daily-practice', secondary: null });
    }
  });

  it('requires enough stability and reviews and a future due date to mark a task retained', () => {
    const canonical = getQuestionById('q-4-5-batch-flipped')!;
    const briefIds = ['1.1', '1.2', '1.3', '4.5', '5.1', '5.2'];
    const briefs = allBriefs.filter(({ id }) => briefIds.includes(id));
    const seed = {
      ...scheduleTaskReview(undefined, '1.1', 'good', yesterday),
      stability: 7, reps: 2, due: tomorrow.toISOString(),
    };
    const summary = computeTopicMastery(briefs, ['1.2', '5.1'], [
      attempt('reclassified', canonical, { taskId: '1.1' }),
      attempt('legacy-question', question('removed-question', { taskId: '5.2' })),
    ], {
      '1.2': { ...seed, taskId: '1.2', stability: 6.99 },
      '1.3': { ...seed, taskId: '1.3', reps: 1 },
      '4.5': { ...seed, taskId: '4.5', due: now.toISOString() },
      '5.1': { ...seed, taskId: '5.1' },
    }, now);
    expect(summary.counts).toEqual({ unread: 2, read: 1, practiced: 2, retained: 1 });
    expect(Object.fromEntries(summary.domains.flatMap(({ tasks }) => tasks.map(({ taskId, state }) => [taskId, state]))))
      .toEqual({ '1.1': 'unread', '1.2': 'read', '1.3': 'unread', '4.5': 'practiced', '5.1': 'retained', '5.2': 'practiced' });
  });

  it('finds task-based retention proof only after an earlier-day miss and unguessed practice', () => {
    const localNow = new Date(2026, 2, 10, 12);
    const known = getQuestionById('q-4-5-batch-flipped')!;
    const oldMiss = attempt('before-midnight', known, {
      taskId: '4.3', isCorrect: false, timestamp: new Date(2026, 2, 9, 23, 59).toISOString(),
    });
    const anotherMiss = attempt('old-miss', question('legacy', { taskId: '5.1' }), {
      isCorrect: false, timestamp: oldMiss.timestamp,
    });
    const sameDayMiss = {
      ...anotherMiss, taskId: '1.1', timestamp: new Date(2026, 2, 10).toISOString(),
    };
    const earlierMissedTaskIds = getEarlierMissedTaskIds([oldMiss, anotherMiss, sameDayMiss], localNow);
    expect(earlierMissedTaskIds).toEqual(new Set(['4.5', '5.1']));
    const quickMiss = scheduleTaskReview(undefined, '5.1', 'again', localNow);
    const previousReview = scheduleTaskReview(undefined, '5.2', 'easy', new Date(2026, 2, 2));
    const relearning = scheduleTaskReview(previousReview, '5.2', 'again', localNow);
    const input = {
      sessionMode: 'daily' as const,
      sessionResults: [
        { question: { taskId: '4.5' }, isCorrect: true, guessed: true },
        { question: { taskId: '5.1' }, isCorrect: true, guessed: false },
        { question: { taskId: '4.5' }, isCorrect: true },
        { question: { taskId: '5.2' }, isCorrect: false },
      ],
      preSnapshot: { coveredTasks: 9, earlierMissedTaskIds, todayAnsweredBefore: 1 },
      postCoveredTasks: 11, nextUnreadBrief: { id: '5.3', title: 'Next lesson' },
      fsrsByTask: {
        '5.1': quickMiss, '5.2': relearning,
        '5.3': { ...previousReview, taskId: '5.3', due: new Date(2026, 2, 11).toISOString() },
      },
      now: localNow,
    };
    expect(computeSessionPayoff(input)).toEqual({
      coveredBefore: 9, coveredAfter: 11, todayAnswered: 5, goalMet: true, retentionProofTaskId: '5.1',
      nextAppointment: { dueLaterTodayCount: 2, nextDayLabel: 'tomorrow', nextDayCount: 1, estimatedMinutes: 1 },
      missedBriefId: '5.2', forwardAction: 'review-lesson',
    });
    expect(computeSessionPayoff({ ...input, sessionMode: 'lesson' }).retentionProofTaskId).toBeNull();
    const guessedOnly = { ...input, sessionResults: input.sessionResults.slice(0, 1) };
    expect(computeSessionPayoff(guessedOnly)).toMatchObject({
      retentionProofTaskId: null, missedBriefId: null, forwardAction: 'next-lesson', goalMet: false,
    });
    expect(computeSessionPayoff({ ...guessedOnly, nextUnreadBrief: null }).forwardAction).toBe('none');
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
      ...emptyExamProgress,
    });
    await clearAllProgress();
    expect(await loadAllProgress()).toEqual({
      attempts: [], fsrsByTask: {}, completedBriefIds: [], completedLabIds: [], flaggedQuestionIds: [], completedLabSteps: {},
      ...emptyExamProgress,
    });
  });

  it.each(['IndexedDB', 'memory'])('marks a brief read idempotently in %s', async (backend) => {
    if (backend === 'memory') vi.stubGlobal('indexedDB', undefined);
    const updates = await Promise.all([
      markBriefCompleted('1.1'), markBriefCompleted('1.1'), markBriefCompleted('1.2'),
    ]);
    expect(updates).toEqual([['1.1'], ['1.1'], ['1.1', '1.2']]);
    updates[2].push('1.3');
    expect((await loadAllProgress()).completedBriefIds).toEqual(['1.1', '1.2']);
  });

  it.each(['IndexedDB', 'memory'])('atomically clears the draft and releases the checkpoint in %s', async (backend) => {
    if (backend === 'memory') vi.stubGlobal('indexedDB', undefined);
    await saveExamDraft({ ...draft, mode: 'mock' });
    expect(await discardExamDraft()).toMatchObject({ examDraft: null, checkpointReleased: false });
    await saveExamDraft(draft);
    const transactions = vi.spyOn(IDBDatabase.prototype, 'transaction');
    try {
      expect(await discardExamDraft({ releaseCheckpoint: true })).toMatchObject({
        examDraft: null, checkpointReleased: true, attempts: [], examResults: [],
      });
      expect(transactions.mock.calls).toEqual(backend === 'memory'
        ? [] : [[['attempts', 'fsrs', 'meta'], 'readwrite']]);
    } finally {
      transactions.mockRestore();
    }
    expect((await loadAllProgress()).checkpointReleased).toBe(true);
    expect((await discardExamDraft()).checkpointReleased).toBe(true);
  });

  it('round-trips lesson attempts as v2 progress', async () => {
    const lesson = attempt('lesson-check', undefined, { mode: 'lesson' });
    await saveAttempt(lesson);
    const json = exportProgressJson(await loadAllProgress());
    expect(ProgressBackupSchema.parse(JSON.parse(json))).toMatchObject({ schemaVersion: 2, attempts: [lesson] });
    await clearAllProgress();
    expect(await importProgressJson(json)).toEqual({ importedAttempts: 1, mergedTasks: 0 });
    expect((await loadAllProgress()).attempts).toEqual([lesson]);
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
      ...emptyExamProgress,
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
    const backup = { ...exportProgressBackup(await loadAllProgress()), schemaVersion: 1 };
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
    await expect(importProgressBackup(JSON.stringify({ ...backup, schemaVersion: 3 }))).rejects.toThrow();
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

  it('upgrades a v1 backup to a v2 export and preserves legacy sprint attempts', async () => {
    const legacyVersion = '2026.11.30-v1.1-full';
    const legacyAttempt = attempt('legacy-sprint', undefined, { mode: 'sprint', contentVersion: legacyVersion });
    await importProgressJson(JSON.stringify({
      schemaVersion: 1,
      exportedAt: now.toISOString(),
      contentVersion: legacyVersion,
      attempts: [legacyAttempt],
      fsrsByTask: {},
      completedBriefIds: [],
      completedLabIds: [],
      flaggedQuestionIds: [],
    }));
    await saveExamDraft(draft);
    const progress = await loadAllProgress();
    expect(progress.examDraft).toEqual(draft);
    const json = exportProgressJson(progress);
    expect(JSON.parse(json)).not.toHaveProperty('examDraft');
    expect(ProgressBackupSchema.parse(JSON.parse(json))).toMatchObject({
      schemaVersion: 2,
      contentVersion: CONTENT_PACK_VERSION,
      attempts: [legacyAttempt],
      examResults: [],
      checkpointReleased: false,
    });
  });

  it.each(['IndexedDB', 'memory'])('merges v2 results and unlock status in %s while preserving an active draft', async (backend) => {
    if (backend === 'memory') vi.stubGlobal('indexedDB', undefined);

    const guessed = attempt('guessed', undefined, { mode: 'checkpoint', guessed: true });
    const backup = {
      ...exportProgressBackup(await loadAllProgress()),
      attempts: [guessed],
      examResults: [result, { ...result, correctCount: 0 }],
      checkpointReleased: true,
    };
    await saveExamDraft(draft);
    await importProgressJson(JSON.stringify(backup));
    await importProgressJson(JSON.stringify({
      ...backup,
      examResults: [{ ...result, correctCount: 0 }, { ...result, id: 'mock-2', mode: 'mock' }],
      checkpointReleased: false,
    }));
    const progress = await loadAllProgress();
    expect(progress).toMatchObject({
      attempts: [guessed],
      examDraft: draft,
      examResults: [result, { ...result, id: 'mock-2', mode: 'mock' }],
      checkpointReleased: true,
    });
    expect(JSON.parse(exportProgressJson(progress))).toMatchObject({
      schemaVersion: 2,
      attempts: [guessed],
      examResults: progress.examResults,
      checkpointReleased: true,
    });
  });

  it.each(['IndexedDB', 'memory'])('finalizes concurrently and ignores stale retries in %s', async (backend) => {
    if (backend === 'memory') vi.stubGlobal('indexedDB', undefined);

    await saveExamDraft(draft);
    expect((await loadAllProgress()).examDraft).toEqual(draft);
    const answered = attempt(draft.attemptIds['question-1'], undefined, { mode: 'checkpoint', guessed: false });
    const state = scheduleTaskReview(undefined, answered.taskId, 'good', now);
    const recorded = { ...result, id: examResultId(draft) };
    const completion = {
      expected: draft,
      baseRevision: 0,
      build: () => ({ attempts: [answered], fsrsUpdates: [state], result }),
    };
    const outcomes = await Promise.all([finalizeExamSession(completion), finalizeExamSession(completion)]);
    expect(outcomes.map(({ status }) => status).sort()).toEqual(['already-committed', 'committed']);
    for (const outcome of outcomes) {
      expect(outcome).toMatchObject({ result: recorded });
      expect(outcome.progress).toMatchObject({
        attempts: [answered],
        fsrsByTask: { [state.taskId]: state },
        examDraft: null,
        examResults: [recorded],
        checkpointReleased: true,
      });
    }

    const nextDraft: ExamDraft = { ...draft, mode: 'mock', answers: {} };
    const nextReview = scheduleTaskReview(state, state.taskId, 'again', tomorrow);
    await saveExamDraft(nextDraft);
    await saveTaskFsrs(nextReview);
    const retried = await finalizeExamSession(completion);
    expect(retried).toMatchObject({ status: 'already-committed', result: recorded });
    expect(retried.progress).toMatchObject({
      examDraft: nextDraft,
      fsrsByTask: { [state.taskId]: nextReview },
      examResults: [recorded],
    });
    await saveExamDraft(null);
    expect((await loadAllProgress()).examDraft).toBeNull();
  });

  it('rolls back earlier IndexedDB writes if finalizing an exam fails partway through', async () => {
    await saveExamDraft(draft);
    const previous = await loadAllProgress();
    const answered = attempt(draft.attemptIds['question-1'], undefined, { mode: 'checkpoint' });
    const state = scheduleTaskReview(undefined, answered.taskId, 'good', now);
    await expect(finalizeExamSession({
      expected: draft,
      build: () => ({ attempts: [answered], fsrsUpdates: [state, { ...state, taskId: undefined! }], result }),
    })).rejects.toMatchObject({ name: 'DataError' });
    expect(await loadAllProgress()).toEqual(previous);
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
