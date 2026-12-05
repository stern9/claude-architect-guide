import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import {
  ChevronDown,
  Clock,
  MoreHorizontal,
  Strikethrough,
  X,
} from 'lucide-react';
import {
  CONTENT_PACK_VERSION,
  TRAP_LABELS,
  type AttemptRecord,
  type FsrsRating,
  type QuestionItem,
  type QuestionOption,
  type TaskFsrsState,
  type TrapCategory,
} from '../types/content';
import { getFlipPair, getSiblingQuestion } from '../data';
import { evaluateAnswer, type AnswerEvaluation } from '../engine/scoring';
import { scheduleTaskReview } from '../engine/fsrs';
import { computeSessionPayoff } from '../engine/studyPath';
import { formatAppointment } from '../copy';
import { CitationList } from './CitationList';
import { InlineCodeText } from './InlineCodeText';
import {
  formatLetterList,
  formatNextInterval,
  formatPace,
  formatTimer,
  getScenarioMeta,
} from './formatters';

export type SessionMode = 'daily' | 'flip' | 'sprint' | 'scenario' | 'trap' | 'lesson';

export interface PreSessionSnapshot {
  coveredTasks: number;
  earlierMissedTaskIds: Set<string>;
  todayAnsweredBefore: number;
}

interface QuestionSessionProps {
  initialQueue: QuestionItem[];
  mode: SessionMode;
  sessionTitle: string;
  isPaused?: boolean;
  fsrsByTask: Record<string, TaskFsrsState>;
  flaggedQuestionIds: string[];
  onToggleFlag: (questionId: string) => void;
  onSaveAttempt: (attempt: AttemptRecord) => Promise<void>;
  onSaveFsrs: (nextFsrs: TaskFsrsState) => Promise<void>;
  onOpenTaskBrief: (taskId: string) => void;
  onExit: () => void;
  /** Called once after the final answer of a lesson check is saved. */
  onLessonCheckComplete?: (taskId: string) => Promise<void> | void;
  preSessionSnapshot?: PreSessionSnapshot;
  postCoveredTasks?: number;
  totalTasks?: number;
  nextUnreadBrief?: { id: string; title: string } | null;
  onForwardAction?: (taskId: string) => void;
}

interface SessionResultItem {
  question: QuestionItem;
  selectedIds: string[];
  evaluation: AnswerEvaluation;
  isCorrect: boolean;
  elapsedMs: number;
  missedTraps: TrapCategory[];
  guessed?: boolean;
}

interface PendingSave {
  record: AttemptRecord;
  /** Null when this answer does not update the schedule (non-final lesson-check answers). */
  nextFsrs: TaskFsrsState | null;
  attemptSaved: boolean;
  fsrsSaved: boolean;
  /** Set on the final answer of a lesson check so the lesson is marked read after saving. */
  lessonTaskId: string | null;
  lessonCompleted: boolean;
}

/** One aggregated rating for a lesson check: any miss or guess means again, otherwise good (never easy). */
function lessonCheckRating(
  results: Pick<SessionResultItem, 'isCorrect' | 'guessed'>[],
): FsrsRating {
  return results.some((item) => !item.isCorrect || item.guessed)
    ? 'again'
    : 'good';
}

const PREF_STEM_FIRST_KEY = 'ccarf-pref-stem-first-v1';
const PREF_CROSS_OUT_KEY = 'ccarf-pref-cross-out-v1';

function readBoolPref(key: string, fallback = false): boolean {
  try {
    return globalThis.localStorage?.getItem(key) === '1';
  } catch {
    return fallback;
  }
}

function writeBoolPref(key: string, value: boolean): void {
  try {
    globalThis.localStorage?.setItem(key, value ? '1' : '0');
  } catch {
    // Ignore storage restrictions
  }
}

