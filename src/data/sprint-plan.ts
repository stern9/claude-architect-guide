import type { DomainId, ScenarioId } from '../types/content';
import type { FixedMockId } from './mock-exams';

/**
 * 7-Day Sprint plan. Edit this file to change what each day asks for.
 *
 * Days are counted back from the exam date: the exam itself is Day 7, so Day 1 is
 * six calendar days before it. If a learner starts with fewer days left, the engine
 * (src/engine/sprint.ts) merges the remaining days and keeps only `mustDo` steps.
 */

export const EXAM_GUIDE_PDF_URL =
  'https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf';
export const PEARSON_VUE_URL = 'https://www.pearsonvue.com/us/en/anthropic.html';
export const CERT_FAQ_URL = 'https://anthropic-partners.skilljar.com/page/faq-certifications';

/** Where a step's main button takes the learner. */
export type SprintAction =
  | { kind: 'fixed-mock'; formId: FixedMockId }
  | { kind: 'fixed-mock-review'; formId: FixedMockId }
  | { kind: 'checkpoint' }
  | { kind: 'simulation' }
  | { kind: 'lessons'; domainId: DomainId }
  | { kind: 'lab'; labId: string }
  | { kind: 'mistake-patterns' }
  | { kind: 'drift-cards' }
  | { kind: 'fact-sheet'; domainIds?: DomainId[] }
  | { kind: 'scenario-practice'; scenarioIds: ScenarioId[] }
  | { kind: 'flip-pairs' }
  | { kind: 'external'; url: string }
  | { kind: 'exam-tips' }
  /** The step is a checklist only; its card holds everything (no deep link). */
  | { kind: 'none' };

/** How the app knows a step is done without a manual tick. */
export type SprintAutoComplete =
  | { kind: 'fixed-mock-submitted'; formId: FixedMockId }
  | { kind: 'checkpoint-taken' }
  | { kind: 'lessons-opened'; domainId: DomainId }
  | { kind: 'lab-completed'; labId: string }
  | { kind: 'manual' };

export interface SprintLink {
  label: string;
  url: string;
}

export interface SprintStep {
  /** Stable id: manual ticks are stored against it. Never reuse an id for a different step. */
  id: string;
  title: string;
  /** One line: why this step matters. */
  why: string;
  minutes: number;
  /** Must-do steps survive when days are merged for a shorter sprint. */
  mustDo: boolean;
  action: SprintAction;
  actionLabel: string;
  autoComplete: SprintAutoComplete;
  /** Short sub-items shown as a checklist inside the card. */
  checklist?: string[];
  /** Extra outbound links (open in a new tab). */
  links?: SprintLink[];
  /** A command to copy, rendered as code. */
  command?: string;
  /** A caution shown before the main button. */
  warning?: string;
  /**
   * Part of the go/no-go decision (Cold Checkpoint + card). The engine moves these steps to
   * the latest study day whose local 14:00 is at or before the 48-hour planning deadline.
   */
  decision?: boolean;
  /** Special inline widgets rendered by the Today view. */
  widget?: 'weakest-domains' | 'go-no-go' | 'change-deadline';
}

export interface SprintDayPlan {
  day: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  theme: string;
  /** One sentence shown under the day header. */
  summary: string;
  steps: SprintStep[];
}

