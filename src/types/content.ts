import { z } from 'zod';

/**
 * Authoritative content & progress contract for Claude Architect Guide (CCAR-F v1.1).
 * Every domain brief, deep-dive lesson, Scenario Playbook, Flip pair, Drift card,
 * and exam item validates against this schema.
 */

export const CONTENT_PACK_VERSION = '2026.12.01-v2.0-exam-readiness';
export const EXAM_GUIDE_VERSION = '1.1 (November 2026)';

export const DomainIdSchema = z.enum([
  'agentic-architecture',
  'tool-design-mcp',
  'claude-code-config',
  'prompt-engineering-structured-output',
  'context-management-reliability',
]);
export type DomainId = z.infer<typeof DomainIdSchema>;

export const ScenarioIdSchema = z.enum([
  'customer-support-agent',
  'code-generation-claude-code',
  'multi-agent-research',
  'developer-productivity-tooling',
  'claude-code-ci-cd',
  'structured-data-extraction',
]);
export type ScenarioId = z.infer<typeof ScenarioIdSchema>;

export const DriftStatusSchema = z.enum(['aligned', 'guide-only', 'drift']);
export type DriftStatus = z.infer<typeof DriftStatusSchema>;

export const TrapCategorySchema = z.enum([
  'prompt-as-guarantee',
  'over-engineering-hook-overkill',
  'wrong-layer-or-scope',
  'silent-suppression-context-loss',
  'convention-or-drift-confusion',
  'uncalibrated-proxy-or-metric',
]);
export type TrapCategory = z.infer<typeof TrapCategorySchema>;

export const TRAP_LABELS: Record<TrapCategory, { label: string; short: string; tip: string }> = {
  'prompt-as-guarantee': {
    label: 'Relies on a prompt to enforce a rule',
    short: 'Relies on a prompt',
    tip: 'Prompts have a non-zero failure rate. Enforce mandatory financial, security, or ordering rules in code.',
  },
  'over-engineering-hook-overkill': {
    label: 'More machinery than needed',
    short: 'More machinery than needed',
    tip: 'Match the fix to the failure cost. Clarify tool descriptions or prompt criteria before adding hooks or extra agents.',
  },
  'wrong-layer-or-scope': {
    label: 'Fixes the symptom, not the source',
    short: 'Fixes symptom, not source',
    tip: 'Fix problems at the source (narrow the tool, scope .claude/rules/, use Explore/Plan mode) instead of patching symptoms downstream.',
  },
  'silent-suppression-context-loss': {
    label: 'Hides an error or loses context',
    short: 'Hides error or context',
    tip: 'Propagate structured errors and preserve facts and provenance; never swallow failures as empty results or let context rot.',
  },
  'convention-or-drift-confusion': {
    label: 'Uses the wrong Claude setting',
    short: 'Wrong Claude setting',
    tip: 'Watch exact Claude-native paths, flags, and Exam Guide v1.1 vs. current-doc differences.',
  },
  'uncalibrated-proxy-or-metric': {
    label: 'Trusts an unreliable signal',
    short: 'Unreliable signal',
    tip: 'Avoid sentiment scores, raw self-reported confidence for escalation, or hallucinated defaults; use explicit triggers or labeled calibration.',
  },
};

export const CitationSchema = z.object({
  title: z.string().min(3),
  url: z.string().url(),
  anchor: z.string().min(1),
  excerpt: z.string().min(12),
  authority: z.enum(['exam-guide-v1.1', 'live-docs', 'anthropic-research']),
  verifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});
export type Citation = z.infer<typeof CitationSchema>;

export const AntiPatternRowSchema = z.object({
  temptingChoice: z.string().min(8),
  whyItFails: z.string().min(12),
  trap: TrapCategorySchema,
});
export type AntiPatternRow = z.infer<typeof AntiPatternRowSchema>;

