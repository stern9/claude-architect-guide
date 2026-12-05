import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FIXED_MOCKS,
  MOCK_QUESTIONS,
  PRACTICE_QUESTIONS,
  SEALED_QUESTIONS,
  buildPracticePool,
  getQuestionById,
  type FixedMockForm,
} from '../../data';
import { SPRINT_PLAN } from '../../data/sprint-plan';
import {
  CONTENT_PACK_VERSION,
  DOMAINS,
  ProgressBackupSchema,
  type AttemptRecord,
  type ExamDraft,
  type ExamResult,
  type QuestionItem,
} from '../../types/content';
import {
  buildColdCheckpoint,
  buildExamSimulation,
  buildFinalizeArtifacts,
  examResultId,
  getFixedMockResults,
  saveExamDraft,
  buildFixedMockExam,
  buildLessonCheck,
  buildScenarioSprint,
  buildSmartQueue,
  buildTrapDrill,
  clearAllProgress,
  computeDecisionUrgency,
  computeGoNoGo,
  computeReadiness,
  computeSprintSchedule,
  createExamDraft,
  discardExamDraft,
  evaluateAnswer,
  finalizeExamSession,
  parseLocalExamTime,
  prioritizeDecision,
  updateExamDraft,
  exportProgressBackup,
  getSprintStepStatus,
  importProgressBackup,
  loadAllProgress,
  markBriefOpened,
  practicePool,
  saveSprintSettings,
  scaledStyleScore,
  scoreExamDraft,
  sprintDayNumber,
  toggleSprintStepDone,
  weakestDomains,
} from '../index';

