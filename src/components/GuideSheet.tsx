import { ArrowLeft, ChevronRight } from 'lucide-react';
import { UI_COPY } from '../copy';
import type { AppTab } from './BottomNav';

interface GuideSheetProps {
  starterHidden: boolean;
  onShowStarter: () => void;
  onClose: () => void;
  onNavigateTab: (tab: AppTab) => void;
}

const STEP_TAB_MAP: Record<(typeof UI_COPY.guideSteps)[number]['tab'], AppTab> = {
  Learn: 'learn',
  Today: 'today',
  Review: 'review',
  Practice: 'practice',
};

export function GuideSheet({
  starterHidden,
  onShowStarter,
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
            Built for steady 5-minute mobile sessions and deeper scenario
            reviews before sitting for CCAR-F.
          </p>
        </div>

        <section className="py-5">
          <h2 className="text-base font-semibold text-foreground">
            Four-step study loop
          </h2>
          <ol className="mt-3 divide-y divide-border-subtle border-y border-border-subtle">
            {UI_COPY.guideSteps.map((step, index) => {
              const targetTab = STEP_TAB_MAP[step.tab];
              return (
                <li key={step.tab}>
                  <button
                    type="button"
                    onClick={() => onNavigateTab(targetTab)}
                    className="flex min-h-14 w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-surface/60"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">
                        <span className="font-mono text-accent">
                          {index + 1}.
                        </span>{' '}
                        {step.tab}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-secondary">
                        {step.summary}
                      </p>
                    </div>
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
            Automatic spaced repetition
          </h2>
          <p className="text-base leading-relaxed text-secondary">
            Every question you check automatically schedules its topic for
            future review. Missed questions come back next session; correct
            answers space out over days. If you got an answer right by guessing,
            tap <strong className="text-foreground">I guessed</strong> to bring
            it back sooner.
          </p>
        </section>

        <section className="space-y-3 py-5">
          <h2 className="text-base font-semibold text-foreground">
            Offline progress &amp; backups
          </h2>
          <p className="text-base leading-relaxed text-secondary">
            Progress is saved locally on your device. Use the settings button on
            Today anytime to export a JSON backup when moving between your phone
            and laptop.
          </p>

          {starterHidden && (
            <button
              type="button"
              onClick={() => {
                onShowStarter();
                onClose();
              }}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-surface-elevated"
            >
              Show starter card on Today again
            </button>
          )}
        </section>
      </div>
    </div>
  );
}