export const TaskDeepDiveSchema = z.object({
  explanation: z.string().min(80),
  workedExample: z.object({
    title: z.string().min(6),
    scenario: z.string().min(30),
    decision: z.string().min(20),
    why: z.string().min(30),
  }),
  decisionChecklist: z.array(z.string().min(10)).min(3).max(6),
});
export type TaskDeepDive = z.infer<typeof TaskDeepDiveSchema>;

export const TaskBriefSchema = z.object({
  id: z.string().regex(/^[1-5]\.[1-7]$/),
  domainId: DomainIdSchema,
  title: z.string().min(6),
  oneLineRule: z.string().min(12),
  mentalModel: z.string().min(40),
  keyMechanics: z.array(z.string().min(8)).min(2).max(8),
  antiPatterns: z.array(AntiPatternRowSchema).min(2).max(3),
  codeSnippet: z
    .object({
      label: z.string().min(2),
      code: z.string().min(8),
    })
    .optional(),
  deepDive: TaskDeepDiveSchema.optional(),
  driftStatus: DriftStatusSchema,
  driftNote: z.string().optional(),
  citations: z.array(CitationSchema).min(1),
});
export type TaskBrief = z.infer<typeof TaskBriefSchema>;

export const ScenarioPlaybookSchema = z.object({
  scenarioId: ScenarioIdSchema,
  overview: z.string().min(60),
  architecturePattern: z.string().min(40),
  keyToolsAndFiles: z.array(z.string().min(4)).min(3).max(7),
  typicalFailureModes: z.array(z.string().min(15)).min(3).max(5),
  primaryTaskIds: z.array(z.string().regex(/^[1-5]\.[1-7]$/)).min(3).max(8),
  examLens: z.string().min(30),
});
export type ScenarioPlaybook = z.infer<typeof ScenarioPlaybookSchema>;

export const OptionIdSchema = z.enum(['A', 'B', 'C', 'D', 'E']);
/** 'mock' = fixed mock-exam forms (Mock Exam A/B); kept unseen until that form is submitted. */
export const QuestionPoolSchema = z.enum(['practice', 'sealed', 'mock']);
export const QuestionArtifactSchema = z.object({
  label: z.string().min(3),
  code: z.string().min(10),
});

export const QuestionOptionSchema = z.object({
  id: OptionIdSchema,
  text: z.string().min(10),
  isCorrect: z.boolean(),
  rationale: z.string().min(15),
  trapIfWrong: TrapCategorySchema.optional(),
});
export type QuestionOption = z.infer<typeof QuestionOptionSchema>;

export const QuestionItemSchema = z.object({
  id: z.string().min(4),
  pairId: z.string().optional(),
  pool: QuestionPoolSchema.optional(),
  artifact: QuestionArtifactSchema.optional(),
  variant: z.enum(['base', 'flipped', 'standalone']).default('standalone'),
  flippedFactSummary: z.string().optional(),
  taskId: z.string().regex(/^[1-5]\.[1-7]$/),
  domainId: DomainIdSchema,
  scenarioId: ScenarioIdSchema,
  selectCount: z.number().int().min(1).max(3),
  scenarioBrief: z.string().min(30),
  stem: z.string().min(20),
  decisiveConstraint: z.string().min(10),
  options: z.array(QuestionOptionSchema).min(4).max(5),
  primaryTrap: TrapCategorySchema,
  driftStatus: DriftStatusSchema,
  driftNote: z.string().optional(),
  citations: z.array(CitationSchema).min(1),
});
export type QuestionItem = z.infer<typeof QuestionItemSchema>;

export function getQuestionFamilyId(question: Pick<QuestionItem, 'id' | 'pairId'>): string {
  return question.pairId ?? question.id;
}

export const FlipPairSchema = z.object({
  pairId: z.string().min(3),
  title: z.string().min(6),
  scenarioId: ScenarioIdSchema,
  taskId: z.string().regex(/^[1-5]\.[1-7]$/),
  domainId: DomainIdSchema,
  changedConstraintLabel: z.string().min(8),
  whyDecisionFlips: z.string().min(20),
  base: QuestionItemSchema,
  flipped: QuestionItemSchema,
});
export type FlipPair = z.infer<typeof FlipPairSchema>;

