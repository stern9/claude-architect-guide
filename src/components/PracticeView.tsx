import {
  useEffect,
  useId,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  ChevronRight,
  Clock,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  SCENARIOS,
  type AttemptRecord,
  type ExamDraft,
  type ExamResult,
  type FlipPair,
  type QuestionItem,
  type ScenarioId,
} from '../types/content';
import { UI_COPY } from '../copy';
import { ALL_FLIP_PAIRS, FIXED_MOCKS, getQuestionById } from '../data';
import {
  buildScenarioSprint,
  getFixedMockResults,
  type CheckpointSummary,
} from '../engine';
import {
  formatTimer,
  getDomainMeta,
  getExamTitle,
  getScenarioMeta,
} from './formatters';

export type PracticeSubView = 'menu' | 'flips' | 'sprint' | 'saved';

interface PracticeViewProps {
  subView: PracticeSubView;
  onSubViewChange: (subView: PracticeSubView) => void;
  practiceQuestions: QuestionItem[];
  dueCount: number;
  unseenCount: number;
  attempts: AttemptRecord[];
  flaggedQuestionIds: string[];
  examDraft: ExamDraft | null;
  checkpointReleased: boolean;
  checkpointSummary: CheckpointSummary;
  canStartCheckpoint: boolean;
  onResumeExam: () => void;
  onDiscardExamDraft: (releaseCheckpoint?: boolean) => void;
  /** Fixed mocks: end the sitting now and score the saved answers (no discard). */
  onEndAndSubmitExamDraft: () => void;
  onStartSmartQueue: () => void;
  onLaunchFlipPair: (pair: FlipPair) => void;
  onStartScenarioSprint: (scenarioIds: ScenarioId[]) => void;
  onStartExamSimulation: () => void;
  onStartColdCheckpoint: () => void;
  onStartSavedReview: (questions: QuestionItem[]) => void;
  onToggleFlag: (questionId: string) => void;
  examResults: ExamResult[];
  onStartFixedMock: (formId: string) => void;
  onReviewExamResult: (resultId: string) => void;
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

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

function formatCheckpointBand(
  band: CheckpointSummary['band'],
): { label: string; textClass: string } {
  switch (band) {
    case 'strong':
      return { label: 'Strong', textClass: 'text-success' };
    case 'inconclusive':
      return { label: 'Inconclusive', textClass: 'text-accent' };
    case 'not-yet':
      return { label: 'Not yet', textClass: 'text-danger' };
    default:
      return { label: 'Completed', textClass: 'text-secondary' };
  }
}

export function PracticeView({
  subView,
  onSubViewChange,
  practiceQuestions,
  dueCount,
  unseenCount,
  attempts,
  flaggedQuestionIds,
  examDraft,
  checkpointReleased,
  checkpointSummary,
  canStartCheckpoint,
  onResumeExam,
  onDiscardExamDraft,
  onEndAndSubmitExamDraft,
  onStartSmartQueue,
  onLaunchFlipPair,
  onStartScenarioSprint,
  onStartExamSimulation,
  onStartColdCheckpoint,
  onStartSavedReview,
  onToggleFlag,
  examResults,
  onStartFixedMock,
  onReviewExamResult,
}: PracticeViewProps) {
  const discardDialogTitleId = useId();
  const discardDialogRef = useRef<HTMLDialogElement>(null);
  const dialogBackdropPointer = useRef<number | null>(null);

  const [flipScenarioFilter, setFlipScenarioFilter] = useState<
    ScenarioId | 'all'
  >('all');
  const [selectedSprintScenarios, setSelectedSprintScenarios] = useState<
    ScenarioId[]
  >([SCENARIOS[0].id, SCENARIOS[1].id, SCENARIOS[2].id, SCENARIOS[4].id]);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (!examDraft) return;
    const sync = () => setNowMs(Date.now());
    sync();
    const interval = window.setInterval(sync, 1000);
    document.addEventListener('visibilitychange', sync);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [examDraft]);

