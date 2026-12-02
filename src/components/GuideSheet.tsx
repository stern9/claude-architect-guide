import { ArrowLeft, ChevronRight } from 'lucide-react';
import { UI_COPY } from '../copy';
import type { AppTab } from './BottomNav';

interface GuideSheetProps {
  currentStage: 1 | 2 | 3;
  onClose: () => void;
  onNavigateTab: (tab: AppTab) => void;
}

const STEP_TAB_MAP: Record<(typeof UI_COPY.guideSteps)[number]['tab'], AppTab> = {
  Learn: 'learn',
  Practice: 'practice',
};

export function GuideSheet({
  currentStage,
  onClose,
  onNavigateTab,
}: GuideSheetProps) {
  return (
    <div className="min-h-dvh bg-canvas pb-nav-clearance">
      <div className="sticky top-0 z-20 border-b border-border-subtle bg-canvas px-4 pt-safe pb-2.5">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
        >
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          <span>Back</span>
        </button>
      </div>

      <div className="mx-auto max-w-prose divide-y divide-border-subtle px-4">
        <div className="py-5">
          <h1
            tabIndex={-1}
            className="text-2xl font-bold tracking-tight text-foreground outline-none"
          >
            How this guide works
          </h1>
          <p className="mt-1.5 text-base leading-relaxed text-secondary">
            Three stages, one at a time. Today always shows the single next
            step, so you never have to plan your study.
          </p>
        </div>

        <section className="py-5">
          <h2 className="text-base font-semibold text-foreground">
            Your study path
          </h2>
          <ol className="mt-3 divide-y divide-border-subtle border-y border-border-subtle">
            {UI_COPY.guideSteps.map((step) => {
              const isCurrent = step.stage === currentStage;
              const isDone = step.stage < currentStage;
              return (
                <li
                  key={step.stage}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  <button
                    type="button"
                    onClick={() => onNavigateTab(STEP_TAB_MAP[step.tab])}
                    className="flex min-h-14 w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-surface/60"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">
                          <span
                            className={`font-mono ${isDone ? 'text-success' : 'text-accent'}`}
                          >
                            {isDone ? '✓' : `${step.stage}.`}
                          </span>{' '}
                          {step.title}
                        </span>
                        {isCurrent && (
                          <span className="inline-flex items-center rounded-full border border-accent px-2 py-0.5 text-xs font-semibold text-accent">
                            You are here
                          </span>
                        )}
                      </span>
                      <span className="mt-1 block text-sm leading-relaxed text-secondary">
                        {step.summary}
                      </span>
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="h-5 w-5 shrink-0 text-muted-foreground"
                    />
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        <section className="space-y-3 py-5">
          <h2 className="text-base font-semibold text-foreground">
            Reviews come back on their own
          </h2>
          <p className="text-base leading-relaxed text-secondary">
            Every answer schedules its topic for a future review. Misses come
            back soon; topics you know space out over days. If you got one
            right by guessing, tap{' '}
            <strong className="text-foreground">I guessed</strong> so it
            returns sooner. Today lists what is due.
          </p>
        </section>

        <section className="space-y-3 py-5">
          <h2 className="text-base font-semibold text-foreground">
            Works offline &amp; backups
          </h2>
          <p className="text-base leading-relaxed text-secondary">
            Progress stays on this device and the guide works without a
            connection. Use the settings button on Today to export a backup
            file before switching between your phone and laptop.
          </p>
        </section>
      </div>
    </div>
  );
}
