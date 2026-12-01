import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  ChevronRight,
  Play,
  Trash2,
} from 'lucide-react';
import {
  SCENARIOS,
  type AttemptRecord,
  type FlipPair,
  type QuestionItem,
  type ScenarioId,
} from '../types/content';
import { UI_COPY } from '../copy';
import { ALL_FLIP_PAIRS, ALL_QUESTIONS } from '../data';
import { buildScenarioSprint } from '../engine/queue';
import { getDomainMeta, getScenarioMeta } from './formatters';

export type PracticeSubView = 'menu' | 'flips' | 'sprint' | 'saved';

interface PracticeViewProps {
  subView: PracticeSubView;
  onSubViewChange: (subView: PracticeSubView) => void;
  dueCount: number;
  unseenCount: number;
  attempts: AttemptRecord[];
  flaggedQuestionIds: string[];
  onStartSmartQueue: () => void;
  onLaunchFlipPair: (pair: FlipPair) => void;
  onStartScenarioSprint: (scenarioIds: ScenarioId[]) => void;
  onStartFullExamMock: () => void;
  onStartSavedReview: (questions: QuestionItem[]) => void;
  onToggleFlag: (questionId: string) => void;
}

export function PracticeView({
  subView,
  onSubViewChange,
  dueCount,
  unseenCount,
  attempts,
  flaggedQuestionIds,
  onStartSmartQueue,
  onLaunchFlipPair,
  onStartScenarioSprint,
  onStartFullExamMock,
  onStartSavedReview,
  onToggleFlag,
}: PracticeViewProps) {
  const [flipScenarioFilter, setFlipScenarioFilter] = useState<
    ScenarioId | 'all'
  >('all');
  const [selectedSprintScenarios, setSelectedSprintScenarios] = useState<
    ScenarioId[]
  >([SCENARIOS[0].id, SCENARIOS[1].id, SCENARIOS[2].id, SCENARIOS[4].id]);

  const latestByQuestion = new Map<string, AttemptRecord>();
  for (const att of attempts) {
    const prev = latestByQuestion.get(att.questionId);
    if (!prev || Date.parse(att.timestamp) >= Date.parse(prev.timestamp)) {
      latestByQuestion.set(att.questionId, att);
    }
  }

  const flaggedQuestions = ALL_QUESTIONS.filter((q) =>
    flaggedQuestionIds.includes(q.id),
  );

  const visibleFlipPairs =
    flipScenarioFilter === 'all'
      ? ALL_FLIP_PAIRS
      : ALL_FLIP_PAIRS.filter((p) => p.scenarioId === flipScenarioFilter);

  const sprintPreviewQuestions = buildScenarioSprint(
    ALL_QUESTIONS,
    selectedSprintScenarios,
    15,
  );

  const toggleSprintScenario = (id: ScenarioId) => {
    setSelectedSprintScenarios((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== id);
      }
      if (prev.length >= 4) {
        return [...prev.slice(1), id];
      }
      return [...prev, id];
    });
  };

  const formatAttemptStatus = (questionId: string, label: string) => {
    const rec = latestByQuestion.get(questionId);
    if (!rec) {
      return (
        <span className="font-mono text-xs text-muted-foreground">
          {label}: Unseen
        </span>
      );
    }
    return rec.isCorrect ? (
      <span className="font-mono text-xs text-success">{label}: ✓</span>
    ) : (
      <span className="font-mono text-xs text-danger">{label}: ✕</span>
    );
  };

  /* ================= SUB-VIEW 1: ORIGINAL -> TWIST PAIRS ================= */
  if (subView === 'flips') {
    return (
      <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
        <div className="pt-1">
          <button
            type="button"
            onClick={() => onSubViewChange('menu')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>Back</span>
          </button>

          <h1
            tabIndex={-1}
            className="mt-3 text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
          >
            {UI_COPY.activities.flipPairs.title} ({ALL_FLIP_PAIRS.length})
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {UI_COPY.activities.flipPairs.guidance}
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter pairs by scenario"
          className="flex flex-wrap gap-1.5"
        >
          <button
            type="button"
            aria-pressed={flipScenarioFilter === 'all'}
            onClick={() => setFlipScenarioFilter('all')}
            className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              flipScenarioFilter === 'all'
                ? 'border-accent bg-surface-elevated text-accent'
                : 'border-border-subtle bg-surface text-secondary hover:border-border-strong hover:text-foreground'
            }`}
          >
            All ({ALL_FLIP_PAIRS.length})
          </button>

          {SCENARIOS.map((sc) => {
            const count = ALL_FLIP_PAIRS.filter(
              (p) => p.scenarioId === sc.id,
            ).length;
            const active = flipScenarioFilter === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFlipScenarioFilter(sc.id)}
                className={`min-h-11 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-accent bg-surface-elevated text-accent'
                    : 'border-border-subtle bg-surface text-secondary hover:border-border-strong hover:text-foreground'
                }`}
              >
                S{sc.number} {sc.shortTitle} ({count})
              </button>
            );
          })}
        </div>

        <div className="divide-y divide-border-subtle border-y border-border-subtle">
          {visibleFlipPairs.map((pair) => {
            const scenario = getScenarioMeta(pair.scenarioId);
            const domain = getDomainMeta(pair.domainId);

            return (
              <article key={pair.pairId} className="space-y-2.5 py-4">
                <p className="font-mono text-xs text-muted-foreground">
                  Lesson {pair.taskId} · S{scenario.number}{' '}
                  {scenario.shortTitle} · {domain.shortTitle}
                </p>

                <h2 className="text-base leading-snug font-semibold text-foreground">
                  {pair.title}
                </h2>

                <p className="text-sm leading-snug text-secondary">
                  <strong className="font-semibold text-accent">Twist:</strong>{' '}
                  {pair.changedConstraintLabel}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-3">
                    {formatAttemptStatus(pair.base.id, 'Original')}
                    {formatAttemptStatus(pair.flipped.id, 'Twist')}
                  </div>

                  <button
                    type="button"
                    aria-label={`Practice pair: ${pair.title}`}
                    onClick={() => onLaunchFlipPair(pair)}
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold text-accent transition-colors hover:bg-surface-elevated"
                  >
                    <span>Practice pair</span>
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  /* ================= SUB-VIEW 2: TIMED SCENARIO PRACTICE ================= */
  if (subView === 'sprint') {
    return (
      <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
        <div className="pt-1">
          <button
            type="button"
            onClick={() => onSubViewChange('menu')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>Back</span>
          </button>

          <h1
            tabIndex={-1}
            className="mt-3 text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
          >
            {UI_COPY.activities.scenarioSprint.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {UI_COPY.activities.scenarioSprint.guidance}
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>Select 1 to 4 scenarios (2:00/question pace clock)</span>
          <span className="font-mono font-semibold text-accent">
            {selectedSprintScenarios.length}/4 selected
          </span>
        </div>

        <fieldset className="divide-y divide-border-subtle border-y border-border-subtle">
          <legend className="sr-only">
            Choose 1 to 4 scenarios for timed practice
          </legend>

          {SCENARIOS.map((sc) => {
            const isSelected = selectedSprintScenarios.includes(sc.id);
            const count = ALL_QUESTIONS.filter(
              (q) => q.scenarioId === sc.id,
            ).length;
            const inputId = `sprint-sc-${sc.id}`;

            return (
              <label
                key={sc.id}
                htmlFor={inputId}
                className="flex min-h-14 cursor-pointer items-start gap-3 py-3.5 transition-colors hover:bg-surface/60"
              >
                <input
                  id={inputId}
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => toggleSprintScenario(sc.id)}
                  className="mt-1 h-5 w-5 shrink-0 rounded border-border-strong bg-surface accent-accent"
                />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-base font-semibold text-foreground">
                      S{sc.number}. {sc.title}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {count} Qs
                    </span>
                  </span>
                  <span className="mt-0.5 block text-sm leading-snug text-secondary">
                    {sc.summary}
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>

        <button
          type="button"
          disabled={sprintPreviewQuestions.length === 0}
          onClick={() => onStartScenarioSprint(selectedSprintScenarios)}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105 disabled:bg-surface-elevated disabled:text-muted-foreground"
        >
          <Play aria-hidden="true" className="h-4 w-4 fill-current" />
          <span>
            Start timed practice ({sprintPreviewQuestions.length} questions)
          </span>
        </button>
      </div>
    );
  }

  /* ================= SUB-VIEW 3: SAVED QUESTIONS ================= */
  if (subView === 'saved') {
    return (
      <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
        <div className="pt-1">
          <button
            type="button"
            onClick={() => onSubViewChange('menu')}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>Back</span>
          </button>

          <h1
            tabIndex={-1}
            className="mt-3 text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
          >
            {UI_COPY.activities.savedQuestions.title}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {UI_COPY.activities.savedQuestions.guidance}
          </p>
        </div>

        {flaggedQuestions.length === 0 ? (
          <div className="space-y-2 border-y border-border-subtle py-6">
            <div className="flex items-center gap-2 text-foreground">
              <Bookmark aria-hidden="true" className="h-5 w-5 text-accent" />
              <h2 className="text-base font-semibold">
                No saved questions yet
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-secondary">
              While practicing, tap the{' '}
              <strong className="font-mono text-foreground">⋯</strong> menu in
              the top-right corner and choose{' '}
              <strong className="text-foreground">Save question</strong> to
              bookmark tricky items here.
            </p>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={() => onStartSavedReview(flaggedQuestions)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105"
            >
              <Play aria-hidden="true" className="h-4 w-4 fill-current" />
              <span>Practice all saved ({flaggedQuestions.length})</span>
            </button>

            <ul
              role="list"
              className="divide-y divide-border-subtle border-y border-border-subtle"
            >
              {flaggedQuestions.map((q) => {
                const sc = getScenarioMeta(q.scenarioId);
                return (
                  <li key={q.id} className="space-y-2.5 py-4">
                    <p className="font-mono text-xs text-muted-foreground">
                      Lesson {q.taskId} · S{sc.number} {sc.shortTitle}
                      {q.selectCount > 1 ? ` · Choose ${q.selectCount}` : ''}
                    </p>
                    <p className="text-base leading-snug font-medium text-foreground">
                      {q.stem}
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onStartSavedReview([q])}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3.5 py-2 text-sm font-semibold text-accent transition-colors hover:bg-surface-elevated"
                      >
                        <span>Practice</span>
                        <ArrowRight aria-hidden="true" className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        aria-label={`Remove saved question: ${q.stem.slice(0, 48)}`}
                        onClick={() => onToggleFlag(q.id)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3.5 py-2 text-sm font-medium text-secondary transition-colors hover:border-border-strong hover:text-foreground"
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    );
  }

  /* ================= MAIN 5-ROW PRACTICE LAUNCHER ================= */
  return (
    <div className="space-y-4 px-4 pt-safe pb-nav-clearance">
      <header className="pt-1">
        <h1
          tabIndex={-1}
          className="text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
        >
          {UI_COPY.tabs.practice.heading}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {UI_COPY.tabs.practice.guidance}
        </p>
      </header>

      <div className="divide-y divide-border-subtle border-y border-border-subtle">
        {/* 1. Start today's practice */}
        <button
          type="button"
          onClick={onStartSmartQueue}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-4 text-left transition-colors hover:bg-surface/60"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-base font-semibold text-accent">
                {UI_COPY.activities.dailyMix.title}
              </p>
              <span className="font-mono text-xs text-muted-foreground">
                {dueCount} due · {unseenCount} new
              </span>
            </div>
            <p className="mt-1 text-sm leading-snug text-secondary">
              {UI_COPY.activities.dailyMix.guidance}
            </p>
          </div>
          <ChevronRight
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-muted-foreground"
          />
        </button>

        {/* 2. Original -> Twist pairs */}
        <button
          type="button"
          onClick={() => onSubViewChange('flips')}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-4 text-left transition-colors hover:bg-surface/60"
        >
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-foreground">
              {UI_COPY.activities.flipPairs.title} ({ALL_FLIP_PAIRS.length})
            </p>
            <p className="mt-1 text-sm leading-snug text-secondary">
              {UI_COPY.activities.flipPairs.guidance}
            </p>
          </div>
          <ChevronRight
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-muted-foreground"
          />
        </button>

        {/* 3. Timed scenario practice */}
        <button
          type="button"
          onClick={() => onSubViewChange('sprint')}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-4 text-left transition-colors hover:bg-surface/60"
        >
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-foreground">
              {UI_COPY.activities.scenarioSprint.title}
            </p>
            <p className="mt-1 text-sm leading-snug text-secondary">
              {UI_COPY.activities.scenarioSprint.guidance}
            </p>
          </div>
          <ChevronRight
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-muted-foreground"
          />
        </button>

        {/* 4. Full 60-question exam mock */}
        <button
          type="button"
          onClick={onStartFullExamMock}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-4 text-left transition-colors hover:bg-surface/60"
        >
          <div className="min-w-0 flex-1">
            <p className="text-base font-semibold text-foreground">
              {UI_COPY.activities.fullExamMock.title}
            </p>
            <p className="mt-1 text-sm leading-snug text-secondary">
              {UI_COPY.activities.fullExamMock.guidance}
            </p>
          </div>
          <ChevronRight
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-muted-foreground"
          />
        </button>

        {/* 5. Saved questions */}
        <button
          type="button"
          onClick={() => onSubViewChange('saved')}
          className="flex min-h-14 w-full items-center justify-between gap-3 py-4 text-left transition-colors hover:bg-surface/60"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-base font-semibold text-foreground">
                {UI_COPY.activities.savedQuestions.title}
              </p>
              <span className="font-mono text-xs text-muted-foreground">
                {flaggedQuestions.length} saved
              </span>
            </div>
            <p className="mt-1 text-sm leading-snug text-secondary">
              {UI_COPY.activities.savedQuestions.guidance}
            </p>
          </div>
          <ChevronRight
            aria-hidden="true"
            className="h-5 w-5 shrink-0 text-muted-foreground"
          />
        </button>
      </div>
    </div>
  );
}
