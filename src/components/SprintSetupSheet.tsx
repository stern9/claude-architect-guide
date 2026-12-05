import { useId, useState, type FormEvent } from 'react';
import { ArrowLeft, CalendarDays, CircleHelp, Info } from 'lucide-react';
import { UI_COPY } from '../copy';
import {
  computeSprintSchedule,
  defaultExamDate,
  formatUtcOffset,
  localDayDiff,
  parseLocalExamTime,
} from '../engine/sprint';

interface SprintSetupSheetProps {
  /** First run: no back button, opt-out is the alternative. */
  isFirstRun: boolean;
  /** ISO timestamp of the currently saved exam (when editing). */
  currentExamAt?: string;
  isSprintOn: boolean;
  onSave: (examAtIso: string) => void;
  onOptOut: () => void;
  onClose: () => void;
  /** Opens "How to use this app". */
  onOpenGuide: () => void;
}

function toDateInput(date: Date): string {
  const y = String(date.getFullYear()).padStart(4, '0');
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function toTimeInput(date: Date): string {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

export function SprintSetupSheet({
  isFirstRun,
  currentExamAt,
  isSprintOn,
  onSave,
  onOptOut,
  onClose,
  onOpenGuide,
}: SprintSetupSheetProps) {
  const id = useId();
  // Prefill a saved exam date (also after opting out) while it is still in the future.
  const initial =
    currentExamAt && Date.parse(currentExamAt) > Date.now()
      ? new Date(currentExamAt)
      : defaultExamDate(new Date());
  const [dateValue, setDateValue] = useState(() => toDateInput(initial));
  const [timeValue, setTimeValue] = useState(() => toTimeInput(initial));
  const [submitted, setSubmitted] = useState(false);

  const now = new Date();
  const parsed = parseLocalExamTime(dateValue, timeValue);
  const examAt = parsed.status === 'ok' || parsed.status === 'ambiguous' ? parsed.date : null;
  const daysAway = examAt ? localDayDiff(now, examAt) : null;
  const error =
    parsed.status === 'nonexistent'
      ? 'That time is skipped when the clocks change on this date. Pick another time.'
      : !examAt
        ? 'Enter a date and a time.'
        : examAt.getTime() <= now.getTime()
          ? 'Pick a time in the future.'
          : null;
  const ambiguityNote =
    parsed.status === 'ambiguous'
      ? `This time happens twice on this date because the clocks go back. The plan uses the first one (${formatUtcOffset(parsed.date)}); the second is ${formatUtcOffset(parsed.later)}. Check the time zone on your booking confirmation.`
      : null;

  // Preview of a full week ending on the chosen (or default) exam date, with the
  // go/no-go steps already placed before the 48-hour planning deadline.
  const previewExam = examAt && !error ? examAt : defaultExamDate(now);
  const previewStart = new Date(previewExam);
  previewStart.setDate(previewStart.getDate() - 6);
  const weekPreview = computeSprintSchedule(
    { examAt: previewExam.toISOString(), startedAt: previewStart.toISOString() },
    now,
  ).days;

  let preview: string | null = null;
  if (examAt && !error && daysAway !== null) {
    const when = examAt.toLocaleString(undefined, {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
    if (daysAway === 6) {
      preview = `Exam on ${when}. Today is Day 1 of 7 — the full plan fits.`;
    } else if (daysAway > 6) {
      preview = `Exam on ${when}. Your 7-day plan starts in ${daysAway - 6} ${daysAway - 6 === 1 ? 'day' : 'days'}; until then, use Free study.`;
    } else if (daysAway === 0) {
      preview = `Exam is today (${when}). The plan shrinks to exam-day steps only.`;
    } else {
      preview = `Exam on ${when}. You have ${daysAway + 1} days including exam day, so the plan is merged to keep the must-do steps.`;
    }
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(true);
    if (!examAt || error) return;
    onSave(examAt.toISOString());
  };

  const inputClass =
    'mt-1 block min-h-12 w-full rounded-xl border border-border-strong bg-surface px-3 text-base text-foreground focus-visible:border-accent';

  return (
    <div className="space-y-5 px-4 pt-safe pb-nav-clearance">
      <header className="pt-1">
        {!isFirstRun && (
          <button
            type="button"
            onClick={onClose}
            className="mb-3 inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-border-subtle bg-surface px-3 py-2 text-sm font-medium text-foreground transition-colors hover:border-border-strong hover:bg-surface-elevated"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            <span>Back</span>
          </button>
        )}
        <p className="text-xs font-semibold tracking-wide text-accent uppercase">
          {UI_COPY.activities.sprint.title}
        </p>
        <h1
          tabIndex={-1}
          className="mt-0.5 text-2xl leading-tight font-bold tracking-tight text-foreground outline-none"
        >
          {UI_COPY.sprintSetup.heading}
        </h1>
        <p className="mt-2 text-base leading-relaxed text-secondary">
          {UI_COPY.sprintSetup.intro}
        </p>
      </header>

      <form noValidate onSubmit={handleSubmit} className="space-y-4" aria-describedby={`${id}-preview`}>
        <div className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-[3fr_2fr]">
          <label className="block text-sm font-semibold text-foreground" htmlFor={`${id}-date`}>
            Exam date
            <input
              id={`${id}-date`}
              type="date"
              required
              min={toDateInput(now)}
              value={dateValue}
              onChange={(event) => setDateValue(event.currentTarget.value)}
              aria-invalid={submitted && Boolean(error)}
              aria-describedby={submitted && error ? `${id}-error` : undefined}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-semibold text-foreground" htmlFor={`${id}-time`}>
            Start time
            <input
              id={`${id}-time`}
              type="time"
              required
              step={300}
              value={timeValue}
              onChange={(event) => setTimeValue(event.currentTarget.value)}
              aria-invalid={submitted && Boolean(error)}
              aria-describedby={submitted && error ? `${id}-error` : undefined}
              className={inputClass}
            />
          </label>
        </div>

        <div id={`${id}-preview`} aria-live="polite">
          {error ? (
            submitted && (
              <p id={`${id}-error`} role="alert" className="text-sm font-medium text-danger">
                {error}
              </p>
            )
          ) : (
            preview && (
              <p className="flex items-start gap-2 rounded-xl border border-border-subtle bg-surface p-3 text-sm leading-relaxed text-secondary">
                <CalendarDays aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <span>{preview}</span>
              </p>
            )
          )}
          {!error && ambiguityNote && (
            <p className="mt-2 text-sm leading-relaxed text-secondary">{ambiguityNote}</p>
          )}
        </div>

        <button
          type="submit"
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-accent px-4 py-3 text-base font-semibold text-accent-foreground transition-colors hover:brightness-105"
        >
          {isSprintOn ? 'Save exam date' : 'Start my 7-day plan'}
        </button>
        <button
          type="button"
          onClick={onOptOut}
          className="flex min-h-12 w-full items-center justify-center rounded-xl border border-border-subtle bg-surface px-4 py-3 text-base font-semibold text-secondary transition-colors hover:border-border-strong hover:text-foreground"
        >
          {isSprintOn ? 'Turn off the 7-day plan' : UI_COPY.sprintSetup.optOut}
        </button>
        <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
          <Info aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            You can change this any time from Settings. Opting out keeps the
            regular study path: one lesson and a few questions a day.
          </span>
        </p>
      </form>

      <section aria-labelledby={`${id}-plan`} className="space-y-2 border-t border-border-subtle pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id={`${id}-plan`} className="text-sm font-semibold text-foreground">
            What the 7 days look like
          </h2>
          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            <CircleHelp aria-hidden="true" className="h-4 w-4" />
            <span>How this works</span>
          </button>
        </div>
        <ol className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-surface">
          {weekPreview.map((day) => (
            <li key={day.day} className="flex gap-3 px-4 py-2.5">
              <span className="w-10 shrink-0 font-mono text-xs font-semibold text-accent">
                Day {day.day}
              </span>
              <span className="min-w-0 text-sm leading-snug">
                <span className="block font-semibold text-foreground">{day.theme}</span>
                <span className="block text-xs text-muted-foreground">{day.summary}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
