import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Clock,
  HelpCircle,
  Play,
  Settings,
  WifiOff,
} from 'lucide-react';
import {
  DOMAINS,
  TRAP_LABELS,
  type ExamDraft,
} from '../types/content';
import { UI_COPY, formatAppointment } from '../copy';
import { getQuestionById } from '../data';
import type { ReadinessSummary, ReadinessTier } from '../engine/readiness';
import type {
  NextAppointment,
  TodayHeroAction,
  TodayHeroRecommendation,
  TodayMomentum,
  TopicMasteryState,
  TopicMasterySummary,
} from '../engine/studyPath';
import { formatTimer, getExamTitle } from './formatters';

interface TodayViewProps {
  isOnline: boolean;
  attemptCount: number;
  readiness: ReadinessSummary;
  examDraft: ExamDraft | null;
  swUpdateReady: boolean;
  hero: TodayHeroRecommendation;
  momentum: TodayMomentum;
  mastery: TopicMasterySummary;
  nextAppointment: NextAppointment;
  onHeroAction: (action: TodayHeroAction) => void;
  onResumeExam: () => void;
  onApplySwUpdate: () => void;
  onOpenGuide: () => void;
  onOpenProgress: () => void;
  onOpenBackup: () => void;
  onOpenReviewDrift: () => void;
  onOpenReviewTraps: () => void;
  /** Set while a 7-Day Sprint is active: this view is its "Free study" mode. */
  onBackToSprint?: () => void;
  /** Shown when the learner is not on a sprint, to set an exam date later. */
  onOpenSprintSetup?: () => void;
}

const PRIMARY_BUTTON =
  'flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105';
const QUIET_LINK =
  'inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-accent underline-offset-4 transition-colors hover:text-foreground hover:underline';

const PIP_CLASS: Record<TopicMasteryState, string> = {
  unread: 'border-border-strong',
  read: 'border-accent bg-canvas',
  practiced: 'border-accent bg-accent/45',
  retained: 'border-success bg-success',
};

const STAGE_PATH = [
  'Cover 30 topics',
  'Exam Simulation',
  'Cold Checkpoint · one time, save for last',
] as const;

function getReadinessTierBadge(tier: ReadinessTier): {
  label: 'Ready (cold)' | 'Ready (retained)' | 'Building';
  badgeClass: string;
} {
  switch (tier) {
    case 'ready-cold':
      return {
        label: 'Ready (cold)',
        badgeClass: 'border-success bg-surface-elevated text-success',
      };
    case 'ready-retained':
      return {
        label: 'Ready (retained)',
        badgeClass: 'border-success bg-surface-elevated text-success',
      };
    case 'building':
      return {
        label: 'Building',
        badgeClass: 'border-border-strong bg-surface-elevated text-secondary',
      };
  }
}

function plural(count: number, one: string, many = `${one}s`): string {
  return `${count} ${count === 1 ? one : many}`;
}

function primaryButtonLabel(action: TodayHeroAction): string {
  switch (action.kind) {
    case 'next-lesson':
      return `Read ${action.label}`;
    case 'due-reviews':
      return `Review ${plural(action.questionCount, 'due topic')}`;
    case 'uncovered-topics':
      return `Practice ${plural(Math.min(5, action.questionCount), 'new topic')}`;
    case 'simulation':
      return 'Start Exam Simulation';
    case 'checkpoint':
      return 'Take the Cold Checkpoint';
    default:
      return action.label;
  }
}

function secondaryLinkLabel(action: TodayHeroAction, heroKind: string): string {
  if (action.kind === 'next-lesson') {
    return heroKind === 'goal-met'
      ? `One more lesson: ${action.label}`
      : `Next unread: ${action.label}`;
  }
  if (action.kind === 'simulation') return 'Or start the Exam Simulation';
  return action.label;
}

