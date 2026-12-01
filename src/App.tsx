import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { registerSW } from 'virtual:pwa-register';
import { X } from 'lucide-react';
import {
  DOMAINS,
  SCENARIOS,
  TRAP_LABELS,
  type AttemptRecord,
  type DomainId,
  type FlipPair,
  type QuestionItem,
  type ScenarioId,
  type TaskBrief,
  type TaskFsrsState,
  type TrapCategory,
} from './types/content';
import { UI_COPY } from './copy';
import {
  ALL_QUESTIONS,
  ALL_TASK_BRIEFS,
  getTaskBrief,
} from './data';
import {
  buildScenarioSprint,
  buildSmartQueue,
  computeReadiness,
  isStorageVolatile,
  isTaskDue,
  loadAllProgress,
  saveAttempt,
  saveTaskFsrs,
  toggleBriefCompleted,
  toggleLabCompleted,
  toggleLabStep,
  toggleQuestionFlagged,
  type Progress,
} from './engine';
import { BottomNav, type AppTab } from './components/BottomNav';
import { ErrorBoundary } from './components/ErrorBoundary';
import type { LearnSubTab } from './components/LearnView';
import type { ReviewSubTab } from './components/DriftTrapsView';
import type { PracticeSubView } from './components/PracticeView';
import type { SessionMode } from './components/QuestionSession';
import { TodayView } from './components/TodayView';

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

const ALL_TASK_IDS = ALL_TASK_BRIEFS.map((b) => b.id);
const STARTER_HIDDEN_KEY = 'ccarf-guide-starter-dismissed-v1';

const INITIAL_PROGRESS: Progress = {
  attempts: [],
  fsrsByTask: {},
  completedBriefIds: [],
  completedLabIds: [],
  flaggedQuestionIds: [],
  completedLabSteps: {},
};

type TodaySheet = 'none' | 'progress' | 'guide';

interface ActiveSession {
  key: number;
  queue: QuestionItem[];
  mode: SessionMode;
  title: string;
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
}

function readStarterHidden(): boolean {
  try {
    return globalThis.localStorage?.getItem(STARTER_HIDDEN_KEY) === '1';
  } catch {
    return false;
  }
}

