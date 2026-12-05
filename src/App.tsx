import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import { registerSW } from 'virtual:pwa-register';
import { X } from 'lucide-react';
import {
  CONTENT_PACK_VERSION,
  DOMAINS,
  SCENARIOS,
  TRAP_LABELS,
  type AttemptRecord,
  type DomainId,
  type ExamDraft,
  type ExamMode,
  type ExamResult,
  type FlipPair,
  type QuestionItem,
  type ScenarioId,
  type SprintSettings,
  type TaskBrief,
  type TaskFsrsState,
  type TrapCategory,
} from './types/content';
import { UI_COPY } from './copy';
import {
  ALL_TASK_BRIEFS,
  FIXED_MOCKS,
  LAPTOP_LABS,
  SEALED_QUESTIONS,
  getFixedMock,
  getQuestionById,
  getTaskBrief,
} from './data';
import type { FixedMockId } from './data/mock-exams';
import type { SprintAction, SprintStep } from './data/sprint-plan';
import {
  buildColdCheckpoint,
  buildDueReviewQueue,
  buildExamSimulation,
  buildFixedMockExam,
  buildLessonCheck,
  buildScenarioSprint,
  buildSmartQueue,
  buildTrapDrill,
  computeDueReviewTasks,
  computeNextAppointment,
  computeGoNoGo,
  computeReadiness,
  computeSprintSchedule,
  computeDecisionUrgency,
  prioritizeDecision,
  computeTodayMomentum,
  computeTopicMastery,
  createExamDraft,
  discardExamDraft,
  draftRevision,
  examResultId,
  finalizeExamSession,
  type FinalizeExamOutcome,
  getEarlierMissedTaskIds,
  getFixedMockResults,
  getSprintStepStatus,
  isStorageVolatile,
  isTaskDue,
  lessonsOpenedForDomain,
  loadAllProgress,
  markBriefCompleted,
  markBriefOpened,
  practicePool,
  saveAttempt,
  updateExamDraft,
  saveSprintSettings,
  saveTaskFsrs,
  buildFinalizeArtifacts,
  scoreExamDraft,
  selectTodayHero,
  toggleBriefCompleted,
  toggleLabCompleted,
  toggleLabStep,
  toggleQuestionFlagged,
  toggleSprintStepDone,
  type Progress,
  type SprintProgressContext,
  type TodayHeroAction,
} from './engine';
import { BottomNav, type AppTab } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { LearnSubTab } from './components/LearnView';
import type { ReviewSubTab } from './components/DriftTrapsView';
import type { PracticeSubView } from './components/PracticeView';
import type {
  PreSessionSnapshot,
  SessionMode,
} from './components/QuestionSession';
import type { FinalizedExamPayload } from './components/ExamSession';
import { TodayView } from './components/TodayView';
import type { SprintMockStatus } from './components/SprintTodayView';

const BackupDrawer = lazy(() =>
  import('./components/BackupDrawer').then((m) => ({
    default: m.BackupDrawer,
  })),
);
const GuideSheet = lazy(() =>
  import('./components/GuideSheet').then((m) => ({
    default: m.GuideSheet,
  })),
);
const ProgressSheet = lazy(() =>
  import('./components/ProgressSheet').then((m) => ({
    default: m.ProgressSheet,
  })),
);
const LearnView = lazy(() =>
  import('./components/LearnView').then((m) => ({ default: m.LearnView })),
);
const TaskBriefSheet = lazy(() =>
  import('./components/TaskBriefSheet').then((m) => ({
    default: m.TaskBriefSheet,
  })),
);
const DriftTrapsView = lazy(() =>
  import('./components/DriftTrapsView').then((m) => ({
    default: m.DriftTrapsView,
  })),
);
const PracticeView = lazy(() =>
  import('./components/PracticeView').then((m) => ({
    default: m.PracticeView,
  })),
);
const QuestionSession = lazy(() =>
  import('./components/QuestionSession').then((m) => ({
    default: m.QuestionSession,
  })),
);
const ExamSession = lazy(() =>
  import('./components/ExamSession').then((m) => ({
    default: m.ExamSession,
  })),
);
const SprintTodayView = lazy(() =>
  import('./components/SprintTodayView').then((m) => ({
    default: m.SprintTodayView,
  })),
);
const SprintSetupSheet = lazy(() =>
  import('./components/SprintSetupSheet').then((m) => ({
    default: m.SprintSetupSheet,
  })),
);
const SprintGuideSheet = lazy(() =>
  import('./components/SprintGuideSheet').then((m) => ({
    default: m.SprintGuideSheet,
  })),
);
const ExamTipsSheet = lazy(() =>
  import('./components/ExamTipsSheet').then((m) => ({
    default: m.ExamTipsSheet,
  })),
);

const ALL_TASK_IDS = ALL_TASK_BRIEFS.map((b) => b.id);
const SIMULATION_DURATION_MS = 120 * 60 * 1000;
const CHECKPOINT_DURATION_MS = 60 * 60 * 1000;
const CLOCK_TICK_MS = 60 * 1000;
const SW_CHECK_INTERVAL_MS = 5 * 60 * 1000;

const INITIAL_PROGRESS: Progress = {
  attempts: [],
  fsrsByTask: {},
  completedBriefIds: [],
  completedLabIds: [],
  flaggedQuestionIds: [],
  completedLabSteps: {},
  examDraft: null,
  examResults: [],
  checkpointReleased: false,
  sprint: null,
  sprintDoneStepIds: [],
  openedBriefIds: [],
};

type TodaySheet = 'none' | 'progress' | 'guide' | 'sprint-setup' | 'tips' | 'sprint-guide';
/** In sprint mode, 'plan' shows the day checklist and 'free' shows the regular Today view. */
type TodayMode = 'plan' | 'free';

interface ActiveSession {
  key: number;
  queue: QuestionItem[];
  mode: SessionMode;
  title: string;
  preSessionSnapshot: PreSessionSnapshot;
}

interface ActiveExam {
  key: number;
  initialDraft: ExamDraft;
  initialFinalized?: FinalizedExamPayload | null;
  isRetake?: boolean;
}

interface NavSnapshot {
  ccarfNav: true;
  activeTab: AppTab;
  todaySheet: TodaySheet;
  learnSubTab: LearnSubTab;
  learnDomainFilter: DomainId | 'all';
  selectedBriefId: string | null;
  overlayBriefId: string | null;
  reviewSubTab: ReviewSubTab;
  practiceSubView: PracticeSubView;
  hasSession: boolean;
  hasExam: boolean;
  todayMode?: TodayMode;
  factDomainFilter?: DomainId[];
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

/** A fixed mock attempt is a retake when the same form was submitted before it started. */
function isRetakeOf(
  exam: Pick<ExamDraft, 'mode' | 'formId' | 'startedAt'>,
  results: readonly ExamResult[],
): boolean {
  return (
    exam.mode === 'fixed-mock' &&
    results.some(
      ({ mode, formId, completedAt }) =>
        mode === 'fixed-mock' &&
        formId === exam.formId &&
        Date.parse(completedAt) <= Date.parse(exam.startedAt),
    )
  );
}

/** The results screen payload for a persisted result (always scored from what storage kept). */
function payloadFromResult(result: ExamResult, timedOut = false): FinalizedExamPayload {
  const questions = result.questionIds
    .map((id) => getQuestionById(id))
    .filter((q): q is QuestionItem => Boolean(q));
  return {
    result,
    score: scoreExamDraft(questions, result.answers ?? {}),
    ...(timedOut ? { timedOut: true } : {}),
  };
}

/** A read-only draft that reopens a finished sitting for answer review. */
function draftFromResult(result: ExamResult): ExamDraft {
  const limitMs =
    result.mode === 'checkpoint' ? CHECKPOINT_DURATION_MS : SIMULATION_DURATION_MS;
  return {
    mode: result.mode,
    ...(result.formId ? { formId: result.formId } : {}),
    startedAt: result.startedAt,
    deadlineAt: new Date(Date.parse(result.startedAt) + limitMs).toISOString(),
    questionIds: [...result.questionIds],
    drawnScenarios: [...result.drawnScenarios],
    contentVersion: result.contentVersion,
    answers: result.answers ?? {},
    flags: result.flags ?? [],
    position: 0,
    attemptIds: {},
  };
}

const STALE_EXAM_MESSAGE =
  'This exam was changed, submitted or replaced in another tab (or a newer copy was saved), so this copy was not saved. The latest saved state is shown.';

/** Thrown to ExamSession when storage refused a submit as stale (the app already explained why). */
class StaleExamError extends Error {
  constructor() {
    super('this sitting was changed in another tab');
    this.name = 'StaleExamError';
  }
}

const UNSCORED_EXAM_MESSAGE =
  'An open fixed mock sitting included questions retired by a content update, so it was recorded as unscored. That form\'s first sitting is spent: later attempts are practice-only.';

function LoadingStatus({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-busy="true"
      className="flex min-h-[60dvh] items-center justify-center px-4"
    >
      <p className="text-sm text-muted-foreground">{label}</p>
    </div>
  );
}

interface UnsavedDraft {
  draft: ExamDraft;
  /** Stored revision the failed save was based on. */
  revision: number;
}

/**
 * Writes this tab's failed-save snapshot before an expired sitting is scored, only if storage
 * is still at the revision that snapshot was based on. Throws if storage is still failing.
 */
async function flushUnsavedDraft(
  ref: { current: UnsavedDraft | null },
  stored: ExamDraft,
): Promise<void> {
  const unsaved = ref.current;
  if (!unsaved || examResultId(unsaved.draft) !== examResultId(stored)) return;
  if (unsaved.revision !== draftRevision(stored)) {
    ref.current = null;
    return;
  }
  await updateExamDraft({ ...unsaved.draft, revision: unsaved.revision });
  ref.current = null;
}

export default function App() {
  const mainRef = useRef<HTMLElement>(null);
  const didMountFocusRef = useRef(false);
  const historyDepthRef = useRef(0);
  const ignoringPopRef = useRef(false);
  const reconcilingDraftRef = useRef(false);
  /** Draft saves run one at a time, each based on the last revision storage confirmed. */
  const draftSaveChainRef = useRef<Promise<void>>(Promise.resolve());
  const draftRevisionRef = useRef<{ id: string; revision: number } | null>(null);
  /**
   * Latest draft snapshot whose save failed, with the stored revision it was based on. It is
   * retried before the sitting is scored, but only while storage is still at that revision.
   */
  const unsavedDraftRef = useRef<UnsavedDraft | null>(null);
  const exitExamRef = useRef<() => void>(() => undefined);
  const swUpdateFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(
    null,
  );
  const swRegistrationRef = useRef<ServiceWorkerRegistration | null>(null);
  const lastSwCheckRef = useRef<number>(Date.now());

  // Shared Cold Checkpoint guard dialog
  const checkpointDialogRef = useRef<HTMLDialogElement>(null);
  const checkpointSaveButtonRef = useRef<HTMLButtonElement>(null);
  const checkpointOpenerRef = useRef<HTMLElement | null>(null);
  const checkpointStartingRef = useRef(false);
  const checkpointBackdropPointer = useRef<number | null>(null);

  // Storage & environment state
  const [progress, setProgress] = useState<Progress>(INITIAL_PROGRESS);
  const progressRef = useRef<Progress>(INITIAL_PROGRESS);
  useEffect(() => {
    progressRef.current = progress;
  }, [progress]);

  const [isLoaded, setIsLoaded] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [storageActionError, setStorageActionError] = useState<string | null>(
    null,
  );
  const [volatileStorage, setVolatileStorage] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [isOfflineCached, setIsOfflineCached] = useState<boolean>(() =>
    typeof navigator !== 'undefined' && 'serviceWorker' in navigator
      ? Boolean(navigator.serviceWorker.controller)
      : false,
  );
  const [persistedStorage, setPersistedStorage] = useState<boolean | null>(
    null,
  );
  const [swUpdateReady, setSwUpdateReady] = useState(false);

  // Local clock tick so day rollover and due reviews never go stale overnight
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const tick = () => setNowMs(Date.now());
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') tick();
    };
    const interval = window.setInterval(tick, CLOCK_TICK_MS);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Backup drawer state (kept mounted once opened so native <dialog> restores focus cleanly)
  const [isBackupOpen, setIsBackupOpen] = useState(false);
  const [hasOpenedBackup, setHasOpenedBackup] = useState(false);

