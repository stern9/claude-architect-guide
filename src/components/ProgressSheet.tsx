import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import {
  DOMAINS,
  SCENARIOS,
  type DomainId,
  type ScenarioId,
} from '../types/content';
import { ALL_TASK_BRIEFS } from '../data';
import type {
  CheckpointSummary,
  ReadinessSummary,
  ReadinessTier,
} from '../engine/readiness';
import { formatPace, getScenarioMeta } from './formatters';

const MIN_DIAGNOSTIC_ATTEMPTS = 8;

interface ProgressSheetProps {
  readiness: ReadinessSummary;
  completedBriefIds: string[];
  canStartCheckpoint: boolean;
  checkpointReleased: boolean;
  hasActiveDraft: boolean;
  onClose: () => void;
  onOpenDomainInLearn: (domainId: DomainId) => void;
  onPracticeDomain: (domainId: DomainId) => void;
  onStartScenarioDraw: (scenarioIds: ScenarioId[]) => void;
  onStartColdCheckpoint: () => void;
  onOpenPracticeTab: () => void;
}

function getTierMeta(tier: ReadinessTier): {
  label: 'Ready (cold)' | 'Ready (retained)' | 'Building';
  badgeClass: string;
  summary: string;
} {
  switch (tier) {
    case 'ready-cold':
      return {
        label: 'Ready (cold)',
        badgeClass: 'border-success bg-surface-elevated text-success',
        summary:
          'All 30 tasks attempted, latest timed 60-question simulation passed (≥51/60 within 120m), and at least 40/50 recent first-exposure answers right without guessing.',
      };
    case 'ready-retained':
      return {
        label: 'Ready (retained)',
        badgeClass: 'border-success bg-surface-elevated text-success',
        summary:
          'All 30 tasks attempted and your two most recent timed 60-question simulations passed (≥51/60 within 120m) at least 3 days apart.',
      };
    case 'building':
      return {
        label: 'Building',
        badgeClass: 'border-border-strong bg-surface-elevated text-secondary',
        summary:
          'Complete all 30 exam tasks, then verify readiness via the cold first-exposure path or two spaced passing simulations.',
      };
  }
}

function getCheckpointBandDisplay(band: CheckpointSummary['band']): {
  label: 'Strong' | 'Inconclusive' | 'Not yet';
  textClass: string;
} {
  switch (band) {
    case 'strong':
      return { label: 'Strong', textClass: 'text-success' };
    case 'inconclusive':
      return { label: 'Inconclusive', textClass: 'text-accent' };
    default:
      return { label: 'Not yet', textClass: 'text-danger' };
  }
}