export const DriftCardSchema = z.object({
  id: z.string().regex(/^DRIFT-\d{2}$/),
  taskIds: z.array(z.string().regex(/^[1-5]\.[1-7]$/)).min(1),
  topic: z.string().min(4),
  examGuideAnswer: z.string().min(15),
  liveDocsToday: z.string().min(15),
  examTakeaway: z.string().min(15),
  citations: z.array(CitationSchema).min(1),
});
export type DriftCard = z.infer<typeof DriftCardSchema>;

export const LaptopLabSchema = z.object({
  id: z.string().min(3),
  number: z.number().int().min(1).max(6),
  title: z.string().min(6),
  domains: z.array(DomainIdSchema).min(1),
  scenarioId: ScenarioIdSchema,
  estimatedMinutes: z.number().int().min(10).max(90),
  goal: z.string().min(15),
  deliberateFailure: z.string().min(15),
  steps: z.array(z.string().min(10)).min(3).max(6),
  whatToVerify: z.string().min(15),
});
export type LaptopLab = z.infer<typeof LaptopLabSchema>;

export interface DomainMeta {
  id: DomainId;
  number: 1 | 2 | 3 | 4 | 5;
  title: string;
  shortTitle: string;
  weight: number;
  targetMockItems: number;
  plainSummary: string;
}

export interface ScenarioMeta {
  id: ScenarioId;
  number: 1 | 2 | 3 | 4 | 5 | 6;
  title: string;
  shortTitle: string;
  primaryDomains: readonly DomainId[];
  summary: string;
}

export const DOMAINS: readonly DomainMeta[] = [
  {
    id: 'agentic-architecture',
    number: 1,
    title: 'Agentic Architecture & Orchestration',
    shortTitle: 'Agentic Arch',
    weight: 27,
    targetMockItems: 16,
    plainSummary: 'Agent loops, coordinator-subagent delegation, compliance hooks, and session state.',
  },
  {
    id: 'tool-design-mcp',
    number: 2,
    title: 'Tool Design & MCP Integration',
    shortTitle: 'Tools & MCP',
    weight: 18,
    targetMockItems: 11,
    plainSummary: 'Clear tool boundaries, structured MCP errors, tool choice, MCP servers, and built-in tools.',
  },
  {
    id: 'claude-code-config',
    number: 3,
    title: 'Claude Code Configuration & Workflows',
    shortTitle: 'Claude Code',
    weight: 20,
    targetMockItems: 12,
    plainSummary: 'CLAUDE.md hierarchy, skills, path-scoped rules, Plan Mode, and headless CI runs.',
  },
  {
    id: 'prompt-engineering-structured-output',
    number: 4,
    title: 'Prompt Engineering & Structured Output',
    shortTitle: 'Prompts & Schema',
    weight: 20,
    targetMockItems: 12,
    plainSummary: 'Explicit criteria, few-shot examples, schema-enforced outputs, batches, and multi-pass review.',
  },
  {
    id: 'context-management-reliability',
    number: 5,
    title: 'Context Management & Reliability',
    shortTitle: 'Context & Reliability',
    weight: 15,
    targetMockItems: 9,
    plainSummary: 'Long-session memory, escalation rules, error propagation, calibrated review, and provenance.',
  },
] as const;

