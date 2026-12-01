import {
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Play,
  Settings,
  WifiOff,
} from 'lucide-react';
import { TRAP_LABELS } from '../types/content';
import { UI_COPY } from '../copy';
import type { ReadinessSummary } from '../engine/readiness';

interface TodayViewProps {
  isOnline: boolean;
  dueCount: number;
  unseenCount: number;
  tasksWithQuestions: number;
  readiness: ReadinessSummary;
  starterHidden: boolean;
  swUpdateReady: boolean;
  onHideStarter: () => void;
  onApplySwUpdate: () => void;
  onOpenGuide: () => void;
  onOpenProgress: () => void;
  onOpenBackup: () => void;
  onStartSmartQueue: () => void;
  onOpenReviewDrift: () => void;
  onOpenReviewTraps: () => void;
}

export function TodayView({
  isOnline,
  dueCount,
  unseenCount,
  tasksWithQuestions,
  readiness,
  starterHidden,
  swUpdateReady,
  onHideStarter,
  onApplySwUpdate,
  onOpenGuide,
  onOpenProgress,
  onOpenBackup,
  onStartSmartQueue,
  onOpenReviewDrift,
  onOpenReviewTraps,
}: TodayViewProps) {
  const firstTryScore =
    readiness.unseenAttemptCount > 0
      ? `${Math.round(readiness.unseenAccuracy * 100)}%`
      : '—';

  const topMiss = readiness.missFingerprint[0];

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

      {/* Flat Progress Summary + Worth Reviewing Rows */}
      <div className="divide-y divide-border-subtle border-y border-border-subtle">
        <button
          type="button"
          onClick={onOpenProgress}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-surface/60"
        >
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">
              Your progress
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              First-try score{' '}
              <span className="font-mono font-semibold text-foreground">
                {firstTryScore}
              </span>{' '}
              · Lessons read ({readiness.completedBriefCount}/30) · Topics
              practiced ({readiness.coveredTasks}/{tasksWithQuestions})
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
