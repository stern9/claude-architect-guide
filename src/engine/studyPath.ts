import { getQuestionById } from '../data';
import type {
  AttemptRecord, DomainId, ExamDraft, ExamMode, ExamResult, QuestionItem, TaskBrief, TaskFsrsState,
} from '../types/content';
import { isTaskDue } from './fsrs';
import { buildLessonCheck } from './queue';
import type { ReadinessSummary } from './readiness';

const DAILY_GOAL = 5;
const REVIEW_COOLDOWN_MS = 10 * 60 * 1000;
const SIMULATION_COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000;

export interface TodayMomentum {
  todayAnswered: number;
  dailyGoal: 5;
  goalMet: boolean;
  activeDaysLast7: number;
}

export interface NextAppointment {
  dueLaterTodayCount: number;
  nextDayLabel: string | null;
  nextDayCount: number;
  estimatedMinutes: number;
}

export type TopicMasteryState = 'unread' | 'read' | 'practiced' | 'retained';

export interface TopicMasterySummary {
  domains: Array<{ domainId: DomainId; tasks: Array<{ taskId: string; state: TopicMasteryState }> }>;
  counts: Record<TopicMasteryState, number>;
}

export interface TodayHeroInput {
  attempts: AttemptRecord[];
  completedBriefIds: string[];
  examDraft: ExamDraft | null;
  examResults: ExamResult[];
  checkpointReleased: boolean;
  canStartCheckpoint: boolean;
  readiness: Pick<ReadinessSummary, 'checklist' | 'checkpointSummary'>;
  momentum: TodayMomentum;
  dueTasks: string[];
  allBriefs: Pick<TaskBrief, 'id' | 'title'>[];
  pool: QuestionItem[];
  now?: Date;
}

export type TodayHeroAction = { label: string } & (
  | { kind: 'resume-exam'; mode: ExamMode }
  | { kind: 'next-lesson'; taskId: string; title: string; lessonCheckCount: number }
  | { kind: 'due-reviews' | 'uncovered-topics'; taskIds: string[]; questionCount: number }
  | { kind: 'diagnostic' | 'daily-practice'; questionCount: 5 }
  | { kind: 'simulation'; questionCount: 60; durationMinutes: 120 }
  | { kind: 'checkpoint'; questionCount: 30; durationMinutes: 60 }
);

type TodayHeroKind = Exclude<TodayHeroAction['kind'], 'diagnostic'> | 'day-1' | 'goal-met';

export type TodayHeroRecommendation = {
  title: string;
  secondary: TodayHeroAction | null;
} & (
  | { kind: 'goal-met'; primary: null }
  | { kind: Exclude<TodayHeroKind, 'goal-met'>; primary: TodayHeroAction }
);

export interface SessionPayoffInput {
  sessionMode: AttemptRecord['mode'];
  sessionResults: Array<{ question: Pick<QuestionItem, 'taskId'>; isCorrect: boolean; guessed?: boolean }>;
  preSnapshot: { coveredTasks: number; earlierMissedTaskIds: Set<string>; todayAnsweredBefore: number };
  postCoveredTasks: number;
  nextUnreadBrief: Pick<TaskBrief, 'id' | 'title'> | null;
  fsrsByTask: Record<string, TaskFsrsState>;
  now?: Date;
}

export interface SessionPayoffSummary {
  coveredBefore: number;
  coveredAfter: number;
  todayAnswered: number;
  goalMet: boolean;
  retentionProofTaskId: string | null;
  nextAppointment: NextAppointment;
  missedBriefId: string | null;
  forwardAction: 'review-lesson' | 'next-lesson' | 'none';
}

