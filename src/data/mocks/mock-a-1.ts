import type { Citation, QuestionItem, QuestionOption, TrapCategory } from '../../types/content';

/**
 * Fixed Mock Exam A, part 1 (30 items).
 * Scenario 1 (customer-support-agent): a consumer electronics retailer's support agent
 * handling returns, warranty claims and order lookups.
 * Scenario 3 (multi-agent-research): a market-intelligence research system that writes
 * competitor and pricing reports from the web, public filings and an internal CRM.
 * All companies, numbers and incidents are synthetic and original.
 */

const GUIDE_URL =
  'https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf';
const CC = 'https://code.claude.com/docs/en';
const API = 'https://platform.claude.com/docs/en';
const VERIFIED = '2026-12-04';

const guide = (taskId: string, excerpt: string): Citation => ({
  title: 'CCAR-F Exam Guide v1.1',
  url: GUIDE_URL,
  anchor: `Task Statement ${taskId}`,
  excerpt,
  authority: 'exam-guide-v1.1',
  verifiedAt: VERIFIED,
});

const live = (title: string, url: string, anchor: string, excerpt: string): Citation => ({
  title,
  url,
  anchor,
  excerpt,
  authority: 'live-docs',
  verifiedAt: VERIFIED,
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
  // Domain 1
  toolResultsInHistory: guide(
    '1.1',
    'Adding tool results to conversation context between iterations so the model can incorporate new information into its reasoning',
  ),
  loopShape: live(
    'How tool use works',
    `${API}/agents-and-tools/tool-use/how-tool-use-works`,
    '#the-agentic-loop-client-tools',
    'The canonical shape is a while loop keyed on stop_reason',
  ),
  prereqGate: guide(
    '1.4',
    'Implementing programmatic prerequisites that block downstream tool calls until prerequisite steps have completed',
  ),
  nonZeroFailure: guide(
    '1.4',
    'prompt instructions alone have a non-zero failure rate',
  ),
  multiConcern: guide(
    '1.4',
    'Decomposing multi-concern customer requests into distinct items, then investigating each in parallel using shared context before synthesizing a unified resolution',
  ),
  normalizeHook: guide(
    '1.5',
    'Implementing PostToolUse hooks to normalize heterogeneous data formats (Unix timestamps, ISO 8601, numeric status codes)',
  ),
  hooksReplaceOutput: live(
    'Agent SDK hooks',
    `${CC}/agent-sdk/hooks`,
    '#outputs',
    "To replace the tool's output before Claude sees it, set updatedToolOutput",
  ),
  blockAndRedirect: guide(
    '1.5',
    'Implementing tool call interception hooks that block policy-violating actions',
  ),
  hooksCallSide: live(
    'Agent SDK hooks',
    `${CC}/agent-sdk/hooks`,
    '#available-hooks',
    'Tool call request (can block or modify)',
  ),
  staleSummary: guide(
    '1.7',
    'Why starting a new session with a structured summary is more reliable than resuming with stale tool results',
  ),
  dynamicSelection: guide(
    '1.2',
    'dynamically select which subagents to invoke rather than always routing through the full pipeline',
  ),
  refinementLoop: guide(
    '1.2',
    'Implementing iterative refinement loops where the coordinator evaluates synthesis output for gaps',
  ),
  narrowDecomposition: guide(
    '1.2',
    'Risks of overly narrow task decomposition by the coordinator, leading to incomplete coverage of broad research topics',
  ),
  taskTool: guide('1.3', 'allowedTools must include "Task" for a coordinator to invoke subagents'),
  agentToolName: live(
    'Subagents in the SDK',
    `${CC}/agent-sdk/subagents`,
    'Detect subagent invocation',
    'The tool appears as `"Agent"` in `tool_use` blocks but as `"Task"` in the `system:init` tools list.',
  ),
  parallelTaskCalls: guide(
    '1.3',
    'Spawning parallel subagents by emitting multiple Task tool calls in a single coordinator response rather than across separate turns',
  ),
  explicitContext: guide(
    '1.3',
    'subagents do not automatically inherit parent context or share memory between invocations',
  ),
  structuredHandoff: guide(
    '1.3',
    'Using structured data formats to separate content from metadata (source URLs, document names, page numbers)',
  ),
  chainVsDynamic: guide(
    '1.6',
    'prompt chaining for predictable multi-aspect reviews, dynamic decomposition for open-ended investigation tasks',
  ),
  forkSession: guide(
    '1.7',
    'fork_session for creating independent branches from a shared analysis baseline to explore divergent approaches',
  ),
  forkHistory: live(
    'Work with sessions',
    `${CC}/agent-sdk/sessions`,
    '#fork-to-explore-alternatives',
    'Forking branches the conversation history, not the filesystem.',
  ),
  // Domain 2
  keywordPrompts: guide(
    '2.1',
    'Reviewing system prompts for keyword-sensitive instructions that might override well-written tool descriptions',
  ),
  renameTools: guide(
    '2.1',
    'Renaming tools and updating descriptions to eliminate functional overlap',
  ),
  errorMetadata: guide(
    '2.2',
    'Returning structured error metadata including errorCategory (transient/validation/permission), isRetryable boolean, and human-readable descriptions',
  ),
  businessErrors: guide(
    '2.2',
    'Including retriable: false flags and customer-friendly explanations for business rule violations',
  ),
  mcpToolErrors: live(
    'MCP specification: Tools',
    'https://modelcontextprotocol.io/specification/2026-07-28/server/tools',
    '#error-handling',
    'Tool Execution Errors contain actionable feedback that language models can use to self-correct and retry with adjusted parameters',
  ),
  accessVsEmptyTool: guide(
    '2.2',
    'Distinguishing between access failures (needing retry decisions) and valid empty results',
  ),
  forcedToolChoice: guide(
    '2.3',
    'Using tool_choice forced selection to ensure a specific tool is called first',
  ),
  scopedCrossRole: guide(
    '2.3',
    'Providing scoped cross-role tools for high-frequency needs (e.g., a verify_fact tool for the synthesis agent)',
  ),
  mcpEnvGuide: guide(
    '2.4',
    'Environment variable expansion in .mcp.json (e.g., ${GITHUB_TOKEN}) for credential management without committing secrets',
  ),
  mcpEnvExpansion: live(
    'Connect Claude Code to tools via MCP',
    `${CC}/mcp`,
    'Environment variable expansion in .mcp.json',
    'Claude Code supports environment variable expansion in `.mcp.json` files',
  ),
  globNames: guide('2.5', 'Selecting Glob for finding files matching naming patterns'),
  grepContent: guide('2.5', 'Grep for content search (searching file contents for patterns'),
  // Domain 4
  fewShotAmbiguous: guide(
    '4.2',
    'Creating 2-4 targeted few-shot examples for ambiguous scenarios that show reasoning for why one action was chosen over plausible alternatives',
  ),
  enumOther: guide(
    '4.3',
    'Adding enum values like "unclear" for ambiguous cases and "other" + detail fields for extensible categorization',
  ),
  nullableFields: guide(
    '4.3',
    'Designing schema fields as optional (nullable) when source documents may not contain the information',
  ),
  batchResubmit: guide(
    '4.5',
    'resubmitting only failed documents (identified by custom_id) with appropriate modifications',
  ),
  batchExpiry: live(
    'Batch processing',
    `${API}/build-with-claude/batch-processing`,
    'Batch limitations',
    'Batches expire if processing does not complete within 24 hours.',
  ),
  // Domain 5
  caseFacts: guide(
    '5.1',
    'into a persistent "case facts" block included in each prompt, outside summarized history',
  ),
  vagueSummaries: guide(
    '5.1',
    'condensing numerical values, percentages, dates, and customer-stated expectations into vague summaries',
  ),
  escalationTriggers: guide(
    '5.2',
    'Appropriate escalation triggers: customer requests for a human, policy exceptions/gaps (not just complex cases), and inability to make meaningful progress',
  ),
  unreliableProxies: guide(
    '5.2',
    'Why sentiment-based escalation and self-reported confidence scores are unreliable proxies for actual case complexity',
  ),
  calibrateThresholds: guide(
    '5.5',
    'Having models output field-level confidence scores, then calibrating review thresholds using labeled validation sets',
  ),
  aggregateMasks: guide(
    '5.5',
    'aggregate accuracy metrics (e.g., 97% overall) may mask poor performance',
  ),
  errorContext: guide(
    '5.3',
    'Returning structured error context including failure type, what was attempted, partial results, and potential alternatives',
  ),
  coverageAnnotations: guide(
    '5.3',
    'Structuring synthesis output with coverage annotations indicating which findings are well-supported versus which topic areas have gaps due to unavailable sources',
  ),
  manifests: guide(
    '5.4',
    'Designing crash recovery using structured agent state exports (manifests) that the coordinator loads on resume and injects into agent prompts',
  ),
  conflictAnnotation: guide(
    '5.6',
    'annotating conflicts with source attribution rather than arbitrarily selecting one value',
  ),
  temporalData: guide(
    '5.6',
    'requiring publication/collection dates in structured outputs to prevent temporal differences from being misinterpreted as contradictions',
  ),
} satisfies Record<string, Citation>;

const RETAIL =
  'Brightwire, a consumer electronics retailer, runs a support agent on the Claude Agent SDK. Its MCP tools include get_customer, lookup_order, check_warranty, create_return, process_refund, and escalate_to_human.';
const MARKET =
  'A home-appliance maker runs a market-intelligence system on the Claude Agent SDK. A coordinator delegates to a web-research subagent, a filings subagent (10-K/10-Q documents), a CRM subagent (internal win/loss and deal data), a synthesis subagent, and a report-writer subagent.';

export const MOCK_A_PART_1: QuestionItem[] = [
  // =========================================================================
  // Scenario 1: customer-support-agent (consumer electronics retailer)
  // =========================================================================

  // 1.1 Append tool results to history between iterations
  {
    id: 'MA-S1-01',
    variant: 'standalone',
    taskId: '1.1',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief: `${RETAIL} A prototype of the agent loop was written by hand against the Messages API before migrating to the SDK.`,
    stem: 'In the prototype, Claude calls lookup_order for the same order number three or four times in a row before answering, and token usage per ticket has tripled. The loop is shown in the artifact. What is the root cause?',
    artifact: {
      label: 'prototype_loop.py (excerpt)',
      code: lines(
        'messages = [{"role": "user",',
        '             "content": customer_msg}]',
        'while True:',
        '  resp = client.messages.create(',
        '      model=MODEL, tools=TOOLS,',
        '      messages=messages)',
        '  if resp.stop_reason != "tool_use":',
        '    break',
        '  call = next(b for b in resp.content',
        '              if b.type == "tool_use")',
        '  result = run_tool(call.name, call.input)',
        '  messages = [{"role": "user", "content":',
        '      customer_msg + "\\n" + str(result)}]',
      ),
    },
    decisiveConstraint:
      'Claude can only reason about a tool result that appears in the conversation as a tool_result paired with its tool_use request.',
    options: [
      wrong(
        'A',
        'The loop exits on any stop_reason other than "tool_use", so it should also continue on "end_turn".',
        'convention-or-drift-confusion',
        'Continuing on "end_turn" would loop after Claude has finished. Exiting when the stop reason is not "tool_use" is the correct control flow.',
      ),
      wrong(
        'B',
        'The lookup_order description is too thin, so Claude cannot tell that one call already returns the order.',
        'wrong-layer-or-scope',
        'Description quality affects which tool Claude picks, but here the result is never shown to Claude as a result, so no description could stop the repeat calls.',
      ),
      right(
        'C',
        'Each pass rebuilds history, dropping the assistant tool_use turn and never sending a tool_result block.',
        'The loop should append the assistant response and then a user message with a tool_result block that carries the matching tool_use_id. Without that, Claude never sees its own request answered and asks again.',
      ),
      wrong(
        'D',
        'There is no iteration cap, so a limit of two tool calls per ticket should be added to stop the repeats.',
        'uncalibrated-proxy-or-metric',
        'An arbitrary cap hides the symptom and cuts off legitimate multi-step tickets while the conversation history is still broken.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.toolResultsInHistory, C.loopShape],
  },

  // 1.4 Programmatic prerequisite before a financial action
  {
    id: 'MA-S1-02',
    variant: 'standalone',
    taskId: '1.4',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief: `${RETAIL} The system prompt says: "Always confirm the customer's identity with get_customer before issuing any refund."`,
    stem: 'An audit of 12,000 refunds finds 41 issued in sessions where get_customer never returned a verified customer ID, including two refunds sent to the wrong account. Compliance says this must not recur. What should the team change?',
    decisiveConstraint:
      'Compliance needs a guarantee, and a prompt instruction already failed at a measurable rate.',
    options: [
      right(
        'A',
        'Block process_refund in code until get_customer has returned a verified ID in this session.',
        'A programmatic prerequisite makes the order deterministic. The refund call cannot execute without the verified ID, whatever the model decides.',
      ),
      wrong(
        'B',
        'Move the verification rule to the top of the system prompt and repeat it in capital letters.',
        'prompt-as-guarantee',
        'Stronger wording may lower the miss rate, but prompt guidance keeps a non-zero failure rate, which compliance has ruled out.',
      ),
      wrong(
        'C',
        'Add a required identity_verified boolean to process_refund that the agent must set to true.',
        'prompt-as-guarantee',
        'The flag is filled in by the model itself, so it records what Claude claims rather than what get_customer returned. Nothing in code checks it against a real verification.',
      ),
      wrong(
        'D',
        'Run a nightly job that reverses any refund lacking a verified customer ID on the session.',
        'wrong-layer-or-scope',
        'Reversal after the fact lets the money leave first, and a refund to the wrong account may not be recoverable.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.prereqGate, C.nonZeroFailure],
  },

  // 1.4 Decompose a multi-concern request
  {
    id: 'MA-S1-03',
    variant: 'standalone',
    taskId: '1.4',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief: `${RETAIL} Verification has already passed for the current customer.`,
    stem: 'One message says: the soundbar from order 7731 arrived dented, the laptop from order 7802 shows no warranty on file, and the card was charged twice for 7802. Today the agent handles only the first issue and the customer has to write in again. Which design fits best?',
    decisiveConstraint:
      'Three independent concerns arrive together, and first-contact resolution depends on handling all of them in one reply.',
    options: [
      wrong(
        'A',
        'Handle the first issue, then ask the customer to open a new chat for each remaining issue.',
        'silent-suppression-context-loss',
        'Splitting the contact discards context the agent already has and lowers first-contact resolution for no gain.',
      ),
      wrong(
        'B',
        'Escalate the whole contact to a human, since multi-issue requests count as complex cases.',
        'uncalibrated-proxy-or-metric',
        'Issue count is not a valid escalation trigger. Each concern is routine and within the agent\'s tools.',
      ),
      wrong(
        'C',
        'Add a router agent that classifies the message and hands it to one specialist agent per issue type.',
        'over-engineering-hook-overkill',
        'A new routing tier adds machinery and loses the shared customer context, while the single agent already has every tool it needs.',
      ),
      right(
        'D',
        'Split the message into three items, investigate each with shared context, then reply once.',
        'Decomposing the request into distinct items, investigating them in parallel with the shared verified context, and synthesizing one resolution covers everything in a single contact.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.multiConcern],
  },

  // 1.5 PostToolUse normalization of heterogeneous formats
  {
    id: 'MA-S1-04',
    variant: 'standalone',
    taskId: '1.5',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief: `${RETAIL} The three backend systems behind its tools were built by different vendors.`,
    stem: 'lookup_order returns delivery dates as Unix epoch seconds, check_warranty returns ISO 8601 strings, and create_return reports status as numeric codes (3 = received, 7 = rejected). The agent sometimes miscounts the 30-day return window and calls rejected returns "in progress". What is the most reliable fix?',
    decisiveConstraint:
      'The inconsistency lives in the tool results themselves, before the model reasons about them.',
    options: [
      wrong(
        'A',
        'Add a system-prompt table explaining each date format and every numeric status code.',
        'prompt-as-guarantee',
        'Asking the model to convert formats in its head leaves the error-prone arithmetic and code lookup in place on every ticket.',
      ),
      right(
        'B',
        'Use a PostToolUse hook to turn dates into ISO 8601 and status codes into labels before Claude reads them.',
        'A PostToolUse hook transforms each tool result deterministically before the model processes it, so every result arrives in one consistent format.',
      ),
      wrong(
        'C',
        'Use a PreToolUse hook that rewrites the tool arguments so each backend returns ISO dates.',
        'wrong-layer-or-scope',
        'PreToolUse acts on the outgoing call. It cannot change the format a vendor system returns, so the results still disagree.',
      ),
      wrong(
        'D',
        'Ask each of the three vendors to change their APIs to a single shared format next quarter.',
        'wrong-layer-or-scope',
        'A cross-vendor migration may never land and leaves customers getting wrong return-window answers in the meantime.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.normalizeHook, C.hooksReplaceOutput],
  },

  // 1.5 Interception hook for a refund cap (select two)
  {
    id: 'MA-S1-05',
    variant: 'standalone',
    taskId: '1.5',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    selectCount: 2,
    scenarioBrief: `${RETAIL} Finance policy: the agent may refund up to $750 per order on its own; anything larger needs a human approver.`,
    stem: 'After a $1,180 refund for a returned OLED TV went through without approval, the team wants the $750 limit guaranteed while keeping large-refund customers on a clear path. Which two measures achieve this? Select two.',
    decisiveConstraint:
      'A financial limit must hold every time, and blocked customers still need a route to resolution.',
    options: [
      right(
        'A',
        'Register a PreToolUse hook on process_refund that denies any call with an amount above $750.',
        'A hook on the outgoing call blocks the policy-violating action deterministically, before the refund executes, regardless of what the model intended.',
      ),
      wrong(
        'B',
        'Register a PostToolUse hook on process_refund that flags refunds over $750 for review.',
        'wrong-layer-or-scope',
        'PostToolUse runs after the tool has executed, so the money has already moved by the time the hook sees it.',
      ),
      wrong(
        'C',
        'Ask the agent to state its confidence and only refund over $750 when it reports above 0.95.',
        'uncalibrated-proxy-or-metric',
        'Self-reported confidence is not a control, and the policy allows no agent-approved refunds over $750 at any confidence.',
      ),
      right(
        'D',
        'Have the denial reason tell the agent to call escalate_to_human with the order and refund amount.',
        'Redirecting a blocked action to an alternative workflow keeps the customer moving: the human approver receives the case instead of a dead end.',
      ),
      wrong(
        'E',
        'Add "Never refund more than $750" to the system prompt, and repeat the rule in the tool description.',
        'prompt-as-guarantee',
        'Prompt and description wording are probabilistic. The $1,180 incident shows instructions alone do not guarantee the limit.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.blockAndRedirect, C.hooksCallSide],
  },

  // 1.7 Fresh session with a structured summary when tool results are stale
  {
    id: 'MA-S1-06',
    variant: 'standalone',
    taskId: '1.7',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief: `${RETAIL} Each conversation is stored as an SDK session, and returning customers can be reconnected to their earlier session.`,
    stem: 'A customer returns two days after opening a camera return. Since then the warehouse received the camera, the refund was issued, and the order record changed. The old session holds lookup_order and create_return results from day one. How should the agent pick the case back up?',
    decisiveConstraint:
      'The decision-relevant tool results in the old session are now stale.',
    options: [
      wrong(
        'A',
        'Resume the earlier session as-is, since it already holds the complete history of the case.',
        'silent-suppression-context-loss',
        'Resuming keeps day-one tool results in context, and they now contradict reality: the agent may tell the customer the return is still pending.',
      ),
      wrong(
        'B',
        'Resume the session and let Claude decide whether it needs to call lookup_order again.',
        'prompt-as-guarantee',
        'Nothing tells Claude the old results are stale, so it can confidently answer from them instead of re-querying.',
      ),
      right(
        'C',
        'Start a new session seeded with a structured case summary, then re-query current order status.',
        'When prior tool results are stale, a fresh session with an injected summary keeps the durable facts while forcing current data to come from new tool calls.',
      ),
      wrong(
        'D',
        'Start a new session with no prior context and have the customer explain the case again.',
        'silent-suppression-context-loss',
        'Dropping all context throws away valid facts such as the order number and reason, and makes the customer repeat themselves.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.staleSummary],
  },

  // 2.1 Keyword-sensitive system prompt overriding tool descriptions
  {
    id: 'MA-S1-07',
    variant: 'standalone',
    taskId: '2.1',
    domainId: 'tool-design-mcp',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief: `${RETAIL} check_warranty has a detailed description covering serial-number input and coverage dates.`,
    stem: 'For messages like "is my blender still under warranty?", the agent calls lookup_order and answers from the purchase date, not check_warranty. The system prompt contains: "Whenever a customer mentions a product they bought, start by looking up the order." What is the best first fix?',
    decisiveConstraint:
      'The tool description is already good, so something else is steering selection.',
    options: [
      wrong(
        'A',
        'Expand the check_warranty description further with more example queries and edge cases.',
        'wrong-layer-or-scope',
        'The description is already adequate. A keyword-triggered instruction in the system prompt is pulling selection toward lookup_order.',
      ),
      right(
        'B',
        'Reword the system-prompt instruction so it does not tie any product mention to lookup_order.',
        'Keyword-sensitive system-prompt instructions create unintended tool associations that can override well-written descriptions. Fixing the wording removes the cause.',
      ),
      wrong(
        'C',
        'Merge lookup_order and check_warranty into one tool so the agent no longer has to choose.',
        'over-engineering-hook-overkill',
        'Merging blurs two clean contracts into one broader tool, which tends to make selection and outputs less reliable.',
      ),
      wrong(
        'D',
        'Add a PreToolUse hook that rewrites lookup_order calls to check_warranty when "warranty" appears.',
        'over-engineering-hook-overkill',
        'Rewriting calls with a keyword hook is brittle machinery layered on top of a one-line prompt problem.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.keywordPrompts],
  },

  // 2.2 Structured error metadata for transient vs business errors
  {
    id: 'MA-S1-08',
    variant: 'standalone',
    taskId: '2.2',
    domainId: 'tool-design-mcp',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief: `${RETAIL} When process_refund fails for any reason, the MCP tool returns isError: true with the text "Operation failed".`,
    stem: 'Logs show the agent retrying refunds three times for items outside the 30-day window, and telling customers "please try again later" when the payments gateway timed out and a retry would have worked. How should the tool report failures?',
    decisiveConstraint:
      'The agent needs to tell retryable failures apart from policy refusals, and to explain refusals to customers.',
    options: [
      wrong(
        'A',
        'Return a success result with an empty body for policy refusals, and keep isError only for outages.',
        'silent-suppression-context-loss',
        'Reporting a refusal as success hides the failure, so the agent may tell the customer the refund went through.',
      ),
      wrong(
        'B',
        'Keep "Operation failed" and add a system-prompt rule that refunds should be retried at most once.',
        'prompt-as-guarantee',
        'A retry limit still wastes a retry on every policy refusal and still gives up on timeouts that would have succeeded.',
      ),
      wrong(
        'C',
        'Have the MCP server retry every failure five times internally before it returns an error.',
        'wrong-layer-or-scope',
        'Retrying policy refusals cannot succeed, and blanket retries add latency while the agent still learns nothing about the cause.',
      ),
      right(
        'D',
        'Return errorCategory, isRetryable, and a plain-language reason; mark policy refusals non-retryable.',
        'Structured metadata lets the agent retry transient timeouts, stop on business-rule refusals, and explain the 30-day rule to the customer.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.errorMetadata, C.businessErrors],
  },

  // 2.3 Forced tool_choice for the first step only
  {
    id: 'MA-S1-09',
    variant: 'standalone',
    taskId: '2.3',
    domainId: 'tool-design-mcp',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief: `${RETAIL} A pre-chat intake step, written directly against the Messages API, must always start by calling get_customer with the email the visitor typed into the chat form.`,
    stem: 'With tool_choice "auto", about 6% of intake runs reply with a greeting or call lookup_order first. What configuration guarantees get_customer runs first while letting later turns proceed normally?',
    decisiveConstraint:
      'One specific tool must run first, and the following turns need normal freedom.',
    options: [
      right(
        'A',
        'Set tool_choice {"type": "tool", "name": "get_customer"} on the first request, then "auto" afterward.',
        'Forced selection guarantees that particular tool is called on the first turn. Switching back to "auto" lets later turns choose tools or reply in text.',
      ),
      wrong(
        'B',
        'Set tool_choice "any" on the first request so the model must call some tool before replying.',
        'convention-or-drift-confusion',
        '"any" guarantees a tool call but not which one, so lookup_order could still run first.',
      ),
      wrong(
        'C',
        'Keep "auto" and add "Always call get_customer first" to the start of the system prompt.',
        'prompt-as-guarantee',
        'The 6% miss rate already shows that prompt guidance under "auto" does not guarantee the first call.',
      ),
      wrong(
        'D',
        'Force tool_choice to get_customer on every request so the order of calls can never drift.',
        'convention-or-drift-confusion',
        'Forcing the same tool on every turn stops the model from calling other tools or giving a final text answer.',
      ),
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'aligned',
    citations: [C.forcedToolChoice],
  },

  // 2.4 Project-scoped .mcp.json with environment variable expansion
  {
    id: 'MA-S1-10',
    variant: 'standalone',
    taskId: '2.4',
    domainId: 'tool-design-mcp',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief: `${RETAIL} The engineers building the agent use Claude Code with the same orders MCP server, configured as in the artifact. The repository is shared by nine engineers.`,
    stem: 'Security flagged the hardcoded live key, and new engineers say the orders tools are missing until someone sends them the config. How should the server be configured?',
    artifact: {
      label: 'Current config (one engineer\'s machine)',
      code: lines(
        '// ~/.claude.json (hand-copied per laptop)',
        '{',
        '  "mcpServers": {',
        '    "orders": {',
        '      "type": "http",',
        '      "url": "https://mcp.example/orders",',
        '      "headers": {',
        '        "Authorization":',
        '          "Bearer sk_live_9f2c...e71"',
        '      }',
        '    }',
        '  }',
        '}',
      ),
    },
    decisiveConstraint:
      'The server must be shared through the repository, and the credential must stay out of it.',
    options: [
      wrong(
        'A',
        'Keep it in each user\'s ~/.claude.json, but read the key from a ${ORDERS_API_KEY} env variable.',
        'wrong-layer-or-scope',
        'Expansion fixes the secret, but user scope still is not shared, so new engineers still lack the server until someone hands them the config.',
      ),
      wrong(
        'B',
        'Commit the full config to .mcp.json as-is and make the repository private to the team.',
        'convention-or-drift-confusion',
        'Repository privacy does not stop a committed live key from leaking through clones, forks, or logs.',
      ),
      right(
        'C',
        'Commit it to .mcp.json at the repo root, with the header set to "Bearer ${ORDERS_API_KEY}".',
        'Project-scoped .mcp.json shares the server through version control, and environment variable expansion keeps each engineer\'s key out of the repository.',
      ),
      wrong(
        'D',
        'Put the server under .claude/rules/ with a paths: frontmatter scoped to the support code.',
        'convention-or-drift-confusion',
        '.claude/rules/ holds path-scoped instructions for Claude, not MCP server definitions.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.mcpEnvGuide, C.mcpEnvExpansion],
  },

  // 4.2 Few-shot examples for an ambiguous action choice
  {
    id: 'MA-S1-11',
    variant: 'standalone',
    taskId: '4.2',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief: `${RETAIL} Policy: returns are accepted within 30 days of delivery; manufacturer warranty covers defects for one year.`,
    stem: 'For messages like "my earbuds died on day 41", the agent splits roughly evenly between starting a return and opening a warranty claim. A paragraph of written rules did not help. Which prompt change is most likely to make these decisions consistent?',
    decisiveConstraint:
      'Written instructions alone already failed on a recurring ambiguous case.',
    options: [
      wrong(
        'A',
        'Add a longer rules section that lists every product category together with its own return window.',
        'wrong-layer-or-scope',
        'More rules of the same kind repeat the approach that already failed and do not show how to weigh the competing options.',
      ),
      right(
        'B',
        'Add 2-4 examples of borderline cases, each explaining why one action beat the alternative.',
        'Targeted few-shot examples that show reasoning teach the model how to weigh return against warranty, and let it generalize to cases the examples did not list.',
      ),
      wrong(
        'C',
        'Ask the agent to rate its confidence and escalate to a human when it is below 0.7.',
        'uncalibrated-proxy-or-metric',
        'Self-reported confidence is poorly calibrated and pushes a routine policy question to humans instead of fixing the decision.',
      ),
      wrong(
        'D',
        'Add twenty examples covering every product type and day count from 31 to 365.',
        'over-engineering-hook-overkill',
        'Exhaustive examples bloat the prompt and encourage pattern matching instead of showing the reasoning for the hard boundary.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.fewShotAmbiguous],
  },

  // 4.3 Handoff schema design (select two)
  {
    id: 'MA-S1-12',
    variant: 'standalone',
    taskId: '4.3',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'customer-support-agent',
    selectCount: 2,
    scenarioBrief: `${RETAIL} escalate_to_human takes a JSON schema that a ticketing system ingests. Fields include order_id (required string) and reason (required enum: damaged, late, billing, warranty).`,
    stem: 'Reviewers find invented order numbers such as "BW-000000" on escalations where the customer never gave one, and "billing" chosen for gift-receipt questions that fit no category. Which two schema changes address both problems? Select two.',
    decisiveConstraint:
      'Required fields force the model to fill gaps, and the closed enum has no honest choice for new categories.',
    options: [
      wrong(
        'A',
        'Keep order_id required and add a regex pattern so only well-formed order numbers validate.',
        'uncalibrated-proxy-or-metric',
        'A pattern makes fabricated numbers look more realistic. It does nothing about values that do not exist in the conversation.',
      ),
      right(
        'B',
        'Make order_id nullable, so the model can return null when the customer has not supplied one.',
        'Optional, nullable fields remove the pressure to invent a value when the information is genuinely absent.',
      ),
      wrong(
        'C',
        'Add a prompt line telling the agent never to make up order numbers under any circumstances.',
        'prompt-as-guarantee',
        'The schema still demands a string, so the instruction competes with a required field instead of removing the cause.',
      ),
      wrong(
        'D',
        'Drop the reason enum and let the agent describe the reason in a free-text string field.',
        'wrong-layer-or-scope',
        'Free text loses the structured routing the ticketing system depends on, trading one problem for another.',
      ),
      right(
        'E',
        'Add "other" to the reason enum together with a reason_detail string for the specifics.',
        'An "other" value plus a detail field gives honest classification for new categories while keeping known reasons structured.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.nullableFields, C.enumOther],
  },

  // 5.1 Case facts block outside summarized history
  {
    id: 'MA-S1-13',
    variant: 'standalone',
    taskId: '5.1',
    domainId: 'context-management-reliability',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief: `${RETAIL} Long chats are progressively summarized once they pass a token threshold.`,
    stem: 'After 50 turns about a $1,249.99 refrigerator delivered on 14 November, the summary reads "customer wants a refund for a recent appliance purchase". The agent then offers store credit, though the customer was promised a card refund by Friday. What should change?',
    decisiveConstraint:
      'Exact amounts, dates, and promises must survive summarization verbatim.',
    options: [
      right(
        'A',
        'Keep amounts, dates, order IDs, and promises in a case-facts block included in each prompt, outside the summary.',
        'A persistent case-facts block preserves transactional details exactly, so summarization can compress conversation without losing what the resolution depends on.',
      ),
      wrong(
        'B',
        'Instruct the summarizer to be more careful and to keep all of the important details.',
        'prompt-as-guarantee',
        '"Important details" is vague, and progressive summarization keeps condensing numbers and promises into generalities.',
      ),
      wrong(
        'C',
        'Disable summarization for all chats so the full transcript is always kept in context.',
        'over-engineering-hook-overkill',
        'Very long chats would exhaust the context window, and key facts in the middle of a long transcript are easy to miss anyway.',
      ),
      wrong(
        'D',
        'Summarize more often, every 10 turns instead of every 50, so that less detail is lost at each pass.',
        'wrong-layer-or-scope',
        'More frequent summarization compounds the loss: each pass can blur the same figures again.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.caseFacts, C.vagueSummaries],
  },

  // 5.2 Escalation triggers (select two)
  {
    id: 'MA-S1-14',
    variant: 'standalone',
    taskId: '5.2',
    domainId: 'context-management-reliability',
    scenarioId: 'customer-support-agent',
    selectCount: 2,
    scenarioBrief: `${RETAIL} The team is rewriting the escalation section of the system prompt to keep first-contact resolution above 80%.`,
    stem: 'Which two situations should trigger escalate_to_human? Select two.',
    decisiveConstraint:
      'Escalation should follow explicit triggers, not proxies for difficulty.',
    options: [
      right(
        'A',
        'A customer immediately asks for a person, though the question is a simple order-status check.',
        'An explicit request for a human is honored immediately, even when the agent could resolve the issue itself.',
      ),
      wrong(
        'B',
        'The sentiment score on the customer\'s last two messages falls below the configured threshold.',
        'uncalibrated-proxy-or-metric',
        'Sentiment measures tone, not case complexity. A frustrated customer with a routine return can still be helped directly.',
      ),
      right(
        'C',
        'A customer wants a warranty moved to a resale buyer; the policy says nothing about transfers.',
        'When policy is silent or ambiguous on the specific request, escalate rather than improvise an exception.',
      ),
      wrong(
        'D',
        'The order total is above $1,000, since higher-value orders are treated as complex cases.',
        'uncalibrated-proxy-or-metric',
        'Order value is not a complexity signal. A large routine return is still within the agent\'s policy and tools.',
      ),
      wrong(
        'E',
        'The agent reports its confidence in the planned resolution as lower than 0.6.',
        'uncalibrated-proxy-or-metric',
        'Self-reported confidence is an unreliable proxy for whether a case actually needs a human.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.escalationTriggers, C.unreliableProxies],
  },

  // 5.5 Calibrate thresholds before automating
  {
    id: 'MA-S1-15',
    variant: 'standalone',
    taskId: '5.5',
    domainId: 'context-management-reliability',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief: `${RETAIL} Human agents review every return-eligibility decision. The agent emits a confidence score with each decision, and overall agreement with reviewers is 96%.`,
    stem: 'Operations wants to stop human review for decisions with confidence of 0.9 or above. A spot check shows open-box and refurbished items are often misjudged. What should the team do before reducing review?',
    decisiveConstraint:
      'The overall accuracy figure may hide weak segments, and raw model confidence has not been validated.',
    options: [
      wrong(
        'A',
        'Go ahead at 0.9, since 96% overall agreement shows the decisions are already reliable.',
        'uncalibrated-proxy-or-metric',
        'An aggregate figure can mask poor accuracy on segments such as open-box items, which the spot check already suggests.',
      ),
      wrong(
        'B',
        'Raise the cut-off to 0.98, so only the most confident decisions skip human review.',
        'uncalibrated-proxy-or-metric',
        'A higher uncalibrated number is still a guess. Without labeled data nobody knows what error rate 0.98 corresponds to.',
      ),
      wrong(
        'C',
        'Skip review for new-condition items only, and keep reviewing every other condition exactly as before.',
        'wrong-layer-or-scope',
        'Carving out a segment by intuition still automates without measuring accuracy for that segment or calibrating the threshold.',
      ),
      right(
        'D',
        'Calibrate the threshold on labeled cases per item condition, and keep sampling auto-approvals.',
        'Thresholds calibrated against labeled validation data, checked by segment, plus stratified sampling of high-confidence decisions, show where automation is safe and catch new error patterns.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.calibrateThresholds, C.aggregateMasks],
  },

  // =========================================================================
  // Scenario 3: multi-agent-research (market-intelligence system)
  // =========================================================================

  // 1.2 Dynamic subagent selection
  {
    id: 'MA-S3-01',
    variant: 'standalone',
    taskId: '1.2',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief: MARKET,
    stem: 'Sales reps ask quick questions such as "what is the current list price of a rival\'s 36-inch induction range?" Every query runs through all five subagents, taking about four minutes and producing a six-page report for a one-line answer. What should change?',
    decisiveConstraint:
      'Queries vary widely in scope, and the coordinator currently ignores that.',
    options: [
      wrong(
        'A',
        'Run all five subagents in parallel, not in sequence, so the full pipeline finishes faster.',
        'wrong-layer-or-scope',
        'Parallelism shortens wall time but still spends five agents and a long report on a single-fact lookup.',
      ),
      right(
        'B',
        'Have the coordinator assess each query and invoke only the subagents it actually needs.',
        'A coordinator that selects subagents dynamically can send a price lookup to web research alone and save the full pipeline for broad questions.',
      ),
      wrong(
        'C',
        'Build a second, separate system for quick questions, with its own dedicated web agent.',
        'over-engineering-hook-overkill',
        'A parallel system duplicates infrastructure when the existing coordinator can already decide which subagents to call.',
      ),
      wrong(
        'D',
        'Tell the report writer to keep reports under one page whenever the question looks simple.',
        'wrong-layer-or-scope',
        'Shortening the output treats the symptom. The cost and delay come from invoking every subagent.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.dynamicSelection],
  },

  // 1.2 Narrow decomposition and iterative refinement
  {
    id: 'MA-S3-02',
    variant: 'standalone',
    taskId: '1.2',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief: MARKET,
    stem: 'A report on "the North American dishwasher market" covered only the two largest brands, because the coordinator split the topic into exactly those two subtasks. Six other brands with 30% combined share were never researched. Each subagent did its own task well. Where should the fix go?',
    decisiveConstraint:
      'The subagents performed correctly; coverage was lost when the coordinator decomposed the topic.',
    options: [
      wrong(
        'A',
        'Tell the web-research subagent to search more widely than its assigned subtask strictly requires.',
        'wrong-layer-or-scope',
        'Subagents expanding their own scope causes duplication and still leaves coverage to chance. The gap was created upstream.',
      ),
      wrong(
        'B',
        'Have the synthesis subagent fill in the missing brands from its general knowledge.',
        'silent-suppression-context-loss',
        'Unsourced filler hides the gap and puts uncited claims into a report that must be cited.',
      ),
      right(
        'C',
        'Have the coordinator check synthesis for gaps, re-delegate targeted queries, and re-synthesize.',
        'An iterative refinement loop at the coordinator catches narrow decomposition: it spots missing brands, sends targeted queries, and re-runs synthesis until coverage is sufficient.',
      ),
      wrong(
        'D',
        'Raise max_turns for every subagent so each one has more time to explore its topic.',
        'uncalibrated-proxy-or-metric',
        'More turns per subagent do not change what each was asked to research, so the six brands stay uncovered.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.refinementLoop, C.narrowDecomposition],
  },

  // 1.3 allowedTools must include Task (drift: Agent)
  {
    id: 'MA-S3-03',
    variant: 'standalone',
    taskId: '1.3',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief: `${MARKET} The coordinator is configured as in the artifact.`,
    stem: 'The coordinator never delegates. It answers every question itself with WebSearch, and the subagents defined under agents never run. What is the fix?',
    artifact: {
      label: 'coordinator options (TypeScript, excerpt)',
      code: lines(
        'const options = {',
        '  systemPrompt: COORDINATOR_PROMPT,',
        '  allowedTools: ["WebSearch", "Read"],',
        '  agents: {',
        '    "web-research": {',
        '      description: "...", prompt: "...",',
        '      tools: ["WebSearch", "WebFetch"] },',
        '    "filings": {',
        '      description: "...", prompt: "...",',
        '      tools: ["Read", "Grep", "Glob"] },',
        '    "synthesis": { description: "...",',
        '      prompt: "...", tools: ["Read"] },',
        '  },',
        '};',
      ),
    },
    decisiveConstraint:
      'Subagents are spawned through a tool, and the coordinator has not been allowed to use it.',
    options: [
      right(
        'A',
        'Add "Task" to the coordinator\'s allowedTools so it can invoke the subagents it defines.',
        'The guide states that allowedTools must include "Task" for a coordinator to invoke subagents. Without it the definitions exist but cannot be called.',
      ),
      wrong(
        'B',
        'Remove WebSearch from the coordinator so it is forced to delegate the research instead.',
        'wrong-layer-or-scope',
        'Removing its own tools still gives the coordinator no way to spawn subagents, so it simply cannot research at all.',
      ),
      wrong(
        'C',
        'Rewrite each description to say "MUST be used for all research" so Claude picks them.',
        'prompt-as-guarantee',
        'Descriptions guide which subagent is chosen, but no description helps while the spawning tool itself is not allowed.',
      ),
      wrong(
        'D',
        'Give each subagent definition the "Task" tool so the subagents can start themselves.',
        'convention-or-drift-confusion',
        'Subagents do not start themselves. The coordinator is the caller, so the tool must be allowed for the coordinator.',
      ),
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'drift',
    driftNote:
      'Guide v1.1 names the spawning tool "Task". Current Agent SDK docs call it "Agent" in tool_use blocks while system:init still lists "Task". Key the guide\'s answer on the exam.',
    citations: [C.taskTool, C.agentToolName],
  },

  // 1.3 Parallel spawning and explicit context (select two)
  {
    id: 'MA-S3-04',
    variant: 'standalone',
    taskId: '1.3',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 2,
    scenarioBrief: `${MARKET} For a quarterly competitor review, the web, filings, and CRM subagents each work on the same three competitors.`,
    stem: 'The coordinator spawns the three research subagents one per turn, so a run takes 18 minutes, and the CRM subagent keeps asking which competitors are in scope even though the user named them to the coordinator. Which two changes fix both problems? Select two.',
    decisiveConstraint:
      'Independent subagents should run at once, and each subagent knows only what its prompt tells it.',
    options: [
      wrong(
        'A',
        'Let subagents read the coordinator\'s conversation history from a shared session store.',
        'convention-or-drift-confusion',
        'Subagents do not inherit or share the parent\'s history. Context must be passed explicitly in the subagent prompt.',
      ),
      right(
        'B',
        'Have the coordinator emit all three Task calls in a single response so they run in parallel.',
        'Multiple Task calls in one coordinator response run concurrently. One call per turn forces them into sequence.',
      ),
      wrong(
        'C',
        'Merge the three research subagents into one agent with all of their tools combined.',
        'over-engineering-hook-overkill',
        'Merging gives one agent many tools and one long context, which hurts tool selection and removes the isolation subagents provide.',
      ),
      right(
        'D',
        'Include the competitor names, time period, and output format in each subagent\'s Task prompt.',
        'Subagents start with only the prompt they receive, so the scope the user gave the coordinator must be written into each delegation.',
      ),
      wrong(
        'E',
        'Have the CRM subagent ask the user directly to confirm the competitors at the start of each run.',
        'wrong-layer-or-scope',
        'The user already answered. Asking again adds a round trip to fix a delegation the coordinator should have written fully.',
      ),
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'drift',
    driftNote:
      'Guide v1.1 calls the spawning tool "Task"; current Agent SDK docs name it "Agent" in tool_use blocks. Parallel spawning from one response works the same way.',
    citations: [C.parallelTaskCalls, C.explicitContext],
  },

  // 1.3 Pass complete findings with metadata to synthesis
  {
    id: 'MA-S3-05',
    variant: 'standalone',
    taskId: '1.3',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief: MARKET,
    stem: 'The coordinator hands the synthesis subagent a prose paragraph it wrote from the research results. Final reports state figures such as "Rival X raised prices 8% in Q3" with no source, and reviewers cannot tell whether a figure came from a filing, a news site, or the CRM. Which change addresses the cause?',
    decisiveConstraint:
      'Attribution is being lost at the handoff from coordinator to synthesis.',
    options: [
      wrong(
        'A',
        'Tell the report writer to add a citation to every figure that appears in the final report.',
        'wrong-layer-or-scope',
        'The report writer never receives the sources, so it can only guess or invent citations downstream.',
      ),
      wrong(
        'B',
        'Have synthesis re-run web searches for each figure so that it can find a source itself.',
        'over-engineering-hook-overkill',
        'Re-searching duplicates work, may find a different source than the one used, and gives synthesis tools outside its role.',
      ),
      wrong(
        'C',
        'Ask the coordinator to write its summary paragraph more carefully and to name sources in it.',
        'prompt-as-guarantee',
        'A free-text summary still mixes content with attribution and relies on the coordinator remembering every source.',
      ),
      right(
        'D',
        'Pass full findings as structured records with claim, value, source URL or document, and page.',
        'Passing complete findings in a structured format that separates content from metadata keeps attribution intact through the handoff to synthesis.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.structuredHandoff],
  },

  // 1.6 Prompt chaining vs dynamic decomposition
  {
    id: 'MA-S3-06',
    variant: 'standalone',
    taskId: '1.6',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief: MARKET,
    stem: 'Two workflows are being designed. (1) A monthly price sheet: pull list prices for 40 fixed SKUs from five competitor sites, compare them with last month, and format a table. (2) "Find out why our win rate against Rival Y fell from 52% to 31% this year." Which decomposition fits?',
    decisiveConstraint:
      'One workflow has known, repeatable steps; the other depends on what each finding reveals.',
    options: [
      right(
        'A',
        'A fixed prompt chain for the price sheet, and adaptive decomposition for the win-rate question.',
        'Predictable multi-step work suits prompt chaining. An open-ended investigation needs subtasks generated from what each step discovers.',
      ),
      wrong(
        'B',
        'Adaptive decomposition for the price sheet, and a fixed prompt chain for the win-rate question.',
        'wrong-layer-or-scope',
        'This reverses the fit: the price sheet\'s steps never change, while the win-rate question cannot be planned in advance.',
      ),
      wrong(
        'C',
        'A fixed prompt chain for both, so outputs stay consistent and easy to compare month to month.',
        'wrong-layer-or-scope',
        'A fixed chain cannot follow leads in the win-rate investigation, such as a pricing change that points to a new product line.',
      ),
      wrong(
        'D',
        'Adaptive decomposition for both, so the coordinator can respond to anything it discovers.',
        'over-engineering-hook-overkill',
        'Dynamic planning adds cost and variability to a fixed monthly table that gains nothing from it.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.chainVsDynamic],
  },

  // 1.7 fork_session from a shared baseline
  {
    id: 'MA-S3-07',
    variant: 'standalone',
    taskId: '1.7',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief: `${MARKET} An analyst spent two hours in one session building a detailed baseline on a rival's new mid-range refrigerator line.`,
    stem: 'The analyst now wants to explore two responses separately from that baseline: a 7% price cut, and a bundled extended warranty. Neither exploration should influence the other, and the two-hour baseline should not be rebuilt. What should they do?',
    decisiveConstraint:
      'Two divergent lines of analysis must share one baseline without contaminating each other.',
    options: [
      wrong(
        'A',
        'Resume the session with --resume, explore the price cut, then continue on to the warranty.',
        'silent-suppression-context-loss',
        'Running both in one session lets the price-cut reasoning shape the warranty analysis, which the analyst wants to avoid.',
      ),
      right(
        'B',
        'Use fork_session to create two branches from the baseline session, one for each option.',
        'fork_session creates independent branches from a shared analysis baseline, so each option starts from the same two hours of work and evolves separately.',
      ),
      wrong(
        'C',
        'Start two new sessions and have each one rebuild the baseline analysis from scratch.',
        'over-engineering-hook-overkill',
        'Rebuilding repeats two hours of work and may produce two slightly different baselines, which spoils the comparison.',
      ),
      wrong(
        'D',
        'Explore both options in the same session and ask Claude to keep the two lines of reasoning apart.',
        'prompt-as-guarantee',
        'An instruction cannot isolate context. Both explorations would still share one conversation history.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    driftNote:
      'The guide uses the name fork_session. The SDK exposes it as an option used with resume (fork_session in Python, forkSession in TypeScript); forking copies the conversation history, not the filesystem.',
    citations: [C.forkSession, C.forkHistory],
  },

  // 2.1 Rename overlapping tools
  {
    id: 'MA-S3-08',
    variant: 'standalone',
    taskId: '2.1',
    domainId: 'tool-design-mcp',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief: `${MARKET} Two MCP tools exist: find_company ("Finds information about a company") queries the internal CRM, and lookup_company ("Looks up company details") runs a public web search.`,
    stem: 'The web-research subagent calls find_company in about 30% of runs and returns internal deal notes as if they were public news. Which change best fixes the misrouting?',
    decisiveConstraint:
      'Two tools have near-identical names and descriptions but very different data sources.',
    options: [
      wrong(
        'A',
        'Add a line to the web subagent\'s prompt telling it to prefer lookup_company for news.',
        'prompt-as-guarantee',
        'A prompt preference works against confusing names and descriptions instead of removing the overlap at its source.',
      ),
      wrong(
        'B',
        'Merge both tools into one company_info tool that queries the CRM and the web together.',
        'over-engineering-hook-overkill',
        'A merged tool mixes internal and public data in one result, which makes the attribution problem worse.',
      ),
      right(
        'C',
        'Rename them crm_get_account and web_search_company_news, and state each one\'s source and use.',
        'Renaming tools and rewriting descriptions to state the data source, inputs, outputs, and when to use each removes the overlap that causes misrouting.',
      ),
      wrong(
        'D',
        'Add a PostToolUse hook that deletes CRM data whenever the web subagent receives it.',
        'silent-suppression-context-loss',
        'Silently deleting results hides the misrouting and leaves the subagent with an empty result it cannot explain.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.renameTools],
  },

  // 2.2 Access failure vs valid empty result, isError
  {
    id: 'MA-S3-09',
    variant: 'standalone',
    taskId: '2.2',
    domainId: 'tool-design-mcp',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief: `${MARKET} The CRM subagent uses a crm_search_deals MCP tool. When the CRM's OAuth token expires, the tool returns the result shown in the artifact.`,
    stem: 'A report stated "no recorded deals lost to Rival Z in 2026", but the CRM holds 14 such deals; the token had expired mid-run. How should crm_search_deals report this situation?',
    artifact: {
      label: 'crm_search_deals result during token expiry',
      code: lines(
        '{',
        '  "content": [{',
        '    "type": "text",',
        '    "text": "{\\"deals\\": []}"',
        '  }],',
        '  "isError": false',
        '}',
      ),
    },
    decisiveConstraint:
      'An access failure is being reported in the same form as a successful search with no matches.',
    options: [
      wrong(
        'A',
        'Keep the empty list but add a note to the subagent\'s prompt that empty lists can mean errors.',
        'prompt-as-guarantee',
        'The subagent still cannot tell which empty lists are failures, so every genuine no-match becomes doubtful too.',
      ),
      wrong(
        'B',
        'Make the tool throw an exception that ends the whole research run when authentication fails.',
        'over-engineering-hook-overkill',
        'Terminating the whole workflow on one source failure discards the web and filings work that succeeded.',
      ),
      wrong(
        'C',
        'Return isError: true with the text "Operation failed" whenever any CRM call fails.',
        'silent-suppression-context-loss',
        'Flagging the failure helps, but a generic message hides that this is a non-retryable permission problem needing re-authentication.',
      ),
      right(
        'D',
        'Return isError: true with errorCategory "permission", isRetryable false, and a clear message.',
        'The MCP isError flag marks the access failure, and structured metadata tells the agent not to retry and to report the CRM gap rather than "no deals".',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.accessVsEmptyTool, C.mcpToolErrors],
  },

  // 2.3 Scoped tools and a cross-role verify_fact tool
  {
    id: 'MA-S3-10',
    variant: 'standalone',
    taskId: '2.3',
    domainId: 'tool-design-mcp',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief: `${MARKET} The synthesis subagent was given the same web_search and fetch_url tools as the web-research subagent.`,
    stem: 'Synthesis now launches its own broad searches mid-draft, which duplicates web research and adds uncited material. Yet it legitimately needs to confirm single facts, such as a launch date, about 20 times per report. What tool setup fits best?',
    decisiveConstraint:
      'Synthesis needs a narrow, frequent lookup without a general research capability.',
    options: [
      right(
        'A',
        'Swap its web tools for a scoped verify_fact tool, and send larger gaps back to the coordinator.',
        'A scoped cross-role tool covers the frequent need while keeping synthesis in its role; anything bigger goes through the coordinator.',
      ),
      wrong(
        'B',
        'Keep the web tools and tell synthesis in its prompt to use them only for quick single-fact checks.',
        'prompt-as-guarantee',
        'The broad tools stay available, so the misuse depends on synthesis following a soft instruction.',
      ),
      wrong(
        'C',
        'Remove all tools from synthesis and send every fact check back through the coordinator.',
        'over-engineering-hook-overkill',
        'Twenty coordinator round trips per report adds latency for a high-frequency need that a narrow tool handles directly.',
      ),
      wrong(
        'D',
        'Give synthesis every tool available to the system so it never has to wait on other agents.',
        'wrong-layer-or-scope',
        'More tools degrade selection reliability and invite even more cross-specialization misuse.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.scopedCrossRole],
  },

  // 2.5 Glob vs Grep (select two)
  {
    id: 'MA-S3-11',
    variant: 'standalone',
    taskId: '2.5',
    domainId: 'tool-design-mcp',
    scenarioId: 'multi-agent-research',
    selectCount: 2,
    scenarioBrief: `${MARKET} The filings subagent works over a local folder, filings/, holding about 1,800 downloaded documents named like rivalco_10-Q_2026-Q2.htm.`,
    stem: 'The subagent must (1) find every 2026 10-Q in the folder, and (2) find which of those documents mention "price increase". Which two tool choices fit these steps? Select two.',
    decisiveConstraint:
      'One step matches file names; the other searches file contents.',
    options: [
      wrong(
        'A',
        'Use Read on every document in filings/ first, then work out which ones are 2026 10-Qs.',
        'over-engineering-hook-overkill',
        'Reading 1,800 files up front floods context when a name pattern can identify the right files directly.',
      ),
      wrong(
        'B',
        'Use Glob with the pattern "price increase" to find the documents that mention it.',
        'convention-or-drift-confusion',
        'Glob matches file paths, not file contents, so it cannot find a phrase inside documents.',
      ),
      right(
        'C',
        'Use Glob with filings/**/*_10-Q_2026-*.htm to list the 2026 10-Q documents by name.',
        'Glob is the tool for finding files whose paths match a naming pattern.',
      ),
      wrong(
        'D',
        'Use Edit on each 10-Q to insert a marker beside every price mention, then search for it.',
        'convention-or-drift-confusion',
        'Edit modifies files. Changing source documents to search them is unnecessary and corrupts the evidence.',
      ),
      right(
        'E',
        'Use Grep for "price increase" across the matched 10-Q files to find the passages.',
        'Grep searches file contents for a pattern, which is exactly what the second step needs.',
      ),
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'aligned',
    citations: [C.globNames, C.grepContent],
  },

  // 4.5 Batch failure handling by custom_id
  {
    id: 'MA-S3-12',
    variant: 'standalone',
    taskId: '4.5',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief: `${MARKET} Each weekend, product pages scraped from competitor sites are classified through the Message Batches API, one request per page, with custom_id set to the page's SKU.`,
    stem: 'This weekend 38,400 of 40,000 requests succeeded. The 1,600 that errored were all very long spec-sheet pages that exceeded the context limit. The report is due Monday. What is the best next step?',
    decisiveConstraint:
      'The failures share one cause, and every request can be matched to its result.',
    options: [
      wrong(
        'A',
        'Resubmit all 40,000 requests in a new batch so the whole weekend dataset stays consistent.',
        'over-engineering-hook-overkill',
        'Reprocessing 38,400 successful requests doubles the cost and time without fixing the pages that failed.',
      ),
      right(
        'B',
        'Use custom_id to pick out the 1,600 failures, split those pages into chunks, and resubmit them.',
        'Resubmitting only the failed requests, identified by custom_id, with the fix for their shared cause (chunking) is the efficient recovery path.',
      ),
      wrong(
        'C',
        'Resubmit the 1,600 failed requests unchanged, since batch errors are usually transient.',
        'uncalibrated-proxy-or-metric',
        'These failures have a known, deterministic cause. Unchanged requests will exceed the context limit again.',
      ),
      wrong(
        'D',
        'Move the whole weekend job to synchronous API calls so that failures can be retried as they happen.',
        'wrong-layer-or-scope',
        'The job is latency-tolerant and suits batch pricing. The issue is oversized inputs, not the API mode.',
      ),
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [C.batchResubmit],
  },

  // 5.3 Error propagation with structured context
  {
    id: 'MA-S3-13',
    variant: 'standalone',
    taskId: '5.3',
    domainId: 'context-management-reliability',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief: MARKET,
    stem: 'While researching a rival\'s regional pricing, the web subagent gets timeouts from two of six retailer sites. It currently returns a bare error string, discards the four pages it did retrieve, and the coordinator then abandons the regional section entirely. What should the subagent do?',
    decisiveConstraint:
      'Partial results exist, and the coordinator needs enough detail to decide how to recover.',
    options: [
      wrong(
        'A',
        'Return the four successful pages as a complete result and leave out the two failed sites.',
        'silent-suppression-context-loss',
        'Presenting partial data as complete hides the gap, so the report may state regional conclusions that two sites could contradict.',
      ),
      wrong(
        'B',
        'Estimate the two missing retailers\' prices from the national average and return all six as found.',
        'silent-suppression-context-loss',
        'Invented figures presented as retrieved data hide the gap and put unsourced numbers into a cited report.',
      ),
      right(
        'C',
        'Retry timeouts locally, then return the four pages plus failed sites, queries, and alternatives.',
        'Local recovery for transient errors, then propagating structured context with partial results, lets the coordinator continue and annotate the coverage gap.',
      ),
      wrong(
        'D',
        'Keep retrying the two sites with backoff until they respond, however long the wait becomes.',
        'wrong-layer-or-scope',
        'Unbounded retries stall the whole report on two sites and never hand the coordinator the partial results or a decision point.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.errorContext, C.coverageAnnotations],
  },

  // 5.4 Crash recovery with manifests
  {
    id: 'MA-S3-14',
    variant: 'standalone',
    taskId: '5.4',
    domainId: 'context-management-reliability',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief: `${MARKET} The annual competitive landscape report runs for about six hours across many subagent invocations.`,
    stem: 'Last year the host crashed in hour five and the team had to restart from zero, since nothing outside the coordinator\'s conversation recorded what had finished. How should the system be designed for recovery?',
    decisiveConstraint:
      'Progress must survive the loss of the coordinator\'s in-memory context.',
    options: [
      right(
        'A',
        'Have each agent export state to a known location, then load a manifest on resume and inject it.',
        'Structured state exports plus a manifest the coordinator loads on resume let the run continue from completed work instead of starting over.',
      ),
      wrong(
        'B',
        'Raise the coordinator\'s context budget so the whole six-hour run fits in one conversation.',
        'wrong-layer-or-scope',
        'A bigger context window does nothing for a host crash, which loses the in-memory conversation regardless of its size.',
      ),
      wrong(
        'C',
        'Have the coordinator summarize its progress in its own replies every hour of the run.',
        'silent-suppression-context-loss',
        'Summaries inside the conversation are lost with it in a crash, and prose summaries are not reliable state to resume from.',
      ),
      wrong(
        'D',
        'Split the report into six separate one-hour jobs that are each restarted when they fail.',
        'over-engineering-hook-overkill',
        'Arbitrary splitting still restarts each failed job from zero and breaks cross-section synthesis.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.manifests],
  },

  // 5.6 Conflicting figures with provenance and dates (select three)
  {
    id: 'MA-S3-15',
    variant: 'standalone',
    taskId: '5.6',
    domainId: 'context-management-reliability',
    scenarioId: 'multi-agent-research',
    selectCount: 3,
    scenarioBrief: MARKET,
    stem: 'For a rival\'s US laundry market share, the filings subagent finds 23% in its FY2026 10-K, while the web subagent finds 18% in an industry analyst note published in March 2025. Which three practices should the system apply? Select three.',
    decisiveConstraint:
      'Two credible sources disagree, and their dates differ by about a year.',
    options: [
      right(
        'A',
        'Require subagents to output each figure with its source, an excerpt, and its publication date.',
        'Structured claim-source mappings with dates preserve provenance and let downstream agents see that the figures cover different periods.',
      ),
      wrong(
        'B',
        'Have synthesis choose the more authoritative of the two sources and report only that single figure.',
        'silent-suppression-context-loss',
        'Arbitrarily choosing one value discards credible evidence and hides from readers that sources disagree.',
      ),
      right(
        'C',
        'Have synthesis carry both figures into the report, each attributed to its own source.',
        'Annotating conflicts with source attribution, rather than picking one, lets readers weigh the evidence.',
      ),
      right(
        'D',
        'Note each figure\'s measurement period so a time difference is not reported as a contradiction.',
        'The figures cover different years. Keeping dates and methodological context visible stops a temporal difference from being misread as a conflict, while genuine disagreements stay flagged.',
      ),
      wrong(
        'E',
        'Average the two values and report 20.5% as the rival\'s current estimated market share.',
        'uncalibrated-proxy-or-metric',
        'An average of figures from different periods and methods is a number no source supports.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.conflictAnnotation, C.temporalData],
  },
];
