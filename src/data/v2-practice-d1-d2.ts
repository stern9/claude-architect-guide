import type { Citation, QuestionItem, QuestionOption, TrapCategory } from '../types/content';

/**
 * Domains 1 and 2: 25 practice items authored against SLOT_MANIFEST (track d1-d2).
 *
 * Scenarios are original and synthetic. Every citation is reused verbatim, including its
 * verification date, from the Domain 1 and 2 content and the drift cards.
 */

const GUIDE_URL =
  'https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf';
const CC = 'https://code.claude.com/docs/en';
const API = 'https://platform.claude.com/docs/en';
const RESEARCH = 'https://www.anthropic.com/research';

function guide(taskId: string, excerpt: string, verifiedAt = '2026-12-01'): Citation {
  return {
    title: 'CCAR-F Exam Guide v1.1',
    url: GUIDE_URL,
    anchor: `Task Statement ${taskId}`,
    excerpt,
    authority: 'exam-guide-v1.1',
    verifiedAt,
  };
}

function live(
  title: string, url: string, anchor: string, excerpt: string, verifiedAt = '2026-12-01',
): Citation {
  return { title, url, anchor, excerpt, authority: 'live-docs', verifiedAt };
}

function research(
  title: string, slug: string, anchor: string, excerpt: string, verifiedAt = '2026-12-01',
): Citation {
  return {
    title, url: `${RESEARCH}/${slug}`, anchor, excerpt, authority: 'anthropic-research', verifiedAt,
  };
}

const right = (id: QuestionOption['id'], text: string, rationale: string): QuestionOption => ({
  id, text, isCorrect: true, rationale,
});

const wrong = (
  id: QuestionOption['id'], trapIfWrong: TrapCategory, text: string, rationale: string,
): QuestionOption => ({ id, text, isCorrect: false, rationale, trapIfWrong });

const lines = (...rows: string[]): string => rows.join('\n');

const OLDER = '2026-11-29';

const C = {
  loopKey: guide(
    '1.1', 'continues when stop_reason is "tool_use" and terminates when stop_reason is "end_turn"', OLDER,
  ),
  loopShape: live(
    'How tool use works',
    `${API}/agents-and-tools/tool-use/how-tool-use-works`,
    '#the-agentic-loop-client-tools',
    'The canonical shape is a while loop keyed on stop_reason',
    OLDER,
  ),
  hub: guide(
    '1.2',
    'Routing all subagent communication through the coordinator for observability, consistent error handling, and controlled information flow',
  ),
  delegateGaps: research(
    'How we built our multi-agent research system',
    'multi-agent-research-system',
    'Teach the orchestrator how to delegate',
    'Without detailed task descriptions, agents duplicate work, leave gaps, or fail to find necessary information.',
    OLDER,
  ),
  delegateBrief: research(
    'How we built our multi-agent research system',
    'multi-agent-research-system',
    'Teach the orchestrator how to delegate',
    'Each subagent needs an objective, an output format, guidance on the tools and sources to use, and clear task boundaries.',
  ),
  taskTool: guide('1.3', 'allowedTools must include "Task" for a coordinator to invoke subagents', OLDER),
  taskDrift: live(
    'Subagents in the SDK',
    `${CC}/agent-sdk/subagents`,
    'Detect subagent invocation',
    'The tool appears as `"Agent"` in `tool_use` blocks but as `"Task"` in the `system:init` tools list.',
    OLDER,
  ),
  subagentPrompt: live(
    'Subagents in the SDK',
    `${CC}/agent-sdk/subagents`,
    '#what-subagents-inherit',
    "The only content you pass from parent to subagent is the Agent tool's prompt string",
  ),
  enforcement: guide(
    '1.4',
    'The difference between programmatic enforcement (hooks, prerequisite gates) and prompt-based guidance for workflow ordering',
    OLDER,
  ),
  nonZero: guide(
    '1.4',
    'When deterministic compliance is required (e.g., identity verification before financial operations), prompt instructions alone have a non-zero failure rate',
    OLDER,
  ),
  hooksCallSide: live(
    'Agent SDK hooks', `${CC}/agent-sdk/hooks`, '#available-hooks', 'Tool call request (can block or modify)',
  ),
  hooksReplaceOutput: live(
    'Agent SDK hooks',
    `${CC}/agent-sdk/hooks`,
    '#outputs',
    "To replace the tool's output before Claude sees it, set updatedToolOutput",
  ),
  normalize: guide(
    '1.5',
    'Implementing PostToolUse hooks to normalize heterogeneous data formats (Unix timestamps, ISO 8601, numeric status codes) from different MCP tools before the agent processes them',
  ),
  intercept: guide(
    '1.5',
    'Implementing tool call interception hooks that block policy-violating actions (e.g., refunds exceeding $500) and redirect to alternative workflows (e.g., human escalation)',
  ),
  chainOrAdapt: guide(
    '1.6',
    'prompt chaining for predictable multi-aspect reviews, dynamic decomposition for open-ended investigation tasks',
  ),
  splitPasses: guide(
    '1.6',
    'Prompt chaining patterns that break reviews into sequential steps (e.g., analyze each file individually, then run a cross-file integration pass)',
  ),
  promptChaining: research(
    'Building effective agents',
    'building-effective-agents',
    'Workflow: Prompt chaining',
    'This workflow is ideal for situations where the task can be easily and cleanly decomposed into fixed subtasks.',
  ),
  separateCalls: research(
    'Building effective agents',
    'building-effective-agents',
    'Workflow: Parallelization',
    'LLMs generally perform better when each consideration is handled by a separate LLM call, allowing focused attention on each specific aspect.',
  ),
  resumeChoice: guide(
    '1.7',
    'Choosing between session resumption (when prior context is mostly valid) and starting fresh with injected summaries (when prior tool results are stale)',
  ),
  descriptions: guide(
    '2.1', 'Tool descriptions as the primary mechanism LLMs use for tool selection', OLDER,
  ),
  overlappingTools: research(
    'Writing effective tools for agents',
    'writing-tools-for-agents',
    'Namespacing your tools',
    'When tools overlap in function or have a vague purpose, agents can get confused about which ones to use.',
  ),
  errorMetadata: guide(
    '2.2',
    'Returning structured error metadata including errorCategory (transient/validation/permission), isRetryable boolean, and human-readable descriptions',
    OLDER,
  ),
  uniformErrors: guide(
    '2.2',
    'Why uniform error responses (generic "Operation failed") prevent the agent from making appropriate recovery decisions',
    OLDER,
  ),
  errorSelfCorrect: live(
    'MCP specification: Tools',
    'https://modelcontextprotocol.io/specification/2026-07-28/server/tools',
    '#error-handling',
    'Tool Execution Errors contain actionable feedback that language models can use to self-correct and retry with adjusted parameters',
    OLDER,
  ),
  errorIsFlag: live(
    'MCP specification: Tools',
    'https://modelcontextprotocol.io/specification/2026-07-28/server/tools',
    '#error-handling',
    'They are reported in tool results with isError: true',
    OLDER,
  ),
  roleTools: guide(
    '2.3',
    "Restricting each subagent's tool set to those relevant to its role, preventing cross-specialization misuse",
  ),
  tooManyTools: research(
    'Writing effective tools for agents',
    'writing-tools-for-agents',
    'Choosing the right tools for agents',
    'Too many tools or overlapping tools can also distract agents from pursuing efficient strategies.',
  ),
  allServers: guide(
    '2.4',
    'tools from all configured MCP servers are discovered at connection time and available simultaneously to the agent',
  ),
  toolSearch: live(
    'Connect Claude Code to tools via MCP',
    `${CC}/mcp`,
    'Configure tool search',
    'Tool search is enabled by default: MCP tools are deferred and discovered on demand.',
  ),
  projectScope: live(
    'Connect Claude Code to tools via MCP',
    `${CC}/mcp`,
    '#project-scope',
    'Check .mcp.json into version control so everyone on your team gets the same MCP tools and services.',
    OLDER,
  ),
  toolDescriptions: live(
    'Define tools',
    `${API}/agents-and-tools/tool-use/define-tools`,
    '#best-practices-for-tool-definitions',
    'This is by far the most important factor in tool performance.',
  ),
  grepSelect: guide('2.5', 'Selecting Grep for searching code content across a codebase'),
  grepThenRead: guide(
    '2.5', 'starting with Grep to find entry points, then using Read to follow imports and trace flows', OLDER,
  ),
  globDefaults: live(
    'Tools reference',
    `${CC}/tools-reference`,
    'Glob tool behavior',
    'On macOS, Linux, and WSL, Claude Code leaves Glob and [Grep](#grep-tool-behavior) out of the default tool set',
  ),
} satisfies Record<string, Citation>;

