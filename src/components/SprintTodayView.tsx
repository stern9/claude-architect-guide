import { useEffect, useId, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Lightbulb,
  Play,
  Settings,
  Sparkles,
  WifiOff,
  CircleHelp,
} from 'lucide-react';
import { DOMAINS, type DomainId, type ExamDraft, type ExamResult } from '../types/content';
import type { FixedMockId } from '../data/mock-exams';
import type { SprintAction, SprintStep } from '../data/sprint-plan';
import {
  weakestDomains,
  type DecisionUrgency,
  type GoNoGoResult,
  type SprintDay,
  type SprintSchedule,
  type SprintStepStatus,
} from '../engine/sprint';
import { UI_COPY } from '../copy';
import { formatTimer, getExamTitle } from './formatters';
import { InlineCodeText } from './InlineCodeText';

export interface SprintMockStatus {
  /** The form has questions and can be started. */
  ready: boolean;
  first: ExamResult | null;
}

interface SprintTodayViewProps {
  schedule: SprintSchedule;
  /** From the actual planning deadline and now; null when no decision is left to make. */
  urgency: DecisionUrgency | null;
  /** Laptop labs not yet run (the 22–25 band needs all of them). */
  outstandingLabs: { id: string; number: number; title: string }[];
  nowMs: number;
  getStepStatus: (step: SprintStep) => SprintStepStatus;
  getLessonProgress: (domainId: DomainId) => { opened: number; total: number };
  examDraft: ExamDraft | null;
  mockStatus: Record<FixedMockId, SprintMockStatus>;
  checkpointResult: { correct: number; total: number } | null;
  /** The one-time checkpoint was used (possibly ended without a score). */
  checkpointSpent: boolean;
  canStartCheckpoint: boolean;
  goNoGo: GoNoGoResult;
  domain1: { accuracy: number; count: number };
  labsCompleted: number;
  attemptCount: number;
  isOnline: boolean;
  swUpdateReady: boolean;
  onApplySwUpdate: () => void;
  onStepAction: (action: SprintAction) => void;
  onToggleStepDone: (stepId: string) => void;
  onResumeExam: () => void;
  onOpenFreeStudy: () => void;
  onOpenTips: () => void;
  onOpenGuide: () => void;
  onChangeDate: () => void;
  onOpenBackup: () => void;
  onLeaveSprint: () => void;
}

const PRIMARY_BUTTON =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:brightness-105 disabled:bg-surface-elevated disabled:text-muted-foreground';
const SECONDARY_BUTTON =
  'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface-elevated px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:text-foreground disabled:opacity-50';
const ICON_BUTTON =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-surface text-secondary transition-colors hover:border-border-strong hover:text-foreground';
const QUIET_LINK =
  'inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent underline-offset-4 transition-colors hover:text-foreground hover:underline';