export const SPRINT_PLAN: SprintDayPlan[] = [
  {
    day: 1,
    theme: 'Baseline',
    summary: 'Lock in exam logistics, set up your tools, and measure where you start with a cold mock.',
    steps: [
      {
        id: 'd1-logistics',
        title: 'Book and confirm your exam',
        why: 'Eligibility and booking problems can take days to fix, so start them first.',
        minutes: 30,
        mustDo: true,
        action: { kind: 'external', url: CERT_FAQ_URL },
        actionLabel: 'Open the certification FAQ',
        autoComplete: { kind: 'manual' },
        checklist: [
          'Booking now starts from Anthropic Partner Academy: sign in there with your company email and open the exam to reach Pearson (no separate Pearson username). New company domains take 7–10 days.',
          'Make sure your profile name exactly matches your government ID.',
          'Book the exam and note your change/cancel cut-off: 48 hours before for a test centre, 1 hour before for online (OnVUE). Check your booking confirmation.',
          'Rescheduling keeps your booked price. Switching between online and test centre means cancelling and rebooking at the current price.',
          'Run the OnVUE system test on the computer and network you will use.',
        ],
        links: [{ label: 'Pearson VUE: Anthropic exams', url: PEARSON_VUE_URL }],
        widget: 'change-deadline',
      },
      {
        id: 'd1-setup',
        title: 'Set up your hands-on tools',
        why: 'The labs later this week need these working, and setup is slow to debug under pressure.',
        minutes: 30,
        mustDo: true,
        action: { kind: 'external', url: 'https://code.claude.com/docs/en/agent-sdk/overview' },
        actionLabel: 'Open Agent SDK docs',
        autoComplete: { kind: 'manual' },
        checklist: [
          'Create an API key on the Claude Developer Platform.',
          'Install Claude Code and confirm it starts.',
          'Install the Agent SDK for your language.',
          'Connect one MCP server.',
        ],
        links: [{ label: 'Claude Code docs', url: 'https://code.claude.com/docs/en/common-workflows' }],
      },
      {
        id: 'd1-mock-a',
        title: 'Take Mock Exam A cold',
        why: 'A cold, timed baseline shows your real weak spots before studying hides them.',
        minutes: 120,
        mustDo: true,
        action: { kind: 'fixed-mock', formId: 'mock-a' },
        actionLabel: 'Start Mock Exam A',
        autoComplete: { kind: 'fixed-mock-submitted', formId: 'mock-a' },
        warning:
          'Before this, do NOT open lessons, lesson checks, the 5-question diagnostic, or daily practice. Seeing answers first makes the baseline look better than it is.',
      },
      {
        id: 'd1-review-misses',
        title: 'Review your misses and note your 2 weakest domains',
        why: 'Your two weakest domains decide where the extra time goes on Days 2–6.',
        minutes: 40,
        mustDo: true,
        action: { kind: 'fixed-mock-review', formId: 'mock-a' },
        actionLabel: 'Review Mock A answers',
        autoComplete: { kind: 'manual' },
        widget: 'weakest-domains',
      },
      {
        id: 'd1-batch-job',
        title: 'Submit a tiny Message Batches job tonight',
        why: 'Batch results can take up to 24 hours, so start it now and collect it in Lab 3 on Day 5.',
        minutes: 15,
        mustDo: false,
        action: { kind: 'lab', labId: 'lab-3-extraction-batch' },
        actionLabel: 'Open Lab 3',
        autoComplete: { kind: 'manual' },
        links: [{ label: 'Batch processing docs', url: 'https://platform.claude.com/docs/en/build-with-claude/batch-processing' }],
      },
    ],
  },
  {
    day: 2,
    theme: 'Agentic Architecture (27%)',
    summary: 'The heaviest domain: agent loops, coordinators and subagents, hooks, and session state.',
    steps: [
      {
        id: 'd2-lessons',
        title: 'Read the Domain 1 lessons',
        why: 'Domain 1 is 27% of the exam: about 16 of 60 questions.',
        minutes: 90,
        mustDo: true,
        action: { kind: 'lessons', domainId: 'agentic-architecture' },
        actionLabel: 'Open Domain 1 lessons',
        autoComplete: { kind: 'lessons-opened', domainId: 'agentic-architecture' },
        checklist: ['Open all 7 lessons.'],
      },
      {
        id: 'd2-lab-1',
        title: 'Run Lab 1: agent loop with a compliance gate',
        why: 'Building the gate once makes "enforce it in code, not the prompt" answers obvious.',
        minutes: 75,
        mustDo: true,
        action: { kind: 'lab', labId: 'lab-1-agent-gate' },
        actionLabel: 'Open Lab 1',
        autoComplete: { kind: 'lab-completed', labId: 'lab-1-agent-gate' },
      },
      {
        id: 'd2-scenarios',
        title: 'Timed practice: Customer Support + Multi-Agent Research',
        why: 'These two scenarios lead with Domain 1; practice at exam pace.',
        minutes: 30,
        mustDo: true,
        action: { kind: 'scenario-practice', scenarioIds: ['customer-support-agent', 'multi-agent-research'] },
        actionLabel: 'Start timed practice',
        autoComplete: { kind: 'manual' },
      },
      {
        id: 'd2-mistakes',
        title: 'Review your Mistake Patterns',
        why: 'Seeing why wrong answers tempted you stops the same trap from catching you twice.',
        minutes: 15,
        mustDo: false,
        action: { kind: 'mistake-patterns' },
        actionLabel: 'Open Mistake Patterns',
        autoComplete: { kind: 'manual' },
      },
    ],
  },
  {
    day: 3,
    theme: 'Tools & MCP (18%)',
    summary: 'Tool descriptions, structured MCP errors, tool choice, and wiring MCP servers into Claude Code.',
    steps: [
      {
        id: 'd3-lessons',
        title: 'Read the Domain 2 lessons',
        why: 'Domain 2 is 18% of the exam: about 11 of 60 questions.',
        minutes: 60,
        mustDo: true,
        action: { kind: 'lessons', domainId: 'tool-design-mcp' },
        actionLabel: 'Open Domain 2 lessons',
        autoComplete: { kind: 'lessons-opened', domainId: 'tool-design-mcp' },
        checklist: ['Open all 5 lessons.'],
      },
      {
        id: 'd3-lab-4',
        title: 'Run Lab 4: coordinator, subagents, and error propagation',
        why: 'Seeing a structured error reach the coordinator makes error-handling questions easy.',
        minutes: 90,
        mustDo: true,
        action: { kind: 'lab', labId: 'lab-4-multi-agent-errors' },
        actionLabel: 'Open Lab 4',
        autoComplete: { kind: 'lab-completed', labId: 'lab-4-multi-agent-errors' },
      },
      {
        id: 'd3-mcp-add',
        title: 'Add an MCP server at project scope',
        why: 'Project scope writes a shared .mcp.json; the exam asks which scope a team should use.',
        minutes: 15,
        mustDo: false,
        action: { kind: 'external', url: 'https://code.claude.com/docs/en/mcp' },
        actionLabel: 'Open MCP docs',
        autoComplete: { kind: 'manual' },
        command: 'claude mcp add --scope project <name> -- <command>',
      },
      {
        id: 'd3-facts',
        title: 'Fact sheet: Domains 1–2',
        why: 'Exact names and flags are where near-miss answers hide.',
        minutes: 20,
        mustDo: true,
        action: { kind: 'fact-sheet', domainIds: ['agentic-architecture', 'tool-design-mcp'] },
        actionLabel: 'Open the fact sheet',
        autoComplete: { kind: 'manual' },
      },
    ],
  },
  {
    day: 4,
    theme: 'Claude Code (20%) + Prompts & Schema (20%)',
    summary: 'Two 20% domains: Claude Code configuration and CI, then prompts, schemas, and batches.',
    steps: [
      {
        id: 'd4-lessons-d3',
        title: 'Read the Domain 3 lessons',
        why: 'Domain 3 is 20% of the exam: about 12 of 60 questions.',
        minutes: 60,
        mustDo: true,
        action: { kind: 'lessons', domainId: 'claude-code-config' },
        actionLabel: 'Open Domain 3 lessons',
        autoComplete: { kind: 'lessons-opened', domainId: 'claude-code-config' },
      },
      {
        id: 'd4-lessons-d4',
        title: 'Read the Domain 4 lessons',
        why: 'Domain 4 is 20% of the exam: about 12 of 60 questions.',
        minutes: 60,
        mustDo: true,
        action: { kind: 'lessons', domainId: 'prompt-engineering-structured-output' },
        actionLabel: 'Open Domain 4 lessons',
        autoComplete: { kind: 'lessons-opened', domainId: 'prompt-engineering-structured-output' },
      },
      {
        id: 'd4-lab-2',
        title: 'Run Lab 2: rules, skills, and headless CI',
        why: 'Configuring CLAUDE.md, rules, and claude -p yourself beats memorizing file paths.',
        minutes: 60,
        mustDo: true,
        action: { kind: 'lab', labId: 'lab-2-claude-code-config' },
        actionLabel: 'Open Lab 2',
        autoComplete: { kind: 'lab-completed', labId: 'lab-2-claude-code-config' },
      },
      {
        id: 'd4-flips',
        title: 'Practice Original → Twist pairs',
        why: 'Seeing one changed fact flip the right answer trains you to find the deciding constraint.',
        minutes: 25,
        mustDo: false,
        action: { kind: 'flip-pairs' },
        actionLabel: 'Open Twist pairs',
        autoComplete: { kind: 'manual' },
      },
      {
        id: 'd4-guide-s8',
        title: 'Do the Exam Guide §8 exercises',
        why: 'The official exercises show the kind of design reasoning the exam rewards.',
        minutes: 30,
        mustDo: false,
        action: { kind: 'external', url: EXAM_GUIDE_PDF_URL },
        actionLabel: 'Open Exam Guide (PDF)',
        autoComplete: { kind: 'manual' },
      },
    ],
  },
  {
    day: 5,
    // The engine appends " + Go/No-go" to whichever day hosts the decision steps below
    // (the latest study day whose local 14:00 is at or before the 48-hour planning deadline:
    // Day 5 for most afternoon exams, Day 4 for most morning exams).
    theme: 'Context & Reliability (15%)',
    summary: 'Finish the last domain and collect your batch results.',
    steps: [
      {
        id: 'd5-lessons',
        title: 'Read the Domain 5 lessons',
        why: 'Domain 5 is 15% of the exam: about 9 of 60 questions.',
        minutes: 60,
        mustDo: true,
        action: { kind: 'lessons', domainId: 'context-management-reliability' },
        actionLabel: 'Open Domain 5 lessons',
        autoComplete: { kind: 'lessons-opened', domainId: 'context-management-reliability' },
      },
      {
        id: 'd5-lab-3',
        title: 'Run Lab 3: collect your batch results',
        why: 'Finishing the batch job you started on Day 1 makes batch timing questions concrete.',
        minutes: 75,
        mustDo: true,
        action: { kind: 'lab', labId: 'lab-3-extraction-batch' },
        actionLabel: 'Open Lab 3',
        autoComplete: { kind: 'lab-completed', labId: 'lab-3-extraction-batch' },
      },
      {
        id: 'd5-checkpoint',
        title: 'Take the Cold Checkpoint',
        why: '30 sealed questions you have never seen: the honest input for your go/no-go call.',
        minutes: 60,
        mustDo: true,
        action: { kind: 'checkpoint' },
        actionLabel: 'Start Cold Checkpoint',
        autoComplete: { kind: 'checkpoint-taken' },
        decision: true,
        warning: 'One time only. Sit somewhere quiet; the 60-minute clock keeps running if you leave.',
      },
      {
        id: 'd5-go-no-go',
        title: 'Read your Go/No-go card and decide',
        why: 'Deciding before the 48-hour planning deadline keeps every rescheduling option open.',
        minutes: 10,
        mustDo: true,
        action: { kind: 'none' },
        actionLabel: '',
        autoComplete: { kind: 'manual' },
        decision: true,
        widget: 'go-no-go',
      },
    ],
  },
  {
    day: 6,
    theme: 'Second full mock + remediation',
    summary: 'Run Mock Exam B under real timing, then spend the rest of the day on your weakest domains.',
    steps: [
      {
        id: 'd6-mock-b',
        title: 'Take Mock Exam B timed',
        why: 'A second fixed form you have never seen confirms your Day 1 baseline improved.',
        minutes: 120,
        mustDo: true,
        action: { kind: 'fixed-mock', formId: 'mock-b' },
        actionLabel: 'Start Mock Exam B',
        autoComplete: { kind: 'fixed-mock-submitted', formId: 'mock-b' },
        warning: 'Sit it in one go with a 120-minute timer, like the real exam.',
      },
      {
        id: 'd6-remediate',
        title: 'Remediate your weakest domains',
        why: 'Drilling the traps that still catch you is the fastest last-day gain.',
        minutes: 60,
        mustDo: true,
        action: { kind: 'mistake-patterns' },
        actionLabel: 'Open Mistake Patterns',
        autoComplete: { kind: 'manual' },
      },
      {
        id: 'd6-guide-s9',
        title: 'Exam Guide §9 sample questions, answers covered',
        why: 'Official samples are the closest preview of real question style.',
        minutes: 30,
        mustDo: false,
        action: { kind: 'external', url: EXAM_GUIDE_PDF_URL },
        actionLabel: 'Open Exam Guide (PDF)',
        autoComplete: { kind: 'manual' },
      },
      {
        id: 'd6-facts',
        title: 'Full fact sheet pass',
        why: 'One complete read the day before keeps exact names fresh.',
        minutes: 30,
        mustDo: true,
        action: { kind: 'fact-sheet' },
        actionLabel: 'Open the fact sheet',
        autoComplete: { kind: 'manual' },
      },
      {
        id: 'd6-simulation',
        title: 'Optional: Exam Simulation for pacing only',
        why: 'Only if you want more pacing practice; it reuses practice items, so ignore the score.',
        minutes: 120,
        mustDo: false,
        action: { kind: 'simulation' },
        actionLabel: 'Start Exam Simulation',
        autoComplete: { kind: 'manual' },
      },
    ],
  },
  {
    day: 7,
    theme: 'Exam day',
    summary: 'Light review only, then the exam. No new mocks today.',
    steps: [
      {
        id: 'd7-facts',
        title: 'Light review: fact sheet',
        why: 'A calm skim, not cramming: 15–20 minutes is plenty.',
        minutes: 20,
        mustDo: true,
        action: { kind: 'fact-sheet' },
        actionLabel: 'Open the fact sheet',
        autoComplete: { kind: 'manual' },
      },
      {
        id: 'd7-drift',
        title: 'Light review: Exam vs. Live Docs cards',
        why: 'Answer as the Exam Guide expects where live docs have drifted.',
        minutes: 15,
        mustDo: true,
        action: { kind: 'drift-cards' },
        actionLabel: 'Open drift cards',
        autoComplete: { kind: 'manual' },
      },
      {
        id: 'd7-logistics',
        title: 'Exam logistics check',
        why: 'Check-in problems are the most avoidable way to lose an attempt.',
        minutes: 15,
        mustDo: true,
        action: { kind: 'exam-tips' },
        actionLabel: 'Read exam tips',
        autoComplete: { kind: 'manual' },
        checklist: [
          'Government ID ready; the name matches your booking.',
          'Quiet, clear room and desk; phone out of reach.',
          'Check in early, as your Pearson confirmation email describes.',
        ],
      },
      {
        id: 'd7-exam',
        title: 'Take the exam',
        why: 'Pace about 2 minutes per question; give slow items your best answer and move on.',
        minutes: 120,
        mustDo: true,
        action: { kind: 'none' },
        actionLabel: '',
        autoComplete: { kind: 'manual' },
      },
    ],
  },
];

/** Persistent exam-taking tips (Today → Exam tips). */
export const EXAM_TIPS: { title: string; body: string }[] = [
  {
    title: 'Never eliminate options by length',
    body: 'Correct answers are not reliably the longest or the most detailed. Judge each option on what it does.',
  },
  {
    title: 'Read "Select two" and "Select three"',
    body: 'Multi-select items say how many to pick, so count your picks before moving on. The official scoring method isn’t published; this app scores multi-select all-or-nothing.',
  },
  {
    title: 'Answer as the Exam Guide expects',
    body: 'Scenario questions reward the guide’s preferred architecture even where live docs have drifted. Check the Exam vs. Live Docs cards.',
  },
  {
    title: 'Pace 2 minutes per question',
    body: '60 questions in 120 minutes. If one takes longer, pick your best answer and move on so the clock stays on your side.',
  },
];