function makeAttemptId(): string {
  if (
    typeof crypto !== 'undefined' &&
    typeof crypto.randomUUID === 'function'
  ) {
    return crypto.randomUUID();
  }
  return `att-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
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

function sortDebriefOptions(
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

export function QuestionSession({
  initialQueue,
  mode,
  sessionTitle,
  isPaused = false,
  fsrsByTask,
  flaggedQuestionIds,
  onToggleFlag,
  onSaveAttempt,
  onSaveFsrs,
  onOpenTaskBrief,
  onExit,
  onLessonCheckComplete,
  preSessionSnapshot,
  postCoveredTasks,
  totalTasks = 30,
  nextUnreadBrief = null,
  onForwardAction,
}: QuestionSessionProps) {
  const isLessonCheck = mode === 'lesson';
  // Pre-session schedule snapshot so a lesson check produces exactly one idempotent update.
  const initialFsrsRef = useRef<Record<string, TaskFsrsState>>({ ...fsrsByTask });
  const instanceId = useId();
  const leaveDialogTitleId = `${instanceId}-leave-title`;
  const selectHintId = `${instanceId}-select-hint`;
  const activeArtifactId = `${instanceId}-active-artifact`;
  const debriefArtifactId = `${instanceId}-debrief-artifact`;

  const [queue, setQueue] = useState<QuestionItem[]>(initialQueue);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Persisted ergonomic preferences (default OFF)
  const [stemFirstEnabled, setStemFirstEnabled] = useState<boolean>(() =>
    readBoolPref(PREF_STEM_FIRST_KEY, false),
  );
  const [crossOutEnabled, setCrossOutEnabled] = useState<boolean>(() =>
    readBoolPref(PREF_CROSS_OUT_KEY, false),
  );

  // Overflow menu & leave dialog refs/state
  const [menuOpen, setMenuOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const leaveDialogRef = useRef<HTMLDialogElement>(null);
  const dialogBackdropPointer = useRef<number | null>(null);

  // Focus target refs
  const stemHeadingRef = useRef<HTMLHeadingElement>(null);
  const verdictHeadingRef = useRef<HTMLHeadingElement>(null);
  const summaryHeadingRef = useRef<HTMLHeadingElement>(null);

  // Session tracking
  const initialIdOrder = useMemo(
    () => initialQueue.map((q) => q.id),
    [initialQueue],
  );
  const [completedQuestionIds, setCompletedQuestionIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [sessionResults, setSessionResults] = useState<SessionResultItem[]>([]);
  const [isFinished, setIsFinished] = useState(false);

  // Per-question state
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [eliminatedIds, setEliminatedIds] = useState<string[]>([]);
  const [scenarioOpen, setScenarioOpen] = useState<boolean>(
    () => !readBoolPref(PREF_STEM_FIRST_KEY, false),
  );
  const [evaluation, setEvaluation] = useState<AnswerEvaluation | null>(null);
  const [markedGuessed, setMarkedGuessed] = useState(false);
  const [attemptId, setAttemptId] = useState<string>(makeAttemptId);
  const [reviewTimestamp, setReviewTimestamp] = useState<Date>(
    () => new Date(),
  );

  // Save & retry state
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const pendingSaveRef = useRef<PendingSave | null>(null);

  // Active question timing
  const activeElapsedRef = useRef<number>(0);
  const segmentStartRef = useRef<number>(Date.now());
  const [elapsedMs, setElapsedMs] = useState(0);

  const question = queue[currentIndex];

  // Fresh FSRS map ref so back-to-back same-task twins chain accurately
  const latestFsrsRef = useRef<Record<string, TaskFsrsState>>({
    ...fsrsByTask,
  });
  useEffect(() => {
    latestFsrsRef.current = { ...latestFsrsRef.current, ...fsrsByTask };
  }, [fsrsByTask]);

  // Snapshot task's FSRS state before rating this question so "I guessed" / "Undo" is idempotent
  const baseFsrsRef = useRef<TaskFsrsState | undefined>(
    question ? latestFsrsRef.current[question.taskId] : undefined,
  );

  const readActiveElapsed = () => {
    if (
      isPaused ||
      (typeof document !== 'undefined' && document.hidden)
    ) {
      return activeElapsedRef.current;
    }
    return (
      activeElapsedRef.current + Math.max(0, Date.now() - segmentStartRef.current)
    );
  };

  // Pause/resume timer when overlay lesson opens or tab visibility changes
  useEffect(() => {
    if (isPaused) {
      activeElapsedRef.current += Math.max(
        0,
        Date.now() - segmentStartRef.current,
      );
    } else {
      segmentStartRef.current = Date.now();
    }
  }, [isPaused]);

  useEffect(() => {
    if (evaluation || isFinished || !question || isPaused) return;

    const handleVisibility = () => {
      if (document.hidden) {
        activeElapsedRef.current += Math.max(
          0,
          Date.now() - segmentStartRef.current,
        );
      } else {
        segmentStartRef.current = Date.now();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    const interval = window.setInterval(() => {
      setElapsedMs(readActiveElapsed());
    }, 250);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.clearInterval(interval);
    };
  }, [evaluation, isFinished, question, currentIndex, isPaused]);

  // Close overflow menu on Escape or outside click
  useEffect(() => {
    if (!menuOpen) return;
    const handlePointerDown = (e: globalThis.PointerEvent) => {
      const target = e.target as Node | null;
      if (
        target &&
        !menuRef.current?.contains(target) &&
        !menuTriggerRef.current?.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setMenuOpen(false);
        menuTriggerRef.current?.focus();
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  // Focus summary heading when finished
  useEffect(() => {
    if (isFinished) {
      summaryHeadingRef.current?.focus({ preventScroll: true });
    }
  }, [isFinished]);

  const resetForQuestion = (
    targetQuestion: QuestionItem | undefined,
    stemFirst: boolean,
  ) => {
    setSelectedIds([]);
    setEliminatedIds([]);
    setScenarioOpen(!stemFirst);
    setMenuOpen(false);
    setEvaluation(null);
    setMarkedGuessed(false);
    setSaveError(null);
    pendingSaveRef.current = null;
    setAttemptId(makeAttemptId());
    setElapsedMs(0);
    activeElapsedRef.current = 0;
    segmentStartRef.current = Date.now();
    baseFsrsRef.current = targetQuestion
      ? latestFsrsRef.current[targetQuestion.taskId]
      : undefined;
  };

  const handleToggleStemFirst = () => {
    const next = !stemFirstEnabled;
    setStemFirstEnabled(next);
    writeBoolPref(PREF_STEM_FIRST_KEY, next);
    if (!evaluation) {
      setScenarioOpen(!next);
    }
  };

  const handleToggleCrossOut = () => {
    const next = !crossOutEnabled;
    setCrossOutEnabled(next);
    writeBoolPref(PREF_CROSS_OUT_KEY, next);
    if (!next) {
      setEliminatedIds([]);
    }
  };

  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('button[role]') ??
        [],
    );
    if (items.length === 0) return;
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = current < 0 ? 0 : (current + 1) % items.length;
      items[next]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const next =
        current <= 0 ? items.length - 1 : (current - 1) % items.length;
      items[next]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === 'Tab') {
      setMenuOpen(false);
    }
  };

  const handleSelectOption = (optionId: string) => {
    if (evaluation || !question || isSaving) return;

    if (eliminatedIds.includes(optionId)) {
      setEliminatedIds((prev) => prev.filter((id) => id !== optionId));
    }

    if (question.selectCount === 1) {
      setSelectedIds([optionId]);
    } else {
      setSelectedIds((prev) => {
        if (prev.includes(optionId)) {
          return prev.filter((id) => id !== optionId);
        }
        if (prev.length >= question.selectCount) {
          return prev;
        }
        return [...prev, optionId];
      });
    }
  };

  const handleToggleEliminate = (optionId: string) => {
    if (evaluation || isSaving) return;
    setSelectedIds((prev) => prev.filter((id) => id !== optionId));
    setEliminatedIds((prev) =>
      prev.includes(optionId)
        ? prev.filter((id) => id !== optionId)
        : [...prev, optionId],
    );
  };

  const flushPendingSave = async (): Promise<boolean> => {
    const pending = pendingSaveRef.current;
    if (!pending) return true;

    setIsSaving(true);
    setSaveError(null);
    try {
      if (!pending.attemptSaved) {
        await onSaveAttempt(pending.record);
        pending.attemptSaved = true;
      }
      if (!pending.fsrsSaved && pending.nextFsrs) {
        await onSaveFsrs(pending.nextFsrs);
        latestFsrsRef.current = {
          ...latestFsrsRef.current,
          [pending.nextFsrs.taskId]: pending.nextFsrs,
        };
      }
      pending.fsrsSaved = true;
      if (pending.lessonTaskId && !pending.lessonCompleted) {
        await onLessonCheckComplete?.(pending.lessonTaskId);
        pending.lessonCompleted = true;
      }
      return true;
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? `Couldn't save your progress (${err.message}). Tap Retry before continuing.`
          : "Couldn't save your progress. Tap Retry before continuing.",
      );
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const advanceQueue = () => {
    if (currentIndex + 1 < queue.length) {
      const nextQ = queue[currentIndex + 1];
      setCurrentIndex((idx) => idx + 1);
      resetForQuestion(nextQ, stemFirstEnabled);
      window.scrollTo({ top: 0, behavior: 'instant' });
      window.requestAnimationFrame(() => {
        stemHeadingRef.current?.focus({ preventScroll: true });
      });
    } else {
      setIsFinished(true);
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };

  const handleSubmit = async () => {
    if (!question || selectedIds.length !== question.selectCount || isSaving) {
      return;
    }

    const finalElapsed = Math.max(500, readActiveElapsed());
    const now = new Date();
    const result = evaluateAnswer(question, selectedIds);
    const resultItem: SessionResultItem = {
      question,
      selectedIds: [...selectedIds],
      evaluation: result,
      isCorrect: result.isCorrect,
      elapsedMs: finalElapsed,
      missedTraps: result.missedTraps,
    };
    const resultsAfter = [
      ...sessionResults.filter((item) => item.question.id !== question.id),
      resultItem,
    ];
    const isFinalLessonAnswer =
      isLessonCheck && currentIndex + 1 >= queue.length;
    const nextFsrs = isLessonCheck
      ? isFinalLessonAnswer
        ? scheduleTaskReview(
            initialFsrsRef.current[question.taskId],
            question.taskId,
            lessonCheckRating(resultsAfter),
            now,
          )
        : null
      : scheduleTaskReview(
          baseFsrsRef.current,
          question.taskId,
          result.isCorrect ? 'good' : 'again',
          now,
        );

    const attemptRecord: AttemptRecord = {
      id: attemptId,
      questionId: question.id,
      taskId: question.taskId,
      domainId: question.domainId,
      scenarioId: question.scenarioId,
      selectedOptionIds: [...selectedIds],
      correctOptionIds: result.correctOptionIds,
      isCorrect: result.isCorrect,
      missedTraps: result.missedTraps,
      elapsedMs: finalElapsed,
      mode,
      contentVersion: CONTENT_PACK_VERSION,
      timestamp: now.toISOString(),
    };

    pendingSaveRef.current = {
      record: attemptRecord,
      nextFsrs,
      attemptSaved: false,
      fsrsSaved: false,
      lessonTaskId: isFinalLessonAnswer ? question.taskId : null,
      lessonCompleted: false,
    };

    setElapsedMs(finalElapsed);
    setReviewTimestamp(now);
    setMenuOpen(false);
    setCompletedQuestionIds((prev) => new Set(prev).add(question.id));
    setSessionResults((prev) => [
      ...prev.filter((item) => item.question.id !== question.id),
      resultItem,
    ]);

    setEvaluation(result);
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.requestAnimationFrame(() => {
      verdictHeadingRef.current?.focus({ preventScroll: true });
    });
    await flushPendingSave();
  };

  const handleRetrySave = async () => {
    await flushPendingSave();
  };

  const handleToggleGuessed = async () => {
    if (!question || !evaluation || !evaluation.isCorrect || isSaving) return;
    if (!pendingSaveRef.current) return;

    const nextGuessed = !markedGuessed;
    const previous = pendingSaveRef.current;
    const resultsAfter = sessionResults.map((item) =>
      item.question.id === question.id
        ? { ...item, guessed: nextGuessed }
        : item,
    );
    const isFinalLessonAnswer =
      isLessonCheck && currentIndex + 1 >= queue.length;
    const nextFsrs = isLessonCheck
      ? isFinalLessonAnswer
        ? scheduleTaskReview(
            initialFsrsRef.current[question.taskId],
            question.taskId,
            lessonCheckRating(resultsAfter),
            reviewTimestamp,
          )
        : null
      : scheduleTaskReview(
          baseFsrsRef.current,
          question.taskId,
          nextGuessed ? 'again' : 'good',
          reviewTimestamp,
        );

    const updatedRecord: AttemptRecord = {
      ...previous.record,
      guessed: nextGuessed,
    };

    pendingSaveRef.current = {
      record: updatedRecord,
      nextFsrs,
      attemptSaved: false,
      fsrsSaved: false,
      lessonTaskId: previous.lessonTaskId,
      lessonCompleted: previous.lessonCompleted,
    };

    const ok = await flushPendingSave();
    if (ok) {
      setMarkedGuessed(nextGuessed);
      setSessionResults(resultsAfter);
    }
  };

  const handleContinue = () => {
    if (isSaving || saveError) return;
    advanceQueue();
  };

  const handleJumpToSibling = (sibling: QuestionItem) => {
    if (isSaving || saveError) return;

    const nextQueue = [...queue];
    const existingIdx = nextQueue.findIndex((q) => q.id === sibling.id);

    if (existingIdx === currentIndex + 1) {
      // Already immediately next
    } else if (existingIdx > currentIndex + 1) {
      const [removed] = nextQueue.splice(existingIdx, 1);
      nextQueue.splice(currentIndex + 1, 0, removed);
      setQueue(nextQueue);
    } else {
      nextQueue.splice(currentIndex + 1, 0, sibling);
      setQueue(nextQueue);
    }

    setCurrentIndex(currentIndex + 1);
    resetForQuestion(sibling, stemFirstEnabled);
    window.scrollTo({ top: 0, behavior: 'instant' });
    window.requestAnimationFrame(() => {
      stemHeadingRef.current?.focus({ preventScroll: true });
    });
  };

  const handleExitRequest = () => {
    const hasProgress =
      sessionResults.length > 0 || selectedIds.length > 0 || Boolean(evaluation);
    if (!hasProgress) {
      onExit();
      return;
    }
    const dialog = leaveDialogRef.current;
    if (dialog && !dialog.open) {
      dialog.showModal();
    } else if (!dialog) {
      onExit();
    }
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

  const goodIntervalLabel = useMemo(() => {
    if (!question) return '1d';
    const scheduled = scheduleTaskReview(
      baseFsrsRef.current,
      question.taskId,
      'good',
      reviewTimestamp,
    );
    return formatNextInterval(reviewTimestamp, scheduled.due);
  }, [question, reviewTimestamp]);

  /* ================= SESSION SUMMARY VIEW ================= */
  if (isFinished || !question) {
    const totalCount = sessionResults.length;
    const correctCount = sessionResults.filter((r) => r.isCorrect).length;
    const totalElapsedMs = sessionResults.reduce(
      (sum, r) => sum + r.elapsedMs,
      0,
    );
    const avgMs = totalCount > 0 ? totalElapsedMs / totalCount : 0;
    const uniqueTraps = [
      ...new Set(sessionResults.flatMap((r) => r.missedTraps)),
    ];
    const payoff =
      preSessionSnapshot && totalCount > 0
        ? computeSessionPayoff({
            sessionMode: mode,
            sessionResults,
            preSnapshot: preSessionSnapshot,
            postCoveredTasks: Math.max(
              postCoveredTasks ?? preSessionSnapshot.coveredTasks,
              preSessionSnapshot.coveredTasks,
            ),
            nextUnreadBrief,
            fsrsByTask,
            now: new Date(),
          })
        : null;
    const appointmentLine = payoff
      ? formatAppointment(payoff.nextAppointment)
      : null;
    const forwardTarget =
      payoff?.forwardAction === 'review-lesson' && payoff.missedBriefId
        ? { taskId: payoff.missedBriefId, label: `Review Lesson ${payoff.missedBriefId}` }
        : payoff?.forwardAction === 'next-lesson' && nextUnreadBrief
          ? { taskId: nextUnreadBrief.id, label: `Next: Lesson ${nextUnreadBrief.id}` }
          : null;
    const showForward = Boolean(forwardTarget && onForwardAction);

    return (
      <div className="min-h-dvh bg-canvas px-4 pt-safe pb-sheet-safe">
        <div className="mx-auto max-w-prose divide-y divide-border-subtle">
          <header className="py-5">
            <p className="text-xs font-semibold tracking-wider text-accent uppercase">
              Session Complete
            </p>
            <h1
              ref={summaryHeadingRef}
              tabIndex={-1}
              className="mt-1 text-2xl font-bold text-foreground outline-none"
            >
              {sessionTitle}
            </h1>
          </header>

          {totalCount === 0 ? (
            <section className="py-6">
              <p className="text-base text-secondary">
                No questions answered yet.
              </p>
            </section>
          ) : (
            <>
              {payoff && (
                <section aria-labelledby={`${instanceId}-moved`} className="space-y-3 py-5">
                  <h2
                    id={`${instanceId}-moved`}
                    className="text-lg font-semibold text-foreground"
                  >
                    What moved
                  </h2>
                  <ul role="list" className="space-y-1.5 text-base text-secondary">
                    <li>
                      Topics covered{' '}
                      <span className="font-mono font-semibold text-foreground">
                        {payoff.coveredAfter > payoff.coveredBefore
                          ? `${payoff.coveredBefore} → ${payoff.coveredAfter}`
                          : payoff.coveredAfter}
                      </span>{' '}
                      of {totalTasks}
                    </li>
                    <li className={payoff.goalMet ? 'font-semibold text-success' : undefined}>
                      {payoff.goalMet ? (
                        "Today's goal met ✓"
                      ) : (
                        <>
                          Today:{' '}
                          <span className="font-mono font-semibold text-foreground">
                            {payoff.todayAnswered}/5
                          </span>
                        </>
                      )}
                    </li>
                  </ul>

                  {payoff.retentionProofTaskId && (
                    <p className="rounded-xl border border-success bg-surface px-3.5 py-3 text-sm leading-relaxed font-medium text-foreground">
                      Last time you missed Lesson {payoff.retentionProofTaskId}{' '}
                      — today you spotted it.
                    </p>
                  )}

                  <p className="text-sm text-muted-foreground">
                    {appointmentLine
                      ? `Next up: ${appointmentLine}`
                      : 'All caught up for now'}
                  </p>
                </section>
              )}

              {/* Score & Pace Row */}
              <section className="py-5">
                <dl className="grid grid-cols-2 gap-4">
                  <div>
                    <dt className="text-xs text-muted-foreground">Score</dt>
                    <dd className="mt-0.5 font-mono text-2xl font-bold text-foreground">
                      {correctCount}/{totalCount}
                    </dd>
                    <dd className="text-xs text-secondary">
                      {Math.round((correctCount / totalCount) * 100)}% correct
                    </dd>
                  </div>

                  <div>
                    <dt className="text-xs text-muted-foreground">
                      Usual pace
                    </dt>
                    <dd
                      className={`mt-0.5 font-mono text-2xl font-bold ${
                        avgMs <= 120_000 ? 'text-success' : 'text-accent'
                      }`}
                    >
                      {formatPace(avgMs)}
                    </dd>
                    <dd className="text-xs text-muted-foreground">
                      Goal ≤ 2:00 / Q
                    </dd>
                  </div>
                </dl>
              </section>

              {/* Mistake Patterns Triggered */}
              {uniqueTraps.length > 0 && (
                <section className="space-y-3 py-5">
                  <h2 className="text-lg font-semibold text-foreground">
                    Mistake patterns to watch
                  </h2>
                  <ul role="list" className="divide-y divide-border-subtle">
                    {uniqueTraps.map((trap) => (
                      <li
                        key={trap}
                        className="space-y-1 py-3 first:pt-0 last:pb-0"
                      >
                        <p className="text-sm font-semibold text-danger">
                          {TRAP_LABELS[trap].label}
                        </p>
                        <p className="text-sm leading-relaxed text-secondary">
                          {TRAP_LABELS[trap].tip}
                        </p>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          )}

          <div className="space-y-2 py-5">
            {showForward && forwardTarget && (
              <button
                type="button"
                onClick={() => onForwardAction?.(forwardTarget.taskId)}
                className="flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105"
              >
                {forwardTarget.label}
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className={
                showForward
                  ? 'flex min-h-11 w-full items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold text-secondary transition-colors hover:text-foreground'
                  : 'flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105'
              }
            >
              {payoff?.goalMet ? 'Done for today' : 'Done'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* ================= ACTIVE QUESTION OR DEBRIEF VIEW ================= */
  const scenario = getScenarioMeta(question.scenarioId);
  const isFlagged = flaggedQuestionIds.includes(question.id);
  const sibling = getSiblingQuestion(question);
  const flipPair = question.pairId ? getFlipPair(question.pairId) : undefined;
  const bothTwinsCompleted = Boolean(
    sibling &&
      completedQuestionIds.has(question.id) &&
      completedQuestionIds.has(sibling.id),
  );
  const siblingIsAlreadyNext =
    Boolean(sibling) && queue[currentIndex + 1]?.id === sibling?.id;
  const showTwinOffer = Boolean(
    !isLessonCheck &&
      sibling &&
      flipPair &&
      !completedQuestionIds.has(sibling.id) &&
      !siblingIsAlreadyNext,
  );

  // Header progress indicator against initialQueue.length
  const initialIndex = initialIdOrder.indexOf(question.id);
  const isInsertedTwin = initialIndex === -1;
  const completedInitialCount = initialIdOrder.filter((id) =>
    completedQuestionIds.has(id),
  ).length;
  const displayStepNumber = isInsertedTwin
    ? Math.max(1, completedInitialCount)
    : initialIndex + 1;
  const progressPercent = Math.min(
    100,
    Math.round(
      (displayStepNumber / Math.max(1, initialQueue.length)) * 100,
    ),
  );

  const showClock = mode === 'sprint' || mode === 'scenario';
  const clockLabel = formatTimer(elapsedMs);
  const clockWarning = elapsedMs > 120_000;

  // Submit button copy
  const remainingSelections = question.selectCount - selectedIds.length;
  const submitLabel =
    selectedIds.length === question.selectCount
      ? 'Check answer'
      : question.selectCount > 1
        ? selectedIds.length === 0
          ? `Choose ${question.selectCount} answers`
          : `Choose ${remainingSelections} more`
        : 'Check answer';

  // Verdict copy
  const hasPartialMultiMatch =
    Boolean(evaluation) &&
    !evaluation!.isCorrect &&
    question.selectCount > 1 &&
    selectedIds.some((id) => evaluation!.correctOptionIds.includes(id));

  const correctLettersJoined = evaluation
    ? formatLetterList(evaluation.correctOptionIds)
    : '';

  return (
    <div className="min-h-dvh bg-canvas pb-28">
      {/* Single-Row Sticky Header */}
      <header className="sticky top-0 z-30 border-b border-border-subtle bg-canvas pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-13 max-w-lg items-center justify-between gap-2 px-2.5">
          {/* Left: Exit Button */}
          <button
            type="button"
            onClick={handleExitRequest}
            aria-label="Leave practice"
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-secondary transition-colors hover:bg-surface hover:text-foreground"
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>

          {/* Center: Sleek Progress Bar + Optional Sprint Clock */}
          <div className="min-w-0 flex-1 px-1">
            <div className="flex items-center justify-between gap-2 font-mono text-xs">
              <span className="truncate font-semibold text-secondary">
                {isInsertedTwin
                  ? 'Twist'
                  : `${displayStepNumber} / ${initialQueue.length}`}
              </span>

              {showClock && (
                <span
                  className={`inline-flex shrink-0 items-center gap-1 ${
                    clockWarning
                      ? 'font-semibold text-accent'
                      : 'text-muted-foreground'
                  }`}
                >
                  <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>{clockLabel}</span>
                </span>
              )}
            </div>

            <div
              role="progressbar"
              aria-label="Session progress"
              aria-valuenow={displayStepNumber}
              aria-valuemin={0}
              aria-valuemax={Math.max(1, initialQueue.length)}
              className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface-elevated"
            >
              <div
                className="h-full rounded-full bg-accent transition-all"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          {/* Right: Overflow Menu Button */}
          <div className="relative shrink-0">
            <button
              ref={menuTriggerRef}
              type="button"
              aria-label="More options"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl transition-colors ${
                menuOpen || isFlagged
                  ? 'text-accent hover:bg-surface'
                  : 'text-secondary hover:bg-surface hover:text-foreground'
              }`}
            >
              <MoreHorizontal aria-hidden="true" className="h-5 w-5" />
            </button>

            {menuOpen && (
              <div
                ref={menuRef}
                role="menu"
                aria-label="Question options"
                onKeyDown={handleMenuKeyDown}
                className="absolute top-full right-0 z-40 mt-1 w-60 rounded-xl border border-border-strong bg-surface-elevated p-1.5 shadow-xl"
              >
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={isFlagged}
                  onClick={() => {
                    onToggleFlag(question.id);
                    setMenuOpen(false);
                    menuTriggerRef.current?.focus();
                  }}
                  className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-surface"
                >
                  <span>Save question</span>
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs font-bold text-accent"
                  >
                    {isFlagged ? '✓' : ''}
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={stemFirstEnabled}
                  onClick={() => {
                    handleToggleStemFirst();
                    setMenuOpen(false);
                    menuTriggerRef.current?.focus();
                  }}
                  className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-surface"
                >
                  <span>Read question first</span>
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs font-bold text-accent"
                  >
                    {stemFirstEnabled ? '✓' : ''}
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={crossOutEnabled}
                  onClick={() => {
                    handleToggleCrossOut();
                    setMenuOpen(false);
                    menuTriggerRef.current?.focus();
                  }}
                  className="flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-foreground transition-colors hover:bg-surface"
                >
                  <span>Cross out options</span>
                  <span
                    aria-hidden="true"
                    className="font-mono text-xs font-bold text-accent"
                  >
                    {crossOutEnabled ? '✓' : ''}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Question / Debrief Content */}
      <div className="mx-auto max-w-prose px-4 pt-4">
        {saveError && (
          <div
            role="alert"
            className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-danger bg-surface px-3.5 py-3 text-sm text-foreground"
          >
            <span className="min-w-0 flex-1">{saveError}</span>
            <button
              type="button"
              disabled={isSaving}
              onClick={handleRetrySave}
              className="min-h-11 shrink-0 rounded-xl bg-accent px-3.5 py-2 text-xs font-semibold text-accent-foreground transition-colors hover:brightness-105 disabled:bg-surface-elevated disabled:text-muted-foreground"
            >
              Retry
            </button>
          </div>
        )}

        {!evaluation ? (
          /* ================= ACTIVE QUESTION BODY ================= */
          <div className="space-y-4">
            {/* Single <details> Scenario Disclosure */}
            <details
              open={scenarioOpen}
              onToggle={(e) => setScenarioOpen(e.currentTarget.open)}
              className="group border-b border-border-subtle pb-3"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-secondary hover:text-foreground">
                <span className="truncate">
                  Scenario: {scenario.title}
                  {mode === 'flip' && question.variant === 'flipped'
                    ? ' · Twist'
                    : ''}
                </span>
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
                  {question.selectCount === 2
                    ? 'Choose 2 answers. Both must be right.'
                    : `Choose ${question.selectCount} answers. All ${question.selectCount} must be right.`}{' '}
                  <span className="font-mono">
                    ({selectedIds.length}/{question.selectCount} selected)
                  </span>
                </p>
              )}
            </div>

            {/* Native Fieldset + Radio/Checkbox Option Cards */}
            <fieldset
              aria-describedby={
                question.selectCount > 1 ? selectHintId : undefined
              }
              className="space-y-2.5"
            >
              <legend className="sr-only">{question.stem}</legend>

              {question.options.map((opt) => {
                const isSelected = selectedIds.includes(opt.id);
                const isEliminated = eliminatedIds.includes(opt.id);
                const inputId = `${instanceId}-opt-${question.id}-${opt.id}`;

                return (
                  <div key={opt.id} className="flex items-stretch gap-2">
                    <label
                      htmlFor={inputId}
                      className={`flex min-h-13 min-w-0 flex-1 scroll-mb-24 cursor-pointer items-start gap-3 rounded-[14px] border p-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring ${
                        isSelected
                          ? 'border-accent bg-surface-elevated text-foreground'
                          : isEliminated
                            ? 'border-border-subtle bg-canvas text-muted-foreground'
                            : 'border-border-subtle bg-surface text-foreground hover:border-border-strong'
                      }`}
                    >
                      <input
                        id={inputId}
                        name={`${instanceId}-q-${question.id}`}
                        type={question.selectCount === 1 ? 'radio' : 'checkbox'}
                        checked={isSelected}
                        onChange={() => handleSelectOption(opt.id)}
                        className="sr-only scroll-mb-28"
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

                      <span
                        className={`min-w-0 flex-1 text-base leading-relaxed ${
                          isEliminated ? 'line-through' : ''
                        }`}
                      >
                        <InlineCodeText text={opt.text} />
                      </span>
                    </label>

                    {crossOutEnabled && (
                      <button
                        type="button"
                        aria-pressed={isEliminated}
                        aria-label={
                          isEliminated
                            ? `Restore option ${opt.id}`
                            : `Cross out option ${opt.id}`
                        }
                        onClick={() => handleToggleEliminate(opt.id)}
                        className={`flex min-h-13 min-w-12 shrink-0 items-center justify-center rounded-[14px] border transition-colors ${
                          isEliminated
                            ? 'border-danger bg-surface-elevated text-danger'
                            : 'border-border-subtle bg-surface text-muted-foreground hover:border-border-strong hover:text-foreground'
                        }`}
                      >
                        <Strikethrough aria-hidden="true" className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </fieldset>

            {question.selectCount > 1 &&
              selectedIds.length >= question.selectCount && (
                <p role="status" className="text-xs text-muted-foreground">
                  {question.selectCount} selected — tap one to change your pick.
                </p>
              )}
          </div>
        ) : (
          /* ================= POST-ANSWER DEBRIEF BODY ================= */
          <div>
            {/* 1. Verdict + Key Rule Flat on Canvas */}
            <section className="space-y-3 pb-4">
              <div>
                <h1
                  ref={verdictHeadingRef}
                  tabIndex={-1}
                  className={`text-xl font-bold outline-none ${
                    evaluation.isCorrect
                      ? 'text-success'
                      : hasPartialMultiMatch
                        ? 'text-accent'
                        : 'text-danger'
                  }`}
                >
                  {evaluation.isCorrect
                    ? '✓ Correct'
                    : hasPartialMultiMatch
                      ? `Almost — the answer is ${correctLettersJoined}`
                      : `✕ Not quite — it's ${correctLettersJoined}`}
                </h1>

                <p className="mt-2 text-base leading-relaxed text-secondary">
                  <InlineCodeText text={question.decisiveConstraint} />
                </p>
              </div>

              {question.artifact && (
                <figure className="min-w-0">
                  <figcaption
                    id={debriefArtifactId}
                    className="mb-1.5 font-mono text-xs font-semibold text-muted-foreground"
                  >
                    {question.artifact.label}
                  </figcaption>
                  <pre
                    role="region"
                    aria-labelledby={debriefArtifactId}
                    tabIndex={0}
                    className="max-w-full overflow-x-auto rounded-xl border border-border-subtle bg-surface p-3.5 font-mono text-xs leading-relaxed whitespace-pre text-foreground"
                  >
                    <code>{question.artifact.code}</code>
                  </pre>
                </figure>
              )}
            </section>

            {/* 2. Why Each Option Wins or Fails (Sorted: Correct -> Wrong Pick -> Others) */}
            <section aria-label="Option explanations">
              <div className="divide-y divide-border-subtle border-y border-border-subtle">
                {sortDebriefOptions(question.options, selectedIds).map(
                  (opt) => {
                    const userPicked = selectedIds.includes(opt.id);

                    return (
                      <div key={opt.id} className="space-y-1.5 py-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`font-mono text-sm font-bold ${
                              opt.isCorrect ? 'text-success' : 'text-danger'
                            }`}
                          >
                            {opt.isCorrect ? '✓' : '✕'} Option {opt.id}
                          </span>

                          {userPicked && (
                            <span
                              className={`text-xs font-semibold ${
                                opt.isCorrect ? 'text-success' : 'text-danger'
                              }`}
                            >
                              Your answer
                            </span>
                          )}

                          {!userPicked && opt.isCorrect && (
                            <span className="text-xs font-semibold text-accent">
                              You missed this
                            </span>
                          )}
                        </div>

                        <p className="text-base leading-snug font-medium text-foreground">
                          <InlineCodeText text={opt.text} />
                        </p>

                        <p className="text-sm leading-relaxed text-secondary">
                          <strong className="font-semibold text-foreground">
                            {opt.isCorrect ? 'Why it works.' : 'Why not.'}
                          </strong>{' '}
                          <InlineCodeText text={opt.rationale} />
                        </p>
                      </div>
                    );
                  },
                )}
              </div>
            </section>

            {/* 3. Plain-text Drift Note */}
            {question.driftNote && (
              <section className="border-b border-border-subtle py-4">
                <p className="text-sm leading-relaxed text-secondary">
                  <strong className="font-semibold text-foreground">
                    On the exam vs. live docs:
                  </strong>{' '}
                  <InlineCodeText text={question.driftNote} />
                </p>
              </section>
            )}

            {/* 4. Quiet Hairline Row: What if one thing changed? / Why the answer flipped */}
            {showTwinOffer && sibling && (
              <button
                type="button"
                disabled={isSaving || Boolean(saveError)}
                onClick={() => handleJumpToSibling(sibling)}
                className="flex min-h-12 w-full items-center justify-between gap-2 border-b border-border-subtle py-3 text-left text-sm font-semibold text-accent transition-colors hover:text-foreground disabled:text-muted-foreground"
              >
                <span>What if one thing changed?</span>
                <span aria-hidden="true">›</span>
              </button>
            )}

            {flipPair && bothTwinsCompleted && (
              <section className="space-y-2 border-b border-border-subtle py-4">
                <h2 className="text-sm font-semibold text-accent">
                  Why the answer flipped
                </h2>
                <p className="text-xs font-medium text-muted-foreground">
                  <InlineCodeText text={flipPair.changedConstraintLabel} />
                </p>
                <p className="text-sm leading-relaxed text-secondary">
                  <InlineCodeText text={flipPair.whyDecisionFlips} />
                </p>
              </section>
            )}

            {/* 5. Quiet Hairline Row: Sources and lesson */}
            <details className="group border-b border-border-subtle">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 py-3 text-sm font-medium text-secondary hover:text-foreground">
                <span>Sources and lesson</span>
                <span
                  aria-hidden="true"
                  className="transition-transform group-open:rotate-90"
                >
                  ›
                </span>
              </summary>

              <div className="space-y-3 pb-4">
                <button
                  type="button"
                  onClick={() => onOpenTaskBrief(question.taskId)}
                  className="inline-flex min-h-11 items-center rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold text-accent transition-colors hover:bg-surface-elevated"
                >
                  Read full lesson ({question.taskId})
                </button>

                <CitationList citations={question.citations} />
              </div>
            </details>

            {/* 6. Calm Automatic Spaced Repetition Status Line */}
            {!saveError && (
              <div className="flex min-h-11 flex-wrap items-center gap-1 pt-2 text-xs text-muted-foreground">
                {!evaluation.isCorrect ? (
                  <span>
                    {isLessonCheck
                      ? `Lesson ${question.taskId} comes back next session`
                      : 'Scheduled for next session'}
                  </span>
                ) : markedGuessed ? (
                  <>
                    <span>Back next session (counted as guessed) ·</span>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleToggleGuessed}
                      className="inline-flex min-h-11 min-w-11 items-center justify-center px-1.5 font-semibold text-accent underline underline-offset-4 transition-colors hover:text-foreground"
                    >
                      Undo
                    </button>
                  </>
                ) : (
                  <>
                    <span>
                      {isLessonCheck
                        ? 'Counts toward your lesson check ·'
                        : `Back in ${goodIntervalLabel} ·`}
                    </span>
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={handleToggleGuessed}
                      className="inline-flex min-h-11 items-center px-1 font-semibold text-accent underline underline-offset-4 transition-colors hover:text-foreground"
                    >
                      I guessed
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Fixed Bottom Action Bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-canvas px-4 pt-2.5 pb-safe">
        <div className="mx-auto max-w-prose">
          {!evaluation ? (
            <button
              type="button"
              disabled={
                selectedIds.length !== question.selectCount || isSaving
              }
              onClick={handleSubmit}
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105 disabled:bg-surface-elevated disabled:text-muted-foreground"
            >
              {submitLabel}
            </button>
          ) : (
            <button
              type="button"
              disabled={isSaving || Boolean(saveError)}
              onClick={handleContinue}
              className="flex min-h-12 w-full items-center justify-center rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105 disabled:bg-surface-elevated disabled:text-muted-foreground"
            >
              {currentIndex + 1 < queue.length ? 'Continue' : 'Finish'}
            </button>
          )}
        </div>
      </div>

      {/* Native Modal Dialog for Leave Practice Confirmation */}
      <dialog
        ref={leaveDialogRef}
        aria-labelledby={leaveDialogTitleId}
        {...({ closedby: 'any' } as Record<string, string>)}
        onPointerDown={handleDialogPointerDown}
        onPointerUp={handleDialogPointerUp}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-border-strong bg-surface p-5 text-foreground shadow-2xl"
      >
        <h2 id={leaveDialogTitleId} className="text-lg font-bold text-foreground">
          Leave practice?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-secondary">
          {saveError
            ? "Your last answer hasn't saved yet. Leaving now will lose it."
            : 'Your answered questions are already saved on this device.'}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            autoFocus
            onClick={() => leaveDialogRef.current?.close()}
            className="min-h-11 rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-surface-elevated"
          >
            Stay
          </button>
          <button
            type="button"
            onClick={() => {
              leaveDialogRef.current?.close();
              onExit();
            }}
            className="min-h-11 rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:brightness-105"
          >
            Leave
          </button>
        </div>
      </dialog>
    </div>
  );
}
