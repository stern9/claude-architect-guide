import type { DomainId } from '../types/content';

/**
 * Must-memorize fact sheet: exact flags, paths, parameters, limits that CCAR-F
 * scenario questions hinge on. Sourced from Exam Guide v1.1 and live docs
 * (code.claude.com, platform.claude.com, modelcontextprotocol.io) as of Dec 2026.
 * Drift entries state both answers; the exam answer comes first.
 */
export interface FactSheetEntry {
  id: string;
  /** The exact thing to memorize, e.g. "claude -p" or ".claude/rules/*.md". Rendered as code. */
  term: string;
  /** What it does / when the exam expects it, one or two sentences. */
  meaning: string;
  /** Optional exam trap: the tempting wrong alternative. */
  trap?: string;
  taskIds: string[];
  /** Source URL (exam guide or live docs). */
  sourceUrl: string;
  /**
   * 'aligned' if guide and live docs agree, 'drift' if live docs differ (explain in meaning),
   * 'guide-only' for guide framing, 'live-only' for live-doc facts the guide does not cover.
   */
  driftStatus: 'aligned' | 'guide-only' | 'drift' | 'live-only';
}

export interface FactSheetSection {
  id: string;
  title: string;
  domainId: DomainId;
  entries: FactSheetEntry[];
}

const GUIDE =
  'https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf';
const CC = 'https://code.claude.com/docs/en';
const API = 'https://platform.claude.com/docs/en';
const MCP = 'https://modelcontextprotocol.io/specification/2026-07-28/server';