function formatDayDate(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

function formatWeekday(date: Date): string {
  return date.toLocaleDateString(undefined, { weekday: 'short' });
}

function formatDateTime(date: Date): string {
  return date.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatCountdown(ms: number): string {
  if (ms <= 0) return '0 min';
  const totalMinutes = Math.floor(ms / 60_000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days} ${days === 1 ? 'day' : 'days'}${hours > 0 ? ` ${hours} h` : ''}`;
  if (hours > 0) return `${hours} h ${minutes} min`;
  return `${minutes} min`;
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

function domainLabel(domainId: DomainId): string {
  const meta = DOMAINS.find(({ id }) => id === domainId);
  return meta ? `D${meta.number} ${meta.shortTitle}` : domainId;
}

function percent(correct: number, total: number): string {
  return total > 0 ? `${Math.round((correct / total) * 100)}%` : '—';
}

export function SprintTodayView({
  schedule,
  urgency,
  outstandingLabs,
  nowMs,
  getStepStatus,
  getLessonProgress,
  examDraft,
  mockStatus,
  checkpointResult,
  checkpointSpent,
  canStartCheckpoint,
  goNoGo,
  domain1,
  labsCompleted,
  attemptCount,
  isOnline,
  swUpdateReady,
  onApplySwUpdate,
  onStepAction,
  onToggleStepDone,
  onResumeExam,
  onOpenFreeStudy,
  onOpenTips,
  onOpenGuide,
  onChangeDate,
  onOpenBackup,
  onLeaveSprint,
}: SprintTodayViewProps) {
  const headingId = useId();
  const homeDay =
    schedule.status === 'active' && schedule.todayDay !== null
      ? schedule.todayDay
      : schedule.status === 'over'
        ? 7
        : schedule.startDay;
  const [previewDay, setPreviewDay] = useState<number>(homeDay);

  // When the calendar rolls over to a new sprint day, follow it.
  useEffect(() => {
    setPreviewDay(homeDay);
  }, [homeDay]);

  const shownDay: SprintDay | undefined =
    schedule.days.find(({ day }) => day === previewDay) ?? schedule.days[0];
  const isPreviewingOtherDay = shownDay !== undefined && shownDay.day !== homeDay;

  const statuses = new Map<string, SprintStepStatus>();
  for (const day of schedule.days) {
    for (const step of day.steps) statuses.set(step.id, getStepStatus(step));
  }
  const dayProgress = (day: SprintDay) => {
    const done = day.steps.filter((step) => statuses.get(step.id)?.done).length;
    return { done, total: day.steps.length };
  };

  const carryOver =
    schedule.status === 'active' && schedule.todayDay !== null
      ? schedule.days
          .filter((day) => day.day < schedule.todayDay!)
          .map((day) => ({
            day,
            left: day.steps.filter(
              (step) => step.mustDo && !statuses.get(step.id)?.done,
            ).length,
          }))
          .filter(({ left }) => left > 0)
      : [];

  const draftRemainingMs = examDraft
    ? Math.max(0, Date.parse(examDraft.deadlineAt) - nowMs)
    : 0;

  const headerTitle =
    schedule.status === 'upcoming'
      ? `Your sprint starts in ${schedule.daysUntilStart} ${schedule.daysUntilStart === 1 ? 'day' : 'days'}`
      : schedule.status === 'over'
        ? 'Your exam date has passed'
        : `Day ${homeDay} of 7 — ${schedule.days.find(({ day }) => day === homeDay)?.theme ?? ''}`;

  /* ---------- Step action resolution ---------- */
  interface ResolvedAction {
    label: string;
    onClick?: () => void;
    href?: string;
    disabled?: boolean;
    note?: string;
  }

  const resolveAction = (step: SprintStep, status: SprintStepStatus): ResolvedAction | null => {
    const action = step.action;
    switch (action.kind) {
      case 'none':
        return null;
      case 'external':
        return { label: step.actionLabel, href: action.url };
      case 'fixed-mock': {
        const mock = mockStatus[action.formId];
        const title = getExamTitle({ mode: 'fixed-mock', formId: action.formId });
        if (examDraft?.mode === 'fixed-mock' && examDraft.formId === action.formId) {
          return { label: `Resume ${title}`, onClick: onResumeExam };
        }
        if (status.autoDone || mock.first) {
          return {
            label: `View ${title} results`,
            onClick: () => onStepAction({ kind: 'fixed-mock-review', formId: action.formId }),
          };
        }
        if (!mock.ready) {
          return { label: `${title} is not available yet`, disabled: true, note: 'Its questions are still being added. Check back soon.' };
        }
        if (examDraft) {
          return {
            label: 'Finish the exam in progress first',
            disabled: true,
            note: `${getExamTitle(examDraft)} is still open. Resume or end it before starting a new exam.`,
          };
        }
        return { label: step.actionLabel, onClick: () => onStepAction(action) };
      }
      case 'fixed-mock-review': {
        const mock = mockStatus[action.formId];
        if (!mock.first) {
          return {
            label: step.actionLabel,
            disabled: true,
            note: `Unlocks after you submit ${getExamTitle({ mode: 'fixed-mock', formId: action.formId })}.`,
          };
        }
        if (mock.first.unscored) {
          return { label: step.actionLabel, disabled: true, note: 'That sitting was unscored after a content update, so there is nothing to review.' };
        }
        if (!mock.first.answers) {
          return { label: step.actionLabel, disabled: true, note: 'This result was saved without answers, so it can’t be reopened.' };
        }
        return { label: step.actionLabel, onClick: () => onStepAction(action) };
      }
      case 'checkpoint':
        if (examDraft?.mode === 'checkpoint') return { label: 'Resume Cold Checkpoint', onClick: onResumeExam };
        if (status.autoDone || checkpointResult || checkpointSpent) return null;
        if (!canStartCheckpoint) return { label: 'Cold Checkpoint unavailable', disabled: true };
        if (examDraft) {
          return {
            label: 'Finish the exam in progress first',
            disabled: true,
            note: `${getExamTitle(examDraft)} is still open. Resume or end it before starting the checkpoint.`,
          };
        }
        return { label: step.actionLabel, onClick: () => onStepAction(action) };
      case 'simulation':
        if (examDraft?.mode === 'mock') return { label: 'Resume Exam Simulation', onClick: onResumeExam };
        if (examDraft) return { label: 'Finish the exam in progress first', disabled: true };
        return { label: step.actionLabel, onClick: () => onStepAction(action) };
      default:
        return { label: step.actionLabel, onClick: () => onStepAction(action) };
    }
  };

  /* ---------- Inline widgets ---------- */
  const renderWeakestDomains = () => {
    const first = mockStatus['mock-a'].first;
    if (!first || first.unscored) return null;
    const weakest = weakestDomains(first);
    return (
      <div className="rounded-xl border border-border-subtle bg-canvas p-3">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          Your 2 weakest domains (Mock A)
        </p>
        <ul className="mt-1.5 space-y-1 text-sm">
          {weakest.map(({ domainId, correct, total }) => (
            <li key={domainId} className="flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground">{domainLabel(domainId)}</span>
              <span className="font-mono text-xs text-secondary">
                {correct}/{total} · {percent(correct, total)}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-xs text-muted-foreground">
          Give these extra time on their study days and in Day 6 remediation.
        </p>
      </div>
    );
  };

  const deadlinePassed = nowMs >= schedule.planningDeadline.getTime();

  const renderChangeDeadline = () => (
    <div className="flex items-start gap-2 rounded-xl border border-border-subtle bg-canvas p-3 text-sm text-secondary">
      <CalendarDays aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
      <div className="space-y-1">
        <p>
          {deadlinePassed ? 'Planning deadline was ' : 'Plan to decide by '}
          <strong className="font-semibold text-foreground">
            {formatDateTime(schedule.planningDeadline)}
          </strong>{' '}
          (a 48-hour planning target that is safe for both ways of testing).
        </p>
        <p>
          Official change/cancel cut-offs: test centre 48 hours before; online
          (OnVUE) 1 hour before ({formatDateTime(schedule.onvueDeadline)}).
          Check your booking confirmation.
        </p>
        <p className="text-xs text-muted-foreground">
          Rescheduling keeps your booked price. Switching between online and
          test centre means cancelling and rebooking at the current price.
        </p>
      </div>
    </div>
  );

  const renderLateStartBanner = () => {
    if (schedule.status === 'over') return null;
    if (!urgency?.urgent && schedule.decisionBeforeDeadline) return null;
    const decisionDay = schedule.days.find(({ day }) => day === schedule.decisionDay);
    const testCentreOpen = !deadlinePassed;
    return (
      <section
        role="status"
        aria-label="Planning deadline"
        className="flex items-start gap-2 rounded-2xl border border-accent bg-surface p-4 text-sm leading-relaxed text-secondary"
      >
        <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
        <div className="space-y-1.5">
          <strong className="block font-semibold text-foreground">
            {deadlinePassed
              ? `Your 48-hour planning target has passed (it was ${formatDateTime(schedule.planningDeadline)}).`
              : `Plan to decide by ${formatDateTime(schedule.planningDeadline)}.`}
          </strong>
          {urgency && !urgency.passed && urgency.urgent && (
            <p>
              That&apos;s {formatCountdown(urgency.msLeft)} away, and the steps listed before
              your decision add up to {formatMinutes(urgency.minutesNeeded)}.
            </p>
          )}
          {urgency?.urgent && decisionDay && (
            <p>
              The Cold Checkpoint and go/no-go are at the top of{' '}
              {decisionDay.day === schedule.todayDay ? "today's" : `${formatDayDate(decisionDay.date)}'s`} list.
            </p>
          )}
          <ul className="list-disc space-y-0.5 pl-4">
            <li>
              Test centre: changes up to 48 hours before
              {testCentreOpen
                ? ` (until ${formatDateTime(schedule.planningDeadline)}).`
                : ' — that cut-off has passed.'}
            </li>
            <li>
              Online (OnVUE): changes up to 1 hour before ({formatDateTime(schedule.onvueDeadline)}).
            </li>
          </ul>
          <p>Check your booking confirmation.</p>
        </div>
      </section>
    );
  };

  const renderGoNoGo = () => {
    const mockA = mockStatus['mock-a'].first;
    const mockB = mockStatus['mock-b'].first;
    const verdictMeta = {
      pending: { label: 'Waiting for the Cold Checkpoint', textClass: 'text-secondary' },
      go: { label: 'Go', textClass: 'text-success' },
      conditional: goNoGo.conditionalGo
        ? { label: 'Go — both conditions met', textClass: 'text-success' }
        : goNoGo.labsPending
          ? { label: 'Pending — finish your labs', textClass: 'text-accent' }
          : { label: 'Go only if both conditions hold', textClass: 'text-accent' },
      reschedule: { label: 'Reschedule', textClass: 'text-danger' },
    }[goNoGo.verdict];

    return (
      <section
        aria-label="Go or no-go decision"
        className="space-y-3 rounded-xl border border-border-strong bg-canvas p-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            Go/No-go card
          </p>
          <span className="rounded-full border border-border-strong px-2.5 py-0.5 text-xs font-semibold text-secondary">
            Heuristic, not a pass prediction
          </span>
        </div>

        <p className={`text-xl font-bold ${verdictMeta.textClass}`}>{verdictMeta.label}</p>

        {goNoGo.verdict === 'pending' && (
          <p className="text-sm text-secondary">
            {checkpointSpent
              ? 'Your Cold Checkpoint ended without a score. Use your Mock Exam A and B scores below to decide instead.'
              : 'Take the Cold Checkpoint above. Your card fills in as soon as you submit it.'}
          </p>
        )}

        {checkpointResult && (
          <p className="text-sm text-secondary">
            Cold Checkpoint:{' '}
            <span className="font-mono font-semibold text-foreground">
              {checkpointResult.correct}/{checkpointResult.total}
            </span>
            {goNoGo.verdict === 'go' && ' — 26 or more is a Go.'}
            {goNoGo.verdict === 'conditional' && ' — in the 22–25 band.'}
            {goNoGo.verdict === 'reschedule' && ' — below 22.'}
          </p>
        )}

        {goNoGo.verdict === 'conditional' && (
          <ul className="space-y-1.5 text-sm">
            <li className="flex items-start gap-2">
              {goNoGo.domain1Met ? (
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              ) : (
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              )}
              <span className="text-secondary">
                Domain 1 first-try accuracy ≥80%:{' '}
                <span className="font-mono font-semibold text-foreground">
                  {domain1.count > 0 ? `${Math.round(domain1.accuracy * 100)}%` : 'no data'}
                </span>
                {domain1.count > 0 && ` (${domain1.count} questions)`}
                <span className="sr-only">{goNoGo.domain1Met ? ' — met' : ' — not met'}</span>
              </span>
            </li>
            <li className="flex items-start gap-2">
              {goNoGo.labsMet ? (
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              ) : (
                <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              )}
              <span className="text-secondary">
                Ran all laptop labs:{' '}
                <span className="font-mono font-semibold text-foreground">
                  {labsCompleted}/{goNoGo.labsTotal}
                </span>
                <span className="sr-only">{goNoGo.labsMet ? ' — met' : ' — not met'}</span>
              </span>
            </li>
          </ul>
        )}

        {goNoGo.labsPending && (
          <div className="space-y-2 rounded-lg border border-border-subtle bg-surface p-3 text-sm text-secondary">
            <p>
              In the 22–25 band the call also needs every laptop lab run, and{' '}
              {outstandingLabs.length === 1 ? 'one is' : `${outstandingLabs.length} are`} still
              outstanding.{' '}
              {deadlinePassed
                ? `The planning target passed ${formatDateTime(schedule.planningDeadline)}; decide as soon as you can.`
                : `You have ${formatCountdown(schedule.planningDeadline.getTime() - nowMs)} until the planning deadline (${formatDateTime(schedule.planningDeadline)}) to run ${outstandingLabs.length === 1 ? 'it' : 'them'} and reassess.`}
              {!goNoGo.domain1Met && ' Domain 1 is also below 80%, so unless that changes too, plan to reschedule.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {outstandingLabs.map((lab) => (
                <button
                  key={lab.id}
                  type="button"
                  onClick={() => onStepAction({ kind: 'lab', labId: lab.id })}
                  className={SECONDARY_BUTTON}
                >
                  Open Lab {lab.number}
                </button>
              ))}
            </div>
          </div>
        )}

        {(goNoGo.verdict === 'reschedule' ||
          (goNoGo.verdict === 'conditional' && !goNoGo.conditionalGo && !(goNoGo.labsPending && goNoGo.domain1Met))) && (
          <p className="text-sm text-secondary">
            <strong className="font-semibold text-foreground">
              Reschedule — don&apos;t cancel.
            </strong>{' '}
            Rescheduling keeps your booked price.
          </p>
        )}

        {deadlinePassed && goNoGo.verdict !== 'go' && !goNoGo.conditionalGo && (
          <p className="text-sm text-secondary">
            The 48-hour planning deadline has passed. A test-centre booking can
            no longer be changed; an online (OnVUE) booking can be changed up to
            1 hour before your exam. Check your booking confirmation.
          </p>
        )}

        <dl className="grid grid-cols-2 gap-2 border-t border-border-subtle pt-3 text-sm">
          <div>
            <dt className="text-xs text-muted-foreground">Mock Exam A</dt>
            <dd className="font-mono font-semibold text-foreground">
              {mockA ? (mockA.unscored ? 'Unscored' : `${mockA.correctCount}/${mockA.totalQuestions}`) : 'Not taken'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Mock Exam B</dt>
            <dd className="font-mono font-semibold text-foreground">
              {mockB ? (mockB.unscored ? 'Unscored' : `${mockB.correctCount}/${mockB.totalQuestions}`) : 'Not taken yet'}
            </dd>
          </div>
        </dl>

        {renderChangeDeadline()}
      </section>
    );
  };

  /* ---------- Step card ---------- */
  const renderStep = (step: SprintStep, index: number, isNext: boolean) => {
    const status = statuses.get(step.id) ?? { done: false, autoDone: false, canAutoComplete: false };
    const resolved = resolveAction(step, status);
    const titleId = `${headingId}-step-${step.id}`;
    const lessonProgress =
      step.autoComplete.kind === 'lessons-opened'
        ? getLessonProgress(step.autoComplete.domainId)
        : null;
    const usePrimary = isNext && !status.done;

    return (
      <li key={step.id}>
        <article
          aria-labelledby={titleId}
          className={`space-y-3 rounded-2xl border bg-surface p-4 ${
            usePrimary ? 'border-accent' : 'border-border-subtle'
          }`}
        >
          <div className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border font-mono text-sm font-bold ${
                status.done
                  ? 'border-success bg-success text-accent-foreground'
                  : usePrimary
                    ? 'border-accent text-accent'
                    : 'border-border-strong text-secondary'
              }`}
            >
              {status.done ? <Check className="h-4 w-4" strokeWidth={3} /> : index + 1}
            </span>
            <div className="min-w-0 flex-1">
              {usePrimary && (
                <p className="text-xs font-semibold tracking-wide text-accent uppercase">
                  Next up
                </p>
              )}
              <h3
                id={titleId}
                className={`text-base leading-snug font-semibold ${
                  status.done ? 'text-secondary' : 'text-foreground'
                }`}
              >
                <span className="sr-only">
                  Step {index + 1}
                  {status.done ? ', done' : ''}:{' '}
                </span>
                <InlineCodeText text={step.title} />
              </h3>
              <p className="mt-0.5 text-sm leading-snug text-secondary">
                <InlineCodeText text={step.why} />
              </p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <Clock aria-hidden="true" className="h-3.5 w-3.5" />
                  <span>~{formatMinutes(step.minutes)}</span>
                </span>
                {!step.mustDo && (
                  <span className="rounded-full border border-border-strong px-2 py-0.5 font-semibold text-secondary">
                    Optional
                  </span>
                )}
                {status.canAutoComplete && !status.done && (
                  <span className="inline-flex items-center gap-1">
                    <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
                    <span>Checks itself off</span>
                  </span>
                )}
                {lessonProgress && (
                  <span className="font-mono">
                    {lessonProgress.opened}/{lessonProgress.total} lessons opened
                  </span>
                )}
              </p>
            </div>
          </div>

          {step.warning && !status.done && (
            <p
              role="note"
              className="flex items-start gap-2 rounded-xl border border-accent bg-canvas p-3 text-sm leading-relaxed text-secondary"
            >
              <AlertTriangle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span>
                {step.warning}
                {step.autoComplete.kind === 'fixed-mock-submitted' &&
                  step.autoComplete.formId === 'mock-a' &&
                  attemptCount > 0 && (
                    <span className="mt-1 block text-xs text-muted-foreground">
                      You&apos;ve already answered {attemptCount} practice{' '}
                      {attemptCount === 1 ? 'question' : 'questions'}. That&apos;s
                      fine — treat your Mock A score as a little optimistic.
                    </span>
                  )}
              </span>
            </p>
          )}

          {step.checklist && step.checklist.length > 0 && (
            <ul className="space-y-1.5 pl-1 text-sm leading-snug text-secondary">
              {step.checklist.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Circle aria-hidden="true" className="mt-1.5 h-2 w-2 shrink-0 fill-current text-muted-foreground" />
                  <span>
                    <InlineCodeText text={item} />
                  </span>
                </li>
              ))}
            </ul>
          )}

          {step.command && (
            <pre
              tabIndex={0}
              aria-label="Command"
              className="max-w-full overflow-x-auto rounded-xl border border-border-subtle bg-canvas p-3 font-mono text-xs leading-relaxed whitespace-pre text-foreground"
            >
              <code>{step.command}</code>
            </pre>
          )}

          {step.widget === 'weakest-domains' && renderWeakestDomains()}
          {step.widget === 'change-deadline' && renderChangeDeadline()}
          {step.widget === 'go-no-go' && renderGoNoGo()}

          {step.links && step.links.length > 0 && (
            <ul className="flex flex-wrap gap-x-4">
              {step.links.map((link) => (
                <li key={link.url}>
                  <a
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={QUIET_LINK}
                  >
                    <span>{link.label}</span>
                    <ExternalLink aria-hidden="true" className="h-3.5 w-3.5" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          )}

          {resolved?.note && (
            <p className="text-xs leading-relaxed text-muted-foreground">{resolved.note}</p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {resolved &&
              (resolved.href ? (
                <a
                  href={resolved.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${usePrimary ? PRIMARY_BUTTON : SECONDARY_BUTTON} w-full min-[400px]:w-auto min-[400px]:flex-1 sm:flex-none`}
                >
                  <span>{resolved.label}</span>
                  <ExternalLink aria-hidden="true" className="h-4 w-4" />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              ) : (
                <button
                  type="button"
                  disabled={resolved.disabled}
                  onClick={resolved.onClick}
                  className={`${usePrimary ? PRIMARY_BUTTON : SECONDARY_BUTTON} w-full min-[400px]:w-auto min-[400px]:flex-1 sm:flex-none`}
                >
                  <span>{resolved.label}</span>
                  {!resolved.disabled && <ArrowRight aria-hidden="true" className="h-4 w-4" />}
                </button>
              ))}

            {status.autoDone ? (
              <span className="inline-flex min-h-11 items-center gap-1.5 px-1 text-sm font-semibold text-success">
                <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                <span>Done</span>
              </span>
            ) : (
              <button
                type="button"
                aria-pressed={status.done}
                onClick={() => onToggleStepDone(step.id)}
                aria-label={`${status.done ? 'Mark not done' : 'Mark done'}: ${step.title}`}
                className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition-colors ${
                  status.done
                    ? 'border-success bg-surface-elevated text-success'
                    : 'border-border-subtle bg-canvas text-secondary hover:border-border-strong hover:text-foreground'
                }`}
              >
                {status.done ? (
                  <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <Circle aria-hidden="true" className="h-4 w-4" />
                )}
                <span>{status.done ? 'Done' : 'Mark done'}</span>
              </button>
            )}
          </div>
        </article>
      </li>
    );
  };

  /* ---------- Day strip ---------- */
  const renderDayStrip = () => (
    <div role="group" aria-label="Sprint days" className="grid grid-cols-7 gap-1">
      {Array.from({ length: 7 }, (_, index) => index + 1).map((dayNumber) => {
        const day = schedule.days.find(({ day: d }) => d === dayNumber);
        const date = new Date(schedule.examAt);
        date.setDate(date.getDate() + dayNumber - 7);
        if (!day) {
          return (
            <span
              key={dayNumber}
              aria-label={`Day ${dayNumber}, ${formatDayDate(date)}: merged into a later day`}
              role="img"
              className="flex min-h-14 flex-col items-center justify-center rounded-xl border border-dashed border-border-subtle text-xs text-muted-foreground"
            >
              <span aria-hidden="true" className="font-mono">D{dayNumber}</span>
              <span aria-hidden="true">–</span>
            </span>
          );
        }
        const { done, total } = dayProgress(day);
        const complete = total > 0 && done === total;
        const isToday = schedule.status === 'active' && schedule.todayDay === dayNumber;
        const isPast =
          schedule.status === 'over' ||
          (schedule.status === 'active' && schedule.todayDay !== null && dayNumber < schedule.todayDay);
        const isSelected = shownDay?.day === dayNumber;
        const stateLabel = complete
          ? 'all steps done'
          : `${done} of ${total} done`;
        return (
          <button
            key={dayNumber}
            type="button"
            aria-pressed={isSelected}
            aria-label={`Day ${dayNumber}${isToday ? ' (today)' : ''}, ${formatDayDate(day.date)}: ${day.theme}, ${stateLabel}`}
            onClick={() => setPreviewDay(dayNumber)}
            className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-xl border px-0.5 text-xs transition-colors ${
              isSelected
                ? 'border-accent bg-surface-elevated text-foreground'
                : isToday
                  ? 'border-accent/60 bg-surface text-foreground'
                  : 'border-border-subtle bg-surface text-secondary hover:border-border-strong hover:text-foreground'
            }`}
          >
            <span aria-hidden="true" className={`font-mono font-semibold ${isToday ? 'text-accent' : ''}`}>
              D{dayNumber}
            </span>
            <span aria-hidden="true" className="flex h-4 items-center">
              {complete ? (
                <CheckCircle2 className="h-4 w-4 text-success" />
              ) : isPast && done < total ? (
                <span className="font-mono text-xs text-accent">{total - done}</span>
              ) : (
                <span className="text-muted-foreground">{formatWeekday(day.date)}</span>
              )}
            </span>
            {isToday && (
              <span aria-hidden="true" className="absolute -bottom-px h-0.5 w-5 rounded-full bg-accent" />
            )}
          </button>
        );
      })}
    </div>
  );

  /* ---------- Render ---------- */
  const shownProgress = shownDay ? dayProgress(shownDay) : { done: 0, total: 0 };
  const firstOpenIndex = shownDay
    ? shownDay.steps.findIndex((step) => !statuses.get(step.id)?.done)
    : -1;
  const progressPct = shownProgress.total
    ? Math.round((shownProgress.done / shownProgress.total) * 100)
    : 0;

  return (
    <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
      <header className="pt-1">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold tracking-wide text-accent uppercase">
              {UI_COPY.activities.sprint.title}
            </p>
            <h1
              tabIndex={-1}
              className="mt-0.5 text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
            >
              {headerTitle}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-accent">
                <WifiOff aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Offline</span>
              </span>
            )}
            <button type="button" onClick={onOpenGuide} aria-label="How to use this app" className={ICON_BUTTON}>
              <CircleHelp aria-hidden="true" className="h-5 w-5" />
            </button>
            <button type="button" onClick={onOpenTips} aria-label="Exam tips" className={ICON_BUTTON}>
              <Lightbulb aria-hidden="true" className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onOpenBackup}
              aria-label="Backup and settings"
              className={ICON_BUTTON}
            >
              <Settings aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {swUpdateReady && !examDraft && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 border-y border-border-subtle py-2.5 text-sm text-secondary"
        >
          <span>A newer version of this guide is ready.</span>
          <button
            type="button"
            onClick={onApplySwUpdate}
            className="min-h-11 rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-xs font-semibold text-accent transition-colors hover:bg-surface-elevated"
          >
            Update now
          </button>
        </div>
      )}

      {renderLateStartBanner()}

      {/* First-time orientation */}
      {attemptCount === 0 && (
        <button
          type="button"
          onClick={onOpenGuide}
          className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-accent bg-surface p-4 text-left transition-colors hover:bg-surface-elevated"
        >
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-foreground">New here? Start with the 2-minute guide</span>
            <span className="block text-xs text-muted-foreground">
              How the daily checklist works, where everything lives, and the rules that keep your scores honest.
            </span>
          </span>
          <CircleHelp aria-hidden="true" className="h-5 w-5 shrink-0 text-accent" />
        </button>
      )}

      {/* Countdown */}
      <section
        aria-label="Exam countdown"
        className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-2xl border border-border-subtle bg-surface px-4 py-3"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Clock aria-hidden="true" className="h-5 w-5 shrink-0 text-accent" />
          <p className="min-w-0 text-sm leading-snug text-secondary">
            <span className="block font-semibold text-foreground">
              {schedule.status === 'over'
                ? 'Exam date passed'
                : schedule.msUntilExam <= 0
                  ? 'It’s exam time'
                  : `Exam in ${formatCountdown(schedule.msUntilExam)}`}
            </span>
            <span>{formatDateTime(schedule.examAt)}</span>
          </p>
        </div>
        <button type="button" onClick={onChangeDate} className={QUIET_LINK}>
          Change date
        </button>
      </section>

      {/* Active exam draft */}
      {examDraft && (
        <section
          aria-label="Exam in progress"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent bg-surface p-4"
        >
          <p className="min-w-0 text-sm text-secondary">
            <span className="block font-semibold text-foreground">
              {getExamTitle(examDraft)} in progress
            </span>
            <span className="font-mono">{formatTimer(draftRemainingMs)} left</span> — the clock keeps running.
          </p>
          <button type="button" onClick={onResumeExam} className={PRIMARY_BUTTON}>
            <Play aria-hidden="true" className="h-4 w-4 fill-current" />
            <span>Resume</span>
          </button>
        </section>
      )}

      {schedule.status === 'over' && (
        <section className="space-y-3 rounded-2xl border border-border-subtle bg-surface p-4">
          <p className="text-base leading-relaxed text-secondary">
            How did it go? If you are retaking, set a new exam date to start a
            fresh plan. Otherwise switch back to regular study.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button type="button" onClick={onChangeDate} className={`${PRIMARY_BUTTON} flex-1`}>
              Set a new exam date
            </button>
            <button type="button" onClick={onLeaveSprint} className={`${SECONDARY_BUTTON} flex-1`}>
              Switch to regular study
            </button>
          </div>
        </section>
      )}

      {schedule.status === 'upcoming' && (
        <p className="rounded-2xl border border-border-subtle bg-surface p-4 text-sm leading-relaxed text-secondary">
          Day 1 is{' '}
          <strong className="font-semibold text-foreground">
            {schedule.days[0] ? formatDayDate(schedule.days[0].date) : ''}
          </strong>
          . Until then, use Free study below. You can preview every day of the
          plan now.
        </p>
      )}

      {schedule.compressed && schedule.status !== 'over' && (
        <p className="flex items-start gap-2 rounded-2xl border border-border-subtle bg-surface p-4 text-sm leading-relaxed text-secondary">
          <CalendarDays aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
          <span>
            You started with {8 - schedule.startDay}{' '}
            {8 - schedule.startDay === 1 ? 'day' : 'days'} left, so the 7-day
            plan is squeezed into fewer days. Merged days keep only the
            must-do steps.
          </span>
        </p>
      )}

      {renderDayStrip()}

      {carryOver.length > 0 && !isPreviewingOtherDay && (
        <section
          aria-label="Unfinished steps from earlier days"
          className="space-y-2 rounded-2xl border border-border-subtle bg-surface p-4"
        >
          <p className="text-sm text-secondary">
            Still open from earlier days — fit them in if you can:
          </p>
          <div className="flex flex-wrap gap-2">
            {carryOver.map(({ day, left }) => (
              <button
                key={day.day}
                type="button"
                onClick={() => setPreviewDay(day.day)}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-surface-elevated px-3 py-2 text-sm font-semibold text-accent transition-colors hover:text-foreground"
              >
                Day {day.day}: {left} must-do {left === 1 ? 'step' : 'steps'}
              </button>
            ))}
          </div>
        </section>
      )}

      {shownDay && (
        <section aria-labelledby={`${headingId}-day`} className="space-y-3">
          {isPreviewingOtherDay && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border-strong bg-surface-elevated px-3.5 py-2">
              <p className="text-sm text-secondary">
                {schedule.status === 'active' && schedule.todayDay !== null && shownDay.day < schedule.todayDay
                  ? 'Looking back at an earlier day.'
                  : 'Previewing a later day.'}
              </p>
              <button type="button" onClick={() => setPreviewDay(homeDay)} className={QUIET_LINK}>
                {schedule.status === 'active' ? 'Back to today' : `Back to Day ${homeDay}`}
              </button>
            </div>
          )}

          <div>
            <h2 id={`${headingId}-day`} className="text-lg leading-snug font-semibold text-foreground">
              Day {shownDay.day} · {formatDayDate(shownDay.date)}
              {(isPreviewingOtherDay || schedule.status !== 'active') && (
                <span className="block text-base font-medium text-secondary">{shownDay.theme}</span>
              )}
            </h2>
            <p className="mt-0.5 text-sm leading-relaxed text-secondary">{shownDay.summary}</p>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-foreground">
                {shownProgress.done} of {shownProgress.total} done
              </span>
              <span className="text-xs text-muted-foreground">
                ~{formatMinutes(shownDay.steps.reduce((sum, step) => sum + step.minutes, 0))} total
              </span>
            </div>
            <div aria-hidden="true" className="mt-1.5 h-2 overflow-hidden rounded-full bg-surface-elevated">
              <div
                className={`h-full rounded-full ${progressPct === 100 ? 'bg-success' : 'bg-accent'}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {shownProgress.total > 0 && shownProgress.done === shownProgress.total && (
            <p role="status" className="flex items-center gap-2 text-sm font-semibold text-success">
              <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
              {shownDay.day === 7
                ? 'All set. Good luck on your exam!'
                : `Day ${shownDay.day} complete. Rest well — tomorrow builds on it.`}
            </p>
          )}

          <ol className="space-y-3">
            {shownDay.steps.map((step, index) => renderStep(step, index, index === firstOpenIndex))}
          </ol>

          {shownDay.day === 7 && (
            <p className="text-sm text-muted-foreground">
              No new mocks on exam day — a fresh score now only adds stress.
            </p>
          )}
        </section>
      )}

      {/* Secondary entry points */}
      <section className="space-y-2 border-t border-border-subtle pt-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="button"
            onClick={onOpenFreeStudy}
            className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface p-4 text-left transition-colors hover:border-border-strong"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">Free study</span>
              <span className="block text-xs text-muted-foreground">
                Lessons, daily practice and reviews — no daily cap.
              </span>
            </span>
            <ArrowRight aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
          </button>
          <button
            type="button"
            onClick={onOpenGuide}
            className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface p-4 text-left transition-colors hover:border-border-strong"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">How to use this app</span>
              <span className="block text-xs text-muted-foreground">
                Daily routine, where things live, five rules.
              </span>
            </span>
            <CircleHelp aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
          </button>
          <button
            type="button"
            onClick={onOpenTips}
            className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface p-4 text-left transition-colors hover:border-border-strong"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">Exam tips</span>
              <span className="block text-xs text-muted-foreground">
                Four habits that save points on test day.
              </span>
            </span>
            <Lightbulb aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
          </button>
        </div>
      </section>
    </div>
  );
}
