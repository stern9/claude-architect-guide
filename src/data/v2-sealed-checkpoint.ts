import type { Citation, QuestionItem, QuestionOption, TrapCategory } from '../types/content';

/**
 * Sealed cold checkpoint (30 items, slots q-v2-s-01..30 in slot-manifest.ts).
 *
 * Scenarios are original and synthetic. Every citation below repeats a
 * title, URL, anchor, excerpt, and verification date that already exists in
 * the v1 content files; no excerpt or URL is new here.
 */

const GUIDE_URL =
  'https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf';
const CC = 'https://code.claude.com/docs/en';
const API = 'https://platform.claude.com/docs/en';
const RESEARCH = 'https://www.anthropic.com/research';
const PROMPTING = `${API}/build-with-claude/prompt-engineering/claude-prompting-best-practices`;

const NOV_29 = '2026-11-29';
const DEC_01 = '2026-12-01';

const guide = (taskId: string, excerpt: string, verifiedAt: string): Citation => ({
  title: 'CCAR-F Exam Guide v1.1',
  url: GUIDE_URL,
  anchor: `Task Statement ${taskId}`,
  excerpt,
  authority: 'exam-guide-v1.1',
  verifiedAt,
});

const live = (
  title: string,
  url: string,
  anchor: string,
  excerpt: string,
  verifiedAt: string,
): Citation => ({ title, url, anchor, excerpt, authority: 'live-docs', verifiedAt });