  const latestByQuestion = new Map<string, AttemptRecord>();
  for (const att of attempts) {
    const prev = latestByQuestion.get(att.questionId);
    if (!prev || Date.parse(att.timestamp) >= Date.parse(prev.timestamp)) {
      latestByQuestion.set(att.questionId, att);
    }
  }

  const flaggedQuestions = practiceQuestions.filter((q) =>
    flaggedQuestionIds.includes(q.id),
  );

  const visibleFlipPairs =
    flipScenarioFilter === 'all'
      ? ALL_FLIP_PAIRS
      : ALL_FLIP_PAIRS.filter((p) => p.scenarioId === flipScenarioFilter);

  const sprintPreviewQuestions = buildScenarioSprint(
    practiceQuestions,
    selectedSprintScenarios,
    15,
    attempts,
  );

  const toggleSprintScenario = (id: ScenarioId) => {
    setSelectedSprintScenarios((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const formatAttemptStatus = (questionId: string, label: string) => {
    const rec = latestByQuestion.get(questionId);
    if (!rec) {
      return (
        <span className="font-mono text-xs text-muted-foreground">
          {label}: Unseen
        </span>
      );
    }
    return rec.isCorrect ? (
      <span className="font-mono text-xs text-success">{label}: ✓</span>
    ) : (
      <span className="font-mono text-xs text-danger">{label}: ✕</span>
    );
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
    if (isOutsideDialog(event)) event.currentTarget.close();
  };

  /* ================= SUB-VIEW 1: ORIGINAL -> TWIST PAIRS ================= */
  if (subView === 'flips') {
    return (
      <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
        <div className="pt-1">
          <button
            type="button"
            onClick={() => onSubViewChange('menu')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>Back</span>
          </button>

          <h1
            tabIndex={-1}
            className="mt-3 text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
          >
            {UI_COPY.activities.flipPairs.title} ({ALL_FLIP_PAIRS.length})
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {UI_COPY.activities.flipPairs.guidance}
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter pairs by scenario"
          className="flex flex-wrap gap-1.5"
        >
          <button
            type="button"
            aria-pressed={flipScenarioFilter === 'all'}
            onClick={() => setFlipScenarioFilter('all')}
            className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              flipScenarioFilter === 'all'
                ? 'border-accent bg-surface-elevated text-accent'
                : 'border-border-subtle bg-surface text-secondary hover:border-border-strong hover:text-foreground'
            }`}
          >
            All ({ALL_FLIP_PAIRS.length})
          </button>

          {SCENARIOS.map((sc) => {
            const count = ALL_FLIP_PAIRS.filter(
              (p) => p.scenarioId === sc.id,
            ).length;
            const active = flipScenarioFilter === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFlipScenarioFilter(sc.id)}
                className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-accent bg-surface-elevated text-accent'
                    : 'border-border-subtle bg-surface text-secondary hover:border-border-strong hover:text-foreground'
                }`}
              >
                S{sc.number} {sc.shortTitle} ({count})
              </button>
            );
          })}
        </div>

