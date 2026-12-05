import type { Citation, QuestionItem, QuestionOption, TrapCategory } from '../../types/content';

/**
 * Fixed Mock A, part 2 (30 items).
 * Scenario 2: a mid-size team migrating a Python insurance-quoting monolith to services with Claude Code.
 * Scenario 6: extracting fields from freight invoices and bills of lading at volume.
 *
 * Every situation below is original and synthetic. Guide excerpts are copied from the
 * CCAR-F Exam Guide v1.1 task statements; live excerpts are copied from docs snapshots.
 */

const GUIDE_URL =
  'https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf';
const CC = 'https://code.claude.com/docs/en';
const API = 'https://platform.claude.com/docs/en';

const DEC_04 = '2026-12-04';

const guide = (taskId: string, excerpt: string): Citation => ({
  title: 'CCAR-F Exam Guide v1.1',
  url: GUIDE_URL,
  anchor: `Task Statement ${taskId}`,
  excerpt,
  authority: 'exam-guide-v1.1',
  verifiedAt: DEC_04,
});

const live = (title: string, url: string, anchor: string, excerpt: string): Citation => ({
  title,
  url,
  anchor,
  excerpt,
  authority: 'live-docs',
  verifiedAt: DEC_04,
});

const lines = (...rows: string[]): string => rows.join('\n');

const right = (id: QuestionOption['id'], text: string, rationale: string): QuestionOption => ({
  id,
  text,
  isCorrect: true,
  rationale,
});

const wrong = (
  id: QuestionOption['id'],
  text: string,
  trapIfWrong: TrapCategory,
  rationale: string,
): QuestionOption => ({ id, text, isCorrect: false, rationale, trapIfWrong });

const C = {
  memoryCmd: guide(
    '3.1',
    'Using the /memory command to verify which memory files are loaded and diagnose inconsistent behavior across sessions',
  ),
  memoryContextAll: live(
    'How Claude remembers your project',
    `${CC}/memory`,
    'Claude isn\'t following my CLAUDE.md',
    'Use `/memory` to open and edit the files.',
  ),
  importSelective: guide(
    '3.1',
    "Using @import to selectively include relevant standards files in each package's CLAUDE.md based on maintainer domain knowledge",
  ),
  importLive: live(
    'How Claude remembers your project',
    `${CC}/memory`,
    'Import additional files',
    'Relative paths resolve relative to the file containing the import, not the working directory.',
  ),
  commandScopes: guide(
    '3.2',
    'Project-scoped commands in .claude/commands/ (shared via version control) vs user-scoped commands in ~/.claude/commands/ (personal)',
  ),
  commandsMerged: live(
    'Extend Claude with skills',
    `${CC}/skills`,
    'Extend Claude with skills',
    'Custom commands have been merged into skills.',
  ),
  forkSkill: guide(
    '3.2',
    'Using context: fork to isolate skills that produce verbose output (e.g., codebase analysis)',
  ),
  argumentHint: guide(
    '3.2',
    'Using argument-hint frontmatter to prompt developers for required parameters when they invoke the skill without arguments',
  ),
  argumentHintLive: live(
    'Extend Claude with skills',
    `${CC}/skills`,
    'Frontmatter reference',
    'Hint shown during autocomplete to indicate expected arguments.',
  ),
  personalVariant: guide(
    '3.2',
    'creating personal variants in ~/.claude/skills/ with different names to avoid affecting teammates',
  ),
  pathRules: live(
    'How Claude remembers your project',
    `${CC}/memory`,
    'Path-specific rules',
    'Rules can be scoped to specific files using YAML frontmatter with the `paths` field.',
  ),
  rulesOverSubdirectory: guide(
    '3.3',
    'Choosing path-specific rules over subdirectory CLAUDE.md files when conventions must apply to files spread across the codebase',
  ),
  planThenExecute: guide(
    '3.4',
    'Combining plan mode for investigation with direct execution for implementation',
  ),
  planMode: live(
    'Choose a permission mode',
    `${CC}/permission-modes`,
    'Analyze before you edit with plan mode',
    'Plan mode tells Claude to research and propose changes without making them.',
  ),
  planArchitecture: guide(
    '3.4',
    'Selecting plan mode for tasks with architectural implications (e.g., microservice restructuring, library migrations affecting 45+ files',
  ),
  directExecution: guide(
    '3.4',
    'Direct execution is appropriate for simple, well-scoped changes',
  ),
  interactingIssues: guide(
    '3.5',
    'Addressing multiple interacting issues in a single detailed message when fixes interact, versus sequential iteration for independent issues',
  ),
  testFirst: guide(
    '3.5',
    'Writing test suites covering expected behavior, edge cases, and performance requirements before implementation, then iterating by sharing test failures',
  ),
  ioExamples: guide(
    '3.5',
    'Providing 2-3 concrete input/output examples to clarify transformation requirements when natural language descriptions produce inconsistent results',
  ),
  printFlag: guide('3.6', 'Running Claude Code in CI with the -p flag to prevent interactive input hangs'),
  jsonSchemaFlag: live(
    'Run Claude Code programmatically',
    `${CC}/headless`,
    'Get structured output',
    'To get output conforming to a specific schema, use `--output-format json` with `--json-schema`',
  ),
  forkSession: guide(
    '1.7',
    'Using fork_session to create parallel exploration branches (e.g., comparing two testing strategies or refactoring approaches from a shared codebase analysis)',
  ),
  editFallback: guide(
    '2.5',
    'Using Read to load full file contents followed by Write when Edit cannot find unique anchor text',
  ),
  scratchpad: guide(
    '5.4',
    'Having agents maintain scratchpad files recording key findings, referencing them for subsequent questions to counteract context degradation',
  ),
  degradation: guide(
    '5.4',
    'models start giving inconsistent answers and referencing "typical patterns" rather than specific classes discovered earlier',
  ),
  lostMiddle: guide(
    '5.1',
    'Placing key findings summaries at the beginning of aggregated inputs and organizing detailed results with explicit section headers to mitigate position effects',
  ),
  toolChoiceAny: guide(
    '4.3',
    'Setting tool_choice: "any" to guarantee structured output when multiple extraction schemas exist and the document type is unknown',
  ),
  nullableFields: guide(
    '4.3',
    'Designing schema fields as optional (nullable) when source documents may not contain the information, preventing the model from fabricating values to satisfy required fields',
  ),
  otherDetail: guide(
    '4.3',
    'Adding enum values like "unclear" for ambiguous cases and "other" + detail fields for extensible categorization',
  ),
  independentReview: guide(
    '4.6',
    'Independent review instances (without prior reasoning context) are more effective at catching subtle issues than self-review instructions or extended thinking',
  ),
  retryWithErrors: guide(
    '4.4',
    'include the original document, the failed extraction, and specific validation errors for model self-correction',
  ),
  retryLimits: guide(
    '4.4',
    'retries are ineffective when the required information is simply absent from the source document',
  ),
  batchSla: guide('4.5', 'Calculating batch submission frequency based on SLA constraints'),
  batchExpiry: live(
    'Batch processing',
    `${API}/build-with-claude/batch-processing`,
    'Batch limitations',
    'Batches expire if processing does not complete within 24 hours.',
  ),
  batchResubmit: guide(
    '4.5',
    'resubmitting only failed documents (identified by custom_id) with appropriate modifications (e.g., chunking documents that exceeded context limits)',
  ),
  sampleRefine: guide(
    '4.5',
    'Using prompt refinement on a sample set before batch-processing large volumes to maximize first-pass success rates and reduce iterative resubmission costs',
  ),
  constrainedTool: guide(
    '2.3',
    'Replacing generic tools with constrained alternatives (e.g., replacing fetch_url with load_document that validates document URLs)',
  ),
  fewShotFormats: guide(
    '4.2',
    'Adding few-shot examples showing correct extraction from documents with varied formats to address empty/null extraction of required fields',
  ),
  explicitCriteria: guide(
    '4.1',
    'How general instructions like "be conservative" or "only report high-confidence findings" fail to improve precision compared to specific categorical criteria',
  ),
  hookBlock: guide(
    '1.5',
    'Choosing hooks over prompt-based enforcement when business rules require guaranteed compliance',
  ),
  hooksCallSide: live(
    'Agent SDK hooks',
    `${CC}/agent-sdk/hooks`,
    '#available-hooks',
    'Tool call request (can block or modify)',
  ),
  chaining: guide(
    '1.6',
    'prompt chaining for predictable multi-aspect reviews, dynamic decomposition for open-ended investigation tasks',
  ),
  errorMetadata: guide(
    '2.2',
    'Returning structured error metadata including errorCategory (transient/validation/permission), isRetryable boolean, and human-readable descriptions',
  ),
  mcpToolErrors: live(
    'MCP specification: Tools',
    'https://modelcontextprotocol.io/specification/2026-07-28/server/tools',
    '#error-handling',
    'Tool Execution Errors contain actionable feedback that language models can use to self-correct and retry with adjusted parameters',
  ),
  conflictAttribution: guide(
    '5.6',
    'Completing document analysis with conflicting values included and explicitly annotated, letting the coordinator decide how to reconcile before passing to synthesis',
  ),
  conflictKnowledge: guide(
    '5.6',
    'annotating conflicts with source attribution rather than arbitrarily selecting one value',
  ),
} satisfies Record<string, Citation>;