  // Navigation & view state
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [todaySheet, setTodaySheet] = useState<TodaySheet>('none');
  const [learnSubTab, setLearnSubTab] = useState<LearnSubTab>('lessons');
  const [learnDomainFilter, setLearnDomainFilter] = useState<
    DomainId | 'all'
  >('all');
  const [learnScrollY, setLearnScrollY] = useState<number>(0);
  const [selectedBrief, setSelectedBrief] = useState<TaskBrief | null>(null);
  const [overlayBrief, setOverlayBrief] = useState<TaskBrief | null>(null);
  const [reviewSubTab, setReviewSubTab] = useState<ReviewSubTab>('drift');
  const [practiceSubView, setPracticeSubView] =
    useState<PracticeSubView>('menu');
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(
    null,
  );
  const [activeExam, setActiveExam] = useState<ActiveExam | null>(null);
  const [todayMode, setTodayMode] = useState<TodayMode>('plan');
  const [factDomainFilter, setFactDomainFilter] = useState<DomainId[]>([]);
  const [focusLabId, setFocusLabId] = useState<string | null>(null);
  const handleFocusLabHandled = useCallback(() => setFocusLabId(null), []);

  const openBackupDrawer = useCallback(() => {
    setHasOpenedBackup(true);
    setIsBackupOpen(true);
  }, []);

  const reconcileExamDraft = useCallback(
    async (
      loaded: Progress,
    ): Promise<{
      progress: Progress;
      expiredExam?: { draft: ExamDraft; finalized: FinalizedExamPayload };
    }> => {
      const draft = loaded.examDraft;
      if (!draft) return { progress: loaded };

      const hasAllQuestions =
        draft.questionIds.length > 0 &&
        draft.questionIds.every((id) => Boolean(getQuestionById(id)));
      const alreadyCommitted = (loaded.examResults ?? []).some(
        ({ id }) => id === examResultId(draft),
      );
      const outdated = draft.contentVersion !== CONTENT_PACK_VERSION || !hasAllQuestions;

      // A started fixed mock is never discarded (that would restore its cold eligibility): it
      // is scored like an expired sitting, or recorded as unscored if questions were retired.
      if (!alreadyCommitted && outdated && draft.mode !== 'fixed-mock') {
        // A checkpoint draft that can't be resumed still spends the seal.
        const updated = await discardExamDraft({
          releaseCheckpoint: draft.mode === 'checkpoint',
          expected: draft,
        });
        return { progress: updated };
      }

      if (alreadyCommitted || outdated || Date.now() >= Date.parse(draft.deadlineAt)) {
        // Deadline expiry scores the authoritative stored answers (no revision check: after the
        // deadline they are final whichever tab saved them). A sitting that was already
        // recorded (e.g. restored from a backup) just has its slot cleared.
        // This tab's last answer may have failed to save: write it first (throws if storage is
        // still failing, so the sitting stays unscored and is retried on the next check).
        if (!alreadyCommitted) {
          await draftSaveChainRef.current;
          await flushUnsavedDraft(unsavedDraftRef, draft);
        }
        const outcome: FinalizeExamOutcome = await finalizeExamSession({
          expected: draft,
          build: buildFinalizeArtifacts,
        });
        if (outcome.status !== 'committed') return { progress: outcome.progress };
        if (outcome.result.unscored) {
          setStorageActionError(UNSCORED_EXAM_MESSAGE);
          return { progress: outcome.progress };
        }
        return {
          progress: outcome.progress,
          expiredExam: {
            draft: outcome.draft,
            finalized: payloadFromResult(outcome.result, true),
          },
        };
      }

      return { progress: loaded };
    },
    [],
  );

  const openExpiredExamResults = useCallback(
    (expiredExam: { draft: ExamDraft; finalized: FinalizedExamPayload }) => {
      setOverlayBrief(null);
      setSelectedBrief(null);
      setTodaySheet('none');
      setActiveSession(null);
      setActiveExam({
        key: Date.now(),
        initialDraft: expiredExam.draft,
        initialFinalized: expiredExam.finalized,
        isRetake: isRetakeOf(expiredExam.draft, progressRef.current.examResults ?? []),
      });
      window.scrollTo({ top: 0, behavior: 'instant' });
    },
    [],
  );

  const attemptInitialLoad = useCallback(async () => {
    setLoadError(null);
    setIsLoaded(false);
    try {
      const raw = await loadAllProgress();
      let loaded: Progress = raw;
      let expiredExam:
        | { draft: ExamDraft; finalized: FinalizedExamPayload }
        | undefined;
      try {
        const reconciled = await reconcileExamDraft(raw);
        loaded = reconciled.progress;
        expiredExam = reconciled.expiredExam;
      } catch (err) {
        setStorageActionError(
          err instanceof Error
            ? `Couldn't finalize expired exam (${err.message}).`
            : "Couldn't finalize expired exam.",
        );
      }
      progressRef.current = loaded;
      setProgress(loaded);
      setVolatileStorage(isStorageVolatile());
      setIsLoaded(true);
      if (expiredExam) {
        openExpiredExamResults(expiredExam);
      }
    } catch (err) {
      setVolatileStorage(isStorageVolatile());
      setLoadError(
        err instanceof Error
          ? err.message
          : 'The browser could not open IndexedDB storage.',
      );
      setIsLoaded(true);
    }
  }, [openExpiredExamResults, reconcileExamDraft]);

  const refreshProgress = useCallback(async () => {
    const raw = await loadAllProgress();
    const { progress: loaded, expiredExam } = await reconcileExamDraft(raw);
    progressRef.current = loaded;
    setProgress(loaded);
    setVolatileStorage(isStorageVolatile());
    if (expiredExam) {
      openExpiredExamResults(expiredExam);
    }
  }, [openExpiredExamResults, reconcileExamDraft]);