export function ProgressSheet({
  readiness,
  completedBriefIds,
  canStartCheckpoint,
  checkpointReleased,
  hasActiveDraft,
  onClose,
  onOpenDomainInLearn,
  onPracticeDomain,
  onStartScenarioDraw,
  onStartColdCheckpoint,
  onOpenPracticeTab,
}: ProgressSheetProps) {
  const tierMeta = getTierMeta(readiness.readinessTier);
  const completedBriefSet = new Set(completedBriefIds);
  const { checklist, checkpointSummary, last50FirstExposures, pacing } =
    readiness;

  const latestSim = checklist.latestSimulations[0];
  const passingSimCount = checklist.latestSimulations.filter(
    (sim) => sim.correctCount >= checklist.requiredSimulationCorrect,
  ).length;
  const retainedMet =
    checklist.twoLatestSimulationsPassed && checklist.simulationsSpaced;
  const gapDays =
    checklist.simulationGapMs !== null
      ? Math.floor(checklist.simulationGapMs / (24 * 60 * 60 * 1000))
      : null;

  const paceOk =
    pacing.simulationCount > 0 && pacing.medianMs <= pacing.targetMs;

  const untestedScenarioIds = SCENARIOS.filter(
    ({ id }) => readiness.scenarioStats[id].unseenAttemptCount === 0,
  ).map(({ id }) => id);

  const worstDrawNeeded = readiness.worstDraw
    ? readiness.worstDraw.scenarioIds.reduce(
        (sum, id) =>
          sum +
          Math.max(
            0,
            MIN_DIAGNOSTIC_ATTEMPTS -
              readiness.scenarioStats[id].unseenAttemptCount,
          ),
        0,
      )
    : [...SCENARIOS]
        .map((sc) =>
          Math.max(
            0,
            MIN_DIAGNOSTIC_ATTEMPTS -
              readiness.scenarioStats[sc.id].unseenAttemptCount,
          ),
        )
        .sort((a, b) => a - b)
        .slice(0, 4)
        .reduce((sum, n) => sum + n, 0);

  return (
    <div className="min-h-dvh bg-canvas pb-nav-clearance">
      <div className="sticky top-0 z-20 border-b border-border-subtle bg-canvas px-4 pt-safe pb-2.5">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          <span>Back</span>
        </button>
      </div>

      <div className="divide-y divide-border-subtle px-4">
        {/* 1. Readiness Tier + Exact Checklist */}
        <section className="space-y-4 py-5">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h1
                tabIndex={-1}
                className="text-2xl font-bold tracking-tight text-foreground outline-none"
              >
                Exam Readiness
              </h1>
              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${tierMeta.badgeClass}`}
              >
                {tierMeta.label}
              </span>
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-secondary">
              {tierMeta.summary}
            </p>
          </div>

          <ul
            role="list"
            aria-label="Readiness requirements checklist"
            className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface px-3.5"
          >
            {/* Item 1: All 30 tasks attempted */}
            <li className="flex items-start justify-between gap-3 py-3 text-sm">
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                {checklist.allTasksAttempted ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-success"
                  />
                ) : (
                  <Circle
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                  />
                )}
                <span className="text-foreground">
                  All {checklist.requiredTaskCount} tasks attempted
                </span>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold text-foreground">
                {checklist.attemptedTaskCount}/{checklist.requiredTaskCount}
              </span>
            </li>

            {/* Item 2: Latest simulation >= 51/60 within 120m */}
            <li className="flex items-start justify-between gap-3 py-3 text-sm">
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                {checklist.latestSimulationPassed ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-success"
                  />
                ) : (
                  <Circle
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                  />
                )}
                <span className="text-foreground">
                  Latest simulation ≥{checklist.requiredSimulationCorrect}/60
                  within 120m
                </span>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold text-foreground">
                {latestSim ? `${latestSim.correctCount}/60` : 'None yet'}
              </span>
            </li>

            {/* Item 3: Last 50 first exposures >= 40/50 */}
            <li className="flex items-start justify-between gap-3 py-3 text-sm">
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                {checklist.firstExposureTargetMet ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-success"
                  />
                ) : (
                  <Circle
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-foreground">
                    Last {checklist.requiredFirstExposureCount} first exposures
                    ≥{checklist.requiredFirstExposureCorrect}/
                    {checklist.requiredFirstExposureCount}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Cold path · unguessed first tries
                    {last50FirstExposures.count <
                    checklist.requiredFirstExposureCount
                      ? ` (need ${checklist.requiredFirstExposureCount - last50FirstExposures.count} more)`
                      : ''}
                  </p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold text-foreground">
                {last50FirstExposures.correct}/{last50FirstExposures.count}
              </span>
            </li>

            {/* Item 4: Or 2 passing simulations >= 3 days apart */}
            <li className="flex items-start justify-between gap-3 py-3 text-sm">
              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                {retainedMet ? (
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-success"
                  />
                ) : (
                  <Circle
                    aria-hidden="true"
                    className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-foreground">
                    Or 2 passing simulations ≥3 days apart
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Retained path
                    {checklist.twoLatestSimulationsPassed && gapDays !== null
                      ? ` · ${gapDays}d apart`
                      : ''}
                  </p>
                </div>
              </div>
              <span className="shrink-0 font-mono text-xs font-semibold text-foreground">
                {retainedMet
                  ? 'Met'
                  : checklist.twoLatestSimulationsPassed
                    ? 'Need ≥3d gap'
                    : `${passingSimCount}/2 passed`}
              </span>
            </li>
          </ul>
        </section>

        {/* 2. Simulation-Derived Pacing & Study Counts */}
        <section className="space-y-3 py-5">
          <h2 className="text-lg font-semibold text-foreground">
            Simulation pacing &amp; study habits
          </h2>

          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">
                Median simulation pace
              </dt>
              <dd
                className={`mt-0.5 font-mono text-lg font-bold ${
                  pacing.simulationCount === 0
                    ? 'text-foreground'
                    : paceOk
                      ? 'text-success'
                      : 'text-accent'
                }`}
              >
                {pacing.simulationCount > 0
                  ? formatPace(pacing.medianMs)
                  : '—'}
              </dd>
              <dd className="text-xs text-muted-foreground">
                {pacing.simulationCount > 0
                  ? `Goal ≤ 2:00 / Q`
                  : 'Run a 60Q simulation'}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">
                Mean simulation pace
              </dt>
              <dd className="mt-0.5 font-mono text-lg font-bold text-foreground">
                {pacing.simulationCount > 0 ? formatPace(pacing.meanMs) : '—'}
              </dd>
              <dd className="text-xs text-muted-foreground">
                {pacing.simulationCount}{' '}
                {pacing.simulationCount === 1 ? 'simulation' : 'simulations'}
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">Lessons read</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold text-foreground">
                {readiness.completedBriefCount}/30
              </dd>
              <dd className="text-xs text-muted-foreground">
                {readiness.completedLabCount}/4 labs done
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">
                First-try questions
              </dt>
              <dd className="mt-0.5 font-mono text-lg font-bold text-foreground">
                {readiness.unseenAttemptCount}
              </dd>
              <dd className="text-xs text-muted-foreground">
                {readiness.attemptCount} total attempts
              </dd>
            </div>
          </dl>
        </section>

        {/* 3. Cold Checkpoint Summary */}
        <section className="space-y-3 py-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-foreground">
              Cold Checkpoint
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              30 sealed questions · 60 min
            </span>
          </div>

          {checkpointSummary.completed ? (
            <div className="rounded-2xl border border-border-subtle bg-surface p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-bold text-foreground">
                  {checkpointSummary.correct}/{checkpointSummary.total}
                </span>
                <span
                  className={`text-base font-bold ${
                    getCheckpointBandDisplay(checkpointSummary.band).textClass
                  }`}
                >
                  {getCheckpointBandDisplay(checkpointSummary.band).label}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                ≥26 Strong · 22–25 Inconclusive · ≤21 Not yet · All 30 questions
                are unlocked in practice.
              </p>
            </div>
          ) : checkpointReleased ? (
            <div className="rounded-2xl border border-border-subtle bg-surface p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                <CheckCircle2
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-success"
                />
                <span>
                  Cold Checkpoint finished — 30 questions unlocked in practice
                </span>
              </p>
            </div>
          ) : (
            <div className="space-y-3 rounded-2xl border border-border-subtle bg-surface p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-foreground">
                  Not taken yet
                </span>
                <span className="text-xs font-semibold text-accent">
                  One time · save for last
                </span>
              </div>
              <p className="text-sm leading-relaxed text-secondary">
                Save this 30-question sealed check for a cold read on unseen
                items across all 6 scenarios.
              </p>
              <button
                type="button"
                onClick={
                  hasActiveDraft || !canStartCheckpoint
                    ? onOpenPracticeTab
                    : onStartColdCheckpoint
                }
                className="inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:text-foreground"
              >
                <span>
                  {hasActiveDraft
                    ? 'Open Practice to manage active exam'
                    : canStartCheckpoint
                      ? 'Take Cold Checkpoint'
                      : 'Open Practice'}
                </span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          )}
        </section>

        {/* 4. Domain Diagnostics (5 Weighted Exam Domains) */}
        <section className="space-y-3 py-5">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Domain diagnostics
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Accuracy unlocks after {MIN_DIAGNOSTIC_ATTEMPTS} first-try
              questions in a domain.
            </p>
          </div>

          <div className="divide-y divide-border-subtle border-y border-border-subtle">
            {DOMAINS.map((domain) => {
              const stats = readiness.domainStats[domain.id];
              const domainBriefs = ALL_TASK_BRIEFS.filter(
                (b) => b.domainId === domain.id,
              );
              const readInDomain = domainBriefs.filter((b) =>
                completedBriefSet.has(b.id),
              ).length;
              const needed = Math.max(
                1,
                MIN_DIAGNOSTIC_ATTEMPTS - stats.unseenAttemptCount,
              );
              const accPercent = stats.hasEnoughEvidence
                ? Math.round(stats.unseenAccuracy * 100)
                : null;
              const coveragePercent = Math.round(stats.coverage * 100);
              const barValue = accPercent ?? coveragePercent;

              return (
                <article key={domain.id} className="space-y-2.5 py-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-base font-semibold text-foreground">
                      {domain.title}{' '}
                      <span className="font-mono text-xs font-normal text-accent">
                        ({domain.weight}%)
                      </span>
                    </h3>
                    <span
                      className={`font-mono text-xs font-semibold ${
                        accPercent !== null
                          ? accPercent >= 75
                            ? 'text-success'
                            : 'text-accent'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {accPercent !== null
                        ? `${accPercent}% (${stats.unseenAttemptCount} Q)`
                        : `Need ${needed} more`}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground">
                    {stats.coveredTasks}/{stats.totalTasks} tasks attempted ·{' '}
                    {readInDomain}/{domainBriefs.length} lessons read
                  </p>

                  <div
                    role="progressbar"
                    aria-label={`${domain.title} diagnostic progress`}
                    aria-valuenow={barValue}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2 w-full overflow-hidden rounded-full bg-surface-elevated"
                  >
                    <div
                      className={`h-full rounded-full transition-all ${
                        accPercent !== null
                          ? accPercent >= 75
                            ? 'bg-success'
                            : 'bg-accent'
                          : 'bg-border-strong'
                      }`}
                      style={{
                        width: `${Math.max(barValue, barValue > 0 ? 6 : 0)}%`,
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => onPracticeDomain(domain.id)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-accent transition-colors hover:bg-surface-elevated"
                    >
                      <span>Practice</span>
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenDomainInLearn(domain.id)}
                      className="inline-flex min-h-11 items-center rounded-xl border border-border-subtle bg-surface px-3.5 py-2 text-xs font-semibold text-secondary transition-colors hover:border-border-strong hover:text-foreground"
                    >
                      Lessons
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* 5. Scenario Diagnostics (6 Enterprise Scenarios) */}
        <section className="space-y-3 py-5">
          <div>
            <h2 className="text-lg font-semibold text-foreground">
              Scenario diagnostics
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Accuracy unlocks after {MIN_DIAGNOSTIC_ATTEMPTS} first-try
              questions in a scenario.
            </p>
          </div>

          <ul
            role="list"
            className="divide-y divide-border-subtle border-y border-border-subtle"
          >
            {SCENARIOS.map((sc) => {
              const scStats = readiness.scenarioStats[sc.id];
              const needed = Math.max(
                1,
                MIN_DIAGNOSTIC_ATTEMPTS - scStats.unseenAttemptCount,
              );
              const scPercent = scStats.hasEnoughEvidence
                ? Math.round(scStats.unseenAccuracy * 100)
                : null;

              return (
                <li
                  key={sc.id}
                  className="flex flex-wrap items-center justify-between gap-2.5 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">
                      S{sc.number}. {sc.title}
                    </p>
                    <p
                      className={`mt-0.5 font-mono text-xs ${
                        scPercent !== null
                          ? scPercent >= 75
                            ? 'font-semibold text-success'
                            : 'font-semibold text-accent'
                          : 'text-muted-foreground'
                      }`}
                    >
                      {scPercent !== null
                        ? `${scPercent}% first-try (${scStats.unseenAttemptCount} Q)`
                        : `Need ${needed} more (${scStats.unseenAttemptCount}/${MIN_DIAGNOSTIC_ATTEMPTS} Q)`}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label={`Practice scenario: ${sc.title}`}
                    onClick={() => onStartScenarioDraw([sc.id])}
                    className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-accent transition-colors hover:bg-surface-elevated"
                  >
                    <span>Practice</span>
                    <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        {/* 6. Worst-Draw Diagnostic (4-of-6 Scenario Mix) */}
        <section className="space-y-3 py-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-foreground">
              Worst-draw diagnostic
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              {readiness.testedDraws}/{readiness.allDraws} 4-scenario draws
              sampled
            </span>
          </div>

          <p className="text-sm leading-relaxed text-secondary">
            Each sitting draws 4 of the 6 enterprise scenarios (15 combinations).
            This highlights your lowest-scoring 4-scenario draw once each
            scenario in the draw has at least {MIN_DIAGNOSTIC_ATTEMPTS}{' '}
            first-try questions.
          </p>

          {readiness.worstDraw ? (
            <>
              <div className="flex items-baseline justify-between gap-2 border-t border-border-subtle pt-3">
                <span className="text-sm font-medium text-foreground">
                  Lowest 4-scenario draw
                </span>
                {readiness.worstDraw.hasEnoughEvidence &&
                readiness.worstDraw.accuracy !== null ? (
                  <span
                    className={`font-mono text-lg font-bold ${
                      readiness.worstDraw.accuracy >= 0.8
                        ? 'text-success'
                        : 'text-accent'
                    }`}
                  >
                    {Math.round(readiness.worstDraw.accuracy * 100)}%
                  </span>
                ) : (
                  <span className="font-mono text-xs font-semibold text-muted-foreground">
                    Need {Math.max(1, worstDrawNeeded)} more
                  </span>
                )}
              </div>

              <ul
                role="list"
                className="divide-y divide-border-subtle border-y border-border-subtle"
              >
                {readiness.worstDraw.scenarioIds.map((id) => {
                  const meta = getScenarioMeta(id);
                  const scStats = readiness.scenarioStats[id];
                  const needed = Math.max(
                    1,
                    MIN_DIAGNOSTIC_ATTEMPTS - scStats.unseenAttemptCount,
                  );
                  return (
                    <li
                      key={id}
                      className="flex items-center justify-between gap-2 py-2.5 text-sm"
                    >
                      <span className="font-medium text-foreground">
                        S{meta.number}. {meta.title}
                      </span>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">
                        {scStats.hasEnoughEvidence
                          ? `${Math.round(scStats.unseenAccuracy * 100)}% (${scStats.unseenAttemptCount} Q)`
                          : `Need ${needed} more`}
                      </span>
                    </li>
                  );
                })}
              </ul>

              <button
                type="button"
                onClick={() =>
                  onStartScenarioDraw(readiness.worstDraw!.scenarioIds)
                }
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:bg-surface-elevated"
              >
                <span>Practice</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-2 border-t border-border-subtle pt-3">
                <span className="text-sm font-medium text-foreground">
                  Lowest 4-scenario draw
                </span>
                <span className="font-mono text-xs font-semibold text-muted-foreground">
                  Need {Math.max(1, worstDrawNeeded)} more
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  onStartScenarioDraw(
                    (untestedScenarioIds.length > 0
                      ? untestedScenarioIds
                      : SCENARIOS.map((s) => s.id)
                    ).slice(0, 4),
                  )
                }
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:bg-surface-elevated"
              >
                <span>Practice</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
