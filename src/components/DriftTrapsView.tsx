import { useRef, type KeyboardEvent } from 'react';
import { ArrowRight } from 'lucide-react';
import {
  TRAP_LABELS,
  type DomainId,
  type QuestionItem,
  type TrapCategory,
} from '../types/content';
import { UI_COPY } from '../copy';
import { DRIFT_CARDS } from '../data';
import type { MissFingerprintEntry } from '../engine/readiness';
import { CitationList } from './CitationList';
import { FactSheetView } from './FactSheetView';
import { InlineCodeText } from './InlineCodeText';

export type ReviewSubTab = 'drift' | 'traps' | 'facts';

interface DriftTrapsViewProps {
  subTab: ReviewSubTab;
  onSubTabChange: (subTab: ReviewSubTab) => void;
  practiceQuestions: QuestionItem[];
  missFingerprint: MissFingerprintEntry[];
  onOpenTaskId: (taskId: string) => void;
  onDrillTrap: (trap: TrapCategory) => void;
  factDomainFilter: DomainId[];
  onFactDomainFilterChange: (next: DomainId[]) => void;
}

const ALL_TRAP_KEYS = Object.keys(TRAP_LABELS) as TrapCategory[];

function parseTaskId(taskId: string | undefined): [number, number] {
  if (!taskId) return [Number.POSITIVE_INFINITY, Number.POSITIVE_INFINITY];
  const [domainRaw, taskRaw] = taskId.split('.');
  const domain = Number(domainRaw);
  const task = Number(taskRaw);
  return [
    Number.isFinite(domain) ? domain : Number.POSITIVE_INFINITY,
    Number.isFinite(task) ? task : Number.POSITIVE_INFINITY,
  ];
}

const ORDERED_DRIFT_CARDS = [...DRIFT_CARDS].sort((a, b) => {
  const [domainA, taskA] = parseTaskId(a.taskIds[0]);
  const [domainB, taskB] = parseTaskId(b.taskIds[0]);
  if (domainA !== domainB) return domainA - domainB;
  return taskA - taskB;
});

const REVIEW_TABS: readonly { id: ReviewSubTab; label: string }[] = [
  { id: 'drift', label: 'Exam vs. Live Docs' },
  { id: 'traps', label: 'Mistake Patterns' },
  { id: 'facts', label: 'Fact sheet' },
];

