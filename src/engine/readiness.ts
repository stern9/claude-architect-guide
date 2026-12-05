import { ALL_TASK_BRIEFS, PRACTICE_QUESTIONS, getQuestionById } from '../data';
import {
  DOMAINS, SCENARIOS, TRAP_LABELS, getQuestionFamilyId,
  type AttemptRecord, type DomainId, type ExamResult, type QuestionItem, type ScenarioId, type TrapCategory,
} from '../types/content';

const EXAM_QUESTIONS = 60;
const EXAM_TIME_MS = 120 * 60 * 1000;
const EXAM_PASS_COUNT = 51;
const CHECKPOINT_QUESTIONS = 30;
const FIRST_EXPOSURE_TARGET = 50;
const FIRST_EXPOSURE_PASS_COUNT = 40;
const RETENTION_GAP_MS = 3 * 24 * 60 * 60 * 1000;
const DIAGNOSTIC_MIN_ATTEMPTS = 8;
const EXAM_TASK_IDS = ALL_TASK_BRIEFS.map(({ id }) => id);

export type ReadinessStatus = 'building' | 'progressing' | 'exam-ready';
export type ReadinessTier = 'ready-cold' | 'ready-retained' | 'building';

/** Accuracy and coverage use ratios from zero to one. */
export interface AccuracyStats {
  unseenAccuracy: number;
  unseenAttemptCount: number;
  totalAccuracy: number;
  attemptCount: number;
}

export interface CoverageStats {
  coveredTasks: number;
  totalTasks: number;
  coverage: number;
}

export interface ScenarioDraw {
  scenarioIds: ScenarioId[];
  unseenAttemptCount: number;
  untestedScenarioIds: ScenarioId[];
  accuracy: number | null;
  hasEnoughEvidence: boolean;
}

export interface MissFingerprintEntry {
  trap: TrapCategory;
  count: number;
  /** Percentage of incorrect attempts tagged with this trap, on a scale of 0 to 100. */
  percentage: number;
}

export interface DiagnosticStats extends AccuracyStats {
  hasEnoughEvidence: boolean;
}

export interface FirstExposureWindow {
  attempts: AttemptRecord[];
  count: number;
  correct: number;
  accuracy: number;
}

export interface ReadinessChecklist {
  allTasksAttempted: boolean;
  attemptedTaskCount: number;
  requiredTaskCount: number;
  latestSimulationPassed: boolean;
  latestSimulations: ExamResult[];
  requiredSimulationCorrect: number;
  firstExposureTargetMet: boolean;
  requiredFirstExposureCount: number;
  requiredFirstExposureCorrect: number;
  twoLatestSimulationsPassed: boolean;
  simulationsSpaced: boolean;
  simulationGapMs: number | null;
  requiredSimulationGapMs: number;
}

export interface CheckpointSummary {
  completed: boolean;
  correct: number;
  total: number;
  band: 'strong' | 'inconclusive' | 'not-yet' | null;
}

export interface ReadinessSummary extends AccuracyStats, CoverageStats {
  status: ReadinessStatus;
  readinessTier: ReadinessTier;
  checklist: ReadinessChecklist;
  last50FirstExposures: FirstExposureWindow;
  checkpointSummary: CheckpointSummary;
  domainStats: Record<DomainId, DiagnosticStats & CoverageStats>;
  scenarioStats: Record<ScenarioId, DiagnosticStats>;
  byDomain: ReadinessSummary['domainStats'];
  byScenario: ReadinessSummary['scenarioStats'];
  minDomainAccuracy: number;
  draws: ScenarioDraw[];
  allDraws: number;
  testedDraws: number;
  worstDraw: ScenarioDraw | null;
  missFingerprint: MissFingerprintEntry[];
  pacing: { medianMs: number; meanMs: number; targetMs: number; simulationCount: number };
  completedBriefCount: number;
  completedLabCount: number;
}

function ratio(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : numerator / denominator;
}