const NOTE_MCP_ERRORS =
  'isError: true is part of the MCP tool-result spec. errorCategory and isRetryable are application-level conventions taught by the guide, not required protocol fields.';
const NOTE_TOOL_SEARCH =
  'DRIFT-06: the exam says tools from all configured servers are discovered at connection time and available simultaneously. Claude Code today defers MCP tool definitions by default and loads them through tool search.';
const NOTE_BUILTINS =
  'DRIFT-07: answer with Grep and Glob on the exam. On macOS, Linux, and WSL, current Claude Code omits the standalone Grep and Glob tools by default and searches through Bash.';

export const V2_PRACTICE_D1_D2: QuestionItem[] = [
  // ----- Domain 1 -----------------------------------------------------------
  {
    id: 'q-v2-p-d1-01',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.4',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief:
      'A ticketing company\'s support agent escalates duplicate-charge refunds above $400 for approval. Tier 2 staff work in a separate console without access to the agent transcript.',
    stem: 'Although the agent has verified identity and the duplicate charge, cases arrive as "Customer wants a refund, please review", and staff spend 14 minutes repeating that work. What should each handoff contain to support a quick decision?',
    decisiveConstraint:
      'The approver cannot see the transcript, so the handoff alone must carry the verified facts and the open decision.',
    options: [
      wrong(
        'A',
        'wrong-layer-or-scope',
        'A chronological recap of every customer message and tool call, followed by the latest ticket status',
        'A full recap is workable, but staff must still dig the facts and the decision out of the chronology.',
      ),
      right(
        'B',
        'Customer ID, verified root cause, refund amount, recommended action, and the approval still pending',
        'A structured, standalone summary gives the approver the verified facts and the single decision left to make.',
      ),
      wrong(
        'C',
        'uncalibrated-proxy-or-metric',
        'Customer ID, case sentiment score, refund amount, and the confidence the agent has in its recommendation',
        'Sentiment and self-reported confidence are unreliable signals, and neither states what was verified or why.',
      ),
      wrong(
        'D',
        'silent-suppression-context-loss',
        'Raw get_customer and list_charges results, so that staff can establish the root cause for themselves',
        'Raw tool output drops the established conclusion and recommendation, so staff repeat the investigation.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.enforcement],
  },
  {
    id: 'q-v2-p-d1-02',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.2',
    domainId: 'agentic-architecture',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'A coordinator migrates the SessionToken type in a 40-package monorepo. It assigns one subagent each to auth/, billing/, and gateway/, and each passes its own tests.',
    stem: 'Production then fails in notifications/, which deserializes the old token from a shared event, although logs show that every subagent met its brief, no brief mentioned shared events, and no integration test covers that consumer. Which change best prevents a repeat in migrations with similar hidden consumers?',
    decisiveConstraint:
      'The assignments were completed correctly, so the gap lies in a decomposition that never covered cross-module dependencies.',
    options: [
      wrong(
        'A',
        'wrong-layer-or-scope',
        'Raise the turn limit of each subagent, and ask it to explore its assigned directory more thoroughly.',
        'Deeper work inside the same three directories still leaves the unassigned consumer unexamined.',
      ),
      wrong(
        'B',
        'silent-suppression-context-loss',
        'Share the completed diffs among all three subagents, and have each review the other two for conflicts.',
        'The three diffs contain nothing about notifications/, so reviewing them cannot reveal the missing consumer.',
      ),
      wrong(
        'C',
        'wrong-layer-or-scope',
        'Run the complete integration suite after the edits, and re-delegate a fix for each consumer that fails.',
        'No integration test covers the notifications/ consumer, so the suite passes and triggers no follow-up.',
      ),
      right(
        'D',
        'Map shared contracts and their consumers first, and assign scopes that cover every known dependency.',
        'Dependency-aware decomposition by the coordinator puts hidden consumers inside someone\'s scope before work begins.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.delegateGaps, C.hub],
  },
  {
    id: 'q-v2-p-d1-03',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.2',
    domainId: 'agentic-architecture',
    scenarioId: 'code-generation-claude-code',
    selectCount: 2,
    scenarioBrief:
      'Before a payments refactor, a coordinator has three subagents document retry behavior, then a synthesis subagent merges the findings. A route inventory lists 14 entry points.',
    stem: 'The draft documents nine entry points well, covers three thinly, and omits two queue workers, and the run ends after one synthesis pass with little budget left. Which TWO changes should the coordinator make?',
    decisiveConstraint:
      'Most findings are sound, so limited budget should go only to gaps identified by evaluating the draft.',
    options: [
      wrong(
        'A',
        'over-engineering-hook-overkill',
        'Rerun the three subagents with their original briefs, then keep whichever draft covers more entry points.',
        'Repeating the full pipeline pays again for nine good results and may leave the same gaps.',
      ),
      right(
        'B',
        'Check each draft against the route inventory, then list the missing and thinly supported entry points.',
        'Evaluating the synthesis against a known inventory turns vague incompleteness into specific gaps.',
      ),
      wrong(
        'C',
        'silent-suppression-context-loss',
        'Let the synthesis subagent infer the missing behavior, then mark those entry points as likely equivalent.',
        'Inference without evidence hides the gap and can misstate how the queue workers actually retry.',
      ),
      wrong(
        'D',
        'over-engineering-hook-overkill',
        'Add a second synthesis subagent over the same findings, then merge both drafts into one final document.',
        'A second synthesis of the same findings cannot supply facts that nobody collected.',
      ),
      right(
        'E',
        'Delegate the listed gaps in targeted briefs, then synthesize again with the new and existing findings.',
        'Targeted re-delegation and re-synthesis close the gaps while preserving the findings that already work.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [C.delegateGaps],
  },
  {
    id: 'q-v2-p-d1-04',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.7',
    domainId: 'agentic-architecture',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'Yesterday an engineer traced webhook deduplication through 31 files in a session named "dedupe-trace". Two unrelated sessions have since run in the same directory.',
    stem: 'git status and git log confirm that none of the 31 files changed. One further question depends on details from the trace. Which is the simplest command that continues the original saved session, keeping its session ID and history?',
    decisiveConstraint:
      'The named session\'s context is still fully valid, and its detail is needed for one continuing line of work.',
    options: [
      right(
        'A',
        'Run claude --resume dedupe-trace, then ask the next question in that session.',
        'Resuming by name restores the still-valid detail and skips the unrelated sessions at no extra effort.',
      ),
      wrong(
        'B',
        'over-engineering-hook-overkill',
        'Run claude to start a new session, paste a trace summary, then read the key files again.',
        'This starts a different session, trades valid detail for a summary, and repeats reading that nothing made necessary.',
      ),
      wrong(
        'C',
        'convention-or-drift-confusion',
        'Run claude --continue in that directory, then ask the next question in that session.',
        'Continuing picks up the most recent session in the directory, which is one of the unrelated ones.',
      ),
      wrong(
        'D',
        'over-engineering-hook-overkill',
        'Run claude --resume dedupe-trace --fork-session, then ask the next question in the branch.',
        'A fork copies the history under a new session ID, which suits divergent approaches and does not continue the original session.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [C.resumeChoice],
  },
  {
    id: 'q-v2-p-d1-05',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.7',
    domainId: 'agentic-architecture',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'An engineer resumes a named session that analyzed cart rounding defects. The session read 26 files and reached conclusions that the engineer wants to keep using.',
    stem: 'Before requesting a patch, the engineer compares the session\'s file list with the changes since the tag that marks its last turn. What should the engineer do if conclusions must be reliable and re-reading everything takes 20 minutes?',
    artifact: {
      label: 'Resumed session and later changes',
      code: lines(
        '$ claude --resume cart-rounding',
        '# read earlier in this session:',
        'src/cart/total.ts',
        'src/cart/coupon.ts',
        'src/tax/round.ts',
        '(23 other files under src/)',
        '',
        '$ git diff --name-only session-end',
        'docs/release-notes.md',
        'src/cart/total.ts',
        'src/tax/round.ts',
      ),
    },
    decisiveConstraint:
      'Only two files that the session analyzed have changed, so the rest of its context remains valid.',
    options: [
      wrong(
        'A',
        'wrong-layer-or-scope',
        'Tell the session that coupon.ts and release-notes.md changed, and request targeted re-analysis of both.',
        'The diff does not list coupon.ts, and the release notes were never part of the analysis.',
      ),
      wrong(
        'B',
        'over-engineering-hook-overkill',
        'Start a fresh session with a structured summary, and request a new reading of all 26 source files.',
        'This is reliable, but 24 unchanged files make a full re-read disproportionate.',
      ),
      right(
        'C',
        'Tell the session that total.ts and round.ts changed, and request targeted re-analysis of both.',
        'Naming the two changed files refreshes the stale results and keeps the valid context from the other 24.',
      ),
      wrong(
        'D',
        'silent-suppression-context-loss',
        'Tell the session to proceed with the patch, and rely on the file contents already in its history.',
        'The history holds outdated contents for two central files, so the patch could rest on code that is gone.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.resumeChoice],
  },
  {
    id: 'q-v2-p-d1-06',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.3',
    domainId: 'agentic-architecture',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 2,
    scenarioBrief:
      'A coordinator allows "Task" and defines two subagents: test_author, which works correctly, and release_notes, which only needs to read CHANGELOG.md and search the merged-change notes stored in release-notes/*.md.',
    stem: 'The coordinator picks release_notes for 1 in 6 suitable requests. In one run, release_notes used Bash to push a tag. Which TWO changes remove that capability and improve selection without affecting test_author?',
    artifact: {
      label: 'AgentDefinition configuration',
      code: lines(
        'agents={',
        '  "release_notes": AgentDefinition(',
        '    description="Helps with code.",',
        '    prompt=RELEASE_PROMPT,',
        '  ),',
        '  "test_author": AgentDefinition(',
        '    description="Writes unit tests for "',
        '                "changed modules.",',
        '    prompt=TEST_PROMPT,',
        '    tools=["Read", "Grep", "Write"],',
        '  ),',
        '}',
      ),
    },
    decisiveConstraint:
      'The release_notes definition has a vague description and no tools field, which leaves selection weak and tools inherited.',
    options: [
      right(
        'A',
        'Rewrite the release_notes description with its purpose and the requests that it should handle.',
        'The description is what the coordinator uses to select a subagent, and "Helps with code" distinguishes nothing.',
      ),
      wrong(
        'B',
        'prompt-as-guarantee',
        'Extend RELEASE_PROMPT with a rule that forbids Bash commands, tag creation, and any repository changes.',
        'A prompt rule lowers the risk but leaves the inherited Bash capability in place.',
      ),
      wrong(
        'C',
        'wrong-layer-or-scope',
        'Remove "Task" from the coordinator allowedTools and have it draft the release notes itself instead.',
        'Without Task the coordinator cannot spawn either subagent, which also breaks test_author.',
      ),
      right(
        'D',
        'Add tools=["Read", "Grep"] to the release_notes definition so that Bash is no longer inherited.',
        'An explicit tools list restricts the subagent to its role and removes the ability to push tags.',
      ),
      wrong(
        'E',
        'over-engineering-hook-overkill',
        'Add a hook that inspects every Bash command from any subagent and denies those that push tags.',
        'A hook can stop tag pushes, but it keeps a capability the role never needs and adds code to maintain.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'drift',
    driftNote:
      'DRIFT-01: answer "Task" on the exam. Live docs renamed the tool "Agent" and keep "Task" as an alias.',
    citations: [C.taskTool, C.taskDrift],
  },
  {
    id: 'q-v2-p-d1-07',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.3',
    domainId: 'agentic-architecture',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'A coordinator delegates dependency audits with a 17-step procedure written for npm lockfiles. Engineers now run it on npm, Poetry, Gradle, Cargo, and vendored repositories, and new layouts appear every month.',
    stem: 'It has stopped at a different step in each ecosystem, and even between two Gradle layouts and two npm workspaces, although its tools could find the versions elsewhere. How should the delegation prompt change so that every report still lists each package, version, and evidence path?',
    decisiveConstraint:
      'The route varies by repository while the required result stays constant, so the prompt should fix the result and not the route.',
    options: [
      wrong(
        'A',
        'over-engineering-hook-overkill',
        'Write a numbered procedure for each package manager, and choose one after detecting the repository type.',
        'Layouts differ even within one package manager and new ones keep appearing, so fixed branches would fail again.',
      ),
      wrong(
        'B',
        'prompt-as-guarantee',
        'Keep the 17-step procedure, and add an instruction to be adaptive whenever any step cannot complete.',
        'A general plea to adapt conflicts with a fixed procedure and defines no measure of a finished audit.',
      ),
      wrong(
        'C',
        'wrong-layer-or-scope',
        'Attach the full coordinator conversation, and let the subagent infer the audit requirements from the discussion.',
        'Inferring requirements from a long conversation leaves the goal and completion criteria unstated.',
      ),
      right(
        'D',
        'State the audit goal, required evidence, and completion criteria, and leave the search route open.',
        'A goal with explicit success criteria lets the subagent adapt its route while the report stays consistent.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [C.delegateBrief, C.subagentPrompt],
  },
  {
    id: 'q-v2-p-d1-08',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.4',
    domainId: 'agentic-architecture',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A CI agent handles pull requests that mix a schema migration, a license-header fix, and a flaky-test diagnosis. Policy requires a recorded rollback approval before apply_migration runs.',
    stem: 'One sequential run makes unrelated work wait 22 minutes for approval, and despite a prompt rule, 3% of migrations ran without it. Unrelated clean checks must finish without waiting on a blocked approval. Which design also enforces the policy and gives reviewers one combined report?',
    decisiveConstraint:
      'The concerns are independent, but one carries a mandatory prerequisite that must hold on every run.',
    options: [
      wrong(
        'A',
        'over-engineering-hook-overkill',
        'Keep one sequential run, gate every step in code on recorded approval, and then combine the results.',
        'The migration becomes safe, but unrelated work still waits for an approval it does not need.',
      ),
      wrong(
        'B',
        'prompt-as-guarantee',
        'Separate the concerns, run them in parallel, instruct the migration agent to await approval, and combine results.',
        'The parallel split is right, but an instruction is the same control that already fails on 3% of migrations.',
      ),
      right(
        'C',
        'Separate the concerns, run them in parallel, gate apply_migration in code, and combine the results.',
        'Decomposition frees the unrelated work, and a code gate on the one risky step makes the prerequisite certain.',
      ),
      wrong(
        'D',
        'wrong-layer-or-scope',
        'Separate the concerns, run them in parallel, check for missing approvals afterward, and combine the results.',
        'A check after execution discovers the violation only once the unapproved migration has been applied.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.enforcement, C.hooksCallSide],
  },
  {
    id: 'q-v2-p-d1-09',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.6',
    domainId: 'agentic-architecture',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A nightly CI job confirms four release requirements and diagnoses failing integration tests. One adaptive planner handles both parts and decides what to run from the diff.',
    stem: 'It skipped a lockfile check on 5% of builds, although its diagnosis works well: a timeout once led it to a fixture, then a clock mock, then the cause. Which design fits if auditors require all four checks on every build?',
    decisiveConstraint:
      'The release requirements are known in advance, while each diagnostic finding determines the next question.',
    options: [
      wrong(
        'A',
        'prompt-as-guarantee',
        'Plan both parts adaptively, and instruct the planner to complete all four checks before it finishes.',
        'An instruction makes skipped checks less likely but does not give auditors a fixed sequence on each build.',
      ),
      right(
        'B',
        'Run the four checks as a fixed chain, and let diagnosis adapt its next step to each finding.',
        'Known requirements suit a predictable chain, and open-ended diagnosis keeps the adaptivity that already works.',
      ),
      wrong(
        'C',
        'wrong-layer-or-scope',
        'Run both parts as fixed chains, and extend the diagnosis chain with steps for each known cause.',
        'A fixed diagnostic list loses the ability to follow findings toward causes that nobody listed.',
      ),
      wrong(
        'D',
        'over-engineering-hook-overkill',
        'Plan both parts adaptively, and run a second planner that audits the first for any skipped checks.',
        'A second adaptive planner adds cost and can skip checks itself, when a fixed chain is simpler.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.chainOrAdapt, C.promptChaining],
  },
  {
    id: 'q-v2-p-d1-10',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.1',
    domainId: 'agentic-architecture',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A contract extraction agent uses find_section, read_clause, and lookup_party. Runs that need one tool turn are accurate, but long contracts need 6 to 11 turns.',
    stem: 'Long runs repeat identical find_section calls, and by turn 5 the output omits parties found in turn 2, although every tool succeeds and requests stay far below the context limit. Which change to the loop fixes the cause?',
    artifact: {
      label: 'Extraction loop',
      code: lines(
        'task = user(contract_prompt)',
        'r = ask([task])',
        'while r.stop_reason == "tool_use":',
        '    results = run_tools(r.content)',
        '    messages = [',
        '        task,',
        '        assistant(r.content),',
        '        user(results),',
        '    ]',
        '    r = ask(messages)',
        'if r.stop_reason != "end_turn":',
        '    mark_incomplete(r)',
      ),
    },
    decisiveConstraint:
      'The stop conditions are right, but each iteration rebuilds messages and discards earlier turns and tool results.',
    options: [
      wrong(
        'A',
        'uncalibrated-proxy-or-metric',
        'Keep rebuilding messages, and end the loop when a reply contains text with every required field.',
        'Text content is not a completion signal, and earlier results would still be lost on every turn.',
      ),
      wrong(
        'B',
        'uncalibrated-proxy-or-metric',
        'Keep rebuilding messages, and cap the loop at five turns before saving the fields found so far.',
        'A low cap cuts off valid 11-turn runs and does nothing to preserve the earlier findings.',
      ),
      wrong(
        'C',
        'over-engineering-hook-overkill',
        'Keep rebuilding messages, and insert a generated summary of earlier tool results into the task prompt.',
        'A summary might help, but it adds a lossy step when the full history fits comfortably.',
      ),
      right(
        'D',
        'Start one messages list, and append every assistant turn and its tool results before each request.',
        'Accumulated history lets Claude use earlier results, and the stop_reason conditions can stay as they are.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.loopKey, C.loopShape],
  },
  {
    id: 'q-v2-p-d1-11',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.4',
    domainId: 'agentic-architecture',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A purchase-order agent extracts fields, calls validate_document, then calls write_erp_record. Posted records trigger supplier payments within minutes and cannot be recalled automatically.',
    stem: 'Despite a prompt rule requiring validation first, 1.4% of writes had no passing result, and others had passed only on an earlier extraction that later changed. What should the team implement if no invalid write is acceptable?',
    decisiveConstraint:
      'Payments follow writes immediately, so the write must be impossible without a pass for the exact data being written.',
    options: [
      wrong(
        'A',
        'prompt-as-guarantee',
        'Require validated: true in the write_erp_record arguments, and reject any call where Claude omits it.',
        'Claude supplies that flag itself, so it records a claim instead of proof that validation passed.',
      ),
      wrong(
        'B',
        'prompt-as-guarantee',
        'Show few-shot examples of validation before each write, and include one case with a revised extraction.',
        'Examples improve ordering but still leave a non-zero failure rate on an irreversible payment.',
      ),
      right(
        'C',
        'Block write_erp_record in code until validate_document has passed for that exact extraction version.',
        'A prerequisite gate on recorded state makes both unvalidated and outdated writes impossible.',
      ),
      wrong(
        'D',
        'wrong-layer-or-scope',
        'Reconcile written records against validation logs hourly, and open a reversal case for each mismatch.',
        'Reconciliation is useful monitoring, but it acts after suppliers have already been paid.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.nonZero, C.hooksCallSide],
  },
  {
    id: 'q-v2-p-d1-12',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.5',
    domainId: 'agentic-architecture',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A freight extraction agent merges results from two vendor MCP servers that the team cannot modify. One returns Unix timestamps with numeric status codes, and the other returns ISO 8601 dates with labels.',
    stem: 'The team registered this PostToolUse hook for both servers and its log shows correct normalized values, yet Claude still confuses dates in 7% of records. Which change ensures that Claude sees only the normalized values?',
    artifact: {
      label: 'PostToolUse hook',
      code: lines(
        'async def normalize(data, use_id, ctx):',
        '    raw = data["tool_response"]',
        '    # Same shape; date and status fixed.',
        '    clean = to_canonical(raw)',
        '    log.info("normalized %s", clean)',
        '    return {}',
      ),
    },
    decisiveConstraint:
      'The hook computes clean values but returns an empty result, so the raw tool output reaches Claude unchanged.',
    options: [
      right(
        'A',
        'Return clean as hookSpecificOutput.updatedToolOutput, so that it replaces the raw result.',
        'updatedToolOutput replaces the result before Claude receives it, and it works for both MCP and built-in tools.',
      ),
      wrong(
        'B',
        'silent-suppression-context-loss',
        'Return clean as hookSpecificOutput.additionalContext, so that it accompanies the raw result.',
        'Claude would see both versions side by side, which keeps the confusing raw values in view.',
      ),
      wrong(
        'C',
        'wrong-layer-or-scope',
        'Move this logic to a hook on outgoing calls, so that values are normalized before execution.',
        'A hook on the outgoing call sees only arguments, because no tool result exists yet.',
      ),
      wrong(
        'D',
        'prompt-as-guarantee',
        'Describe both vendor formats in the system prompt, so that Claude converts each raw result.',
        'Claude would have to convert raw values on every call, and some conversions would still fail.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    driftNote:
      'Wording, not contradiction: Guide v1.1 teaches transforming results with PostToolUse hooks. The live field is updatedToolOutput, returned inside hookSpecificOutput with hookEventName "PostToolUse". It covers built-in and MCP tools, and its value must match the tool output shape. The older updatedMCPToolOutput replaces MCP output only, and live docs prefer updatedToolOutput.',
    citations: [C.normalize, C.hooksReplaceOutput],
  },
  {
    id: 'q-v2-p-d1-13',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.5',
    domainId: 'agentic-architecture',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'A medical-claims agent writes extracted claims with commit_claim. A claim whose line items do not sum to the stated total must stay out of the registry until a person has reviewed its original values.',
    stem: 'In a pilot, a hook denied such writes with only "blocked". Nobody was notified, and Claude resubmitted the claim with an altered line item. Which design enforces the requirement in code, given a queue_for_review service that hooks can also call?',
    decisiveConstraint:
      'The mismatched write must be stopped before execution, and delivery of the original values to review cannot depend on what Claude does next.',
    options: [
      wrong(
        'A',
        'wrong-layer-or-scope',
        'Detect mismatches after commit_claim in a PostToolUse hook, and move those records to queue_for_review.',
        'By the time PostToolUse runs, the invalid claim has already reached the registry.',
      ),
      right(
        'B',
        'Intercept mismatched commit_claim calls, deny and hold them by claim ID, and queue the originals in code.',
        'The hook stops the mismatched write, queues the original values itself, and denies retries for that claim ID until review, so no step depends on Claude following the denial message.',
      ),
      wrong(
        'C',
        'silent-suppression-context-loss',
        'Intercept mismatched commit_claim calls, replace the total with the line-item sum, and allow the write.',
        'Rewriting the total makes the check pass by discarding the discrepancy that a person needs to see.',
      ),
      wrong(
        'D',
        'prompt-as-guarantee',
        'Instruct Claude to compare totals before commit_claim, and call queue_for_review for any mismatch that it finds.',
        'The redirect is right, but a prompt cannot guarantee that every mismatched write is stopped.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    driftNote:
      'Wording, not contradiction: the guide refers to hooks that intercept outgoing tool calls. The live SDK name for that hook is PreToolUse.',
    citations: [C.intercept, C.hooksCallSide],
  },
  {
    id: 'q-v2-p-d1-14',
    pool: 'practice',
    variant: 'standalone',
    taskId: '1.6',
    domainId: 'agentic-architecture',
    scenarioId: 'structured-data-extraction',
    selectCount: 2,
    scenarioBrief:
      'A lender extracts income, collateral, and covenant data from 90-page loan packages in one prompt. Every package fits well within the context window.',
    stem: 'Income is extracted in depth but covenants are thin, and in 8% of packages the borrower name or loan amount conflicts between sections without anyone noticing. Which TWO changes address these failures, given that the three concerns never vary?',
    decisiveConstraint:
      'Attention dilution within one pass and missing checks across sections are two separate failures.',
    options: [
      right(
        'A',
        'Run one focused pass for each concern, with a defined output schema for every pass.',
        'A pass per concern gives income, collateral, and covenants equal attention in a predictable structure.',
      ),
      wrong(
        'B',
        'uncalibrated-proxy-or-metric',
        'Run the existing prompt three times, with the final value chosen by majority vote.',
        'Every run shares the same diluted attention, so a vote can confirm the same omissions.',
      ),
      wrong(
        'C',
        'silent-suppression-context-loss',
        'Run an internal consistency check in each pass, with no comparison between the passes.',
        'A conflict between income and collateral sections is invisible to a check confined to one concern.',
      ),
      right(
        'D',
        'Run an integration pass over all outputs, with names and amounts compared across sections.',
        'A separate integration pass catches cross-section conflicts that focused passes cannot see.',
      ),
      wrong(
        'E',
        'wrong-layer-or-scope',
        'Run the existing prompt on a larger context window, with covenants moved to the beginning.',
        'The packages already fit, and reordering shifts the thin coverage to some other section.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.splitPasses, C.separateCalls],
  },

  // ----- Domain 2 -----------------------------------------------------------
  {
    id: 'q-v2-p-d2-01',
    pool: 'practice',
    variant: 'standalone',
    taskId: '2.2',
    domainId: 'tool-design-mcp',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief:
      'A retailer\'s support agent creates returns through an MCP tool. The 45-day return window is a fixed policy, and no retry or changed argument can alter the outcome.',
    stem: 'For order ORD-88214, the agent made four create_return calls, each returning the result below, then told the customer the system was unavailable. What should the tool change, given that its transient failures are already handled correctly?',
    artifact: {
      label: 'create_return CallToolResult',
      code: lines(
        '{ "isError": true,',
        '  "content": [{',
        '    "type": "text",',
        '    "text": "ERR_RW_45" }],',
        '  "structuredContent": {',
        '    "errorCategory": "business",',
        '    "isRetryable": true,',
        '    "orderId": "ORD-88214"',
        '  } }',
      ),
    },
    decisiveConstraint:
      'The result marks a permanent policy failure as retryable and offers no text that the agent can explain.',
    options: [
      right(
        'A',
        'Set isRetryable to false, and replace the code with a customer-friendly policy explanation.',
        'The agent then stops retrying a permanent rule and can tell the customer the real reason.',
      ),
      wrong(
        'B',
        'silent-suppression-context-loss',
        'Set isError to false, and return an empty return record with the same policy code.',
        'Reporting a rejected return as a success hides the failure and invites a false confirmation.',
      ),
      wrong(
        'C',
        'convention-or-drift-confusion',
        'Set errorCategory to "validation", and ask the agent to resubmit with a corrected order date.',
        'The arguments are valid, so asking for corrected input misstates a business rule as a fixable mistake.',
      ),
      wrong(
        'D',
        'wrong-layer-or-scope',
        'Set a one-retry limit in the agent harness, and escalate the case after a second failure.',
        'A limit trims the waste, but it also restricts valid transient retries and still explains nothing.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'guide-only',
    driftNote: `${NOTE_MCP_ERRORS} The guide also writes "retriable".`,
    citations: [C.errorMetadata, C.errorIsFlag],
  },
  {
    id: 'q-v2-p-d2-02',
    pool: 'practice',
    variant: 'standalone',
    taskId: '2.5',
    domainId: 'tool-design-mcp',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'A team must review every index migration in a 60-package monorepo. By enforced convention, each file is at packages/<name>/migrations/ and ends with _add_index.sql.',
    stem: 'Claude needs the complete file list, but contents vary by database dialect, and thousands of unrelated SQL files in the repository also create indexes. Which approach finds the required files most directly?',
    decisiveConstraint:
      'The files are identified by their naming pattern, and their contents are neither uniform nor distinctive.',
    options: [
      wrong(
        'A',
        'wrong-layer-or-scope',
        'Use Grep with the pattern "CREATE INDEX" across every SQL file under the packages directory.',
        'Content search returns unrelated SQL files and can miss dialects that phrase the statement differently.',
      ),
      right(
        'B',
        'Use Glob with the pattern packages/*/migrations/*_add_index.sql from the repository root.',
        'Glob matches paths by name, which is exactly what identifies these files.',
      ),
      wrong(
        'C',
        'over-engineering-hook-overkill',
        'Use Bash to list every file recursively, then have Claude select the matching names.',
        'A recursive listing contains the answer but fills context with thousands of irrelevant paths.',
      ),
      wrong(
        'D',
        'wrong-layer-or-scope',
        'Use Read on each migration directory index, then follow its references to SQL files.',
        'Read opens file contents and cannot discover paths by pattern, and such indexes may not exist.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'drift',
    driftNote: NOTE_BUILTINS,
    citations: [C.grepSelect, C.globDefaults],
  },
  {
    id: 'q-v2-p-d2-03',
    pool: 'practice',
    variant: 'standalone',
    taskId: '2.5',
    domainId: 'tool-design-mcp',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'An engineer is changing the rounding in computeFee, and Claude must list every caller first. Grep for computeFee returns its definition and one match, in src/fees/index.ts.',
    stem: 'Runtime traces show calls from at least a dozen services, the index file is a wrapper that also exports many unrelated functions, and the repository has 9,000 files. What should Claude do next?',
    decisiveConstraint:
      'A wrapper may expose the function under other names, so those names must be known before callers can be found.',
    options: [
      wrong(
        'A',
        'wrong-layer-or-scope',
        'Grep for imports of src/fees, then report every importing file as a caller of computeFee.',
        'Many of those files import unrelated functions, so the list would be broad and unreliable.',
      ),
      wrong(
        'B',
        'over-engineering-hook-overkill',
        'Read each service in full, then report every file whose logic depends on a computed fee.',
        'This could eventually find callers, but loading whole services floods context before the names are known.',
      ),
      right(
        'C',
        'Read src/fees/index.ts for all the exported names of computeFee, then Grep for each name.',
        'Identifying the exported names first lets a content search find callers that never mention computeFee.',
      ),
      wrong(
        'D',
        'convention-or-drift-confusion',
        'Glob for files with "fee" in their path, then Read each match for calls to computeFee.',
        'Path names do not show who calls a function, and aliased callers would not contain computeFee.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'drift',
    driftNote: NOTE_BUILTINS,
    citations: [C.grepThenRead, C.globDefaults],
  },
  {
    id: 'q-v2-p-d2-04',
    pool: 'practice',
    variant: 'standalone',
    taskId: '2.3',
    domainId: 'tool-design-mcp',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'In a research system, the synthesis, report, and review subagents verify claims by returning to the coordinator, which calls the search subagent. Each role needs every result mid-task before it can continue to its next section, and these round trips add 40% to latency.',
    stem: 'Although 85% of checks are single dates, names, or figures, a trial that gave synthesis the full search toolset led it to begin new research and add unvetted sources. Which design best reduces latency safely?',
    decisiveConstraint:
      'Most checks are simple lookups needed by several roles, and full search access has already caused misuse.',
    options: [
      wrong(
        'A',
        'wrong-layer-or-scope',
        'Keep verification with the search subagent, and have each role batch its checks at the end.',
        'Each role needs the result before its next section, so checks batched at the end arrive too late.',
      ),
      wrong(
        'B',
        'prompt-as-guarantee',
        'Give all three roles the full search toolset, and instruct them to verify existing claims only.',
        'An instruction leaves the open-ended capability that has already produced unvetted research.',
      ),
      wrong(
        'C',
        'over-engineering-hook-overkill',
        'Give each role its own search subagent, and have a hook filter out new sources afterward.',
        'Three more search agents and a filter are disproportionate to simple single-fact lookups.',
      ),
      right(
        'D',
        'Give all three roles a scoped verify_fact tool, and route complex checks through the coordinator.',
        'A narrow cross-role tool handles the frequent simple case while complex research stays with its specialist.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.roleTools, C.tooManyTools],
  },
  {
    id: 'q-v2-p-d2-05',
    pool: 'practice',
    variant: 'standalone',
    taskId: '2.1',
    domainId: 'tool-design-mcp',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A CI agent has analyze_results, which extracts failed cases from JUnit XML, and check_results, which compares a coverage report with the main-branch baseline. Both descriptions mention "test results".',
    stem: 'The agent picks the wrong tool in 18% of builds, although the tools have different inputs and outputs and each implementation is correct. Which change is the smallest that removes the ambiguity?',
    decisiveConstraint:
      'Two correct, separate tools have overlapping names and descriptions, so the selection interface is the source of the fault.',
    options: [
      right(
        'A',
        'Rename them parse_junit_failures and compare_coverage, and give each an input-specific description.',
        'Distinct names and matching descriptions remove the overlap at the point where Claude makes its choice.',
      ),
      wrong(
        'B',
        'over-engineering-hook-overkill',
        'Merge them into one process_results tool, and add a mode parameter that selects failures or coverage.',
        'A merge moves the same ambiguity into a parameter and requires rebuilding two correct tools.',
      ),
      wrong(
        'C',
        'wrong-layer-or-scope',
        'Keep both names, and add eight few-shot examples to the CI prompt that show each tool in use.',
        'Examples may help somewhat, but they add tokens while leaving the overlapping interface in place.',
      ),
      wrong(
        'D',
        'over-engineering-hook-overkill',
        'Keep both names, and add a file-extension router that decides which tool Claude receives on each build.',
        'A router adds a component to maintain when clearer names and descriptions would fix the cause.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [C.descriptions, C.overlappingTools],
  },
  {
    id: 'q-v2-p-d2-06',
    pool: 'practice',
    variant: 'standalone',
    taskId: '2.4',
    domainId: 'tool-design-mcp',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A CI review agent has Grep and an MCP server whose index resolves symbols across 22 repositories. The server connects on every run, and searches for literal log strings must keep using Grep.',
    stem: 'For caller lookups, traces show 41 Grep calls and no index_search calls, so the review misses callers in other repositories. Given the tool definition shown, which change best addresses the cause?',
    artifact: {
      label: 'Tool definition from tools/list',
      code: lines(
        '{ "name": "index_search",',
        '  "description": "Searches code.",',
        '  "inputSchema": {',
        '    "type": "object",',
        '    "properties": {',
        '      "symbol": { "type": "string" }',
        '    },',
        '    "required": ["symbol"]',
        '  } }',
      ),
    },
    decisiveConstraint:
      'The description says nothing that distinguishes the index from Grep, although Grep must remain available.',
    options: [
      wrong(
        'A',
        'over-engineering-hook-overkill',
        'Add a hook that denies Grep whenever its pattern resembles a symbol name, and suggests index_search instead.',
        'A hook could redirect calls, but guessing symbols from patterns is brittle and unneeded for a poor description.',
      ),
      right(
        'B',
        'Expand the description with cross-repository coverage, sample queries, outputs, and when Grep fits better.',
        'A detailed description gives Claude the reason to choose the index for callers and Grep for literal text.',
      ),
      wrong(
        'C',
        'wrong-layer-or-scope',
        'Remove Grep from the tools available in CI, so that every code search goes through index_search.',
        'The index resolves symbols, so removing Grep breaks the required literal log-string searches.',
      ),
      wrong(
        'D',
        'convention-or-drift-confusion',
        'Register the server in ~/.claude.json on the CI runner, so that its tools load before built-ins.',
        'The server already connects, and its configuration scope does not affect which tool Claude selects.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'drift',
    driftNote: `${NOTE_TOOL_SEARCH} Clear descriptions matter in both cases.`,
    citations: [C.allServers, C.toolDescriptions, C.toolSearch],
  },
  {
    id: 'q-v2-p-d2-07',
    pool: 'practice',
    variant: 'standalone',
    taskId: '2.4',
    domainId: 'tool-design-mcp',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A two-person platform team needs two MCP integrations for its CI agent: standard GitHub issue operations, and a proprietary deploy-freeze calendar that applies internal approval rules.',
    stem: 'A maintained community server covers every GitHub operation required, but nothing public supports the calendar, whose rules change monthly. Which plan best fits a team that wants little maintenance and a clear owner for each integration?',
    decisiveConstraint:
      'One need is a standard integration that already exists, while the other is a team-specific workflow.',
    options: [
      wrong(
        'A',
        'over-engineering-hook-overkill',
        'Build one custom server for both integrations, so that a single codebase covers GitHub and the calendar.',
        'One codebase is workable, but the team would maintain GitHub operations that already exist elsewhere.',
      ),
      wrong(
        'B',
        'wrong-layer-or-scope',
        'Fork the community server, and add freeze-calendar tools beside its existing GitHub issue tools.',
        'A fork couples proprietary rules to outside code and makes the team merge every upstream change.',
      ),
      wrong(
        'C',
        'prompt-as-guarantee',
        'Adopt the community server, and copy the current freeze-calendar rules into CLAUDE.md each month.',
        'Copied rules go stale and cannot query the live calendar or apply its approvals reliably.',
      ),
      right(
        'D',
        'Adopt the community server, and build a small custom server that covers only the freeze calendar.',
        'The standard need is adopted, and custom effort goes only to the workflow that this team owns.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [C.projectScope],
  },
  {
    id: 'q-v2-p-d2-08',
    pool: 'practice',
    variant: 'standalone',
    taskId: '2.4',
    domainId: 'tool-design-mcp',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 2,
    scenarioBrief:
      'The issues server is shared by the team and CI. A developer, dev7, is privately testing flaky-lab in several local repositories and will connect it alongside issues.',
    stem: 'CI runs now fail to start flaky-lab, and in dev7\'s local sessions both servers connect but Claude often calls search_tests for past CI runs. Which TWO changes fix both problems while keeping flaky-lab personal to dev7?',
    artifact: {
      label: 'MCP configuration and tools/list',
      code: lines(
        '# .mcp.json (committed)',
        '"mcpServers": {',
        '  "issues": { "command": "issues-mcp" },',
        '  "flaky-lab": {',
        '    "command": "/Users/dev7/flaky-mcp"',
        '  } }',
        '# /Users/dev7/.claude.json',
        '"mcpServers": {}',
        '# tools/list',
        'issues: search_runs "Searches tests"',
        'flaky-lab: search_tests "Searches tests"',
      ),
    },
    decisiveConstraint:
      'A personal server is in shared configuration, and tools from both servers are available together with identical descriptions.',
    options: [
      wrong(
        'A',
        'wrong-layer-or-scope',
        'Replace the flaky-lab path in .mcp.json with a variable that each developer and runner defines.',
        'A variable makes the path portable but still shares an experimental server with the team and CI.',
      ),
      right(
        'B',
        'Move the flaky-lab entry from .mcp.json into the mcpServers object in dev7\'s ~/.claude.json.',
        'User scope keeps the experiment personal, works across dev7\'s repositories, and stops CI from starting it.',
      ),
      right(
        'C',
        'Rewrite both search tool descriptions so that each states its data, inputs, and intended requests.',
        'Tools from both servers are available at once, so distinct descriptions are needed to choose correctly.',
      ),
      wrong(
        'D',
        'wrong-layer-or-scope',
        'Move both server entries from .mcp.json into ~/.claude.json on every developer and runner machine.',
        'The shared issues server belongs in project scope, where every clone receives the same configuration.',
      ),
      wrong(
        'E',
        'convention-or-drift-confusion',
        'Reorder the server entries so that issues connects first and its search tool takes priority.',
        'Configuration order sets no selection priority, because tools from all servers are available together.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'drift',
    driftNote: `${NOTE_TOOL_SEARCH} Project and user scoping still match.`,
    citations: [C.allServers, C.projectScope, C.toolSearch],
  },
  {
    id: 'q-v2-p-d2-09',
    pool: 'practice',
    variant: 'standalone',
    taskId: '2.2',
    domainId: 'tool-design-mcp',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'An extraction agent loads bank statements and payroll files through MCP tools. Role access is granted by a data steward, who usually responds within an hour.',
    stem: 'For account 7731, both calls failed in the same turn with the results below, while 200 other accounts can proceed. What should the agent do next if missing data must never be reported as absent?',
    artifact: {
      label: 'CallToolResult for each call',
      code: lines(
        '# load_statement(period="Mar 2026")',
        '{ "isError": true, "content": [{',
        '    "type": "text",',
        '    "text": "period must be YYYY-MM" }],',
        '  "structuredContent": {',
        '    "errorCategory": "validation" } }',
        '# load_payroll(period="2026-03")',
        '{ "isError": true, "content": [{',
        '    "type": "text",',
        '    "text": "Role lacks payroll:read" }],',
        '  "structuredContent": {',
        '    "errorCategory": "permission" } }',
      ),
    },
    decisiveConstraint:
      'The agent can correct its own invalid argument, but it cannot grant itself the missing permission.',
    options: [
      wrong(
        'A',
        'convention-or-drift-confusion',
        'Resend load_statement with "2026-03", and resend load_payroll after a short backoff in case access returns.',
        'The argument fix is right, but a permission failure is not transient and needs the steward to act.',
      ),
      wrong(
        'B',
        'silent-suppression-context-loss',
        'Resend load_statement with "2026-03", and record payroll as empty so that the batch can continue.',
        'Recording denied access as empty data reports existing payroll records as absent.',
      ),
      right(
        'C',
        'Resend load_statement with "2026-03", and report the payroll access gap to the data steward.',
        'A validation failure is fixed by correcting the input, and a permission failure goes to whoever grants access.',
      ),
      wrong(
        'D',
        'wrong-layer-or-scope',
        'Report both failed calls to the data steward, and hold account 7731 until each one is cleared.',
        'This is safe, but it makes a person resolve a formatting mistake that the agent can correct at once.',
      ),
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'guide-only',
    driftNote: NOTE_MCP_ERRORS,
    citations: [C.errorMetadata, C.errorSelfCorrect],
  },
  {
    id: 'q-v2-p-d2-10',
    pool: 'practice',
    variant: 'standalone',
    taskId: '2.2',
    domainId: 'tool-design-mcp',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'An invoice agent calls find_vendor and creates a vendor record whenever no match exists. The tool returns [] both when the query finds nothing and when the registry times out.',
    stem: 'During a 12-minute outage, the agent created 163 duplicate vendors. How should find_vendor change if the 4% of invoices from genuinely new vendors must still flow through without review?',
    decisiveConstraint:
      'A timeout and a completed search with no match need opposite next steps, so their results must differ.',
    options: [
      right(
        'A',
        'Return isError with retry metadata for timeouts, and a successful empty list for no match.',
        'The agent can retry an access failure and safely create a vendor only after a valid empty result.',
      ),
      wrong(
        'B',
        'convention-or-drift-confusion',
        'Return isError with retry metadata for both timeouts and no match, and let the agent retry.',
        'A completed search with no match is not a failure, so genuinely new vendors would stall in retries.',
      ),
      wrong(
        'C',
        'silent-suppression-context-loss',
        'Retry timeouts three times within the tool, and return an empty list if none succeeds.',
        'Local retries help brief faults, but a 12-minute outage would still end as a false empty result.',
      ),
      wrong(
        'D',
        'uncalibrated-proxy-or-metric',
        'Return an empty list with a confidence score, and let the agent create vendors above a threshold.',
        'A score on the empty list is only a guess about a state that the tool already knows.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'guide-only',
    driftNote: NOTE_MCP_ERRORS,
    citations: [C.uniformErrors, C.errorIsFlag],
  },
  {
    id: 'q-v2-p-d2-11',
    pool: 'practice',
    variant: 'standalone',
    taskId: '2.3',
    domainId: 'tool-design-mcp',
    scenarioId: 'structured-data-extraction',
    selectCount: 2,
    scenarioBrief:
      'A clause-extraction subagent loads contracts with fetch_url, a general tool that accepts any address. All 480,000 approved contracts are in one internal store with stable document IDs.',
    stem: 'Audits trace 6% of extracted clauses to public template sites that the subagent found through links. Which TWO changes keep values inside the store and leave the agent able to recover from a rejected request?',
    decisiveConstraint:
      'The general capability is the source of the fault, so the tool itself must accept only store documents and explain rejections.',
    options: [
      wrong(
        'A',
        'prompt-as-guarantee',
        'Keep fetch_url, and list the store as the only approved source in the subagent system prompt.',
        'A listed rule guides behavior but leaves every outside address reachable.',
      ),
      right(
        'B',
        'Replace fetch_url with a load_document tool that accepts only document IDs from the store.',
        'A constrained tool removes the ability to fetch outside pages while serving the actual need.',
      ),
      wrong(
        'C',
        'wrong-layer-or-scope',
        'Keep fetch_url, and add a later pass that deletes clauses whose source is outside the store.',
        'Cleanup after extraction wastes the work and can leave fields empty that the store could have filled.',
      ),
      wrong(
        'D',
        'convention-or-drift-confusion',
        'Add load_document beside fetch_url, and force it with tool_choice on the first request only.',
        'Forcing the first call says nothing about later turns, where fetch_url would remain available.',
      ),
      right(
        'E',
        'Validate each ID in load_document, and return a structured error for any unknown document.',
        'Validation enforces the boundary in code, and a structured error lets the agent correct its request.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    driftNote:
      'The constrained-tool answer matches live docs. DRIFT-04 applies only to the tool_choice distractor: Fable 5.1 and 5.2, Mythos 5.1 and 5.2, Opus 5.5, Sonnet 5.5, and manual extended thinking on any model reject forced tool_choice; Opus 5 and Haiku 5.5 still accept it.',
    citations: [C.roleTools, C.tooManyTools],
  },
];
