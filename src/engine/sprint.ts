import { ALL_TASK_BRIEFS, LAPTOP_LABS } from '../data';
import { SPRINT_PLAN, type SprintDayPlan, type SprintStep } from '../data/sprint-plan';
import type { DomainId, ExamResult, SprintSettings } from '../types/content';

export const SPRINT_DAYS = 7;
/**
 * Planning target for the go/no-go decision: this long before the exam.
 * It is NOT a single official rule. Pearson VUE (page updated 2026-12-04) allows test-centre
 * changes up to 48 hours before and online (OnVUE) changes up to 1 hour before. 48 hours is
 * safe for both delivery modes, so the sprint plans around it; the booking confirmation wins.
 */
export const PLANNING_DEADLINE_MS = 48 * 60 * 60 * 1000;
/** Official cut-offs shown next to the planning target. */
export const TEST_CENTRE_CHANGE_MS = 48 * 60 * 60 * 1000;
export const ONVUE_CHANGE_MS = 60 * 60 * 1000;
/** After this long past the exam start, the sprint counts as over. */
const EXAM_OVER_MS = 6 * 60 * 60 * 1000;

export interface SprintDay {
  /** 1–7; Day 7 is exam day. */
  day: number;
  date: Date;
  theme: string;
  summary: string;
  steps: SprintStep[];
  /** Plan days folded into this calendar day (more than one when compressed). */
  planDays: number[];
}

export type SprintStatus = 'upcoming' | 'active' | 'over';

export interface SprintSchedule {
  status: SprintStatus;
  /** Today's day number (1–7) while active; null when upcoming or over. */
  todayDay: number | null;
  /** First day that has content: 1 normally, higher when the sprint started late. */
  startDay: number;
  /** Only days from startDay to 7. */
  days: SprintDay[];
  compressed: boolean;
  examAt: Date;
  /** examAt minus the 48-hour planning target (see PLANNING_DEADLINE_MS). */
  planningDeadline: Date;
  /** Official OnVUE cut-off (1 hour before), shown alongside the planning target. */
  onvueDeadline: Date;
  /** Calendar day that holds the Cold Checkpoint and go/no-go steps (null when none is left). */
  decisionDay: number | null;
  /**
   * True when the decision day has the planning deadline at or after 14:00 local on that day.
   * False when the sprint started too late for that: the Today view then warns from the start.
   */
  decisionBeforeDeadline: boolean;
  msUntilExam: number;
  /** Calendar days until Day 1 when the exam is more than 6 days away. */
  daysUntilStart: number;
}

function startOfLocalDay(date: Date): Date {
  const day = new Date(date);
  day.setHours(0, 0, 0, 0);
  return day;
}