function writeStarterHidden(hidden: boolean): void {
  try {
    globalThis.localStorage?.setItem(STARTER_HIDDEN_KEY, hidden ? '1' : '0');
  } catch {
    // Ignore storage restrictions
  }
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildMockExamQueue(questions: readonly QuestionItem[]): {
  queue: QuestionItem[];
  drawnScenarios: ScenarioId[];
} {
  const shuffledScenarios = shuffleArray(SCENARIOS.map((s) => s.id));
  const drawnScenarios = shuffledScenarios.slice(0, 4);
  const drawnSet = new Set<ScenarioId>(drawnScenarios);

  const primaryPool = shuffleArray(
    questions.filter((q) => drawnSet.has(q.scenarioId)),
  );

  let selectedPool: QuestionItem[];
  if (primaryPool.length >= 60) {
    // Select 60 items weighted toward the 5 blueprint targetMockItems (16/11/12/12/9)
    const picked: QuestionItem[] = [];
    const pickedIds = new Set<string>();
    for (const domain of DOMAINS) {
      const domainMatches = primaryPool.filter(
        (q) => q.domainId === domain.id && !pickedIds.has(q.id),
      );
      for (const item of domainMatches.slice(0, domain.targetMockItems)) {
        picked.push(item);
        pickedIds.add(item.id);
      }
    }
    for (const item of primaryPool) {
      if (picked.length >= 60) break;
      if (!pickedIds.has(item.id)) {
        picked.push(item);
        pickedIds.add(item.id);
      }
    }
    selectedPool = picked;
  } else {
    // Top up from remaining scenarios if 4-scenario pool has fewer than 60 items
    const remainder = shuffleArray(
      questions.filter((q) => !drawnSet.has(q.scenarioId)),
    );
    selectedPool = [...primaryPool, ...remainder].slice(0, 60);
  }

  const allRepresentedScenarios = [
    ...new Set(selectedPool.map((q) => q.scenarioId)),
  ];
  const interleaved = buildScenarioSprint(
    selectedPool,
    allRepresentedScenarios,
    60,
  );
  return { queue: interleaved, drawnScenarios };
}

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

export default function App() {
  const mainRef = useRef<HTMLElement>(null);
  const didMountFocusRef = useRef(false);
  const historyDepthRef = useRef(0);
  const ignoringPopRef = useRef(false);
  const swUpdateFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(
    null,
  );

  // Storage & environment state
  const [progress, setProgress] = useState<Progress>(INITIAL_PROGRESS);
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
  const [starterHidden, setStarterHidden] = useState<boolean>(readStarterHidden);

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

  const openBackupDrawer = useCallback(() => {
    setHasOpenedBackup(true);
    setIsBackupOpen(true);
  }, []);

  const attemptInitialLoad = useCallback(async () => {
    setLoadError(null);
    setIsLoaded(false);
    try {
      const loaded = await loadAllProgress();
      setProgress(loaded);
      setVolatileStorage(isStorageVolatile());
      setIsLoaded(true);
    } catch (err) {
      setVolatileStorage(isStorageVolatile());
      setLoadError(
        err instanceof Error
          ? err.message
          : 'The browser could not open IndexedDB storage.',
      );
      setIsLoaded(true);
    }
  }, []);

  const refreshProgress = useCallback(async () => {
    const loaded = await loadAllProgress();
    setProgress(loaded);
    setVolatileStorage(isStorageVolatile());
  }, []);

  // Initial load, online/offline listeners, and safe PWA update registration
  useEffect(() => {
    let mounted = true;
    loadAllProgress()
      .then((loaded) => {
        if (!mounted) return;
        setProgress(loaded);
        setVolatileStorage(isStorageVolatile());
        setIsLoaded(true);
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
  }, []);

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
      if (!snap.hasSession) {
        setActiveSession(null);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Move keyboard focus to visible view's <h1> on view transitions (retries via MutationObserver for lazy Suspense views)
  const viewFocusSignature = `${isLoaded}|${Boolean(loadError)}|${activeTab}|${todaySheet}|${selectedBrief?.id ?? ''}|${overlayBrief?.id ?? ''}|${activeSession?.key ?? ''}|${practiceSubView}`;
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

  // Readiness & queue counts
  const readiness = useMemo(
    () =>
      computeReadiness(
        progress.attempts,
        ALL_TASK_IDS,
        progress.completedBriefIds,
        progress.completedLabIds,
      ),
    [
      progress.attempts,
      progress.completedBriefIds,
      progress.completedLabIds,
    ],
  );

  const tasksWithQuestions = useMemo(
    () => new Set(ALL_QUESTIONS.map((q) => q.taskId)).size,
    [],
  );

  const { dueCount, unseenCount } = useMemo(() => {
    const now = new Date();
    const due = Object.values(progress.fsrsByTask).filter((state) =>
      isTaskDue(state, now),
    ).length;
    const seenQuestionIds = new Set(
      progress.attempts.map((a) => a.questionId),
    );
    const unseen = ALL_QUESTIONS.filter(
      (q) => !seenQuestionIds.has(q.id),
    ).length;

    return {
      dueCount: due,
      unseenCount: unseen,
    };
  }, [progress.fsrsByTask, progress.attempts]);

  // Session launchers
  const launchSession = (
    queue: QuestionItem[],
    mode: SessionMode,
    title: string,
  ) => {
    if (queue.length === 0) return;
    pushNavHistory({
      hasSession: true,
      overlayBriefId: null,
      selectedBriefId: null,
    });
    setOverlayBrief(null);
    setSelectedBrief(null);
    setTodaySheet('none');
    setActiveSession({
      key: Date.now(),
      queue,
      mode,
      title,
    });
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleStartSmartQueue = () => {
    const queue = buildSmartQueue(
      ALL_QUESTIONS,
      progress.fsrsByTask,
      progress.attempts,
      5,
    );
    if (queue.length > 0) {
      launchSession(queue, 'daily', "Today's Practice");
      return;
    }

    const sortedBySoonestDue = [...ALL_QUESTIONS].sort((a, b) => {
      const dueA = progress.fsrsByTask[a.taskId]?.due ?? '';
      const dueB = progress.fsrsByTask[b.taskId]?.due ?? '';
      return dueA.localeCompare(dueB);
    });
    const refresher = buildScenarioSprint(
      sortedBySoonestDue,
      SCENARIOS.map((s) => s.id),
      5,
    );
    launchSession(refresher, 'daily', "Today's Practice");
  };

  const handleLaunchFlipPair = (pair: FlipPair) => {
    launchSession(
      [pair.base, pair.flipped],
      'flip',
      `${UI_COPY.activities.flipPairs.title} · Lesson ${pair.taskId}`,
    );
  };

  const handleStartScenarioSprint = (scenarioIds: ScenarioId[]) => {
    const sprintQueue = buildScenarioSprint(ALL_QUESTIONS, scenarioIds, 15);
    launchSession(
      sprintQueue,
      'sprint',
      `${UI_COPY.activities.scenarioSprint.title} (${scenarioIds.length})`,
    );
  };

  const handleStartFullExamMock = () => {
    const { queue } = buildMockExamQueue(ALL_QUESTIONS);
    launchSession(queue, 'mock', UI_COPY.activities.fullExamMock.title);
  };

  const handleDrillTrap = (trap: TrapCategory) => {
    const matching = ALL_QUESTIONS.filter(
      (q) =>
        q.primaryTrap === trap ||
        q.options.some((opt) => opt.trapIfWrong === trap),
    );
    const interleaved = buildScenarioSprint(
      matching,
      SCENARIOS.map((s) => s.id),
      8,
    );
    launchSession(
      interleaved,
      'daily',
      `Mistake Pattern · ${TRAP_LABELS[trap].short}`,
    );
  };

  // Storage mutation handlers (wrapped in try/catch for QuotaExceededError resilience)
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
      practiceSubView === 'menu'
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
    });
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

    // If a QuestionSession is active, open Lesson as an OVERLAY without ending the session!
    if (activeSession) {
      pushNavHistory({
        hasSession: true,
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

  const handleHideStarter = () => {
    setStarterHidden(true);
    writeStarterHidden(true);
  };

  const handleShowStarter = () => {
    setStarterHidden(false);
    writeStarterHidden(false);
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
                    starterHidden={starterHidden}
                    onShowStarter={handleShowStarter}
                    onClose={handleCloseTodaySheet}
                    onNavigateTab={(tab) => handleSelectTab(tab)}
                  />
                )}

                {activeTab === 'today' && todaySheet === 'progress' && (
                  <ProgressSheet
                    readiness={readiness}
                    completedBriefIds={progress.completedBriefIds}
                    tasksWithQuestions={tasksWithQuestions}
                    onClose={handleCloseTodaySheet}
                    onOpenDomainInLearn={handleOpenDomainInLearn}
                    onStartScenarioDraw={handleStartScenarioSprint}
                  />
                )}

                {activeTab === 'today' && todaySheet === 'none' && (
                  <TodayView
                    isOnline={isOnline}
                    dueCount={dueCount}
                    unseenCount={unseenCount}
                    tasksWithQuestions={tasksWithQuestions}
                    readiness={readiness}
                    starterHidden={starterHidden}
                    swUpdateReady={swUpdateReady}
                    onHideStarter={handleHideStarter}
                    onApplySwUpdate={handleApplySwUpdate}
                    onOpenGuide={() => handleOpenTodaySheet('guide')}
                    onOpenProgress={() => handleOpenTodaySheet('progress')}
                    onOpenBackup={openBackupDrawer}
                    onStartSmartQueue={handleStartSmartQueue}
                    onOpenReviewDrift={() => handleOpenReviewSection('drift')}
                    onOpenReviewTraps={() => handleOpenReviewSection('traps')}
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
                  />
                )}

                {activeTab === 'review' && (
                  <DriftTrapsView
                    subTab={reviewSubTab}
                    onSubTabChange={setReviewSubTab}
                    missFingerprint={readiness.missFingerprint}
                    onOpenTaskId={handleOpenTaskById}
                    onDrillTrap={handleDrillTrap}
                  />
                )}

                {activeTab === 'practice' && (
                  <PracticeView
                    subView={practiceSubView}
                    onSubViewChange={handlePracticeSubViewChange}
                    dueCount={dueCount}
                    unseenCount={unseenCount}
                    attempts={progress.attempts}
                    flaggedQuestionIds={progress.flaggedQuestionIds}
                    onStartSmartQueue={handleStartSmartQueue}
                    onLaunchFlipPair={handleLaunchFlipPair}
                    onStartScenarioSprint={handleStartScenarioSprint}
                    onStartFullExamMock={handleStartFullExamMock}
                    onStartSavedReview={(questions) =>
                      launchSession(
                        questions,
                        'daily',
                        UI_COPY.activities.savedQuestions.title,
                      )
                    }
                    onToggleFlag={handleToggleFlag}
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
            />
          </Suspense>
        )}

        {isLoaded && !loadError && !activeSession && (
          <BottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />
        )}
      </div>
    </div>
  );
}