function accuracy(attempts: AttemptRecord[]): number {
  return ratio(attempts.filter(({ isCorrect }) => isCorrect).length, attempts.length);
}

function accuracyStats(attempts: AttemptRecord[], unseen: AttemptRecord[]): DiagnosticStats {
  return {
    unseenAccuracy: accuracy(unseen),
    unseenAttemptCount: unseen.length,
    totalAccuracy: accuracy(attempts),
    attemptCount: attempts.length,
    hasEnoughEvidence: unseen.length >= DIAGNOSTIC_MIN_ATTEMPTS,
  };
}

function coverageStats(taskIds: string[], attempted: Set<string>): CoverageStats {
  const coveredTasks = taskIds.filter((taskId) => attempted.has(taskId)).length;
  return { coveredTasks, totalTasks: taskIds.length, coverage: ratio(coveredTasks, taskIds.length) };
}

function scenarioDraws(unseen: AttemptRecord[]): ScenarioDraw[] {
  const scenarioIds = SCENARIOS.map(({ id }) => id);
  const counts = new Map<ScenarioId, number>();
  for (const { scenarioId } of unseen) counts.set(scenarioId, (counts.get(scenarioId) ?? 0) + 1);
  // Every pair of omitted scenarios identifies one unique four-scenario draw.
  return scenarioIds.flatMap((_, first) =>
    scenarioIds.slice(first + 1).map((_, offset) => {
      const second = first + offset + 1;
      const draw = scenarioIds.filter((_, index) => index !== first && index !== second);
      const drawAttempts = unseen.filter(({ scenarioId }) => draw.includes(scenarioId));
      const untestedScenarioIds = draw.filter((id) => !counts.has(id));
      return {
        scenarioIds: draw,
        unseenAttemptCount: drawAttempts.length,
        untestedScenarioIds,
        accuracy: untestedScenarioIds.length ? null : accuracy(drawAttempts),
        hasEnoughEvidence: draw.every((id) => (counts.get(id) ?? 0) >= DIAGNOSTIC_MIN_ATTEMPTS),
      };
    }),
  );
}