/** Whole local calendar days from `from` to `to` (DST-safe). */
export function localDayDiff(from: Date, to: Date): number {
  const a = startOfLocalDay(from);
  const b = startOfLocalDay(to);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

function addLocalDays(date: Date, days: number): Date {
  const next = startOfLocalDay(date);
  next.setDate(next.getDate() + days);
  return next;
}

/** A decision day must have the planning deadline at or after this local hour. */
const DECISION_DAY_MIN_HOUR = 14;

const DECISION_SUMMARY = 'Then take the one-time Cold Checkpoint and make your go/no-go call.';

/** Steps that make up the go/no-go decision (Cold Checkpoint + card). */
function isDecisionStep(step: SprintStep): boolean {
  return step.decision === true;
}

export type LocalExamTime =
  | { status: 'ok'; date: Date }
  /** The time falls in the spring-forward gap (it does not exist on that date). */
  | { status: 'nonexistent' }
  /** The time happens twice (fall-back); `date` is the first occurrence. */
  | { status: 'ambiguous'; date: Date; later: Date }
  | { status: 'invalid' };

function sameWallTime(date: Date, y: number, mo: number, d: number, h: number, mi: number): boolean {
  return date.getFullYear() === y && date.getMonth() === mo && date.getDate() === d
    && date.getHours() === h && date.getMinutes() === mi;
}

/**
 * Parses the setup form's local date ("YYYY-MM-DD") and time ("HH:MM") and flags
 * daylight-saving edge cases: a time skipped by spring-forward, or one that occurs twice.
 */
export function parseLocalExamTime(dateValue: string, timeValue: string): LocalExamTime {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateValue);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(timeValue);
  if (!dateMatch || !timeMatch) return { status: 'invalid' };
  const [y, mo, d, h, mi] = [
    Number(dateMatch[1]), Number(dateMatch[2]) - 1, Number(dateMatch[3]), Number(timeMatch[1]), Number(timeMatch[2]),
  ];
  if (mo > 11 || d < 1 || d > 31 || h > 23 || mi > 59) return { status: 'invalid' };
  const date = new Date(y, mo, d, h, mi);
  if (Number.isNaN(date.getTime())) return { status: 'invalid' };
  if (date.getMonth() !== mo || date.getDate() !== d) return { status: 'invalid' };
  if (!sameWallTime(date, y, mo, d, h, mi)) return { status: 'nonexistent' };
  for (const shiftMinutes of [-120, -60, -30, 30, 60, 120]) {
    const other = new Date(date.getTime() + shiftMinutes * 60_000);
    if (sameWallTime(other, y, mo, d, h, mi)) {
      const [first, later] = shiftMinutes < 0 ? [other, date] : [date, other];
      return { status: 'ambiguous', date: first, later };
    }
  }
  return { status: 'ok', date };
}

/** "UTC+02:00"-style offset of a moment in the local time zone. */
export function formatUtcOffset(date: Date): string {
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const abs = Math.abs(offset);
  return `UTC${sign}${String(Math.floor(abs / 60)).padStart(2, '0')}:${String(abs % 60).padStart(2, '0')}`;
}

/** Default exam time for setup: 6 days from today at 16:00 local (today = Day 1). */
export function defaultExamDate(now: Date): Date {
  const date = addLocalDays(now, SPRINT_DAYS - 1);
  date.setHours(16, 0, 0, 0);
  return date;
}

/** Day number (1–7) a given moment falls on, relative to the exam date. Can be <1 or >7. */
export function sprintDayNumber(examAt: Date, at: Date): number {
  return SPRINT_DAYS - localDayDiff(at, examAt);
}

/**
 * Lays the 7-day plan onto calendar days. When the sprint was set up with fewer than
 * 6 study days left, plan Days 1–6 are folded proportionally into the remaining study
 * days and only must-do steps are kept for any day that merges more than one plan day.
 *
 * The decision steps (Cold Checkpoint + go/no-go card) are then moved to the latest study
 * day whose local 14:00 is at or before the 48-hour planning deadline (Day 5 for most
 * afternoon exams, Day 4 for most morning exams), so the call is made while changes are still
 * possible. If no such day is left, they go on the first study day and `decisionBeforeDeadline`
 * is false. Urgency on the day itself comes from computeDecisionUrgency (actual time left).
 */