export const MOCK_A_PART_2: QuestionItem[] = [
  // ===== Scenario 2: Code Generation with Claude Code ========================
  // 3.1 Diagnose inconsistent loading with /memory before changing any file
  {
    id: 'MA-S2-01',
    variant: 'standalone',
    taskId: '3.1',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'A 35-engineer insurer is splitting its Python quoting monolith into services. services/rating/ has its own CLAUDE.md that requires Decimal for all premium arithmetic. Two engineers say Claude Code follows the rule in some sessions and uses float in others.',
    stem: 'Nobody yet knows why the behavior differs between sessions. Before anyone edits an instruction file, what should the team do first?',
    decisiveConstraint:
      'The cause is unknown, so the first step is to see which memory files each session actually loaded.',
    options: [
      wrong(
        'A',
        'Copy the Decimal rule into every engineer’s ~/.claude/CLAUDE.md so that it always loads.',
        'wrong-layer-or-scope',
        'This spreads an unversioned copy to every machine and still never explains why the project file was missing.',
      ),
      right(
        'B',
        'Run /memory in an affected session to check which memory files were actually loaded.',
        'The guide names /memory as the way to verify loaded memory files and diagnose behavior that differs across sessions.',
      ),
      wrong(
        'C',
        'Rewrite the rule in services/rating/CLAUDE.md in capitals and mark it as IMPORTANT.',
        'prompt-as-guarantee',
        'Emphasis does nothing for a session that never loaded the file, and the team still does not know the cause.',
      ),
      wrong(
        'D',
        'Add a PreToolUse hook that rejects any edit in services/rating that contains float.',
        'over-engineering-hook-overkill',
        'A blocking hook is heavy machinery for an undiagnosed loading problem and would also reject legitimate float use.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'drift',
    driftNote:
      'The guide names /memory for checking loaded files. Current docs also point to `/context all` (Memory files list) for this check and describe /memory as the place to open and edit those files. Answer /memory on the exam.',
    citations: [C.memoryCmd, C.memoryContextAll],
  },
  // 3.1 Use @import so each service loads only the standards it needs
  {
    id: 'MA-S2-02',
    variant: 'standalone',
    taskId: '3.1',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'An insurer migrating a Python monolith to services keeps four standards files in standards/. The root CLAUDE.md pastes all four inline (about 900 lines), so every session in every service carries all of them.',
    stem: 'The maintainers of services/notifications know it uses only Celery tasks and Kafka events. Which configuration gives that service exactly the standards it needs?',
    decisiveConstraint:
      'Each service needs a different subset of standards, and its maintainers know which subset applies.',
    artifact: {
      label: 'Repository layout',
      code: lines(
        'CLAUDE.md     # inlines all four standards',
        'standards/',
        '  celery-tasks.md',
        '  kafka-events.md',
        '  rest-api.md',
        '  sqlalchemy.md',
        'services/',
        '  notifications/',
        '    CLAUDE.md # new, empty',
        '  rating/',
      ),
    },
    options: [
      wrong(
        'A',
        'Keep all four inline in the root file and add a heading telling Claude to skip irrelevant sections.',
        'prompt-as-guarantee',
        'All 900 lines still load everywhere, and an instruction to ignore text is not a reliable way to scope context.',
      ),
      wrong(
        'B',
        'Move the four standards into ~/.claude/CLAUDE.md for each engineer who works on notifications.',
        'wrong-layer-or-scope',
        'User-level files are personal and unversioned, so other contributors and CI never receive the standards.',
      ),
      wrong(
        'C',
        'Move all four into .claude/rules/ as separate files with no frontmatter, one file per standard.',
        'convention-or-drift-confusion',
        'Rules without paths frontmatter load at launch like the project CLAUDE.md, so every service still gets all four.',
      ),
      right(
        'D',
        'In services/notifications/CLAUDE.md, add @../../standards/celery-tasks.md and @../../standards/kafka-events.md.',
        'Selective @import lets maintainers include just the relevant standards; relative paths resolve from the importing file.',
      ),
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'aligned',
    citations: [C.importSelective, C.importLive],
  },
  // 3.2 Share a team slash command through .claude/commands/
  {
    id: 'MA-S2-03',
    variant: 'standalone',
    taskId: '3.2',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'A tech lead on a monolith-to-services migration wrote a step-by-step prompt for carving a module into a service and saved it as ~/.claude/commands/extract-service.md. It works well for him, but teammates who type /extract-service get "unknown command".',
    stem: 'Per Exam Guide v1.1, how should the lead make /extract-service available to the whole team, with changes reviewed like code?',
    decisiveConstraint:
      'The command must reach every teammate and be versioned, while it lives today in a personal location.',
    options: [
      right(
        'A',
        'Move the file to .claude/commands/extract-service.md in the repository and commit it.',
        'Project-scoped commands in .claude/commands/ are shared through version control, so every clone gets /extract-service.',
      ),
      wrong(
        'B',
        'Commit it as .claude/agents/extract-service.md so the repository defines it as a project subagent.',
        'convention-or-drift-confusion',
        'That directory defines subagents that Claude delegates to, not slash commands, so typing /extract-service would still fail.',
      ),
      wrong(
        'C',
        'Save it as .claude/rules/extract-service.md with paths frontmatter for the services/ tree.',
        'convention-or-drift-confusion',
        'Rules are conditional instructions, not commands, so typing /extract-service would still fail.',
      ),
      wrong(
        'D',
        'Ask each teammate to copy the file into their own ~/.claude/commands/ directory.',
        'wrong-layer-or-scope',
        'Personal copies drift apart immediately and changes to the steps are never reviewed or shared.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'drift',
    driftNote:
      'Current docs merge custom commands into skills: .claude/commands/ files still work, and .claude/skills/extract-service/SKILL.md is the preferred form for new work. The guide expects .claude/commands/.',
    citations: [C.commandScopes, C.commandsMerged],
  },
  // 3.2 context: fork plus argument-hint for a verbose analysis skill
  {
    id: 'MA-S2-04',
    variant: 'standalone',
    taskId: '3.2',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 2,
    scenarioBrief:
      'A migration team’s skill at .claude/skills/map-deps/SKILL.md walks the import graph of one monolith module and prints about 2,500 lines of edges.',
    stem: 'After a run, the main session is cluttered and later answers lose track of earlier decisions. Engineers also often type /map-deps without a module, and the skill then crawls the whole repository for twenty minutes. Which TWO frontmatter changes address these problems? Select two.',
    decisiveConstraint:
      'One problem is verbose output landing in the main context; the other is a missing required argument.',
    options: [
      wrong(
        'A',
        'Add disable-model-invocation: true so the skill only runs when typed.',
        'convention-or-drift-confusion',
        'This controls who can invoke the skill. The output still floods the session and the argument can still be omitted.',
      ),
      right(
        'B',
        'Add context: fork so the analysis runs in an isolated sub-agent context.',
        'context: fork keeps verbose output out of the main conversation, which then receives only the result.',
      ),
      wrong(
        'C',
        'Add allowed-tools: Read Grep to keep the analysis to read-only tools.',
        'convention-or-drift-confusion',
        'Tool access is unrelated to either problem: the same 2,500 lines would still land in the main session.',
      ),
      wrong(
        'D',
        'Add effort: low so that the analysis writes a shorter edge list.',
        'wrong-layer-or-scope',
        'Effort level does not scope the crawl or isolate output, and a trimmed edge list may drop the edges the team needs.',
      ),
      right(
        'E',
        'Add argument-hint: "[module-path]" so engineers see the expected input.',
        'Per the guide, argument-hint prompts developers for a required parameter when they invoke the skill without one.',
      ),
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'drift',
    driftNote:
      'Current docs describe argument-hint as a hint shown during autocomplete rather than an interactive prompt, so it guides but does not force the argument. The guide keys it as the fix for missing parameters.',
    citations: [C.forkSkill, C.argumentHint],
  },
  // 3.2 Personal variant of a team skill under a different name
  {
    id: 'MA-S2-05',
    variant: 'standalone',
    taskId: '3.2',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'A migration team commits .claude/skills/extract-service/SKILL.md, which every engineer uses to carve modules out of a Python monolith. One engineer wants a version that also writes a proxy route stub and runs her local profiling script.',
    stem: 'Her teammates do not want those extra steps. How should she get her version without changing anyone else’s workflow?',
    decisiveConstraint:
      'The customization is personal and must leave the shared team skill untouched for everyone else.',
    options: [
      wrong(
        'A',
        'Add her steps to the committed SKILL.md and mark them as optional for other engineers.',
        'prompt-as-guarantee',
        'Everyone now runs a skill that contains her steps, relying on Claude to skip them for other people.',
      ),
      wrong(
        'B',
        'Put her extra steps in CLAUDE.local.md so they apply whenever she extracts a service.',
        'wrong-layer-or-scope',
        'CLAUDE.local.md is loaded in every session as instructions, not invoked on demand as a workflow.',
      ),
      right(
        'C',
        'Create ~/.claude/skills/extract-service-proxy/SKILL.md as a personal copy with a new name.',
        'A personal skill under a different name leaves the team skill untouched and gives her an extra command of her own.',
      ),
      wrong(
        'D',
        'Keep a private branch with a modified SKILL.md and rebase it onto main every morning.',
        'over-engineering-hook-overkill',
        'A long-lived branch adds daily merge work and risks shipping her changes, when a personal skill solves it outright.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.personalVariant],
  },
  // 3.3 Path-scoped rule with a glob that spans every service
  {
    id: 'MA-S2-06',
    variant: 'standalone',
    taskId: '3.3',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'Each service carved from an insurer’s Python monolith gets Alembic migrations under services/<name>/db/migrations/versions/, while the monolith keeps legacy/migrations/versions/. New services are added monthly.',
    stem: 'A rule says every migration needs a working downgrade() and must not drop a column in the release that stops using it. It sits in the root CLAUDE.md, yet most sessions never touch migrations. Which setup fits best?',
    decisiveConstraint:
      'Migration files live in many directories, more keep appearing, and the rule matters only when one is edited.',
    artifact: {
      label: 'Candidate rule file',
      code: lines(
        '# .claude/rules/migrations.md',
        '---',
        'paths: [ ??? ]',
        '---',
        '- Every migration implements downgrade().',
        '- Never drop a column in the release',
        '  that stops reading it.',
      ),
    },
    options: [
      wrong(
        'A',
        'Add a CLAUDE.md to every migrations/versions/ directory that repeats the migration rule.',
        'wrong-layer-or-scope',
        'Each new service needs another copy, so copies drift and the rule is missing wherever someone forgets.',
      ),
      right(
        'B',
        'Use the rule file above with paths: ["**/migrations/versions/*.py"] and drop it from root.',
        'A glob-scoped rule loads only when a matching migration is edited, in any service, including ones added later.',
      ),
      wrong(
        'C',
        'Use the rule file above with no frontmatter at all, and remove the rule from the root file.',
        'convention-or-drift-confusion',
        'A rule without paths loads at launch in every session, which is the same context cost as the root CLAUDE.md.',
      ),
      wrong(
        'D',
        'Use the rule file above with paths: ["migrations/versions/*.py"] and remove it from root.',
        'convention-or-drift-confusion',
        'That pattern is anchored at the project root, so it misses services/*/db/migrations and legacy/migrations.',
      ),
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'aligned',
    citations: [C.rulesOverSubdirectory, C.pathRules],
  },
  // 3.4 Plan mode for an architectural extraction, then direct execution
  {
    id: 'MA-S2-07',
    variant: 'standalone',
    taskId: '3.4',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'An insurer must move billing out of its Python monolith. About 60 modules import billing code directly. Two designs are viable: a synchronous internal REST client, or events on the existing Kafka cluster, each with different infrastructure needs.',
    stem: 'The team wants Claude Code to help without costly rework. How should they use it?',
    decisiveConstraint:
      'There are two valid architectures and dozens of affected files, so the design must be settled before edits begin.',
    options: [
      wrong(
        'A',
        'Use direct execution and start with the REST client, since the test suite will catch mistakes.',
        'wrong-layer-or-scope',
        'Committing to one design across 60 modules before comparing options invites exactly the rework the team fears.',
      ),
      wrong(
        'B',
        'Stay in plan mode for the implementation too, so every edit arrives as a reviewable proposal.',
        'convention-or-drift-confusion',
        'Plan mode researches and proposes without making changes, so the migration itself would never be applied.',
      ),
      wrong(
        'C',
        'Have Claude implement both designs directly on two branches, then keep the one that works.',
        'over-engineering-hook-overkill',
        'Building two full migrations to compare them doubles the work that a planning pass would make unnecessary.',
      ),
      right(
        'D',
        'Use plan mode to map callers and compare both designs, then execute the approved plan.',
        'Plan mode suits architectural choices across many files; direct execution then applies the chosen design.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.planThenExecute, C.planMode],
  },
  // 3.4 Sort tickets into plan mode vs direct execution
  {
    id: 'MA-S2-08',
    variant: 'standalone',
    taskId: '3.4',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 2,
    scenarioBrief:
      'A team moving a Python quoting monolith to services triages its Claude Code backlog. Engineers start some tickets in plan mode and others with direct execution.',
    stem: 'Which TWO tickets should start in plan mode? Select two.',
    decisiveConstraint:
      'Plan mode is for architectural choices and wide multi-file changes; well-scoped fixes go straight to execution.',
    options: [
      right(
        'A',
        'Choose between strangler-fig routing and branch-by-abstraction for policies/, which shares tables.',
        'Several valid approaches with infrastructure consequences call for exploration and design before any edit.',
      ),
      wrong(
        'B',
        'Fix a KeyError at quotes/views.py:212 where the stack trace and a failing test show the gap.',
        'over-engineering-hook-overkill',
        'A single-file bug with a clear stack trace and a failing test is well scoped, so planning only adds delay.',
      ),
      wrong(
        'C',
        'Add a check that effective_date is not before issue_date in one serializer method.',
        'over-engineering-hook-overkill',
        'One conditional in one method is the guide’s textbook case for direct execution.',
      ),
      right(
        'D',
        'Replace the thread-local database session with request-scoped sessions across about 45 modules.',
        'A cross-cutting change to about 45 modules needs a mapped plan to avoid partial, inconsistent edits.',
      ),
      wrong(
        'E',
        'Correct a misspelled log message inside one Celery task in the notifications module.',
        'over-engineering-hook-overkill',
        'A one-line text fix has no design question and no ripple effects, so plan mode adds nothing.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [C.planArchitecture, C.directExecution],
  },
  // 3.5 Interacting issues belong in one detailed message
  {
    id: 'MA-S2-09',
    variant: 'standalone',
    taskId: '3.5',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'Claude Code generated the premium endpoint for a new rating service carved from a Python monolith. Review finds three defects: premiums are rounded before tax instead of after, tax lookup uses a state field the new address schema renamed, and the response omits the tax breakdown.',
    stem: 'Fixing the rounding order changes the tax figures the breakdown must report, and the breakdown depends on the corrected tax lookup. How should the engineer give feedback?',
    decisiveConstraint: 'The three fixes depend on one another, so fixing them in isolation would produce rework.',
    options: [
      right(
        'A',
        'Describe all three defects in one detailed message, explaining how the fixes interact.',
        'Interacting problems should be addressed together, so Claude can design one consistent change to all three.',
      ),
      wrong(
        'B',
        'Send the three defects one per message in the order listed, checking each fix before the next.',
        'wrong-layer-or-scope',
        'Sequential iteration suits independent issues. Here each early fix is revised again by the later ones.',
      ),
      wrong(
        'C',
        'Ask Claude to review its own endpoint carefully and correct anything that looks wrong.',
        'prompt-as-guarantee',
        'A vague request discards the specific defects the reviewer already found and may not surface any of them.',
      ),
      wrong(
        'D',
        'Open a separate fresh session for each defect so that no fix is biased by the others.',
        'silent-suppression-context-loss',
        'Splitting the work hides each fix from the others, which is the opposite of what interacting defects need.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.interactingIssues],
  },
  // 3.5 Test-driven iteration for an under-specified port
  {
    id: 'MA-S2-10',
    variant: 'standalone',
    taskId: '3.5',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'Claude Code is porting an insurer’s 1,800-line legacy discount function, full of undocumented multi-policy bundle cases, into a new pricing service. Two ports passed code review but broke bundle discounts in staging, and quotes must return within 150 ms.',
    stem: 'What is the most effective way to drive the next iteration?',
    decisiveConstraint:
      'The real behavior is undocumented, review cannot catch the regressions, and there is a latency requirement.',
    options: [
      wrong(
        'A',
        'Ask Claude to reread the legacy function more carefully and double-check the port before finishing.',
        'prompt-as-guarantee',
        'Two careful-looking ports have already failed; nothing in this request makes the hidden cases visible.',
      ),
      wrong(
        'B',
        'Write a longer prose specification of bundle rules and paste it in before the next port.',
        'wrong-layer-or-scope',
        'The rules are undocumented, so new prose will be incomplete and can be read inconsistently once again.',
      ),
      right(
        'C',
        'Write tests for bundle cases, edge cases, and the 150 ms budget first, then iterate on failures.',
        'Tests written first pin down expected behavior and performance, and each failure shows Claude what to fix next.',
      ),
      wrong(
        'D',
        'Ship the port behind a feature flag and let staging errors reveal which bundle cases are wrong.',
        'uncalibrated-proxy-or-metric',
        'Staging errors appear late and only for the traffic that happens to arrive, so many cases remain untested.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.testFirst],
  },
  // 3.6 CI contract check: -p, structured output, project CLAUDE.md
  {
    id: 'MA-S2-11',
    variant: 'standalone',
    taskId: '3.6',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 3,
    scenarioBrief:
      'Every service-extraction pull request at an insurer runs a CI step in which Claude Code compares the new service’s API with the monolith endpoints it replaces. The team’s API contract rules exist only in the tech lead’s ~/.claude/CLAUDE.md.',
    stem: 'The job often hangs until timeout. When it finishes, the step that posts findings cannot parse the prose output, and the findings ignore the contract rules. Which THREE changes fix these problems? Select three.',
    decisiveConstraint:
      'The run is interactive, the output is unstructured, and the review criteria are not in the repository.',
    artifact: {
      label: 'Current CI step',
      code: lines(
        'claude "Compare services/rating/api.py \\',
        'with legacy/quotes/api.py and list \\',
        'breaking changes"',
      ),
    },
    options: [
      right(
        'A',
        'Run the command with the -p flag so Claude Code works non-interactively.',
        '-p (--print) runs Claude Code without waiting for interactive input, which removes the hang.',
      ),
      right(
        'B',
        'Add --output-format json with --json-schema "$(cat findings.schema.json)".',
        'These flags return findings in a schema-conforming structured_output field that the posting step can parse.',
      ),
      wrong(
        'C',
        'Use --resume with the session that generated the service so the check knows its intent.',
        'convention-or-drift-confusion',
        'A generating session is a weak reviewer of its own work; an independent run catches more contract breaks.',
      ),
      right(
        'D',
        'Move the API contract rules into the repository’s project-level CLAUDE.md.',
        'CI-invoked Claude Code reads project CLAUDE.md, so the criteria apply in the runner and are versioned.',
      ),
      wrong(
        'E',
        'Add "respond only with valid JSON" to the prompt instead of changing the CLI flags.',
        'prompt-as-guarantee',
        'A prompt request can still yield prose or malformed JSON, while the flags enforce a parseable schema.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.printFlag, C.jsonSchemaFlag],
  },
  // 1.7 fork_session to compare two refactoring approaches
  {
    id: 'MA-S2-12',
    variant: 'standalone',
    taskId: '1.7',
    domainId: 'agentic-architecture',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'An Agent SDK migration assistant has spent a long session analyzing the orders/ module of a Python monolith: call sites, shared tables, and import cycles. The analysis is current and accurate.',
    stem: 'The team wants to compare two refactoring approaches from that same baseline: an orders service with its own database, or a modular package that keeps the shared schema. Neither exploration should influence the other. What should they do?',
    decisiveConstraint:
      'Both explorations must start from the same valid analysis and stay independent of each other.',
    options: [
      wrong(
        'A',
        'Explore the first approach in the session, then the second approach in the same session.',
        'silent-suppression-context-loss',
        'The second exploration inherits all the reasoning of the first, so the comparison is not independent.',
      ),
      right(
        'B',
        'Use fork_session to branch the analyzed session twice, one branch for each approach.',
        'Forking creates independent branches that share the analysis baseline, which is what divergent exploration needs.',
      ),
      wrong(
        'C',
        'Start two fresh sessions and have each one repeat the full analysis of orders/ first.',
        'over-engineering-hook-overkill',
        'The existing analysis is valid; redoing it twice wastes the work that a fork would reuse.',
      ),
      wrong(
        'D',
        'Spawn two subagents that inherit the session’s analysis automatically from the parent.',
        'convention-or-drift-confusion',
        'Subagents do not inherit the parent’s conversation; context must be passed explicitly in their prompt.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.forkSession],
  },
  // 2.5 Read + Write when Edit cannot find a unique anchor
  {
    id: 'MA-S2-13',
    variant: 'standalone',
    taskId: '2.5',
    domainId: 'tool-design-mcp',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'During a monolith-to-services migration, Claude Code must update legacy/quotes/generated_handlers.py. The file holds seven byte-identical generated blocks, and only blocks 2 and 5 should switch to the new rating client.',
    stem: 'Edit keeps failing because the text to replace, and the lines around it, appear seven times. How should Claude make the change reliably?',
    decisiveConstraint:
      'No unique anchor exists for Edit, and only two of seven identical blocks may change.',
    options: [
      wrong(
        'A',
        'Run sed through Bash to replace the old client call everywhere in the file at once.',
        'wrong-layer-or-scope',
        'A global substitution rewrites all seven blocks, including the five that must keep the old client.',
      ),
      wrong(
        'B',
        'Retry Edit with replace_all enabled so that the duplicate matches stop blocking it.',
        'wrong-layer-or-scope',
        'replace_all changes every occurrence, so five blocks would switch clients that should not.',
      ),
      right(
        'C',
        'Read the full file, then Write the whole file back with only blocks 2 and 5 changed.',
        'When Edit cannot find unique anchor text, Read followed by Write is the reliable fallback for a precise change.',
      ),
      wrong(
        'D',
        'Use Grep to get the line numbers of blocks 2 and 5, then pass those numbers to Edit.',
        'convention-or-drift-confusion',
        'Edit matches on text rather than on line numbers, so the line numbers do not make the anchor unique.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.editFallback],
  },
  // 5.4 Counter context degradation in a long exploration session
  {
    id: 'MA-S2-14',
    variant: 'standalone',
    taskId: '5.4',
    domainId: 'context-management-reliability',
    scenarioId: 'code-generation-claude-code',
    selectCount: 2,
    scenarioBrief:
      'An engineer uses one long Claude Code session to map which monolith modules write to the policies table before extracting a policy service.',
    stem: 'After about three hours, Claude answers with "a typical repository pattern" instead of naming the PolicyRepository and PolicyLedgerMixin it found earlier, and it contradicts its own earlier answers. Which TWO changes counteract this? Select two.',
    decisiveConstraint:
      'Earlier specific findings are being lost as verbose exploration output fills the session.',
    options: [
      right(
        'A',
        'Have Claude record findings in a scratchpad file and consult it before answering later questions.',
        'A scratchpad persists specific findings outside the conversation, so later answers can cite them exactly.',
      ),
      wrong(
        'B',
        'Tell Claude at the start of the session to remember every class name it discovers.',
        'prompt-as-guarantee',
        'An instruction cannot stop earlier details from being crowded out or summarized away as context fills.',
      ),
      right(
        'C',
        'Delegate verbose searches, such as finding every writer of policies.status, to subagents.',
        'Subagents absorb noisy exploration output and return summaries, keeping the main context focused.',
      ),
      wrong(
        'D',
        'Have Claude reread all 400 monolith modules into context at the start of each question.',
        'over-engineering-hook-overkill',
        'Loading everything up front fills the context faster and makes the degradation worse, not better.',
      ),
      wrong(
        'E',
        'Turn off compaction so that none of the earlier findings is ever summarized away.',
        'wrong-layer-or-scope',
        'Without compaction the session simply runs out of room; the findings still need a durable home.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.scratchpad, C.degradation],
  },
  // 5.1 Mitigate lost-in-the-middle across aggregated module reports
  {
    id: 'MA-S2-15',
    variant: 'standalone',
    taskId: '5.1',
    domainId: 'context-management-reliability',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'To plan the next extraction wave, a Claude Code session receives 14 module-analysis reports concatenated in alphabetical order, about 90,000 tokens in total, and ranks the modules by coupling risk.',
    stem: 'The plan reliably discusses the first and last few modules but leaves out high-risk modules from the middle, such as inventory and ledger. Which change best addresses this?',
    decisiveConstraint:
      'All the reports are present, but findings in the middle of a long input are being under-weighted.',
    options: [
      wrong(
        'A',
        'Shuffle the order of the 14 reports on each run so that no module is always in the middle.',
        'uncalibrated-proxy-or-metric',
        'Shuffling only moves which modules get dropped, so every plan is still missing some high-risk module.',
      ),
      wrong(
        'B',
        'Condense each report to a single sentence and drop the details to keep the input short.',
        'silent-suppression-context-loss',
        'One-line summaries discard the call counts and shared-table details that the coupling ranking depends on.',
      ),
      wrong(
        'C',
        'Add an instruction asking Claude to read every section of the input with equal care.',
        'prompt-as-guarantee',
        'A request for attention does not remove position effects in a long input.',
      ),
      right(
        'D',
        'Put a key-findings summary of all 14 modules first, and each report under its own header.',
        'Front-loading key findings and adding explicit section headers mitigates the lost-in-the-middle effect.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.lostMiddle],
  },

  // ===== Scenario 6: Structured Data Extraction ==============================
  // 4.3 tool_choice "any" when the document type is unknown
  {
    id: 'MA-S6-01',
    variant: 'standalone',
    taskId: '4.3',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A freight-audit firm extracts about 60,000 carrier invoices and bills of lading a day from one mixed inbox. Requests offer two tools, extract_invoice and extract_bill_of_lading, each with its own JSON schema, and use tool_choice "auto".',
    stem: 'About 3% of responses are prose such as "This looks like an ocean bill of lading" with no tool call. The document type is not known before the request. Which change guarantees structured output?',
    decisiveConstraint:
      'A tool call must always happen, but which of the two schemas applies is only known after Claude reads the document.',
    options: [
      wrong(
        'A',
        'Force extract_invoice with tool_choice {"type": "tool", "name": "extract_invoice"}.',
        'convention-or-drift-confusion',
        'Forcing one tool makes every bill of lading go through the invoice schema.',
      ),
      right(
        'B',
        'Set tool_choice to {"type": "any"} so Claude must call one of the two extraction tools.',
        '"any" guarantees a tool call while letting Claude choose the schema that matches the document.',
      ),
      wrong(
        'C',
        'Keep tool_choice "auto" and add "always call a tool" to the system prompt.',
        'prompt-as-guarantee',
        'With "auto", Claude may still answer in text; an instruction lowers the rate but does not guarantee a call.',
      ),
      wrong(
        'D',
        'Keep tool_choice "auto" and parse the prose replies with regular expressions as a fallback.',
        'wrong-layer-or-scope',
        'Regex parsing of free text reintroduces the fragile output that tool use is meant to remove.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.toolChoiceAny],
  },
  // 4.3 Nullable fields and "other" + detail enum
  {
    id: 'MA-S6-02',
    variant: 'standalone',
    taskId: '4.3',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 2,
    scenarioBrief:
      'A freight-audit firm’s bill-of-lading schema marks seal_number and declared_value as required strings and limits freight_terms to the enum ["prepaid", "collect"].',
    stem: 'Consolidated LCL bills often show no seal number or declared value, and some print terms such as "third party". Audits find invented seal numbers and third-party terms coded as prepaid. Which TWO schema changes address this? Select two.',
    decisiveConstraint:
      'Some values are genuinely absent and some categories fall outside the enum, so the schema forces wrong answers.',
    options: [
      right(
        'A',
        'Make seal_number and declared_value nullable so they can be null when not stated.',
        'Optional or nullable fields let Claude report absence instead of fabricating a value to satisfy the schema.',
      ),
      wrong(
        'B',
        'Add a prompt rule that every field must be filled and that blanks are never acceptable.',
        'prompt-as-guarantee',
        'This pushes harder toward fabrication: it demands values that the document does not contain.',
      ),
      wrong(
        'C',
        'Enable strict: true on the tool so invented values are rejected by the API.',
        'convention-or-drift-confusion',
        'Strict schemas guarantee syntax and types, not truth; an invented seal number is a perfectly valid string.',
      ),
      right(
        'D',
        'Add "other" and "unclear" to freight_terms, plus a freight_terms_detail string.',
        'An "other" value with a detail field captures new terms, and "unclear" stops forced guesses on ambiguous ones.',
      ),
      wrong(
        'E',
        'Replace any seal number that fails a checksum with "N/A" after extraction.',
        'silent-suppression-context-loss',
        'Patching outputs downstream hides that the schema forced a guess, and invented numbers that pass checksum stay in.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.nullableFields, C.otherDetail],
  },
  // 4.6 Independent review instance instead of self-verification
  {
    id: 'MA-S6-03',
    variant: 'standalone',
    taskId: '4.6',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'For carrier invoices over $50,000, a freight-audit pipeline adds a step: in the same conversation that produced the extraction, Claude is asked to verify its extraction against the document before posting.',
    stem: 'An audit shows the step confirms 99% of extractions, including most that were later found wrong, such as accessorial charges assigned to the wrong shipment. What change will catch more of these errors?',
    decisiveConstraint:
      'The verifier shares the generator’s reasoning context, so it tends to agree with its own decisions.',
    options: [
      wrong(
        'A',
        'Enable extended thinking for the verification turn in that same conversation.',
        'wrong-layer-or-scope',
        'More reasoning inside the same context still starts from the generator’s own conclusions.',
      ),
      wrong(
        'B',
        'Have the verification step output a confidence score and post automatically above 0.9.',
        'uncalibrated-proxy-or-metric',
        'Uncalibrated self-reported confidence from the same session is high exactly when it is wrong.',
      ),
      right(
        'C',
        'Send the invoice and extraction to a separate Claude instance without the prior reasoning.',
        'An independent instance has no stake in the earlier decisions and catches subtle errors that self-review misses.',
      ),
      wrong(
        'D',
        'Run the same verification prompt twice in that conversation and require both runs to agree.',
        'uncalibrated-proxy-or-metric',
        'Two passes with the same context share the same blind spot, so agreement adds little evidence.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.independentReview],
  },
  // 4.4 Retry with the document, the failed extraction, and specific errors
  {
    id: 'MA-S6-04',
    variant: 'standalone',
    taskId: '4.4',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'Code validation rejects about 4% of a freight-audit firm’s invoice extractions, for example invoice_date not in ISO 8601 or a currency code placed in the amount field. Only 15% of retries pass validation.',
    stem: 'Every rejected invoice clearly shows the correct values. Given the retry code below, which change will most improve the retry success rate?',
    decisiveConstraint:
      'The information is present in the document; the retry simply gives Claude nothing to correct against.',
    artifact: {
      label: 'retry.py (excerpt)',
      code: lines(
        'if errors:',
        '  retry = client.messages.create(',
        '    model=MODEL,',
        '    tools=[EXTRACT_INVOICE],',
        '    tool_choice={"type": "tool",',
        '      "name": "extract_invoice"},',
        '    messages=[{"role": "user", "content":',
        '      "Your previous extraction was "',
        '      "invalid. Try again."}],',
        '  )',
      ),
    },
    options: [
      right(
        'A',
        'Include the original invoice, the failed extraction, and each specific validation error.',
        'With the source, its own output, and precise errors, Claude can correct the exact fields that failed.',
      ),
      wrong(
        'B',
        'Keep the same message but allow up to five retries before a record goes to review.',
        'uncalibrated-proxy-or-metric',
        'Repeating an uninformative request multiplies cost while giving the model no new information.',
      ),
      wrong(
        'C',
        'Switch the retry to tool_choice "auto" so that Claude can explain the problem first.',
        'convention-or-drift-confusion',
        '"auto" allows a prose reply instead of a structured extraction, which weakens the retry.',
      ),
      wrong(
        'D',
        'Send only the list of validation errors, without the invoice, so the retry stays focused.',
        'silent-suppression-context-loss',
        'Without the document, Claude cannot look up the correct values and can only guess.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.retryWithErrors],
  },
  // 4.4 Which validation failures a retry can fix
  {
    id: 'MA-S6-05',
    variant: 'standalone',
    taskId: '4.4',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 2,
    scenarioBrief:
      'A freight-audit firm’s validator flags five kinds of failure in yesterday’s bill-of-lading extractions. Each retry would include the original document, the failed output, and the specific errors.',
    stem: 'For which TWO failure kinds is that retry likely to fix the record? Select two.',
    decisiveConstraint:
      'Retry fixes format and structure errors, not information that is missing or unreadable in the source.',
    options: [
      wrong(
        'A',
        'consignee_tax_id is empty; the bill says "see commercial invoice," which is not in the request.',
        'wrong-layer-or-scope',
        'The value lives in a document that was never supplied, so a retry can only fabricate it.',
      ),
      right(
        'B',
        'ship_date came back as "14/03/2026" though the schema asks for ISO 8601 and the date is clear.',
        'A format mismatch with the value plainly printed is exactly what error feedback can correct.',
      ),
      wrong(
        'C',
        'Freight charges are empty because the bill only says "as per rate confirmation 8841".',
        'wrong-layer-or-scope',
        'The amounts are not in the source at all; the fix is to supply the rate confirmation, not to retry.',
      ),
      right(
        'D',
        'Gross weight was placed in volume_cbm and the weight field is null; both are clearly printed.',
        'A value placed in the wrong field is a structural error that a targeted correction request can resolve.',
      ),
      wrong(
        'E',
        'container_number is empty because a customs stamp covers most of its characters.',
        'prompt-as-guarantee',
        'An unreadable value cannot be recovered by asking again; it needs human review or a better scan.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.retryLimits, C.retryWithErrors],
  },
  // 4.5 Batch submission cadence from an SLA
  {
    id: 'MA-S6-06',
    variant: 'standalone',
    taskId: '4.5',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A freight-audit firm moved non-urgent invoice and bill-of-lading extraction to the Message Batches API. Its client contract says every document’s extraction must be available within 36 hours of arrival.',
    stem: 'Documents arrive around the clock, and a batch can take up to 24 hours to process. What is the least frequent submission schedule that still guarantees the 36-hour commitment?',
    decisiveConstraint:
      'Worst case, a document waits a full submission interval and then the full 24-hour processing window.',
    options: [
      wrong(
        'A',
        'Submit one batch every 36 hours, matching the contract window exactly.',
        'uncalibrated-proxy-or-metric',
        'A document arriving just after a submission waits 36 hours before processing even begins.',
      ),
      wrong(
        'B',
        'Submit one batch every 24 hours, matching the batch processing window.',
        'uncalibrated-proxy-or-metric',
        'The worst case is 24 hours of waiting plus 24 hours of processing, or 48 hours.',
      ),
      wrong(
        'C',
        'Submit one batch every 18 hours, half of the 36-hour contract window.',
        'uncalibrated-proxy-or-metric',
        'The worst case is 18 plus 24, or 42 hours, which still breaks the 36-hour commitment.',
      ),
      right(
        'D',
        'Submit one batch every 12 hours, so waiting plus processing never exceeds 36 hours.',
        'A 12-hour interval plus up to 24 hours of processing is at most 36 hours, and any longer interval can exceed it.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.batchSla, C.batchExpiry],
  },
  // 4.5 Refine the prompt on a sample before a large batch run
  {
    id: 'MA-S6-07',
    variant: 'standalone',
    taskId: '4.5',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A freight-audit firm will run a one-time backlog of 300,000 archived bills of lading through the Message Batches API with a newly written extraction prompt. The prompt has been tried on five documents. On last year\'s backlog, 22% of first-pass results failed validation and took three rounds of resubmission.',
    stem: 'The team wants to keep total cost and the number of resubmission rounds as low as possible. What should it do before submitting the backlog?',
    decisiveConstraint:
      'At this volume, every point of first-pass failure turns into a costly resubmission round, and the prompt is barely tested.',
    options: [
      wrong(
        'A',
        'Submit all 300,000 now, then resubmit whatever fails validation, picked out by custom_id.',
        'wrong-layer-or-scope',
        'Resubmitting by custom_id is the right recovery step, but skipping prompt testing repeats last year\'s multi-round cycle at full volume.',
      ),
      right(
        'B',
        'Refine the prompt on a few hundred varied bills until first-pass validation is high, then submit.',
        'Refining on a representative sample raises the first-pass success rate before volume is committed, which cuts resubmission rounds and cost.',
      ),
      wrong(
        'C',
        'Process the backlog through the synchronous API instead, so failures can be fixed as they appear.',
        'over-engineering-hook-overkill',
        'This gives up the 50% batch discount on a latency-tolerant job and still runs an untested prompt on every document.',
      ),
      wrong(
        'D',
        'Split the backlog into 300 batches of 1,000 bills and submit them all at the same time.',
        'uncalibrated-proxy-or-metric',
        'Batch size changes how results arrive, not how good the prompt is, so the same share of documents still fails.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.sampleRefine, C.batchResubmit],
  },
  // 4.2 Few-shot examples for varied layouts
  {
    id: 'MA-S6-08',
    variant: 'standalone',
    taskId: '4.2',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A freight-audit prompt gives detailed instructions for finding shipper, consignee, and gross weight on ocean bills of lading. Bills from the three largest carriers extract well.',
    stem: 'Bills from small NVOCCs, with unlabeled boxes, consignees written as "TO ORDER OF …", and weights such as "12.4 MT" or "27,340 LBS", return null consignee or weight in 22% of cases. What should the team add?',
    decisiveConstraint:
      'Instructions alone already fail on varied layouts; the model needs to see how those layouts map to fields.',
    options: [
      wrong(
        'A',
        'A longer instruction block that describes every NVOCC layout the team has seen so far.',
        'wrong-layer-or-scope',
        'More prose is what already fails, and it cannot describe layouts that have not appeared yet.',
      ),
      wrong(
        'B',
        'A schema change making consignee and gross weight non-nullable so a value is always returned.',
        'uncalibrated-proxy-or-metric',
        'Forcing a value turns honest nulls into fabricated ones without improving the actual extraction.',
      ),
      right(
        'C',
        'Two to four examples of varied NVOCC layouts showing the correct extraction and why.',
        'Targeted few-shot examples of varied formats teach the mapping and reduce null extraction of required fields.',
      ),
      wrong(
        'D',
        'Fifty examples drawn from the three largest carriers, whose bills already extract well.',
        'uncalibrated-proxy-or-metric',
        'Examples of layouts that already work add tokens without demonstrating the layouts that fail.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.fewShotFormats],
  },
  // 4.1 Explicit categorical criteria instead of confidence language
  {
    id: 'MA-S6-09',
    variant: 'standalone',
    taskId: '4.1',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'Alongside extraction, a freight-audit system asks Claude to flag carrier invoices for auditors. The prompt says: "Flag invoices that look suspicious. Only flag when you are highly confident."',
    stem: 'Auditors dismiss 70% of flags, have started ignoring the queue, and missed two duplicate billings last month. Which prompt change will most improve precision?',
    decisiveConstraint:
      'The prompt has no definition of what to report, so confidence wording cannot make it precise.',
    options: [
      wrong(
        'A',
        'Replace the wording with "be conservative and flag only clear, serious problems".',
        'prompt-as-guarantee',
        'Another general instruction gives Claude no more information about what counts as a reportable problem.',
      ),
      right(
        'B',
        'List what to flag, such as duplicate invoice numbers, and what to skip, such as sub-$1 rounding.',
        'Specific categorical criteria for what to report and what to skip improve precision where confidence language does not.',
      ),
      wrong(
        'C',
        'Have Claude score each invoice’s suspicion from 1 to 10 and flag only scores of 8 and above.',
        'uncalibrated-proxy-or-metric',
        'An uncalibrated self-rating still rests on an undefined notion of suspicious, so the threshold is arbitrary.',
      ),
      wrong(
        'D',
        'Keep the current prompt and cap the flags at 5% of invoices, choosing the highest-confidence ones.',
        'uncalibrated-proxy-or-metric',
        'A quota hides the problem: it drops flags without regard to whether they are real, including duplicates.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.explicitCriteria],
  },
  // 1.5 PreToolUse interception to enforce a posting rule
  {
    id: 'MA-S6-10',
    variant: 'standalone',
    taskId: '1.5',
    domainId: 'agentic-architecture',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A freight-audit agent built on the Agent SDK extracts each invoice and then calls post_to_payables, which schedules carrier payment. Policy: invoices with conflict_detected true or a total above $25,000 must go to the human review queue instead.',
    stem: 'The system prompt states the policy, yet logs show 0.6% of posted invoices violate it. Which change guarantees compliance?',
    decisiveConstraint:
      'Payments follow posting, so the rule must hold every time, and prompt compliance is probabilistic.',
    options: [
      wrong(
        'A',
        'Restate the policy in capitals near the end of the system prompt, with two worked examples.',
        'prompt-as-guarantee',
        'Stronger wording may reduce violations, but prompt instructions still fail some of the time.',
      ),
      wrong(
        'B',
        'Add a PostToolUse hook that reverses any posting that turns out to violate the policy.',
        'wrong-layer-or-scope',
        'A post-call hook runs after the posting has happened; payment may already be scheduled.',
      ),
      wrong(
        'C',
        'Generate a nightly report of policy violations so that finance can claw back the payments.',
        'wrong-layer-or-scope',
        'Detecting violations after the fact leaves the money exposed and the rule unenforced.',
      ),
      right(
        'D',
        'Add a PreToolUse hook on post_to_payables to block these cases and route them to review.',
        'Intercepting the outgoing call enforces the rule deterministically and redirects the case to humans.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.hookBlock, C.hooksCallSide],
  },
  // 1.6 Prompt chaining: per-document passes then a reconciliation pass
  {
    id: 'MA-S6-11',
    variant: 'standalone',
    taskId: '1.6',
    domainId: 'agentic-architecture',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'Customs brokers upload shipment packets: one PDF of 30 to 80 pages holding a carrier invoice, an ocean bill of lading, a packing list, and an arrival notice, always these four. One prompt extracts every field and reconciles the documents.',
    stem: 'On long packets, fields from the middle documents are missed and the reconciliation results are inconsistent. Which design should replace the single prompt?',
    decisiveConstraint:
      'The packet structure is predictable, and one pass is diluting attention across four documents.',
    options: [
      wrong(
        'A',
        'An autonomous agent that decides at each step which part of the packet to investigate next.',
        'over-engineering-hook-overkill',
        'Dynamic decomposition suits open-ended work; this packet always holds the same four documents.',
      ),
      wrong(
        'B',
        'The same single prompt with a higher max_tokens value so there is room for every field.',
        'convention-or-drift-confusion',
        'Output length is not the problem; attention across a long input is, and max_tokens does not change that.',
      ),
      right(
        'C',
        'A chain: extract each document in its own pass, then reconcile the results in a final pass.',
        'Prompt chaining fits a predictable multi-part task: focused per-document passes, then a separate cross-document pass.',
      ),
      wrong(
        'D',
        'The same single prompt with an added instruction to pay special attention to the middle pages.',
        'prompt-as-guarantee',
        'An instruction to attend harder does not remove the attention dilution of one pass over four documents.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [C.chaining],
  },
  // 2.3 Replace a generic tool with a constrained alternative
  {
    id: 'MA-S6-12',
    variant: 'standalone',
    taskId: '2.3',
    domainId: 'tool-design-mcp',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A freight-audit agent loads each invoice from the firm\'s document store with a generic fetch_url tool that accepts any URL. Store documents live under https://docs.audit-store.example/.',
    stem: 'In about 4% of runs, Claude also fetches carrier tracking pages or rate sheets linked on the invoice and extracts charges from those pages instead of the invoice. Which change best keeps extraction tied to stored documents?',
    decisiveConstraint:
      'The tool itself permits any URL, so the misuse is possible by design.',
    options: [
      wrong(
        'A',
        'Tell the agent in its system prompt to fetch only URLs that begin with the document-store prefix.',
        'prompt-as-guarantee',
        'The generic tool still accepts any URL, so compliance stays probabilistic across thousands of runs.',
      ),
      wrong(
        'B',
        'Add a web_search tool so the agent can look up official carrier rate pages instead of guessing links.',
        'wrong-layer-or-scope',
        'This widens the agent\'s reach to more outside content, the opposite of keeping extraction tied to the invoice.',
      ),
      right(
        'C',
        'Replace fetch_url with load_document, which accepts a store document ID and rejects anything else.',
        'A constrained tool that validates its input makes the outside fetch impossible, rather than relying on the model to avoid it.',
      ),
      wrong(
        'D',
        'Force tool_choice to fetch_url on the first turn so the invoice always loads before anything else.',
        'convention-or-drift-confusion',
        'Forcing the first call controls order, not which URL is fetched, and later turns can still load outside pages.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.constrainedTool],
  },
  // 2.2 Structured MCP error metadata
  {
    id: 'MA-S6-13',
    variant: 'standalone',
    taskId: '2.2',
    domainId: 'tool-design-mcp',
    scenarioId: 'structured-data-extraction',
    selectCount: 2,
    scenarioBrief:
      'A freight-audit agent checks billed rates with an in-house MCP tool, get_contract_rate. Upstream timeouts, unknown carrier SCAC codes, and contracts the account may not read all return isError true with the text "Operation failed".',
    stem: 'The agent retries every failure three times, wasting minutes on permission errors, yet gives up on timeouts that would succeed. Which TWO changes to the tool’s error responses help most? Select two.',
    decisiveConstraint:
      'Three very different failures look identical, so the agent cannot choose the right recovery for each.',
    artifact: {
      label: 'Current error result',
      code: lines(
        '{',
        '  "isError": true,',
        '  "content": [{',
        '    "type": "text",',
        '    "text": "Operation failed"',
        '  }]',
        '}',
      ),
    },
    options: [
      right(
        'A',
        'Include errorCategory (transient, validation, or permission) and an isRetryable flag.',
        'Category and retryability tell the agent to retry timeouts and stop retrying permission errors.',
      ),
      wrong(
        'B',
        'Return an empty rate list with no error flag when the SCAC code is not recognized.',
        'silent-suppression-context-loss',
        'Reporting a failure as a successful empty result hides it, so the agent may treat the invoice as unrated.',
      ),
      right(
        'C',
        'Add a readable description, e.g. "SCAC MAEUX not found; codes are 2 to 4 letters".',
        'A specific description lets the agent correct a bad input or explain the failure accurately.',
      ),
      wrong(
        'D',
        'Drop isError and return the error text as an ordinary successful tool result instead.',
        'convention-or-drift-confusion',
        'isError is the MCP signal that a tool failed; removing it makes failures look like valid data.',
      ),
      wrong(
        'E',
        'Leave the responses unchanged and have the agent retry every error ten times with backoff.',
        'over-engineering-hook-overkill',
        'More retries waste even more time on non-retryable errors, and the agent still cannot tell them apart.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.errorMetadata, C.mcpToolErrors],
  },
  // 3.5 Concrete input/output examples for a normalizer
  {
    id: 'MA-S6-14',
    variant: 'standalone',
    taskId: '3.5',
    domainId: 'claude-code-config',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A developer on a freight-audit extraction team asks Claude Code to write normalize_weight(), which turns bill-of-lading weight strings into kilograms. Two rounds of prose descriptions produced versions that disagree.',
    stem: 'One version reads "1.250,5 KG" as 1.2505 kg; the other mishandles "12.4 MT". What should the developer give Claude next?',
    decisiveConstraint:
      'Prose has been interpreted inconsistently twice; the transformation needs to be shown, not described.',
    options: [
      right(
        'A',
        'Two or three input/output pairs, such as "1.250,5 KG" to 1250.5 and "12.4 MT" to 12400.',
        'Concrete examples pin down the exact transformation where prose descriptions have been read inconsistently.',
      ),
      wrong(
        'B',
        'A longer prose description of separators and units, with stronger emphasis on precision.',
        'prompt-as-guarantee',
        'More prose repeats the approach that has already produced two conflicting interpretations.',
      ),
      wrong(
        'C',
        'An instruction to choose whichever interpretation is most common in weight strings.',
        'uncalibrated-proxy-or-metric',
        'Claude has no reliable base rate for these documents, so this pushes the ambiguity into a guess.',
      ),
      wrong(
        'D',
        'A PostToolUse hook that reformats normalize_weight’s return values into kilograms.',
        'over-engineering-hook-overkill',
        'A hook cannot fix logic that misreads the input; the function itself must be written correctly.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.ioExamples],
  },
  // 5.6 Keep conflicting values with source attribution
  {
    id: 'MA-S6-15',
    variant: 'standalone',
    taskId: '5.6',
    domainId: 'context-management-reliability',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A freight-audit pipeline reconciles each invoice with its bill of lading before an audit rule decides on payment. For one shipment, the invoice states 18,200 kg gross weight and the bill states 17,950 kg.',
    stem: 'Reconciliation silently keeps the bill’s value. Auditors cannot tell which document a value came from or that the documents disagreed. Which change fixes this?',
    decisiveConstraint:
      'Both sources are credible, the decision belongs downstream, and attribution is currently being discarded.',
    options: [
      right(
        'A',
        'Keep both weights with source document and page, and flag the conflict for the audit rule.',
        'Annotating conflicting values with their sources lets the audit step reconcile with full provenance.',
      ),
      wrong(
        'B',
        'Record the average of the two weights so neither document is favored over the other.',
        'silent-suppression-context-loss',
        'An average matches neither source and hides that a discrepancy existed at all.',
      ),
      wrong(
        'C',
        'Always prefer whichever document carries the later issue date and discard the other value.',
        'uncalibrated-proxy-or-metric',
        'Issue date says nothing about which weight is right, and dropping the other value loses the conflict.',
      ),
      wrong(
        'D',
        'Keep the bill’s weight and drop the invoice value, to keep the output schema simple.',
        'silent-suppression-context-loss',
        'This is the current behavior; it arbitrarily picks one value and erases the evidence of disagreement.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.conflictAttribution, C.conflictKnowledge],
  },
];