export const FACT_SHEET: FactSheetSection[] = [
  // ---------------------------------------------------------------------------
  // Domain 1: Agentic Architecture & Orchestration (27%)
  // ---------------------------------------------------------------------------
  {
    id: 'fs-d1',
    title: 'Agentic Architecture & Orchestration',
    domainId: 'agentic-architecture',
    entries: [
      {
        id: 'fs-d1-loop-tool-use',
        term: 'while stop_reason == "tool_use"',
        meaning:
          'The agentic loop: run every requested tool, append the assistant turn plus a user turn of tool_result blocks, and call again. Exit on any other stop_reason; "end_turn" is the normal finish.',
        trap: 'Stopping when the reply contains text, or capping iterations as the primary stop condition.',
        taskIds: ['1.1'],
        sourceUrl: `${API}/agents-and-tools/tool-use/how-tool-use-works`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d1-stop-reasons',
        term: 'end_turn · tool_use · max_tokens · stop_sequence · pause_turn · refusal · model_context_window_exceeded',
        meaning:
          'The seven live stop_reason values; the exam tests tool_use vs end_turn and mentions max_tokens. max_tokens means the output was cut off (raise max_tokens and retry), not that the task is done.',
        trap: 'Treating max_tokens as a successful finish.',
        taskIds: ['1.1'],
        sourceUrl: `${API}/build-with-claude/handling-stop-reasons`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d1-pause-turn',
        term: 'stop_reason: "pause_turn"',
        meaning:
          'Not in Exam Guide v1.1; live docs: a server-tool loop (web search, code execution) hit its iteration limit, 10 by default. Re-send the conversation with the paused assistant content unchanged and no new user message.',
        trap: 'Confusing it with tool_use: client tools you run always return tool_use, never pause_turn.',
        taskIds: ['1.1'],
        sourceUrl: `${API}/build-with-claude/handling-stop-reasons`,
        driftStatus: 'live-only',
      },
      {
        id: 'fs-d1-tool-result-order',
        term: '{"type":"tool_result","tool_use_id":…,"content":…,"is_error":true}',
        meaning:
          'One tool_result per tool_use, in the user message right after the assistant turn, with tool_result blocks first in the content array. Set is_error: true when the tool failed so Claude can retry or explain.',
        trap: 'Putting explanatory text before the tool_result blocks (HTTP 400).',
        taskIds: ['1.1', '2.2'],
        sourceUrl: `${API}/agents-and-tools/tool-use/handle-tool-calls`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d1-task-tool',
        term: 'allowedTools: [..., "Task"]',
        meaning:
          'Exam: a coordinator spawns subagents with the Task tool, so "Task" must be in allowedTools. Live docs today: the tool is named "Agent" in tool_use blocks (older versions used "Task", and system:init still lists "Task"), and allowedTools only auto-approves.',
        trap: 'Answering "Agent" on the exam, or assuming subagents inherit the coordinator’s tools automatically.',
        taskIds: ['1.3'],
        sourceUrl: `${CC}/agent-sdk/subagents`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d1-agentdefinition',
        term: 'AgentDefinition { description, prompt, tools, model }',
        meaning:
          'description (required) tells the coordinator when to delegate; prompt (required) is the subagent’s system prompt; tools restricts its tool set (omitted = inherits); model accepts an alias, a full ID or "inherit". Passed through the agents option of query().',
        trap: 'Thinking description is cosmetic: it is what automatic delegation matches against.',
        taskIds: ['1.3', '2.3'],
        sourceUrl: `${CC}/agent-sdk/subagents`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d1-subagent-context',
        term: 'Subagent context = its prompt string only',
        meaning:
          'A subagent starts fresh: it does not see the parent’s history, tool results or system prompt, so the coordinator must paste prior findings into the spawn prompt. Only its final message returns to the parent.',
        trap: 'Assuming the synthesis subagent can see the search subagent’s results.',
        taskIds: ['1.2', '1.3'],
        sourceUrl: `${CC}/agent-sdk/subagents`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d1-parallel-spawn',
        term: 'Multiple Task calls in ONE response',
        meaning:
          'Parallel subagents come from the coordinator emitting several Task tool_use blocks in a single assistant turn. Spawning them across separate turns runs them sequentially.',
        trap: 'One Task call per turn "to keep things ordered".',
        taskIds: ['1.3'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d1-hub-spoke',
        term: 'Hub-and-spoke: all traffic via coordinator',
        meaning:
          'The coordinator decomposes, delegates, aggregates and routes every inter-subagent message, giving one place for observability and error handling. Pick subagents per query rather than always running the full pipeline.',
        trap: 'Letting subagents call each other directly.',
        taskIds: ['1.2'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d1-hook-pretooluse',
        term: 'PreToolUse → permissionDecision: "deny"',
        meaning:
          'A PreToolUse hook sees the outgoing call and can block it (deny), rewrite it (updatedInput), or allow/ask/defer, with permissionDecisionReason sent to the model. Use it for hard rules such as blocking refunds over $500 and redirecting to escalation.',
        trap: 'Putting "never refund over $500" in the system prompt when compliance must be guaranteed.',
        taskIds: ['1.4', '1.5'],
        sourceUrl: `${CC}/agent-sdk/hooks`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d1-hook-posttooluse',
        term: 'PostToolUse → updatedToolOutput / additionalContext',
        meaning:
          'A PostToolUse hook intercepts the tool result before Claude sees it: normalise Unix timestamps, ISO 8601 and status codes into one format, or append context. updatedToolOutput replaces output for built-in and MCP tools (older updatedMCPToolOutput is MCP-only).',
        trap: 'Using PreToolUse to clean up results; the tool has not run yet.',
        taskIds: ['1.5'],
        sourceUrl: `${CC}/agent-sdk/hooks`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d1-hook-exit2',
        term: 'exit 2 (command hook)',
        meaning:
          'For shell-command hooks: exit 0 = success (JSON output applied), exit 2 = blocking error, any other code = non-blocking error. Exit 2 on PreToolUse blocks the call; on PostToolUse it only shows stderr to Claude because the tool already ran.',
        trap: 'Expecting exit 1 to block, or PostToolUse exit 2 to undo the action.',
        taskIds: ['1.5'],
        sourceUrl: `${CC}/hooks`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d1-hook-matcher',
        term: 'matcher: "Write|Edit"',
        meaning:
          'Hook matchers filter by tool name (regex-style alternation); no matcher means the hook fires for every event of that type. A Write|Edit hook does not fire if the same file is changed through Bash.',
        trap: 'Assuming a Write|Edit matcher covers every way to modify a file.',
        taskIds: ['1.5'],
        sourceUrl: `${CC}/agent-sdk/hooks`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d1-prereq-gate',
        term: 'Programmatic prerequisite gate',
        meaning:
          'Block lookup_order/process_refund until get_customer has returned a verified ID; prompt instructions alone have a non-zero failure rate. This is the guide’s answer whenever ordering must be deterministic.',
        trap: '"Make the system prompt say verification is mandatory."',
        taskIds: ['1.4'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d1-handoff',
        term: 'Handoff summary: customer ID · root cause · amount · recommended action',
        meaning:
          'When escalating mid-process, compile a structured summary, because the human agent cannot see the transcript. Include what was verified and what was attempted.',
        trap: 'Forwarding the raw conversation or a one-line "customer needs help".',
        taskIds: ['1.4'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d1-chaining-vs-dynamic',
        term: 'Prompt chaining vs dynamic decomposition',
        meaning:
          'Fixed sequential chains suit predictable multi-aspect work (per-file review then a cross-file pass). Open-ended work ("add tests to a legacy codebase") needs adaptive plans: map structure, rank high-impact areas, re-plan as you learn.',
        trap: 'A fixed pipeline for open-ended investigation.',
        taskIds: ['1.6'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d1-resume-name',
        term: 'claude --resume <session-name>',
        meaning:
          'Resumes a specific prior session by name or ID (-r); name a session with --name/-n or /rename. --continue/-c instead picks the most recent conversation in the current directory.',
        trap: 'Using --continue when several investigations are running and you need a specific one.',
        taskIds: ['1.7'],
        sourceUrl: `${CC}/cli-reference`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d1-fork-session',
        term: 'fork_session=True · forkSession: true · --fork-session',
        meaning:
          'Used with resume, it creates a new session ID that starts from a copy of the original history; the original stays unchanged. Use it to compare two approaches from one shared analysis.',
        trap: 'Forking to undo file edits: forks branch the conversation, not the filesystem.',
        taskIds: ['1.7', '1.3'],
        sourceUrl: `${CC}/agent-sdk/sessions`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d1-resume-vs-fresh',
        term: 'Resume vs fresh session + summary',
        meaning:
          'Resume when prior context is still mostly valid, and tell the agent exactly which files changed. If the earlier tool results are stale, start fresh with an injected structured summary.',
        trap: 'Resuming after a big refactor and trusting the old tool results.',
        taskIds: ['1.7'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d1-sdk-session-id',
        term: 'ResultMessage.session_id → options.resume',
        meaning:
          'In the Agent SDK, capture session_id from the result message and pass it as resume to continue that exact session; continue: true (TS) / continue_conversation=True (Py) picks the most recent one. Transcripts live in ~/.claude/projects/<encoded-cwd>/*.jsonl.',
        trap: 'Expecting a resumed session on a different machine without moving the transcript.',
        taskIds: ['1.7'],
        sourceUrl: `${CC}/agent-sdk/sessions`,
        driftStatus: 'aligned',
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Domain 2: Tool Design & MCP Integration (18%)
  // ---------------------------------------------------------------------------
  {
    id: 'fs-d2',
    title: 'Tool Design & MCP Integration',
    domainId: 'tool-design-mcp',
    entries: [
      {
        id: 'fs-d2-descriptions',
        term: 'Tool description = primary selection signal',
        meaning:
          'State what the tool does, when to use it (and when not), input formats, edge cases and how it differs from look-alikes; live docs say aim for 3–4+ sentences. Fix misrouting by renaming and rewriting overlapping tools (analyze_content → extract_web_results).',
        trap: 'Adding a routing classifier or few-shot examples before fixing the descriptions.',
        taskIds: ['2.1'],
        sourceUrl: `${API}/agents-and-tools/tool-use/define-tools`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d2-tool-count',
        term: '4–5 tools per agent, not 18',
        meaning:
          'Too many tools degrade selection; give each subagent only its role’s tools plus narrow cross-role helpers such as verify_fact. Replace generic tools with constrained ones (fetch_url → load_document).',
        trap: 'Giving every agent every tool "for flexibility".',
        taskIds: ['2.3'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d2-tool-choice',
        term: 'tool_choice: auto | any | {"type":"tool","name":"…"} | none',
        meaning:
          'auto (default with tools) may answer in text; any must call some tool; tool must call the named tool; none blocks tools. Exam: any and forced are reliable controls · Live docs today: Fable 5.1/5.2, Mythos 5.1/5.2, Opus 5.5, Sonnet 5.5 and manual extended thinking reject any/tool with HTTP 400 (Opus 5, Haiku 5.5 accept them).',
        trap: 'Using auto when you must guarantee a tool call (on the exam).',
        taskIds: ['2.3', '4.3'],
        sourceUrl: `${API}/agents-and-tools/tool-use/define-tools`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d2-forced-first',
        term: 'tool_choice: {"type":"tool","name":"extract_metadata"}',
        meaning:
          'Forces one specific tool first (for example metadata before enrichment); later steps happen in follow-up turns. A forced call starts the response with tool_use, so no explanatory text or thinking precedes it.',
        trap: 'Forcing the tool on every turn of the loop, which stops the model ever finishing.',
        taskIds: ['2.3', '4.3'],
        sourceUrl: `${API}/agents-and-tools/tool-use/define-tools`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d2-iserror',
        term: 'MCP result { "isError": true }',
        meaning:
          'Tool execution failures (API down, bad input, business rule) are returned inside the result with isError: true so the model can react. Protocol problems such as an unknown tool are JSON-RPC errors instead.',
        trap: 'Throwing a JSON-RPC error for a business-rule rejection, or returning an empty success.',
        taskIds: ['2.2'],
        sourceUrl: `${MCP}/tools`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d2-error-metadata',
        term: 'errorCategory · isRetryable · description',
        meaning:
          'Structured error payload: category transient / validation / business / permission, a retryable flag, and a human-readable reason. Business violations get retriable: false plus a customer-friendly explanation.',
        trap: 'A uniform "Operation failed" that leaves the agent unable to choose retry vs explain vs escalate.',
        taskIds: ['2.2', '5.3'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d2-empty-vs-failure',
        term: 'Empty result ≠ access failure',
        meaning:
          'A successful query with no matches is valid data; a timeout is a failure needing a retry decision. Report them differently so the coordinator does not treat an outage as "no results".',
        trap: 'Returning [] on timeout.',
        taskIds: ['2.2', '5.3'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d2-mcp-project',
        term: '.mcp.json (project root) · claude mcp add --scope project',
        meaning:
          'Project scope: shared team servers, committed to version control; Claude Code asks each user to approve them once. Keep secrets out with env var expansion.',
        trap: 'Putting a team server in ~/.claude.json, where teammates never get it.',
        taskIds: ['2.4'],
        sourceUrl: `${CC}/mcp`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d2-mcp-user',
        term: '~/.claude.json · --scope user | local (default)',
        meaning:
          'Personal/experimental servers live in ~/.claude.json: user scope for all your projects, local scope (the claude mcp add default) for just this project. Neither is shared via git.',
        trap: 'Thinking "local" scope means .claude/settings.local.json.',
        taskIds: ['2.4'],
        sourceUrl: `${CC}/mcp`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d2-env-expansion',
        term: '${GITHUB_TOKEN} · ${VAR:-default}',
        meaning:
          'Env var expansion in .mcp.json works in command, args, env, url and headers, so the file can be committed without secrets. An unset variable with no default loads with a warning and stays unexpanded.',
        trap: 'Hard-coding the token in .mcp.json, or moving a shared server to user scope just to hide it.',
        taskIds: ['2.4'],
        sourceUrl: `${CC}/mcp`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d2-scope-precedence',
        term: 'local > project > user',
        meaning:
          'If the same server name is defined in several scopes, Claude Code connects once using the highest-precedence entry, and fields are not merged. Plugin servers and claude.ai connectors rank below the three scopes.',
        trap: 'Expecting a user-scope header to merge into the project definition.',
        taskIds: ['2.4'],
        sourceUrl: `${CC}/mcp`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d2-tools-at-connect',
        term: 'All MCP tools available at connect',
        meaning:
          'Exam: tools from all configured servers are discovered at connection time and available simultaneously. Live docs today: Claude Code defers MCP tool definitions via tool search by default and loads them on demand.',
        trap: 'Choosing an answer that says MCP tools need manual per-call loading (on the exam).',
        taskIds: ['2.4'],
        sourceUrl: `${CC}/mcp`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d2-resources-tools-prompts',
        term: 'Resources (data) · Tools (actions) · Prompts (templates)',
        meaning:
          'Resources are URI-addressed content (resources/list, resources/read) that the host app pulls in; use them for catalogs such as schemas or issue summaries to avoid exploratory tool calls. Tools are model-invoked actions; in Claude Code, prompts become /server:prompt commands (also /mcp__server__prompt) and resources are @-mentionable.',
        trap: 'Exposing a read-only catalog as a tool the agent must call repeatedly.',
        taskIds: ['2.4'],
        sourceUrl: `${MCP}/resources`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d2-mcp-output-limit',
        term: 'MAX_MCP_OUTPUT_TOKENS (default 25,000)',
        meaning:
          'Claude Code warns when an MCP tool result exceeds 10,000 tokens and caps it at 25,000 by default; oversized results are saved to a file. Trimming fields server-side is still the better fix.',
        trap: 'Raising the limit instead of returning only the relevant fields.',
        taskIds: ['2.4', '5.1'],
        sourceUrl: `${CC}/mcp`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d2-builtin-grep-glob',
        term: 'Grep = file contents · Glob = file paths (**/*.test.tsx)',
        meaning:
          'Exam: Grep finds callers, error strings and imports; Glob finds files by name pattern; start with Grep then Read to trace. Live docs today: on macOS, Linux and WSL Claude Code omits standalone Grep/Glob by default and searches through Bash.',
        trap: 'Glob to find a function’s callers, or reading every file up front.',
        taskIds: ['2.5'],
        sourceUrl: `${CC}/tools-reference`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d2-builtin-edit',
        term: 'Edit (unique old_string) → fallback Read + Write',
        meaning:
          'Exam: Edit needs a unique anchor; if the text is not unique, Read the full file then Write it back. Live docs today: Edit can also add more surrounding context or set replace_all: true when every occurrence should change.',
        trap: 'Retrying the same non-unique Edit, or replace_all when only one occurrence should change.',
        taskIds: ['2.5'],
        sourceUrl: `${CC}/tools-reference`,
        driftStatus: 'drift',
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Domain 3: Claude Code Configuration & Workflows (20%)
  // ---------------------------------------------------------------------------
  {
    id: 'fs-d3',
    title: 'Claude Code Configuration & Workflows',
    domainId: 'claude-code-config',
    entries: [
      {
        id: 'fs-d3-claudemd-user',
        term: '~/.claude/CLAUDE.md',
        meaning:
          'User-level instructions: apply to all your projects but only to you, never shared through git. The classic diagnosis: a new teammate is missing rules because they live here instead of the project file.',
        trap: 'Putting team standards in the user file.',
        taskIds: ['3.1'],
        sourceUrl: `${CC}/memory`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-claudemd-project',
        term: './CLAUDE.md or ./.claude/CLAUDE.md',
        meaning:
          'Project-level instructions, committed and shared with the team. Subdirectory CLAUDE.md files load on demand when Claude works in that directory; all found files are concatenated, not overridden.',
        trap: 'Assuming a deeper CLAUDE.md replaces the root one.',
        taskIds: ['3.1'],
        sourceUrl: `${CC}/memory`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-claudemd-local',
        term: './CLAUDE.local.md',
        meaning:
          'Not in Exam Guide v1.1; live docs: personal per-project instructions, loaded alongside CLAUDE.md and meant to be gitignored. Managed policy CLAUDE.md (for example /etc/claude-code/CLAUDE.md on Linux) sits above everything org-wide.',
        trap: 'Confusing it with the user-level file, which spans all projects.',
        taskIds: ['3.1'],
        sourceUrl: `${CC}/memory`,
        driftStatus: 'live-only',
      },
      {
        id: 'fs-d3-import',
        term: '@path/to/file.md',
        meaning:
          'Imports another file into CLAUDE.md, resolved relative to the importing file, with up to four hops of nesting. Use it to pull only the standards each package needs.',
        trap: 'Copy-pasting the same standards into every package’s CLAUDE.md.',
        taskIds: ['3.1'],
        sourceUrl: `${CC}/memory`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-memory-cmd',
        term: '/memory',
        meaning:
          'Exam: use /memory to verify which memory files are loaded and diagnose inconsistent behaviour. Live docs today: /memory lists and opens CLAUDE.md files and toggles auto memory, while /context all shows which memory files actually loaded at launch.',
        trap: '/compact or /init as the diagnostic command.',
        taskIds: ['3.1'],
        sourceUrl: `${CC}/memory`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d3-rules-dir',
        term: '.claude/rules/*.md',
        meaning:
          'Topic files (testing.md, api-conventions.md) instead of one huge CLAUDE.md; discovered recursively. Rules without paths frontmatter load at launch like .claude/CLAUDE.md.',
        trap: 'Thinking every rules file is conditional by default.',
        taskIds: ['3.1', '3.3'],
        sourceUrl: `${CC}/memory`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-rules-paths',
        term: 'paths: ["**/*.test.tsx", "terraform/**/*"]',
        meaning:
          'YAML paths globs make a rule load only when Claude reads or edits a matching file, saving context. Prefer it over subdirectory CLAUDE.md when files are spread across directories (tests, terraform/**/*).',
        trap: 'A CLAUDE.md in every test folder.',
        taskIds: ['3.3'],
        sourceUrl: `${CC}/memory`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-commands',
        term: '.claude/commands/<name>.md vs ~/.claude/commands/',
        meaning:
          'Exam: project commands in .claude/commands/ are shared via git; personal ones go in ~/.claude/commands/. Live docs today: custom commands have been merged into skills; command files still work, and a skill with the same name wins.',
        trap: 'Putting a team command in ~/.claude/commands/.',
        taskIds: ['3.2'],
        sourceUrl: `${CC}/skills`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d3-skill-path',
        term: '.claude/skills/<name>/SKILL.md · ~/.claude/skills/<name>/SKILL.md',
        meaning:
          'Project skills are committed for the team; personal skills apply to all your projects. Make personal variants under a different name; if names clash, personal beats project.',
        trap: 'Editing the shared project skill to suit yourself.',
        taskIds: ['3.2'],
        sourceUrl: `${CC}/skills`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-context-fork',
        term: 'context: fork',
        meaning:
          'SKILL.md frontmatter that runs the skill in an isolated forked subagent, so verbose output (codebase analysis, brainstorming) stays out of the main conversation. Live docs add agent: to pick the subagent type and background: (default true).',
        trap: 'Using /compact afterwards instead of isolating the skill in the first place.',
        taskIds: ['3.2'],
        sourceUrl: `${CC}/skills`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-allowed-tools',
        term: 'allowed-tools: Read Grep Glob',
        meaning:
          'Exam: restricts which tools the skill can use while it runs, to prevent destructive actions. Live docs today: it only pre-approves the listed tools for that turn; block tools with disallowed-tools or permission deny rules.',
        trap: 'In real repos, relying on allowed-tools to stop Write or Bash.',
        taskIds: ['3.2'],
        sourceUrl: `${CC}/skills`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d3-argument-hint',
        term: 'argument-hint: "[issue-number]"',
        meaning:
          'Exam: prompts developers for required parameters when the skill is invoked without arguments. Live docs today: it is an autocomplete hint; the values arrive through $ARGUMENTS, $ARGUMENTS[N] or $N.',
        trap: 'Confusing it with description, which drives automatic invocation.',
        taskIds: ['3.2'],
        sourceUrl: `${CC}/skills`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d3-skill-vs-claudemd',
        term: 'Skill = on demand · CLAUDE.md = always loaded',
        meaning:
          'Universal standards go in CLAUDE.md; task-specific workflows go in skills that load only when invoked. disable-model-invocation: true makes a skill manual-only (/name).',
        trap: 'Stuffing a rarely used deploy procedure into CLAUDE.md.',
        taskIds: ['3.2'],
        sourceUrl: `${CC}/skills`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-plan-mode',
        term: 'Plan mode · /plan · --permission-mode plan',
        meaning:
          'Plan mode researches and proposes without editing: use it for multi-file, architectural or multi-approach work (45-file migration, service split). Use direct execution for a clear single-file fix, or plan first and then execute.',
        trap: 'Plan mode for a one-line validation fix with an obvious stack trace.',
        taskIds: ['3.4'],
        sourceUrl: `${CC}/permission-modes`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-explore',
        term: 'Explore subagent',
        meaning:
          'Built-in subagent for search and codebase exploration; it cannot use Edit, Write or NotebookEdit and returns a summary. Use it so verbose discovery does not fill the main context.',
        trap: 'Running long discovery in the main session and then compacting.',
        taskIds: ['3.4', '5.4'],
        sourceUrl: `${CC}/sub-agents`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-print',
        term: 'claude -p "…"  (--print)',
        meaning:
          'Non-interactive mode for CI: runs the prompt, prints the result and exits, so the job never hangs waiting for input. Pair it with --allowedTools or --permission-mode for unattended tool use.',
        trap: 'Piping "yes" into an interactive session, or setting CI=true and hoping.',
        taskIds: ['3.6'],
        sourceUrl: `${CC}/headless`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-json-schema',
        term: '--output-format json --json-schema \'{…}\'',
        meaning:
          'Output formats are text (default), json and stream-json. With --json-schema (print mode only) the validated object arrives in the structured_output field, ready to post as inline PR comments; check that the field exists.',
        trap: 'Reading .result and regex-parsing findings.',
        taskIds: ['3.6'],
        sourceUrl: `${CC}/headless`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-allowedtools-flag',
        term: '--allowedTools "Bash(git diff *),Read,Edit"',
        meaning:
          'Tools that run without a permission prompt, using permission-rule syntax; restrict the tool set itself with --tools, and deny with --disallowedTools. Also useful: --max-turns, --append-system-prompt.',
        trap: 'Thinking --allowedTools removes the unlisted tools.',
        taskIds: ['3.6'],
        sourceUrl: `${CC}/cli-reference`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-ci-claudemd',
        term: 'CLAUDE.md as CI context',
        meaning:
          'Exam: CLAUDE.md gives CI-invoked Claude Code its testing standards, fixtures and review criteria. Live docs today: --bare (recommended for scripts) skips CLAUDE.md discovery, so pass context with --append-system-prompt-file instead.',
        trap: 'Repeating standards in every CI prompt (on the exam).',
        taskIds: ['3.6'],
        sourceUrl: `${CC}/headless`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d3-gha',
        term: 'anthropics/claude-code-action@v1 · /install-github-app',
        meaning:
          'Runs Claude Code in GitHub Actions: with no prompt input it answers @claude mentions; with prompt it runs automatically. CLI flags go in claude_args, the key in the ANTHROPIC_API_KEY secret, and it follows the repo’s CLAUDE.md.',
        trap: 'Committing the API key into the workflow file.',
        taskIds: ['3.6'],
        sourceUrl: `${CC}/github-actions`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d3-independent-review',
        term: 'Separate review instance',
        meaning:
          'The session that wrote the code is a weak reviewer of it; run review in a fresh instance without the generator’s reasoning. On re-review, include prior findings and ask only for new or unaddressed issues.',
        trap: '"Ask the same session to double-check its work."',
        taskIds: ['3.6', '4.6'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d3-io-examples',
        term: '2–3 concrete input → output examples',
        meaning:
          'When prose descriptions of a transformation are read inconsistently, show 2–3 real input/output pairs. For edge cases (nulls in a migration), give the specific test case and the expected output.',
        trap: 'Rewriting the description in longer prose.',
        taskIds: ['3.5'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d3-iterative',
        term: 'Tests first · interview pattern · batch interacting fixes',
        meaning:
          'Write the test suite first and iterate by sharing failures; have Claude interview you before building in an unfamiliar domain. Send interacting issues in one message and independent ones one at a time.',
        trap: 'Fixing interacting bugs one by one.',
        taskIds: ['3.5'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Domain 4: Prompt Engineering & Structured Output (20%)
  // ---------------------------------------------------------------------------
  {
    id: 'fs-d4',
    title: 'Prompt Engineering & Structured Output',
    domainId: 'prompt-engineering-structured-output',
    entries: [
      {
        id: 'fs-d4-explicit-criteria',
        term: 'Explicit categorical criteria > "be conservative"',
        meaning:
          'Say exactly what to report (bugs, security, comment contradicts code) and what to skip (style, local patterns). Confidence-based filters ("only high-confidence findings") do not improve precision.',
        trap: '"Only report issues you are highly confident about."',
        taskIds: ['4.1'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d4-disable-category',
        term: 'Temporarily disable high-FP categories',
        meaning:
          'One noisy category erodes trust in all findings; switch it off while you fix its prompt. Define severity levels with concrete code examples for each.',
        trap: 'Keeping the noisy category and asking reviewers to ignore it.',
        taskIds: ['4.1'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d4-few-shot',
        term: 'Few-shot: 2–4 targeted examples',
        meaning:
          'Exam: 2–4 examples aimed at ambiguous cases, showing why one action beats the plausible alternative, are the top fix for inconsistent format or judgment. Live docs today suggest 3–5 diverse examples in <example> tags; answer 2–4 on the exam.',
        trap: 'Adding more prose instructions after they have already failed.',
        taskIds: ['4.2'],
        sourceUrl: `${API}/build-with-claude/prompt-engineering/claude-prompting-best-practices`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d4-tool-use-schema',
        term: 'Extraction tool: input_schema = your JSON schema',
        meaning:
          'Exam: define a tool whose input schema is the target shape and read the data from the tool_use block; this is the most reliable way to get valid JSON. Live docs today also offer output_config.format (JSON outputs) and strict: true tool use.',
        trap: '"Respond only in JSON" in the prompt, then JSON.parse the text.',
        taskIds: ['4.3'],
        sourceUrl: `${API}/build-with-claude/structured-outputs`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d4-any-unknown-type',
        term: 'tool_choice: "any" + several extraction tools',
        meaning:
          'Exam: when the document type is unknown and there is one schema per type, "any" guarantees a tool call while letting the model pick the schema. On models that reject forced use, use auto plus strict tools or output_config.format.',
        trap: 'Forcing a single named tool when the document type is unknown.',
        taskIds: ['4.3'],
        sourceUrl: `${API}/agents-and-tools/tool-use/define-tools`,
        driftStatus: 'drift',
      },
      {
        id: 'fs-d4-syntax-vs-semantic',
        term: 'Schema fixes syntax, not meaning',
        meaning:
          'Strict schemas remove JSON syntax errors, but line items can still fail to sum and values can land in the wrong field. Catch those with semantic validation (calculated_total vs stated_total, conflict_detected).',
        trap: '"We use strict mode, so no validation is needed."',
        taskIds: ['4.3', '4.4'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d4-nullable',
        term: '"type": ["string", "null"]',
        meaning:
          'Make a field nullable/optional when the source may not contain it, so the model returns null instead of inventing a value. Live strict limits: 24 optional params and 16 union-type params per request.',
        trap: 'Marking every field required "for completeness".',
        taskIds: ['4.3'],
        sourceUrl: `${API}/build-with-claude/structured-outputs`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d4-enum-other',
        term: 'enum [..., "unclear", "other"] + other_detail',
        meaning:
          'Add "unclear" for ambiguous cases and "other" plus a free-text detail field for open-ended categories. Put date and unit normalisation rules in the prompt alongside the schema.',
        trap: 'A closed enum that forces the wrong bucket.',
        taskIds: ['4.3'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d4-strict-limits',
        term: 'strict: true · additionalProperties: false',
        meaning:
          'Strict tool use validates tool names and inputs; every object needs additionalProperties: false, with up to 20 strict tools per request. minimum/maximum, minLength/maxLength and oneOf are unsupported (400 error).',
        trap: 'Relying on minimum or maxLength being enforced by the grammar.',
        taskIds: ['4.3'],
        sourceUrl: `${API}/build-with-claude/structured-outputs`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d4-retry-feedback',
        term: 'Retry = document + failed output + specific error',
        meaning:
          'A retry works when it includes the original document, the failed extraction and the exact validation error. Retries cannot fix information that is absent from the source.',
        trap: 'Retrying 3x when the value lives in a document you never sent.',
        taskIds: ['4.4'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d4-detected-pattern',
        term: 'detected_pattern field',
        meaning:
          'Record which code construct triggered each finding so dismissed findings can be analysed for false-positive patterns. Pair it with model-reported confidence for review routing.',
        trap: 'Tracking only dismissal counts with no pattern data.',
        taskIds: ['4.4', '4.6'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d4-batch',
        term: 'Message Batches API: 50% cost · ≤24 h · no SLA',
        meaning:
          'Use for latency-tolerant work (overnight reports, weekly audits); never for blocking pre-merge checks. Most batches finish within 1 hour, but they expire if not done in 24 h; limits are 100,000 requests or 256 MB, and results are kept 29 days.',
        trap: 'Batching a blocking 15-second PR check to save money.',
        taskIds: ['4.5'],
        sourceUrl: `${API}/build-with-claude/batch-processing`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d4-custom-id',
        term: 'custom_id',
        meaning:
          'Each batch request needs a unique custom_id (1–64 chars: letters, digits, - and _); results can come back in any order, so match on it. Resubmit only the failed IDs, chunking any that were too long.',
        trap: 'Matching results by array position, or resubmitting the whole batch.',
        taskIds: ['4.5'],
        sourceUrl: `${API}/build-with-claude/batch-processing`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d4-batch-no-tools-loop',
        term: 'Batch ≠ multi-turn tool loop',
        meaning:
          'A batched request cannot pause to run your tools and return results mid-request; each request is independent. Server tools such as web search can still run inside a batched request.',
        trap: 'Batching an agent that needs to call your lookup tool mid-answer.',
        taskIds: ['4.5'],
        sourceUrl: `${API}/build-with-claude/batch-processing`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d4-sla-math',
        term: 'Submit every 4 h → 30 h SLA',
        meaning:
          'Worst case equals the wait for the next submission window plus 24 h processing, so 4-hour windows meet a 30-hour SLA with margin. Refine the prompt on a sample before batching volume.',
        trap: 'Forgetting the queueing delay before submission.',
        taskIds: ['4.5'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // Domain 5: Context Management & Reliability (15%)
  // ---------------------------------------------------------------------------
  {
    id: 'fs-d5',
    title: 'Context Management & Reliability',
    domainId: 'context-management-reliability',
    entries: [
      {
        id: 'fs-d5-case-facts',
        term: '"Case facts" block',
        meaning:
          'Pull amounts, dates, order IDs and statuses into a persistent block included in every prompt, outside the summarised history. Progressive summarisation otherwise blurs exact numbers and customer expectations.',
        trap: 'Relying on a rolling summary to keep $ amounts exact.',
        taskIds: ['5.1'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d5-lost-middle',
        term: 'Lost in the middle',
        meaning:
          'Models reliably use the start and end of long inputs but may miss the middle. Put a key-findings summary first and organise detail under explicit section headers.',
        trap: 'Appending the most important findings in the middle of a long dump.',
        taskIds: ['5.1'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d5-trim-tool-output',
        term: 'Trim tool results to relevant fields',
        meaning:
          'An order lookup returning 40+ fields when 5 matter wastes context on every turn; keep only what the task needs before it piles up. Upstream agents should return structured key facts, not reasoning chains.',
        trap: 'Moving to a bigger context window instead of trimming.',
        taskIds: ['5.1'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d5-context-window',
        term: '1M or 200k tokens · model_context_window_exceeded',
        meaning:
          'Live docs: current large models have a 1M-token window (up to 128k output) and others have 200k. If generation fills the window, the response stops with stop_reason "model_context_window_exceeded"; send the full history on every request.',
        trap: 'Assuming the API remembers earlier turns without resending them.',
        taskIds: ['5.1'],
        sourceUrl: `${API}/build-with-claude/context-windows`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d5-escalation',
        term: 'Escalate on: human requested · policy gap · no progress',
        meaning:
          'Escalate immediately on an explicit request for a human, when policy is silent or ambiguous (for example competitor price matching), or when progress stalls. Sentiment and self-reported confidence are unreliable triggers.',
        trap: 'Sentiment-threshold escalation, or investigating first after the customer demands a human.',
        taskIds: ['5.2'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d5-multiple-matches',
        term: 'Multiple matches → ask for another identifier',
        meaning:
          'If get_customer returns several candidates, ask the customer for more identifying details. Never choose by heuristic such as the most recent account.',
        trap: '"Pick the best-matching record."',
        taskIds: ['5.2'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d5-error-propagation',
        term: 'Propagate: failure type · attempted query · partial results · alternatives',
        meaning:
          'Subagents retry transient failures locally and escalate only what they cannot fix, with structured context. Suppressing errors as empty success and aborting the whole workflow on one failure are both anti-patterns.',
        trap: 'A generic "search unavailable" status, or killing the pipeline.',
        taskIds: ['5.3'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d5-api-errors',
        term: '429 rate_limit · 529 overloaded · 500 api_error vs 400/403',
        meaning:
          '429, 529 and other 5xx errors are transient: the SDK retries 408, 409, 429 and ≥500 with backoff and honours retry-after. 400 invalid_request and 403 permission_error will fail the same way again, so fix the request or access instead.',
        trap: 'Retrying a 403 permission error with backoff.',
        taskIds: ['5.3', '2.2'],
        sourceUrl: `${API}/api/errors`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d5-coverage',
        term: 'Coverage annotations',
        meaning:
          'Synthesis output marks which findings are well supported and which topics have gaps because a source was unavailable. The coordinator continues with partial results instead of failing.',
        trap: 'Presenting partial research as complete.',
        taskIds: ['5.3'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d5-compact',
        term: '/compact [instructions] vs /clear',
        meaning:
          '/compact summarises the conversation to free context while you continue the same task (optionally with focus instructions). /clear starts a new conversation with empty context.',
        trap: '/clear mid-investigation, losing everything.',
        taskIds: ['5.4'],
        sourceUrl: `${CC}/commands`,
        driftStatus: 'aligned',
      },
      {
        id: 'fs-d5-scratchpad',
        term: 'Scratchpad files + manifests',
        meaning:
          'Write key findings to a scratchpad file and consult it later to counter context degradation ("typical patterns" answers). For crash recovery, each agent exports state to a known path and the coordinator loads a manifest on resume.',
        trap: 'Trusting the model to remember class names from 200 turns ago.',
        taskIds: ['5.4'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d5-stratified',
        term: 'Stratified sampling · per-segment accuracy',
        meaning:
          '97% overall accuracy can hide a failing document type; check accuracy by type and field before reducing human review. Keep sampling high-confidence extractions to catch drift and new error patterns.',
        trap: 'Automating everything above an aggregate accuracy threshold.',
        taskIds: ['5.5'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d5-calibration',
        term: 'Field-level confidence + labeled validation set',
        meaning:
          'Have the model output confidence per field, then calibrate routing thresholds on labeled data. Send low-confidence or contradictory-source extractions to human review.',
        trap: 'Using raw model confidence uncalibrated.',
        taskIds: ['5.5'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d5-provenance',
        term: '{claim, excerpt, source, published}',
        meaning:
          'Subagents output claim–source mappings that synthesis must preserve and merge; summarising without them loses attribution. Include publication dates so differences over time are not read as contradictions.',
        trap: 'Letting the synthesis agent rewrite findings as prose without sources.',
        taskIds: ['5.6'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d5-conflicts',
        term: 'Conflicting stats → keep both, attributed',
        meaning:
          'When credible sources disagree, report both values with their sources and separate established findings from contested ones. Render content by type: tables for financials, prose for news.',
        trap: 'Picking the newer or larger number silently.',
        taskIds: ['5.6'],
        sourceUrl: GUIDE,
        driftStatus: 'guide-only',
      },
      {
        id: 'fs-d5-prompt-caching',
        term: 'cache_control: {"type": "ephemeral"}',
        meaning:
          'The exam needs only "it exists" (details out of scope). Live docs: caches the prompt prefix (tools → system → messages) for 5 minutes by default (1h optional), reads cost 0.1x base on most models, with up to 4 breakpoints.',
        trap: 'Treating prompt caching as a fix for lost-in-the-middle or context limits.',
        taskIds: ['5.1'],
        sourceUrl: `${API}/build-with-claude/prompt-caching`,
        driftStatus: 'aligned',
      },
    ],
  },
];