export function DriftTrapsView({
  subTab,
  onSubTabChange,
  practiceQuestions,
  missFingerprint,
  onOpenTaskId,
  onDrillTrap,
  factDomainFilter,
  onFactDomainFilterChange,
}: DriftTrapsViewProps) {
  const tabRefs = useRef<Record<ReviewSubTab, HTMLButtonElement | null>>({
    drift: null,
    traps: null,
    facts: null,
  });

  const fingerprintByTrap = new Map<TrapCategory, MissFingerprintEntry>(
    missFingerprint.map((entry) => [entry.trap, entry]),
  );

  const orderedTraps = [...ALL_TRAP_KEYS].sort((a, b) => {
    const countA = fingerprintByTrap.get(a)?.count ?? 0;
    const countB = fingerprintByTrap.get(b)?.count ?? 0;
    return countB - countA;
  });

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIdx: number,
  ) => {
    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIdx = (currentIdx + 1) % REVIEW_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIdx = (currentIdx - 1 + REVIEW_TABS.length) % REVIEW_TABS.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = REVIEW_TABS.length - 1;
    }
    if (nextIdx !== null) {
      event.preventDefault();
      const nextTab = REVIEW_TABS[nextIdx];
      onSubTabChange(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  };

  return (
    <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
      <header className="pt-1">
        <h1
          tabIndex={-1}
          className="text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
        >
          {UI_COPY.tabs.review.heading}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {UI_COPY.tabs.review.guidance}
        </p>
      </header>

      {/* Accessible 2-Segment Switcher */}
      <div
        role="tablist"
        aria-label="Review sections"
        className="flex border-b border-border-subtle"
      >
        {REVIEW_TABS.map((tab, idx) => {
          const isSelected = subTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              id={`review-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSubTabChange(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`relative min-h-12 flex-1 px-1.5 py-2.5 text-center text-sm leading-tight font-medium transition-colors ${
                isSelected
                  ? 'text-accent'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 border-b-2 border-accent"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* PANEL 1: EXAM VS. LIVE DOCS */}
      {subTab === 'drift' && (
        <div
          role="tabpanel"
          aria-labelledby="review-tab-drift"
          className="space-y-4"
        >
          <p className="text-sm text-secondary">
            {UI_COPY.activities.reviewDrift.guidance}
          </p>

          <div className="divide-y divide-border-subtle border-y border-border-subtle">
            {ORDERED_DRIFT_CARDS.map((card) => (
              <article key={card.id} className="space-y-3 py-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h2 className="text-lg leading-snug font-semibold text-foreground">
                    <InlineCodeText text={card.topic} />
                  </h2>

                  <div className="flex flex-wrap gap-1.5">
                    {card.taskIds.map((taskId) => (
                      <button
                        key={taskId}
                        type="button"
                        onClick={() => onOpenTaskId(taskId)}
                        className="inline-flex min-h-11 items-center rounded-xl border border-border-subtle bg-surface px-3 py-1.5 font-mono text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
                      >
                        See Lesson {taskId}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2 text-base leading-relaxed text-secondary">
                  <p>
                    <strong className="font-semibold text-foreground">
                      On the exam:
                    </strong>{' '}
                    <InlineCodeText text={card.examGuideAnswer} />
                  </p>
                  <p>
                    <strong className="font-semibold text-foreground">
                      In live docs today:
                    </strong>{' '}
                    <InlineCodeText text={card.liveDocsToday} />
                  </p>
                  <p>
                    <strong className="font-semibold text-accent">
                      What to remember:
                    </strong>{' '}
                    <InlineCodeText text={card.examTakeaway} />
                  </p>
                </div>

                <div className="pt-1">
                  <CitationList citations={card.citations} />
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* PANEL 3: MUST-MEMORIZE FACT SHEET */}
      {subTab === 'facts' && (
        <div
          role="tabpanel"
          aria-labelledby="review-tab-facts"
          className="space-y-4"
        >
          <h2 className="text-lg font-semibold text-foreground">
            {UI_COPY.activities.reviewFacts.title}
          </h2>
          <FactSheetView
            domainFilter={factDomainFilter}
            onDomainFilterChange={onFactDomainFilterChange}
            onOpenDriftCards={() => onSubTabChange('drift')}
            onOpenTaskId={onOpenTaskId}
          />
        </div>
      )}

      {/* PANEL 2: MISTAKE PATTERNS (6) */}
      {subTab === 'traps' && (
        <div
          role="tabpanel"
          aria-labelledby="review-tab-traps"
          className="space-y-4"
        >
          <p className="text-sm text-secondary">
            {UI_COPY.activities.reviewTraps.guidance}
          </p>

          <div className="divide-y divide-border-subtle border-y border-border-subtle">
            {orderedTraps.map((trapKey) => {
              const meta = TRAP_LABELS[trapKey];
              const fp = fingerprintByTrap.get(trapKey);
              const matchingCount = practiceQuestions.filter(
                (q) =>
                  q.primaryTrap === trapKey ||
                  q.options.some((o) => o.trapIfWrong === trapKey),
              ).length;

              return (
                <article
                  key={trapKey}
                  className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-foreground">
                        {meta.label}
                      </h2>
                      {fp && fp.count > 0 && (
                        <span className="font-mono text-xs font-semibold text-danger">
                          Missed {fp.count}×
                        </span>
                      )}
                    </div>
                    <p className="text-sm leading-relaxed text-secondary">
                      {meta.tip}
                    </p>
                  </div>

                  {matchingCount > 0 && (
                    <button
                      type="button"
                      aria-label={`Practice: ${meta.label}`}
                      onClick={() => onDrillTrap(trapKey)}
                      className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-accent transition-colors hover:bg-surface-elevated"
                    >
                      <span>Practice</span>
                      <ArrowRight aria-hidden="true" className="h-4 w-4" />
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