export function computeSprintSchedule(
  settings: Pick<SprintSettings, 'examAt' | 'startedAt'> & { examAt: string },
  now: Date,
  plan: readonly SprintDayPlan[] = SPRINT_PLAN,
): SprintSchedule {
  const examAt = new Date(settings.examAt);
  const startedAt = new Date(settings.startedAt);
  const startDay = Math.min(SPRINT_DAYS, Math.max(1, sprintDayNumber(examAt, startedAt)));
  const studySlots = SPRINT_DAYS - startDay;
  const byPlanDay = new Map(plan.map((day) => [day.day as number, day]));
  const planningDeadline = new Date(examAt.getTime() - PLANNING_DEADLINE_MS);

  const slots = new Map<number, number[]>();
  if (studySlots > 0) {
    for (let planDay = 1; planDay < SPRINT_DAYS; planDay += 1) {
      const slot = startDay + Math.floor(((planDay - 1) * studySlots) / (SPRINT_DAYS - 1));
      slots.set(slot, [...(slots.get(slot) ?? []), planDay]);
    }
  }
  slots.set(SPRINT_DAYS, [SPRINT_DAYS]);

  // Latest study day that leaves enough of the day before the planning deadline for the
  // checkpoint and the call: the deadline must fall at or after that day's 14:00 local time.
  let latestSafeDay = 0;
  for (let day = 1; day < SPRINT_DAYS; day += 1) {
    const dayStart = addLocalDays(examAt, day - SPRINT_DAYS);
    const latestUsefulStart = new Date(dayStart);
    latestUsefulStart.setHours(DECISION_DAY_MIN_HOUR, 0, 0, 0);
    if (latestUsefulStart.getTime() <= planningDeadline.getTime()) latestSafeDay = day;
  }
  const decisionBeforeDeadline = studySlots > 0 && latestSafeDay >= startDay;

  const days: SprintDay[] = [];
  const decisionSteps: SprintStep[] = [];
  let naturalDecisionDay: number | null = null;
  for (let day = startDay; day <= SPRINT_DAYS; day += 1) {
    const planDays = slots.get(day) ?? [];
    const plans = planDays.map((planDay) => byPlanDay.get(planDay)).filter((p): p is SprintDayPlan => Boolean(p));
    const merged = plans.length > 1;
    const steps = plans.flatMap(({ steps: planSteps }) => (merged ? planSteps.filter(({ mustDo }) => mustDo) : planSteps));
    const kept = steps.filter((step) => !isDecisionStep(step));
    if (kept.length !== steps.length) {
      decisionSteps.push(...steps.filter(isDecisionStep));
      naturalDecisionDay ??= day;
    }
    days.push({
      day,
      date: addLocalDays(examAt, day - SPRINT_DAYS),
      theme: plans.map(({ theme }) => theme).join(' + '),
      summary: merged
        ? 'Several plan days are merged here, so only the must-do steps are kept.'
        : (plans[0]?.summary ?? ''),
      steps: kept,
      planDays,
    });
  }

  let decisionDay: number | null = null;
  if (decisionSteps.length > 0 && naturalDecisionDay !== null) {
    decisionDay = decisionBeforeDeadline ? Math.min(naturalDecisionDay, latestSafeDay) : startDay;
    const host = days.find(({ day }) => day === decisionDay);
    if (host) {
      host.steps = [...host.steps, ...decisionSteps];
      host.theme = host.theme ? `${host.theme} + Go/No-go` : 'Go/No-go';
      host.summary = `${host.summary} ${DECISION_SUMMARY}`.trim();
    }
  }

  const todayNumber = sprintDayNumber(examAt, now);
  const msUntilExam = examAt.getTime() - now.getTime();
  const status: SprintStatus = msUntilExam < -EXAM_OVER_MS || todayNumber > SPRINT_DAYS
    ? 'over'
    : todayNumber < startDay ? 'upcoming' : 'active';

  return {
    status,
    todayDay: status === 'active' ? todayNumber : null,
    startDay,
    days,
    compressed: startDay > 1,
    examAt,
    planningDeadline,
    onvueDeadline: new Date(examAt.getTime() - ONVUE_CHANGE_MS),
    decisionDay,
    decisionBeforeDeadline,
    msUntilExam,
    daysUntilStart: Math.max(0, startDay - todayNumber),
  };
}

export interface DecisionUrgency {
  /** Show the top banner now: the deadline passed, or the listed steps can't fit before it. */
  urgent: boolean;
  passed: boolean;
  /** Time from `now` to the planning deadline (negative once it passed). */
  msLeft: number;
  /** Minutes of unfinished steps listed up to and including the decision steps. */
  minutesNeeded: number;
}

/**
 * Urgency of the go/no-go decision, from the actual planning deadline and `now` (the 14:00 rule
 * only picks the calendar day). Null when there is no decision left to make. Counts the
 * unfinished steps from today up to and including the decision steps on the decision day.
 */
