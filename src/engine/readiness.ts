import { DOMAINS, SCENARIOS, TRAP_LABELS, type AttemptRecord, type DomainId, type ScenarioId, type TrapCategory } from '../types/content';

const EXAM_PACE_MS = 120_000;
const EXAM_TASK_COUNT = 30;

export type ReadinessStatus = 'building' | 'progressing' | 'exam-ready';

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
}

export interface MissFingerprintEntry {
  trap: TrapCategory;
  count: number;
  /** Percentage of incorrect attempts tagged with this trap, on a scale of 0 to 100. */
  percentage: number;
}

export interface ReadinessSummary extends AccuracyStats, CoverageStats {
  status: ReadinessStatus;
  byDomain: Record<DomainId, AccuracyStats & CoverageStats>;
  byScenario: Record<ScenarioId, AccuracyStats>;
  minDomainAccuracy: number;
  draws: ScenarioDraw[];
  allDraws: number;
  testedDraws: number;
  worstDraw: ScenarioDraw | null;
  missFingerprint: MissFingerprintEntry[];
  pacing: { medianMs: number; meanMs: number; targetMs: number };
  completedBriefCount: number;
  completedLabCount: number;
}

function ratio(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : numerator / denominator;
}

function accuracy(attempts: AttemptRecord[]): number {
  return ratio(attempts.filter(({ isCorrect }) => isCorrect).length, attempts.length);
}

function accuracyStats(attempts: AttemptRecord[], unseen: AttemptRecord[]): AccuracyStats {
  return {
    unseenAccuracy: accuracy(unseen),
    unseenAttemptCount: unseen.length,
    totalAccuracy: accuracy(attempts),
    attemptCount: attempts.length,
  };
}

function coverageStats(taskIds: string[], attempted: Set<string>): CoverageStats {
  const coveredTasks = taskIds.filter((taskId) => attempted.has(taskId)).length;
  return { coveredTasks, totalTasks: taskIds.length, coverage: ratio(coveredTasks, taskIds.length) };
}

function scenarioDraws(unseen: AttemptRecord[]): ScenarioDraw[] {
  const scenarioIds = SCENARIOS.map(({ id }) => id);
  const tested = new Set(unseen.map(({ scenarioId }) => scenarioId));
  // Every pair of omitted scenarios identifies one unique four-scenario draw.
  return scenarioIds.flatMap((_, first) =>
    scenarioIds.slice(first + 1).map((_, offset) => {
      const second = first + offset + 1;
      const draw = scenarioIds.filter((_, index) => index !== first && index !== second);
      const drawAttempts = unseen.filter(({ scenarioId }) => draw.includes(scenarioId));
      const untestedScenarioIds = draw.filter((id) => !tested.has(id));
      return {
        scenarioIds: draw,
        unseenAttemptCount: drawAttempts.length,
        untestedScenarioIds,
        accuracy: untestedScenarioIds.length ? null : accuracy(drawAttempts),
      };
    }),
  );
}

export function computeReadiness(
  attempts: AttemptRecord[],
  allTaskIds: string[],
  completedBriefIds: string[],
  completedLabIds: string[],
): ReadinessSummary {
  const firstByQuestion = new Map<string, AttemptRecord>();
  for (const attempt of attempts) {
    const first = firstByQuestion.get(attempt.questionId);
    if (!first || Date.parse(attempt.timestamp) < Date.parse(first.timestamp)) {
      firstByQuestion.set(attempt.questionId, attempt);
    }
  }
  const unseen = [...firstByQuestion.values()];
  const attempted = new Set(attempts.map(({ taskId }) => taskId));
  const taskIds = [...new Set(allTaskIds)];
  const overall = accuracyStats(attempts, unseen);
  const coverage = coverageStats(taskIds, attempted);
  const byDomain = Object.fromEntries(DOMAINS.map(({ id, number }) => [
    id,
    {
      ...accuracyStats(
        attempts.filter(({ domainId }) => domainId === id),
        unseen.filter(({ domainId }) => domainId === id),
      ),
      ...coverageStats(taskIds.filter((taskId) => taskId.startsWith(`${number}.`)), attempted),
    },
  ])) as ReadinessSummary['byDomain'];
  const byScenario = Object.fromEntries(SCENARIOS.map(({ id }) => [
    id,
    accuracyStats(
      attempts.filter(({ scenarioId }) => scenarioId === id),
      unseen.filter(({ scenarioId }) => scenarioId === id),
    ),
  ])) as ReadinessSummary['byScenario'];
  const minDomainAccuracy = Math.min(...DOMAINS.map(({ id }) => byDomain[id].unseenAccuracy));

  const draws = scenarioDraws(unseen);
  const testedDraws = draws.filter((draw) => draw.accuracy !== null);
  const worstDraw = testedDraws.reduce<ScenarioDraw | null>((worst, draw) =>
    worst === null || (draw.accuracy ?? 0) < (worst.accuracy ?? 0) ? draw : worst, null);

  const misses = attempts.filter(({ isCorrect }) => !isCorrect);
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

  const times = attempts.map(({ elapsedMs }) => elapsedMs).sort((a, b) => a - b);
  const medianMs = times.length
    ? (times[Math.floor((times.length - 1) / 2)] + times[Math.floor(times.length / 2)]) / 2
    : 0;
  const meanMs = ratio(times.reduce((sum, time) => sum + time, 0), times.length);

  let status: ReadinessStatus = 'progressing';
  if (attempts.length < 10 || coverage.coverage < 0.5) {
    status = 'building';
  } else if (
    coverage.totalTasks === EXAM_TASK_COUNT && coverage.coveredTasks === EXAM_TASK_COUNT &&
    overall.unseenAccuracy >= 0.85 && minDomainAccuracy >= 0.75 && medianMs <= EXAM_PACE_MS
  ) {
    status = 'exam-ready';
  }

  return {
    ...overall,
    ...coverage,
    status,
    byDomain,
    byScenario,
    minDomainAccuracy,
    draws,
    allDraws: draws.length,
    testedDraws: testedDraws.length,
    worstDraw,
    missFingerprint,
    pacing: { medianMs, meanMs, targetMs: EXAM_PACE_MS },
    completedBriefCount: new Set(completedBriefIds).size,
    completedLabCount: new Set(completedLabIds).size,
  };
}
