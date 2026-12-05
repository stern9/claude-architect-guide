import { ArrowLeft, ChevronRight } from 'lucide-react';

interface SprintGuideSheetProps {
  onClose: () => void;
  onOpenTips: () => void;
  onOpenSetup: () => void;
}

const TABS: { name: string; what: string; when: string }[] = [
  {
    name: 'Today',
    what: 'Your day of the 7-day plan: a checklist where every step has a button that opens the right screen.',
    when: 'Start here every day.',
  },
  {
    name: 'Learn',
    what: 'Lessons (30, each with a deep dive), Scenarios (6 playbooks) and Laptop Labs (4).',
    when: 'Days 2–5.',
  },
  {
    name: 'Review',
    what: 'Mistake Patterns, Exam vs. Live Docs (drift cards) and the must-memorize fact sheet.',
    when: 'Evenings, Day 6 and Day 7.',
  },
  {
    name: 'Practice',
    what: 'Quick drills, Original → Twist pairs, timed scenarios, and Full exams: Mock A, Mock B, Exam Simulation and Cold Checkpoint.',
    when: 'Days 1, 4 and 6.',
  },
];

const RULES: { title: string; body: string }[] = [
  {
    title: 'Take Mock Exam A before anything else',
    body: 'Take Mock A before studying to measure your starting point. Studying first makes the baseline look better than you are.',
  },
  {
    title: 'Only the first sitting of each fixed mock counts toward readiness',
    body: 'Mock A and Mock B stay hidden from all other practice until you submit them. Once you start one, you can resume it or end and submit it, but not discard it. Retake scores are inflated because you have seen the questions.',
  },
  {
    title: 'The Cold Checkpoint is one time only',
    body: 'Save it for your Go/No-go day: the latest study day whose local 14:00 is at or before your 48-hour planning deadline (Day 5 for most afternoon exams, Day 4 for most morning exams). Today shows the exact deadline. Its score drives the go/no-go card, which is a rule of thumb, not a pass prediction.',
  },
  {
    title: 'Labs happen on your laptop',
    body: 'Each lab is a short brief. Build it in your terminal with Claude Code, the Agent SDK or the API, then tick it here. Ticking alone teaches nothing.',
  },
  {
    title: 'The official exam guide wins',
    body: 'All practice questions are original and unofficial. Where live docs have changed since the guide (drift cards), answer the way the guide expects.',
  },
];

const SECTION = 'space-y-3 py-5';
const H2 = 'text-base font-semibold text-foreground';
const P = 'text-base leading-relaxed text-secondary';

export function SprintGuideSheet({ onClose, onOpenTips, onOpenSetup }: SprintGuideSheetProps) {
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
        <header className="py-5">
          <h1 tabIndex={-1} className="text-2xl font-bold tracking-tight text-foreground outline-none">
            How to use this app
          </h1>
          <p className="mt-1.5 text-base leading-relaxed text-secondary">
            Two minutes to read. After that, just open Today each day and work down the list.
          </p>
        </header>

        <section className={SECTION}>
          <h2 className={H2}>Your daily routine</h2>
          <ol className="space-y-2.5">
            {[
              'Open Today. The header shows which day of 7 you are on and the countdown to your exam.',
              'Work through the checklist from top to bottom. Each step shows why it matters and roughly how long it takes.',
              'Tap a step’s button. It opens the exact screen: a domain’s lessons, a lab, a mock exam or an outside link.',
              'Steps the app can detect tick themselves (a submitted mock, every lesson in a domain opened). For the rest, tap “Mark done”.',
              'Tap another day in the 7-day strip to preview it. Missed a day? Its must-dos stay on that day and a “still open” reminder appears on Today so you can catch up.',
            ].map((text, index) => (
              <li key={text} className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-accent font-mono text-xs font-semibold text-accent">
                  {index + 1}
                </span>
                <span className={P}>{text}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className={SECTION}>
          <h2 className={H2}>Where things live</h2>
          <dl className="divide-y divide-border-subtle border-y border-border-subtle">
            {TABS.map((tab) => (
              <div key={tab.name} className="py-3">
                <dt className="text-sm font-semibold text-foreground">{tab.name}</dt>
                <dd className="mt-0.5 text-sm leading-relaxed text-secondary">{tab.what}</dd>
                <dd className="mt-0.5 text-xs text-muted-foreground">{tab.when}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={SECTION}>
          <h2 className={H2}>Five rules that keep your scores honest</h2>
          <ul className="space-y-3">
            {RULES.map((rule) => (
              <li key={rule.title} className="rounded-2xl border border-border-subtle bg-surface p-4">
                <p className="text-sm font-semibold text-foreground">{rule.title}</p>
                <p className="mt-1 text-sm leading-relaxed text-secondary">{rule.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className={SECTION}>
          <h2 className={H2}>Progress and backups</h2>
          <p className={P}>
            There is no account. Progress is saved only in this browser on this device, and the app works offline.
            Use the settings button (top right of Today) to export a backup at the end of each day, and to import it
            if you switch devices.
          </p>
        </section>

        <section className="space-y-2 py-5">
          {[
            { label: 'Exam tips', hint: 'Habits that save points on test day.', onClick: onOpenTips },
            { label: 'Change exam date', hint: 'Re-plan the 7 days, or turn sprint mode off.', onClick: onOpenSetup },
          ].map((link) => (
            <button
              key={link.label}
              type="button"
              onClick={link.onClick}
              className="flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border border-border-subtle bg-surface p-4 text-left transition-colors hover:border-border-strong"
            >
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-foreground">{link.label}</span>
                <span className="block text-xs text-muted-foreground">{link.hint}</span>
              </span>
              <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-muted-foreground" />
            </button>
          ))}
        </section>
      </div>
    </div>
  );
}