export function computeDecisionUrgency(
  schedule: SprintSchedule,
  now: Date,
  isDone: (step: SprintStep) => boolean,
): DecisionUrgency | null {
  if (schedule.status === 'over' || schedule.decisionDay === null) return null;
  const host = schedule.days.find(({ day }) => day === schedule.decisionDay);
  if (!host) return null;
  const decisionSteps = host.steps.filter(isDecisionStep);
  if (decisionSteps.length === 0 || decisionSteps.every(isDone)) return null;

  const fromDay = schedule.todayDay ?? schedule.startDay;
  let minutesNeeded = 0;
  for (const day of schedule.days) {
    if (day.day < fromDay || day.day > host.day) continue;
    let steps = day.steps;
    if (day.day === host.day) {
      const lastDecision = Math.max(...steps.map((step, index) => (isDecisionStep(step) ? index : -1)));
      steps = steps.slice(0, lastDecision + 1);
    }
    for (const step of steps) if (!isDone(step)) minutesNeeded += step.minutes;
  }
  // Already past the decision day: only the decision itself is left to fit.
  if (host.day < fromDay) {
    minutesNeeded = decisionSteps.filter((step) => !isDone(step)).reduce((sum, step) => sum + step.minutes, 0);
  }

  const msLeft = schedule.planningDeadline.getTime() - now.getTime();
  const passed = msLeft <= 0;
  return { urgent: passed || msLeft < minutesNeeded * 60_000, passed, msLeft, minutesNeeded };
}

/**
 * When the decision is urgent, moves the Cold Checkpoint and go/no-go to the top of the
 * decision day's list. An unfinished lab on that day goes first only if it and the decision
 * still fit before the planning deadline (the 22–25 band needs every lab run).
 */
export function prioritizeDecision(
  schedule: SprintSchedule,
  urgency: DecisionUrgency | null,
  isDone: (step: SprintStep) => boolean,
): SprintSchedule {
  if (!urgency?.urgent || schedule.decisionDay === null) return schedule;
  return {
    ...schedule,
    days: schedule.days.map((day) => {
      if (day.day !== schedule.decisionDay) return day;
      const decision = day.steps.filter(isDecisionStep);
      const decisionMinutes = decision.filter((step) => !isDone(step)).reduce((sum, step) => sum + step.minutes, 0);
      let budget = urgency.msLeft / 60_000 - decisionMinutes;
      const labsFirst: SprintStep[] = [];
      for (const step of day.steps) {
        if (step.action.kind !== 'lab' || isDone(step) || urgency.passed || step.minutes > budget) continue;
        labsFirst.push(step);
        budget -= step.minutes;
      }
      const rest = day.steps.filter((step) => !isDecisionStep(step) && !labsFirst.includes(step));
      return { ...day, steps: [...labsFirst, ...decision, ...rest] };
    }),
  };
}

export interface SprintProgressContext {
  examResults: readonly ExamResult[];
  checkpointTaken: boolean;
  completedBriefIds: readonly string[];
  openedBriefIds: readonly string[];
  completedLabIds: readonly string[];
  doneStepIds: readonly string[];
}

export interface SprintStepStatus {
  done: boolean;
  /** True when the app detected completion (not a manual tick). */
  autoDone: boolean;
  /** The step can auto-complete (tells the learner they don't need to tick it). */
  canAutoComplete: boolean;
}

const BRIEF_IDS_BY_DOMAIN = new Map<DomainId, string[]>();
for (const brief of ALL_TASK_BRIEFS) {
  BRIEF_IDS_BY_DOMAIN.set(brief.domainId, [...(BRIEF_IDS_BY_DOMAIN.get(brief.domainId) ?? []), brief.id]);
}

export function lessonsOpenedForDomain(
  domainId: DomainId,
  ctx: Pick<SprintProgressContext, 'completedBriefIds' | 'openedBriefIds'>,
): { opened: number; total: number } {
  const ids = BRIEF_IDS_BY_DOMAIN.get(domainId) ?? [];
  const seen = new Set([...ctx.completedBriefIds, ...ctx.openedBriefIds]);
  return { opened: ids.filter((id) => seen.has(id)).length, total: ids.length };
}

