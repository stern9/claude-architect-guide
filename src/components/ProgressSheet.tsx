import { ArrowLeft, ArrowRight, ChevronRight } from 'lucide-react';
import {
  DOMAINS,
  SCENARIOS,
  type DomainId,
  type ScenarioId,
} from '../types/content';
import { ALL_TASK_BRIEFS } from '../data';
import type { ReadinessSummary } from '../engine/readiness';
import {
  formatPace,
  getReadinessStatusMeta,
  getScenarioMeta,
} from './formatters';

interface ProgressSheetProps {
  readiness: ReadinessSummary;
  completedBriefIds: string[];
  tasksWithQuestions: number;
  onClose: () => void;
  onOpenDomainInLearn: (domainId: DomainId) => void;
  onStartScenarioDraw: (scenarioIds: ScenarioId[]) => void;
}

export function ProgressSheet({
  readiness,
  completedBriefIds,
  tasksWithQuestions,
  onClose,
  onOpenDomainInLearn,
  onStartScenarioDraw,
}: ProgressSheetProps) {
  const statusMeta = getReadinessStatusMeta(readiness.status);
  const completedBriefSet = new Set(completedBriefIds);

  const testedScenarioIds = SCENARIOS.filter(
    ({ id }) => readiness.byScenario[id].unseenAttemptCount > 0,
  ).map(({ id }) => id);
  const untestedScenarioIds = SCENARIOS.filter(
    ({ id }) => readiness.byScenario[id].unseenAttemptCount === 0,
  ).map(({ id }) => id);

  const paceOk =
    readiness.attemptCount > 0 &&
    readiness.pacing.medianMs <= readiness.pacing.targetMs;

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
        {/* Header + Status */}
        <section className="py-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h1
              tabIndex={-1}
              className="text-2xl font-bold tracking-tight text-foreground outline-none"
            >
              Your Study Progress
            </h1>
            <span className={`text-sm font-semibold ${statusMeta.textClass}`}>
              {statusMeta.label}
            </span>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-secondary">
            {statusMeta.summary}
          </p>

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border-subtle pt-4 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">First-try score</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold text-foreground">
                {readiness.unseenAttemptCount > 0
                  ? `${Math.round(readiness.unseenAccuracy * 100)}%`
                  : '—'}
              </dd>
              <dd className="text-xs text-muted-foreground">
                {readiness.unseenAttemptCount} first-try
              </dd>
            </div>

            <div>
              <dt className="text-xs text-muted-foreground">
                Usual time / question
              </dt>
              <dd
                className={`mt-0.5 font-mono text-lg font-bold ${
                  readiness.attemptCount === 0
                    ? 'text-foreground'
                    : paceOk
                      ? 'text-success'
                      : 'text-accent'
                }`}
              >
                {readiness.attemptCount > 0
                  ? formatPace(readiness.pacing.medianMs)
                  : '—'}
              </dd>
              <dd className="text-xs text-muted-foreground">Goal ≤ 2:00</dd>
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
                Topics practiced
              </dt>
              <dd className="mt-0.5 font-mono text-lg font-bold text-foreground">
                {readiness.coveredTasks}/{tasksWithQuestions}
              </dd>
              <dd className="text-xs text-muted-foreground">
                {tasksWithQuestions === 30
                  ? 'All 30 topics covered'
                  : `${tasksWithQuestions} of 30 topics ready`}
              </dd>
            </div>
          </dl>
        </section>

        {/* 5 Weighted Domain Mastery Bars */}
        <section className="py-5">
          <h2 className="text-lg font-semibold text-foreground">
            5 Weighted Exam Domains
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Tap any domain to open its lessons.
          </p>

          <div className="mt-3 divide-y divide-border-subtle border-y border-border-subtle">
            {DOMAINS.map((domain) => {
              const stats = readiness.byDomain[domain.id];
              const domainBriefs = ALL_TASK_BRIEFS.filter(
                (b) => b.domainId === domain.id,
              );
              const readInDomain = domainBriefs.filter((b) =>
                completedBriefSet.has(b.id),
              ).length;
              const accPercent =
                stats.unseenAttemptCount > 0
                  ? Math.round(stats.unseenAccuracy * 100)
                  : null;
              const briefPercent = Math.round(
                (readInDomain / Math.max(1, domainBriefs.length)) * 100,
              );
              const barPercent = accPercent ?? briefPercent;

              return (
                <button
                  key={domain.id}
                  type="button"
                  onClick={() => onOpenDomainInLearn(domain.id)}
                  className="block min-h-14 w-full py-3.5 text-left transition-colors hover:bg-surface/60"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-base font-semibold text-foreground">
                        {domain.title}{' '}
                        <span className="font-mono text-xs font-normal text-accent">
                          ({domain.weight}%)
                        </span>
                      </p>
                      <p className="mt-0.5 text-sm leading-snug text-secondary">
                        {domain.plainSummary}
                      </p>
                    </div>
                    <ChevronRight
                      aria-hidden="true"
                      className="mt-1 h-5 w-5 shrink-0 text-muted-foreground"
                    />
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span
                      className={
                        accPercent !== null
                          ? accPercent >= 75
                            ? 'font-semibold text-success'
                            : 'font-semibold text-accent'
                          : 'text-muted-foreground'
                      }
                    >
                      {accPercent !== null
                        ? `${accPercent}% first-try score`
                        : 'No questions answered yet'}
                    </span>
                    <span className="font-mono text-muted-foreground">
                      {readInDomain}/{domainBriefs.length} lessons ·{' '}
                      {stats.coveredTasks}/{stats.totalTasks} topics
                    </span>
                  </div>

                  <div
                    role="progressbar"
                    aria-label={`${domain.title} progress`}
                    aria-valuenow={barPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-2 h-2 w-full overflow-hidden rounded-full bg-surface-elevated"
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
                        width: `${Math.max(barPercent, barPercent > 0 ? 6 : 0)}%`,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Your Toughest Exam Mix (4-of-6 Draws) */}
        <section className="space-y-3 py-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold text-foreground">
              Your toughest exam mix
            </h2>
            <span className="font-mono text-xs text-muted-foreground">
              {readiness.testedDraws}/{readiness.allDraws} 4-scenario mixes
              tested
            </span>
          </div>

          <p className="text-sm leading-relaxed text-secondary">
            Each real CCAR-F exam randomly picks 4 of the 6 enterprise scenarios
            (15 possible combinations). This tracks how you would score if the
            exam drew your 4 lowest-scoring scenarios at once.
          </p>

          {readiness.worstDraw ? (
            <>
              <div className="flex items-baseline justify-between gap-2 border-t border-border-subtle pt-3">
                <span className="text-sm font-medium text-foreground">
                  Lowest 4-scenario mix score
                </span>
                <span
                  className={`font-mono text-lg font-bold ${
                    (readiness.worstDraw.accuracy ?? 0) >= 0.8
                      ? 'text-success'
                      : 'text-accent'
                  }`}
                >
                  {Math.round((readiness.worstDraw.accuracy ?? 0) * 100)}%
                </span>
              </div>

              <ul
                role="list"
                className="divide-y divide-border-subtle border-y border-border-subtle"
              >
                {readiness.worstDraw.scenarioIds.map((id) => {
                  const meta = getScenarioMeta(id);
                  const scStats = readiness.byScenario[id];
                  return (
                    <li
                      key={id}
                      className="flex items-center justify-between gap-2 py-2.5 text-sm"
                    >
                      <span className="font-medium text-foreground">
                        S{meta.number}. {meta.title}
                      </span>
                      <span className="shrink-0 font-mono text-xs text-muted-foreground">
                        {Math.round(scStats.unseenAccuracy * 100)}% (
                        {scStats.unseenAttemptCount} Q)
                      </span>
                    </li>
                  );
                })}
              </ul>

              {untestedScenarioIds.length > 0 && (
                <p className="text-xs text-muted-foreground">
                  Unvisited scenarios ({untestedScenarioIds.length}):{' '}
                  {untestedScenarioIds
                    .map((id) => getScenarioMeta(id).shortTitle)
                    .join(', ')}
                  . Answer at least 1 question in each to evaluate all 15 mixes.
                </p>
              )}

              <button
                type="button"
                onClick={() =>
                  onStartScenarioDraw(readiness.worstDraw!.scenarioIds)
                }
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:bg-surface-elevated"
              >
                <span>Practice this 4-scenario mix</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">
                Answer at least 1 question in{' '}
                <strong className="text-foreground">
                  {Math.max(0, 4 - testedScenarioIds.length)} more scenario
                  {4 - testedScenarioIds.length === 1 ? '' : 's'}
                </strong>{' '}
                to unlock your toughest 4-scenario mix score.
              </p>

              <ul
                role="list"
                className="divide-y divide-border-subtle border-y border-border-subtle"
              >
                {SCENARIOS.map((sc) => {
                  const isTested = testedScenarioIds.includes(sc.id);
                  return (
                    <li
                      key={sc.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-sm"
                    >
                      <span className="text-foreground">
                        S{sc.number}. {sc.title}
                      </span>
                      <span
                        className={`font-mono text-xs ${
                          isTested ? 'text-success' : 'text-muted-foreground'
                        }`}
                      >
                        {isTested ? 'Practiced ✓' : 'Not yet'}
                      </span>
                    </li>
                  );
                })}
              </ul>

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
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-surface-elevated"
              >
                <span>Practice unvisited scenarios</span>
                <ArrowRight aria-hidden="true" className="h-4 w-4 text-accent" />
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