        <div className="divide-y divide-border-subtle border-y border-border-subtle">
          {visibleFlipPairs.map((pair) => {
            const scenario = getScenarioMeta(pair.scenarioId);
            const domain = getDomainMeta(pair.domainId);

            return (
              <article key={pair.pairId} className="space-y-2.5 py-4">
                <p className="font-mono text-xs text-muted-foreground">
                  Lesson {pair.taskId} · S{scenario.number}{' '}
                  {scenario.shortTitle} · {domain.shortTitle}
                </p>

                <h2 className="text-base leading-snug font-semibold text-foreground">
                  {pair.title}
                </h2>

                <p className="text-sm leading-snug text-secondary">
                  <strong className="font-semibold text-accent">Twist:</strong>{' '}
                  {pair.changedConstraintLabel}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-3">
                    {formatAttemptStatus(pair.base.id, 'Original')}
                    {formatAttemptStatus(pair.flipped.id, 'Twist')}
                  </div>

                  <button
                    type="button"
                    aria-label={`Practice pair: ${pair.title}`}
                    onClick={() => onLaunchFlipPair(pair)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold text-accent transition-colors hover:bg-surface-elevated"
                  >
                    <span>Practice pair</span>
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  /* ================= SUB-VIEW 2: TIMED SCENARIO PRACTICE ================= */
  if (subView === 'sprint') {
    return (
      <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
        <div className="pt-1">
          <button
            type="button"
            onClick={() => onSubViewChange('menu')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>Back</span>
          </button>

          <h1
            tabIndex={-1}
            className="mt-3 text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
          >
            {UI_COPY.activities.scenarioSprint.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {UI_COPY.activities.scenarioSprint.guidance}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>Select 1 to 4 scenarios (2:00/question pace clock)</span>
          <span className="font-mono font-semibold text-accent">
            {selectedSprintScenarios.length}/4 selected
          </span>
        </div>

        <fieldset className="divide-y divide-border-subtle border-y border-border-subtle">
          <legend className="sr-only">
            Choose 1 to 4 scenarios for timed practice
          </legend>

          {SCENARIOS.map((sc) => {
            const isSelected = selectedSprintScenarios.includes(sc.id);
            const count = practiceQuestions.filter(
              (q) => q.scenarioId === sc.id,
            ).length;
            const inputId = `sprint-sc-${sc.id}`;

            return (
              <label
                key={sc.id}
                htmlFor={inputId}
                className="flex min-h-14 cursor-pointer items-start gap-3 py-3.5 transition-colors hover:bg-surface/60"
              >
                <input
                  id={inputId}
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleSprintScenario(sc.id)}
                  className="mt-1 h-5 w-5 shrink-0 rounded border-border-strong bg-surface accent-accent"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-base font-semibold text-foreground">
                      S{sc.number}. {sc.title}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {count} Qs
                    </span>
                  </span>
                  <span className="mt-0.5 block text-sm leading-snug text-secondary">
                    {sc.summary}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>

        <button
          type="button"
          disabled={sprintPreviewQuestions.length === 0}
          onClick={() => onStartScenarioSprint(selectedSprintScenarios)}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105 disabled:bg-surface-elevated disabled:text-muted-foreground"
        >
          <Play aria-hidden="true" className="h-4 w-4 fill-current" />
          <span>
            Start timed practice ({sprintPreviewQuestions.length} questions)
          </span>
        </button>
      </div>
    );
  }

  /* ================= SUB-VIEW 3: SAVED QUESTIONS ================= */
  if (subView === 'saved') {
    return (
      <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
        <div className="pt-1">
          <button
            type="button"
            onClick={() => onSubViewChange('menu')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>Back</span>
          </button>

          <h1
            tabIndex={-1}
            className="mt-3 text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
          >
            {UI_COPY.activities.savedQuestions.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {UI_COPY.activities.savedQuestions.guidance}
          </p>
        </div>

        {flaggedQuestions.length === 0 ? (
          <div className="space-y-2 border-y border-border-subtle py-6">
            <div className="flex items-center gap-2 text-foreground">
              <Bookmark aria-hidden="true" className="h-5 w-5 text-accent" />
              <h2 className="text-base font-semibold">
                No saved questions yet
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-secondary">
              While practicing, tap the{' '}
              <strong className="font-mono text-foreground">⋯</strong> menu in
              the top-right corner and choose{' '}
              <strong className="text-foreground">Save question</strong> to
              bookmark tricky items here.
            </p>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onStartSavedReview(flaggedQuestions)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105"
            >
              <Play aria-hidden="true" className="h-4 w-4 fill-current" />
              <span>Practice all saved ({flaggedQuestions.length})</span>
            </button>

            <ul
              role="list"
              className="divide-y divide-border-subtle border-y border-border-subtle"
            >
              {flaggedQuestions.map((q) => {
                const sc = getScenarioMeta(q.scenarioId);
                return (
                  <li key={q.id} className="space-y-2.5 py-4">
                    <p className="font-mono text-xs text-muted-foreground">
                      Lesson {q.taskId} · S{sc.number} {sc.shortTitle}
                      {q.selectCount > 1 ? ` · Choose ${q.selectCount}` : ''}
                    </p>
                    <p className="text-base leading-snug font-medium text-foreground">
                      {q.stem}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onStartSavedReview([q])}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold text-accent transition-colors hover:bg-surface-elevated"
                      >
                        <span>Practice</span>
                        <ArrowRight aria-hidden="true" className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        aria-label={`Remove saved question: ${q.stem.slice(0, 48)}`}
                        onClick={() => onToggleFlag(q.id)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-secondary transition-colors hover:border-border-strong hover:text-foreground"
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    );
  }

  /* ================= MAIN PRACTICE LAUNCHER ================= */
  const draftAnsweredCount = examDraft
    ? examDraft.questionIds.filter((id) => {
        const q = getQuestionById(id);
        return Boolean(q && (examDraft.answers[id]?.length ?? 0) === q.selectCount);
      }).length
    : 0;
  const draftRemainingMs = examDraft
    ? Math.max(0, Date.parse(examDraft.deadlineAt) - nowMs)
    : 0;

  const isCheckpointDone = checkpointReleased || checkpointSummary.completed;
  const checkpointBandMeta = formatCheckpointBand(checkpointSummary.band);
  const simulationBlockedByDraft =
    examDraft !== null && examDraft.mode !== 'mock';
  const checkpointBlockedByDraft =
    examDraft !== null && examDraft.mode !== 'checkpoint';
  const draftTitle = examDraft ? getExamTitle(examDraft) : '';

  return (
    <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
      <header className="pt-1">
        <h1
          tabIndex={-1}
          className="text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
        >
          {UI_COPY.tabs.practice.heading}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {UI_COPY.tabs.practice.guidance}
        </p>
      </header>

      {/* Prominent Resume Exam Banner when examDraft exists */}
      {examDraft && (
        <section
          aria-label="Exam in progress"
          className="space-y-3 rounded-2xl border border-accent bg-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wide text-accent uppercase">
              {draftTitle} in progress
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-foreground">
              <Clock aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
              <span>{formatTimer(draftRemainingMs)} left</span>
            </span>
          </div>

          <p className="text-sm leading-relaxed text-secondary">
            <span className="font-mono font-semibold text-foreground">
              {draftAnsweredCount}/{examDraft.questionIds.length}
            </span>{' '}
            answered · Q {Math.min(examDraft.position + 1, examDraft.questionIds.length)}.
            Wall-clock timer keeps running while away.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onResumeExam}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:brightness-105"
            >
              <Play aria-hidden="true" className="h-4 w-4 fill-current" />
              <span>Resume Exam</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const dialog = discardDialogRef.current;
                if (dialog && !dialog.open) {
                  dialog.showModal();
                } else if (examDraft.mode === 'fixed-mock') {
                  onEndAndSubmitExamDraft();
                } else {
                  onDiscardExamDraft(examDraft.mode === 'checkpoint');
                }
              }}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-canvas px-3.5 py-2.5 text-xs font-semibold text-secondary transition-colors hover:border-border-strong hover:text-foreground"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
              <span>
                {examDraft.mode === 'checkpoint'
                  ? 'End checkpoint'
                  : examDraft.mode === 'fixed-mock'
                    ? 'End and submit'
                    : 'Discard draft'}
              </span>
            </button>
          </div>
        </section>
      )}

      {/* Bite-sized Drills First */}
      <section aria-labelledby="practice-drills-heading" className="space-y-2">
      <h2
        id="practice-drills-heading"
        className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
      >
        Quick drills
      </h2>
      <div className="divide-y divide-border-subtle border-y border-border-subtle">
        {/* 1. Start today's practice */}
        <button
          type="button"
          onClick={onStartSmartQueue}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-4 text-left transition-colors hover:bg-surface/60"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-base font-semibold text-accent">
                {UI_COPY.activities.dailyMix.title}
              </p>
              <span className="font-mono text-xs text-muted-foreground">
                {dueCount} due · {unseenCount} new
              </span>
            </div>
            <p className="mt-1 text-sm leading-snug text-secondary">
              {UI_COPY.activities.dailyMix.guidance}
            </p>
          </div>
          <ChevronRight
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-muted-foreground"
          />
        </button>

        {/* 2. Original -> Twist pairs */}
        <button
          type="button"
          onClick={() => onSubViewChange('flips')}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-4 text-left transition-colors hover:bg-surface/60"
        >
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-foreground">
              {UI_COPY.activities.flipPairs.title} ({ALL_FLIP_PAIRS.length})
            </p>
            <p className="mt-1 text-sm leading-snug text-secondary">
              {UI_COPY.activities.flipPairs.guidance}
            </p>
          </div>
          <ChevronRight
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-muted-foreground"
          />
        </button>

        {/* 3. Timed scenario practice */}
        <button
          type="button"
          onClick={() => onSubViewChange('sprint')}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-4 text-left transition-colors hover:bg-surface/60"
        >
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-foreground">
              {UI_COPY.activities.scenarioSprint.title}
            </p>
            <p className="mt-1 text-sm leading-snug text-secondary">
              {UI_COPY.activities.scenarioSprint.guidance}
            </p>
          </div>
          <ChevronRight
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-muted-foreground"
          />
        </button>

        {/* 4. Saved questions */}
        <button
          type="button"
          onClick={() => onSubViewChange('saved')}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-4 text-left transition-colors hover:bg-surface/60"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-base font-semibold text-foreground">
                {UI_COPY.activities.savedQuestions.title}
              </p>
              <span className="font-mono text-xs text-muted-foreground">
                {flaggedQuestions.length} saved
              </span>
            </div>
            <p className="mt-1 text-sm leading-snug text-secondary">
              {UI_COPY.activities.savedQuestions.guidance}
            </p>
          </div>
          <ChevronRight
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-muted-foreground"
          />
        </button>
      </div>
      </section>

      {/* Full Exams Last: Exam Simulation & Cold Checkpoint */}
      <section aria-labelledby="practice-exams-heading" className="space-y-2.5">
        <h2
          id="practice-exams-heading"
          className="text-xs font-semibold tracking-wide text-muted-foreground uppercase"
        >
          Full exams
        </h2>
        {FIXED_MOCKS.map((form) => {
          const { first, latest, count } = getFixedMockResults(
            examResults,
            form.id,
          );
          const inProgress =
            examDraft?.mode === 'fixed-mock' && examDraft.formId === form.id;
          const blockedByDraft = examDraft !== null && !inProgress;
          const ready = form.questions.length > 0;
          const scenarioLine = form.scenarios
            .map((id) => {
              const sc = getScenarioMeta(id);
              return `S${sc.number} ${sc.shortTitle}`;
            })
            .join(' · ');
          const statusChip = inProgress
            ? { text: 'In progress', className: 'border-accent text-accent' }
            : first
              ? {
                  text: first.unscored
                    ? `Unscored · ${formatShortDate(first.completedAt)}`
                    : `${first.correctCount}/${first.totalQuestions} · ${formatShortDate(first.completedAt)}`,
                  className: 'border-success text-success',
                }
              : ready
                ? { text: 'Not started', className: 'border-border-strong text-secondary' }
                : { text: 'Coming soon', className: 'border-border-strong text-muted-foreground' };

          return (
            <div
              key={form.id}
              className="rounded-2xl border border-border-subtle bg-surface p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-foreground">
                  {form.title}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-xs font-semibold ${statusChip.className}`}
                >
                  {first && !inProgress && (
                    <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                  )}
                  <span>
                    <span className="sr-only">Status: </span>
                    {statusChip.text}
                  </span>
                </span>
              </div>
              <p className="mt-1 text-sm leading-snug text-secondary">
                {UI_COPY.activities.fixedMocks.guidance}
              </p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                {ready ? form.questions.length : 60} questions · 120 min ·{' '}
                {scenarioLine}
              </p>
              {count > 1 && latest && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Latest retake: {latest.correctCount}/{latest.totalQuestions} on{' '}
                  {formatShortDate(latest.completedAt)} (first try is the one that counts).
                </p>
              )}
              {first?.unscored && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Your first sitting was cut short by a content update that retired some of its
                  questions, so it is unscored and doesn&apos;t count for readiness. Later attempts
                  are practice-only.
                </p>
              )}

              {!ready ? (
                <p className="mt-3 rounded-xl border border-border-subtle bg-canvas p-3 text-xs leading-relaxed text-secondary">
                  This form&apos;s questions are still being added. It will
                  appear here as soon as they are ready.
                </p>
              ) : inProgress ? (
                <button
                  type="button"
                  onClick={onResumeExam}
                  className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:brightness-105"
                >
                  <Play aria-hidden="true" className="h-4 w-4 fill-current" />
                  <span>Resume {form.title}</span>
                </button>
              ) : first ? (
                <div className="mt-3 space-y-2">
                  <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2">
                    <button
                      type="button"
                      disabled={!first.answers}
                      onClick={() => onReviewExamResult(first.id)}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:text-foreground disabled:opacity-50"
                    >
                      <span>Review answers</span>
                      <ArrowRight aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={blockedByDraft}
                      onClick={() => onStartFixedMock(form.id)}
                      className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-subtle bg-canvas px-4 py-2.5 text-sm font-semibold text-secondary transition-colors hover:border-border-strong hover:text-foreground disabled:opacity-50"
                    >
                      <RotateCcw aria-hidden="true" className="h-4 w-4" />
                      <span>Retake</span>
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {blockedByDraft
                      ? 'Finish or end the exam in progress above to retake.'
                      : 'Retake — scores after the first attempt are not predictive.'}
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={blockedByDraft}
                  onClick={() => onStartFixedMock(form.id)}
                  className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:text-foreground disabled:opacity-50"
                >
                  <span>
                    {blockedByDraft
                      ? 'Finish or end the exam in progress above first'
                      : `Start ${form.title}`}
                  </span>
                  {!blockedByDraft && (
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>
          );
        })}

        <div className="rounded-2xl border border-border-subtle bg-surface p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-foreground">
              {UI_COPY.activities.examSimulation.title}
            </h3>
            <span className="font-mono text-xs text-muted-foreground">
              60 questions · 120 min · randomized
            </span>
          </div>
          <p className="mt-1 text-sm leading-snug text-secondary">
            {UI_COPY.activities.examSimulation.guidance}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Drawn from the practice pool, so repeat runs reuse items — best
            for pacing practice.
          </p>
          <button
            type="button"
            disabled={simulationBlockedByDraft}
            onClick={
              examDraft?.mode === 'mock' ? onResumeExam : onStartExamSimulation
            }
            className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:text-foreground disabled:opacity-50"
          >
            <span>
              {examDraft?.mode === 'mock'
                ? 'Resume Exam Simulation'
                : simulationBlockedByDraft
                  ? 'Finish or end the exam in progress above first'
                  : 'Start Exam Simulation'}
            </span>
            {!simulationBlockedByDraft && (
              <ArrowRight aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-surface p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-base font-semibold text-foreground">
              {UI_COPY.activities.coldCheckpoint.title}
            </h3>
            {!isCheckpointDone && (
              <span className="text-xs font-semibold text-accent">
                One time · save for last
              </span>
            )}
          </div>

          {isCheckpointDone ? (
            <div className="mt-2 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <CheckCircle2
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-success"
                />
                {checkpointSummary.completed ? (
                  <>
                    <span className="font-mono font-bold text-foreground">
                      {checkpointSummary.correct}/{checkpointSummary.total}
                    </span>
                    <span
                      className={`font-semibold ${checkpointBandMeta.textClass}`}
                    >
                      · {checkpointBandMeta.label}
                    </span>
                  </>
                ) : (
                  <span className="font-semibold text-foreground">
                    Cold Checkpoint finished
                  </span>
                )}
              </div>
              <p className="text-xs leading-relaxed text-secondary">
                Its 30 questions are now unlocked in your practice pool and
                scenario drills.
              </p>
            </div>
          ) : (
            <>
              <p className="mt-1 text-sm leading-snug text-secondary">
                {UI_COPY.activities.coldCheckpoint.guidance}
              </p>
              <p className="mt-1 font-mono text-xs text-muted-foreground">
                30 unseen questions · 60 min
              </p>
              <button
                type="button"
                disabled={checkpointBlockedByDraft || !canStartCheckpoint}
                onClick={
                  examDraft?.mode === 'checkpoint'
                    ? onResumeExam
                    : onStartColdCheckpoint
                }
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:text-foreground disabled:opacity-50"
              >
                <span>
                  {examDraft?.mode === 'checkpoint'
                    ? 'Resume Cold Checkpoint'
                    : checkpointBlockedByDraft
                      ? 'Finish or end the exam in progress above first'
                      : !canStartCheckpoint
                        ? 'Cold Checkpoint unavailable'
                        : 'Start Cold Checkpoint'}
                </span>
                {!checkpointBlockedByDraft && canStartCheckpoint && (
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                )}
              </button>
            </>
          )}
        </div>
      </section>


      {/* Native Confirm Dialog for Discarding an Active Exam Draft */}
      <dialog
        ref={discardDialogRef}
        aria-labelledby={discardDialogTitleId}
        {...({ closedby: 'any' } as Record<string, string>)}
        onPointerDown={handleDialogPointerDown}
        onPointerUp={handleDialogPointerUp}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-border-strong bg-surface p-5 text-foreground shadow-2xl"
      >
        <h2
          id={discardDialogTitleId}
          className="text-lg font-bold text-foreground"
        >
          {examDraft?.mode === 'checkpoint'
            ? 'End the Cold Checkpoint?'
            : examDraft?.mode === 'fixed-mock'
              ? `End and submit ${draftTitle}?`
              : `Discard this ${draftTitle} draft?`}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          {examDraft?.mode === 'checkpoint'
            ? 'This uses your one cold attempt. The 30 questions move into practice unscored.'
            : examDraft?.mode === 'fixed-mock'
              ? `Your saved answers are scored now and unanswered questions count as wrong. This is your scored first sitting of ${draftTitle}; a started fixed mock can't be discarded.`
              : 'Your unfinished answers in this Exam Simulation will be permanently discarded without scoring.'}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => discardDialogRef.current?.close()}
            className="min-h-11 rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-surface-elevated"
          >
            Keep draft
          </button>
          <button
            type="button"
            onClick={() => {
              discardDialogRef.current?.close();
              if (examDraft?.mode === 'fixed-mock') onEndAndSubmitExamDraft();
              else onDiscardExamDraft(examDraft?.mode === 'checkpoint');
            }}
            className="min-h-11 rounded-xl bg-danger px-3 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:brightness-105"
          >
            {examDraft?.mode === 'checkpoint'
              ? "End checkpoint (can't retake)"
              : examDraft?.mode === 'fixed-mock'
                ? 'End and submit'
                : 'Discard'}
          </button>
        </div>
      </dialog>
    </div>
  );
}
