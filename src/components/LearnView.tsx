import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Circle,
} from 'lucide-react';
import {
  DOMAINS,
  SCENARIOS,
  type DomainId,
  type ScenarioId,
  type TaskBrief,
  type TaskFsrsState,
} from '../types/content';
import { UI_COPY } from '../copy';
import {
  ALL_SCENARIO_PLAYBOOKS,
  ALL_TASK_BRIEFS,
  getTaskBrief,
  LAPTOP_LABS,
} from '../data';
import { isTaskDue } from '../engine/fsrs';
import { getDomainMeta, getScenarioMeta } from './formatters';
import { InlineCodeText } from './InlineCodeText';

export type LearnSubTab = 'lessons' | 'scenarios' | 'labs';

interface LearnViewProps {
  subTab: LearnSubTab;
  onSubTabChange: (subTab: LearnSubTab) => void;
  domainFilter: DomainId | 'all';
  onDomainFilterChange: (filter: DomainId | 'all') => void;
  completedBriefIds: string[];
  completedLabIds: string[];
  completedLabSteps: Record<string, number[]>;
  fsrsByTask: Record<string, TaskFsrsState>;
  savedScrollY: number;
  onSaveScrollY: (scrollY: number) => void;
  onOpenBrief: (brief: TaskBrief) => void;
  onToggleBriefCompleted: (taskId: string) => void;
  onToggleLabCompleted: (labId: string) => void;
  onToggleLabStep: (labId: string, stepIndex: number) => void;
  onPracticeScenario: (scenarioIds: ScenarioId[]) => void;
  /** Deep link from the 7-Day Sprint: expand and scroll to this lab once. */
  focusLabId?: string | null;
  onFocusLabHandled?: () => void;
}

const DOMAIN_FILTER_LABELS: Record<DomainId, string> = {
  'agentic-architecture': 'Agentic Arch 27%',
  'tool-design-mcp': 'Tools & MCP 18%',
  'claude-code-config': 'Claude Code 20%',
  'prompt-engineering-structured-output': 'Prompts 20%',
  'context-management-reliability': 'Context 15%',
};

const SUB_TABS: readonly { id: LearnSubTab; label: string }[] = [
  { id: 'lessons', label: 'Lessons (30)' },
  { id: 'scenarios', label: 'Scenarios (6)' },
  { id: 'labs', label: 'Laptop Labs (4)' },
];

