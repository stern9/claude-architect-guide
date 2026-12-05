import { ArrowLeft, ChevronRight } from 'lucide-react';
import { UI_COPY } from '../copy';
import { EXAM_TIPS } from '../data/sprint-plan';

interface ExamTipsSheetProps {
  onClose: () => void;
  onOpenDriftCards: () => void;
  onOpenFactSheet: () => void;
}

export function ExamTipsSheet({ onClose, onOpenDriftCards, onOpenFactSheet }: ExamTipsSheetProps) {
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

      <div className="mx-auto max-w-prose space-y-5 px-4 pt-5">
        <header>
          <h1
            tabIndex={-1}
            className="text-2xl font-bold tracking-tight text-foreground outline-none"
          >
            {UI_COPY.activities.examTips.title}
          </h1>
          <p className="mt-1.5 text-base leading-relaxed text-secondary">
            {UI_COPY.activities.examTips.guidance}
          </p>
        </header>

        <ol className="space-y-3">
          {EXAM_TIPS.map((tip, index) => (
            <li
              key={tip.title}
              className="flex gap-3 rounded-2xl border border-border-subtle bg-surface p-4"
            >
              <span
                aria-hidden="true"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-accent font-mono text-sm font-bold text-accent"
              >
                {index + 1}
              </span>
              <div className="min-w-0">
                <h2 className="text-base leading-snug font-semibold text-foreground">
                  {tip.title}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-secondary">{tip.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="divide-y divide-border-subtle border-y border-border-subtle">
          <button
            type="button"
            onClick={onOpenDriftCards}
            className="flex min-h-14 w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-surface/60"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                {UI_COPY.activities.reviewDrift.title}
              </span>
              <span className="block text-xs text-muted-foreground">
                {UI_COPY.activities.reviewDrift.guidance}
              </span>
            </span>
            <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
          </button>
          <button
            type="button"
            onClick={onOpenFactSheet}
            className="flex min-h-14 w-full items-center justify-between gap-3 py-3.5 text-left transition-colors hover:bg-surface/60"
          >
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-foreground">
                {UI_COPY.activities.reviewFacts.title}
              </span>
              <span className="block text-xs text-muted-foreground">
                {UI_COPY.activities.reviewFacts.guidance}
              </span>
            </span>
            <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
          </button>
        </div>
      </div>
    </div>
  );
}