export function computeReadiness(
  attempts: AttemptRecord[],
  allTaskIds: string[] = EXAM_TASK_IDS,
  completedBriefIds: string[] = [],
  completedLabIds: string[] = [],
  examResults: ExamResult[] = [],
  availableQuestions: QuestionItem[] = PRACTICE_QUESTIONS,
): ReadinessSummary {
  const availableById = new Map(availableQuestions.map((question) => [question.id, question]));
  // Every answer in one exam shares the exam's completion timestamp, and storage order is not
  // stable (IndexedDB returns attempts by random primary key). Break ties deterministically by
  // the question's position in the saved exam result, then by question id.
  const examPosition = new Map<string, number>();
  for (const result of examResults) {
    result.questionIds.forEach((questionId, index) => examPosition.set(`${result.completedAt}|${questionId}`, index));
  }
  const position = (attempt: AttemptRecord) => examPosition.get(`${attempt.timestamp}|${attempt.questionId}`) ?? -1;
  /** Positive when `a` is more recent than `b`. */
  const recency = (a: AttemptRecord, b: AttemptRecord) =>
    Date.parse(a.timestamp) - Date.parse(b.timestamp)
    || position(a) - position(b)
    || (a.questionId < b.questionId ? 1 : a.questionId > b.questionId ? -1 : 0)
    || (a.id < b.id ? 1 : a.id > b.id ? -1 : 0);
  const firstByFamily = new Map<string, AttemptRecord>();
  const joined: AttemptRecord[] = [];
  for (const attempt of attempts) {
    const question = getQuestionById(attempt.questionId) ?? availableById.get(attempt.questionId);
    const current = question
      ? { ...attempt, taskId: question.taskId, domainId: question.domainId, scenarioId: question.scenarioId }
      : attempt;
    joined.push(current);
    const familyId = question ? getQuestionFamilyId(question) : attempt.questionId;
    const first = firstByFamily.get(familyId);
    if (!first || recency(attempt, first) < 0) {
      firstByFamily.set(familyId, current);
    }
  }
  // A family first encountered in a lesson has already been seen when it reappears in practice.
  const unseen = [...firstByFamily.values()].filter(({ mode }) => mode !== 'lesson');
  const windowAttempts = [...unseen].sort((a, b) => recency(b, a))
    .slice(0, FIRST_EXPOSURE_TARGET);
  const windowCorrect = windowAttempts.filter(({ guessed, isCorrect }) => isCorrect && !guessed).length;
  const last50FirstExposures: FirstExposureWindow = {
    attempts: windowAttempts,
    count: windowAttempts.length,
    correct: windowCorrect,
    accuracy: ratio(windowCorrect, windowAttempts.length),
  };

  const attempted = new Set(joined.map(({ taskId }) => taskId));
  const availableTaskIds = new Set(availableQuestions.map(({ taskId }) => taskId));
  const taskIds = [...new Set(allTaskIds)].filter((taskId) => availableTaskIds.has(taskId));
  const overall = accuracyStats(joined, unseen);
  const coverage = coverageStats(taskIds, attempted);
  const domainStats = Object.fromEntries(DOMAINS.map(({ id, number }) => [
    id,
    {
      ...accuracyStats(
        joined.filter(({ domainId }) => domainId === id),
        unseen.filter(({ domainId }) => domainId === id),
      ),
      ...coverageStats(taskIds.filter((taskId) => taskId.startsWith(`${number}.`)), attempted),
    },
  ])) as ReadinessSummary['domainStats'];
  const scenarioStats = Object.fromEntries(SCENARIOS.map(({ id }) => [
    id,
    accuracyStats(
      joined.filter(({ scenarioId }) => scenarioId === id),
      unseen.filter(({ scenarioId }) => scenarioId === id),
    ),
  ])) as ReadinessSummary['scenarioStats'];
  const minDomainAccuracy = Math.min(...DOMAINS.map(({ id }) => domainStats[id].unseenAccuracy));

  const draws = scenarioDraws(unseen);
  const testedDraws = draws.filter((draw) => draw.accuracy !== null);
  const worstDraw = testedDraws.reduce<ScenarioDraw | null>((worst, draw) =>
    worst === null || (draw.accuracy ?? 0) < (worst.accuracy ?? 0) ? draw : worst, null);

  const misses = joined.filter(({ isCorrect }) => !isCorrect);
  const trapCounts = new Map<TrapCategory, number>();
  for (const { missedTraps } of misses) {
    for (const trap of new Set(missedTraps)) {
      trapCounts.set(trap, (trapCounts.get(trap) ?? 0) + 1);
    }
  }
  const missFingerprint = [...trapCounts].map(([trap, count]) => ({
    trap,
    count,
    percentage: 100 * ratio(count, misses.length),
  })).sort((a, b) => b.count - a.count || TRAP_LABELS[a.trap].label.localeCompare(TRAP_LABELS[b.trap].label));

  const results = [...examResults].sort((a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt));
  // A fixed mock form counts like a simulation only on its first (cold) attempt; retakes are not predictive.
  const firstFixedMockIds = new Set(
    [...results].reverse().reduce((firstByForm, result) => {
      if (result.mode === 'fixed-mock' && result.formId && !firstByForm.has(result.formId)) {
        firstByForm.set(result.formId, result.id);
      }
      return firstByForm;
    }, new Map<string, string>()).values(),
  );
  // An unscored sitting (questions retired by a content update) still spends its form's first
  // sitting above, but never counts as a simulation.
  const simulations = results.filter(({ id, mode, totalQuestions, unscored }) =>
    !unscored
    && (mode === 'mock' || (mode === 'fixed-mock' && firstFixedMockIds.has(id))) && totalQuestions === EXAM_QUESTIONS);
  const times = simulations.map(({ durationMs }) => durationMs / EXAM_QUESTIONS).sort((a, b) => a - b);
  const medianMs = times.length
    ? (times[Math.floor((times.length - 1) / 2)] + times[Math.floor(times.length / 2)]) / 2
    : 0;
  const meanMs = ratio(times.reduce((sum, time) => sum + time, 0), times.length);

  const latestSimulations = simulations.filter(({ durationMs }) => durationMs <= EXAM_TIME_MS).slice(0, 2);
  const [latest, previous] = latestSimulations;
  const simulationGapMs = latest && previous ? Date.parse(latest.completedAt) - Date.parse(previous.completedAt) : null;
  const examCoverage = coverageStats(EXAM_TASK_IDS, attempted);
  const latestSimulationPassed = latest !== undefined && latest.correctCount >= EXAM_PASS_COUNT;
  const checklist: ReadinessChecklist = {
    allTasksAttempted: examCoverage.coveredTasks === examCoverage.totalTasks,
    attemptedTaskCount: examCoverage.coveredTasks,
    requiredTaskCount: examCoverage.totalTasks,
    latestSimulations,
    latestSimulationPassed,
    requiredSimulationCorrect: EXAM_PASS_COUNT,
    firstExposureTargetMet: windowAttempts.length === FIRST_EXPOSURE_TARGET && windowCorrect >= FIRST_EXPOSURE_PASS_COUNT,
    requiredFirstExposureCount: FIRST_EXPOSURE_TARGET,
    requiredFirstExposureCorrect: FIRST_EXPOSURE_PASS_COUNT,
    twoLatestSimulationsPassed: latestSimulationPassed && previous !== undefined && previous.correctCount >= EXAM_PASS_COUNT,
    simulationsSpaced: simulationGapMs !== null && simulationGapMs >= RETENTION_GAP_MS,
    simulationGapMs,
    requiredSimulationGapMs: RETENTION_GAP_MS,
  };
  let readinessTier: ReadinessTier = 'building';
  if (checklist.allTasksAttempted) {
    if (checklist.latestSimulationPassed && checklist.firstExposureTargetMet) readinessTier = 'ready-cold';
    else if (checklist.twoLatestSimulationsPassed && checklist.simulationsSpaced) readinessTier = 'ready-retained';
  }
  // Only the FIRST cold sitting counts. A later duplicate (e.g. from a stale tab before the
  // storage guard existed) has seen the questions and must not replace the cold score.
  const checkpoint = results
    .filter(({ mode, totalQuestions, unscored }) => mode === 'checkpoint' && totalQuestions === CHECKPOINT_QUESTIONS && !unscored)
    .sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt) || Date.parse(a.completedAt) - Date.parse(b.completedAt))[0];
  const checkpointCorrect = checkpoint?.correctCount ?? 0;
  const checkpointSummary: CheckpointSummary = {
    completed: checkpoint !== undefined,
    correct: checkpointCorrect,
    total: CHECKPOINT_QUESTIONS,
    band: checkpoint === undefined ? null : checkpointCorrect >= 26 ? 'strong'
      : checkpointCorrect >= 22 ? 'inconclusive' : 'not-yet',
  };
  const isEarlyProgress = attempts.length < 10 || coverage.coverage < 0.5;
  const status: ReadinessStatus = readinessTier !== 'building' ? 'exam-ready'
    : isEarlyProgress ? 'building' : 'progressing';

  return {
    ...overall,
    ...coverage,
    status,
    readinessTier,
    checklist,
    last50FirstExposures,
    checkpointSummary,
    domainStats,
    scenarioStats,
    byDomain: domainStats,
    byScenario: scenarioStats,
    minDomainAccuracy,
    draws,
    allDraws: draws.length,
    testedDraws: testedDraws.length,
    worstDraw,
    missFingerprint,
    pacing: { medianMs, meanMs, targetMs: EXAM_TIME_MS / EXAM_QUESTIONS, simulationCount: times.length },
    completedBriefCount: new Set(completedBriefIds).size,
    completedLabCount: new Set(completedLabIds).size,
  };
}