function mockQuestion(id: string, overrides: Partial<QuestionItem> = {}): QuestionItem {
  return {
    id,
    pool: 'mock',
    taskId: '1.1',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    variant: 'standalone',
    selectCount: 1,
    scenarioBrief: 'A support agent checks whether a refund is permitted.',
    stem: 'Where should the mandatory refund check run?',
    decisiveConstraint: 'Refund limits must hold every time.',
    options: [
      { id: 'A', text: 'In a programmatic hook before the tool runs', isCorrect: true, rationale: 'Code enforces it every time.' },
      { id: 'B', text: 'In the system prompt as a firm instruction', isCorrect: false, rationale: 'Prompts have a failure rate.', trapIfWrong: 'prompt-as-guarantee' },
      { id: 'C', text: 'In a nightly audit job after refunds settle', isCorrect: false, rationale: 'Too late to prevent the refund.', trapIfWrong: 'wrong-layer-or-scope' },
      { id: 'D', text: 'In a sentiment classifier on the customer', isCorrect: false, rationale: 'Sentiment is not a policy signal.', trapIfWrong: 'uncalibrated-proxy-or-metric' },
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [{
      title: 'Exam Guide',
      url: 'https://cc.sj-cdn.net/guide.pdf',
      anchor: '1.4',
      excerpt: 'Prompts alone have a non-zero failure rate.',
      authority: 'exam-guide-v1.1',
      verifiedAt: '2026-12-01',
    }],
    ...overrides,
  };
}

function selectThree(id: string): QuestionItem {
  return mockQuestion(id, {
    selectCount: 3,
    options: [
      { id: 'A', text: 'Return isError with an error category', isCorrect: true, rationale: 'Structured error lets the agent react.' },
      { id: 'B', text: 'Include an isRetryable flag in the result', isCorrect: true, rationale: 'Tells the agent whether to retry.' },
      { id: 'C', text: 'Swallow the failure and return an empty list', isCorrect: false, rationale: 'Hides the failure as a valid empty result.', trapIfWrong: 'silent-suppression-context-loss' },
      { id: 'D', text: 'Describe the attempted action and partial results', isCorrect: true, rationale: 'Gives the coordinator context to recover.' },
      { id: 'E', text: 'Raise a JSON-RPC protocol error for business rules', isCorrect: false, rationale: 'Protocol errors are for transport issues.', trapIfWrong: 'wrong-layer-or-scope' },
    ],
  });
}

const syntheticForms: FixedMockForm[] = [
  {
    id: 'mock-a',
    title: 'Mock Exam A',
    shortTitle: 'Mock A',
    scenarios: ['customer-support-agent', 'multi-agent-research', 'code-generation-claude-code', 'structured-data-extraction'],
    questions: [
      mockQuestion('MA-T-2', { scenarioId: 'multi-agent-research' }),
      mockQuestion('MA-T-1'),
      mockQuestion('MA-T-3', { scenarioId: 'structured-data-extraction', domainId: 'prompt-engineering-structured-output', taskId: '4.3' }),
    ],
  },
  {
    id: 'mock-b',
    title: 'Mock Exam B',
    shortTitle: 'Mock B',
    scenarios: ['developer-productivity-tooling', 'claude-code-ci-cd', 'customer-support-agent', 'multi-agent-research'],
    questions: [mockQuestion('MB-T-1', { primaryTrap: 'wrong-layer-or-scope' })],
  },
];

function examResult(overrides: Partial<ExamResult> = {}): ExamResult {
  const domainBreakdown = Object.fromEntries(DOMAINS.map(({ id }) => [id, { correct: 0, total: 0 }])) as ExamResult['domainBreakdown'];
  return {
    id: 'exam-fixed-mock-2026-12-01T10:00:00.000Z',
    mode: 'fixed-mock',
    formId: 'mock-a',
    startedAt: '2026-12-01T10:00:00.000Z',
    completedAt: '2026-12-01T11:50:00.000Z',
    durationMs: 110 * 60 * 1000,
    questionIds: [],
    drawnScenarios: [],
    contentVersion: CONTENT_PACK_VERSION,
    totalQuestions: 60,
    correctCount: 52,
    answeredCount: 60,
    blankCount: 0,
    domainBreakdown,
    ...overrides,
  };
}

describe('fixed mock pool isolation', () => {
  const sources = { practice: PRACTICE_QUESTIONS, sealed: SEALED_QUESTIONS, mocks: syntheticForms };
  const mockIds = (pool: QuestionItem[]) => pool.filter(({ pool: kind }) => kind === 'mock').map(({ id }) => id);

  it('keeps every fixed mock item out of the pool until its form is submitted', () => {
    expect(mockIds(buildPracticePool(sources, {}))).toEqual([]);
    expect(mockIds(buildPracticePool(sources, { checkpointReleased: true }))).toEqual([]);
    expect(mockIds(buildPracticePool(sources, { releasedMockFormIds: ['mock-a'] })).sort())
      .toEqual(['MA-T-1', 'MA-T-2', 'MA-T-3']);
    expect(mockIds(buildPracticePool(sources, { releasedMockFormIds: ['mock-a', 'mock-b'] })))
      .toHaveLength(4);
  });

  it('never serves real fixed-mock items from daily practice, lesson checks, drills or simulations before release', () => {
    const pool = practicePool({ checkpointReleased: true });
    const realMockIds = new Set(MOCK_QUESTIONS.map(({ id }) => id));
    const served = [
      ...buildSmartQueue(pool, {}, [], 200),
      ...buildScenarioSprint(pool, ['customer-support-agent', 'multi-agent-research'], 200),
      ...buildTrapDrill(pool, 'prompt-as-guarantee', 200),
      ...buildLessonCheck(pool, '1.4', [], 10),
      ...buildExamSimulation(pool, { drawnScenarios: syntheticForms[0].scenarios }).questions,
    ];
    expect(served.length).toBeGreaterThan(0);
    expect(served.filter(({ id, pool: kind }) => kind === 'mock' || realMockIds.has(id))).toEqual([]);
    expect(pool.filter(({ pool: kind }) => kind === 'mock')).toEqual([]);
  });

  it('drops mock items from any pool that practicePool() did not authorize', () => {
    const leaked = [...PRACTICE_QUESTIONS, ...syntheticForms[0].questions];
    expect(buildTrapDrill(leaked, 'prompt-as-guarantee', 500).some(({ pool }) => pool === 'mock')).toBe(false);
    expect(buildScenarioSprint(leaked, ['customer-support-agent'], 500).some(({ pool }) => pool === 'mock')).toBe(false);
  });

  it('lets submitted forms join practice drills', () => {
    const released = practicePool({ releasedMockFormIds: FIXED_MOCKS.map(({ id }) => id) });
    expect(released.filter(({ pool }) => pool === 'mock')).toHaveLength(MOCK_QUESTIONS.length);
  });

  it('tags every real mock item with the mock pool and resolves it by id for exam drafts', () => {
    for (const question of MOCK_QUESTIONS) {
      expect(question.pool).toBe('mock');
      expect(getQuestionById(question.id)).toBe(question);
    }
  });

  it('builds a fixed mock exam grouped into the form scenario blocks', () => {
    const { drawnScenarios, questions } = buildFixedMockExam(syntheticForms[0]);
    expect(drawnScenarios).toEqual(syntheticForms[0].scenarios);
    expect(questions.map(({ id }) => id)).toEqual(['MA-T-1', 'MA-T-2', 'MA-T-3']);
  });

  it('counts only the first attempt of a fixed mock form as a readiness simulation', () => {
    const first = examResult({ correctCount: 40 });
    const retake = examResult({
      id: 'exam-fixed-mock-2026-12-03T10:00:00.000Z',
      startedAt: '2026-12-03T10:00:00.000Z',
      completedAt: '2026-12-03T11:00:00.000Z',
      correctCount: 58,
    });
    const readiness = computeReadiness([], undefined, [], [], [first, retake]);
    expect(readiness.checklist.latestSimulations.map(({ id }) => id)).toEqual([first.id]);
    expect(readiness.checklist.latestSimulationPassed).toBe(false);
  });
});

describe('select-three scoring', () => {
  const question = selectThree('MA-T-S3');

  it('requires all three keyed options and nothing else', () => {
    expect(evaluateAnswer(question, ['A', 'B', 'D']).isCorrect).toBe(true);
    expect(evaluateAnswer(question, ['D', 'A', 'B']).isCorrect).toBe(true);
    const oneWrong = evaluateAnswer(question, ['A', 'B', 'C']);
    expect(oneWrong.isCorrect).toBe(false);
    expect(oneWrong.missedCorrectIds).toEqual(['D']);
    expect(oneWrong.extraWrongIds).toEqual(['C']);
    expect(oneWrong.missedTraps).toEqual(['silent-suppression-context-loss']);
  });

  it('scores a partial pick as incomplete and incorrect in exams', () => {
    const score = scoreExamDraft([question], { [question.id]: ['A', 'B'] });
    expect(score.perQuestion[0]).toMatchObject({ isComplete: false, isCorrect: false });
    expect(score).toMatchObject({ correctCount: 0, answeredCount: 0, blankCount: 1 });
    const full = scoreExamDraft([question], { [question.id]: ['A', 'B', 'D'] });
    expect(full).toMatchObject({ correctCount: 1, answeredCount: 1, blankCount: 0 });
    expect(full.domainBreakdown['agentic-architecture']).toEqual({ correct: 1, total: 1 });
  });
});

describe('7-day sprint schedule', () => {
  const examAt = new Date(2026, 11, 10, 16, 0).toISOString();

  it('makes the exam day Day 7 and today Day 1 when six days remain', () => {
    const now = new Date(2026, 11, 4, 9, 0);
    const schedule = computeSprintSchedule({ examAt, startedAt: now.toISOString() }, now);
    expect(schedule).toMatchObject({ status: 'active', todayDay: 1, startDay: 1, compressed: false });
    expect(schedule.days.map(({ day }) => day)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(schedule.days[0].steps.map(({ id }) => id)).toEqual(SPRINT_PLAN[0].steps.map(({ id }) => id));
    expect(schedule.days[6].date.getDate()).toBe(10);
    expect(schedule.planningDeadline.toISOString()).toBe(new Date(2026, 11, 8, 16, 0).toISOString());
    expect(schedule.onvueDeadline.toISOString()).toBe(new Date(2026, 11, 10, 15, 0).toISOString());
    expect(sprintDayNumber(new Date(examAt), new Date(2026, 11, 8, 23, 0))).toBe(5);
  });

  it('compresses gracefully when started with fewer days left, keeping only must-dos on merged days', () => {
    const now = new Date(2026, 11, 7, 20, 0);
    const schedule = computeSprintSchedule({ examAt, startedAt: now.toISOString() }, now);
    expect(schedule).toMatchObject({ status: 'active', todayDay: 4, startDay: 4, compressed: true });
    expect(schedule.days.map(({ day, planDays }) => [day, planDays])).toEqual([
      [4, [1, 2]], [5, [3, 4]], [6, [5, 6]], [7, [7]],
    ]);
    const merged = schedule.days[0].steps;
    expect(merged.every(({ mustDo }) => mustDo)).toBe(true);
    expect(merged[0].id).toBe('d1-logistics');
    expect(merged.some(({ id }) => id === 'd1-mock-a')).toBe(true);
    expect(merged.some(({ id }) => id === 'd2-lessons')).toBe(true);
    expect(schedule.days[3].steps.map(({ id }) => id)).toEqual(SPRINT_PLAN[6].steps.map(({ id }) => id));
  });

  it('reports upcoming and over states', () => {
    const early = new Date(2026, 11, 1, 9, 0);
    expect(computeSprintSchedule({ examAt, startedAt: early.toISOString() }, early))
      .toMatchObject({ status: 'upcoming', todayDay: null, startDay: 1, daysUntilStart: 3 });
    const after = new Date(2026, 11, 11, 9, 0);
    expect(computeSprintSchedule({ examAt, startedAt: early.toISOString() }, after).status).toBe('over');
  });

  it('auto-completes steps from progress and accepts manual ticks', () => {
    const steps = SPRINT_PLAN.flatMap(({ steps: daySteps }) => daySteps);
    const byId = new Map(steps.map((step) => [step.id, step]));
    const empty = {
      examResults: [], checkpointTaken: false, completedBriefIds: [], openedBriefIds: [],
      completedLabIds: [], doneStepIds: [],
    };
    expect(getSprintStepStatus(byId.get('d1-mock-a')!, empty)).toEqual({ done: false, autoDone: false, canAutoComplete: true });
    expect(getSprintStepStatus(byId.get('d1-mock-a')!, { ...empty, examResults: [examResult()] }).autoDone).toBe(true);
    expect(getSprintStepStatus(byId.get('d6-mock-b')!, { ...empty, examResults: [examResult()] }).done).toBe(false);
    expect(getSprintStepStatus(byId.get('d5-checkpoint')!, { ...empty, checkpointTaken: true }).done).toBe(true);
    expect(getSprintStepStatus(byId.get('d2-lab-1')!, { ...empty, completedLabIds: ['lab-1-agent-gate'] }).done).toBe(true);
    const d2 = byId.get('d2-lessons')!;
    expect(getSprintStepStatus(d2, { ...empty, openedBriefIds: ['1.1', '1.2', '1.3'] }).done).toBe(false);
    expect(getSprintStepStatus(d2, {
      ...empty, openedBriefIds: ['1.1', '1.2', '1.3', '1.4', '1.5'], completedBriefIds: ['1.6', '1.7'],
    }).done).toBe(true);
    expect(getSprintStepStatus(byId.get('d1-setup')!, { ...empty, doneStepIds: ['d1-setup'] }))
      .toEqual({ done: true, autoDone: false, canAutoComplete: false });
  });

  it('applies the go/no-go thresholds as a heuristic', () => {
    const base = { domain1: { accuracy: 0.85, count: 20 }, labsCompleted: 4 };
    expect(computeGoNoGo({ ...base, checkpoint: null }).verdict).toBe('pending');
    expect(computeGoNoGo({ ...base, checkpoint: { correct: 26, total: 30 } }).verdict).toBe('go');
    expect(computeGoNoGo({ ...base, checkpoint: { correct: 22, total: 30 } }))
      .toMatchObject({ verdict: 'conditional', conditionalGo: true });
    expect(computeGoNoGo({ ...base, labsCompleted: 3, checkpoint: { correct: 25, total: 30 } }))
      .toMatchObject({ verdict: 'conditional', conditionalGo: false, labsMet: false });
    expect(computeGoNoGo({ ...base, domain1: { accuracy: 0.79, count: 20 }, checkpoint: { correct: 24, total: 30 } }))
      .toMatchObject({ conditionalGo: false, domain1Met: false });
    expect(computeGoNoGo({ ...base, checkpoint: { correct: 21, total: 30 } }).verdict).toBe('reschedule');
  });

  it('finds the two weakest domains and a scaled-style score', () => {
    const result = examResult({
      domainBreakdown: {
        'agentic-architecture': { correct: 14, total: 16 },
        'tool-design-mcp': { correct: 5, total: 11 },
        'claude-code-config': { correct: 10, total: 12 },
        'prompt-engineering-structured-output': { correct: 11, total: 12 },
        'context-management-reliability': { correct: 4, total: 9 },
      },
    });
    expect(weakestDomains(result).map(({ domainId }) => domainId))
      .toEqual(['context-management-reliability', 'tool-design-mcp']);
    expect(scaledStyleScore(60, 60)).toBe(1000);
    expect(scaledStyleScore(0, 60)).toBe(100);
    expect(scaledStyleScore(42, 60)).toBe(730);
  });
});

describe('sprint progress storage', () => {
  beforeEach(async () => {
    globalThis.indexedDB = new IDBFactory();
    await clearAllProgress();
  });

  it('persists sprint settings, manual ticks and opened lessons, and round-trips them through backups', async () => {
    const settings = {
      mode: 'sprint' as const,
      examAt: '2026-12-10T16:00:00.000Z',
      startedAt: '2026-12-04T09:00:00.000Z',
      updatedAt: '2026-12-04T09:00:00.000Z',
    };
    await saveSprintSettings(settings);
    expect(await toggleSprintStepDone('d1-setup')).toBe(true);
    expect(await markBriefOpened('1.1')).toBe(true);
    expect(await markBriefOpened('1.1')).toBe(false);
    const stored = await loadAllProgress();
    expect(stored).toMatchObject({ sprint: settings, sprintDoneStepIds: ['d1-setup'], openedBriefIds: ['1.1'] });

    const backup = exportProgressBackup(stored);
    expect(ProgressBackupSchema.parse(JSON.parse(JSON.stringify(backup)))).toMatchObject({ sprint: settings });
    await clearAllProgress();
    expect((await loadAllProgress()).sprint).toBeNull();
    await importProgressBackup(JSON.stringify(backup));
    expect(await loadAllProgress()).toMatchObject({ sprint: settings, sprintDoneStepIds: ['d1-setup'], openedBriefIds: ['1.1'] });
  });

  it('imports older backups without sprint fields and keeps the newer local sprint setting', async () => {
    const local = {
      mode: 'standard' as const,
      startedAt: '2026-12-04T09:00:00.000Z',
      updatedAt: '2026-12-05T09:00:00.000Z',
    };
    await saveSprintSettings(local);
    const legacy = {
      schemaVersion: 2,
      exportedAt: '2026-12-01T00:00:00.000Z',
      contentVersion: CONTENT_PACK_VERSION,
      attempts: [],
      fsrsByTask: {},
      completedBriefIds: [],
      completedLabIds: [],
      flaggedQuestionIds: [],
      examResults: [examResult({ mode: 'mock', formId: undefined })],
    };
    await importProgressBackup(JSON.stringify(legacy));
    expect((await loadAllProgress()).sprint).toEqual(local);
    await importProgressBackup(JSON.stringify({
      ...legacy,
      sprint: { ...local, mode: 'sprint', examAt: '2026-12-12T16:00:00.000Z', updatedAt: '2026-12-04T10:00:00.000Z' },
    }));
    expect((await loadAllProgress()).sprint).toEqual(local);
  });
});

describe('go/no-go placement against the 48-hour planning deadline', () => {
  const stepIds = (day: { steps: { id: string }[] } | undefined) => day?.steps.map(({ id }) => id) ?? [];
  const hostOf = (schedule: ReturnType<typeof computeSprintSchedule>) =>
    schedule.days.find(({ steps }) => steps.some(({ id }) => id === 'd5-checkpoint'));
  const decisionCutoff = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 14);

  it('keeps the checkpoint and go/no-go on Day 5 of a full week for an afternoon exam', () => {
    const examAt = new Date(2026, 11, 10, 16, 0);
    const now = new Date(2026, 11, 4, 9, 0);
    const schedule = computeSprintSchedule({ examAt: examAt.toISOString(), startedAt: now.toISOString() }, now);
    expect(schedule).toMatchObject({ decisionDay: 5, decisionBeforeDeadline: true });
    const day5 = schedule.days.find(({ day }) => day === 5)!;
    expect(stepIds(day5).slice(-2)).toEqual(['d5-checkpoint', 'd5-go-no-go']);
    expect(decisionCutoff(day5.date).getTime()).toBeLessThanOrEqual(schedule.planningDeadline.getTime());
  });

  it('moves the checkpoint and go/no-go to Day 4, after that day\'s own steps, for a morning exam', () => {
    const examAt = new Date(2026, 11, 10, 9, 0);
    const now = new Date(2026, 11, 4, 9, 0);
    const schedule = computeSprintSchedule({ examAt: examAt.toISOString(), startedAt: now.toISOString() }, now);
    expect(schedule).toMatchObject({ decisionDay: 4, decisionBeforeDeadline: true });
    const day4 = schedule.days.find(({ day }) => day === 4)!;
    expect(stepIds(day4).slice(-2)).toEqual(['d5-checkpoint', 'd5-go-no-go']);
    expect(day4.theme).toMatch(/\+ Go\/No-go$/);
    const day5 = schedule.days.find(({ day }) => day === 5)!;
    expect(stepIds(day5)).toEqual(['d5-lessons', 'd5-lab-3']);
  });

  it.each([
    // [days left at setup, exam hour, start day, decision day, decided before the deadline]
    [7, 9, 1, 4, true],
    [7, 21, 1, 5, true],
    [4, 9, 3, 4, true],
    [4, 21, 3, 5, true],
    [3, 9, 4, 4, true],
    [3, 21, 4, 5, true],
    [2, 9, 5, 5, false],
    [2, 21, 5, 5, true],
    [1, 9, 6, 6, false],
    [1, 21, 6, 6, false],
  ] as const)('starting with %i days left, %i:00 exam: start Day %i, decision Day %i, before deadline %s', (left, hour, startDay, decisionDay, before) => {
    const examAt = new Date(2026, 11, 10, hour, 0);
    const startedAt = new Date(2026, 11, 10 - left, 12, 0);
    const schedule = computeSprintSchedule(
      { examAt: examAt.toISOString(), startedAt: startedAt.toISOString() },
      startedAt,
    );
    expect(schedule).toMatchObject({ startDay, decisionDay, decisionBeforeDeadline: before });
    const host = hostOf(schedule)!;
    expect(host.day).toBe(decisionDay);
    expect(stepIds(host)).toContain('d5-go-no-go');
    expect(schedule.days.flatMap(stepIds).filter((id) => id === 'd5-checkpoint')).toHaveLength(1);
    if (before) expect(decisionCutoff(host.date).getTime()).toBeLessThanOrEqual(schedule.planningDeadline.getTime());
  });

  it('handles the reviewer case: a 09:00 exam with setup three days out decides on the setup day', () => {
    const examAt = new Date(2027, 2, 16, 9, 0);
    const startedAt = new Date(2027, 2, 13, 18, 0);
    const schedule = computeSprintSchedule({ examAt: examAt.toISOString(), startedAt: startedAt.toISOString() }, startedAt);
    expect(schedule).toMatchObject({ startDay: 4, decisionDay: 4, decisionBeforeDeadline: true });
    expect(hostOf(schedule)!.date.getDate()).toBe(13);
    expect(schedule.planningDeadline.getTime()).toBe(new Date(2027, 2, 14, 9, 0).getTime());
  });

  it('distinguishes a morning exam (window already closed) from an evening exam (window still open) on a late start', () => {
    const setup = new Date(2026, 11, 8, 10, 0);
    const morning = computeSprintSchedule(
      { examAt: new Date(2026, 11, 10, 9, 0).toISOString(), startedAt: setup.toISOString() }, setup,
    );
    const evening = computeSprintSchedule(
      { examAt: new Date(2026, 11, 10, 21, 0).toISOString(), startedAt: setup.toISOString() }, setup,
    );
    expect(morning).toMatchObject({ startDay: 5, decisionDay: 5, decisionBeforeDeadline: false });
    // 21:00 exam: the planning deadline is 21:00 on Day 5, so the call can still be made that day.
    expect(evening).toMatchObject({ startDay: 5, decisionDay: 5, decisionBeforeDeadline: true });
    expect(setup.getTime() >= morning.planningDeadline.getTime()).toBe(true);
    expect(setup.getTime() < evening.planningDeadline.getTime()).toBe(true);
    expect(evening.onvueDeadline.getTime()).toBe(new Date(2026, 11, 10, 20, 0).getTime());
  });

  it('has no decision day when set up on exam day', () => {
    const now = new Date(2026, 11, 10, 7, 0);
    const schedule = computeSprintSchedule({ examAt: new Date(2026, 11, 10, 16, 0).toISOString(), startedAt: now.toISOString() }, now);
    expect(schedule).toMatchObject({ startDay: 7, decisionDay: null, decisionBeforeDeadline: false });
  });
});

describe('late-setup urgency from the actual planning deadline', () => {
  const notDone = () => false;
  const setupAt = (examAt: Date, startedAt: Date) =>
    computeSprintSchedule({ examAt: examAt.toISOString(), startedAt: startedAt.toISOString() }, startedAt);

  it('Astra 15:00 case: the deadline passed an hour ago, so the banner shows and the decision is promoted', () => {
    const examAt = new Date(2027, 2, 16, 14, 0);
    const now = new Date(2027, 2, 14, 15, 0);
    const schedule = setupAt(examAt, now);
    // The 14:00 rule still picks the setup day as the decision day...
    expect(schedule).toMatchObject({ decisionDay: 5, decisionBeforeDeadline: true });
    // ...but urgency uses the real deadline.
    const urgency = computeDecisionUrgency(schedule, now, notDone)!;
    expect(urgency).toMatchObject({ urgent: true, passed: true });
    expect(urgency.msLeft).toBe(-60 * 60_000);
    const promoted = prioritizeDecision(schedule, urgency, notDone);
    const host = promoted.days.find(({ day }) => day === 5)!;
    // Past the deadline no lab goes first: decide straight away (OnVUE is still open).
    expect(host.steps.slice(0, 2).map(({ id }) => id)).toEqual(['d5-checkpoint', 'd5-go-no-go']);
  });

  it('Astra 13:55 case: five minutes left against hours of listed steps is urgent', () => {
    const examAt = new Date(2027, 2, 16, 14, 0);
    const now = new Date(2027, 2, 14, 13, 55);
    const schedule = setupAt(examAt, now);
    const urgency = computeDecisionUrgency(schedule, now, notDone)!;
    expect(urgency).toMatchObject({ urgent: true, passed: false, msLeft: 5 * 60_000 });
    const host = schedule.days.find(({ day }) => day === schedule.decisionDay)!;
    const listed = host.steps.reduce((sum, step) => sum + step.minutes, 0);
    expect(urgency.minutesNeeded).toBe(listed);
    expect(urgency.minutesNeeded).toBeGreaterThan(5 + 70);
    const promoted = prioritizeDecision(schedule, urgency, notDone).days.find(({ day }) => day === host.day)!;
    // Lab 3 doesn't fit in 5 minutes, so the decision goes first.
    expect(promoted.steps.slice(0, 2).map(({ id }) => id)).toEqual(['d5-checkpoint', 'd5-go-no-go']);
    expect(promoted.steps).toHaveLength(host.steps.length);
  });

  it('is not urgent in an ordinary full week, and the order is unchanged', () => {
    const examAt = new Date(2026, 11, 10, 16, 0);
    const now = new Date(2026, 11, 4, 9, 0);
    const schedule = setupAt(examAt, now);
    const urgency = computeDecisionUrgency(schedule, now, notDone)!;
    expect(urgency.urgent).toBe(false);
    expect(prioritizeDecision(schedule, urgency, notDone)).toBe(schedule);
  });

  it('puts an unfinished lab before the promoted decision when both still fit before the deadline', () => {
    const examAt = new Date(2026, 11, 10, 21, 0);
    const now = new Date(2026, 11, 8, 12, 0);
    const schedule = setupAt(examAt, now);
    const urgency = computeDecisionUrgency(schedule, now, notDone)!;
    expect(urgency).toMatchObject({ urgent: true, passed: false });
    const host = prioritizeDecision(schedule, urgency, notDone).days.find(({ day }) => day === schedule.decisionDay)!;
    const ids = host.steps.map(({ id }) => id);
    const firstDecision = ids.indexOf('d5-checkpoint');
    expect(ids.slice(0, firstDecision).every((id) => /lab/.test(id))).toBe(true);
    expect(ids.indexOf('d5-lab-3')).toBeLessThan(firstDecision);
    expect(ids[firstDecision + 1]).toBe('d5-go-no-go');
  });

  it('returns null once the decision steps are done', () => {
    const examAt = new Date(2027, 2, 16, 14, 0);
    const now = new Date(2027, 2, 14, 15, 0);
    const schedule = setupAt(examAt, now);
    expect(computeDecisionUrgency(schedule, now, (step) => step.decision === true)).toBeNull();
  });

  it('shows a 22–25 result as pending while labs are outstanding', () => {
    const domain1 = { accuracy: 0.9, count: 20 };
    expect(computeGoNoGo({ checkpoint: { correct: 24, total: 30 }, domain1, labsCompleted: 3 }))
      .toMatchObject({ verdict: 'conditional', labsPending: true, conditionalGo: false });
    expect(computeGoNoGo({ checkpoint: { correct: 24, total: 30 }, domain1, labsCompleted: 4 }))
      .toMatchObject({ verdict: 'conditional', labsPending: false, conditionalGo: true });
    expect(computeGoNoGo({ checkpoint: { correct: 27, total: 30 }, domain1, labsCompleted: 0 }).labsPending).toBe(false);
  });
});

describe('setup time validation across daylight-saving changes', () => {
  const proc = (globalThis as unknown as { process: { env: Record<string, string | undefined> } }).process;
  let previousTz: string | undefined;
  beforeAll(() => {
    previousTz = proc.env.TZ;
    proc.env.TZ = 'America/New_York';
  });
  afterAll(() => {
    if (previousTz === undefined) delete proc.env.TZ;
    else proc.env.TZ = previousTz;
  });

  it('rejects a time skipped by spring-forward', () => {
    expect(parseLocalExamTime('2027-03-14', '02:30')).toEqual({ status: 'nonexistent' });
    expect(parseLocalExamTime('2027-03-14', '03:30').status).toBe('ok');
  });

  it('flags a fall-back time that happens twice and keeps the first occurrence', () => {
    const result = parseLocalExamTime('2027-11-07', '01:30');
    expect(result.status).toBe('ambiguous');
    if (result.status !== 'ambiguous') return;
    expect(result.later.getTime() - result.date.getTime()).toBe(60 * 60 * 1000);
    expect(result.date.toISOString()).toBe('2027-11-07T05:30:00.000Z');
  });

  it('accepts ordinary times and rejects malformed input', () => {
    expect(parseLocalExamTime('2027-06-01', '16:00')).toMatchObject({ status: 'ok' });
    expect(parseLocalExamTime('2027-02-30', '16:00')).toEqual({ status: 'invalid' });
    expect(parseLocalExamTime('', '16:00')).toEqual({ status: 'invalid' });
  });
});

describe('deterministic readiness order for exam answers', () => {
  it('picks the same last-50 window however storage returns attempts that share a timestamp', () => {
    const completedAt = '2026-12-05T12:00:00.000Z';
    const questionIds = Array.from({ length: 60 }, (_, index) => `det-q-${String(index + 1).padStart(2, '0')}`);
    const attempts: AttemptRecord[] = questionIds.map((questionId, index) => ({
      id: `att-${(index * 37) % 60}`,
      questionId,
      taskId: '1.1',
      domainId: 'agentic-architecture',
      scenarioId: 'customer-support-agent',
      selectedOptionIds: ['A'],
      correctOptionIds: ['A'],
      isCorrect: index % 3 !== 0,
      missedTraps: [],
      elapsedMs: 1000,
      mode: 'fixed-mock',
      contentVersion: CONTENT_PACK_VERSION,
      timestamp: completedAt,
    }));
    const result = examResult({ completedAt, questionIds });
    const windowIds = (input: AttemptRecord[]) =>
      computeReadiness(input, undefined, [], [], [result]).last50FirstExposures.attempts.map(({ questionId }) => questionId);
    const forward = windowIds(attempts);
    expect(forward).toHaveLength(50);
    // Later questions in the exam count as more recent: the first ten drop out.
    expect(forward).toEqual([...questionIds].reverse().slice(0, 50));
    expect(windowIds([...attempts].reverse())).toEqual(forward);
    const shuffled = [...attempts].sort((a, b) => a.id.localeCompare(b.id));
    expect(windowIds(shuffled)).toEqual(forward);
  });
});

describe('exam draft slot safety (two tabs holding stale snapshots)', () => {
  beforeEach(async () => {
    globalThis.indexedDB = new IDBFactory();
    await clearAllProgress();
  });

  const realMockA = FIXED_MOCKS.find(({ id }) => id === 'mock-a')!;
  const correctAnswers = (questions: readonly QuestionItem[]) =>
    Object.fromEntries(questions.map((q) => [q.id, q.options.filter((o) => o.isCorrect).map((o) => o.id)]));

  const makeDraft = (overrides: Partial<ExamDraft> = {}): ExamDraft => ({
    mode: 'fixed-mock',
    formId: 'mock-a',
    startedAt: '2026-12-04T10:00:00.000Z',
    deadlineAt: '2099-12-04T12:00:00.000Z',
    questionIds: ['MA-T-1', 'MA-T-2'],
    drawnScenarios: ['customer-support-agent'],
    contentVersion: CONTENT_PACK_VERSION,
    answers: {},
    flags: [],
    position: 0,
    attemptIds: { 'MA-T-1': 'att-1', 'MA-T-2': 'att-2' },
    ...overrides,
  });
  const mockADraft = (overrides: Partial<ExamDraft> = {}) => {
    const { questions, drawnScenarios } = buildFixedMockExam(realMockA);
    return makeDraft({
      questionIds: questions.map(({ id }) => id),
      drawnScenarios,
      attemptIds: Object.fromEntries(questions.map(({ id }) => [id, `att-${id}`])),
      ...overrides,
    });
  };
  const checkpointDraft = (startedAt: string): ExamDraft => {
    const { questions, drawnScenarios } = buildColdCheckpoint(SEALED_QUESTIONS);
    return makeDraft({
      mode: 'checkpoint',
      formId: undefined,
      startedAt,
      questionIds: questions.map(({ id }) => id),
      drawnScenarios,
      attemptIds: Object.fromEntries(questions.map(({ id }) => [id, `att-${startedAt}-${id}`])),
    });
  };
  const finalize = (draft: ExamDraft, baseRevision?: number) =>
    finalizeExamSession({ expected: draft, baseRevision, build: buildFinalizeArtifacts });

  it.each(['IndexedDB', 'memory'])('does not let a stale tab overwrite or clear another tab\'s exam (%s)', async (backend) => {
    if (backend === 'memory') vi.stubGlobal('indexedDB', undefined);
    try {
      const tabA = makeDraft();
      const tabB = makeDraft({ formId: 'mock-b', startedAt: '2026-12-04T10:01:00.000Z' });
      const created = await createExamDraft(tabA);
      expect(created).toMatchObject({ created: true, draft: { ...tabA, revision: 0 } });
      // Tab B still thinks the slot is empty.
      const second = await createExamDraft(tabB);
      expect(second).toMatchObject({ created: false, reason: 'occupied' });
      expect(second.progress.examDraft).toEqual({ ...tabA, revision: 0 });
      // Tab B's edits and discard are refused because the stored sitting is A's.
      expect(await updateExamDraft({ ...tabB, answers: { 'MA-T-1': ['A'] } })).toMatchObject({ saved: false });
      await discardExamDraft({ expected: { mode: 'mock', startedAt: tabB.startedAt } });
      expect((await loadAllProgress()).examDraft).toEqual({ ...tabA, revision: 0 });
      // Tab A keeps saving normally, each save based on the last confirmed revision.
      expect(await updateExamDraft({ ...tabA, revision: 0, answers: { 'MA-T-1': ['A'] }, position: 1 }))
        .toEqual({ saved: true, revision: 1 });
      expect(await updateExamDraft({ ...tabA, revision: 1, position: 0 })).toEqual({ saved: true, revision: 2 });
      expect((await loadAllProgress()).examDraft).toMatchObject({ position: 0, revision: 2 });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it.each(['IndexedDB', 'memory'])('Astra blocker 2 (%s): a stale blank copy of the same fixed mock cannot overwrite or score away saved answers', async (backend) => {
    if (backend === 'memory') vi.stubGlobal('indexedDB', undefined);
    try {
      const draft = mockADraft();
      const { draft: stored } = await createExamDraft(draft) as { draft: ExamDraft };
      // Both tabs loaded revision 0. Tab A saves all 60 correct answers.
      const tabA = { ...stored, answers: correctAnswers(realMockA.questions) };
      expect(await updateExamDraft(tabA)).toEqual({ saved: true, revision: 1 });
      // Tab B's older blank snapshot can't overwrite them...
      const tabB = structuredClone(stored);
      const staleSave = await updateExamDraft({ ...tabB, position: 3 });
      expect(staleSave.saved).toBe(false);
      // ...and its submit (based on revision 0) is refused without writing anything.
      const staleSubmit = await finalize(tabB, 0);
      expect(staleSubmit.status).toBe('stale');
      expect(staleSubmit.progress.examResults).toEqual([]);
      expect(staleSubmit.progress.attempts).toEqual([]);
      expect(staleSubmit.progress.examDraft).toMatchObject({ revision: 1 });
      // Tab A submits at its confirmed revision: storage scores ITS OWN copy (60/60).
      const submitted = await finalize(tabA, 1);
      expect(submitted).toMatchObject({ status: 'committed', result: { correctCount: 60, totalQuestions: 60 } });
      // Every retry (either tab) returns the persisted 60/60, never a locally computed score.
      const retryB = await finalize(tabB, 0);
      expect(retryB).toMatchObject({ status: 'already-committed', result: { correctCount: 60 } });
      expect(retryB.progress.examResults).toHaveLength(1);
      expect(retryB.progress.attempts).toHaveLength(60);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('Astra blocker 2: background deadline expiry in an idle tab scores the stored answers, not its blank snapshot', async () => {
    const draft = mockADraft({ deadlineAt: '2026-12-04T12:00:00.000Z' });
    const { draft: stored } = await createExamDraft(draft) as { draft: ExamDraft };
    expect((await updateExamDraft({ ...stored, answers: correctAnswers(realMockA.questions) })).saved).toBe(true);
    // The idle tab's timer fires with its blank revision-0 copy; expiry has no revision check
    // because storage scores its own authoritative draft.
    const idle = structuredClone(stored);
    const expired = await finalize(idle);
    expect(expired).toMatchObject({ status: 'committed', result: { correctCount: 60 } });
  });

  it.each(['IndexedDB', 'memory'])('Astra blocker 1 (%s): a stale tab cannot start a second Cold Checkpoint after a submission or a discard', async (backend) => {
    if (backend === 'memory') vi.stubGlobal('indexedDB', undefined);
    try {
      // Submission in tab A (0/30).
      const a = checkpointDraft('2026-12-04T10:00:00.000Z');
      await createExamDraft(a);
      expect(await finalize(a, 0)).toMatchObject({ status: 'committed', result: { correctCount: 0 } });
      // Tab B still shows an enabled Start control and an empty slot.
      const b = checkpointDraft('2026-12-04T11:30:00.000Z');
      const refused = await createExamDraft(b);
      expect(refused).toMatchObject({ created: false, reason: 'checkpoint-spent' });
      expect(refused.progress.examDraft).toBeNull();
      expect(refused.progress.checkpointReleased).toBe(true);

      // Discard in tab A, then a stale start in tab B.
      await clearAllProgress();
      await createExamDraft(a);
      const discarded = await discardExamDraft({ releaseCheckpoint: true, expected: a });
      expect(discarded).toMatchObject({ examDraft: null, checkpointReleased: true });
      expect(await createExamDraft(b)).toMatchObject({ created: false, reason: 'checkpoint-spent' });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('Astra blocker 1: checkpoint summaries use the first sitting even if a duplicate exists', () => {
    const first = examResult({
      id: 'exam-checkpoint-1', mode: 'checkpoint', formId: undefined, totalQuestions: 30, correctCount: 0,
      startedAt: '2026-12-04T10:00:00.000Z', completedAt: '2026-12-04T11:00:00.000Z',
    });
    const duplicate = examResult({
      id: 'exam-checkpoint-2', mode: 'checkpoint', formId: undefined, totalQuestions: 30, correctCount: 30,
      startedAt: '2026-12-04T11:30:00.000Z', completedAt: '2026-12-04T12:00:00.000Z',
    });
    for (const results of [[first, duplicate], [duplicate, first]]) {
      const { checkpointSummary } = computeReadiness([], undefined, [], [], results);
      expect(checkpointSummary).toMatchObject({ completed: true, correct: 0, band: 'not-yet' });
    }
  });

  it.each(['IndexedDB', 'memory'])('stale first submission of a different, discarded sitting writes nothing (%s)', async (backend) => {
    if (backend === 'memory') vi.stubGlobal('indexedDB', undefined);
    try {
      const discardedSim = makeDraft({ mode: 'mock', formId: undefined, questionIds: realMockA.questions.slice(0, 5).map(({ id }) => id) });
      await createExamDraft(discardedSim);
      await discardExamDraft({ expected: discardedSim });
      const newer = makeDraft({ mode: 'mock', formId: undefined, startedAt: '2026-12-04T13:00:00.000Z' });
      await createExamDraft(newer);
      const stale = await finalize(discardedSim);
      expect(stale.status).toBe('stale');
      expect(stale.progress).toMatchObject({ examResults: [], attempts: [], fsrsByTask: {} });
      expect(stale.progress.examDraft).toMatchObject({ startedAt: newer.startedAt });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('a retry of a committed sitting leaves a newer draft in place', async () => {
    const old = makeDraft({ mode: 'mock', formId: undefined, questionIds: [realMockA.questions[0].id] });
    await createExamDraft(old);
    expect((await finalize(old, 0)).progress.examDraft).toBeNull();
    const newer = makeDraft({ startedAt: '2026-12-04T13:00:00.000Z' });
    expect((await createExamDraft(newer)).created).toBe(true);
    const retried = await finalize(old, 0);
    expect(retried.status).toBe('already-committed');
    expect(retried.progress.examDraft).toMatchObject({ startedAt: newer.startedAt });
    expect(retried.progress.examResults.map(({ id }) => id)).toEqual([examResultId(old)]);
  });

  it.each(['IndexedDB', 'memory'])('a restored backup holding the open sitting\'s result clears that stuck draft, but keeps a different one (%s)', async (backend) => {
    if (backend === 'memory') vi.stubGlobal('indexedDB', undefined);
    try {
      const draft = mockADraft();
      await createExamDraft(draft);
      const backupResult = examResult({ id: examResultId(draft), startedAt: draft.startedAt, correctCount: 40 });
      const backup = { ...exportProgressBackup(await loadAllProgress()), examResults: [backupResult] };
      await importProgressBackup(JSON.stringify(backup));
      const afterImport = await loadAllProgress();
      expect(afterImport.examDraft).toBeNull();
      expect(afterImport.examResults).toEqual([backupResult]);
      // A different exam can start now.
      const next = makeDraft({ formId: 'mock-b', startedAt: '2026-12-05T10:00:00.000Z' });
      expect((await createExamDraft(next)).created).toBe(true);
      // Importing again keeps the different, newer draft.
      await importProgressBackup(JSON.stringify(backup));
      expect((await loadAllProgress()).examDraft).toMatchObject({ formId: 'mock-b' });
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('end and submit of a sitting already committed (e.g. via backup before the import fix) returns the saved score and clears the slot', async () => {
    const draft = mockADraft();
    await createExamDraft(draft);
    const saved = examResult({ id: examResultId(draft), startedAt: draft.startedAt, correctCount: 40 });
    // Simulate the old import path: result present, draft still in the slot.
    const progress = await loadAllProgress();
    await clearAllProgress();
    await importProgressBackup(JSON.stringify({ ...exportProgressBackup(progress), examResults: [saved] }));
    await createExamDraft(draft);
    const outcome = await finalize(draft, 0);
    expect(outcome).toMatchObject({ status: 'already-committed', result: { correctCount: 40 } });
    expect(outcome.progress.examDraft).toBeNull();
  });

  it('a previous-version fixed draft with one retired question is recorded as unscored: the first sitting stays spent', async () => {
    const draft = mockADraft({ contentVersion: 'older-pack' });
    const ids = [...draft.questionIds];
    ids[7] = 'MA-RETIRED-99';
    const answers = correctAnswers(realMockA.questions);
    const partial = { ...draft, questionIds: ids, answers };
    await saveExamDraft(partial);
    const outcome = await finalize(partial);
    expect(outcome.status).toBe('committed');
    if (outcome.status !== 'committed') return;
    expect(outcome.result).toMatchObject({ unscored: true, totalQuestions: 60, formId: 'mock-a' });
    expect(outcome.progress.examDraft).toBeNull();
    // No FSRS changes; real answers to surviving questions are kept as seen.
    expect(outcome.progress.fsrsByTask).toEqual({});
    expect(outcome.progress.attempts).toHaveLength(59);
    // It's the form's first sitting, it never counts as a simulation, and a later sitting is a retake.
    const results = outcome.progress.examResults;
    expect(getFixedMockResults(results, 'mock-a').first?.unscored).toBe(true);
    const retake = examResult({ id: 'exam-fixed-mock-later', startedAt: '2026-12-05T10:00:00.000Z', completedAt: '2026-12-05T12:00:00.000Z', correctCount: 60 });
    const readiness = computeReadiness([], undefined, [], [], [...results, retake]);
    expect(readiness.checklist.latestSimulations).toEqual([]);
  });

  it('never discards a started fixed mock: it can only be ended and submitted, and only that first sitting counts', async () => {
    const startedMs = Date.now() - 60_000;
    const draft = makeDraft({
      startedAt: new Date(startedMs).toISOString(),
      deadlineAt: new Date(startedMs + 120 * 60_000).toISOString(),
      questionIds: realMockA.questions.map(({ id }) => id),
      answers: { [realMockA.questions[0].id]: correctAnswers(realMockA.questions)[realMockA.questions[0].id] } });
    await createExamDraft(draft);
    // The old "Discard draft" path: refused, the sitting stays open.
    expect((await discardExamDraft({ expected: draft })).examDraft).toMatchObject({ startedAt: draft.startedAt });
    expect((await discardExamDraft()).examDraft).toMatchObject({ startedAt: draft.startedAt });
    // "End and submit": saved answers are scored, blanks count as wrong.
    const finalized = await finalize(draft, 0);
    expect(finalized).toMatchObject({ status: 'committed', result: { correctCount: 1, answeredCount: 1, blankCount: 59 } });
    expect(finalized.progress.examDraft).toBeNull();
    if (finalized.status !== 'committed') return;
    // A later full-score sitting of the same form is a retake and does not count for readiness.
    const first = finalized.result;
    const retake = examResult({ id: 'exam-fixed-mock-retake', startedAt: '2099-12-04T11:00:00.000Z', completedAt: '2099-12-04T12:00:00.000Z', correctCount: 60 });
    const readiness = computeReadiness([], undefined, [], [], [first, retake]);
    expect(readiness.checklist.latestSimulations.map(({ id }) => id)).toEqual([first.id]);
    expect(readiness.checklist.latestSimulationPassed).toBe(false);
  });
});
