import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDashed,
  Clock,
  Flag,
  LayoutGrid,
  X,
} from 'lucide-react';
import {
  DOMAINS,
  SCENARIOS,
  type ExamDraft,
  type ExamResult,
  type QuestionItem,
  type QuestionOption,
} from '../types/content';
import { getQuestionById } from '../data';
import { scaledStyleScore, type ExamDraftScore, type OptionId } from '../engine';
import { CitationList } from './CitationList';
import { InlineCodeText } from './InlineCodeText';
import {
  formatPace,
  formatSelectLabel,
  formatTimer,
  getExamTitle,
  getScenarioMeta,
} from './formatters';

export interface FinalizedExamPayload {
  result: ExamResult;
  score: ExamDraftScore;
  timedOut?: boolean;
}

interface ExamSessionProps {
  initialDraft: ExamDraft;
  initialFinalized?: FinalizedExamPayload | null;
  onSaveDraft: (draft: ExamDraft) => Promise<void> | void;
  /** Storage scores its authoritative copy of the sitting and returns the persisted result. */
  onFinalize: (draft: ExamDraft, options?: { timedOut?: boolean }) => Promise<FinalizedExamPayload>;
  onOpenTaskBrief: (taskId: string) => void;
  onExit: () => void;
  /** A fixed mock form that was already submitted before this attempt. */
  isRetake?: boolean;
}

type NavigatorFilter = 'all' | 'flagged' | 'unanswered';
type PostExamFilter = 'all' | 'missed' | 'correct' | 'flagged';

const TIMER_THRESHOLDS = [
  { minutes: 10, ms: 10 * 60 * 1000, message: '10 minutes remaining in exam.' },
  { minutes: 5, ms: 5 * 60 * 1000, message: '5 minutes remaining in exam.' },
  { minutes: 1, ms: 60 * 1000, message: '1 minute remaining in exam.' },
] as const;

function isOutsideDialog(event: PointerEvent<HTMLDialogElement>): boolean {
  const { left, right, top, bottom } =
    event.currentTarget.getBoundingClientRect();
  return (
    event.clientX < left ||
    event.clientX > right ||
    event.clientY < top ||
    event.clientY > bottom
  );
}

function sortReviewOptions(
  options: QuestionOption[],
  selectedIds: string[],
): QuestionOption[] {
  return [...options].sort((a, b) => {
    const rank = (opt: QuestionOption) => {
      if (opt.isCorrect) return 0;
      if (selectedIds.includes(opt.id)) return 1;
      return 2;
    };
    return rank(a) - rank(b) || a.id.localeCompare(b.id);
  });
}

function getCheckpointBand(correct: number): {
  label: 'Strong' | 'Inconclusive' | 'Not yet';
  textClass: string;
  summary: string;
} {
  if (correct >= 26) {
    return {
      label: 'Strong',
      textClass: 'text-success',
      summary: '26–30 / 30 — strong cold transfer across unseen scenarios.',
    };
  }
  if (correct >= 22) {
    return {
      label: 'Inconclusive',
      textClass: 'text-accent',
      summary: '22–25 / 30 — close, with specific gaps worth tightening before exam day.',
    };
  }
  return {
    label: 'Not yet',
    textClass: 'text-danger',
    summary: '0–21 / 30 — build more task mastery and run timed simulations.',
  };
}