function heroCopy(hero: TodayHeroRecommendation): {
  kicker: string;
  heading: string;
  body: string;
} {
  const action = hero.primary;
  if (!action) return { kicker: '', heading: hero.title, body: '' };
  switch (action.kind) {
    case 'next-lesson':
      return {
        kicker: 'Next lesson',
        heading: `${action.label} · ${action.title}`,
        body:
          action.lessonCheckCount > 0
            ? `Read the 60-second rule, then check yourself with ${plural(action.lessonCheckCount, 'quick question')}.`
            : 'Read the 60-second rule and mark it read when you are done.',
      };
    case 'due-reviews':
      return {
        kicker: 'Reviews due',
        heading: `${plural(action.questionCount, 'topic')} ready for review`,
        body: 'A quick review now keeps these topics from fading.',
      };
    case 'uncovered-topics':
      return {
        kicker: 'Almost covered',
        heading: `${plural(action.taskIds.length, 'topic')} still need a first question`,
        body: 'Every lesson is read. Answer one question on each remaining topic.',
      };
    case 'simulation':
      return {
        kicker: 'Stage 2',
        heading: 'Every topic is covered',
        body: 'Try the full Exam Simulation: 60 questions in 120 minutes. Aim for 51 or more.',
      };
    case 'checkpoint':
      return {
        kicker: 'Stage 3',
        heading: 'Ready for the Cold Checkpoint',
        body: 'One time only: 30 unseen questions in 60 minutes. Take it when you can focus.',
      };
    default:
      return {
        kicker: 'Daily practice',
        heading: "Today's 5 questions",
        body: UI_COPY.activities.dailyMix.guidance,
      };
  }
}