  // Initial load, online/offline listeners, and safe PWA update registration
  useEffect(() => {
    let mounted = true;
    loadAllProgress()
      .then(async (raw) => {
        try {
          return await reconcileExamDraft(raw);
        } catch (err) {
          if (mounted) {
            setStorageActionError(
              err instanceof Error
                ? `Couldn't finalize expired exam (${err.message}).`
                : "Couldn't finalize expired exam.",
            );
          }
          return { progress: raw };
        }
      })
      .then(({ progress: loaded, expiredExam }) => {
        if (!mounted) return;
        progressRef.current = loaded;
        setProgress(loaded);
        setVolatileStorage(isStorageVolatile());
        setIsLoaded(true);
        if (expiredExam) {
          openExpiredExamResults(expiredExam);
        }
      })
      .catch((err) => {
        if (!mounted) return;
        setVolatileStorage(isStorageVolatile());
        setLoadError(
          err instanceof Error
            ? err.message
            : 'The browser could not open IndexedDB storage.',
        );
        setIsLoaded(true);
      });

    if (typeof navigator !== 'undefined' && navigator.storage?.persisted) {
      navigator.storage
        .persisted()
        .then((val) => {
          if (mounted) setPersistedStorage(val);
        })
        .catch(() => undefined);
    }

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const handleControllerChange = () => {
      if (mounted) setIsOfflineCached(true);
    };
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener(
        'controllerchange',
        handleControllerChange,
      );
      navigator.serviceWorker
        .getRegistration()
        .then((reg) => {
          if (reg && !swRegistrationRef.current) {
            swRegistrationRef.current = reg;
          }
          if (mounted && (navigator.serviceWorker.controller || reg?.active)) {
            setIsOfflineCached(true);
          }
        })
        .catch(() => undefined);
    }

    try {
      const updateSW = registerSW({
        onNeedRefresh() {
          if (mounted) setSwUpdateReady(true);
        },
        onOfflineReady() {
          if (mounted) setIsOfflineCached(true);
        },
        onRegisteredSW(_swUrl, registration) {
          if (registration) swRegistrationRef.current = registration;
        },
      });
      swUpdateFnRef.current = updateSW;
    } catch {
      // Ignore outside browser/SW context
    }

    return () => {
      mounted = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener(
          'controllerchange',
          handleControllerChange,
        );
      }
    };
  }, [openExpiredExamResults, reconcileExamDraft]);

  // Throttled foreground service worker update checks (never reloads by itself)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }
    const maybeCheckForUpdate = () => {
      if (document.visibilityState !== 'visible' || !navigator.onLine) return;
      const reg = swRegistrationRef.current;
      if (!reg || reg.waiting || reg.installing) return;
      if (Date.now() - lastSwCheckRef.current < SW_CHECK_INTERVAL_MS) return;
      lastSwCheckRef.current = Date.now();
      reg.update().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', maybeCheckForUpdate);
    window.addEventListener('online', maybeCheckForUpdate);
    return () => {
      document.removeEventListener('visibilitychange', maybeCheckForUpdate);
      window.removeEventListener('online', maybeCheckForUpdate);
    };
  }, []);

  // Background visibilitychange & deadline auto-finalize when not inside ExamSession
  useEffect(() => {
    if (!isLoaded || activeExam || !progress.examDraft) return;
    const draft = progress.examDraft;

    const checkBackgroundDraft = async () => {
      if (reconcilingDraftRef.current) return;
      const current = progressRef.current;
      if (!current.examDraft) return;
      const d = current.examDraft;
      const hasAllQuestions =
        d.questionIds.length > 0 &&
        d.questionIds.every((id) => Boolean(getQuestionById(id)));
      if (
        d.contentVersion !== CONTENT_PACK_VERSION ||
        !hasAllQuestions ||
        Date.now() >= Date.parse(d.deadlineAt)
      ) {
        reconcilingDraftRef.current = true;
        try {
          const { progress: updated, expiredExam } =
            await reconcileExamDraft(current);
          progressRef.current = updated;
          setProgress(updated);
          setVolatileStorage(isStorageVolatile());
          if (expiredExam) {
            openExpiredExamResults(expiredExam);
          }
        } catch (err) {
          setStorageActionError(
            err instanceof Error
              ? `Couldn't finalize expired exam (${err.message}).`
              : "Couldn't finalize expired exam.",
          );
        } finally {
          reconcilingDraftRef.current = false;
        }
      }
    };

    const remainingMs = Math.max(0, Date.parse(draft.deadlineAt) - Date.now());
    const timer = window.setTimeout(() => {
      void checkBackgroundDraft();
    }, remainingMs);

    const handleVisibility = () => {
      void checkBackgroundDraft();
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [
    isLoaded,
    activeExam,
    progress.examDraft,
    openExpiredExamResults,
    reconcileExamDraft,
  ]);

  // Build snapshot for browser history
  const buildSnapshot = useCallback(
    (overrides?: Partial<NavSnapshot>): NavSnapshot => ({
      ccarfNav: true,
      activeTab,
      todaySheet,
      learnSubTab,
      learnDomainFilter,
      selectedBriefId: selectedBrief?.id ?? null,
      overlayBriefId: overlayBrief?.id ?? null,
      reviewSubTab,
      practiceSubView,
      hasSession: Boolean(activeSession),
      hasExam: Boolean(activeExam),
      todayMode,
      factDomainFilter,
      ...overrides,
    }),
    [
      activeTab,
      todaySheet,
      learnSubTab,
      learnDomainFilter,
      selectedBrief,
      overlayBrief,
      reviewSubTab,
      practiceSubView,
      activeSession,
      activeExam,
      todayMode,
      factDomainFilter,
    ],
  );

  const pushNavHistory = useCallback(
    (overrides: Partial<NavSnapshot>) => {
      if (typeof window === 'undefined') return;
      try {
        const nextSnap = buildSnapshot(overrides);
        window.history.pushState(nextSnap, '');
        historyDepthRef.current += 1;
      } catch {
        // Ignore history restrictions in sandboxed environments
      }
    },
    [buildSnapshot],
  );

  const popOneHistoryIfPushed = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (historyDepthRef.current > 0) {
      ignoringPopRef.current = true;
      historyDepthRef.current -= 1;
      try {
        window.history.back();
      } catch {
        ignoringPopRef.current = false;
      }
    }
  }, []);

  // Seed initial history entry & listen for browser/Android Back (popstate)
  useEffect(() => {
    try {
      if (!window.history.state?.ccarfNav) {
        const initial: NavSnapshot = {
          ccarfNav: true,
          activeTab: 'today',
          todaySheet: 'none',
          learnSubTab: 'lessons',
          learnDomainFilter: 'all',
          selectedBriefId: null,
          overlayBriefId: null,
          reviewSubTab: 'drift',
          practiceSubView: 'menu',
          hasSession: false,
          hasExam: false,
          todayMode: 'plan',
          factDomainFilter: [],
        };
        window.history.replaceState(initial, '');
      }
    } catch {
      // Ignore history errors
    }

    const handlePopState = (event: PopStateEvent) => {
      if (ignoringPopRef.current) {
        ignoringPopRef.current = false;
        return;
      }
      historyDepthRef.current = Math.max(0, historyDepthRef.current - 1);
      const snap = event.state as NavSnapshot | null;
      if (!snap || !snap.ccarfNav) {
        setOverlayBrief(null);
        setActiveSession(null);
        setActiveExam(null);
        setSelectedBrief(null);
        setTodaySheet('none');
        setPracticeSubView('menu');
        return;
      }

      setActiveTab(snap.activeTab);
      setTodaySheet(snap.todaySheet);
      setLearnSubTab(snap.learnSubTab);
      setLearnDomainFilter(snap.learnDomainFilter);
      setSelectedBrief(
        snap.selectedBriefId ? (getTaskBrief(snap.selectedBriefId) ?? null) : null,
      );
      setOverlayBrief(
        snap.overlayBriefId ? (getTaskBrief(snap.overlayBriefId) ?? null) : null,
      );
      setReviewSubTab(snap.reviewSubTab);
      setPracticeSubView(snap.practiceSubView);
      setTodayMode(snap.todayMode ?? 'plan');
      setFactDomainFilter(snap.factDomainFilter ?? []);
      if (!snap.hasSession) {
        setActiveSession(null);
      }
      if (!snap.hasExam) {
        setActiveExam(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Move keyboard focus to visible view's <h1> on view transitions
  const viewFocusSignature = `${isLoaded}|${Boolean(loadError)}|${activeTab}|${todaySheet}|${todayMode}|${reviewSubTab === 'facts'}|${selectedBrief?.id ?? ''}|${overlayBrief?.id ?? ''}|${activeSession?.key ?? ''}|${activeExam?.key ?? ''}|${practiceSubView}`;
  useEffect(() => {
    if (!isLoaded) return;
    if (!didMountFocusRef.current) {
      didMountFocusRef.current = true;
      return;
    }

    const isHeadingVisible = (h1: HTMLElement): boolean => {
      let node: HTMLElement | null = h1;
      while (node && node !== mainRef.current) {
        if (
          node.hidden ||
          node.style.display === 'none' ||
          window.getComputedStyle(node).display === 'none' ||
          window.getComputedStyle(node).visibility === 'hidden'
        ) {
          return false;
        }
        node = node.parentElement;
      }
      return true;
    };

    const focusVisibleHeading = (): boolean => {
      const headings =
        mainRef.current?.querySelectorAll<HTMLElement>('h1') ?? [];
      for (const h1 of headings) {
        if (isHeadingVisible(h1)) {
          h1.focus({ preventScroll: true });
          if (document.activeElement === h1) {
            return true;
          }
        }
      }
      return false;
    };

    let observer: MutationObserver | null = null;
    const raf = window.requestAnimationFrame(() => {
      if (focusVisibleHeading()) return;
      if (mainRef.current && typeof MutationObserver !== 'undefined') {
        observer = new MutationObserver(() => {
          if (focusVisibleHeading()) {
            observer?.disconnect();
            observer = null;
          }
        });
        observer.observe(mainRef.current, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['hidden', 'style'],
        });
      }
    });

    return () => {
      window.cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [viewFocusSignature, isLoaded]);

  // Fixed mock forms join practice only after they have been submitted once.
  const releasedMockFormIds = useMemo(
    () =>
      [
        ...new Set(
          (progress.examResults ?? []).flatMap(({ mode, formId }) =>
            mode === 'fixed-mock' && formId ? [formId] : [],
          ),
        ),
      ].sort(),
    [progress.examResults],
  );
  const releasedMockKey = releasedMockFormIds.join(',');

  // Leak-free practice pool (never exposes sealed Cold Checkpoint or unsubmitted mock items!)
  const pool = useMemo(
    () =>
      practicePool({
        checkpointReleased: progress.checkpointReleased,
        releasedMockFormIds: releasedMockKey ? releasedMockKey.split(',') : [],
      }),
    [progress.checkpointReleased, releasedMockKey],
  );

  // Readiness & queue counts
  const readiness = useMemo(
    () =>
      computeReadiness(
        progress.attempts,
        ALL_TASK_IDS,
        progress.completedBriefIds,
        progress.completedLabIds,
        progress.examResults ?? [],
        pool,
      ),
    [
      progress.attempts,
      progress.completedBriefIds,
      progress.completedLabIds,
      progress.examResults,
      pool,
    ],
  );

  const { dueCount, unseenCount } = useMemo(() => {
    const now = new Date();
    const due = Object.values(progress.fsrsByTask).filter((state) =>
      isTaskDue(state, now),
    ).length;
    const seenQuestionIds = new Set(
      progress.attempts.map((a) => a.questionId),
    );
    const unseen = pool.filter((q) => !seenQuestionIds.has(q.id)).length;

    return {
      dueCount: due,
      unseenCount: unseen,
    };
  }, [progress.fsrsByTask, progress.attempts, pool]);

  // Refresh the clock whenever progress changes so freshly saved answers count immediately
  useEffect(() => {
    setNowMs(Date.now());
  }, [progress]);

  const canStartCheckpoint = SEALED_QUESTIONS.length > 0;

  const momentum = useMemo(
    () => computeTodayMomentum(progress.attempts, new Date(nowMs)),
    [progress.attempts, nowMs],
  );
  const dueTasks = useMemo(
    () => computeDueReviewTasks(progress.fsrsByTask, new Date(nowMs)),
    [progress.fsrsByTask, nowMs],
  );
  const nextAppointment = useMemo(
    () => computeNextAppointment(progress.fsrsByTask, new Date(nowMs)),
    [progress.fsrsByTask, nowMs],
  );
  const mastery = useMemo(
    () =>
      computeTopicMastery(
        ALL_TASK_BRIEFS,
        progress.completedBriefIds,
        progress.attempts,
        progress.fsrsByTask,
        new Date(nowMs),
      ),
    [progress.completedBriefIds, progress.attempts, progress.fsrsByTask, nowMs],
  );
  // 7-Day Sprint state
  const sprintSettings: SprintSettings | null = progress.sprint ?? null;
  const sprintActive =
    sprintSettings?.mode === 'sprint' && Boolean(sprintSettings.examAt);
  const needsSprintSetup = progress.sprint === null || progress.sprint === undefined;
  const sprintSchedule = useMemo(
    () =>
      sprintSettings?.mode === 'sprint' && sprintSettings.examAt
        ? computeSprintSchedule(
            { examAt: sprintSettings.examAt, startedAt: sprintSettings.startedAt },
            new Date(nowMs),
          )
        : null,
    [sprintSettings, nowMs],
  );
  const checkpointTaken =
    Boolean(progress.checkpointReleased) || readiness.checkpointSummary.completed;
  const sprintCtx = useMemo<SprintProgressContext>(
    () => ({
      examResults: progress.examResults ?? [],
      checkpointTaken,
      completedBriefIds: progress.completedBriefIds,
      openedBriefIds: progress.openedBriefIds ?? [],
      completedLabIds: progress.completedLabIds,
      doneStepIds: progress.sprintDoneStepIds ?? [],
    }),
    [
      progress.examResults,
      checkpointTaken,
      progress.completedBriefIds,
      progress.openedBriefIds,
      progress.completedLabIds,
      progress.sprintDoneStepIds,
    ],
  );
  const getStepStatus = useCallback(
    (step: SprintStep) => getSprintStepStatus(step, sprintCtx),
    [sprintCtx],
  );
  // Urgency comes from the real deadline and now; when urgent, the checkpoint and go/no-go
  // move to the top of their day.
  const sprintUrgency = useMemo(
    () =>
      sprintSchedule
        ? computeDecisionUrgency(sprintSchedule, new Date(nowMs), (step) => getStepStatus(step).done)
        : null,
    [sprintSchedule, nowMs, getStepStatus],
  );
  const displayedSprintSchedule = useMemo(
    () =>
      sprintSchedule
        ? prioritizeDecision(sprintSchedule, sprintUrgency, (step) => getStepStatus(step).done)
        : null,
    [sprintSchedule, sprintUrgency, getStepStatus],
  );
  const getLessonProgress = useCallback(
    (domainId: DomainId) => lessonsOpenedForDomain(domainId, sprintCtx),
    [sprintCtx],
  );
  const mockStatus = useMemo(
    () =>
      Object.fromEntries(
        FIXED_MOCKS.map((form) => [
          form.id,
          {
            ready: form.questions.length > 0,
            first: getFixedMockResults(progress.examResults ?? [], form.id).first,
          },
        ]),
      ) as Record<FixedMockId, SprintMockStatus>,
    [progress.examResults],
  );
  const sprintCheckpointResult = readiness.checkpointSummary.completed
    ? {
        correct: readiness.checkpointSummary.correct,
        total: readiness.checkpointSummary.total,
      }
    : null;
  const domain1Stats = readiness.domainStats['agentic-architecture'];
  const domain1 = {
    accuracy: domain1Stats.unseenAccuracy,
    count: domain1Stats.unseenAttemptCount,
  };
  const labsCompleted = progress.completedLabIds.filter((id) =>
    LAPTOP_LABS.some((lab) => lab.id === id),
  ).length;
  const outstandingLabs = useMemo(
    () =>
      LAPTOP_LABS.filter((lab) => !progress.completedLabIds.includes(lab.id)).map(
        ({ id, number, title }) => ({ id, number, title }),
      ),
    [progress.completedLabIds],
  );
  const goNoGo = computeGoNoGo({
    checkpoint: sprintCheckpointResult,
    domain1,
    labsCompleted,
  });

  // During a sprint, Free study never shows the "Done for today" cap.
  const heroMomentum = useMemo(
    () => (sprintActive ? { ...momentum, goalMet: false } : momentum),
    [sprintActive, momentum],
  );

  const todayHero = useMemo(
    () =>
      selectTodayHero({
        attempts: progress.attempts,
        completedBriefIds: progress.completedBriefIds,
        examDraft: progress.examDraft ?? null,
        examResults: progress.examResults ?? [],
        checkpointReleased: Boolean(progress.checkpointReleased),
        canStartCheckpoint,
        readiness,
        momentum: heroMomentum,
        dueTasks,
        allBriefs: ALL_TASK_BRIEFS,
        pool,
        now: new Date(nowMs),
      }),
    [
      progress.attempts,
      progress.completedBriefIds,
      progress.examDraft,
      progress.examResults,
      progress.checkpointReleased,
      canStartCheckpoint,
      readiness,
      heroMomentum,
      dueTasks,
      pool,
      nowMs,
    ],
  );
  const nextUnreadBrief = useMemo(() => {
    const completed = new Set(progress.completedBriefIds);
    return (
      [...ALL_TASK_BRIEFS]
        .sort((a, b) => a.id.localeCompare(b.id))
        .find((b) => !completed.has(b.id)) ?? null
    );
  }, [progress.completedBriefIds]);
  const currentStage: 1 | 2 | 3 = !readiness.checklist.allTasksAttempted
    ? 1
    : !readiness.checklist.latestSimulationPassed
      ? 2
      : 3;
  const selectedLessonCheckCount = useMemo(
    () =>
      selectedBrief
        ? buildLessonCheck(pool, selectedBrief.id, progress.attempts, 2, () => 0)
            .length
        : 0,
    [pool, selectedBrief, progress.attempts],
  );

  // Track opened lessons so "Read the Domain N lessons" sprint steps can tick themselves off.
  const openedBriefId = selectedBrief?.id ?? overlayBrief?.id ?? null;
  useEffect(() => {
    if (!isLoaded || !openedBriefId) return;
    if (progressRef.current.openedBriefIds?.includes(openedBriefId)) return;
    markBriefOpened(openedBriefId)
      .then((added) => {
        if (!added) return;
        setProgress((prev) => {
          if (prev.openedBriefIds?.includes(openedBriefId)) return prev;
          const updated = {
            ...prev,
            openedBriefIds: [...(prev.openedBriefIds ?? []), openedBriefId],
          };
          progressRef.current = updated;
          return updated;
        });
      })
      .catch(() => undefined);
  }, [isLoaded, openedBriefId]);

  // Practice session launchers
  const launchSession = (
    queue: QuestionItem[],
    mode: SessionMode,
    title: string,
  ) => {
    if (queue.length === 0) return;
    const snapshotNow = new Date();
    const preSessionSnapshot: PreSessionSnapshot = {
      coveredTasks: readiness.coveredTasks,
      earlierMissedTaskIds: getEarlierMissedTaskIds(
        progress.attempts,
        snapshotNow,
      ),
      todayAnsweredBefore: computeTodayMomentum(progress.attempts, snapshotNow)
        .todayAnswered,
    };
    pushNavHistory({
      hasSession: true,
      hasExam: false,
      overlayBriefId: null,
      selectedBriefId: null,
    });
    setOverlayBrief(null);
    setSelectedBrief(null);
    setTodaySheet('none');
    setActiveExam(null);
    setActiveSession({
      key: Date.now(),
      queue,
      mode,
      title,
      preSessionSnapshot,
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const launchExamWithDraft = (
    draft: ExamDraft,
    initialFinalized: FinalizedExamPayload | null = null,
    resultsForRetake: ExamResult[] = progressRef.current.examResults ?? [],
  ) => {
    if (!initialFinalized && draftRevisionRef.current?.id !== examResultId(draft)) {
      draftRevisionRef.current = { id: examResultId(draft), revision: draftRevision(draft) };
    }
    pushNavHistory({
      hasExam: true,
      hasSession: false,
      overlayBriefId: null,
      selectedBriefId: null,
    });
    setOverlayBrief(null);
    setSelectedBrief(null);
    setTodaySheet('none');
    setActiveSession(null);
    setActiveExam({
      key: Date.now(),
      initialDraft: draft,
      initialFinalized,
      isRetake: isRetakeOf(draft, resultsForRetake),
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const startNewExam = async (mode: ExamMode, formId?: string) => {
    setStorageActionError(null);
    let examSet: { questions: QuestionItem[]; drawnScenarios: ScenarioId[] };
    if (mode === 'checkpoint') {
      examSet = buildColdCheckpoint(SEALED_QUESTIONS);
    } else if (mode === 'fixed-mock') {
      const form = getFixedMock(formId);
      if (!form) return;
      examSet = buildFixedMockExam(form);
    } else {
      examSet = buildExamSimulation(pool, { attempts: progress.attempts });
    }
    const { questions, drawnScenarios } = examSet;

    if (questions.length === 0) return;

    const nowMs = Date.now();
    const durationMs =
      mode === 'checkpoint' ? CHECKPOINT_DURATION_MS : SIMULATION_DURATION_MS;
    const attemptIds = Object.fromEntries(
      questions.map((q) => [q.id, makeAttemptId()]),
    );

    const draft: ExamDraft = {
      mode,
      ...(mode === 'fixed-mock' && formId ? { formId } : {}),
      startedAt: new Date(nowMs).toISOString(),
      deadlineAt: new Date(nowMs + durationMs).toISOString(),
      questionIds: questions.map((q) => q.id),
      drawnScenarios,
      contentVersion: CONTENT_PACK_VERSION,
      answers: {},
      flags: [],
      position: 0,
      attemptIds,
    };

    try {
      // Create-if-empty: another tab may have started an exam since this tab last loaded.
      const outcome = await createExamDraft(draft);
      // Always continue from the authoritative stored progress, started or refused.
      progressRef.current = outcome.progress;
      setProgress(outcome.progress);
      if (!outcome.created) {
        setStorageActionError(
          outcome.reason === 'checkpoint-spent'
            ? 'The Cold Checkpoint was already used (possibly in another tab), so it can\'t be started again.'
            : 'Another exam is already in progress (possibly in another tab). Resume or end it first.',
        );
        handleSelectTab('practice');
        return;
      }
      setVolatileStorage(isStorageVolatile());
      draftRevisionRef.current = { id: examResultId(outcome.draft), revision: draftRevision(outcome.draft) };
      launchExamWithDraft(outcome.draft);
    } catch (err) {
      setStorageActionError(
        err instanceof Error
          ? `Couldn't start exam (${err.message}). Use Backup to export your progress.`
          : "Couldn't start exam. Use Backup to export your progress.",
      );
    }
  };

  const handleStartExamSimulation = () => {
    void startNewExam('mock');
  };

  const handleStartFixedMock = (formId: string) => {
    const draft = progressRef.current.examDraft;
    if (draft) {
      if (draft.mode === 'fixed-mock' && draft.formId === formId) {
        launchExamWithDraft(draft);
      } else {
        // Another exam is open: the Practice tab shows its resume/discard banner.
        handleSelectTab('practice');
      }
      return;
    }
    void startNewExam('fixed-mock', formId);
  };

  // Reopen a finished exam's results and answer review (needs answers saved on the result).
  const handleReviewExamResult = (resultId: string) => {
    const results = progressRef.current.examResults ?? [];
    const result = results.find(({ id }) => id === resultId);
    if (!result?.answers || result.unscored) return;
    const hasQuestions = result.questionIds.some((id) => Boolean(getQuestionById(id)));
    if (!hasQuestions) return;
    launchExamWithDraft(draftFromResult(result), payloadFromResult(result), results);
  };

  const checkpointBlocked =
    Boolean(progress.examDraft) ||
    Boolean(progress.checkpointReleased) ||
    readiness.checkpointSummary.completed ||
    !canStartCheckpoint;

  const handleStartColdCheckpoint = () => {
    if (
      progressRef.current.examDraft ||
      progress.checkpointReleased ||
      readiness.checkpointSummary.completed ||
      !canStartCheckpoint
    ) {
      return;
    }
    void startNewExam('checkpoint');
  };

  // Every Cold Checkpoint entry point (Today, Practice, Progress) routes through this guard.
  const requestColdCheckpoint = () => {
    if (checkpointBlocked) return;
    const dialog = checkpointDialogRef.current;
    if (!dialog || dialog.open) return;
    checkpointOpenerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    checkpointStartingRef.current = false;
    dialog.showModal();
    checkpointSaveButtonRef.current?.focus();
  };

  const handleCheckpointDialogClose = () => {
    checkpointBackdropPointer.current = null;
    if (checkpointStartingRef.current) {
      checkpointStartingRef.current = false;
      return;
    }
    const opener = checkpointOpenerRef.current;
    checkpointOpenerRef.current = null;
    if (opener?.isConnected) opener.focus();
  };

  const handleConfirmCheckpoint = () => {
    checkpointStartingRef.current = true;
    checkpointDialogRef.current?.close();
    handleStartColdCheckpoint();
  };

  const handleCheckpointPointerDown = (
    event: PointerEvent<HTMLDialogElement>,
  ) => {
    if (
      'closedBy' in event.currentTarget ||
      !event.isPrimary ||
      event.button !== 0
    ) {
      return;
    }
    checkpointBackdropPointer.current = isOutsideDialog(event)
      ? event.pointerId
      : null;
  };

  const handleCheckpointPointerUp = (event: PointerEvent<HTMLDialogElement>) => {
    if (checkpointBackdropPointer.current !== event.pointerId) return;
    checkpointBackdropPointer.current = null;
    if (isOutsideDialog(event)) event.currentTarget.close();
  };

  const handleResumeExam = () => {
    const draft = progressRef.current.examDraft;
    if (!draft) return;
    launchExamWithDraft(draft);
  };

  /* ---------- 7-Day Sprint handlers ---------- */
  const handleSaveSprint = (examAtIso: string) => {
    const nowIso = new Date().toISOString();
    const previous = progressRef.current.sprint;
    // Keep the original start (for plan compression) while the same sprint is still running.
    const keepStart =
      previous?.mode === 'sprint' &&
      previous.examAt &&
      Date.parse(previous.examAt) > Date.now() - 6 * 60 * 60 * 1000;
    const settings: SprintSettings = {
      mode: 'sprint',
      examAt: examAtIso,
      startedAt: keepStart ? previous.startedAt : nowIso,
      updatedAt: nowIso,
    };
    if (todaySheet === 'sprint-setup') handleCloseTodaySheet();
    setTodayMode('plan');
    void runGuardedMutation(() => saveSprintSettings(settings));
  };

  const handleOptOutSprint = () => {
    const nowIso = new Date().toISOString();
    const previous = progressRef.current.sprint;
    const settings: SprintSettings = {
      mode: 'standard',
      ...(previous?.examAt ? { examAt: previous.examAt } : {}),
      startedAt: previous?.startedAt ?? nowIso,
      updatedAt: nowIso,
    };
    if (todaySheet === 'sprint-setup') handleCloseTodaySheet();
    setTodayMode('plan');
    void runGuardedMutation(() => saveSprintSettings(settings));
  };

  const handleToggleSprintStep = (stepId: string) => {
    void runGuardedMutation(() => toggleSprintStepDone(stepId));
  };

  const handleOpenSprintSetup = () => {
    pushNavHistory({
      activeTab: 'today',
      todaySheet: 'sprint-setup',
      selectedBriefId: null,
      hasSession: false,
      hasExam: false,
    });
    setSelectedBrief(null);
    setActiveTab('today');
    setTodaySheet('sprint-setup');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenFreeStudy = () => {
    pushNavHistory({ activeTab: 'today', todaySheet: 'none', todayMode: 'free' });
    setTodayMode('free');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleBackToSprint = () => {
    pushNavHistory({ activeTab: 'today', todaySheet: 'none', todayMode: 'plan' });
    setTodayMode('plan');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenLab = (labId: string) => {
    pushNavHistory({
      activeTab: 'learn',
      learnSubTab: 'labs',
      selectedBriefId: null,
      todaySheet: 'none',
    });
    setLearnSubTab('labs');
    setFocusLabId(labId);
    setLearnScrollY(0);
    setSelectedBrief(null);
    setTodaySheet('none');
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenPracticeSubView = (subView: PracticeSubView) => {
    pushNavHistory({
      activeTab: 'practice',
      practiceSubView: subView,
      todaySheet: 'none',
    });
    setPracticeSubView(subView);
    setTodaySheet('none');
    setActiveTab('practice');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenFactSheet = (domainIds: DomainId[]) => {
    pushNavHistory({
      activeTab: 'review',
      reviewSubTab: 'facts',
      factDomainFilter: domainIds,
      todaySheet: 'none',
    });
    setFactDomainFilter(domainIds);
    setReviewSubTab('facts');
    setTodaySheet('none');
    setActiveTab('review');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleSprintAction = (action: SprintAction) => {
    switch (action.kind) {
      case 'fixed-mock':
        handleStartFixedMock(action.formId);
        return;
      case 'fixed-mock-review': {
        const { first } = getFixedMockResults(
          progressRef.current.examResults ?? [],
          action.formId,
        );
        if (first) handleReviewExamResult(first.id);
        return;
      }
      case 'checkpoint':
        requestColdCheckpoint();
        return;
      case 'simulation':
        if (progressRef.current.examDraft) handleSelectTab('practice');
        else handleStartExamSimulation();
        return;
      case 'lessons':
        handleOpenDomainInLearn(action.domainId);
        return;
      case 'lab':
        handleOpenLab(action.labId);
        return;
      case 'mistake-patterns':
        handleOpenReviewSection('traps');
        return;
      case 'drift-cards':
        handleOpenReviewSection('drift');
        return;
      case 'fact-sheet':
        handleOpenFactSheet(action.domainIds ?? []);
        return;
      case 'scenario-practice':
        handleStartScenarioSprint(action.scenarioIds);
        return;
      case 'flip-pairs':
        handleOpenPracticeSubView('flips');
        return;
      case 'external':
        window.open(action.url, '_blank', 'noopener,noreferrer');
        return;
      case 'exam-tips':
        handleOpenTodaySheet('tips');
        return;
      case 'none':
        return;
    }
  };

  /** Another tab or snapshot won: show the authoritative state and leave the exam screen. */
  const handleStaleExam = useCallback((latest: Progress) => {
    draftRevisionRef.current = null;
    // Another tab's answers won: this tab's failed snapshot must never be written over them.
    unsavedDraftRef.current = null;
    progressRef.current = latest;
    setProgress(latest);
    setStorageActionError(STALE_EXAM_MESSAGE);
    exitExamRef.current();
  }, []);

  const handleSaveExamDraft = useCallback(
    (nextDraft: ExamDraft): Promise<void> => {
      const id = examResultId(nextDraft);
      const known = draftRevisionRef.current;
      if (!known || known.id !== id) return draftSaveChainRef.current;
      setProgress((prev) => {
        const updated = { ...prev, examDraft: { ...nextDraft, revision: known.revision } };
        progressRef.current = updated;
        return updated;
      });
      const run = async () => {
        const base = draftRevisionRef.current;
        // A previous save in this chain was refused: this sitting is no longer ours to edit.
        if (!base || base.id !== id) return;
        try {
          const outcome = await updateExamDraft({ ...nextDraft, revision: base.revision });
          if (!outcome.saved) {
            handleStaleExam(outcome.progress);
            return;
          }
          draftRevisionRef.current = { id, revision: outcome.revision };
          if (unsavedDraftRef.current && examResultId(unsavedDraftRef.current.draft) === id) unsavedDraftRef.current = null;
          setProgress((prev) => {
            if (!prev.examDraft || examResultId(prev.examDraft) !== id) return prev;
            const updated = { ...prev, examDraft: { ...prev.examDraft, revision: outcome.revision } };
            progressRef.current = updated;
            return updated;
          });
          setVolatileStorage(isStorageVolatile());
        } catch (err) {
          unsavedDraftRef.current = { draft: nextDraft, revision: base.revision };
          setStorageActionError(
            err instanceof Error
              ? `Couldn't save exam draft (${err.message}).`
              : "Couldn't save exam draft.",
          );
        }
      };
      const next = draftSaveChainRef.current.then(run);
      draftSaveChainRef.current = next;
      return next;
    },
    [handleStaleExam],
  );

  /**
   * Submits a sitting: flushes this tab's pending saves, then storage scores the authoritative
   * stored draft under the revision check and returns the persisted result (also on retries).
   */
  const handleFinalizeExam = useCallback(
    async (
      draft: ExamDraft,
      { timedOut = false }: { timedOut?: boolean } = {},
    ): Promise<FinalizedExamPayload> => {
      await draftSaveChainRef.current;
      const id = examResultId(draft);
      // An answer whose save failed must reach storage before scoring, or the cold sitting would
      // be scored without it. Retry once; if it still fails, keep the sitting open (Retry).
      const unsaved = unsavedDraftRef.current;
      if (unsaved && examResultId(unsaved.draft) === id) {
        const known = draftRevisionRef.current;
        if (known?.id !== id || known.revision !== unsaved.revision) {
          // Storage moved on since that save failed (another tab, or a resume from storage):
          // the stored answers are authoritative, so the old snapshot is dropped, never written.
          unsavedDraftRef.current = null;
        } else {
          await handleSaveExamDraft(unsaved.draft);
          if (unsavedDraftRef.current && examResultId(unsavedDraftRef.current.draft) === id) {
            throw new Error('your latest answers are not saved yet');
          }
        }
      }
      const known = draftRevisionRef.current;
      const outcome = await finalizeExamSession({
        expected: draft,
        // A refused save leaves no known revision: then only an already-recorded result is
        // returned, never a fresh score of someone else's answers.
        baseRevision: timedOut ? undefined : known?.id === id ? known.revision : -1,
        build: buildFinalizeArtifacts,
      });
      if (outcome.status === 'stale') {
        handleStaleExam(outcome.progress);
        throw new StaleExamError();
      }
      if (draftRevisionRef.current?.id === id) draftRevisionRef.current = null;
      progressRef.current = outcome.progress;
      setProgress(outcome.progress);
      setVolatileStorage(isStorageVolatile());
      return payloadFromResult(outcome.result, timedOut);
    },
    [handleStaleExam, handleSaveExamDraft],
  );

  const handleDiscardExamDraft = () => {
    const draft = progressRef.current.examDraft;
    if (!draft) return;
    // A started fixed mock can only be resumed or ended and submitted (see handleEndAndSubmitExamDraft).
    if (draft.mode === 'fixed-mock') return;
    void runGuardedMutation(() =>
      discardExamDraft({
        releaseCheckpoint: draft.mode === 'checkpoint',
        expected: draft,
      }),
    );
  };

  /** Ends the open sitting now and scores the saved answers (blank = wrong), then shows results. */
  const handleEndAndSubmitExamDraft = () => {
    const draft = progressRef.current.examDraft;
    if (!draft) return;
    setStorageActionError(null);
    if (draftRevisionRef.current?.id !== examResultId(draft)) {
      draftRevisionRef.current = { id: examResultId(draft), revision: draftRevision(draft) };
    }
    void handleFinalizeExam(draft)
      .then((finalized) =>
        launchExamWithDraft(
          draftFromResult(finalized.result),
          finalized,
          progressRef.current.examResults ?? [],
        ),
      )
      .catch((err: unknown) => {
        // A stale submit already showed the authoritative state and why.
        if (err instanceof StaleExamError) return;
        setStorageActionError(
          err instanceof Error
            ? `Couldn't submit the exam (${err.message}). Use Backup to export your progress.`
            : "Couldn't submit the exam. Use Backup to export your progress.",
        );
      });
  };

  const handleStartSmartQueue = () => {
    const queue = buildSmartQueue(
      pool,
      progress.fsrsByTask,
      progress.attempts,
      5,
    );
    if (queue.length > 0) {
      launchSession(queue, 'daily', "Today's Practice");
      return;
    }

    const refresher = buildScenarioSprint(
      pool,
      SCENARIOS.map((s) => s.id),
      5,
      progress.attempts,
    );
    launchSession(refresher, 'daily', "Today's Practice");
  };

  const handleStartDiagnostic = () => {
    const queue = buildSmartQueue(
      pool,
      progress.fsrsByTask,
      progress.attempts,
      5,
    );
    launchSession(queue, 'daily', 'Quick diagnostic');
  };

  const handleStartLessonCheck = (taskId: string) => {
    const queue = buildLessonCheck(pool, taskId, progress.attempts, 2);
    launchSession(queue, 'lesson', `Lesson ${taskId} · Check yourself`);
  };

  const handleStartDueReviews = () => {
    const queue = buildDueReviewQueue(
      pool,
      progress.fsrsByTask,
      progress.attempts,
      5,
      new Date(nowMs),
    );
    if (queue.length === 0) {
      handleStartSmartQueue();
      return;
    }
    launchSession(queue, 'daily', 'Due reviews');
  };

  const handleStartUncoveredTopics = (taskIds: string[]) => {
    const queue = taskIds
      .flatMap((taskId) =>
        buildLessonCheck(pool, taskId, progress.attempts, 1),
      )
      .slice(0, 5);
    if (queue.length === 0) {
      handleStartSmartQueue();
      return;
    }
    launchSession(queue, 'daily', 'New topics');
  };

  const handleLessonCheckComplete = async (taskId: string) => {
    await markBriefCompleted(taskId);
    await refreshProgress();
  };

  const handleLaunchFlipPair = (pair: FlipPair) => {
    launchSession(
      [pair.base, pair.flipped],
      'flip',
      `${UI_COPY.activities.flipPairs.title} · Lesson ${pair.taskId}`,
    );
  };

  const handleStartScenarioSprint = (scenarioIds: ScenarioId[]) => {
    const sprintQueue = buildScenarioSprint(
      pool,
      scenarioIds,
      15,
      progress.attempts,
    );
    launchSession(
      sprintQueue,
      'sprint',
      `${UI_COPY.activities.scenarioSprint.title} (${scenarioIds.length})`,
    );
  };

  const handlePracticeDomain = (domainId: DomainId) => {
    const domainMeta = DOMAINS.find((d) => d.id === domainId);
    const rankedAll = buildScenarioSprint(
      pool,
      SCENARIOS.map((s) => s.id),
      pool.length,
      progress.attempts,
    );
    const domainQueue = rankedAll
      .filter((q) => q.domainId === domainId)
      .slice(0, 10);
    launchSession(
      domainQueue,
      'daily',
      `Domain Practice · ${domainMeta?.shortTitle ?? domainId}`,
    );
  };

  const handleDrillTrap = (trap: TrapCategory) => {
    const trapQueue = buildTrapDrill(pool, trap, 8, progress.attempts);
    launchSession(
      trapQueue,
      'trap',
      `Mistake Pattern · ${TRAP_LABELS[trap].short}`,
    );
  };

  // Storage mutation handlers
  const handleSaveAttempt = async (attempt: AttemptRecord) => {
    await saveAttempt(attempt);
    await refreshProgress();
  };

  const handleSaveFsrs = async (nextFsrs: TaskFsrsState) => {
    await saveTaskFsrs(nextFsrs);
    await refreshProgress();
  };

  const runGuardedMutation = async (work: () => Promise<unknown>) => {
    setStorageActionError(null);
    try {
      await work();
      await refreshProgress();
    } catch (err) {
      setStorageActionError(
        err instanceof Error
          ? `Couldn't save that change (${err.message}). Use Backup to export your progress.`
          : "Couldn't save that change (storage may be full). Use Backup to export your progress.",
      );
    }
  };

  const handleToggleBriefCompleted = (taskId: string) => {
    void runGuardedMutation(() => toggleBriefCompleted(taskId));
  };

  const handleToggleLabCompleted = (labId: string) => {
    void runGuardedMutation(() => toggleLabCompleted(labId));
  };

  const handleToggleLabStep = (labId: string, stepIndex: number) => {
    void runGuardedMutation(() => toggleLabStep(labId, stepIndex));
  };

  const handleToggleFlag = (questionId: string) => {
    void runGuardedMutation(() => toggleQuestionFlagged(questionId));
  };

  // Navigation handlers
  const handleSelectTab = (tab: AppTab) => {
    if (
      tab === activeTab &&
      todaySheet === 'none' &&
      !selectedBrief &&
      practiceSubView === 'menu' &&
      (tab !== 'today' || todayMode === 'plan')
    ) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    pushNavHistory({
      activeTab: tab,
      todaySheet: 'none',
      selectedBriefId: null,
      practiceSubView: tab === 'practice' ? 'menu' : practiceSubView,
      hasSession: false,
      hasExam: false,
      ...(tab === 'today' ? { todayMode: 'plan' as const } : {}),
      // Entering Review from the nav shows the whole fact sheet, not a stale deep-link filter.
      ...(tab === 'review' ? { factDomainFilter: [] } : {}),
    });
    if (tab === 'today') setTodayMode('plan');
    if (tab === 'review') setFactDomainFilter([]);
    setSelectedBrief(null);
    setLearnScrollY(0);
    if (tab === 'practice') {
      setPracticeSubView('menu');
    }
    setTodaySheet('none');
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenTodaySheet = (sheet: TodaySheet) => {
    pushNavHistory({ activeTab: 'today', todaySheet: sheet });
    setTodaySheet(sheet);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleCloseTodaySheet = () => {
    setTodaySheet('none');
    popOneHistoryIfPushed();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenBriefInLearn = (brief: TaskBrief) => {
    pushNavHistory({
      activeTab: 'learn',
      selectedBriefId: brief.id,
      todaySheet: 'none',
      hasSession: false,
      hasExam: false,
    });
    setSelectedBrief(brief);
    setTodaySheet('none');
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleCloseBriefInLearn = () => {
    setSelectedBrief(null);
    popOneHistoryIfPushed();
  };

  const handleOpenTaskById = (taskId: string) => {
    const brief = getTaskBrief(taskId);
    if (!brief) return;

    // If a QuestionSession or ExamSession is active, open Lesson as an OVERLAY without ending it!
    if (activeSession || activeExam) {
      pushNavHistory({
        hasSession: Boolean(activeSession),
        hasExam: Boolean(activeExam),
        overlayBriefId: brief.id,
      });
      setOverlayBrief(brief);
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    setLearnScrollY(0);
    handleOpenBriefInLearn(brief);
  };

  const handleCloseOverlayBrief = () => {
    setOverlayBrief(null);
    popOneHistoryIfPushed();
  };

  const handleOpenDomainInLearn = (domainId: DomainId) => {
    pushNavHistory({
      activeTab: 'learn',
      learnSubTab: 'lessons',
      learnDomainFilter: domainId,
      selectedBriefId: null,
      todaySheet: 'none',
    });
    setLearnSubTab('lessons');
    setLearnDomainFilter(domainId);
    setLearnScrollY(0);
    setSelectedBrief(null);
    setTodaySheet('none');
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleOpenReviewSection = (sub: ReviewSubTab) => {
    pushNavHistory({
      activeTab: 'review',
      reviewSubTab: sub,
      todaySheet: 'none',
    });
    setReviewSubTab(sub);
    setTodaySheet('none');
    setActiveTab('review');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handlePracticeSubViewChange = (nextSubView: PracticeSubView) => {
    if (nextSubView === 'menu') {
      setPracticeSubView('menu');
      popOneHistoryIfPushed();
      window.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }
    pushNavHistory({
      activeTab: 'practice',
      practiceSubView: nextSubView,
    });
    setPracticeSubView(nextSubView);
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleExitSession = () => {
    setOverlayBrief(null);
    setActiveSession(null);
    popOneHistoryIfPushed();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleExitExam = () => {
    setOverlayBrief(null);
    setActiveExam(null);
    popOneHistoryIfPushed();
    window.scrollTo({ top: 0, behavior: 'instant' });
  };
  exitExamRef.current = () => {
    if (activeExam) handleExitExam();
  };

  // Leave the summary for a lesson by replacing the session's history entry (no popstate race).
  const handleSessionForward = (taskId: string) => {
    const brief = getTaskBrief(taskId);
    if (!brief) {
      handleExitSession();
      return;
    }
    try {
      window.history.replaceState(
        buildSnapshot({
          activeTab: 'learn',
          todaySheet: 'none',
          selectedBriefId: brief.id,
          overlayBriefId: null,
          hasSession: false,
          hasExam: false,
        }),
        '',
      );
    } catch {
      // Ignore history restrictions in sandboxed environments
    }
    setOverlayBrief(null);
    setActiveSession(null);
    setTodaySheet('none');
    setLearnScrollY(0);
    setSelectedBrief(brief);
    setActiveTab('learn');
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleHeroAction = (action: TodayHeroAction) => {
    switch (action.kind) {
      case 'resume-exam':
        handleResumeExam();
        return;
      case 'next-lesson':
        handleOpenTaskById(action.taskId);
        return;
      case 'due-reviews':
        handleStartDueReviews();
        return;
      case 'uncovered-topics':
        handleStartUncoveredTopics(action.taskIds);
        return;
      case 'diagnostic':
        handleStartDiagnostic();
        return;
      case 'daily-practice':
        handleStartSmartQueue();
        return;
      case 'simulation':
        handleStartExamSimulation();
        return;
      case 'checkpoint':
        requestColdCheckpoint();
        return;
    }
  };

  const handleApplySwUpdate = () => {
    if (swUpdateFnRef.current) {
      void swUpdateFnRef.current(true);
    } else {
      window.location.reload();
    }
  };

  const completedBriefSet = useMemo(
    () => new Set(progress.completedBriefIds),
    [progress.completedBriefIds],
  );

  const checkpointCoveredTasks = readiness.coveredTasks;
  const checkpointNeedsCoverage = checkpointCoveredTasks < ALL_TASK_IDS.length;
  const checkpointNeedsSimulation = !readiness.checklist.latestSimulationPassed;
  // The sprint schedules the checkpoint on its go/no-go day on purpose, so skip the "save it for last" nudge.
  const checkpointHasUnmet =
    !sprintActive && (checkpointNeedsCoverage || checkpointNeedsSimulation);

  return (
    <div className="min-h-dvh w-full overflow-x-clip bg-canvas text-foreground">
      <div className="mx-auto min-h-dvh w-full max-w-lg">
        {/* ONE <main> Landmark Across the Entire Application */}
        <main ref={mainRef} id="main-content">
          {/* Calm Volatile Storage Warning Banner */}
          {isLoaded && volatileStorage && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-surface px-4 py-2.5 text-xs text-secondary"
            >
              <span className="min-w-0 flex-1">
                Browser storage is unavailable — progress won&apos;t save after
                reload. Use Backup to export.
              </span>
              <button
                type="button"
                onClick={openBackupDrawer}
                className="min-h-11 shrink-0 rounded-xl border border-border-strong bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-accent transition-colors hover:text-foreground"
              >
                Backup
              </button>
            </div>
          )}

          {/* Dismissible Storage Save Error Banner */}
          {storageActionError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-2 border-b border-danger bg-surface px-4 py-2.5 text-xs text-foreground"
            >
              <span className="min-w-0 flex-1">{storageActionError}</span>
              <button
                type="button"
                aria-label="Dismiss storage error"
                onClick={() => setStorageActionError(null)}
                className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-xl text-secondary hover:bg-surface-elevated hover:text-foreground"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>
          )}

          <ErrorBoundary
            onReset={() => {
              setOverlayBrief(null);
              setActiveSession(null);
              setActiveExam(null);
              setSelectedBrief(null);
              setTodaySheet('none');
              setPracticeSubView('menu');
            }}
          >
            {!isLoaded ? (
              <div
                role="status"
                aria-busy="true"
                className="flex min-h-dvh flex-col items-center justify-center px-4 text-center"
              >
                <h1 className="sr-only">Loading CCAR-F Study Guide</h1>
                <p className="text-sm text-muted-foreground">
                  Loading study guide…
                </p>
              </div>
            ) : loadError ? (
              /* Recovery Screen When loadAllProgress() Rejects */
              <div className="flex min-h-dvh flex-col justify-center space-y-4 px-4 py-8">
                <h1
                  tabIndex={-1}
                  className="text-2xl font-bold text-foreground outline-none"
                >
                  Couldn&apos;t open saved progress
                </h1>
                <p className="text-base leading-relaxed text-secondary">
                  Your browser couldn&apos;t read local study progress (
                  {loadError}). Retry opening storage, or open Backup to export
                  or import a JSON file.
                </p>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      void attemptInitialLoad();
                    }}
                    className="min-h-12 flex-1 rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={openBackupDrawer}
                    className="min-h-12 flex-1 rounded-xl border border-border-strong bg-surface px-4 py-3 text-base font-semibold text-foreground transition-colors hover:bg-surface-elevated"
                  >
                    Open Backup
                  </button>
                </div>
              </div>
            ) : activeExam ? (
              <>
                <div hidden={Boolean(overlayBrief)}>
                  <Suspense fallback={<LoadingStatus label="Preparing exam…" />}>
                    <ExamSession
                      key={activeExam.key}
                      initialDraft={activeExam.initialDraft}
                      initialFinalized={activeExam.initialFinalized}
                      isRetake={activeExam.isRetake}
                      onSaveDraft={handleSaveExamDraft}
                      onFinalize={handleFinalizeExam}
                      onOpenTaskBrief={handleOpenTaskById}
                      onExit={handleExitExam}
                    />
                  </Suspense>
                </div>

                {overlayBrief && (
                  <Suspense fallback={<LoadingStatus label="Opening lesson…" />}>
                    <TaskBriefSheet
                      brief={overlayBrief}
                      isCompleted={completedBriefSet.has(overlayBrief.id)}
                      isOverlay
                      backLabel="Back to exam review"
                      onToggleCompleted={handleToggleBriefCompleted}
                      onClose={handleCloseOverlayBrief}
                    />
                  </Suspense>
                )}
              </>
            ) : activeSession ? (
              <>
                {/* Keep QuestionSession Mounted Under Lesson Overlay! */}
                <div hidden={Boolean(overlayBrief)}>
                  <Suspense fallback={<LoadingStatus label="Preparing session…" />}>
                    <QuestionSession
                      key={activeSession.key}
                      initialQueue={activeSession.queue}
                      mode={activeSession.mode}
                      sessionTitle={activeSession.title}
                      isPaused={Boolean(overlayBrief)}
                      fsrsByTask={progress.fsrsByTask}
                      flaggedQuestionIds={progress.flaggedQuestionIds}
                      onToggleFlag={handleToggleFlag}
                      onSaveAttempt={handleSaveAttempt}
                      onSaveFsrs={handleSaveFsrs}
                      onOpenTaskBrief={handleOpenTaskById}
                      onExit={handleExitSession}
                      onLessonCheckComplete={handleLessonCheckComplete}
                      preSessionSnapshot={activeSession.preSessionSnapshot}
                      postCoveredTasks={readiness.coveredTasks}
                      totalTasks={ALL_TASK_IDS.length}
                      nextUnreadBrief={nextUnreadBrief}
                      onForwardAction={handleSessionForward}
                    />
                  </Suspense>
                </div>

                {overlayBrief && (
                  <Suspense fallback={<LoadingStatus label="Opening lesson…" />}>
                    <TaskBriefSheet
                      brief={overlayBrief}
                      isCompleted={completedBriefSet.has(overlayBrief.id)}
                      isOverlay
                      backLabel="Back to question"
                      onToggleCompleted={handleToggleBriefCompleted}
                      onClose={handleCloseOverlayBrief}
                    />
                  </Suspense>
                )}
              </>
            ) : (
              <Suspense fallback={<LoadingStatus label="Loading view…" />}>
                {activeTab === 'today' && todaySheet === 'guide' && (
                  <GuideSheet
                    currentStage={currentStage}
                    onClose={handleCloseTodaySheet}
                    onNavigateTab={(tab) => handleSelectTab(tab)}
                  />
                )}

                {activeTab === 'today' && todaySheet === 'progress' && (
                  <ProgressSheet
                    readiness={readiness}
                    completedBriefIds={progress.completedBriefIds}
                    canStartCheckpoint={canStartCheckpoint}
                    checkpointReleased={Boolean(progress.checkpointReleased)}
                    hasActiveDraft={Boolean(progress.examDraft)}
                    onClose={handleCloseTodaySheet}
                    onOpenDomainInLearn={handleOpenDomainInLearn}
                    onPracticeDomain={handlePracticeDomain}
                    onStartScenarioDraw={handleStartScenarioSprint}
                    onStartColdCheckpoint={requestColdCheckpoint}
                    onOpenPracticeTab={() => handleSelectTab('practice')}
                  />
                )}

                {activeTab === 'today' &&
                  (todaySheet === 'sprint-setup' ||
                    (todaySheet === 'none' && needsSprintSetup)) && (
                    <SprintSetupSheet
                      isFirstRun={todaySheet !== 'sprint-setup'}
                      currentExamAt={sprintSettings?.examAt}
                      isSprintOn={sprintActive}
                      onSave={handleSaveSprint}
                      onOptOut={handleOptOutSprint}
                      onClose={handleCloseTodaySheet}
                      onOpenGuide={() => handleOpenTodaySheet('sprint-guide')}
                    />
                  )}

                {activeTab === 'today' && todaySheet === 'sprint-guide' && (
                  <SprintGuideSheet
                    onClose={handleCloseTodaySheet}
                    onOpenTips={() => handleOpenTodaySheet('tips')}
                    onOpenSetup={handleOpenSprintSetup}
                  />
                )}

                {activeTab === 'today' && todaySheet === 'tips' && (
                  <ExamTipsSheet
                    onClose={handleCloseTodaySheet}
                    onOpenDriftCards={() => handleOpenReviewSection('drift')}
                    onOpenFactSheet={() => handleOpenFactSheet([])}
                  />
                )}

                {activeTab === 'today' &&
                  todaySheet === 'none' &&
                  !needsSprintSetup &&
                  sprintSchedule &&
                  todayMode === 'plan' && (
                    <SprintTodayView
                      schedule={displayedSprintSchedule ?? sprintSchedule}
                      urgency={sprintUrgency}
                      outstandingLabs={outstandingLabs}
                      nowMs={nowMs}
                      getStepStatus={getStepStatus}
                      getLessonProgress={getLessonProgress}
                      examDraft={progress.examDraft ?? null}
                      mockStatus={mockStatus}
                      checkpointResult={sprintCheckpointResult}
                      checkpointSpent={checkpointTaken}
                      canStartCheckpoint={canStartCheckpoint}
                      goNoGo={goNoGo}
                      domain1={domain1}
                      labsCompleted={labsCompleted}
                      attemptCount={progress.attempts.length}
                      isOnline={isOnline}
                      swUpdateReady={swUpdateReady}
                      onApplySwUpdate={handleApplySwUpdate}
                      onStepAction={handleSprintAction}
                      onToggleStepDone={handleToggleSprintStep}
                      onResumeExam={handleResumeExam}
                      onOpenFreeStudy={handleOpenFreeStudy}
                      onOpenTips={() => handleOpenTodaySheet('tips')}
                      onOpenGuide={() => handleOpenTodaySheet('sprint-guide')}
                      onChangeDate={handleOpenSprintSetup}
                      onOpenBackup={openBackupDrawer}
                      onLeaveSprint={handleOptOutSprint}
                    />
                  )}

                {activeTab === 'today' &&
                  todaySheet === 'none' &&
                  !needsSprintSetup &&
                  (!sprintSchedule || todayMode === 'free') && (
                  <TodayView
                    isOnline={isOnline}
                    attemptCount={progress.attempts.length}
                    readiness={readiness}
                    examDraft={progress.examDraft ?? null}
                    swUpdateReady={swUpdateReady}
                    hero={todayHero}
                    momentum={momentum}
                    mastery={mastery}
                    nextAppointment={nextAppointment}
                    onHeroAction={handleHeroAction}
                    onResumeExam={handleResumeExam}
                    onApplySwUpdate={handleApplySwUpdate}
                    onOpenGuide={() => handleOpenTodaySheet('guide')}
                    onOpenProgress={() => handleOpenTodaySheet('progress')}
                    onOpenBackup={openBackupDrawer}
                    onOpenReviewDrift={() => handleOpenReviewSection('drift')}
                    onOpenReviewTraps={() => handleOpenReviewSection('traps')}
                    onBackToSprint={sprintSchedule ? handleBackToSprint : undefined}
                    onOpenSprintSetup={
                      sprintSchedule ? undefined : handleOpenSprintSetup
                    }
                  />
                )}

                {activeTab === 'learn' && selectedBrief && (
                  <TaskBriefSheet
                    brief={selectedBrief}
                    isCompleted={completedBriefSet.has(selectedBrief.id)}
                    backLabel="Lessons"
                    onToggleCompleted={handleToggleBriefCompleted}
                    onClose={handleCloseBriefInLearn}
                    onSelectTask={(next) => setSelectedBrief(next)}
                    onLaunchFlipPair={handleLaunchFlipPair}
                    lessonCheckCount={selectedLessonCheckCount}
                    onStartLessonCheck={handleStartLessonCheck}
                  />
                )}

                {activeTab === 'learn' && !selectedBrief && (
                  <LearnView
                    subTab={learnSubTab}
                    onSubTabChange={(next) => {
                      setLearnScrollY(0);
                      setLearnSubTab(next);
                    }}
                    domainFilter={learnDomainFilter}
                    onDomainFilterChange={(next) => {
                      setLearnScrollY(0);
                      setLearnDomainFilter(next);
                    }}
                    completedBriefIds={progress.completedBriefIds}
                    completedLabIds={progress.completedLabIds}
                    completedLabSteps={progress.completedLabSteps ?? {}}
                    fsrsByTask={progress.fsrsByTask}
                    savedScrollY={learnScrollY}
                    onSaveScrollY={setLearnScrollY}
                    onOpenBrief={handleOpenBriefInLearn}
                    onToggleBriefCompleted={handleToggleBriefCompleted}
                    onToggleLabCompleted={handleToggleLabCompleted}
                    onToggleLabStep={handleToggleLabStep}
                    onPracticeScenario={handleStartScenarioSprint}
                    focusLabId={focusLabId}
                    onFocusLabHandled={handleFocusLabHandled}
                  />
                )}

                {activeTab === 'review' && (
                  <DriftTrapsView
                    subTab={reviewSubTab}
                    onSubTabChange={setReviewSubTab}
                    practiceQuestions={pool}
                    missFingerprint={readiness.missFingerprint}
                    onOpenTaskId={handleOpenTaskById}
                    onDrillTrap={handleDrillTrap}
                    factDomainFilter={factDomainFilter}
                    onFactDomainFilterChange={setFactDomainFilter}
                  />
                )}

                {activeTab === 'practice' && (
                  <PracticeView
                    subView={practiceSubView}
                    onSubViewChange={handlePracticeSubViewChange}
                    practiceQuestions={pool}
                    dueCount={dueCount}
                    unseenCount={unseenCount}
                    attempts={progress.attempts}
                    flaggedQuestionIds={progress.flaggedQuestionIds}
                    examDraft={progress.examDraft ?? null}
                    checkpointReleased={Boolean(progress.checkpointReleased)}
                    checkpointSummary={readiness.checkpointSummary}
                    canStartCheckpoint={canStartCheckpoint}
                    onResumeExam={handleResumeExam}
                    onDiscardExamDraft={handleDiscardExamDraft}
                    onEndAndSubmitExamDraft={handleEndAndSubmitExamDraft}
                    onStartSmartQueue={handleStartSmartQueue}
                    onLaunchFlipPair={handleLaunchFlipPair}
                    onStartScenarioSprint={handleStartScenarioSprint}
                    onStartExamSimulation={handleStartExamSimulation}
                    onStartColdCheckpoint={requestColdCheckpoint}
                    onStartSavedReview={(questions) =>
                      launchSession(
                        questions,
                        'daily',
                        UI_COPY.activities.savedQuestions.title,
                      )
                    }
                    onToggleFlag={handleToggleFlag}
                    examResults={progress.examResults ?? []}
                    onStartFixedMock={handleStartFixedMock}
                    onReviewExamResult={handleReviewExamResult}
                  />
                )}
              </Suspense>
            )}
          </ErrorBoundary>
        </main>

        {hasOpenedBackup && (
          <Suspense fallback={null}>
            <BackupDrawer
              isOpen={isBackupOpen}
              onClose={() => setIsBackupOpen(false)}
              progress={progress}
              persistedStorage={persistedStorage}
              onPersistedChange={setPersistedStorage}
              onProgressChanged={refreshProgress}
              isOnline={isOnline}
              isOfflineCached={isOfflineCached}
              isVolatileStorage={volatileStorage}
              onOpenSprintSetup={handleOpenSprintSetup}
            />
          </Suspense>
        )}

        {isLoaded && !loadError && !activeSession && !activeExam &&
          // Keep a brand-new user on the first-run setup until they pick a date or opt out.
          !(activeTab === 'today' && todaySheet === 'none' && needsSprintSetup) && (
          <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
        )}

        {/* ONE shared Cold Checkpoint guard for Today, Practice, and Progress */}
        <dialog
          ref={checkpointDialogRef}
          aria-labelledby="checkpoint-guard-title"
          aria-describedby="checkpoint-guard-body"
          {...({ closedby: 'any' } as Record<string, string>)}
          onClose={handleCheckpointDialogClose}
          onPointerDown={handleCheckpointPointerDown}
          onPointerUp={handleCheckpointPointerUp}
          className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-border-strong bg-surface p-5 text-foreground shadow-2xl"
        >
          <h2
            id="checkpoint-guard-title"
            className="text-lg font-bold text-foreground"
          >
            {checkpointHasUnmet
              ? 'Save the Cold Checkpoint for last?'
              : 'Start the Cold Checkpoint?'}
          </h2>
          <div
            id="checkpoint-guard-body"
            className="mt-2 space-y-2 text-sm leading-relaxed text-secondary"
          >
            {checkpointHasUnmet && (
              <ul className="list-disc space-y-1 pl-5">
                {checkpointNeedsCoverage && (
                  <li>
                    You&apos;ve covered {checkpointCoveredTasks} of{' '}
                    {ALL_TASK_IDS.length} topics so far.
                  </li>
                )}
                {checkpointNeedsSimulation && (
                  <li>You haven&apos;t passed an Exam Simulation yet.</li>
                )}
              </ul>
            )}
            <p>
              You have 60 minutes for 30 unseen questions. Once you open them,
              they&apos;re no longer cold.
            </p>
          </div>
          <div className="mt-4 flex flex-col gap-2">
            <button
              ref={checkpointSaveButtonRef}
              type="button"
              onClick={() => checkpointDialogRef.current?.close()}
              className="min-h-11 rounded-xl bg-accent px-3 py-2 text-sm font-semibold text-accent-foreground transition-colors hover:brightness-105"
            >
              Save for later
            </button>
            <button
              type="button"
              onClick={handleConfirmCheckpoint}
              className="min-h-11 rounded-xl border border-border-subtle bg-canvas px-3 py-2 text-sm font-semibold text-secondary transition-colors hover:bg-surface-elevated hover:text-foreground"
            >
              {checkpointHasUnmet
                ? 'Start 60-min checkpoint anyway'
                : 'Start 60-min checkpoint'}
            </button>
          </div>
        </dialog>
      </div>
    </div>
  );
}