export function LearnView({
  subTab,
  onSubTabChange,
  domainFilter,
  onDomainFilterChange,
  completedBriefIds,
  completedLabIds,
  completedLabSteps,
  fsrsByTask,
  savedScrollY,
  onSaveScrollY,
  onOpenBrief,
  onToggleBriefCompleted,
  onToggleLabCompleted,
  onToggleLabStep,
  onPracticeScenario,
  focusLabId = null,
  onFocusLabHandled,
}: LearnViewProps) {
  // All 4 laptop labs start collapsed per calm UX spec (unless deep-linked)
  const [expandedLabIds, setExpandedLabIds] = useState<string[]>(() =>
    focusLabId ? [focusLabId] : [],
  );

  useEffect(() => {
    if (!focusLabId || subTab !== 'labs') return;
    setExpandedLabIds((prev) => (prev.includes(focusLabId) ? prev : [...prev, focusLabId]));
    const raf = window.requestAnimationFrame(() => {
      document.getElementById(`lab-section-${focusLabId}`)?.scrollIntoView({ block: 'start' });
      onFocusLabHandled?.();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [focusLabId, subTab, onFocusLabHandled]);
  const tabRefs = useRef<Record<LearnSubTab, HTMLButtonElement | null>>({
    lessons: null,
    scenarios: null,
    labs: null,
  });

  useEffect(() => {
    if (savedScrollY > 0) {
      window.scrollTo({ top: savedScrollY, behavior: 'instant' });
      onSaveScrollY(0);
    }
  }, [savedScrollY, onSaveScrollY]);

  const completedBriefSet = new Set(completedBriefIds);
  const completedLabSet = new Set(completedLabIds);
  const playbookByScenario = new Map(
    ALL_SCENARIO_PLAYBOOKS.map((pb) => [pb.scenarioId, pb]),
  );

  const handleOpenLesson = (brief: TaskBrief) => {
    onSaveScrollY(window.scrollY);
    onOpenBrief(brief);
  };

  const handleTabKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    currentIdx: number,
  ) => {
    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight') {
      nextIdx = (currentIdx + 1) % SUB_TABS.length;
    } else if (event.key === 'ArrowLeft') {
      nextIdx = (currentIdx - 1 + SUB_TABS.length) % SUB_TABS.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = SUB_TABS.length - 1;
    }
    if (nextIdx !== null) {
      event.preventDefault();
      const nextTab = SUB_TABS[nextIdx];
      onSubTabChange(nextTab.id);
      tabRefs.current[nextTab.id]?.focus();
    }
  };

  const toggleLabExpanded = (labId: string) => {
    setExpandedLabIds((prev) =>
      prev.includes(labId)
        ? prev.filter((id) => id !== labId)
        : [...prev, labId],
    );
  };

  const visibleDomains =
    domainFilter === 'all'
      ? DOMAINS
      : DOMAINS.filter((d) => d.id === domainFilter);

  return (
    <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
      <header className="pt-1">
        <h1
          tabIndex={-1}
          className="text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
        >
          {UI_COPY.tabs.learn.heading}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {UI_COPY.tabs.learn.guidance}
        </p>
      </header>

      {/* Accessible 3-Segment Switcher */}
      <div
        role="tablist"
        aria-label="Learn sections"
        className="flex overflow-x-auto border-b border-border-subtle"
      >
        {SUB_TABS.map((tab, idx) => {
          const isSelected = subTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              id={`learn-tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => onSubTabChange(tab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`relative min-h-12 flex-1 shrink-0 px-2.5 py-2.5 text-center text-sm font-medium whitespace-nowrap transition-colors ${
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

      {/* PANEL 1: 30 LESSONS */}
      {subTab === 'lessons' && (
        <div
          role="tabpanel"
          aria-labelledby="learn-tab-lessons"
          className="space-y-4"
        >
          <p className="text-sm text-secondary">
            {UI_COPY.activities.learnLessons.guidance}
          </p>

          {/* Readable Domain Filter Buttons */}
          <div
            role="group"
            aria-label="Filter lessons by exam domain"
            className="flex flex-wrap gap-1.5"
          >
            <button
              type="button"
              aria-pressed={domainFilter === 'all'}
              onClick={() => onDomainFilterChange('all')}
              className={`min-h-11 min-w-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                domainFilter === 'all'
                  ? 'border-accent bg-surface-elevated text-accent'
                  : 'border-border-subtle bg-surface text-secondary hover:border-border-strong hover:text-foreground'
              }`}
            >
              All
            </button>

            {DOMAINS.map((domain) => {
              const active = domainFilter === domain.id;
              return (
                <button
                  key={domain.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onDomainFilterChange(domain.id)}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-accent bg-surface-elevated text-accent'
                      : 'border-border-subtle bg-surface text-secondary hover:border-border-strong hover:text-foreground'
                  }`}
                >
                  {DOMAIN_FILTER_LABELS[domain.id]}
                </button>
              );
            })}
          </div>

          {/* Domain Sections + Flat Hairline Rows */}
          <div className="space-y-6">
            {visibleDomains.map((domain) => {
              const tasks = ALL_TASK_BRIEFS.filter(
                (b) => b.domainId === domain.id,
              );
              const doneCount = tasks.filter((b) =>
                completedBriefSet.has(b.id),
              ).length;

              return (
                <section key={domain.id} className="space-y-2">
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-base font-semibold text-foreground">
                      {domain.title}{' '}
                      <span className="font-mono text-xs font-normal text-accent">
                        ({domain.weight}%)
                      </span>
                    </h2>
                    <span className="shrink-0 font-mono text-xs text-muted-foreground">
                      {doneCount}/{tasks.length} read
                    </span>
                  </div>

                  <p className="text-sm leading-snug text-muted-foreground">
                    {domain.plainSummary}
                  </p>

                  <ul
                    role="list"
                    className="divide-y divide-border-subtle border-y border-border-subtle"
                  >
                    {tasks.map((task) => {
                      const isDone = completedBriefSet.has(task.id);
                      const fsrs = fsrsByTask[task.id];
                      const dueNow = fsrs ? isTaskDue(fsrs) : false;

                      return (
                        <li key={task.id} className="flex items-stretch">
                          <button
                            type="button"
                            aria-pressed={isDone}
                            aria-label={
                              isDone
                                ? `Mark lesson ${task.id} ${task.title} unread`
                                : `Mark lesson ${task.id} ${task.title} read`
                            }
                            onClick={() => onToggleBriefCompleted(task.id)}
                            className="flex min-h-12 min-w-12 shrink-0 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                          >
                            {isDone ? (
                              <CheckCircle2
                                aria-hidden="true"
                                className="h-5 w-5 text-success"
                              />
                            ) : (
                              <Circle
                                aria-hidden="true"
                                className="h-5 w-5 text-muted-foreground"
                              />
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenLesson(task)}
                            className="flex min-h-14 min-w-0 flex-1 items-center justify-between gap-2 py-3 pr-1 text-left transition-colors hover:bg-surface/60"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-mono font-semibold text-accent">
                                  {task.id}
                                </span>
                                {task.driftStatus === 'drift' && (
                                  <span className="text-muted-foreground">
                                    · Exam vs. live docs
                                  </span>
                                )}
                                {dueNow && (
                                  <span className="font-medium text-accent">
                                    · Due
                                  </span>
                                )}
                              </div>
                              <p className="mt-0.5 text-base leading-snug font-semibold text-foreground">
                                {task.title}
                              </p>
                              <p className="mt-0.5 line-clamp-2 text-sm leading-snug text-secondary">
                                <InlineCodeText text={task.oneLineRule} />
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
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {/* PANEL 2: 6 EXAM SCENARIOS */}
      {subTab === 'scenarios' && (
        <div
          role="tabpanel"
          aria-labelledby="learn-tab-scenarios"
          className="space-y-4"
        >
          <p className="text-sm text-secondary">
            {UI_COPY.activities.learnScenarios.guidance}
          </p>

          <div className="divide-y divide-border-subtle border-y border-border-subtle">
            {SCENARIOS.map((sc) => {
              const playbook = playbookByScenario.get(sc.id);

              return (
                <article key={sc.id} className="space-y-3 py-5">
                  <div>
                    <p className="font-mono text-xs font-semibold text-accent">
                      Scenario {sc.number} ·{' '}
                      {sc.primaryDomains
                        .map((d) => `${getDomainMeta(d).shortTitle}`)
                        .join(', ')}
                    </p>
                    <h2 className="mt-1 text-lg font-semibold text-foreground">
                      {sc.title}
                    </h2>
                  </div>

                  <p className="text-base leading-relaxed text-secondary">
                    <InlineCodeText text={playbook ? playbook.overview : sc.summary} />
                  </p>

                  {playbook && (
                    <div className="space-y-3 pt-1 text-sm leading-relaxed text-secondary">
                      <div>
                        <h3 className="text-xs font-semibold tracking-wider text-foreground uppercase">
                          Architecture pattern
                        </h3>
                        <p className="mt-1">
                          <InlineCodeText text={playbook.architecturePattern} />
                        </p>
                      </div>

                      <div>
                        <h3 className="text-xs font-semibold tracking-wider text-foreground uppercase">
                          Key tools &amp; files
                        </h3>
                        <ul className="mt-1.5 flex flex-wrap gap-1.5">
                          {playbook.keyToolsAndFiles.map((tool) => (
                            <li
                              key={tool}
                              className="rounded-lg border border-border-subtle bg-surface px-2.5 py-1 font-mono text-xs text-foreground"
                            >
                              {tool}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h3 className="text-xs font-semibold tracking-wider text-foreground uppercase">
                          Typical failure modes
                        </h3>
                        <ul className="mt-1 list-disc space-y-1 pl-5">
                          {playbook.typicalFailureModes.map((mode, idx) => (
                            <li key={idx}>
                              <InlineCodeText text={mode} />
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <h3 className="text-xs font-semibold tracking-wider text-accent uppercase">
                          Exam lens
                        </h3>
                        <p className="mt-1">
                          <InlineCodeText text={playbook.examLens} />
                        </p>
                      </div>

                      {playbook.primaryTaskIds.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          <span className="text-xs text-muted-foreground">
                            Related lessons:
                          </span>
                          {playbook.primaryTaskIds.map((taskId) => {
                            const brief = getTaskBrief(taskId);
                            if (!brief) return null;
                            return (
                              <button
                                key={taskId}
                                type="button"
                                onClick={() => handleOpenLesson(brief)}
                                className="inline-flex min-h-11 items-center rounded-xl border border-border-subtle bg-surface px-3 py-1.5 font-mono text-xs font-semibold text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
                              >
                                Lesson {taskId}
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => onPracticeScenario([sc.id])}
                      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border-strong bg-surface px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:bg-surface-elevated"
                    >
                      <span>Practice this scenario</span>
                      <ArrowRight aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* PANEL 3: 4 LAPTOP LABS */}
      {subTab === 'labs' && (
        <div
          role="tabpanel"
          aria-labelledby="learn-tab-labs"
          className="space-y-4"
        >
          <p className="text-sm text-secondary">
            {UI_COPY.activities.learnLabs.guidance}
          </p>

          <div className="divide-y divide-border-subtle border-y border-border-subtle">
            {LAPTOP_LABS.map((lab) => {
              const isLabCompleted = completedLabSet.has(lab.id);
              const isExpanded = expandedLabIds.includes(lab.id);
              const checkedSteps = completedLabSteps[lab.id] ?? [];
              const scenario = getScenarioMeta(lab.scenarioId);
              const panelId = `lab-panel-${lab.id}`;

              return (
                <section
                  key={lab.id}
                  id={`lab-section-${lab.id}`}
                  className="scroll-mt-4 py-2"
                >
                  {/* Valid Heading OUTSIDE Button (NEVER h2 inside button!) */}
                  <h2 className="text-base font-semibold text-foreground">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      aria-controls={panelId}
                      onClick={() => toggleLabExpanded(lab.id)}
                      className="flex min-h-14 w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:bg-surface/60"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-mono text-xs font-normal text-muted-foreground">
                          Lab {lab.number} · {lab.estimatedMinutes} min · S
                          {scenario.number} {scenario.shortTitle}
                          {isLabCompleted ? ' · Completed ✓' : ''}
                        </span>
                        <span className="mt-0.5 block text-base font-semibold text-foreground">
                          {lab.title}
                        </span>
                        <span className="mt-0.5 block text-xs font-normal text-muted-foreground">
                          {checkedSteps.length}/{lab.steps.length} steps checked
                        </span>
                      </span>

                      <ChevronDown
                        aria-hidden="true"
                        className={`h-5 w-5 shrink-0 text-muted-foreground transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                  </h2>

                  {isExpanded && (
                    <div
                      id={panelId}
                      className="space-y-4 border-t border-border-subtle pt-3.5 pb-4"
                    >
                      <div>
                        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                          Goal
                        </h3>
                        <p className="mt-1 text-base leading-relaxed text-secondary">
                          <InlineCodeText text={lab.goal} />
                        </p>
                      </div>

                      <div>
                        <h3 className="text-xs font-semibold tracking-wider text-danger uppercase">
                          Break it on purpose first
                        </h3>
                        <p className="mt-1 text-base leading-relaxed text-secondary">
                          <InlineCodeText text={lab.deliberateFailure} />
                        </p>
                      </div>

                      <div>
                        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                          Build steps
                        </h3>
                        <div className="mt-2 divide-y divide-border-subtle border-y border-border-subtle">
                          {lab.steps.map((step, idx) => {
                            const stepChecked = checkedSteps.includes(idx);
                            const stepId = `lab-${lab.id}-step-${idx}`;
                            return (
                              <div
                                key={idx}
                                className="flex min-h-12 items-start gap-3 py-3"
                              >
                                <input
                                  id={stepId}
                                  type="checkbox"
                                  checked={stepChecked}
                                  onChange={() => onToggleLabStep(lab.id, idx)}
                                  className="mt-1 h-5 w-5 shrink-0 rounded border-border-strong bg-surface accent-accent"
                                />
                                <label
                                  htmlFor={stepId}
                                  className={`min-w-0 flex-1 cursor-pointer text-base leading-relaxed ${
                                    stepChecked
                                      ? 'text-muted-foreground line-through'
                                      : 'text-foreground'
                                  }`}
                                >
                                  <InlineCodeText text={step} />
                                </label>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <h3 className="text-xs font-semibold tracking-wider text-success uppercase">
                          What to verify
                        </h3>
                        <p className="mt-1 text-base leading-relaxed text-secondary">
                          <InlineCodeText text={lab.whatToVerify} />
                        </p>
                      </div>

                      <button
                        type="button"
                        aria-pressed={isLabCompleted}
                        onClick={() => onToggleLabCompleted(lab.id)}
                        className={`flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                          isLabCompleted
                            ? 'border-success bg-surface-elevated text-success'
                            : 'border-border-strong bg-surface text-foreground hover:bg-surface-elevated'
                        }`}
                      >
                        {isLabCompleted ? (
                          <>
                            <CheckCircle2
                              aria-hidden="true"
                              className="h-4 w-4 text-success"
                            />
                            <span>Lab {lab.number} completed (tap to undo)</span>
                          </>
                        ) : (
                          <span>Mark Lab {lab.number} completed</span>
                        )}
                      </button>
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
