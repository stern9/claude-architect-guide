import { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Clock,
  HelpCircle,
  Play,
  Settings,
  WifiOff,
} from 'lucide-react';
import { TRAP_LABELS, type ExamDraft } from '../types/content';
import { UI_COPY } from '../copy';
import { getQuestionById } from '../data';
import type { ReadinessSummary, ReadinessTier } from '../engine/readiness';
import { formatTimer } from './formatters';

interface TodayViewProps {
  isOnline: boolean;
  dueCount: number;
  unseenCount: number;
  tasksWithQuestions: number;
  readiness: ReadinessSummary;
  examDraft: ExamDraft | null;
  starterHidden: boolean;
  swUpdateReady: boolean;
  onResumeExam: () => void;
  onHideStarter: () => void;
  onApplySwUpdate: () => void;
  onOpenGuide: () => void;
  onOpenProgress: () => void;
  onOpenBackup: () => void;
  onStartSmartQueue: () => void;
  onOpenReviewDrift: () => void;
  onOpenReviewTraps: () => void;
}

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

export function TodayView({
  isOnline,
  dueCount,
  unseenCount,
  tasksWithQuestions,
  readiness,
  examDraft,
  starterHidden,
  swUpdateReady,
  onResumeExam,
  onHideStarter,
  onApplySwUpdate,
  onOpenGuide,
  onOpenProgress,
  onOpenBackup,
  onStartSmartQueue,
  onOpenReviewDrift,
  onOpenReviewTraps,
}: TodayViewProps) {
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

  return (
    <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
      {/* Calm Header */}
      <header className="pt-1">
        <div className="flex items-center justify-between gap-2">
          <h1
            tabIndex={-1}
            className="min-w-0 flex-1 text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
          >
            {UI_COPY.tabs.today.heading}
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
          {UI_COPY.tabs.today.guidance}
        </p>
      </header>

      {/* Safe Update Ready Banner (never auto-reloads mid-session) */}
      {swUpdateReady && (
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

      {/* Resume Exam Prompt when examDraft exists */}
      {examDraft && (
        <section
          aria-label="Resume active exam"
          className="space-y-3 rounded-2xl border border-accent bg-surface p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wide text-accent uppercase">
              {examDraft.mode === 'checkpoint'
                ? 'Cold Checkpoint in progress'
                : 'Exam Simulation in progress'}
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

          <button
            type="button"
            onClick={onResumeExam}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-accent-foreground transition-colors hover:brightness-105"
          >
            <Play aria-hidden="true" className="h-4 w-4 fill-current" />
            <span>Resume Exam</span>
          </button>
        </section>
      )}

      {/* Collapsible Starter Card */}
      {!starterHidden && (
        <details open className="group border-y border-border-subtle py-2.5">
          <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-semibold text-foreground hover:text-accent">
            <span>How this guide works</span>
            <ChevronDown
              aria-hidden="true"
              className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
            />
          </summary>

          <div className="mt-2 space-y-2 pb-1">
            <ul className="space-y-1.5 text-sm leading-snug text-secondary">
              {UI_COPY.guideSteps.map((step) => (
                <li key={step.tab}>
                  <strong className="font-semibold text-foreground">
                    {step.tab}:
                  </strong>{' '}
                  {step.summary}
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={onHideStarter}
              className="inline-flex min-h-11 items-center text-xs font-semibold text-accent underline underline-offset-4 transition-colors hover:text-foreground"
            >
              Got it, hide
            </button>
          </div>
        </details>
      )}

      {/* Primary CTA Card */}
      <section className="rounded-2xl border border-border-subtle bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold tracking-wide text-accent uppercase">
            Daily Practice
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            {dueCount} due · {unseenCount} new
          </span>
        </div>

        <p className="mt-2 text-base leading-relaxed text-secondary">
          {UI_COPY.activities.dailyMix.guidance}
        </p>

        <button
          type="button"
          onClick={onStartSmartQueue}
          className="mt-3.5 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105"
        >
          <Play aria-hidden="true" className="h-4 w-4 fill-current" />
          <span>{UI_COPY.activities.dailyMix.title}</span>
        </button>
      </section>

      {/* Flat Progress Summary (with Readiness Tier Badge) + Worth Reviewing Rows */}
      <div className="divide-y divide-border-subtle border-y border-border-subtle">
        <button
          type="button"
          onClick={onOpenProgress}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-surface/60"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold text-foreground">
                Exam Readiness
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tierBadge.badgeClass}`}
              >
                {tierBadge.label}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Recent first-try{' '}
              <span className="font-mono font-semibold text-foreground">
                {readiness.last50FirstExposures.correct}/
                {readiness.last50FirstExposures.count}
              </span>{' '}
              · Topics practiced ({readiness.coveredTasks}/{tasksWithQuestions})
              · Lessons read ({readiness.completedBriefCount}/30)
            </p>
          </div>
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
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-accent">Worth reviewing</p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">
                {TRAP_LABELS[topMiss.trap].label}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Caught you {topMiss.count}× — see how to spot it early
              </p>
            </div>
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
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-accent">Worth reviewing</p>
              <p className="mt-0.5 text-sm font-semibold text-foreground">
                {UI_COPY.activities.reviewDrift.title}
              </p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {UI_COPY.activities.reviewDrift.guidance}
              </p>
            </div>
            <ChevronRight
              aria-hidden="true"
              className="h-5 w-5 shrink-0 text-muted-foreground"
            />
          </button>
        )}
      </div>
    </div>
  );
}