export function getSprintStepStatus(step: SprintStep, ctx: SprintProgressContext): SprintStepStatus {
  const manual = ctx.doneStepIds.includes(step.id);
  const rule = step.autoComplete;
  let autoDone = false;
  switch (rule.kind) {
    case 'fixed-mock-submitted':
      autoDone = ctx.examResults.some(({ mode, formId }) => mode === 'fixed-mock' && formId === rule.formId);
      break;
    case 'checkpoint-taken':
      autoDone = ctx.checkpointTaken;
      break;
    case 'lessons-opened': {
      const { opened, total } = lessonsOpenedForDomain(rule.domainId, ctx);
      autoDone = total > 0 && opened === total;
      break;
    }
    case 'lab-completed':
      autoDone = ctx.completedLabIds.includes(rule.labId);
      break;
    case 'manual':
      break;
  }
  return { done: manual || autoDone, autoDone, canAutoComplete: rule.kind !== 'manual' };
}

/** First (cold) result for a fixed mock form, and the most recent attempt. */
export function getFixedMockResults(
  examResults: readonly ExamResult[],
  formId: string,
): { first: ExamResult | null; latest: ExamResult | null; count: number } {
  const results = examResults
    .filter((result) => result.mode === 'fixed-mock' && result.formId === formId)
    .sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt));
  return { first: results[0] ?? null, latest: results.at(-1) ?? null, count: results.length };
}

/** Two lowest-scoring domains (by percentage) in an exam result. */
export function weakestDomains(result: ExamResult, count = 2): { domainId: DomainId; correct: number; total: number }[] {
  return (Object.entries(result.domainBreakdown) as [DomainId, { correct: number; total: number }][])
    .filter(([, { total }]) => total > 0)
    .map(([domainId, { correct, total }]) => ({ domainId, correct, total }))
    .sort((a, b) => a.correct / a.total - b.correct / b.total || b.total - a.total)
    .slice(0, count);
}

export type GoNoGoVerdict = 'pending' | 'go' | 'conditional' | 'reschedule';

export interface GoNoGoInput {
  checkpoint: { correct: number; total: number } | null;
  /** Domain 1 first-exposure accuracy (0–1) and how many first exposures it is based on. */
  domain1: { accuracy: number; count: number };
  labsCompleted: number;
}

export interface GoNoGoResult {
  verdict: GoNoGoVerdict;
  /** For the 22–25 band: both conditions must hold for "Go". */
  domain1Met: boolean;
  labsMet: boolean;
  labsTotal: number;
  conditionalGo: boolean;
  /**
   * 22–25 band with labs still to run: the verdict is pending, not "reschedule", until the
   * learner has run them (or the planning deadline forces a call).
   */
  labsPending: boolean;
}

/**
 * Day 5 heuristic (not a pass prediction): ≥26/30 Go; 22–25 Go only if Domain 1
 * first-exposure accuracy is ≥80% and the labs were run; <22 reschedule.
 */
export function computeGoNoGo({ checkpoint, domain1, labsCompleted }: GoNoGoInput): GoNoGoResult {
  const labsTotal = LAPTOP_LABS.length;
  const domain1Met = domain1.count > 0 && domain1.accuracy >= 0.8;
  const labsMet = labsCompleted >= labsTotal;
  if (!checkpoint) {
    return { verdict: 'pending', domain1Met, labsMet, labsTotal, conditionalGo: false, labsPending: false };
  }
  const verdict: GoNoGoVerdict = checkpoint.correct >= 26 ? 'go' : checkpoint.correct >= 22 ? 'conditional' : 'reschedule';
  return {
    verdict,
    domain1Met,
    labsMet,
    labsTotal,
    conditionalGo: verdict === 'conditional' && domain1Met && labsMet,
    labsPending: verdict === 'conditional' && !labsMet,
  };
}

/** Rough "scaled-style" score on the 100–1000 reporting scale (linear; the real scaling is not published). */
export function scaledStyleScore(correct: number, total: number): number {
  if (total <= 0) return 100;
  return Math.round((100 + (900 * correct) / total) / 10) * 10;
}