export function ExamSession({
  initialDraft,
  initialFinalized = null,
  onSaveDraft,
  onFinalize,
  onOpenTaskBrief,
  onExit,
  isRetake = false,
}: ExamSessionProps) {
  const instanceId = useId();
  const reviewDialogTitleId = `${instanceId}-review-dialog-title`;
  const selectHintId = `${instanceId}-select-hint`;
  const activeArtifactId = `${instanceId}-active-artifact`;

  const [draft, setDraft] = useState<ExamDraft>(initialDraft);
  const latestDraftRef = useRef<ExamDraft>(initialDraft);

  const [finalized, setFinalized] = useState<FinalizedExamPayload | null>(
    initialFinalized,
  );
  const [timedOut, setTimedOut] = useState(Boolean(initialFinalized?.timedOut));
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [finalizeError, setFinalizeError] = useState<string | null>(null);
  const finalizingRef = useRef(Boolean(initialFinalized));
  const autoTimeoutTriedRef = useRef(false);

  const [remainingMs, setRemainingMs] = useState<number>(() =>
    Math.max(0, Date.parse(initialDraft.deadlineAt) - Date.now()),
  );
  const [timerAnnouncement, setTimerAnnouncement] = useState('');
  const announcedThresholdsRef = useRef<Set<number>>(
    new Set(
      TIMER_THRESHOLDS.filter(
        (t) =>
          Math.max(0, Date.parse(initialDraft.deadlineAt) - Date.now()) <
          t.ms - 5_000,
      ).map((t) => t.minutes),
    ),
  );

  const [scenarioOpen, setScenarioOpen] = useState(true);
  const [navigatorFilter, setNavigatorFilter] =
    useState<NavigatorFilter>('all');
  const [confirmingUnansweredSubmit, setConfirmingUnansweredSubmit] =
    useState(false);
  const [postExamFilter, setPostExamFilter] = useState<PostExamFilter>('all');

  const reviewDialogRef = useRef<HTMLDialogElement>(null);
  const dialogBackdropPointer = useRef<number | null>(null);
  const stemHeadingRef = useRef<HTMLHeadingElement>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);

  const questions = useMemo(
    () =>
      draft.questionIds
        .map((id) => getQuestionById(id))
        .filter((q): q is QuestionItem => Boolean(q)),
    [draft.questionIds],
  );

  const safeIndex = Math.min(
    Math.max(0, draft.position),
    Math.max(0, questions.length - 1),
  );
  const question = questions[safeIndex];

  const examTitle = getExamTitle(draft);
  const examTimeLimitLabel = formatTimer(
    Math.max(0, Date.parse(draft.deadlineAt) - Date.parse(draft.startedAt)),
  );

  const commitDraft = useCallback(
    (nextDraft: ExamDraft) => {
      latestDraftRef.current = nextDraft;
      setDraft(nextDraft);
      void onSaveDraft(nextDraft);
    },
    [onSaveDraft],
  );

  const runFinalize = useCallback(
    async (targetDraft: ExamDraft, fromTimeout = false) => {
      if (finalizingRef.current) return;
      finalizingRef.current = true;
      setIsFinalizing(true);
      setFinalizeError(null);
      if (fromTimeout) {
        setTimedOut(true);
      }
      if (reviewDialogRef.current?.open) {
        reviewDialogRef.current.close();
      }

      try {
        const payload = await onFinalize(targetDraft, { timedOut: fromTimeout });
        // Review exactly what was recorded, which may include answers saved before a reload.
        const { answers, flags } = payload.result;
        if (answers) {
          const recorded = { ...latestDraftRef.current, answers, flags: flags ?? latestDraftRef.current.flags };
          latestDraftRef.current = recorded;
          setDraft(recorded);
        }
        setFinalized(payload);
        window.scrollTo({ top: 0, behavior: 'instant' });
      } catch (err) {
        finalizingRef.current = false;
        setFinalizeError(
          err instanceof Error
            ? `Couldn't finalize your exam (${err.message}). Tap Retry to submit.`
            : "Couldn't finalize your exam. Tap Retry to submit.",
        );
      } finally {
        setIsFinalizing(false);
      }
    },
    [onFinalize],
  );

  // Wall-clock countdown (no pause) + visibilitychange sync + accessible threshold announcements
  useEffect(() => {
    if (finalized) return;

    const syncClock = () => {
      const currentDraft = latestDraftRef.current;
      const left = Math.max(
        0,
        Date.parse(currentDraft.deadlineAt) - Date.now(),
      );
      setRemainingMs(left);

      if (left <= 0) {
        // Submit automatically once; if that fails, the learner retries with the Retry button
        // instead of a new attempt (and a cleared error) every tick. A manual submit still in
        // flight is left to finish; if it fails, the next tick makes the timed-out attempt.
        if (!autoTimeoutTriedRef.current && !finalizingRef.current) {
          autoTimeoutTriedRef.current = true;
          void runFinalize(currentDraft, true);
        }
        return;
      }

      for (const threshold of TIMER_THRESHOLDS) {
        if (
          left <= threshold.ms &&
          !announcedThresholdsRef.current.has(threshold.minutes)
        ) {
          announcedThresholdsRef.current.add(threshold.minutes);
          setTimerAnnouncement(threshold.message);
        }
      }
    };

    syncClock();
    const interval = window.setInterval(syncClock, 1000);
    document.addEventListener('visibilitychange', syncClock);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', syncClock);
    };
  }, [finalized, runFinalize]);

  useEffect(() => {
    if (finalized) {
      resultsHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [finalized]);

  const questionStatuses = useMemo(
    () =>
      questions.map((q, index) => {
        const selected = draft.answers[q.id] ?? [];
        const isComplete = selected.length === q.selectCount;
        const isFlagged = draft.flags.includes(q.id);
        return {
          question: q,
          index,
          selected,
          isComplete,
          isFlagged,
        };
      }),
    [questions, draft.answers, draft.flags],
  );

  const answeredCount = useMemo(
    () => questionStatuses.filter((s) => s.isComplete).length,
    [questionStatuses],
  );
  const unansweredCount = questions.length - answeredCount;
  const flaggedSet = useMemo(() => new Set(draft.flags), [draft.flags]);
  const flaggedCount = useMemo(
    () => questionStatuses.filter((s) => s.isFlagged).length,
    [questionStatuses],
  );

  const filteredNavigatorItems = useMemo(() => {
    if (navigatorFilter === 'flagged') {
      return questionStatuses.filter((s) => s.isFlagged);
    }
    if (navigatorFilter === 'unanswered') {
      return questionStatuses.filter((s) => !s.isComplete);
    }
    return questionStatuses;
  }, [questionStatuses, navigatorFilter]);

  /** After the deadline answers are final, even while a failed submit waits for Retry. */
  const isPastDeadline = () => Date.now() >= Date.parse(latestDraftRef.current.deadlineAt);

  const handleSelectOption = (optionId: OptionId) => {
    if (finalized || isFinalizing || !question || isPastDeadline()) return;
    const currentSelected = draft.answers[question.id] ?? [];
    let nextSelected: OptionId[];

    if (question.selectCount === 1) {
      nextSelected = [optionId];
    } else if (currentSelected.includes(optionId)) {
      nextSelected = currentSelected.filter((id) => id !== optionId);
    } else if (currentSelected.length < question.selectCount) {
      nextSelected = [...currentSelected, optionId];
    } else {
      return;
    }

    setConfirmingUnansweredSubmit(false);
    commitDraft({
      ...draft,
      position: safeIndex,
      answers: {
        ...draft.answers,
        [question.id]: nextSelected,
      },
    });
  };

  const handleToggleFlag = () => {
    if (finalized || isFinalizing || !question || isPastDeadline()) return;
    const currentlyFlagged = flaggedSet.has(question.id);
    const nextFlags = currentlyFlagged
      ? draft.flags.filter((id) => id !== question.id)
      : [...draft.flags, question.id];
    commitDraft({
      ...draft,
      position: safeIndex,
      flags: nextFlags,
    });
  };

  const goToQuestion = (nextIndex: number) => {
    if (finalized || isFinalizing || questions.length === 0) return;
    const clamped = Math.min(Math.max(0, nextIndex), questions.length - 1);
    setConfirmingUnansweredSubmit(false);
    commitDraft({
      ...draft,
      position: clamped,
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.requestAnimationFrame(() => {
      stemHeadingRef.current?.focus({ preventScroll: true });
    });
  };

  const openReviewDialog = () => {
    setConfirmingUnansweredSubmit(false);
    const dialog = reviewDialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    }
  };

  const closeReviewDialog = () => {
    setConfirmingUnansweredSubmit(false);
    reviewDialogRef.current?.close();
  };

  const handleRequestSubmitExam = () => {
    if (unansweredCount > 0 && !confirmingUnansweredSubmit) {
      setConfirmingUnansweredSubmit(true);
      return;
    }
    void runFinalize(latestDraftRef.current, false);
  };

  const handleDialogPointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    if (
      'closedBy' in event.currentTarget ||
      !event.isPrimary ||
      event.button !== 0
    ) {
      return;
    }
    dialogBackdropPointer.current = isOutsideDialog(event)
      ? event.pointerId
      : null;
  };

  const handleDialogPointerUp = (event: PointerEvent<HTMLDialogElement>) => {
    if (dialogBackdropPointer.current !== event.pointerId) return;
    dialogBackdropPointer.current = null;
    if (isOutsideDialog(event)) {
      closeReviewDialog();
    }
  };

  /* ================= POST-FINALIZE RESULTS & REVIEW ================= */
  if (finalized) {
    const { result, score } = finalized;
    const totalCount = questions.length || result.totalQuestions;
    const avgPaceMs = totalCount > 0 ? result.durationMs / totalCount : 0;
    const checkpointBand =
      draft.mode === 'checkpoint'
        ? getCheckpointBand(score.correctCount)
        : null;
    const simulationPassed =
      draft.mode !== 'checkpoint' &&
      score.correctCount >= 51 &&
      result.durationMs <= 120 * 60 * 1000;
    const scaled = scaledStyleScore(score.correctCount, totalCount);
    const scenarioBreakdown = (
      draft.drawnScenarios.length > 0
        ? draft.drawnScenarios
        : SCENARIOS.map(({ id }) => id)
    )
      .map((scenarioId) => {
        const items = score.perQuestion.filter(
          (item) => item.question.scenarioId === scenarioId,
        );
        return {
          scenario: getScenarioMeta(scenarioId),
          correct: items.filter((item) => item.isCorrect).length,
          total: items.length,
        };
      })
      .filter(({ total }) => total > 0);

    const indexedQuestions = score.perQuestion.map((item, idx) => ({
      ...item,
      originalNumber: idx + 1,
      wasFlagged: flaggedSet.has(item.question.id),
    }));

    const filteredReview = indexedQuestions.filter((item) => {
      if (postExamFilter === 'missed') return !item.isCorrect;
      if (postExamFilter === 'correct') return item.isCorrect;
      if (postExamFilter === 'flagged') return item.wasFlagged;
      return true;
    });

    return (
      <div className="min-h-dvh bg-canvas px-4 pt-safe pb-sheet-safe">
        <div className="mx-auto max-w-prose divide-y divide-border-subtle">
          <header className="py-5">
            <p className="text-xs font-semibold tracking-wider text-accent uppercase">
              {examTitle} complete
            </p>
            <h1
              ref={resultsHeadingRef}
              tabIndex={-1}
              className="mt-1 text-2xl font-bold text-foreground outline-none"
            >
              {examTitle} Results
            </h1>
            {timedOut && (
              <p
                role="status"
                className="mt-2 text-sm font-medium text-secondary"
              >
                Time expired — your saved answers were submitted automatically.
              </p>
            )}
            {isRetake && (
              <p className="mt-2 rounded-xl border border-border-subtle bg-surface p-3 text-sm leading-relaxed text-secondary">
                <strong className="font-semibold text-foreground">Retake.</strong>{' '}
                Scores after the first attempt are not predictive — you have
                seen these questions before. Use this run to review, not to
                judge readiness.
              </p>
            )}
          </header>

          {/* Score, Duration, and Checkpoint Band / Simulation Benchmark */}
          <section className="space-y-4 py-5">
            <dl
              className={`grid grid-cols-2 gap-4 ${
                checkpointBand ? 'sm:grid-cols-3' : 'sm:grid-cols-4'
              }`}
            >
              <div>
                <dt className="text-xs text-muted-foreground">Score</dt>
                <dd className="mt-0.5 font-mono text-2xl font-bold text-foreground">
                  {score.correctCount} / {totalCount}
                </dd>
                <dd className="text-xs text-secondary">
                  {totalCount > 0
                    ? `${Math.round((score.correctCount / totalCount) * 100)}%`
                    : '0%'}
                  {score.blankCount > 0 ? ` · ${score.blankCount} unanswered` : ''}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-muted-foreground">Duration</dt>
                <dd className="mt-0.5 font-mono text-2xl font-bold text-foreground">
                  {formatTimer(result.durationMs)}
                </dd>
                <dd className="text-xs text-muted-foreground">
                  of {examTimeLimitLabel} ({formatPace(avgPaceMs)} / Q)
                </dd>
              </div>

              {!checkpointBand && (
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Scaled-style score
                  </dt>
                  <dd className="mt-0.5 font-mono text-2xl font-bold text-foreground">
                    {scaled}
                  </dd>
                  <dd className="text-xs text-muted-foreground">
                    Illustrative linear conversion
                  </dd>
                </div>
              )}

              {checkpointBand ? (
                <div className="col-span-2 sm:col-span-1">
                  <dt className="text-xs text-muted-foreground">
                    Cold Checkpoint band
                  </dt>
                  <dd
                    className={`mt-0.5 text-2xl font-bold ${checkpointBand.textClass}`}
                  >
                    {checkpointBand.label}
                  </dd>
                  <dd className="text-xs text-muted-foreground">
                    ≥26 Strong · 22–25 Inconclusive · ≤21 Not yet
                  </dd>
                </div>
              ) : (
                <div>
                  <dt className="text-xs text-muted-foreground">
                    Readiness benchmark
                  </dt>
                  <dd
                    className={`mt-0.5 text-lg font-bold ${
                      simulationPassed ? 'text-success' : 'text-accent'
                    }`}
                  >
                    {simulationPassed
                      ? 'Passed (≥51/60)'
                      : `${Math.max(0, 51 - score.correctCount)} short of 51/60`}
                  </dd>
                  <dd className="text-xs text-muted-foreground">
                    Target ≥51/60 within 120:00
                  </dd>
                </div>
              )}
            </dl>

            {!checkpointBand && (
              <p className="text-xs leading-relaxed text-muted-foreground">
                The scaled-style number is an illustrative linear conversion
                onto 100–1000; Anthropic does not publish how raw answers map
                to its scale. The official passing score is 720 on
                Anthropic&apos;s scale. This app uses a separate practice
                target of 51/60.
              </p>
            )}

            {checkpointBand && (
              <div className="rounded-xl border border-border-subtle bg-surface p-3.5 text-sm leading-relaxed text-secondary">
                <p className="font-medium text-foreground">
                  {checkpointBand.summary}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  All 30 Cold Checkpoint questions are now unlocked in your
                  practice pool for spaced review and scenario drills.
                </p>
              </div>
            )}
          </section>

          {/* Domain Breakdown */}
          <section className="space-y-3 py-5">
            <h2 className="text-lg font-semibold text-foreground">
              Domain breakdown
            </h2>
            <ul role="list" className="divide-y divide-border-subtle">
              {DOMAINS.map((domain) => {
                const breakdown = score.domainBreakdown[domain.id] ?? {
                  correct: 0,
                  total: 0,
                };
                const pct =
                  breakdown.total > 0
                    ? Math.round((breakdown.correct / breakdown.total) * 100)
                    : 0;
                return (
                  <li
                    key={domain.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <span className="text-foreground">
                      {domain.shortTitle}{' '}
                      <span className="text-xs text-muted-foreground">
                        ({domain.weight}%)
                      </span>
                    </span>
                    <span className="font-mono text-xs font-semibold text-foreground">
                      {breakdown.total > 0
                        ? `${breakdown.correct}/${breakdown.total} (${pct}%)`
                        : '—'}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Scenario Breakdown */}
          {scenarioBreakdown.length > 0 && (
            <section className="space-y-3 py-5">
              <h2 className="text-lg font-semibold text-foreground">
                Scenario breakdown
              </h2>
              <ul role="list" className="divide-y divide-border-subtle">
                {scenarioBreakdown.map(({ scenario, correct, total }) => (
                  <li
                    key={scenario.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-sm"
                  >
                    <span className="min-w-0 text-foreground">
                      <span className="font-mono text-xs text-muted-foreground">
                        S{scenario.number}
                      </span>{' '}
                      {scenario.title}
                    </span>
                    <span className="shrink-0 font-mono text-xs font-semibold text-foreground">
                      {correct}/{total} ({Math.round((correct / total) * 100)}%)
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Filterable Per-Question Review */}
          <section className="space-y-3 py-5">
            <div className="space-y-2.5">
              <h2 className="text-lg font-semibold text-foreground">
                Question review ({filteredReview.length})
              </h2>
              <div
                role="group"
                aria-label="Filter reviewed questions"
                className="flex flex-wrap gap-1.5"
              >
                {(
                  [
                    ['all', `All (${indexedQuestions.length})`],
                    [
                      'missed',
                      `Missed (${indexedQuestions.length - score.correctCount})`,
                    ],
                    ['correct', `Correct (${score.correctCount})`],
                    ...(flaggedCount > 0
                      ? [
                          ['flagged', `Flagged (${flaggedCount})`] as [
                            PostExamFilter,
                            string,
                          ],
                        ]
                      : []),
                  ] as [PostExamFilter, string][]
                ).map(([filterKey, label]) => (
                  <button
                    key={filterKey}
                    type="button"
                    aria-pressed={postExamFilter === filterKey}
                    onClick={() => setPostExamFilter(filterKey)}
                    className={`min-h-11 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      postExamFilter === filterKey
                        ? 'border-accent bg-surface-elevated text-accent'
                        : 'border-border-subtle bg-surface text-secondary hover:text-foreground'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="divide-y divide-border-subtle border-y border-border-subtle">
              {filteredReview.map((item) => {
                const sc = getScenarioMeta(item.question.scenarioId);
                const sorted = sortReviewOptions(
                  item.question.options,
                  item.selected,
                );
                const reviewArtifactId = `${instanceId}-review-artifact-${item.question.id}`;
                const statusText = item.isCorrect
                  ? '✓ Correct'
                  : !item.isComplete
                    ? '✕ Unanswered'
                    : '✕ Missed';

                return (
                  <details key={item.question.id} className="group py-3.5">
                    <summary className="flex min-h-12 cursor-pointer list-none items-start justify-between gap-3 text-left">
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs">
                          <span
                            className={`font-semibold ${
                              item.isCorrect ? 'text-success' : 'text-danger'
                            }`}
                          >
                            {statusText}
                          </span>
                          <span className="text-muted-foreground">
                            Q {item.originalNumber} · S{sc.number}{' '}
                            {sc.shortTitle} · Lesson {item.question.taskId}
                          </span>
                          {item.question.selectCount > 1 && (
                            <span className="text-accent">
                              {formatSelectLabel(item.question.selectCount)}
                            </span>
                          )}
                          {item.wasFlagged && (
                            <span className="text-accent">⚑ Flagged</span>
                          )}
                        </span>
                        <span className="mt-1 block text-sm font-medium text-foreground">
                          <InlineCodeText text={item.question.stem} />
                        </span>
                      </span>
                      <ChevronDown
                        aria-hidden="true"
                        className="mt-1 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                      />
                    </summary>

                    <div className="mt-3 space-y-3 border-t border-border-subtle pt-3">
                      {item.question.artifact && (
                        <figure className="min-w-0">
                          <figcaption
                            id={reviewArtifactId}
                            className="mb-1.5 font-mono text-xs font-semibold text-muted-foreground"
                          >
                            {item.question.artifact.label}
                          </figcaption>
                          <pre
                            role="region"
                            aria-labelledby={reviewArtifactId}
                            tabIndex={0}
                            className="max-w-full overflow-x-auto rounded-xl border border-border-subtle bg-surface p-3.5 font-mono text-xs leading-relaxed whitespace-pre text-foreground"
                          >
                            <code>{item.question.artifact.code}</code>
                          </pre>
                        </figure>
                      )}

                      {!item.isComplete && (
                        <p className="text-xs font-semibold text-danger">
                          {item.selected.length === 0
                            ? 'No option selected (scored incorrect).'
                            : `Incomplete selection: picked ${item.selected.join(', ')} of ${item.question.selectCount} required options (scored incorrect).`}
                        </p>
                      )}

                      <p className="text-sm leading-relaxed text-secondary">
                        <InlineCodeText text={item.question.decisiveConstraint} />
                      </p>

                      <div className="divide-y divide-border-subtle">
                        {sorted.map((opt) => {
                          const picked = item.selected.includes(opt.id);
                          return (
                            <div key={opt.id} className="space-y-1 py-2.5 text-sm">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span
                                  className={`font-mono text-xs font-bold ${
                                    opt.isCorrect
                                      ? 'text-success'
                                      : 'text-danger'
                                  }`}
                                >
                                  {opt.isCorrect ? '✓' : '✕'} Option {opt.id}
                                </span>
                                {picked && (
                                  <span
                                    className={`text-xs font-semibold ${
                                      opt.isCorrect
                                        ? 'text-success'
                                        : 'text-danger'
                                    }`}
                                  >
                                    Your answer
                                  </span>
                                )}
                                {!picked && opt.isCorrect && (
                                  <span className="text-xs font-semibold text-accent">
                                    Correct answer
                                  </span>
                                )}
                              </div>

                              <p className="font-medium text-foreground">
                                <InlineCodeText text={opt.text} />
                              </p>

                              <p className="text-secondary">
                                <strong className="text-foreground">
                                  {opt.isCorrect
                                    ? 'Why it works.'
                                    : 'Why not.'}
                                </strong>{' '}
                                <InlineCodeText text={opt.rationale} />
                              </p>
                            </div>
                          );
                        })}
                      </div>

                      {item.question.driftNote && (
                        <p className="text-sm leading-relaxed text-secondary">
                          <strong className="font-semibold text-foreground">
                            On the exam vs. live docs:
                          </strong>{' '}
                          <InlineCodeText text={item.question.driftNote} />
                        </p>
                      )}

                      <div className="space-y-3 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenTaskBrief(item.question.taskId)
                          }
                          className="inline-flex min-h-11 items-center rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-accent transition-colors hover:bg-surface-elevated"
                        >
                          See Lesson {item.question.taskId}
                        </button>

                        <CitationList citations={item.question.citations} />
                      </div>
                    </div>
                  </details>
                );
              })}
            </div>
          </section>

          <div className="py-5">
            <button
              type="button"
              onClick={onExit}
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ================= EMPTY GUARD ================= */
  if (!question) {
    return (
      <div className="min-h-dvh bg-canvas px-4 pt-safe pb-sheet-safe">
        <div className="mx-auto max-w-prose space-y-4 py-8">
          <h1
            tabIndex={-1}
            className="text-xl font-bold text-foreground outline-none"
          >
            Exam questions unavailable
          </h1>
          <p className="text-sm text-secondary">
            This exam draft could not load its question set.
          </p>
          <button
            type="button"
            onClick={onExit}
            className="min-h-11 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground"
          >
            Back
          </button>
        </div>
      </div>
    );
  }

  /* ================= ACTIVE EXAM VIEW ================= */
  const scenario = getScenarioMeta(question.scenarioId);
  const scenarioBlockIndex = draft.drawnScenarios.indexOf(question.scenarioId);
  const scenarioBlockNumber =
    scenarioBlockIndex >= 0 ? scenarioBlockIndex + 1 : 1;
  const totalScenarioBlocks = Math.max(1, draft.drawnScenarios.length);
  const selectedIds = draft.answers[question.id] ?? [];
  const isFlagged = flaggedSet.has(question.id);
  const lowTime10 = remainingMs <= 10 * 60 * 1000;
  const lowTime5 = remainingMs <= 5 * 60 * 1000;
  const lowTime1 = remainingMs <= 60 * 1000;

  return (
    <div className="min-h-dvh bg-canvas pb-28">
      {/* Screen-reader polite announcement region for 10m, 5m, and 1m thresholds */}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      >
        {timerAnnouncement}
      </div>

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-canvas pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex min-h-13 max-w-lg items-center justify-between gap-2 px-3 py-1.5">
          <button
            type="button"
            onClick={onExit}
            aria-label="Leave exam — draft stays saved while clock continues"
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-2.5 py-1.5 text-xs font-semibold text-secondary transition-colors hover:border-border-strong hover:text-foreground"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>Leave</span>
          </button>

          <span className="truncate font-mono text-xs font-semibold text-foreground">
            Q {safeIndex + 1} / {questions.length}
          </span>

          {/* Accessible Wall-Clock Timer (never relies on color/weight alone) */}
          <span
            role="timer"
            aria-label="Time remaining"
            className={`inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border px-2.5 py-1.5 font-mono text-xs font-semibold ${
              lowTime5
                ? 'border-danger bg-surface-elevated text-danger'
                : lowTime10
                  ? 'border-accent bg-surface-elevated text-accent'
                  : 'border-border-subtle bg-surface text-foreground'
            }`}
          >
            {lowTime10 ? (
              <AlertTriangle
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0"
              />
            ) : (
              <Clock
                aria-hidden="true"
                className="h-3.5 w-3.5 shrink-0 text-muted-foreground"
              />
            )}
            <span>{formatTimer(remainingMs)}</span>
            {lowTime1 ? (
              <span className="font-sans text-xs font-bold uppercase">
                ≤1m
              </span>
            ) : lowTime5 ? (
              <span className="font-sans text-xs font-semibold">≤5m</span>
            ) : lowTime10 ? (
              <span className="font-sans text-xs font-semibold">≤10m</span>
            ) : null}
          </span>
        </div>
      </header>

      {/* Main Exam Question Body */}
      <div className="mx-auto max-w-prose space-y-4 px-4 pt-4">
        {finalizeError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger bg-surface px-3.5 py-3 text-sm text-foreground"
          >
            <span className="min-w-0 flex-1">{finalizeError}</span>
            <button
              type="button"
              disabled={isFinalizing}
              onClick={() => void runFinalize(latestDraftRef.current, timedOut)}
              className="min-h-11 shrink-0 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-foreground transition-colors hover:brightness-105 disabled:bg-surface-elevated disabled:text-muted-foreground"
            >
              Retry
            </button>
          </div>
        )}

        {/* Scenario Block Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-2.5">
          <div className="min-w-0 flex-1">
            <p className="font-mono text-xs text-muted-foreground">
              Q {safeIndex + 1} / {questions.length} · Scenario{' '}
              {scenarioBlockNumber} of {totalScenarioBlocks}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-foreground">
              {scenario.title}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {question.selectCount > 1 && (
              <span className="inline-flex items-center rounded-lg border border-accent bg-surface-elevated px-2.5 py-1 font-mono text-xs font-bold text-accent">
                {formatSelectLabel(question.selectCount)}
              </span>
            )}
            {isFlagged && (
              <span className="inline-flex items-center gap-1 rounded-lg border border-accent bg-surface-elevated px-2 py-1 text-xs font-semibold text-accent">
                <Flag aria-hidden="true" className="h-3 w-3" />
                <span>Flagged</span>
              </span>
            )}
          </div>
        </div>

        {/* Collapsible Scenario Brief */}
        <details
          open={scenarioOpen}
          onToggle={(e) => setScenarioOpen(e.currentTarget.open)}
          className="group border-b border-border-subtle pb-3"
        >
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-secondary hover:text-foreground">
            <span className="truncate">Scenario brief</span>
            <ChevronDown
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
            />
          </summary>
          <p className="mt-2 text-base leading-relaxed text-secondary">
            <InlineCodeText text={question.scenarioBrief} />
          </p>
        </details>

        {/* Code / Config / Trace Artifact Display — directly ABOVE stem, outside scenario brief */}
        {question.artifact && (
          <figure className="min-w-0">
            <figcaption
              id={activeArtifactId}
              className="mb-1.5 font-mono text-xs font-semibold text-muted-foreground"
            >
              {question.artifact.label}
            </figcaption>
            <pre
              role="region"
              aria-labelledby={activeArtifactId}
              tabIndex={0}
              className="max-w-full overflow-x-auto rounded-xl border border-border-subtle bg-surface p-3.5 font-mono text-xs leading-relaxed whitespace-pre text-foreground"
            >
              <code>{question.artifact.code}</code>
            </pre>
          </figure>
        )}

        {/* Question Stem */}
        <div>
          <h1
            ref={stemHeadingRef}
            tabIndex={-1}
            className="text-lg leading-snug font-semibold text-foreground outline-none"
          >
            <InlineCodeText text={question.stem} />
          </h1>

          {question.selectCount > 1 && (
            <p
              id={selectHintId}
              className="mt-1.5 text-sm font-medium text-accent"
            >
              {`${formatSelectLabel(question.selectCount)} answers (${selectedIds.length}/${question.selectCount} selected).`}
            </p>
          )}
        </div>

        {/* Option Cards */}
        <fieldset
          aria-describedby={question.selectCount > 1 ? selectHintId : undefined}
          className="space-y-2.5"
        >
          <legend className="sr-only">{question.stem}</legend>

          {question.options.map((opt) => {
            const isSelected = selectedIds.includes(opt.id);
            const inputId = `${instanceId}-exam-opt-${question.id}-${opt.id}`;

            return (
              <label
                key={opt.id}
                htmlFor={inputId}
                className={`flex min-h-13 cursor-pointer items-start gap-3 rounded-[14px] border p-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                  isSelected
                    ? 'border-accent bg-surface-elevated text-foreground'
                    : 'border-border-subtle bg-surface text-foreground hover:border-border-strong'
                }`}
              >
                <input
                  id={inputId}
                  name={`${instanceId}-exam-q-${question.id}`}
                  type={question.selectCount === 1 ? 'radio' : 'checkbox'}
                  checked={isSelected}
                  onChange={() => handleSelectOption(opt.id)}
                  className="sr-only"
                />

                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-bold ${
                    isSelected
                      ? 'border-accent bg-accent text-accent-foreground'
                      : 'border-border-strong bg-canvas text-secondary'
                  }`}
                >
                  {opt.id}
                </span>

                <span className="min-w-0 flex-1 text-base leading-relaxed">
                  <InlineCodeText text={opt.text} />
                </span>
              </label>
            );
          })}
        </fieldset>

        {safeIndex === questions.length - 1 && (
          <div className="pt-2">
            <button
              type="button"
              disabled={isFinalizing}
              onClick={openReviewDialog}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105 disabled:bg-surface-elevated disabled:text-muted-foreground"
            >
              <span>Review &amp; Submit Exam</span>
            </button>
          </div>
        )}
      </div>

      {/* 375px Bottom Action Bar: Prev, Flag, Review, Next (each min-h-11) */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-canvas px-3 pt-2 pb-safe">
        <div className="mx-auto grid max-w-prose grid-cols-4 gap-2">
          <button
            type="button"
            disabled={safeIndex === 0 || isFinalizing}
            onClick={() => goToQuestion(safeIndex - 1)}
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-border-subtle bg-surface px-2 py-2 text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated disabled:opacity-45"
          >
            <ChevronLeft aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            aria-pressed={isFlagged}
            disabled={isFinalizing}
            onClick={handleToggleFlag}
            className={`inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border px-2 py-2 text-xs font-semibold transition-colors ${
              isFlagged
                ? 'border-accent bg-surface-elevated text-accent'
                : 'border-border-subtle bg-surface text-foreground hover:border-border-strong hover:bg-surface-elevated'
            }`}
          >
            <Flag aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>Flag</span>
          </button>

          <button
            type="button"
            disabled={isFinalizing}
            onClick={openReviewDialog}
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl border border-border-strong bg-surface px-2 py-2 text-xs font-semibold text-accent transition-colors hover:bg-surface-elevated"
          >
            <LayoutGrid aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            <span>Review</span>
          </button>

          <button
            type="button"
            disabled={safeIndex >= questions.length - 1 || isFinalizing}
            onClick={() => goToQuestion(safeIndex + 1)}
            className="inline-flex min-h-11 items-center justify-center gap-1 rounded-xl bg-accent px-2 py-2 text-xs font-semibold text-accent-foreground transition-colors hover:brightness-105 disabled:bg-surface-elevated disabled:text-muted-foreground"
          >
            <span>Next</span>
            <ChevronRight aria-hidden="true" className="h-4 w-4 shrink-0" />
          </button>
        </div>
      </div>

      {/* Native Review Navigator Dialog */}
      <dialog
        ref={reviewDialogRef}
        aria-labelledby={reviewDialogTitleId}
        {...({ closedby: 'any' } as Record<string, string>)}
        onPointerDown={handleDialogPointerDown}
        onPointerUp={handleDialogPointerUp}
        onClose={() => setConfirmingUnansweredSubmit(false)}
        className="m-auto max-h-[88dvh] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto rounded-2xl border border-border-strong bg-surface p-4 text-foreground shadow-2xl"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2
              id={reviewDialogTitleId}
              className="text-lg font-bold text-foreground"
            >
              Review &amp; Submit
            </h2>
            <button
              type="button"
              aria-label="Close review navigator"
              onClick={closeReviewDialog}
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-secondary transition-colors hover:bg-surface-elevated hover:text-foreground"
            >
              <X aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>

          <p className="text-xs text-secondary">
            <span className="font-mono font-semibold text-foreground">
              {answeredCount}/{questions.length}
            </span>{' '}
            answered ·{' '}
            <span className="font-mono font-semibold text-foreground">
              {unansweredCount}
            </span>{' '}
            unanswered ·{' '}
            <span className="font-mono font-semibold text-foreground">
              {flaggedCount}
            </span>{' '}
            flagged
          </p>

          {/* Filter Chips: All / Flagged / Unanswered */}
          <div
            role="group"
            aria-label="Filter navigator questions"
            className="flex flex-wrap gap-1.5"
          >
            {(
              [
                ['all', `All (${questions.length})`],
                ['flagged', `Flagged (${flaggedCount})`],
                ['unanswered', `Unanswered (${unansweredCount})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={navigatorFilter === key}
                onClick={() => setNavigatorFilter(key)}
                className={`min-h-11 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  navigatorFilter === key
                    ? 'border-accent bg-surface-elevated text-accent'
                    : 'border-border-subtle bg-canvas text-secondary hover:text-foreground'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Icon Legend (non-color cues) */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Check aria-hidden="true" className="h-3.5 w-3.5 text-success" />
              <span>Answered</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <CircleDashed
                aria-hidden="true"
                className="h-3.5 w-3.5 text-secondary"
              />
              <span>Unanswered</span>
            </span>
            <span className="inline-flex items-center gap-1">
              <Flag aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
              <span>Flagged</span>
            </span>
          </div>

          {/* 5-Column Question Grid */}
          {filteredNavigatorItems.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No questions match this filter.
            </p>
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {filteredNavigatorItems.map((item) => {
                const isCurrent = item.index === safeIndex;
                const partialSelect =
                  !item.isComplete && item.selected.length > 0;
                const statusDescription = item.isComplete
                  ? 'Answered'
                  : partialSelect
                    ? `Unanswered (${item.selected.length} of ${item.question.selectCount} selected)`
                    : 'Unanswered';
                const ariaLabel = `Question ${item.index + 1}${
                  isCurrent ? ', current' : ''
                }: ${statusDescription}${item.isFlagged ? ', Flagged' : ''}`;

                return (
                  <button
                    key={item.question.id}
                    type="button"
                    aria-label={ariaLabel}
                    aria-current={isCurrent ? 'step' : undefined}
                    onClick={() => {
                      closeReviewDialog();
                      goToQuestion(item.index);
                    }}
                    className={`flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-xl border px-1 py-1 font-mono text-xs font-semibold transition-colors ${
                      isCurrent
                        ? 'border-accent bg-surface-elevated text-accent'
                        : item.isComplete
                          ? 'border-border-strong bg-surface-elevated text-foreground hover:border-accent'
                          : 'border-border-subtle bg-canvas text-secondary hover:border-border-strong hover:text-foreground'
                    }`}
                  >
                    <span>{item.index + 1}</span>
                    <span
                      aria-hidden="true"
                      className="flex items-center justify-center gap-1"
                    >
                      {item.isComplete ? (
                        <Check className="h-3 w-3 text-success" />
                      ) : (
                        <CircleDashed className="h-3 w-3 text-muted-foreground" />
                      )}
                      {item.isFlagged && (
                        <Flag className="h-3 w-3 text-accent" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Unanswered Warning + Submit Exam Action */}
          <div className="space-y-3 border-t border-border-subtle pt-3.5">
            {unansweredCount > 0 && (
              <div
                role="status"
                className="rounded-xl border border-accent bg-canvas p-3 text-xs leading-relaxed text-secondary"
              >
                <strong className="font-semibold text-accent">
                  {unansweredCount}{' '}
                  {unansweredCount === 1
                    ? 'question is unanswered'
                    : 'questions are unanswered'}
                  .
                </strong>{' '}
                Blank and incomplete multi-select questions are scored as
                incorrect.
              </div>
            )}

            {confirmingUnansweredSubmit && unansweredCount > 0 ? (
              <div className="space-y-2.5">
                <p className="text-sm font-semibold text-foreground">
                  Submit anyway with {unansweredCount} unanswered{' '}
                  {unansweredCount === 1 ? 'question' : 'questions'}?
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmingUnansweredSubmit(false)}
                    className="min-h-11 rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-surface-elevated"
                  >
                    Keep reviewing
                  </button>
                  <button
                    type="button"
                    disabled={isFinalizing}
                    onClick={handleRequestSubmitExam}
                    className="min-h-11 rounded-xl bg-accent px-3 py-2 text-xs font-semibold text-accent-foreground transition-colors hover:brightness-105 disabled:bg-surface-elevated disabled:text-muted-foreground"
                  >
                    Submit Exam
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={isFinalizing}
                onClick={handleRequestSubmitExam}
                className="flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 py-3 text-sm font-semibold text-accent-foreground transition-colors hover:brightness-105 disabled:bg-surface-elevated disabled:text-muted-foreground"
              >
                Submit Exam
              </button>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