export function TodayView({
  isOnline,
  attemptCount,
  readiness,
  examDraft,
  swUpdateReady,
  hero,
  momentum,
  mastery,
  nextAppointment,
  onHeroAction,
  onResumeExam,
  onApplySwUpdate,
  onOpenGuide,
  onOpenProgress,
  onOpenBackup,
  onOpenReviewDrift,
  onOpenReviewTraps,
  onBackToSprint,
  onOpenSprintSetup,
}: TodayViewProps) {
  const inSprintFreeStudy = Boolean(onBackToSprint);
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

  const hasAttempts = attemptCount > 0;
  const tierBadge = getReadinessTierBadge(readiness.readinessTier);
  const topMiss = readiness.missFingerprint[0];

  const draftAnsweredCount = examDraft
    ? examDraft.questionIds.filter((id) => {
        const q = getQuestionById(id);
        return Boolean(q && (examDraft.answers[id]?.length ?? 0) === q.selectCount);
      }).length
    : 0;
  const draftRemainingMs = examDraft
    ? Math.max(0, Date.parse(examDraft.deadlineAt) - nowMs)
    : 0;

  const masteryLabel = `Topic map: ${mastery.counts.read} read, ${mastery.counts.practiced} practiced, ${mastery.counts.retained} retained, ${mastery.counts.unread} not started, of ${
    mastery.counts.read + mastery.counts.practiced + mastery.counts.retained + mastery.counts.unread
  } topics.`;

  const renderSecondary = (action: TodayHeroAction | null) =>
    action ? (
      <button
        type="button"
        onClick={() => onHeroAction(action)}
        className={`${QUIET_LINK} mt-1`}
      >
        <span>{secondaryLinkLabel(action, hero.kind)}</span>
        <span aria-hidden="true">›</span>
      </button>
    ) : null;

  const renderHero = () => {
    if (hero.kind === 'resume-exam') {
      if (!examDraft) return null;
      return (
        <section
          aria-label="Resume active exam"
          className="space-y-3 rounded-2xl border border-accent bg-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wide text-accent uppercase">
              {getExamTitle(examDraft)} in progress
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
            answered. Resume where you left off before the deadline expires.
          </p>

          <button type="button" onClick={onResumeExam} className={PRIMARY_BUTTON}>
            <Play aria-hidden="true" className="h-4 w-4 fill-current" />
            <span>Resume Exam</span>
          </button>
        </section>
      );
    }

    if (hero.kind === 'day-1') {
      const lesson = hero.primary;
      const checkCount =
        lesson.kind === 'next-lesson' ? lesson.lessonCheckCount : 0;
      const lessonId = lesson.kind === 'next-lesson' ? lesson.taskId : '1.1';
      return (
        <section
          aria-labelledby="today-start-here"
          className="space-y-3 rounded-2xl border border-border-subtle bg-surface p-4"
        >
          <div>
            <p className="text-xs font-semibold tracking-wide text-accent uppercase">
              Start here
            </p>
            <h2
              id="today-start-here"
              className="mt-1 text-lg leading-snug font-semibold text-foreground"
            >
              Lesson {lessonId}
              {lesson.kind === 'next-lesson' ? ` · ${lesson.title}` : ''}
            </h2>
            <p className="mt-1 text-base leading-relaxed text-secondary">
              {checkCount > 0
                ? `Read the 60-second rule, then try ${plural(checkCount, 'quick question')}.`
                : 'Read the 60-second rule, then mark it read.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onHeroAction(lesson)}
            className={PRIMARY_BUTTON}
          >
            <Play aria-hidden="true" className="h-4 w-4 fill-current" />
            <span>Start Lesson {lessonId}</span>
          </button>

          {hero.secondary && (
            <button
              type="button"
              onClick={() => onHeroAction(hero.secondary!)}
              className="flex min-h-11 w-full items-center justify-center text-center text-sm font-medium text-secondary underline-offset-4 transition-colors hover:text-foreground hover:underline"
            >
              Already know Claude Code? Take 5 diagnostic questions
            </button>
          )}

          <ol
            aria-label="Study path"
            className="space-y-1.5 border-t border-border-subtle pt-3 text-sm"
          >
            {STAGE_PATH.map((stage, index) => (
              <li
                key={stage}
                aria-current={index === 0 ? 'step' : undefined}
                className={`flex items-baseline gap-2 ${
                  index === 0 ? 'font-semibold text-foreground' : 'text-muted-foreground'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`font-mono text-xs ${index === 0 ? 'text-accent' : ''}`}
                >
                  {index + 1}.
                </span>
                <span>{stage}</span>
              </li>
            ))}
          </ol>

          <button type="button" onClick={onOpenGuide} className={QUIET_LINK}>
            How this works ›
          </button>
        </section>
      );
    }

    if (hero.kind === 'goal-met') {
      const appointment = formatAppointment(nextAppointment);
      return (
        <section
          aria-labelledby="today-goal-met"
          className="space-y-2 rounded-2xl border border-border-subtle bg-surface p-4"
        >
          <h2
            id="today-goal-met"
            className="text-lg font-semibold text-success"
          >
            Done for today ✓
          </h2>
          <p className="text-base leading-relaxed text-secondary">
            {appointment ?? 'All caught up — no reviews scheduled yet'}
          </p>
          {renderSecondary(hero.secondary)}
        </section>
      );
    }

    const copy = heroCopy(hero);
    return (
      <section
        aria-labelledby="today-hero"
        className="space-y-3 rounded-2xl border border-border-subtle bg-surface p-4"
      >
        <div>
          <p className="text-xs font-semibold tracking-wide text-accent uppercase">
            {copy.kicker}
          </p>
          <h2
            id="today-hero"
            className="mt-1 text-lg leading-snug font-semibold text-foreground"
          >
            {copy.heading}
          </h2>
          <p className="mt-1 text-base leading-relaxed text-secondary">
            {copy.body}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onHeroAction(hero.primary)}
          className={PRIMARY_BUTTON}
        >
          <Play aria-hidden="true" className="h-4 w-4 fill-current" />
          <span>{primaryButtonLabel(hero.primary)}</span>
        </button>

        {renderSecondary(hero.secondary)}
      </section>
    );
  };

  return (
    <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
      {onBackToSprint && (
        <button
          type="button"
          onClick={onBackToSprint}
          className="mt-1 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          <span>Back to my 7-day plan</span>
        </button>
      )}

      {/* Calm Header */}
      <header className="pt-1">
        <div className="flex items-center justify-between gap-2">
          <h1
            tabIndex={-1}
            className="min-w-0 flex-1 text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
          >
            {inSprintFreeStudy ? 'Free study' : UI_COPY.tabs.today.heading}
          </h1>

          <div className="flex shrink-0 items-center gap-1.5">
            {!isOnline && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-surface px-2.5 py-1 text-xs font-medium text-accent">
                <WifiOff aria-hidden="true" className="h-3.5 w-3.5" />
                <span>Offline</span>
              </span>
            )}

            <button
              type="button"
              onClick={onOpenGuide}
              aria-label="How this guide works"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-surface text-secondary transition-colors hover:border-border-strong hover:text-foreground"
            >
              <HelpCircle aria-hidden="true" className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={onOpenBackup}
              aria-label="Backup and storage settings"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-border-subtle bg-surface text-secondary transition-colors hover:border-border-strong hover:text-foreground"
            >
              <Settings aria-hidden="true" className="h-5 w-5" />
            </button>
          </div>
        </div>

        <p className="mt-1 text-sm leading-snug text-muted-foreground">
          {inSprintFreeStudy
            ? 'Extra lessons, practice, and reviews on top of your plan. No daily cap here.'
            : UI_COPY.tabs.today.guidance}
        </p>
      </header>

      {/* Safe Update Banner — hidden during an exam so a reload can never break a draft */}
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

      {/* Quiet Momentum Line (multi-week framing; hidden during a sprint) */}
      {hasAttempts && !inSprintFreeStudy && (
        <p
          className={`text-sm font-medium ${
            momentum.goalMet && hero.kind !== 'goal-met'
              ? 'text-success'
              : 'text-secondary'
          }`}
        >
          {hero.kind === 'goal-met' ? (
            <>Studied {momentum.activeDaysLast7} of last 7 days</>
          ) : momentum.goalMet ? (
            <>
              Today&apos;s goal met ✓ · Studied {momentum.activeDaysLast7} of last
              7 days
            </>
          ) : (
            <>
              Today:{' '}
              <span className="font-mono font-semibold text-foreground">
                {Math.min(momentum.todayAnswered, momentum.dailyGoal)}/
                {momentum.dailyGoal}
              </span>{' '}
              · Studied {momentum.activeDaysLast7} of last 7 days
            </>
          )}
        </p>
      )}

      {renderHero()}

      {/* Readiness + Mastery Map + Worth Reviewing (only once there is evidence) */}
      {hasAttempts && (
        <div className="divide-y divide-border-subtle border-y border-border-subtle">
          <button
            type="button"
            onClick={onOpenProgress}
            className="flex min-h-14 w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-surface/60"
          >
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground">
                  Exam Readiness
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tierBadge.badgeClass}`}
                >
                  {tierBadge.label}
                </span>
              </span>

              <span
                role="img"
                aria-label={masteryLabel}
                className="mt-2.5 block space-y-1.5"
              >
                {mastery.domains.map((domain) => {
                  const meta = DOMAINS.find((d) => d.id === domain.domainId);
                  return (
                    <span
                      key={domain.domainId}
                      className="flex items-center gap-2"
                    >
                      <span
                        aria-hidden="true"
                        className="w-6 shrink-0 font-mono text-xs text-muted-foreground"
                      >
                        D{meta?.number ?? ''}
                      </span>
                      <span aria-hidden="true" className="flex flex-wrap gap-1">
                        {domain.tasks.map((task) => (
                          <span
                            key={task.taskId}
                            className={`h-3 w-3 rounded-[3px] border ${PIP_CLASS[task.state]}`}
                          />
                        ))}
                      </span>
                    </span>
                  );
                })}
              </span>

              <span className="mt-2 block text-xs leading-relaxed text-muted-foreground">
                <span className="font-mono font-semibold text-foreground">
                  {readiness.completedBriefCount}
                </span>{' '}
                read ·{' '}
                <span className="font-mono font-semibold text-foreground">
                  {mastery.counts.practiced + mastery.counts.retained}
                </span>{' '}
                practiced ·{' '}
                <span className="font-mono font-semibold text-foreground">
                  {mastery.counts.retained}
                </span>{' '}
                retained
              </span>
            </span>
            <ChevronRight
              aria-hidden="true"
              className="h-5 w-5 shrink-0 text-muted-foreground"
            />
          </button>

          {topMiss ? (
            <button
              type="button"
              onClick={onOpenReviewTraps}
              className="flex min-h-14 w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-surface/60"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-accent">
                  Worth reviewing
                </span>
                <span className="mt-0.5 block text-sm font-semibold text-foreground">
                  {TRAP_LABELS[topMiss.trap].label}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  Caught you {topMiss.count}× — see how to spot it early
                </span>
              </span>
              <ChevronRight
                aria-hidden="true"
                className="h-5 w-5 shrink-0 text-muted-foreground"
              />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenReviewDrift}
              className="flex min-h-14 w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-surface/60"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-accent">
                  Worth reviewing
                </span>
                <span className="mt-0.5 block text-sm font-semibold text-foreground">
                  {UI_COPY.activities.reviewDrift.title}
                </span>
                <span className="mt-0.5 block text-xs text-muted-foreground">
                  {UI_COPY.activities.reviewDrift.guidance}
                </span>
              </span>
              <ChevronRight
                aria-hidden="true"
                className="h-5 w-5 shrink-0 text-muted-foreground"
              />
            </button>
          )}
        </div>
      )}

      {onOpenSprintSetup && (
        <button
          type="button"
          onClick={onOpenSprintSetup}
          className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface p-4 text-left transition-colors hover:border-border-strong"
        >
          <span className="flex min-w-0 items-start gap-3">
            <CalendarDays aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-accent" />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                Exam in a week or less?
              </span>
              <span className="block text-xs text-muted-foreground">
                Set your exam date for a day-by-day 7-Day Sprint plan.
              </span>
            </span>
          </span>
          <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
        </button>
      )}
    </div>
  );
}