const research = (
  title: string,
  slug: string,
  anchor: string,
  excerpt: string,
  verifiedAt: string,
): Citation => ({
  title,
  url: `${RESEARCH}/${slug}`,
  anchor,
  excerpt,
  authority: 'anthropic-research',
  verifiedAt,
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
  loopGuide: guide(
    '1.1',
    'continues when stop_reason is "tool_use" and terminates when stop_reason is "end_turn"',
    NOV_29,
  ),
  loopShape: live(
    'How tool use works',
    `${API}/agents-and-tools/tool-use/how-tool-use-works`,
    '#the-agentic-loop-client-tools',
    'The canonical shape is a while loop keyed on stop_reason',
    NOV_29,
  ),
  hubRouting: guide(
    '1.2',
    'Routing all subagent communication through the coordinator for observability, consistent error handling, and controlled information flow',
    DEC_01,
  ),
  delegateGaps: research(
    'How we built our multi-agent research system',
    'multi-agent-research-system',
    'Teach the orchestrator how to delegate',
    'Without detailed task descriptions, agents duplicate work, leave gaps, or fail to find necessary information.',
    NOV_29,
  ),
  taskBoundaries: research(
    'How we built our multi-agent research system',
    'multi-agent-research-system',
    'Teach the orchestrator how to delegate',
    'Each subagent needs an objective, an output format, guidance on the tools and sources to use, and clear task boundaries.',
    DEC_01,
  ),
  taskTool: guide(
    '1.3',
    'allowedTools must include "Task" for a coordinator to invoke subagents',
    NOV_29,
  ),
  parallelTaskCalls: guide(
    '1.3',
    'Spawning parallel subagents by emitting multiple Task tool calls in a single coordinator response',
    NOV_29,
  ),
  agentToolName: live(
    'Subagents in the SDK',
    `${CC}/agent-sdk/subagents`,
    'Detect subagent invocation',
    'The tool appears as `"Agent"` in `tool_use` blocks but as `"Task"` in the `system:init` tools list.',
    NOV_29,
  ),
  subagentPrompt: live(
    'Subagents in the SDK',
    `${CC}/agent-sdk/subagents`,
    '#what-subagents-inherit',
    "The only content you pass from parent to subagent is the Agent tool's prompt string",
    DEC_01,
  ),
  gateVsPrompt: guide(
    '1.4',
    'The difference between programmatic enforcement (hooks, prerequisite gates) and prompt-based guidance for workflow ordering',
    NOV_29,
  ),
  hookRedirect: guide(
    '1.5',
    'Implementing tool call interception hooks that block policy-violating actions (e.g., refunds exceeding $500) and redirect to alternative workflows (e.g., human escalation)',
    DEC_01,
  ),
  hooksCallSide: live(
    'Agent SDK hooks',
    `${CC}/agent-sdk/hooks`,
    '#available-hooks',
    'Tool call request (can block or modify)',
    DEC_01,
  ),
  chainSteps: guide(
    '1.6',
    'Prompt chaining patterns that break reviews into sequential steps (e.g., analyze each file individually, then run a cross-file integration pass)',
    DEC_01,
  ),
  separateCalls: research(
    'Building effective agents',
    'building-effective-agents',
    'Workflow: Parallelization',
    'LLMs generally perform better when each consideration is handled by a separate LLM call, allowing focused attention on each specific aspect.',
    DEC_01,
  ),
  perFilePlusIntegration: guide(
    '1.6',
    'Splitting large code reviews into per-file local analysis passes plus a separate cross-file integration pass to avoid attention dilution',
    DEC_01,
  ),
  resumeVsFresh: guide(
    '1.7',
    'Choosing between session resumption (when prior context is mostly valid) and starting fresh with injected summaries (when prior tool results are stale)',
    DEC_01,
  ),
  staleSummary: guide(
    '1.7',
    'starting a new session with a structured summary is more reliable than resuming with stale tool results',
    NOV_29,
  ),
  splitGeneric: guide(
    '2.1',
    'Splitting generic tools into purpose-specific tools with defined input/output contracts',
    DEC_01,
  ),
  namedInputs: research(
    'Writing effective tools for agents',
    'writing-tools-for-agents',
    'Prompt-engineering your tool descriptions',
    'input parameters should be unambiguously named',
    DEC_01,
  ),
  overlappingTools: research(
    'Writing effective tools for agents',
    'writing-tools-for-agents',
    'Namespacing your tools',
    'When tools overlap in function or have a vague purpose, agents can get confused about which ones to use.',
    DEC_01,
  ),
  errorMetadata: guide(
    '2.2',
    'Returning structured error metadata including errorCategory (transient/validation/permission), isRetryable boolean, and human-readable descriptions',
    NOV_29,
  ),
  mcpToolErrors: live(
    'MCP specification: Tools',
    'https://modelcontextprotocol.io/specification/2026-07-28/server/tools',
    '#error-handling',
    'Tool Execution Errors contain actionable feedback that language models can use to self-correct and retry with adjusted parameters',
    NOV_29,
  ),
  roleTools: guide(
    '2.3',
    "Restricting each subagent's tool set to those relevant to its role, preventing cross-specialization misuse",
    DEC_01,
  ),
  tooManyTools: research(
    'Writing effective tools for agents',
    'writing-tools-for-agents',
    'Choosing the right tools for agents',
    'Too many tools or overlapping tools can also distract agents from pursuing efficient strategies.',
    DEC_01,
  ),
  mcpProjectScope: live(
    'Connect Claude Code to tools via MCP',
    `${CC}/mcp`,
    '#project-scope',
    'Check .mcp.json into version control so everyone on your team gets the same MCP tools and services.',
    NOV_29,
  ),
  mcpEnvExpansion: live(
    'Connect Claude Code to tools via MCP',
    `${CC}/mcp`,
    'Environment variable expansion in .mcp.json',
    'Claude Code supports environment variable expansion in `.mcp.json` files',
    NOV_29,
  ),
  grepContent: guide('2.5', 'Selecting Grep for searching code content across a codebase', DEC_01),
  globDefault: live(
    'Tools reference',
    `${CC}/tools-reference`,
    'Glob tool behavior',
    'On macOS, Linux, and WSL, Claude Code leaves Glob and [Grep](#grep-tool-behavior) out of the default tool set',
    DEC_01,
  ),
  memoryConcat: live(
    'How Claude remembers your project',
    `${CC}/memory`,
    'How CLAUDE.md files load',
    'All discovered files are concatenated into context rather than overriding each other.',
    NOV_29,
  ),
  skillAllowedTools: guide(
    '3.2',
    'Configuring allowed-tools in skill frontmatter to restrict tool access during skill execution',
    NOV_29,
  ),
  skillPreApprove: live(
    'Extend Claude with skills',
    `${CC}/skills`,
    'Pre-approve tools for a skill',
    'It does not restrict which tools are available',
    NOV_29,
  ),
  commandScopes: guide(
    '3.2',
    'Project-scoped commands in .claude/commands/ (shared via version control) vs user-scoped commands in ~/.claude/commands/ (personal)',
    NOV_29,
  ),
  pathRules: live(
    'How Claude remembers your project',
    `${CC}/memory`,
    'Path-specific rules',
    'Rules can be scoped to specific files using YAML frontmatter with the `paths` field.',
    NOV_29,
  ),
  globByType: guide(
    '3.3',
    'Using glob patterns in path-specific rules to apply conventions to files by type regardless of directory location',
    DEC_01,
  ),
  rulesOverSubdirectory: guide(
    '3.3',
    'Choosing path-specific rules over subdirectory CLAUDE.md files when conventions must apply to files spread across the codebase',
    NOV_29,
  ),
  planMode: live(
    'Choose a permission mode',
    `${CC}/permission-modes`,
    'Analyze before you edit with plan mode',
    'Plan mode tells Claude to research and propose changes without making them.',
    NOV_29,
  ),
  directExecution: guide(
    '3.4',
    'Direct execution is appropriate for simple, well-scoped changes',
    NOV_29,
  ),
  testDrivenIteration: guide(
    '3.5',
    'Test-driven iteration: writing test suites first, then iterating by sharing test failures to guide progressive improvement',
    DEC_01,
  ),
  interactingIssues: guide(
    '3.5',
    'Addressing multiple interacting issues in a single detailed message when fixes interact',
    DEC_01,
  ),
  headlessPrint: live(
    'Run Claude Code programmatically',
    `${CC}/headless`,
    'Basic usage',
    'Add the `-p` (or `--print`) flag to any `claude` command to run it non-interactively.',
    NOV_29,
  ),
  ciProjectContext: guide(
    '3.6',
    'CLAUDE.md as the mechanism for providing project context (testing standards, fixture conventions, review criteria) to CI-invoked Claude Code',
    DEC_01,
  ),
  vagueInstructions: guide(
    '4.1',
    'How general instructions like "be conservative" or "only report high-confidence findings" fail to improve precision',
    NOV_29,
  ),
  beSpecific: live(
    'Prompting best practices',
    PROMPTING,
    'Be clear and direct',
    'Being specific about the output you want can help enhance results.',
    NOV_29,
  ),
  targetedExamples: guide(
    '4.2',
    'Creating 2-4 targeted few-shot examples for ambiguous scenarios that show reasoning',
    NOV_29,
  ),
  generalizeJudgment: guide(
    '4.2',
    'How few-shot examples enable the model to generalize judgment to novel patterns rather than matching only pre-specified cases',
    DEC_01,
  ),
  nullableFields: guide(
    '4.3',
    'Designing schema fields as optional (nullable) when source documents may not contain the information',
    NOV_29,
  ),
  noFabrication: guide(
    '4.3',
    'preventing the model from fabricating values to satisfy required fields',
    DEC_01,
  ),
  retryWithErrors: guide(
    '4.4',
    'include the original document, the failed extraction, and specific validation errors for model self-correction',
    DEC_01,
  ),
  retryLimits: guide(
    '4.4',
    'retries are ineffective when the required information is simply absent from the source document',
    DEC_01,
  ),
  batchSla: guide(
    '4.5',
    'Calculating batch submission frequency based on SLA constraints',
    DEC_01,
  ),
  batchExpiry: live(
    'Batch processing',
    `${API}/build-with-claude/batch-processing`,
    'Batch limitations',
    'Batches expire if processing does not complete within 24 hours.',
    DEC_01,
  ),
  independentReview: guide(
    '4.6',
    'Independent review instances (without prior reasoning context) are more effective at catching subtle issues',
    NOV_29,
  ),
  caseFacts: guide(
    '5.1',
    'into a persistent "case facts" block included in each prompt, outside summarized history',
    DEC_01,
  ),
  vagueSummaries: guide(
    '5.1',
    'condensing numerical values, percentages, dates, and customer-stated expectations into vague summaries',
    DEC_01,
  ),
  unreliableProxies: guide(
    '5.2',
    'Why sentiment-based escalation and self-reported confidence scores are unreliable proxies for actual case complexity',
    NOV_29,
  ),
  errorContext: guide(
    '5.3',
    'Structured error context (failure type, attempted query, partial results, alternative approaches)',
    DEC_01,
  ),
  accessVsEmpty: guide(
    '5.3',
    'The distinction between access failures (timeouts needing retry decisions) and valid empty results',
    DEC_01,
  ),
  targetedSubagents: guide('5.4', 'Spawning subagents to investigate specific questions', DEC_01),
  calibratedConfidence: guide(
    '5.5',
    'Field-level confidence scores calibrated using labeled validation sets for routing review attention',
    NOV_29,
  ),
  aggregateMasks: guide(
    '5.5',
    'may mask poor performance on specific document types or fields',
    NOV_29,
  ),
} satisfies Record<string, Citation>;

export const V2_SEALED_CHECKPOINT: QuestionItem[] = [
  // ----- Domain 1: Agentic Architecture & Orchestration ----------------------
  // 1.1 Continue on tool_use, finish on end_turn, and surface other stop reasons as incomplete
  {
    id: 'q-v2-s-01',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '1.1',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief:
      "A telehealth provider's booking agent streams replies to patients. Its harness treats any response that contains a text block as the final answer and stops calling the API.",
    stem: 'In 14% of sessions the patient sees "Let me pull up your appointment" and nothing more. Those responses carried stop_reason "tool_use", with a text block beside a find_booking request. Product still wants interim text shown. Which change fixes the loop?',
    decisiveConstraint:
      'Text can accompany a pending tool request, so only stop_reason says whether the turn has finished, and how.',
    options: [
      wrong(
        'A',
        'Instruct Claude in the system prompt never to write any text before requesting a tool.',
        'prompt-as-guarantee',
        'A prompt rule can be missed, removes the interim text that product wants, and leaves the faulty exit test in place.',
      ),
      wrong(
        'B',
        'End the loop only when the last content block of a response is a text block.',
        'uncalibrated-proxy-or-metric',
        'Block order is still a content heuristic, and it says nothing reliable about whether a tool request is pending.',
      ),
      right(
        'C',
        'Show text, run tools on "tool_use", finish on "end_turn", and treat "max_tokens" as incomplete.',
        'Keying the loop on stop_reason shows interim text and still runs every requested tool. A truncated turn such as "max_tokens" is reported as unfinished, not looped on and not shown as final.',
      ),
      wrong(
        'D',
        'Allow two further API calls after any text block, then return whatever text has accumulated by that point.',
        'uncalibrated-proxy-or-metric',
        'A fixed call allowance is an arbitrary cap that cuts longer tool chains short and wastes calls on finished turns.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    driftNote:
      'The guide names "tool_use" and "end_turn". Live API responses can also stop for other reasons such as "max_tokens", which a production loop should handle explicitly.',
    citations: [C.loopGuide, C.loopShape],
  },
  // 1.4 Route an unresolved verification case with a self-contained handoff
  {
    id: 'q-v2-s-02',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '1.4',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief:
      "A credit union's support agent may change a member's payout account only after verify_identity passes; a prerequisite gate blocks update_payout otherwise. Fraud specialists work in a separate case tool and cannot open chat transcripts.",
    stem: 'A member fails verification twice because the phone number on file is outdated, and still needs the payout changed before Friday. What should the agent do next?',
    decisiveConstraint:
      'The gate must hold, and the specialist who takes over cannot see the conversation.',
    options: [
      right(
        'A',
        'Escalate with a summary of member ID, request, failed checks, deadline, and next step.',
        'A self-contained structured handoff lets a specialist without transcript access act while the gate stays enforced.',
      ),
      wrong(
        'B',
        'Escalate with a short note that asks the specialist to read the chat for the details.',
        'silent-suppression-context-loss',
        'Specialists cannot open transcripts, so the note arrives without the facts they need and the member must repeat everything.',
      ),
      wrong(
        'C',
        'Retry verify_identity with alternative questions until the member eventually passes the check.',
        'uncalibrated-proxy-or-metric',
        'Unlimited attempts turn an eventual pass into weak evidence of identity and leave the stale phone number unresolved.',
      ),
      wrong(
        'D',
        'Ask engineering to exempt outdated-phone cases from the gate, and then apply the change.',
        'wrong-layer-or-scope',
        'Weakening a deterministic control for a common fraud pattern removes the guarantee that the gate exists to provide.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.gateVsPrompt],
  },
  // 1.7 Resume a named session and name the edited files for targeted re-analysis
  {
    id: 'q-v2-s-03',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '1.7',
    domainId: 'agentic-architecture',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'A payments engineer spent Monday in a session named "ledger-audit", tracing idempotency handling across 52 files. Overnight a teammate merged a fix that edited retry_queue.py and idempotency_keys.py. git diff confirms that none of the other 50 files changed.',
    stem: 'The engineer must finish the audit today with conclusions that match the current code, without repeating exploration that is still valid. Which approach fits best?',
    decisiveConstraint:
      'Nearly all of the earlier context is still valid, and the two files that went stale are known exactly.',
    options: [
      wrong(
        'A',
        'Resume ledger-audit and carry on with the audit, since two small edits rarely alter conclusions.',
        'silent-suppression-context-loss',
        'Both edited files are part of the trace, so continuing unprompted reasons from reads that no longer match the code.',
      ),
      wrong(
        'B',
        'Start a new session from a structured summary, and trace all 52 files again.',
        'over-engineering-hook-overkill',
        'A fresh start suits context that is mostly stale. Here 50 of 52 reads are still valid and would be repeated for nothing.',
      ),
      wrong(
        'C',
        'Fork ledger-audit into a second branch, so that the outdated reads stay behind in the original.',
        'convention-or-drift-confusion',
        'A fork copies the same history, outdated reads included, and nothing tells the new branch which files changed.',
      ),
      right(
        'D',
        'Resume ledger-audit, name the two edited files, and re-check findings affected by them.',
        'Resuming keeps the valid analysis, and naming the changed files limits re-reading to what actually went stale.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [C.resumeVsFresh, C.staleSummary],
  },
  // 1.2 Partition research by source and re-delegate when the first pass leaves gaps
  {
    id: 'q-v2-s-04',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '1.2',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 2,
    scenarioBrief:
      'A hospital procurement group asks a research system about sterilization standards for reusable surgical instruments. The coordinator sends the same broad brief to three search subagents and synthesizes whatever returns.',
    stem: 'All three return overlapping trade-press articles. The final report has no regulator guidance and no clinical studies, although both exist. Which TWO coordinator changes address this?',
    decisiveConstraint:
      'Identical briefs duplicate work, and nothing checks coverage before the report is finalized.',
    options: [
      wrong(
        'A',
        'Add two more search subagents with the same brief, to widen the overall coverage.',
        'over-engineering-hook-overkill',
        'More agents with an identical brief repeat the same searches and add cost without reaching new source types.',
      ),
      right(
        'B',
        'Assign each search subagent a distinct source type: regulators, journals, or trade press.',
        'Partitioning scope by source type stops duplication and sends a subagent to each kind of evidence.',
      ),
      wrong(
        'C',
        'Let the search subagents exchange results directly, so they can avoid duplicates.',
        'wrong-layer-or-scope',
        'Direct exchange bypasses the coordinator and still leaves nobody assigned to regulators or clinical journals.',
      ),
      wrong(
        'D',
        'Tell the synthesis subagent to fill missing sections from its own general knowledge.',
        'silent-suppression-context-loss',
        'Unsourced filler hides the coverage gap behind claims that have no provenance.',
      ),
      right(
        'E',
        'Check the draft for coverage gaps, then re-delegate targeted queries before finalizing.',
        'Evaluating the synthesis and re-delegating lets the coordinator close gaps that the first pass left.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [C.delegateGaps, C.hubRouting],
  },
  // 1.3 Diagnose a coordinator that cannot spawn subagents because allowedTools omits "Task"
  {
    id: 'q-v2-s-05',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '1.3',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'A patent-landscape team upgraded a single research agent into a coordinator. It registered three valid AgentDefinitions (prior-art search, claims analysis, and synthesis), each with a clear description. The coordinator runs with restricted tool permissions and allowedTools ["WebSearch", "Read"].',
    stem: 'Traces show no subagent invocation in any run. The coordinator performs every search itself and exhausts its context on long queries. Per Guide v1.1, which change lets it delegate?',
    decisiveConstraint:
      'The subagents are defined correctly, but the coordinator holds no tool with which to invoke them.',
    options: [
      wrong(
        'A',
        'Rewrite the three subagent descriptions, so that the coordinator recognizes when each one applies.',
        'wrong-layer-or-scope',
        'Descriptions help the coordinator choose among subagents, but it still has no tool that can invoke any of them.',
      ),
      right(
        'B',
        'Add "Task" to the coordinator\'s allowedTools, so that it can spawn the defined subagents.',
        'Under the guide, a coordinator spawns subagents through the Task tool, so allowedTools must include it.',
      ),
      wrong(
        'C',
        'Add a system prompt rule that tells the coordinator to delegate every search it receives.',
        'prompt-as-guarantee',
        'An instruction to delegate cannot be followed while the spawning tool is absent from the coordinator.',
      ),
      wrong(
        'D',
        'Remove WebSearch from the coordinator, so that searching can only happen inside a subagent.',
        'wrong-layer-or-scope',
        'Taking away the search tool leaves the coordinator unable to search and still unable to spawn anything.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'drift',
    driftNote:
      'DRIFT-01: answer "Task" on the exam. Live docs renamed the tool "Agent" and keep "Task" as an alias. Live allowedTools is also an auto-approve list, so omission alone may not block spawning in production.',
    citations: [C.taskTool, C.agentToolName],
  },
  // 1.2 Trace a missing dimension to overly narrow coordinator decomposition
  {
    id: 'q-v2-s-06',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '1.2',
    domainId: 'agentic-architecture',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'A platform team asks its coordinator: "Assess what moving our services from REST polling to event streaming will affect." The coordinator creates three subtasks: client SDK changes, gateway routing changes, and load-test changes. Each subagent returns status "success" with thorough, accurate findings.',
    stem: 'The final assessment reads well but never mentions authentication or data migration, although both are heavily affected. Logs show that no subagent was asked about either. Where should the team direct its fix?',
    decisiveConstraint:
      'Every subagent did exactly what it was asked, so the gap was created when the work was divided.',
    options: [
      wrong(
        'A',
        'At the synthesis subagent, which should be told to preserve every topic present in the findings.',
        'wrong-layer-or-scope',
        'Synthesis can only combine what it receives, and no finding on authentication or migration ever reached it.',
      ),
      wrong(
        'B',
        'At the three subagents, which should be told to analyze their assigned areas in more depth.',
        'wrong-layer-or-scope',
        'Each subagent already covered its assignment thoroughly. More depth in three areas leaves the other two unassigned.',
      ),
      wrong(
        'C',
        'At a new reviewer subagent, which should score every returned finding for its accuracy.',
        'over-engineering-hook-overkill',
        'The findings are accurate, so an accuracy check passes them all and never notices the areas nobody was given.',
      ),
      right(
        'D',
        "At the coordinator's decomposition, which should cover every area the request implies.",
        'The subtasks were too narrow for the request, so the coordinator must divide the work to span every affected area.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.delegateGaps, C.taskBoundaries],
  },
  // 1.6 Run independent checks in parallel and sequence only the step that depends on them
  {
    id: 'q-v2-s-07',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '1.6',
    domainId: 'agentic-architecture',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      "A developer-tools team audits each proposed upgrade of a shared logging library in four stages: a security scan, an API-compatibility check, a dependency-license check, and patch generation. Today the stages run as one chain, each receiving the previous output. The three checks never use one another's results, while the patch needs all three.",
    stem: 'Each stage takes about four minutes, and the audit must fit a ten-minute CI window. Which design fits?',
    decisiveConstraint:
      'Three stages are independent of one another, one stage depends on all three, and a serial run takes sixteen minutes.',
    options: [
      right(
        'A',
        'Run the three checks in parallel, then generate the patch from their combined findings.',
        'Independent checks can run at once, and only the step that depends on their results has to wait for them.',
      ),
      wrong(
        'B',
        'Run all four stages in parallel, then reconcile the patch with the three sets of findings afterwards.',
        'wrong-layer-or-scope',
        'The patch depends on all three findings, so starting it alongside them means it is written without its inputs.',
      ),
      wrong(
        'C',
        'Keep the four-stage chain, and shorten each prompt until the whole run fits the window.',
        'wrong-layer-or-scope',
        'Trimming prompts risks weaker checks and keeps an ordering that three of the four stages do not need.',
      ),
      wrong(
        'D',
        'Let a planner agent choose the stage order on each run, based on the upgrade.',
        'over-engineering-hook-overkill',
        'The stages and their single dependency are known in advance, so a planner adds variability without adding information.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.chainSteps, C.separateCalls, C.parallelTaskCalls],
  },
  // 1.5 Intercept external writes with the appropriate hook and return corrective feedback
  {
    id: 'q-v2-s-08',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '1.5',
    domainId: 'agentic-architecture',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    artifact: {
      label: 'Hook registration (simplified)',
      code: lines(
        'PreToolUse:',
        '  matcher: "ledger_get_.*"',
        '  run: check_credit_limit',
        '  on_fail:',
        '    decision: deny',
        '    reason: "Over limit. Call',
        '      queue_approval(doc_id)."',
        'PostToolUse:',
        '  matcher: "ledger_post_credit"',
        '  run: normalize_dates',
      ),
    },
    scenarioBrief:
      "A telecom's extraction agent reads scanned credit memos and posts each customer credit to the billing ledger through ledger_post_credit. Policy sends any credit above $2,000 to queue_approval instead. Posted credits cannot be recalled. The hook registration is shown.",
    stem: 'Credits above the limit are still reaching the ledger. Which change stops this?',
    decisiveConstraint:
      'The blocking check is attached to read tools, so the irreversible write is never intercepted before it runs.',
    options: [
      wrong(
        'A',
        'Move check_credit_limit to the PostToolUse entry, which already matches ledger_post_credit.',
        'wrong-layer-or-scope',
        'A hook that runs after the tool sees the credit only once it is posted, and posted credits cannot be recalled.',
      ),
      right(
        'B',
        'Point the PreToolUse matcher at ledger_post_credit, and keep the deny reason unchanged.',
        'Intercepting the outgoing write blocks it before it runs, and the existing reason already redirects to queue_approval.',
      ),
      wrong(
        'C',
        'Rewrite the deny reason, so that it names the limit and the approval tool.',
        'wrong-layer-or-scope',
        'The reason already points to the approval tool, and it is never returned because the check does not fire on posting.',
      ),
      wrong(
        'D',
        'Add the credit limit to the system prompt, with examples of credits above it.',
        'prompt-as-guarantee',
        'Prompt guidance has a non-zero failure rate, which is unacceptable for a write that cannot be undone.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    driftNote:
      'Guide v1.1 describes hooks that intercept outgoing tool calls without naming them. The live SDK name is PreToolUse.',
    citations: [C.hookRedirect, C.hooksCallSide],
  },

  // ----- Domain 2: Tool Design & MCP Integration -----------------------------
  // 2.2 Choose distinct recovery behavior for retryable and terminal tool errors
  {
    id: 'q-v2-s-09',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '2.2',
    domainId: 'tool-design-mcp',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief:
      'A grocery delivery service\'s support agent calls reschedule_slot. The tool returns structured errors: a carrier timeout arrives as errorCategory "transient" with isRetryable true, and a closed change window arrives as "business" with isRetryable false and an explanation.',
    stem: 'Today the agent answers both with "Something went wrong, please try later." Customers past the change window keep trying for hours. How should the agent handle the two errors?',
    decisiveConstraint:
      'isRetryable separates a fault that may clear on retry from a rule that no retry will change.',
    options: [
      wrong(
        'A',
        'Retry both errors with exponential backoff, and apologize only after five failed attempts.',
        'wrong-layer-or-scope',
        'Backoff suits the timeout, but a closed window never reopens, so those retries only delay the real answer.',
      ),
      wrong(
        'B',
        'Escalate both errors to a human agent, attaching the raw tool response each time.',
        'over-engineering-hook-overkill',
        'Neither case needs a person: one usually clears on retry and the other only needs an explanation.',
      ),
      right(
        'C',
        'Retry the timeout briefly, and explain the closed window with the options that remain.',
        'A transient fault merits a bounded retry, while a business rule should be explained once with alternatives.',
      ),
      wrong(
        'D',
        'Report both errors as a completed request, so that the conversation can move on politely.',
        'silent-suppression-context-loss',
        'Presenting a failure as success hides it and leaves the customer expecting a delivery slot that was never booked.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'guide-only',
    driftNote:
      'isError: true comes from the MCP specification. errorCategory and isRetryable are application-level conventions taught by Guide v1.1, not required protocol fields.',
    citations: [C.errorMetadata, C.mcpToolErrors],
  },
  // 2.3 Constrain a generic retrieval tool and grant one scoped cross-role lookup
  {
    id: 'q-v2-s-10',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '2.3',
    domainId: 'tool-design-mcp',
    scenarioId: 'multi-agent-research',
    selectCount: 2,
    scenarioBrief:
      "A venture fund's diligence system has a filings subagent that gathers evidence with a generic fetch_url, and a synthesis subagent with no retrieval tools. All approved evidence sits in a regulator's archive, where each filing has an accession number. While drafting a memo, synthesis confirms about 30 quoted figures, and each answer shapes the sentence it writes next.",
    stem: 'Audits find blog posts cited as revenue evidence, and every confirmation costs a coordinator round trip to the filings subagent. Which TWO changes fit best?',
    decisiveConstraint:
      'The generic tool reaches beyond the approved archive, and synthesis has a frequent, simple check that it needs mid-draft.',
    options: [
      right(
        'A',
        'Replace fetch_url with a load_filing tool that accepts only archive accession numbers.',
        'A constrained tool cannot reach a blog, so out-of-archive evidence is ruled out by design.',
      ),
      wrong(
        'B',
        'Keep fetch_url, and add a prompt rule that limits the filings subagent to the archive.',
        'prompt-as-guarantee',
        'The generic tool still accepts any address, so a prompt rule lowers the misuse rate without removing it.',
      ),
      wrong(
        'C',
        'Give synthesis the same fetch_url tool, so that it can confirm figures without any round trips.',
        'wrong-layer-or-scope',
        'This hands an unrestricted, out-of-role tool to a second subagent, where the same misuse can recur.',
      ),
      right(
        'D',
        'Give synthesis a scoped verify_citation lookup that checks one figure against one filing.',
        'A narrow cross-role tool serves a frequent, simple need directly without opening general retrieval to synthesis.',
      ),
      wrong(
        'E',
        'Have synthesis collect its confirmations, and send them to the coordinator after the draft is complete.',
        'wrong-layer-or-scope',
        'Each answer shapes the next sentence, so checks deferred to the end arrive after the draft has been written around them.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.roleTools, C.tooManyTools],
  },
  // 2.4 Select MCP configuration scope from who should receive the server setup
  {
    id: 'q-v2-s-11',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '2.4',
    domainId: 'tool-design-mcp',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    artifact: {
      label: 'MCP server request',
      code: lines(
        'server      audience      auth',
        '----------  ------------  ----------',
        'bench-logs  all 14 devs   per-person',
        '                          token',
        'sim-probe   Imani only,   none',
        '            2-week trial',
      ),
    },
    scenarioBrief:
      'A robotics firmware team shares one repository and uses Claude Code daily. The tech lead has listed two MCP servers to set up, shown in the table. Security policy forbids committing any credential.',
    stem: 'Which configuration delivers each server to the right people?',
    decisiveConstraint:
      'One server is for everyone who clones the repository, and the other is a personal trial for one developer.',
    options: [
      right(
        'A',
        'Put bench-logs in .mcp.json with a ${BENCH_TOKEN} reference, and sim-probe in Imani\'s ~/.claude.json.',
        'Project scope shares the team server through version control without a secret, and user scope keeps the trial personal.',
      ),
      wrong(
        'B',
        "Put both servers in .mcp.json, with each developer's token written beside their name.",
        'wrong-layer-or-scope',
        'This commits credentials against policy and pushes a one-person trial server to all fourteen developers.',
      ),
      wrong(
        'C',
        "Put both servers in every developer's ~/.claude.json, following the steps in the team onboarding guide.",
        'wrong-layer-or-scope',
        'User-level setup is not shared through version control, so the team server depends on manual steps that drift.',
      ),
      wrong(
        'D',
        'Put sim-probe in .mcp.json with a ${PROBE_TOKEN} reference, and bench-logs in Imani\'s ~/.claude.json.',
        'wrong-layer-or-scope',
        'The scopes are reversed: the trial reaches the whole team while the shared server reaches only one developer.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    driftNote: 'Project and user scoping and ${VAR} expansion in .mcp.json still match live docs.',
    citations: [C.mcpProjectScope, C.mcpEnvExpansion],
  },
  // 2.5 Find review targets by file pattern, then trace references with content search
  {
    id: 'q-v2-s-12',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '2.5',
    domainId: 'tool-design-mcp',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A CI review job must inspect every database migration in a repository of 9,000 files. Migrations sit in differently named service folders but always match **/migrations/*.sql. One migration in this pull request drops the column legacy_region.',
    stem: 'The job must list the migration files and then find any code that still references the dropped column, without loading unrelated files. Per Guide v1.1, which tool sequence fits?',
    decisiveConstraint:
      'The files are known by path pattern, while the references are known only by their content.',
    options: [
      wrong(
        'A',
        'Read each service folder in turn, noting migration files and column references on the way.',
        'silent-suppression-context-loss',
        'Loading thousands of unrelated files fills the context long before the references have all been found.',
      ),
      wrong(
        'B',
        'Grep for "migrations" to list the files, then Glob for legacy_region across the repository.',
        'convention-or-drift-confusion',
        'The tools are swapped: Grep searches file contents and Glob matches paths, so neither step returns what is needed.',
      ),
      wrong(
        'C',
        'Glob for the migration pattern, then Read every source file to spot the column.',
        'wrong-layer-or-scope',
        'The first step is right, but reading every source file ignores content search and loads unrelated code.',
      ),
      right(
        'D',
        'Glob for the migration pattern, then Grep for legacy_region and Read the matches.',
        'Glob finds files by path pattern, Grep finds the references by content, and Read is spent only on matches.',
      ),
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'drift',
    driftNote:
      'DRIFT-07: on macOS, Linux and WSL, current Claude Code omits standalone Grep and Glob by default and searches with find and grep through Bash. The exam answer still names Glob for path patterns and Grep for contents.',
    citations: [C.grepContent, C.globDefault],
  },
  // 2.1 Split one overloaded tool into focused tools with separate schemas
  {
    id: 'q-v2-s-13',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '2.1',
    domainId: 'tool-design-mcp',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A freight forwarder\'s extraction agent has one tool, process_document, described as "Processes shipping documents." Its single schema mixes optional flags for three unrelated jobs: ocr_language and deskew for scan cleanup, field_list for header extraction, and target_system and dry_run for export to the customs portal.',
    stem: 'The agent sets dry_run on extraction calls, omits field_list when it wants headers, and sometimes exports a document when asked only to clean a scan. Which change addresses the cause?',
    decisiveConstraint:
      'One schema serves three unrelated jobs, so nothing in the tool tells Claude which flags belong together.',
    options: [
      wrong(
        'A',
        'Mark every flag as required, so that the agent must consider all of them on each call.',
        'wrong-layer-or-scope',
        'Required flags force values for jobs the call is not doing, which invites invented settings and unwanted exports.',
      ),
      right(
        'B',
        'Split it into clean_scan, extract_headers, and export_entry, each with its own schema.',
        'Focused tools with separate schemas make each job a distinct choice and leave no unrelated flags to misuse.',
      ),
      wrong(
        'C',
        'Add a required mode parameter, and have the server ignore any flag outside that mode.',
        'silent-suppression-context-loss',
        'The schema still offers every flag, and dropping mismatched ones in silence hides the mistakes from the agent.',
      ),
      wrong(
        'D',
        'Add system prompt rules that list the valid flag combinations for each kind of request.',
        'prompt-as-guarantee',
        'Prompt rules can be missed and must be kept in step with a schema that still permits every invalid combination.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    driftNote:
      'Emphasis differs: live docs also advise consolidating closely related operations. These three jobs are unrelated and take different inputs, so the guide answer is to split the tool.',
    citations: [C.splitGeneric, C.namedInputs, C.overlappingTools],
  },

  // ----- Domain 3: Claude Code Configuration & Workflows ---------------------
  // 3.1 Resolve conflicting root and subdirectory CLAUDE.md rules that load together
  {
    id: 'q-v2-s-14',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '3.1',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'A fintech monorepo\'s root CLAUDE.md says "Raise typed exceptions; never return error codes." The gateway team added legacy/gateway/CLAUDE.md, which says "Return integer error codes; never raise," expecting it to replace the root rule inside that folder. Claude Code now mixes both styles in gateway code.',
    stem: 'The gateway must keep error codes, and the rest of the repository must keep exceptions. Which change makes generation in legacy/gateway/ consistent?',
    decisiveConstraint:
      'A nested CLAUDE.md adds to the root file and does not replace it, so both contradictory rules are in context.',
    options: [
      wrong(
        'A',
        'Launch sessions from inside legacy/gateway/, because the nearest CLAUDE.md then replaces the root file.',
        'convention-or-drift-confusion',
        'The root file still loads from a subdirectory launch, so both rules remain in context whatever the starting folder.',
      ),
      wrong(
        'B',
        'Copy the root file into the gateway file, because a complete nested file supersedes its parent.',
        'convention-or-drift-confusion',
        'No nested file supersedes its parent, so copying only duplicates content and leaves the contradiction in place.',
      ),
      right(
        'C',
        'Reword the root rule to exempt legacy/gateway/, because both files load into context together.',
        'The files are concatenated, so consistency comes from making the two rules agree about where each applies.',
      ),
      wrong(
        'D',
        'Delete the gateway file, because Claude Code reads only the CLAUDE.md at the repository root.',
        'convention-or-drift-confusion',
        'Subdirectory files do load, and deleting this one would remove the error-code rule that the gateway needs.',
      ),
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'aligned',
    citations: [C.memoryConcat],
  },
  // 3.4 Choose direct execution for a small, well-scoped fix in a large repository
  {
    id: 'q-v2-s-15',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '3.4',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      "A developer who joined a 3,000-file logistics monorepo last week picks up a ticket: parsePostcode() in utils/address.ts rejects valid postcodes that contain a space. CI shows one failing unit test for that case, and its stack trace ends inside the 30-line function. The team used plan mode with Explore subagents for last month's routing rewrite.",
    stem: 'How should the developer approach this ticket in Claude Code?',
    decisiveConstraint:
      'The change is confined to one small function with a failing test that defines done; repository size does not widen it.',
    options: [
      wrong(
        'A',
        'Enter plan mode, because an unfamiliar repository of this size makes any direct edit risky.',
        'over-engineering-hook-overkill',
        'Plan mode pays off for large or ambiguous changes. The size of the repository does not make a one-function fix either.',
      ),
      right(
        'B',
        'Use direct execution: fix the function, then rerun the failing test until it passes.',
        'A well-scoped fix with a failing test to verify against needs no separate planning or exploration phase.',
      ),
      wrong(
        'C',
        'Spawn one subagent per package, and have each report how it uses postcodes before editing.',
        'over-engineering-hook-overkill',
        'Surveying every package spends time and context on code that the failing test shows is not involved.',
      ),
      wrong(
        'D',
        'Start a fresh session with a written summary of the repository, then plan the fix there.',
        'wrong-layer-or-scope',
        'No stale context needs escaping, and a repository summary adds nothing that the stack trace has not already located.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [C.directExecution, C.planMode],
  },
  // 3.2 Interpret skill frontmatter and select personal or project scope
  {
    id: 'q-v2-s-16',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '3.2',
    domainId: 'claude-code-config',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    artifact: {
      label: 'SKILL.md and its location',
      code: lines(
        '# ~/.claude/skills/dep-audit/SKILL.md',
        '---',
        'name: dep-audit',
        'description: Audit dependency risk',
        'context: fork',
        'allowed-tools: Read, Grep, Glob',
        'argument-hint: <package-name>',
        '---',
        'List risky upgrades for $ARGUMENTS.',
      ),
    },
    scenarioBrief:
      "A media company's platform engineer wrote a dependency-audit skill, shown with its path. The team sets three requirements: every engineer gets it on clone, its verbose scan output stays out of the main conversation, and it cannot modify files while running.",
    stem: 'Per Guide v1.1, which single change is still required?',
    decisiveConstraint:
      'The frontmatter already isolates and restricts the skill, but it lives in a personal directory.',
    options: [
      wrong(
        'A',
        'Add context: fork to the frontmatter, so that the scan runs in an isolated subagent.',
        'convention-or-drift-confusion',
        'The frontmatter already sets context: fork, so the output requirement is met.',
      ),
      wrong(
        'B',
        'Add an allowed-tools line that restricts the skill to Read, Grep, and Glob while it runs.',
        'convention-or-drift-confusion',
        'That line is already present, so under the guide the no-modification requirement is met.',
      ),
      wrong(
        'C',
        "Copy the skill folder into each engineer's ~/.claude/skills/ directory during onboarding.",
        'wrong-layer-or-scope',
        'Personal copies are not delivered on clone and drift apart once the skill is updated.',
      ),
      right(
        'D',
        "Move the skill folder into the repository's .claude/skills/ directory, and commit it to version control.",
        'Only the sharing requirement is unmet, and a project-scoped skill in version control reaches everyone who clones.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'drift',
    driftNote:
      'DRIFT-02: Guide v1.1 treats allowed-tools as restricting tool access while the skill runs. Live docs say it pre-approves the listed tools and does not restrict others; block tools there with disallowed-tools or permission deny rules.',
    citations: [C.skillAllowedTools, C.skillPreApprove, C.commandScopes],
  },
  // 3.5 Refine review automation one change at a time and verify with representative diffs
  {
    id: 'q-v2-s-17',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '3.5',
    domainId: 'claude-code-config',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      "A biotech's CI reviewer, built on Claude Code, has three unrelated problems: it misses unsafe schema migrations, comments on import ordering, and writes overlong summaries. An engineer rewrote the whole review prompt at once, and results changed in ways nobody could attribute.",
    stem: 'The team has 20 past pull requests with known expected findings. How should it proceed with refinement?',
    decisiveConstraint:
      'The three problems are independent, and a fixed set of diffs with expected findings is available as a test.',
    options: [
      right(
        'A',
        'Fix one problem per iteration, rerunning the 20 pull requests after each change.',
        'Independent problems are best fixed in sequence, with a fixed test set showing what each change did.',
      ),
      wrong(
        'B',
        'Describe all three problems in one detailed message, then rerun the 20 pull requests.',
        'wrong-layer-or-scope',
        'A single combined message suits interacting fixes; here it repeats the rewrite that nobody could attribute.',
      ),
      wrong(
        'C',
        'Ship each prompt revision to live pull requests, and watch dismissal rates for a month.',
        'uncalibrated-proxy-or-metric',
        'Dismissal rates are slow and noisy, and they cannot show whether an unsafe migration was missed.',
      ),
      wrong(
        'D',
        'Ask Claude to score each revision of the prompt, and keep the highest-scoring version.',
        'uncalibrated-proxy-or-metric',
        'A self-assigned score is not a measurement against the known expected findings.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.testDrivenIteration, C.interactingIssues],
  },
  // 3.6 Give CI test generation the existing tests and the documented conventions
  {
    id: 'q-v2-s-18',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '3.6',
    domainId: 'claude-code-config',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 2,
    scenarioBrief:
      'A travel-booking team runs claude -p nightly to generate unit tests for modules changed that day. Reviewers reject most of the output. A third of the proposed cases repeat scenarios that tests/ already covers, and many others build their own database stubs with hard-coded IDs, which break whenever seed data changes. Shared fixtures live in tests/conftest.py and are described only in an onboarding slide deck.',
    stem: 'Each run starts with no memory of earlier runs. Which TWO changes address the rejected output?',
    decisiveConstraint:
      'The job sees neither what the suite already covers nor the conventions and fixtures the team expects it to use.',
    options: [
      wrong(
        'A',
        'Raise the number of tests generated per module, so that reviewers can discard the repeats.',
        'uncalibrated-proxy-or-metric',
        'More output from the same blind process means more duplicates and brittle stubs for reviewers to wade through.',
      ),
      wrong(
        'B',
        "Resume the previous night's session on each run, so that the job remembers its earlier tests.",
        'wrong-layer-or-scope',
        'An old session recalls what it proposed before, not what the suite covers now, and it carries stale file reads.',
      ),
      right(
        'C',
        'Pass the existing test files for each changed module to the job as context.',
        'Seeing current coverage lets the job aim at real gaps and stop proposing scenarios that are already tested.',
      ),
      wrong(
        'D',
        'Have a second claude -p run grade each generated test, and keep those it scores highly.',
        'uncalibrated-proxy-or-metric',
        'A grader with the same missing context cannot tell a duplicate or a convention breach from a good test.',
      ),
      right(
        'E',
        'Document the testing conventions and shared fixtures in the project CLAUDE.md file.',
        'Project CLAUDE.md is how a CI run receives team standards, so documented fixtures replace hand-built stubs.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    driftNote:
      'Live docs recommend --bare for scripted runs, which skips CLAUDE.md discovery; pass project context explicitly if you use it.',
    citations: [C.ciProjectContext, C.headlessPrint],
  },
  // 3.3 Limit extraction standards to matching paths and keep generic instructions shared
  {
    id: 'q-v2-s-19',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '3.3',
    domainId: 'claude-code-config',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A mortgage-document extraction repository keeps .claude/rules/extraction.md with no frontmatter. It mixes commit and test conventions with detailed schema-authoring standards. Schema files live in schemas/ and in vendors/*/mappings/, all ending .schema.json.',
    stem: 'The schema standards crowd context during unrelated infrastructure work. A developer proposes adding paths: ["schemas/**"] to the whole file. What should the team do instead?',
    decisiveConstraint:
      'Generic conventions must stay loaded everywhere, and schema files sit in more than one directory tree.',
    options: [
      wrong(
        'A',
        'Accept the proposal, since schema standards will then load only inside the schemas folder.',
        'wrong-layer-or-scope',
        'Scoping the whole file drops commit and test conventions elsewhere and misses the vendor mapping schemas.',
      ),
      wrong(
        'B',
        'Move the whole file into schemas/CLAUDE.md, so that it loads for work in that folder.',
        'wrong-layer-or-scope',
        'A directory-bound file cannot follow schema files spread across vendor folders, and it removes the shared conventions.',
      ),
      right(
        'C',
        'Split the file, and scope only its schema standards to **/*.schema.json.',
        'A glob on the file type follows schemas wherever they live, while unscoped conventions keep loading for all work.',
      ),
      wrong(
        'D',
        'Keep the file unscoped, and add a line saying when the schema standards apply.',
        'prompt-as-guarantee',
        'The standards still load into every session, and a sentence about relevance does not free that context.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.pathRules, C.globByType, C.rulesOverSubdirectory],
  },

  // ----- Domain 4: Prompt Engineering & Structured Output --------------------
  // 4.6 Separate per-file findings from cross-file review conclusions
  {
    id: 'q-v2-s-20',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '4.6',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'A ticketing startup generates a 23-file feature with Claude Code, then reviews each file in a separate pass. Every pass is also asked whether the whole change is safe to merge.',
    stem: 'The 23 merge verdicts conflict, and several passes assert problems in files they never saw. The per-file findings themselves are accurate. Which restructuring is best?',
    decisiveConstraint:
      'Local passes are accurate on their own file but are being asked for conclusions that need the whole change.',
    options: [
      wrong(
        'A',
        'Give every per-file pass the full 23-file diff, so that its verdict has complete context.',
        'wrong-layer-or-scope',
        'Loading everything into every pass brings back attention dilution and still yields 23 separate verdicts.',
      ),
      right(
        'B',
        'Limit per-file passes to local findings, and add one cross-file integration pass for data flow.',
        'Local passes stay focused, and a dedicated integration pass owns the conclusions that span files.',
      ),
      wrong(
        'C',
        'Take a majority vote across the 23 verdicts, and merge when most passes approve.',
        'uncalibrated-proxy-or-metric',
        'Counting verdicts from passes that each saw one file measures nothing about cross-file safety.',
      ),
      wrong(
        'D',
        'Ask the session that generated the feature to reconcile the verdicts and then decide.',
        'wrong-layer-or-scope',
        'The generating session keeps its own reasoning context, so it is less likely to question its decisions.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.perFilePlusIntegration, C.independentReview],
  },
  // 4.2 Use contrasting examples to show how findings should cite uncertain evidence
  {
    id: 'q-v2-s-21',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '4.2',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'An ESG research system\'s document-analysis subagent reports findings from studies. It states results from preprints and small pilot studies as settled facts. After the prompt gained "note uncertainty where appropriate", it began hedging every finding, including well-replicated ones.',
    stem: 'Which prompt change is most likely to produce fitting wording, including for kinds of source that the prompt never names?',
    decisiveConstraint:
      'The judgment is ambiguous and must generalize to source types that no rule lists.',
    options: [
      wrong(
        'A',
        'Add a longer rule list that names each study type and the exact hedge phrase to use.',
        'wrong-layer-or-scope',
        'A rule list handles only the study types it names, so unfamiliar sources fall outside it.',
      ),
      wrong(
        'B',
        'Add a required confidence score from 1 to 10 beside every finding that it reports.',
        'uncalibrated-proxy-or-metric',
        'A self-reported number is uncalibrated and does not teach how evidence strength should shape the wording.',
      ),
      wrong(
        'C',
        'Add a standard disclaimer sentence to the end of every section of reported findings.',
        'silent-suppression-context-loss',
        'A blanket disclaimer treats all findings alike, which erases the very distinction the reader needs.',
      ),
      right(
        'D',
        'Add a few contrasting examples of firm and tentative findings, with reasoning.',
        'Targeted examples that show the reasoning let Claude generalize the judgment to sources it has not seen.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    driftNote: 'The guide suggests 2-4 targeted examples; live prompting docs suggest 3-5.',
    citations: [C.targetedExamples, C.generalizeJudgment],
  },
  // 4.1 Disable one high false-positive category while its criteria are refined
  {
    id: 'q-v2-s-22',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '4.1',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A logistics company\'s CI reviewer posts findings in four categories. Across 300 recent pull requests, developers acted on 88% of injection findings, 84% of race-condition findings, and 81% of missing-validation findings, but on only 9% of "possible performance regression" findings. Engineers have begun closing bot comments unread, and last week a valid injection finding was missed that way.',
    stem: 'Refining the performance criteria needs about two weeks of labeling work. What should the team do in the meantime?',
    decisiveConstraint:
      'One category produces nearly all the noise, and it is costing the three accurate categories their audience.',
    options: [
      right(
        'A',
        'Switch off the performance category until its criteria are refined, and keep the other three running.',
        'Removing the one noisy category restores trust in the accurate ones while its criteria are being improved.',
      ),
      wrong(
        'B',
        'Rewrite the entire review prompt now, so that all four categories share one fresh set of criteria.',
        'over-engineering-hook-overkill',
        'A full rewrite puts three well-performing categories at risk and still lacks the labeled data the fourth one needs.',
      ),
      wrong(
        'C',
        'Post only findings whose self-reported confidence exceeds 0.9, across all four categories alike.',
        'uncalibrated-proxy-or-metric',
        'Self-reported confidence is uncalibrated, so the cutoff can hide real injection findings and pass weak performance ones.',
      ),
      wrong(
        'D',
        'Pause the whole reviewer for two weeks, and restore every category once the criteria are ready.',
        'wrong-layer-or-scope',
        'Pausing everything discards two weeks of accurate security and correctness findings to silence one category.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.vagueInstructions, C.beSpecific],
  },
  // 4.5 Set a batch submission interval from the SLA, processing window, and post-processing
  {
    id: 'q-v2-s-23',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '4.5',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A platform team generates a dependency-risk report for every merged pull request. Policy requires each report within 32 hours of the merge. Merges are collected and submitted to the Message Batches API every 12 hours, and publishing a finished report takes up to 4 hours. Assume that every batch completes within its 24-hour window.',
    stem: 'Some reports arrive as late as 40 hours after the merge. Which change meets the policy at the lowest cost?',
    decisiveConstraint:
      'Worst-case delay is the submission interval plus 24 hours of processing plus 4 hours of publishing.',
    options: [
      wrong(
        'A',
        'Submit every 8 hours, because 32 hours minus the 24-hour window leaves 8.',
        'wrong-layer-or-scope',
        'This forgets the publishing step: 8 hours of waiting, 24 of processing, and 4 of publishing total 36.',
      ),
      wrong(
        'B',
        'Keep 12-hour submissions, and poll each batch every minute so that results are collected sooner.',
        'uncalibrated-proxy-or-metric',
        'Faster polling does not shorten the processing bound, so the worst case stays at 40 hours.',
      ),
      right(
        'C',
        'Submit every 4 hours, because waiting, processing, and publishing then total 32 at worst.',
        'The interval must be at most the limit minus processing and publishing: 32 minus 24 minus 4 leaves 4 hours.',
      ),
      wrong(
        'D',
        'Move the reports to synchronous calls, because batch timing is too uncertain for any deadline.',
        'over-engineering-hook-overkill',
        'With the 24-hour bound assumed, a 4-hour interval meets the limit, so paying full price buys nothing.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    driftNote:
      'The arithmetic assumes each batch completes inside the 24-hour window. Requests can expire unprocessed, so production designs keep slack and handle resubmission.',
    citations: [C.batchSla, C.batchExpiry],
  },
  // 4.3 Design schema handling for unknown values and optional evidence
  {
    id: 'q-v2-s-24',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '4.3',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 2,
    artifact: {
      label: 'Extraction tool schema (excerpt)',
      code: lines(
        '"required": ["fault", "channel",',
        '  "next_due", "inspector"],',
        '"properties": {',
        ' "fault": {"enum": ["cable",',
        '   "brake", "motor", "sensor"]},',
        ' "channel": {"enum": ["app",',
        '   "paper", "other"]},',
        ' "channel_detail": {"type": "string"},',
        ' "next_due": {"type":',
        '   ["string", "null"]},',
        ' "inspector": {"type": "string"}',
        '}',
      ),
    },
    scenarioBrief:
      'A port operator extracts crane inspection reports through a tool_use schema, shown in part. Auditors find invented values where a report omits a fact, and misfiled categories where a report fits none of the listed values.',
    stem: 'Which TWO schema changes address the audit findings?',
    decisiveConstraint:
      'One required field cannot be null and one enum has no escape value; the other fields already handle both cases.',
    options: [
      right(
        'A',
        'Add an "other" value to fault, with a fault_detail string that describes the defect.',
        'The fault enum is closed, so an escape value with a detail string stops unlisted defects being misfiled.',
      ),
      wrong(
        'B',
        'Add an "other" value to channel, with a channel_detail string that names the route.',
        'wrong-layer-or-scope',
        'The channel enum already has "other" and a detail field, so this changes nothing.',
      ),
      right(
        'C',
        'Allow null for inspector, so that reports naming no inspector return null.',
        'A required plain string forces a value, so a nullable type removes the pressure to invent a name.',
      ),
      wrong(
        'D',
        'Allow null for next_due, so that reports giving no due date return null.',
        'wrong-layer-or-scope',
        'The next_due field already accepts null, so absent due dates are not the source of invented values.',
      ),
      wrong(
        'E',
        'Add a confidence number to every field, so that reviewers can discard low scores.',
        'uncalibrated-proxy-or-metric',
        'Uncalibrated self-scores do not stop a required string or a closed enum from forcing a wrong value.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    driftNote:
      'DRIFT-05: live docs also offer output_config.format for schema-constrained output, which the guide does not mention. The nullable and escape-value design is the same either way.',
    citations: [C.nullableFields, C.noFabrication],
  },
  // 4.4 Feed specific validation errors back for a targeted retry
  {
    id: 'q-v2-s-25',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '4.4',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A food importer extracts certificates of analysis into JSON. Code validation rejects two kinds of record: 212 where test_date is not ISO 8601 although the certificate prints a date, and 57 where lot_code is empty because the certificate never states one.',
    stem: 'The pipeline currently re-sends every rejected document three times with the message "try again", and neither count improves. Which retry design is best?',
    decisiveConstraint:
      'One failure is a fixable format error, and the other is information that the source does not contain.',
    options: [
      wrong(
        'A',
        'Raise the retry limit to six for both kinds of record, keeping the same short message.',
        'over-engineering-hook-overkill',
        'More attempts with no error detail repeat the same output and multiply the cost.',
      ),
      wrong(
        'B',
        'Send both kinds back with the exact validator message, repeating until every record passes.',
        'wrong-layer-or-scope',
        'Specific feedback fixes the dates, but no retry can produce a lot code that the certificate omits.',
      ),
      wrong(
        'C',
        'Send the lot_code records to a second model, asking it to infer codes from similar certificates.',
        'uncalibrated-proxy-or-metric',
        'Inferring an absent code fabricates data that then passes validation and looks genuine.',
      ),
      right(
        'D',
        'Retry date errors with the document, failed output, and exact error; review absent codes.',
        'Specific error feedback lets Claude correct the format, while absent information goes to review without a retry.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'guide-only',
    driftNote:
      'Guide-only: the retry-with-error-feedback recipe comes from the Exam Guide; it is a design practice, not a product feature.',
    citations: [C.retryWithErrors, C.retryLimits],
  },

  // ----- Domain 5: Context Management & Reliability --------------------------
  // 5.1 Preserve verified facts and provenance as conversation context grows
  {
    id: 'q-v2-s-26',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '5.1',
    domainId: 'context-management-reliability',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief:
      'A car-rental support agent handles a long damage dispute. To stay within context, it summarizes older turns. Late in the chat it tells the customer that a full waiver "was confirmed", when only the customer had claimed that. It also quotes the deposit as "around $300" when the record says $275.',
    stem: 'Which design best prevents both errors?',
    decisiveConstraint:
      'Summaries blur exact values and erase whether a fact came from a system record or from the customer.',
    options: [
      wrong(
        'A',
        'Call every lookup tool again on each turn, so that current values are always in context.',
        'over-engineering-hook-overkill',
        'Repeated lookups bloat the context and still do not record that the waiver was only claimed.',
      ),
      right(
        'B',
        'Keep a case-facts block outside the summary: exact amounts and dates, each tagged verified or claimed.',
        'A persistent block outside summarized history keeps amounts and dates verbatim, and source tags keep claims apart from records.',
      ),
      wrong(
        'C',
        'Keep a case-facts block outside the summary: exact amounts and dates, listed in the order mentioned.',
        'silent-suppression-context-loss',
        'Exact values survive, but without their source the claimed waiver still reads as a confirmed fact.',
      ),
      wrong(
        'D',
        'Tell the summarizer to preserve important details, and to summarize only every twentieth turn.',
        'prompt-as-guarantee',
        'A vague instruction leaves the summarizer to decide what matters, so exact values and sources are still lost.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.caseFacts, C.vagueSummaries],
  },
  // 5.2 Route mandatory escalation and disambiguate matching records before actions
  {
    id: 'q-v2-s-27',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '5.2',
    domainId: 'context-management-reliability',
    scenarioId: 'customer-support-agent',
    selectCount: 2,
    scenarioBrief:
      "A water utility's support agent can apply leak-adjustment credits. A caller gives her name, and find_account returns two accounts under it at different service addresses. She wants a leak credit for a vacant house that she inherited last month and has never lived in or rented out. The written policy grants leak credits to owner-occupiers and to tenants, and it says nothing about vacant or inherited properties.",
    stem: 'Which TWO behaviors should the agent follow?',
    decisiveConstraint:
      'The lookup is ambiguous, and the caller is neither an owner-occupier nor a tenant, so the policy does not cover her case.',
    options: [
      wrong(
        'A',
        'Apply the credit to whichever account shows the most recent payment activity.',
        'uncalibrated-proxy-or-metric',
        'Recent activity is a guess about identity, and a credit applied to the wrong account is a real error.',
      ),
      right(
        'B',
        'Ask for the service address or account number before touching either account.',
        'When a lookup returns several matches, asking for another identifier resolves it without guessing.',
      ),
      wrong(
        'C',
        "Escalate only when the agent's self-rated confidence falls below a fixed threshold.",
        'uncalibrated-proxy-or-metric',
        'Self-reported confidence is an unreliable proxy and may stay high on a case that the policy does not cover.',
      ),
      right(
        'D',
        'Escalate the inherited-property request, because the written policy does not cover it.',
        'A policy gap is an explicit escalation trigger, so the agent should not decide the exception itself.',
      ),
      wrong(
        'E',
        'Approve the credit under the owner-occupier rule, and note that assumption.',
        'uncalibrated-proxy-or-metric',
        'The caller has never occupied the house, so stretching the rule invents policy, and a note does not authorize it.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'guide-only',
    driftNote:
      'Exam Guide v1.1 (Task 5.2) explicitly rejects sentiment scores and raw self-reported confidence for escalation decisions.',
    citations: [C.unreliableProxies],
  },
  // 5.4 Use targeted exploration and carry forward relevant codebase findings
  {
    id: 'q-v2-s-28',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '5.4',
    domainId: 'context-management-reliability',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'In a streaming-video backend, a Claude Code session spent phase one tracing a legacy cache. It established the key format, three write paths, and their files. Phase two spawns one subagent per module with the prompt "migrate cache writes in this module."',
    stem: 'Each subagent re-explores the whole repository and exhausts its context, and several assume different key formats. What should change?',
    decisiveConstraint:
      'Phase-one findings exist only in the main session, and each subagent starts without them.',
    options: [
      wrong(
        'A',
        'Run /compact in the main session before spawning, so that subagents start from less context.',
        'wrong-layer-or-scope',
        'Compacting shrinks the main session only; subagents never received that context in the first place.',
      ),
      wrong(
        'B',
        'Tell each subagent to read every file that mentions the cache before it edits anything.',
        'silent-suppression-context-loss',
        'Broad reading repeats the exploration, fills each context, and still lets the key-format assumptions diverge.',
      ),
      right(
        'C',
        "Summarize the phase-one findings, and put the summary in each subagent's prompt.",
        'Injecting a summary of established findings gives every subagent the same facts and a narrow starting point.',
      ),
      wrong(
        'D',
        "Rely on each subagent to recall the phase-one trace from the main session's history.",
        'convention-or-drift-confusion',
        "Subagents do not inherit the parent's history, so there is nothing for them to recall.",
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.targetedSubagents, C.subagentPrompt],
  },
  // 5.3 Propagate a failed source lookup alongside partial findings
  {
    id: 'q-v2-s-29',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '5.3',
    domainId: 'context-management-reliability',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    artifact: {
      label: 'Registry subagent result',
      code: lines(
        '{"status": "success",',
        ' "findings": [',
        '  {"src": "eu_reg",',
        '   "limit": "0.5% leave-on"}],',
        ' "lookups": {',
        '  "eu_reg": "ok, 1 hit",',
        '  "us_reg": "timeout x3",',
        '  "jp_reg": "ok, 0 hits"}}',
      ),
    },
    scenarioBrief:
      "A cosmetics firm's research system checks ingredient restrictions. The registry subagent already retries timeouts locally. The coordinator received the result shown, then reported that the ingredient is unrestricted outside the EU. That statement was unsupported.",
    stem: "Which change to the subagent's result best prevents this?",
    decisiveConstraint:
      'One registry was never reached and another was searched and found empty, yet the result reports plain success.',
    options: [
      right(
        'A',
        'Return status "partial", with us_reg marked as a timeout and jp_reg as searched without a match.',
        'A top-level partial status stops the result reading as complete. The timeout is flagged as a coverage gap with its failure type, while the empty search stays a confirmed no-match.',
      ),
      wrong(
        'B',
        'Return status "partial", with us_reg and jp_reg both marked failed so the coordinator retries them.',
        'wrong-layer-or-scope',
        'The jp_reg search completed with no hits, so calling it a failure discards a valid empty result.',
      ),
      wrong(
        'C',
        'Return status "failed" for the whole task, so the coordinator discards the result and reruns everything.',
        'silent-suppression-context-loss',
        'Failing everything throws away the EU finding and the valid empty result because one source timed out.',
      ),
      wrong(
        'D',
        'Return status "success" with the findings list only, since the lookups map adds noise for the coordinator.',
        'silent-suppression-context-loss',
        'Removing the lookup outcomes makes an unreachable registry indistinguishable from one with no restriction.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.errorContext, C.accessVsEmpty],
  },
  // 5.5 Calibrate human review routing by measured accuracy for each input segment
  {
    id: 'q-v2-s-30',
    pool: 'sealed',
    variant: 'standalone',
    taskId: '5.5',
    domainId: 'context-management-reliability',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      "A SaaS company's internal tool has Claude label incoming bug reports with an owning team. On 1,500 labeled reports it scored 94% overall against a 92% target: 99% for IDE-plugin reports, 97% for crash dumps, and 81% for free-text emails. Engineers currently confirm every label.",
    stem: 'Leadership wants to cut review effort while catching low-accuracy segments before auto-approval. Which plan is best?',
    decisiveConstraint:
      'The aggregate figure hides one segment that performs far worse than the other two.',
    options: [
      wrong(
        'A',
        'Stop confirming labels altogether, because overall accuracy already exceeds the 92 percent target.',
        'uncalibrated-proxy-or-metric',
        'The aggregate masks the email segment, where roughly one label in five would be misrouted.',
      ),
      wrong(
        'B',
        'Confirm a random tenth of all labels, drawn evenly from across the whole incoming stream.',
        'uncalibrated-proxy-or-metric',
        'Uniform sampling ignores the measured gap, leaving most of the weak email labels unchecked.',
      ),
      wrong(
        'C',
        "Confirm only the labels where Claude's own stated confidence falls below 90 percent.",
        'uncalibrated-proxy-or-metric',
        'Self-reported confidence has not been calibrated against labeled data, so it is not a reliable routing signal.',
      ),
      right(
        'D',
        'Auto-accept plugin and crash-dump labels with spot checks, and keep confirming emails.',
        'Routing by measured per-segment accuracy automates the validated segments and keeps people on the weak one.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'guide-only',
    driftNote:
      'Exam Guide v1.1 contrasts calibrated field-level confidence validated on labeled sets (Task 5.5, valid for review routing) against uncalibrated self-reported confidence (Task 5.2, invalid for escalation).',
    citations: [C.aggregateMasks, C.calibratedConfidence],
  },
];
