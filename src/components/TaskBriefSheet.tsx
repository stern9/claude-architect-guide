import { useId } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Circle,
} from 'lucide-react';
import {
  TRAP_LABELS,
  type FlipPair,
  type TaskBrief,
} from '../types/content';
import {
  ALL_FLIP_PAIRS,
  ALL_TASK_BRIEFS,
  getDriftCardsForTask,
} from '../data';
import { CitationList } from './CitationList';
import { InlineCodeText } from './InlineCodeText';
import { getDomainMeta } from './formatters';

interface TaskBriefSheetProps {
  brief: TaskBrief;
  isCompleted: boolean;
  isOverlay?: boolean;
  backLabel?: string;
  onToggleCompleted: (taskId: string) => void;
  onClose: () => void;
  onSelectTask?: (brief: TaskBrief) => void;
  onLaunchFlipPair?: (pair: FlipPair) => void;
  lessonCheckCount?: number;
  onStartLessonCheck?: (taskId: string) => void;
}

export function TaskBriefSheet({
  brief,
  isCompleted,
  isOverlay = false,
  backLabel = 'Back',
  onToggleCompleted,
  onClose,
  onSelectTask,
  onLaunchFlipPair,
  lessonCheckCount,
  onStartLessonCheck,
}: TaskBriefSheetProps) {
  const checkCount = lessonCheckCount ?? 0;
  const showLessonCheck = !isOverlay && Boolean(onStartLessonCheck) && checkCount > 0;
  const codeCaptionId = useId();
  const domain = getDomainMeta(brief.domainId);
  const relatedDriftCards = getDriftCardsForTask(brief.id);
  const matchingFlipPair = ALL_FLIP_PAIRS.find(
    (p) =>
      p.taskId === brief.id ||
      p.base.taskId === brief.id ||
      p.flipped.taskId === brief.id,
  );

  const currentIndex = ALL_TASK_BRIEFS.findIndex((b) => b.id === brief.id);
  const prevBrief = currentIndex > 0 ? ALL_TASK_BRIEFS[currentIndex - 1] : null;
  const nextBrief =
    currentIndex >= 0 && currentIndex < ALL_TASK_BRIEFS.length - 1
      ? ALL_TASK_BRIEFS[currentIndex + 1]
      : null;

  return (
    <div
      className={`min-h-dvh bg-canvas ${
        isOverlay ? 'pb-sheet-safe' : 'pb-nav-clearance'
      }`}
    >
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 border-b border-border-subtle bg-canvas px-4 pt-safe pb-2.5">
        <div className="mx-auto flex max-w-prose items-center justify-between gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>{backLabel}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleCompleted(brief.id)}
            aria-pressed={isCompleted}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              isCompleted
                ? 'border-success bg-surface-elevated text-success'
                : 'border-border-subtle bg-surface text-foreground hover:border-border-strong hover:bg-surface-elevated'
            }`}
          >
            {isCompleted ? (
              <CheckCircle2 aria-hidden="true" className="h-4 w-4 text-success" />
            ) : (
              <Circle
                aria-hidden="true"
                className="h-4 w-4 text-muted-foreground"
              />
            )}
            <span>{isCompleted ? 'Read' : 'Mark read'}</span>
          </button>
        </div>
      </div>

      {/* Reading Body */}
      <article className="mx-auto max-w-prose divide-y divide-border-subtle px-4 text-base">
        {/* Title */}
        <header className="py-5">
          <p className="text-xs font-medium text-muted-foreground">
            Domain {domain.number} · {domain.shortTitle} ({domain.weight}%) ·
            Lesson {brief.id}
          </p>
          <h1
            tabIndex={-1}
            className="mt-1.5 text-2xl leading-snug font-bold text-foreground outline-none"
          >
            {brief.title}
          </h1>
        </header>

        {/* Key Rule */}
        <section className="py-5">
          <h2 className="text-xs font-semibold tracking-wider text-accent uppercase">
            Key rule
          </h2>
          <p className="mt-2 text-base leading-relaxed font-semibold text-foreground">
            <InlineCodeText text={brief.oneLineRule} />
          </p>
        </section>

        {/* How It Works */}
        <section className="space-y-3 py-5">
          <h2 className="text-lg font-semibold text-foreground">
            How it works
          </h2>
          <p className="text-base leading-relaxed text-secondary">
            <InlineCodeText text={brief.mentalModel} />
          </p>

          <ul className="space-y-2.5 pt-1 text-base leading-relaxed text-secondary">
            {brief.keyMechanics.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-1 font-mono text-xs font-bold text-accent">
                  {idx + 1}.
                </span>
                <span className="min-w-0 flex-1 break-words">
                  <InlineCodeText text={item} />
                </span>
              </li>
            ))}
          </ul>

          {brief.codeSnippet && (
            <figure className="min-w-0 pt-2">
              <figcaption
                id={codeCaptionId}
                className="mb-1.5 font-mono text-xs font-semibold text-muted-foreground"
              >
                {brief.codeSnippet.label}
              </figcaption>
              <pre
                role="region"
                aria-labelledby={codeCaptionId}
                tabIndex={0}
                className="max-w-full overflow-x-auto rounded-xl border border-border-subtle bg-surface p-3.5 font-mono text-xs leading-relaxed whitespace-pre text-foreground"
              >
                <code>{brief.codeSnippet.code}</code>
              </pre>
            </figure>
          )}
        </section>

        {/* Decision Checklist (Always Visible in BOTH Learn View and Mid-Session Overlay) */}
        {brief.deepDive && brief.deepDive.decisionChecklist.length > 0 && (
          <section className="space-y-2.5 py-5">
            <h2 className="text-lg font-semibold text-foreground">
              Decision checklist
            </h2>
            <ul className="list-disc space-y-1.5 pl-5 text-base leading-relaxed text-secondary">
              {brief.deepDive.decisionChecklist.map((check, idx) => (
                <li key={idx}>
                  <InlineCodeText text={check} />
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Tempting Wrong Answers */}
        <section className="py-5">
          <h2 className="text-lg font-semibold text-foreground">
            Tempting wrong answers
          </h2>
          <ul role="list" className="mt-3 divide-y divide-border-subtle">
            {brief.antiPatterns.map((ap, idx) => {
              const trap = TRAP_LABELS[ap.trap];
              return (
                <li key={idx} className="space-y-1.5 py-3 first:pt-0 last:pb-0">
                  <p className="text-xs font-medium text-danger">
                    {trap.label}
                  </p>
                  <p className="text-base font-semibold text-foreground">
                    &ldquo;<InlineCodeText text={ap.temptingChoice} />&rdquo;
                  </p>
                  <p className="text-base leading-relaxed text-secondary">
                    <strong className="font-semibold text-foreground">
                      Why it fails:
                    </strong>{' '}
                    <InlineCodeText text={ap.whyItFails} />
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Deep Dive & Worked Example (Placed AFTER Tempting Wrong Answers; open in Learn, collapsed in overlay) */}
        {brief.deepDive && (
          <details key={brief.id} open={!isOverlay} className="group py-4">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-2 text-lg font-semibold text-foreground hover:text-accent">
              <span>Deep dive &amp; worked example</span>
              <ChevronDown
                aria-hidden="true"
                className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
              />
            </summary>

            <div className="mt-3 space-y-4 pb-1 text-base leading-relaxed text-secondary">
              <p>
                <InlineCodeText text={brief.deepDive.explanation} />
              </p>

              <div className="space-y-2 border-t border-border-subtle pt-3">
                <h3 className="text-base font-semibold text-foreground">
                  Worked example: {brief.deepDive.workedExample.title}
                </h3>
                <p>
                  <strong className="font-semibold text-foreground">
                    Scenario:
                  </strong>{' '}
                  <InlineCodeText text={brief.deepDive.workedExample.scenario} />
                </p>
                <p>
                  <strong className="font-semibold text-accent">
                    Right call:
                  </strong>{' '}
                  <InlineCodeText text={brief.deepDive.workedExample.decision} />
                </p>
                <p>
                  <strong className="font-semibold text-foreground">
                    Why:
                  </strong>{' '}
                  <InlineCodeText text={brief.deepDive.workedExample.why} />
                </p>
              </div>
            </div>
          </details>
        )}

        {/* On the Exam vs. Live Docs */}
        {(Boolean(brief.driftNote) || relatedDriftCards.length > 0) && (
          <section className="space-y-3 py-5">
            <h2 className="text-lg font-semibold text-foreground">
              On the exam vs. live docs
            </h2>

            {brief.driftNote && (
              <p className="text-base leading-relaxed text-secondary">
                <InlineCodeText text={brief.driftNote} />
              </p>
            )}

            {relatedDriftCards.length > 0 && (
              <div className="divide-y divide-border-subtle">
                {relatedDriftCards.map((card) => (
                  <div
                    key={card.id}
                    className="space-y-2 py-3 first:pt-1 last:pb-0"
                  >
                    <h3 className="text-base font-semibold text-foreground">
                      <InlineCodeText text={card.topic} />
                    </h3>
                    <p className="text-sm leading-relaxed text-secondary">
                      <strong className="font-semibold text-foreground">
                        On the exam:
                      </strong>{' '}
                      <InlineCodeText text={card.examGuideAnswer} />
                    </p>
                    <p className="text-sm leading-relaxed text-secondary">
                      <strong className="font-semibold text-foreground">
                        In live docs today:
                      </strong>{' '}
                      <InlineCodeText text={card.liveDocsToday} />
                    </p>
                    <p className="text-sm leading-relaxed text-secondary">
                      <strong className="font-semibold text-accent">
                        What to remember:
                      </strong>{' '}
                      <InlineCodeText text={card.examTakeaway} />
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Official Sources */}
        <section className="py-5">
          <h2 className="mb-2 text-lg font-semibold text-foreground">
            Official sources
          </h2>
          <CitationList citations={brief.citations} />
        </section>

        {/* Non-overlay Footer Actions */}
        {!isOverlay && (
          <footer className="space-y-3 py-5">
            {showLessonCheck && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => onStartLessonCheck?.(brief.id)}
                  className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105"
                >
                  <span>
                    Check yourself · {checkCount}{' '}
                    {checkCount === 1 ? 'question' : 'questions'}
                  </span>
                  <ArrowRight aria-hidden="true" className="h-4 w-4 shrink-0" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleCompleted(brief.id)}
                  aria-pressed={isCompleted}
                  className={`flex min-h-11 w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${
                    isCompleted
                      ? 'text-success'
                      : 'text-secondary hover:text-foreground'
                  }`}
                >
                  {isCompleted ? 'Read ✓' : 'Mark read'}
                </button>
              </div>
            )}

            {matchingFlipPair && onLaunchFlipPair && (
              <button
                type="button"
                onClick={() => onLaunchFlipPair(matchingFlipPair)}
                className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border border-border-strong bg-surface px-4 py-3 text-left transition-colors hover:bg-surface-elevated"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-accent">
                    Practice Original → Twist pair
                  </p>
                  <p className="mt-0.5 truncate text-xs text-secondary">
                    {matchingFlipPair.title}
                  </p>
                </div>
                <ArrowRight
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-accent"
                />
              </button>
            )}

            {onSelectTask && (
              <div className="grid grid-cols-2 gap-2.5">
                {prevBrief ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTask(prevBrief);
                      window.scrollTo({ top: 0, behavior: 'instant' });
                    }}
                    className="flex min-h-11 items-center justify-start gap-2 rounded-xl border border-border-subtle bg-surface px-3.5 py-2 text-left text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
                  >
                    <ArrowLeft
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-muted-foreground"
                    />
                    <span className="truncate">Lesson {prevBrief.id}</span>
                  </button>
                ) : (
                  <div />
                )}

                {nextBrief ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTask(nextBrief);
                      window.scrollTo({ top: 0, behavior: 'instant' });
                    }}
                    className="flex min-h-11 items-center justify-end gap-2 rounded-xl border border-border-subtle bg-surface px-3.5 py-2 text-right text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
                  >
                    <span className="truncate">Lesson {nextBrief.id}</span>
                    <ArrowRight
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-accent"
                    />
                  </button>
                ) : (
                  <div />
                )}
              </div>
            )}
          </footer>
        )}
      </article>
    </div>
  );
}