export function getLocalDateKey(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function localDayStart(date: Date, offset = 0): Date {
  const day = new Date(date);
  day.setDate(day.getDate() + offset);
  day.setHours(0, 0, 0, 0);
  return day;
}

function attemptedTaskId(attempt: AttemptRecord): string {
  return getQuestionById(attempt.questionId)?.taskId ?? attempt.taskId;
}

export function computeTodayMomentum(attempts: AttemptRecord[], now = new Date()): TodayMomentum {
  const today = getLocalDateKey(now);
  const firstDay = getLocalDateKey(localDayStart(now, -6));
  const activeDays = new Set<string>();
  let todayAnswered = 0;
  for (const attempt of attempts) {
    if (attempt.selectedOptionIds.length === 0) continue;
    const day = getLocalDateKey(new Date(attempt.timestamp));
    if (day === today) todayAnswered += 1;
    if (day >= firstDay && day <= today) activeDays.add(day);
  }
  return { todayAnswered, dailyGoal: DAILY_GOAL, goalMet: todayAnswered >= DAILY_GOAL, activeDaysLast7: activeDays.size };
}

export function computeDueReviewTasks(
  fsrsByTask: Record<string, TaskFsrsState>,
  now = new Date(),
): string[] {
  const time = now.getTime();
  const due: Array<{ taskId: string; time: number }> = [];
  for (const [taskId, state] of Object.entries(fsrsByTask)) {
    if (!state) continue;
    const dueTime = Date.parse(state.due);
    if (dueTime <= time && (!state.lastReview || time - Date.parse(state.lastReview) >= REVIEW_COOLDOWN_MS)) {
      due.push({ taskId, time: dueTime });
    }
  }
  return due.sort((a, b) => a.time - b.time).map(({ taskId }) => taskId);
}

export function computeNextAppointment(
  fsrsByTask: Record<string, TaskFsrsState>,
  now = new Date(),
): NextAppointment {
  const time = now.getTime();
  const tomorrow = localDayStart(now, 1);
  let dueLaterTodayCount = 0;
  const countsByDay = new Map<number, number>();
  for (const state of Object.values(fsrsByTask)) {
    if (!state) continue;
    const due = new Date(state.due);
    const dueTime = due.getTime();
    if (dueTime > time && dueTime < tomorrow.getTime()) dueLaterTodayCount += 1;
    if (dueTime >= tomorrow.getTime()) {
      const day = localDayStart(due).getTime();
      countsByDay.set(day, (countsByDay.get(day) ?? 0) + 1);
    }
  }
  const nextDay = Math.min(...countsByDay.keys());
  const nextDayCount = countsByDay.get(nextDay) ?? 0;
  const nextDayLabel = !nextDayCount ? null
    : nextDay === tomorrow.getTime() ? 'tomorrow'
    : new Date(nextDay).toLocaleDateString('en', { weekday: 'long' });
  return {
    dueLaterTodayCount,
    nextDayLabel,
    nextDayCount,
    estimatedMinutes: Math.max(1, Math.min(10, nextDayCount)),
  };
}

export function computeTopicMastery(
  allBriefs: Pick<TaskBrief, 'id' | 'domainId'>[],
  completedBriefIds: string[],
  attempts: AttemptRecord[],
  fsrsByTask: Record<string, TaskFsrsState>,
  now = new Date(),
): TopicMasterySummary {
  const practiced = new Set(attempts.map(attemptedTaskId));
  const read = new Set(completedBriefIds);
  const domains = new Map<DomainId, TopicMasterySummary['domains'][number]>();
  const counts = { unread: 0, read: 0, practiced: 0, retained: 0 };
  for (const { id: taskId, domainId } of allBriefs) {
    const fsrs = fsrsByTask[taskId];
    const state = fsrs && fsrs.stability >= 7 && fsrs.reps >= 2 && !isTaskDue(fsrs, now) ? 'retained'
      : practiced.has(taskId) ? 'practiced'
      : read.has(taskId) ? 'read'
      : 'unread';
    counts[state] += 1;
    const domain = domains.get(domainId) ?? { domainId, tasks: [] };
    domain.tasks.push({ taskId, state });
    domains.set(domainId, domain);
  }
  return { domains: [...domains.values()], counts };
}

export function selectTodayHero(input: TodayHeroInput): TodayHeroRecommendation {
  const {
    attempts, completedBriefIds, examDraft, examResults, checkpointReleased, canStartCheckpoint,
    readiness, momentum, dueTasks, allBriefs, pool, now = new Date(),
  } = input;
  if (examDraft !== null) {
    const label = examDraft.mode === 'mock' ? 'Resume simulation'
      : examDraft.mode === 'fixed-mock' ? 'Resume mock exam' : 'Resume checkpoint';
    return { kind: 'resume-exam', title: label, primary: { kind: 'resume-exam', label, mode: examDraft.mode }, secondary: null };
  }

  const dailyPractice: TodayHeroAction = { kind: 'daily-practice', label: 'Practice 5 questions', questionCount: 5 };
  const dueReview: TodayHeroAction | null = dueTasks.length ? {
    kind: 'due-reviews', label: 'Review due topics', taskIds: dueTasks.slice(0, 5), questionCount: Math.min(dueTasks.length, 5),
  } : null;
  const completed = new Set(completedBriefIds);
  const briefs = [...allBriefs].sort((a, b) => a.id.localeCompare(b.id));
  const unread = briefs.find(({ id }) => !completed.has(id));
  const nextLesson: TodayHeroAction | null = unread ? {
    kind: 'next-lesson', label: `Lesson ${unread.id}`, taskId: unread.id, title: unread.title,
    lessonCheckCount: buildLessonCheck(pool, unread.id, attempts, 2, () => 0).length,
  } : null;

  if (attempts.length === 0 && completedBriefIds.length === 0 && nextLesson) {
    return {
      kind: 'day-1', title: nextLesson.label, primary: nextLesson,
      secondary: { kind: 'diagnostic', label: 'Take a 5-question diagnostic', questionCount: 5 },
    };
  }
  if (momentum.goalMet) {
    return {
      kind: 'goal-met', title: 'Done for today ✓', primary: null,
      secondary: dueReview ? { ...dueReview, label: `Review ${dueTasks.length} due topics` }
        : nextLesson ?? { ...dailyPractice, label: 'Practice 5 more' },
    };
  }
  if (dueReview) {
    return { kind: 'due-reviews', title: dueReview.label, primary: dueReview, secondary: nextLesson };
  }

  const { allTasksAttempted, latestSimulationPassed } = readiness.checklist;
  if (!allTasksAttempted) {
    if (nextLesson) return { kind: 'next-lesson', title: nextLesson.label, primary: nextLesson, secondary: null };
    const covered = new Set(attempts.map(attemptedTaskId));
    const taskIds = briefs.filter(({ id }) => !covered.has(id)).map(({ id }) => id);
    if (taskIds.length) {
      const label = 'Practice uncovered topics';
      return {
        kind: 'uncovered-topics', title: label, secondary: null,
        primary: { kind: 'uncovered-topics', label, taskIds, questionCount: taskIds.length },
      };
    }
  } else if (!latestSimulationPassed) {
    const simulation: TodayHeroAction = {
      kind: 'simulation', label: 'Start simulation', questionCount: 60, durationMinutes: 120,
    };
    const recentlyCompleted = examResults.some(({ mode, completedAt }) => {
      const age = now.getTime() - Date.parse(completedAt);
      return mode === 'mock' && age >= 0 && age < SIMULATION_COOLDOWN_MS;
    });
    if (recentlyCompleted) {
      return { kind: 'daily-practice', title: dailyPractice.label, primary: dailyPractice, secondary: simulation };
    }
    return { kind: 'simulation', title: simulation.label, primary: simulation, secondary: null };
  } else if (!checkpointReleased && !readiness.checkpointSummary.completed && canStartCheckpoint) {
    const label = 'Take the cold checkpoint';
    return {
      kind: 'checkpoint', title: label, secondary: null,
      primary: { kind: 'checkpoint', label, questionCount: 30, durationMinutes: 60 },
    };
  }
  return { kind: 'daily-practice', title: dailyPractice.label, primary: dailyPractice, secondary: null };
}

export function getEarlierMissedTaskIds(attempts: AttemptRecord[], now = new Date()): Set<string> {
  const todayStart = localDayStart(now).getTime();
  return new Set(attempts.filter(({ isCorrect, timestamp }) =>
    !isCorrect && Date.parse(timestamp) < todayStart).map(attemptedTaskId));
}

export function computeSessionPayoff(input: SessionPayoffInput): SessionPayoffSummary {
  const { sessionMode, sessionResults, preSnapshot, postCoveredTasks, nextUnreadBrief, fsrsByTask, now } = input;
  const todayAnswered = preSnapshot.todayAnsweredBefore + sessionResults.length;
  const retentionProof = sessionMode === 'lesson' ? undefined : sessionResults.find(({ question, isCorrect, guessed }) =>
    isCorrect && !guessed && preSnapshot.earlierMissedTaskIds.has(question.taskId));
  const missedBriefId = sessionResults.find(({ isCorrect }) => !isCorrect)?.question.taskId ?? null;

  return {
    coveredBefore: preSnapshot.coveredTasks,
    coveredAfter: postCoveredTasks,
    todayAnswered,
    goalMet: todayAnswered >= DAILY_GOAL,
    retentionProofTaskId: retentionProof?.question.taskId ?? null,
    nextAppointment: computeNextAppointment(fsrsByTask, now),
    missedBriefId,
    forwardAction: missedBriefId ? 'review-lesson' : nextUnreadBrief ? 'next-lesson' : 'none',
  };
}