export const SCENARIOS: readonly ScenarioMeta[] = [
  {
    id: 'customer-support-agent',
    number: 1,
    title: 'Customer Support Resolution Agent',
    shortTitle: 'Support Agent',
    primaryDomains: ['agentic-architecture', 'tool-design-mcp', 'context-management-reliability'],
    summary:
      'Autonomous support resolution targeting 80%+ first-contact resolution while enforcing verification gates, refund caps, and clean human escalation.',
  },
  {
    id: 'code-generation-claude-code',
    number: 2,
    title: 'Code Generation with Claude Code',
    shortTitle: 'Code Gen',
    primaryDomains: ['claude-code-config', 'context-management-reliability'],
    summary:
      'Multi-file feature work and refactoring using CLAUDE.md hierarchies, path-scoped rules, Plan Mode, Explore subagents, and session management.',
  },
  {
    id: 'multi-agent-research',
    number: 3,
    title: 'Multi-Agent Research System',
    shortTitle: 'Multi-Agent Research',
    primaryDomains: ['agentic-architecture', 'tool-design-mcp', 'context-management-reliability'],
    summary:
      'Coordinator delegating isolated parallel subagents across heterogeneous sources with structured error propagation and strict citation provenance.',
  },
  {
    id: 'developer-productivity-tooling',
    number: 4,
    title: 'Developer Productivity with Claude',
    shortTitle: 'Dev Productivity',
    primaryDomains: ['tool-design-mcp', 'claude-code-config', 'agentic-architecture'],
    summary:
      'Team-wide Claude Code + MCP tooling (skills, commands, MCP resources, built-in tool selection, scoped access) across shared repos.',
  },
  {
    id: 'claude-code-ci-cd',
    number: 5,
    title: 'Claude Code for Continuous Integration',
    shortTitle: 'Claude Code CI/CD',
    primaryDomains: ['claude-code-config', 'prompt-engineering-structured-output'],
    summary:
      'Non-interactive headless PR review and test automation with -p, --output-format json, --json-schema, explicit criteria, and multi-pass review.',
  },
  {
    id: 'structured-data-extraction',
    number: 6,
    title: 'Structured Data Extraction',
    shortTitle: 'Data Extraction',
    primaryDomains: ['prompt-engineering-structured-output', 'context-management-reliability'],
    summary:
      'High-volume document extraction combining tool_use JSON schemas, validation-retry loops, nullable fields, Message Batches API, and calibrated human review.',
  },
] as const;

/** Persisted user progress types (stored in IndexedDB & portable JSON export) */
export type FsrsRating = 'again' | 'hard' | 'good' | 'easy';

const idSchema = z.string().min(1);
const taskIdSchema = z.string().regex(/^[1-5]\.[1-7]$/);
const timestampSchema = z.string().datetime({ offset: true }).refine(
  (value) => Number.isFinite(Date.parse(value)),
  'Expected a valid timestamp',
);
const nonnegativeNumber = z.number().finite().nonnegative();

export const AttemptRecordSchema = z.object({
  id: idSchema,
  questionId: idSchema,
  taskId: taskIdSchema,
  domainId: DomainIdSchema,
  scenarioId: ScenarioIdSchema,
  selectedOptionIds: z.array(idSchema),
  correctOptionIds: z.array(idSchema),
  isCorrect: z.boolean(),
  missedTraps: z.array(TrapCategorySchema),
  elapsedMs: nonnegativeNumber,
  mode: z.enum(['daily', 'scenario', 'flip', 'trap', 'mock', 'checkpoint', 'lesson', 'fixed-mock']),
  guessed: z.boolean().optional(),
  contentVersion: idSchema,
  timestamp: timestampSchema,
});

// Existing backups and the current Sprint UI still use this mode.
const legacySprintAttemptSchema = AttemptRecordSchema.extend({ mode: z.literal('sprint') });
const storedAttemptSchema = z.union([AttemptRecordSchema, legacySprintAttemptSchema]);
export type AttemptRecord = z.infer<typeof storedAttemptSchema>;

const taskFsrsSchema = z.object({
  taskId: taskIdSchema,
  due: timestampSchema,
  stability: nonnegativeNumber,
  difficulty: nonnegativeNumber,
  elapsedDays: nonnegativeNumber,
  scheduledDays: nonnegativeNumber,
  reps: nonnegativeNumber.int(),
  lapses: nonnegativeNumber.int(),
  state: z.number().int().min(0).max(3),
  lastReview: timestampSchema.optional(),
});
export type TaskFsrsState = z.infer<typeof taskFsrsSchema>;

/** 'mock' = randomized Exam Simulation, 'fixed-mock' = Mock Exam A/B (see `formId`). */
export const ExamModeSchema = z.enum(['mock', 'checkpoint', 'fixed-mock']);
export type ExamMode = z.infer<typeof ExamModeSchema>;

const examSessionFields = {
  mode: ExamModeSchema,
  /** Fixed mock form id ('mock-a' | 'mock-b'); absent for simulations and the checkpoint. */
  formId: idSchema.optional(),
  startedAt: timestampSchema,
  questionIds: z.array(idSchema),
  drawnScenarios: z.array(ScenarioIdSchema),
  contentVersion: z.string(),
};

export const ExamDraftSchema = z.object({
  ...examSessionFields,
  deadlineAt: timestampSchema,
  answers: z.record(z.string(), z.array(OptionIdSchema)),
  flags: z.array(z.string()),
  position: z.number().int().min(0),
  attemptIds: z.record(z.string(), z.string()),
  /**
   * Bumped by storage on every saved edit. A save or submit based on an older revision is
   * refused (another tab or a stale snapshot has newer answers). Absent on older drafts = 0.
   */
  revision: z.number().int().min(0).optional(),
});
export type ExamDraft = z.infer<typeof ExamDraftSchema>;

export const ExamResultSchema = z.object({
  ...examSessionFields,
  id: idSchema,
  completedAt: timestampSchema,
  durationMs: nonnegativeNumber,
  totalQuestions: nonnegativeNumber.int(),
  correctCount: nonnegativeNumber.int(),
  answeredCount: nonnegativeNumber.int(),
  blankCount: nonnegativeNumber.int(),
  domainBreakdown: z.record(DomainIdSchema, z.object({
    correct: nonnegativeNumber.int(),
    total: nonnegativeNumber.int(),
  })),
  /** Saved so a finished exam can be reopened for answer review (absent on older results). */
  answers: z.record(z.string(), z.array(OptionIdSchema)).optional(),
  flags: z.array(z.string()).optional(),
  /**
   * The sitting was spent but can't be scored (some of its questions were retired by a content
   * update). It still marks the form's first sitting as used; it never counts for readiness.
   */
  unscored: z.boolean().optional(),
});
export type ExamResult = z.infer<typeof ExamResultSchema>;

/** 7-Day Sprint preference. `standard` = the learner opted out ("I'm not on a 7-day sprint"). */
export const SprintSettingsSchema = z.object({
  mode: z.enum(['sprint', 'standard']),
  examAt: timestampSchema.optional(),
  /** When the sprint was first set up; used to compress the plan if fewer than 7 days were left. */
  startedAt: timestampSchema,
  updatedAt: timestampSchema,
});
export type SprintSettings = z.infer<typeof SprintSettingsSchema>;

export const ProgressBackupSchema = z.object({
  schemaVersion: z.union([z.literal(1), z.literal(2)]),
  exportedAt: timestampSchema,
  contentVersion: idSchema,
  attempts: z.array(storedAttemptSchema),
  fsrsByTask: z.record(taskIdSchema, taskFsrsSchema),
  completedBriefIds: z.array(idSchema),
  completedLabIds: z.array(idSchema),
  flaggedQuestionIds: z.array(idSchema),
  completedLabSteps: z.record(idSchema, z.array(nonnegativeNumber.int())).optional(),
  examResults: z.array(ExamResultSchema).optional(),
  checkpointReleased: z.boolean().optional(),
  // 7-Day Sprint fields (optional so older backups still import).
  sprint: SprintSettingsSchema.nullable().optional(),
  sprintDoneStepIds: z.array(idSchema).optional(),
  openedBriefIds: z.array(idSchema).optional(),
}).superRefine(({ fsrsByTask }, context) => {
  for (const [key, state] of Object.entries(fsrsByTask)) {
    if (key !== state.taskId) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['fsrsByTask', key, 'taskId'],
        message: 'Task ID must match the FSRS record key',
      });
    }
  }
});
export type ProgressBackup = z.infer<typeof ProgressBackupSchema>;
export type ProgressBackupV1 = ProgressBackup & { schemaVersion: 1 };
export type ProgressBackupV2 = ProgressBackup & { schemaVersion: 2 };
