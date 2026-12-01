import type { Citation, QuestionItem, ScenarioPlaybook, TaskDeepDive } from '../types/content';

/**
 * Domain 1 & 2 expansion: deep-dive lessons, extra exam items, and playbooks for
 * Scenarios 1, 3 and 4.
 *
 * Scenarios are original and synthetic. Every citation excerpt is quoted from the cited
 * page (Markdown formatting removed) and was checked against that page on VERIFIED_AT.
 */

const VERIFIED_AT = '2026-12-01';

const GUIDE_URL =
  'https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf';
const CC = 'https://code.claude.com/docs/en';
const API = 'https://platform.claude.com/docs/en';
const RESEARCH = 'https://www.anthropic.com/research';

function guide(taskId: string, excerpt: string): Citation {
  return {
    title: 'CCAR-F Exam Guide v1.1',
    url: GUIDE_URL,
    anchor: `Task Statement ${taskId}`,
    excerpt,
    authority: 'exam-guide-v1.1',
    verifiedAt: VERIFIED_AT,
  };
}

function live(title: string, url: string, anchor: string, excerpt: string): Citation {
  return { title, url, anchor, excerpt, authority: 'live-docs', verifiedAt: VERIFIED_AT };
}

function research(title: string, slug: string, anchor: string, excerpt: string): Citation {
  return {
    title,
    url: `${RESEARCH}/${slug}`,
    anchor,
    excerpt,
    authority: 'anthropic-research',
    verifiedAt: VERIFIED_AT,
  };
}

const C = {
  subagentPrompt: live(
    'Subagents in the SDK',
    `${CC}/agent-sdk/subagents`,
    '#what-subagents-inherit',
    "The only content you pass from parent to subagent is the Agent tool's prompt string",
  ),
  hooksCallSide: live(
    'Agent SDK hooks',
    `${CC}/agent-sdk/hooks`,
    '#available-hooks',
    'Tool call request (can block or modify)',
  ),
  hooksReplaceOutput: live(
    'Agent SDK hooks',
    `${CC}/agent-sdk/hooks`,
    '#outputs',
    "To replace the tool's output before Claude sees it, set updatedToolOutput",
  ),
  forkHistory: live(
    'Work with sessions',
    `${CC}/agent-sdk/sessions`,
    '#fork-to-explore-alternatives',
    'Forking branches the conversation history, not the filesystem.',
  ),
  loopShape: live(
    'How tool use works',
    `${API}/agents-and-tools/tool-use/how-tool-use-works`,
    '#the-tool-use-contract',
    'Claude determines when and how to call them',
  ),
  toolDescriptions: live(
    'Define tools',
    `${API}/agents-and-tools/tool-use/define-tools`,
    '#best-practices-for-tool-definitions',
    'This is by far the most important factor in tool performance.',
  ),
  toolChoiceAny: live(
    'Define tools',
    `${API}/agents-and-tools/tool-use/define-tools`,
    '#forcing-tool-use',
    'any tells Claude that it must use one of the provided tools, but doesn’t force a particular tool.',
  ),
  forced400: live(
    'Claude API errors',
    `${API}/api/errors`,
    '#forced-tool-use-not-supported',
    'tool_choice: type "tool" and "any" are not supported for this model.',
  ),
  delegateBrief: research(
    'How we built our multi-agent research system',
    'multi-agent-research-system',
    'Teach the orchestrator how to delegate',
    'Each subagent needs an objective, an output format, guidance on the tools and sources to use, and clear task boundaries.',
  ),
  scaleEffort: research(
    'How we built our multi-agent research system',
    'multi-agent-research-system',
    'Scale effort to query complexity',
    'Simple fact-finding requires just 1 agent with 3-10 tool calls',
  ),
  separateCalls: research(
    'Building effective agents',
    'building-effective-agents',
    'Workflow: Parallelization',
    'LLMs generally perform better when each consideration is handled by a separate LLM call, allowing focused attention on each specific aspect.',
  ),
  promptChaining: research(
    'Building effective agents',
    'building-effective-agents',
    'Workflow: Prompt chaining',
    'This workflow is ideal for situations where the task can be easily and cleanly decomposed into fixed subtasks.',
  ),
  overlappingTools: research(
    'Writing effective tools for agents',
    'writing-tools-for-agents',
    'Namespacing your tools',
    'When tools overlap in function or have a vague purpose, agents can get confused about which ones to use.',
  ),
  namedInputs: research(
    'Writing effective tools for agents',
    'writing-tools-for-agents',
    'Prompt-engineering your tool descriptions',
    'input parameters should be unambiguously named',
  ),
  tooManyTools: research(
    'Writing effective tools for agents',
    'writing-tools-for-agents',
    'Choosing the right tools for agents',
    'Too many tools or overlapping tools can also distract agents from pursuing efficient strategies.',
  ),
} satisfies Record<string, Citation>;

// ---------------------------------------------------------------------------
// 1. Deep dives (12 tasks)
// ---------------------------------------------------------------------------

export const DOMAIN_1_2_DEEP_DIVES: Record<string, TaskDeepDive> = {
  '1.1': {
    explanation:
      'An agentic loop is a contract between your code and Claude. You send messages and tools, Claude replies, and stop_reason says whose move it is. On "tool_use", run every requested tool, append both the assistant turn and the matching results to history, then call again. On "end_turn", stop. The appended results are how Claude learns what happened, so dropping them makes it repeat work or lose facts. The loop is model-driven: Claude picks the next tool from context, unlike a decision tree or scripted sequence that fixes the order in advance. Three shortcuts fail. Parsing phrases such as "all done" treats wording as a control signal. A low iteration cap as the main stop truncates valid chains. Treating any text block as completion breaks because text often arrives beside a tool request. Keep a generous cap only as a circuit breaker, and handle other stop reasons, such as "max_tokens", explicitly as incomplete work.',
    workedExample: {
      title: 'The refund that was never sent',
      scenario:
        'A support agent replies "I have found your order, issuing the refund now" together with a process_refund request. The harness sees text, shows it to the customer, and closes the case. No refund is ever issued.',
      decision:
        'Branch only on stop_reason. While it is "tool_use", run the requested tools, append the assistant turn and results, and call again. Close the turn on "end_turn".',
      why: 'The reply contained both text and a pending call, so the presence of text says nothing about completion. stop_reason states it directly and costs nothing extra to read.',
    },
    decisionChecklist: [
      'Does the loop continue on "tool_use" and finish on "end_turn", with nothing inferred from prose?',
      'Are the assistant turn and every matching tool result appended before the next request?',
      'Is the model choosing the next tool, or has a fixed sequence been imposed without need?',
      'Is the iteration cap a backstop that reports incomplete work, not the normal way to finish?',
    ],
  },
  '1.2': {
    explanation:
      'In a hub-and-spoke system the coordinator owns four jobs: decompose the request, choose and delegate to subagents, aggregate results, and decide whether more work is needed. All communication, error handling, and routing pass through it, so failures are treated consistently and every fact can be traced. Subagents start with isolated context and do not inherit the coordinator conversation. Two decisions carry most of the risk. Selection: match the subagents to the query, so a simple lookup does not run the full pipeline. Decomposition: assign distinct subtopics or source types to avoid duplicate work, but check that the pieces together cover the whole topic. An overly narrow split produces flawless subagent output and an incomplete report, so inspect the assignments before blaming the workers. Finish with a refinement loop: the coordinator reads the synthesis for gaps, re-delegates targeted queries to search and analysis, and re-invokes synthesis until coverage is sufficient.',
    workedExample: {
      title: 'A gap nobody was assigned',
      scenario:
        'A report on urban flooding risks covers river and coastal floods well but never mentions storm drains. Each subagent completed its task. The coordinator had assigned only "river flooding" and "coastal flooding".',
      decision:
        'Fix the coordinator: partition by distinct flood mechanism, have it review the synthesis for missing areas, then re-delegate a targeted drainage query and run synthesis again.',
      why: 'Every worker met its brief, so better search prompts or a better synthesizer would still never look for drainage. The missing area was created during decomposition.',
    },
    decisionChecklist: [
      'Does every message, error, and result travel through the coordinator?',
      'Does this query need each subagent, or is the full pipeline running out of habit?',
      'Do the assigned scopes avoid overlap and together cover the whole question?',
      'If output has a gap, was that area ever assigned to anyone?',
      'Is there a loop to evaluate the synthesis and re-delegate targeted queries?',
    ],
  },
  '1.3': {
    explanation:
      'Spawning has four separate parts. Capability: the coordinator spawns through the Task tool, and Guide v1.1 says allowedTools must include "Task" (live docs call it "Agent"). Definition: AgentDefinition gives each subagent type a description, a system prompt, and tool restrictions. Context: nothing is inherited and no memory is shared between invocations, so the prompt must carry complete prior findings, such as search results and document analyses for synthesis. Structure those findings so content stays separate from metadata (source URL, document name, page number), or attribution disappears at the handoff. Concurrency: several Task calls in one coordinator response run in parallel, while one call per turn is serial. Write coordinator prompts as goals and quality criteria instead of step-by-step procedures, so subagents can adapt to what they find. When divergent approaches must share one completed analysis, use fork-based session management: each fork starts from the same baseline and then explores independently of the others.',
    workedExample: {
      title: 'Citations lost between agents',
      scenario:
        'A coordinator pastes three paragraphs of merged notes into the synthesis prompt. The report reads well, but no claim can be traced, because URLs and page numbers were dropped when the notes were merged.',
      decision:
        'Pass a list of records to synthesis, each with the finding and excerpt in content fields, and the URL, document name, and page number in metadata fields.',
      why: 'The prompt is the only channel into a subagent. Metadata that is not carried as explicit fields cannot be recovered later, whatever the synthesizer is told to cite.',
    },
    decisionChecklist: [
      'Does the coordinator have "Task" in allowedTools (exam answer)?',
      'Does each prompt contain every finding that the subagent needs, with source metadata in its own fields?',
      'Are independent subagents emitted as several Task calls in one response?',
      'Do prompts state goals and quality criteria instead of a procedure?',
      'Is this delegation to a fresh specialist, or a fork from a shared baseline?',
    ],
  },
  '1.4': {
    explanation:
      'Workflow ordering can be guided or enforced. Prompt instructions guide, and they alone have a non-zero failure rate. Hooks and prerequisite gates enforce, because code refuses the call. Choose by the cost of one miss: identity verification before a financial operation needs a gate, while tone or layout preferences do not. A prerequisite gate checks state, for example keeping process_refund blocked until get_customer has returned a verified customer ID. Multi-concern requests need decomposition: split the message into distinct items, investigate them in parallel using shared context such as the customer record, then synthesize one unified resolution. Mid-process escalation needs a structured handoff protocol covering customer details, root cause analysis, and recommended actions. Assume the human agent cannot read the transcript, so the summary must stand alone with customer ID, root cause, refund amount, and recommended action. A vague note forces the human to restart the investigation and the customer to repeat everything.',
    workedExample: {
      title: 'Three problems in one message',
      scenario:
        'A customer reports a double charge, a missing parcel, and a wrong delivery address. The agent fixes the address, forgets the charge, and escalates the parcel with the note "customer unhappy, please help".',
      decision:
        'Split the message into three items, look each one up in parallel using the same verified customer record, resolve what policy allows, and escalate the rest with a structured summary.',
      why: 'Explicit items cannot be silently dropped, shared context avoids repeated lookups, and a human without the transcript can act on the customer ID, root cause, amount, and recommended action.',
    },
    decisionChecklist: [
      'What does a single miss cost: money, compliance, or only tidiness?',
      'Is the prerequisite checked in code against real state, not against what Claude says it did?',
      'Were all concerns in the message listed and investigated before the reply?',
      'Could a human act on the handoff without seeing the transcript?',
    ],
  },
  '1.5': {
    explanation:
      'Hooks run your code on either side of a tool call, and the side you choose decides what is possible. Before execution, a hook that intercepts the outgoing call can inspect arguments and block a policy violation, such as a refund above $500. The live SDK names this hook PreToolUse; the guide describes it without the name. A good block also redirects: return the reason and the alternative workflow, such as human escalation, so Claude can continue truthfully. After execution, PostToolUse intercepts the result before the model processes it. That is the place to normalize heterogeneous data from different MCP tools, turning Unix timestamps, ISO 8601 strings, and numeric status codes into one consistent form. It cannot undo an action already taken. Choose hooks when a business rule requires guaranteed compliance. Choose prompts for judgment, tone, and preferences, where probabilistic compliance is acceptable and a hook would only add machinery.',
    workedExample: {
      title: 'Right rule, wrong side of the call',
      scenario:
        'A PostToolUse hook checks refunds against the $500 cap and logs a violation. Over one weekend it logs nine violations, all already paid. A second team wants every carrier date format explained in the prompt.',
      decision:
        'Move the cap to a hook on the outgoing process_refund call that denies and points to escalate_to_human. Use PostToolUse for the carrier dates, rewriting each result into one format.',
      why: 'Prevention is possible only before execution, and transformation is possible only once a result exists. Matching each rule to its side gives a guarantee in both cases.',
    },
    decisionChecklist: [
      'Must the action be prevented? Then intercept the outgoing call.',
      'Must the data be reshaped? Then use PostToolUse before Claude reads it.',
      'Does a denied call tell Claude why, and which alternative workflow to use?',
      'Does the rule truly require a guarantee, or would clear prompt guidance do?',
    ],
  },
  '1.6': {
    explanation:
      'Decomposition begins with one question: can you list the steps before you start? If yes, use prompt chaining, a fixed sequential pipeline in which each call has one focused job. It suits predictable, multi-aspect reviews. If each finding changes what to do next, use dynamic adaptive decomposition, which generates subtasks from what is discovered at each step. Large reviews combine focus and integration. One pass over many files suffers attention dilution: depth varies, defects are missed, and identical code receives contradictory verdicts. Analyze each file individually, then run a separate cross-file integration pass for data flow and contracts that no local pass can see. More context window does not cure dilution, because capacity is not attention. Open-ended work, such as adding comprehensive tests to a legacy codebase, follows its own shape: map the structure first, identify high-impact areas, then build a prioritized plan that adapts as dependencies are discovered.',
    workedExample: {
      title: 'Two requests, two shapes',
      scenario:
        'A platform team wants every release note checked for the same four items, and separately wants to learn why an inherited invoicing service sometimes skips customers. One engineer proposes the same five-step pipeline for both.',
      decision:
        'Chain the release-note check as four fixed steps. Run the invoicing question as an adaptive investigation that maps the service, ranks suspects, and revises its plan after each finding.',
      why: 'The four checks are known, so predictability wins. The cause of the skipped customers is not known, so a fixed list would commit to the wrong steps before any evidence exists.',
    },
    decisionChecklist: [
      'Could you write all of the steps before seeing any results?',
      'Is one pass covering so many items that depth becomes uneven?',
      'After the local passes, does a separate pass examine interactions between items?',
      'For open-ended work, was the structure mapped before priorities were set?',
    ],
  },
  '1.7': {
    explanation:
      'A session is stored context, and the right choice depends on how much of it is still true. Resume when prior context is mostly valid: --resume <session-name> continues a specific named investigation across work sessions. If some analyzed files have changed, tell the resumed session exactly which ones, so it re-analyzes those and does not repeat the whole exploration. Claude does not know that files changed while the session was idle. Start fresh when prior tool results are stale. A new session seeded with a structured summary of conclusions is more reliable than resuming, because old file contents stay in history and compete with current reality. Fork when divergent approaches need a shared baseline: fork_session creates independent branches, for example to compare two testing strategies or refactoring approaches from one codebase analysis. A fork copies the conversation, not the filesystem, so branches that edit files in the same directory still affect each other.',
    workedExample: {
      title: 'Monday after the rewrite',
      scenario:
        'An engineer named a session "ledger-audit" on Thursday. Over the weekend a colleague rewrote most of the ledger module that the session had read. Its business-rule conclusions remain correct, but its file contents do not.',
      decision:
        'Start a new session with a structured summary of the confirmed rules, open questions, and relevant paths. Let it read the current files before it draws any conclusion about the code.',
      why: 'Resuming would keep dozens of outdated file reads in context. Had only two files changed, resuming by name and listing those two files would have been the cheaper choice.',
    },
    decisionChecklist: [
      'How much of the stored tool output still matches reality: most of it, or little?',
      'If resuming, have you named the specific files that changed?',
      'If starting fresh, does the injected summary hold conclusions, not stale file contents?',
      'Do two approaches need the same baseline? Then fork it, and isolate any file edits.',
    ],
  },
  '2.1': {
    explanation:
      'Claude selects tools by reading their descriptions, so the description is the routing interface. Minimal text makes choice among similar tools unreliable. A strong description states purpose, expected inputs and formats, outputs, example queries, edge cases, and boundaries: when to use this tool and when to use its neighbor. Overlap is the usual fault. With analyze_content and analyze_document described almost identically, misrouting is expected. Fix it in order of effort. Rewrite the descriptions. Rename to remove overlap, for example analyze_content becomes extract_web_results with a web-specific description. Split a generic tool into purpose-specific ones with defined input and output contracts, such as extract_data_points, summarize_content, and verify_claim_against_source. Consolidating tools can also be valid when operations are really one action, but it takes more design effort than a first step warrants. Finally, review the system prompt: keyword-sensitive instructions can create unintended associations and override descriptions that are otherwise well written.',
    workedExample: {
      title: 'Good descriptions, stubborn misrouting',
      scenario:
        'After both descriptions were rewritten, an agent still calls search_runbooks for questions about service owners. The system prompt says "for anything about a service, check the runbooks first".',
      decision:
        'Remove or narrow the keyword instruction in the system prompt, keep the improved descriptions, and retest with the queries that misrouted.',
      why: 'The word "service" in the prompt outranks a clear description. More examples or a routing layer would sit on top of the conflicting instruction and leave it in place.',
    },
    decisionChecklist: [
      'Could a new colleague choose correctly using only the tool names and descriptions?',
      'Does each description give input formats, outputs, examples, edge cases, and boundaries?',
      'Is one tool doing several jobs that deserve separate contracts?',
      'Does any keyword in the system prompt pull Claude toward the wrong tool?',
      'Is the proposed fix the smallest one that addresses the cause?',
    ],
  },
  '2.2': {
    explanation:
      'A tool error is information for the next decision. MCP marks an execution failure with isError: true in the tool result, where Claude can read it. JSON-RPC protocol errors are different: they report faults such as an unknown tool or a malformed request. Beyond the flag, return structured metadata: errorCategory, isRetryable, and a human-readable description. These fields are application conventions, not protocol requirements. Transient errors (timeouts, service unavailable) merit a retry. Validation errors need corrected input. Business errors (policy violations) carry retriable: false and a customer-friendly explanation to relay. Permission errors need different access. A uniform "Operation failed" hides all of this and causes wasted retries or premature surrender. Recover locally first: the subagent retries transient failures and propagates only what it cannot resolve, along with partial results and what was attempted. Finally, separate access failures, which need a retry decision, from valid empty results, where the query succeeded with no matches.',
    workedExample: {
      title: 'No records, or no answer?',
      scenario:
        'lookup_order returns an empty list both when a customer has no orders and when the order database is unreachable. During an outage, the agent tells forty customers that they have never ordered anything.',
      decision:
        'Return an empty success only when the query ran. For the outage, return isError: true with errorCategory "transient", isRetryable true, and a short description of the failed query.',
      why: 'The two situations require opposite actions. Only a distinct, structured failure lets the agent retry or explain the outage instead of stating a falsehood as fact.',
    },
    decisionChecklist: [
      'Does the failure set isError: true inside the tool result?',
      'Can the agent tell transient, validation, business, and permission errors apart?',
      'Is it explicit whether a retry can help?',
      'Does a business rejection include wording the agent can give to a customer?',
      'Is a successful search with no matches reported as success?',
    ],
  },
  '2.3': {
    explanation:
      'Two levers are easy to confuse: which tools an agent has, and whether it must call one. For the first, scope by role. Giving an agent too many tools (the guide contrasts 18 with 4-5) makes selection less reliable, and agents misuse tools outside their specialization, such as a synthesis agent running web searches. Replace generic tools with constrained ones, for example load_document, which validates document URLs, in place of fetch_url. Allow a scoped cross-role tool such as verify_fact for a frequent need, and route complex cases through the coordinator. For the second lever, tool_choice "auto" may answer in text, "any" guarantees some tool call, and {"type": "tool", "name": "..."} forces one named tool. Force extract_metadata first, then process later steps in follow-up turns under normal choice. Drift: Fable 5.2, Mythos 5.2, Opus 5.5, Sonnet 5.5, Fable 5.1 and Mythos 5.1, plus manual extended thinking on any model, return HTTP 400 for "any" and forced selection; Opus 5 and Haiku 5.5 still accept them.',
    workedExample: {
      title: 'Forced once, stuck forever',
      scenario:
        'A pipeline forces extract_metadata so that enrichment always has a document type. The setting stays in place on every turn, so Claude calls extract_metadata again and again and never reaches the enrichment tools.',
      decision:
        'Force the named tool on the first request only. Append its result, then switch to "auto" in the follow-up turns so that Claude can choose the enrichment tools.',
      why: 'Forced selection guarantees one call per request, not a sequence. The order comes from your code changing tool_choice between turns. Check model support before production use.',
    },
    decisionChecklist: [
      'Does each agent hold only the tools its role needs, roughly four or five?',
      'Could a generic tool be replaced by a narrower one that validates its input?',
      'Is a cross-role tool justified by frequency, with complex cases still sent to the coordinator?',
      'Is the required guarantee "some tool", "this tool first", or no guarantee at all?',
      'Does the production model accept "any" or forced selection (DRIFT-04)?',
    ],
  },
  '2.4': {
    explanation:
      'Integration is a series of placement decisions. Scope: project-level .mcp.json holds shared team servers and belongs in version control, while user-level ~/.claude.json holds personal or experimental servers. Both can be active together, and the guide states that tools from all configured servers are discovered at connection time and available simultaneously (Claude Code now defers loading by default). Credentials: reference them as ${GITHUB_TOKEN} so the configuration is committed and the secret is not. Build or adopt: choose an existing community server for a standard integration such as Jira, and reserve custom servers for team-specific workflows. Resources or tools: expose content catalogs, such as issue summaries, documentation hierarchies, or database schemas, as MCP resources, so agents see what exists without exploratory calls. Adoption: if Claude keeps preferring a built-in such as Grep over a more capable MCP tool, enhance the MCP description to explain its capabilities and outputs in detail.',
    workedExample: {
      title: 'The better tool nobody uses',
      scenario:
        'A team ships an MCP code-graph server that resolves callers across languages. Its description is "Searches code". Claude keeps using Grep and misses calls that cross language boundaries.',
      decision:
        'Rewrite the description to state what it resolves, the input it takes, the call graph it returns, and when it beats text search. Keep the server in project .mcp.json.',
      why: 'Claude had no way to know that the tool was more capable. Removing Grep or adding a prompt rule would treat the symptom and weaken searches for which Grep is right.',
    },
    decisionChecklist: [
      'Who needs this server: the team (.mcp.json) or only me (~/.claude.json)?',
      'Does every credential use ${VAR} expansion, with no secret committed?',
      'Does a community server already cover this standard integration?',
      'Is this a catalog to view (resource) or an action to take (tool)?',
      'Do MCP descriptions explain why to choose them over built-in tools?',
    ],
  },
  '2.5': {
    explanation:
      'Choose a built-in tool by what you already know. If you know text inside files, such as a function name, error message, or import statement, use Grep. If you know a path or name pattern, such as **/*.test.tsx, use Glob. Use Read and Write for full-file operations, Edit for a targeted change anchored on unique text, and Bash to run commands such as a test suite. When Edit fails because its text is not unique, Read the full file and Write it back. Build understanding incrementally: Grep for entry points, then Read to follow imports and trace flows. Reading everything upfront fills context before the question is located. Wrapper modules need an extra step. First identify every name the wrapper exports, then search for each name across the codebase, because callers may never mention the original function. Live drift: on macOS, Linux, and WSL, Claude Code searches through Bash by default.',
    workedExample: {
      title: 'Callers hidden behind a wrapper',
      scenario:
        'A developer must change formatMoney. Grep finds six direct uses, all safe. After release, twenty screens break, because they import displayPrice, which a wrapper module re-exports from formatMoney.',
      decision:
        'Grep for formatMoney, Read the wrapper to list every exported name that depends on it, Grep for each of those names, then Read only the matching callers.',
      why: 'Searching for the original name cannot find callers that use an alias. Listing the exports first makes the search complete without loading the whole repository.',
    },
    decisionChecklist: [
      'Do you know the contents (Grep) or the path pattern (Glob)?',
      'Is the Edit anchor unique? If not, Read the file and Write it back.',
      'Are you following imports outward from an entry point instead of reading everything?',
      'Could a wrapper or re-export hide callers under a different name?',
    ],
  },
};

// ---------------------------------------------------------------------------
// 2. Extra exam items (18)
// ---------------------------------------------------------------------------

export const DOMAIN_1_2_EXTRA_QUESTIONS: QuestionItem[] = [
  // ----- Task 1.2 -----------------------------------------------------------
  {
    id: 'q-exp-1-2-1',
    variant: 'standalone',
    taskId: '1.2',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'A maritime think tank runs a coordinator with port-data, weather, and synthesis subagents. To save round trips, an engineer gave both collectors a custom tool that posts findings directly to synthesis.',
    stem: 'Reports now sometimes mix retracted port figures with corrected ones. The coordinator log shows every delegation but not what synthesis received, and a weather failure reached synthesis as an ordinary message. Which change best restores reliable, traceable behavior?',
    decisiveConstraint:
      'Findings and errors are moving on a side channel that the coordinator can neither observe nor control.',
    options: [
      {
        id: 'A',
        text: 'Keep the direct channel and require each collector to copy its messages to a shared log for later review.',
        isCorrect: false,
        rationale:
          'A log records the problem after the fact but gives the coordinator no control over what synthesis receives.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'B',
        text: 'Instruct synthesis to discard any message that looks retracted or failed, and to prefer newer figures.',
        isCorrect: false,
        rationale:
          'Synthesis cannot reliably recognize retractions from wording, so a prompt rule still lets bad inputs through.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'C',
        text: 'Remove the direct channel, so findings and errors return to the coordinator, which briefs synthesis.',
        isCorrect: true,
        rationale:
          'Routing through the hub restores observability, consistent error handling, and control over which facts reach synthesis.',
      },
      {
        id: 'D',
        text: 'Add a message-broker subagent between collectors and synthesis that orders, filters, and forwards findings.',
        isCorrect: false,
        rationale:
          'A broker duplicates the role of the coordinator and adds another hop while the hub still cannot see the traffic.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    driftNote:
      'The design advice still holds. Live docs add that a subagent given the SendMessage tool can message other named agents; the guide teaches routing through the coordinator.',
    citations: [
      guide(
        '1.2',
        'Routing all subagent communication through the coordinator for observability, consistent error handling, and controlled information flow',
      ),
    ],
  },
  {
    id: 'q-exp-1-2-2',
    variant: 'standalone',
    taskId: '1.2',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'In a long chat, a historian tells the coordinator to exclude newspapers and to cover only 1890 to 1914. The coordinator then delegates with the prompt "Find sources on dock strikes, following the limits we agreed".',
    stem: 'The search subagent returns newspaper articles from the 1920s. Its system prompt is sound, its tools work, and the coordinator conversation clearly contains both limits. What is the most effective fix?',
    decisiveConstraint:
      'A subagent starts with isolated context, so limits that exist only in the coordinator conversation never reach it.',
    options: [
      {
        id: 'A',
        text: 'State the date range, newspaper exclusion, and research goal in each delegation prompt that it sends.',
        isCorrect: true,
        rationale:
          'The delegation prompt is how context reaches an isolated subagent, so explicit limits there resolve the cause.',
      },
      {
        id: 'B',
        text: 'Tell the subagent in its system prompt to review the earlier conversation before it searches.',
        isCorrect: false,
        rationale:
          'There is no earlier conversation in its context to review, so the instruction cannot be carried out.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'C',
        text: 'Have synthesis drop out-of-range sources and newspapers after the search results have arrived.',
        isCorrect: false,
        rationale:
          'Filtering later hides the symptom and wastes the search, which still never looks for suitable sources.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'D',
        text: 'Add a validator subagent that scores each source against the limits and re-runs weak searches.',
        isCorrect: false,
        rationale:
          'An extra agent adds cost and would lack the same limits unless they were passed to it explicitly as well.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    driftNote:
      'Ordinary subagents still start fresh. Live docs also describe a special fork subagent that inherits the parent conversation, which the guide does not cover.',
    citations: [
      guide('1.2', "they do not inherit the coordinator's conversation history automatically"),
      C.subagentPrompt,
    ],
  },
  {
    id: 'q-exp-1-2-3',
    variant: 'standalone',
    taskId: '1.2',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 2,
    scenarioBrief:
      'A grants office built a coordinator that always runs web search, document analysis, synthesis, and report generation in order. Half of its queries are single facts, such as a deadline on one known page.',
    stem: 'Single-fact answers take minutes. On broad topics, two search subagents are both told to "research the topic" and return mostly the same sources. Which TWO changes address these problems? (Select TWO.)',
    decisiveConstraint:
      'The pipeline ignores query complexity, and identical scopes make parallel subagents duplicate each other.',
    options: [
      {
        id: 'A',
        text: 'Raise the number of search subagents so that broad topics gain more sources and finish sooner.',
        isCorrect: false,
        rationale:
          'More subagents with the same undivided scope produce more duplicates, and simple queries stay slow.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'B',
        text: 'Have the coordinator assess each query and invoke only the subagents which that query requires.',
        isCorrect: true,
        rationale:
          'Dynamic selection lets a single-fact query skip the full pipeline while broad topics still get every stage.',
      },
      {
        id: 'C',
        text: 'Have synthesis remove repeated sources and tell each subagent to work quickly on simple queries.',
        isCorrect: false,
        rationale:
          'Deduplication and urgency act after the waste, leaving the unnecessary stages and shared scope untouched.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'D',
        text: 'Assign each search subagent a distinct subtopic or source type before they run on a broad query.',
        isCorrect: true,
        rationale:
          'Partitioned scope gives each subagent different ground to cover, which removes the duplicated searching.',
      },
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [
      guide(
        '1.2',
        'dynamically select which subagents to invoke rather than always routing through the full pipeline',
      ),
      C.scaleEffort,
    ],
  },

  // ----- Task 1.5 -----------------------------------------------------------
  {
    id: 'q-exp-1-5-1',
    variant: 'standalone',
    taskId: '1.5',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief:
      'A furniture retailer connects three vendor MCP servers that it cannot modify. Billing returns Unix timestamps, the carrier returns ISO 8601 with offsets, and the warehouse returns status codes such as 40 and 70.',
    stem: 'The agent often miscounts the 30-day return window and reads code 70 as "delivered" when it means "returned". A prompt section explaining every format reduced the errors but did not stop them. Which change best fixes this?',
    decisiveConstraint:
      'Results must reach the model in one consistent form every time, and the vendor servers cannot be changed.',
    options: [
      {
        id: 'A',
        text: 'Extend the prompt section with worked conversions for each vendor format and every known status code.',
        isCorrect: false,
        rationale:
          'More prompt guidance keeps conversion probabilistic, and that approach has already left residual errors.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'B',
        text: 'Add a PostToolUse hook that rewrites dates and status codes into one format before Claude reads them.',
        isCorrect: true,
        rationale:
          'PostToolUse transforms every result in code before the model processes it, so no conversion is left to judgment.',
      },
      {
        id: 'C',
        text: 'Add an outgoing-call hook that rewrites the arguments of each vendor request before it is transmitted.',
        isCorrect: false,
        rationale:
          'Outgoing interception acts on the request, while the inconsistent formats appear in what the tool returns.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'D',
        text: 'Route each tool result through a formatting subagent that interprets it and returns a short summary.',
        isCorrect: false,
        rationale:
          'A second model still converts probabilistically, adds latency, and may drop fields that the case needs.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [
      guide(
        '1.5',
        'Implementing PostToolUse hooks to normalize heterogeneous data formats (Unix timestamps, ISO 8601, numeric status codes) from different MCP tools before the agent processes them',
      ),
      C.hooksReplaceOutput,
    ],
  },
  {
    id: 'q-exp-1-5-2',
    variant: 'standalone',
    taskId: '1.5',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    selectCount: 2,
    scenarioBrief:
      'An airline support agent can call issue_voucher. Policy caps agent-issued vouchers at $250 per case, and larger amounts require a supervisor through escalate_to_human. Vouchers cannot be revoked once issued.',
    stem: 'The cap must hold on every call. In a pilot, a block that returned only "error" made the agent retry repeatedly and then promise the customer a voucher that did not exist. Which TWO design choices are needed? (Select TWO.)',
    decisiveConstraint:
      'An irreversible action must be stopped before execution, and a stopped call must lead Claude to a valid next step.',
    options: [
      {
        id: 'A',
        text: 'Intercept outgoing issue_voucher calls in a hook and deny any that would exceed the case limit.',
        isCorrect: true,
        rationale:
          'Intercepting before execution enforces the cap deterministically, which matters because vouchers cannot be revoked.',
      },
      {
        id: 'B',
        text: 'Inspect completed issue_voucher results in a PostToolUse hook and alert a supervisor to excess.',
        isCorrect: false,
        rationale:
          'PostToolUse runs after the irrevocable voucher exists, so it can report the breach but never prevent it.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'C',
        text: 'Return the denial with its policy reason and direct the agent to the escalate_to_human workflow.',
        isCorrect: true,
        rationale:
          'A reason and an alternative workflow give Claude a truthful next step instead of blind retries and false promises.',
      },
      {
        id: 'D',
        text: 'Suppress the denied call and return a success result so that the agent does not retry the action.',
        isCorrect: false,
        rationale:
          'A fabricated success hides the denial and leads Claude to confirm a voucher that was never issued.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    driftNote:
      'Guide v1.1 describes hooks that intercept outgoing tool calls without naming them. The live SDK name is PreToolUse.',
    citations: [
      guide(
        '1.5',
        'Implementing tool call interception hooks that block policy-violating actions (e.g., refunds exceeding $500) and redirect to alternative workflows (e.g., human escalation)',
      ),
      C.hooksCallSide,
    ],
  },
  {
    id: 'q-exp-1-5-3',
    variant: 'standalone',
    taskId: '1.5',
    domainId: 'agentic-architecture',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'A bank is building an internal engineering agent. Four working rules sit in its system prompt, and traces show that each one is missed in roughly 2% of runs. The platform team is considering hooks.',
    stem: 'The team can build and maintain only one blocking hook, and will leave the other three rules as prompt guidance. Which rule should become the hook?',
    decisiveConstraint:
      'The miss rates are equal, so the cost of a single miss decides which rule needs a guarantee.',
    options: [
      {
        id: 'A',
        text: 'Always start a code explanation with a two-sentence summary, so that engineers can skim long ones.',
        isCorrect: false,
        rationale:
          'A missed summary harms nobody, so prompt guidance is proportionate and a blocking hook is wasted effort.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'B',
        text: 'Choose the more readable of two valid refactorings, since the reviewers value clarity over brevity.',
        isCorrect: false,
        rationale:
          'Readability is a judgment that code cannot test deterministically, so it belongs in prompt criteria.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'C',
        text: 'Search for existing helpers before generating boilerplate, so that fewer duplicates are introduced.',
        isCorrect: false,
        rationale:
          'An occasional duplicate is caught cheaply in review, so probabilistic guidance is enough for this preference.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'D',
        text: 'Never run schema migrations against production, and use the change-request process for them instead.',
        isCorrect: true,
        rationale:
          'One unapproved production migration can be irreversible, so this rule needs a deterministic block before execution.',
      },
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [
      guide(
        '1.5',
        'Choosing hooks over prompt-based enforcement when business rules require guaranteed compliance',
      ),
    ],
  },

  // ----- Task 1.6 -----------------------------------------------------------
  {
    id: 'q-exp-1-6-1',
    variant: 'standalone',
    taskId: '1.6',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'A public-health institute has its document analysis agent code 26 interview transcripts against nine themes in one call. All of the transcripts fit comfortably within the context window.',
    stem: 'The first few transcripts receive detailed coding, later ones receive a line or two, and near-identical statements are coded differently in different transcripts. Which restructuring best addresses the cause?',
    decisiveConstraint:
      'Everything fits in context, so the uneven depth comes from divided attention and not from missing capacity.',
    options: [
      {
        id: 'A',
        text: 'Add a rule to the single call that every transcript must receive equally deep and consistent coding.',
        isCorrect: false,
        rationale:
          'An instruction to be thorough does not change how attention is spread across 26 documents in one call.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'B',
        text: 'Shuffle the transcript order, run the single call again, and keep the longer coding for each of them.',
        isCorrect: false,
        rationale:
          'Length is not a measure of quality, and every run still divides attention across the same 26 documents.',
        trapIfWrong: 'uncalibrated-proxy-or-metric',
      },
      {
        id: 'C',
        text: 'Summarize each of the transcripts in a paragraph first, then code all of the paragraphs in one call.',
        isCorrect: false,
        rationale:
          'Summaries discard the statements that must be coded, so consistency is bought by losing the evidence.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'D',
        text: 'Code each transcript in its own pass with one rubric, then run a separate cross-transcript pass.',
        isCorrect: true,
        rationale:
          'Focused passes give each document full attention, and the second pass reconciles coding across the whole set.',
      },
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [
      guide(
        '1.6',
        'Prompt chaining patterns that break reviews into sequential steps (e.g., analyze each file individually, then run a cross-file integration pass)',
      ),
      C.separateCalls,
    ],
  },
  {
    id: 'q-exp-1-6-2',
    variant: 'standalone',
    taskId: '1.6',
    domainId: 'agentic-architecture',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'A payroll company reviews each file of a change set in a separate pass with a shared checklist. Local findings are consistent and accurate. No other review step exists.',
    stem: 'A change altered an event payload from cents to whole currency units in the publisher. Each file looked correct alone, but two consumers still assumed cents and overpaid staff. What should be added to the review?',
    decisiveConstraint:
      'The defect exists only in the relationship between files, which no single-file pass is able to see.',
    options: [
      {
        id: 'A',
        text: 'A separate integration pass that traces data flow and contracts across the changed files and consumers.',
        isCorrect: true,
        rationale:
          'A dedicated cross-file pass examines the interfaces where this defect lives and keeps the accurate local passes.',
      },
      {
        id: 'B',
        text: 'A single combined pass that reads every file at once and replaces all of the individual file passes.',
        isCorrect: false,
        rationale:
          'Merging everything brings back attention dilution and gives up the consistent local findings already achieved.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'C',
        text: 'A line in each file prompt asking the reviewer to consider how other files might depend on this one.',
        isCorrect: false,
        rationale:
          'A pass that cannot see the consumers can only guess about them, however firmly the prompt asks it to.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'D',
        text: 'A confidence rating on each file review, with any file rated below eight sent for a second local pass.',
        isCorrect: false,
        rationale:
          'Each local review was correct and would rate itself highly, so this filter never selects the mismatch.',
        trapIfWrong: 'uncalibrated-proxy-or-metric',
      },
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [
      guide(
        '1.6',
        'Splitting large code reviews into per-file local analysis passes plus a separate cross-file integration pass to avoid attention dilution',
      ),
    ],
  },
  {
    id: 'q-exp-1-6-3',
    variant: 'standalone',
    taskId: '1.6',
    domainId: 'agentic-architecture',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 2,
    scenarioBrief:
      'A logistics firm wants two agent workflows. The first checks every new service for the same five launch requirements. The second finds why an undocumented legacy scheduler occasionally drops jobs.',
    stem: 'The launch check must behave the same way on each run. Nobody knows which components of the scheduler are involved. Which TWO design choices fit these workflows? (Select TWO.)',
    decisiveConstraint:
      'The steps of one workflow are fully known in advance, while in the other each finding decides what to examine next.',
    options: [
      {
        id: 'A',
        text: 'Build the launch check as a fixed prompt chain, with one focused step for each of the requirements.',
        isCorrect: true,
        rationale:
          'Known, repeatable steps suit a fixed sequential pipeline, which gives the same predictable behavior on each run.',
      },
      {
        id: 'B',
        text: 'Build both as adaptive investigations, so that each workflow is free to plan its own steps every time.',
        isCorrect: false,
        rationale:
          'Adaptive planning adds cost and variability to a launch check whose five steps are already settled.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'C',
        text: 'Map the scheduler first, rank its likely areas, and revise the plan as each dependency is found.',
        isCorrect: true,
        rationale:
          'Open-ended investigation needs subtasks generated from evidence, starting with structure and high-impact areas.',
      },
      {
        id: 'D',
        text: 'Write a detailed ten-step scheduler procedure in advance, and hold the agent to that exact order.',
        isCorrect: false,
        rationale:
          'A fixed procedure commits to steps before any evidence exists and cannot follow what the agent discovers.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [
      guide(
        '1.6',
        'prompt chaining for predictable multi-aspect reviews, dynamic decomposition for open-ended investigation tasks',
      ),
      C.promptChaining,
    ],
  },

  // ----- Task 2.1 -----------------------------------------------------------
  {
    id: 'q-exp-2-1-1',
    variant: 'standalone',
    taskId: '2.1',
    domainId: 'tool-design-mcp',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 2,
    scenarioBrief:
      'An engineering agent has get_deploy_history ("Gets deployment info") and get_release_notes ("Gets release info"). Its system prompt says: "Whenever the user mentions a release, use get_release_notes."',
    stem: 'Asked "which release reached staging last night?", the agent calls get_release_notes, which has no environment data. Other deployment questions also go to either tool unpredictably. Which TWO changes address the causes? (Select TWO.)',
    decisiveConstraint:
      'Thin descriptions give no basis for choosing, and a keyword rule in the system prompt overrides the choice anyway.',
    options: [
      {
        id: 'A',
        text: 'Rewrite both descriptions with purpose, inputs, outputs, example queries, and when to use the other.',
        isCorrect: true,
        rationale:
          'Descriptions are the primary selection interface, so clear purposes and boundaries remove the unpredictable choice.',
      },
      {
        id: 'B',
        text: 'Add a keyword classifier before each turn that detects the topic and exposes only one of the tools.',
        isCorrect: false,
        rationale:
          'A classifier repeats the same keyword mistake in a new component before the cheap causes have been corrected.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'C',
        text: 'Add a system prompt line that tells the agent to think carefully before selecting between the tools.',
        isCorrect: false,
        rationale:
          'Care cannot separate two vague descriptions, and the conflicting keyword instruction remains in force.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'D',
        text: 'Remove the system prompt rule that ties the word "release" to get_release_notes in every request.',
        isCorrect: true,
        rationale:
          'A keyword-sensitive instruction creates an unintended association that can override even a good description.',
      },
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [
      guide(
        '2.1',
        'Reviewing system prompts for keyword-sensitive instructions that might override well-written tool descriptions',
      ),
      C.toolDescriptions,
    ],
  },
  {
    id: 'q-exp-2-1-2',
    variant: 'standalone',
    taskId: '2.1',
    domainId: 'tool-design-mcp',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief:
      'A telecom support agent has one MCP tool, handle_account(text), which can summarize an account, pull itemized charges, or check a customer claim against call records. The server guesses which from the free text.',
    stem: 'Summaries come back when charges were needed, and claim checks return prose with no verdict. The description has already been expanded twice, but the three jobs need different inputs and return different shapes. What should the team do?',
    decisiveConstraint:
      'Three jobs with different inputs and outputs share one tool, so no description can give it a single clear contract.',
    options: [
      {
        id: 'A',
        text: 'Expand the description a third time, with a longer list of sample phrases for each of the three jobs.',
        isCorrect: false,
        rationale:
          'Two rewrites have shown that wording cannot give one free-text tool three different input and output contracts.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'B',
        text: 'Keep the tool and instruct the agent to repeat the call until the result has the shape it expected.',
        isCorrect: false,
        rationale:
          'Retrying an ambiguous request is neither reliable nor cheap, and it leaves the interface unchanged.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'C',
        text: 'Put a planning subagent in front of the tool to rewrite each request in clearer text before it is sent.',
        isCorrect: false,
        rationale:
          'Another agent adds latency and still depends on the server guessing the intended job from free text.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'D',
        text: 'Split it into summarize_account, list_charges, and verify_claim, each with its own inputs and outputs.',
        isCorrect: true,
        rationale:
          'Purpose-specific tools with defined contracts make both the selection and the returned shape unambiguous.',
      },
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    driftNote:
      'Emphasis differs: live docs also advise consolidating closely related operations. The guide answer for a generic tool that hides several jobs is to split it.',
    citations: [
      guide('2.1', 'Splitting generic tools into purpose-specific tools with defined input/output contracts'),
      C.overlappingTools,
    ],
  },
  {
    id: 'q-exp-2-1-3',
    variant: 'standalone',
    taskId: '2.1',
    domainId: 'tool-design-mcp',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'A research subagent calls search_filings, described as "Searches company filings". It accepts parameters named company and period. The backend needs a six-digit registry number and a quarter such as 2025-Q3.',
    stem: 'A third of the calls fail validation because Claude sends trading names and phrases such as "last summer". It also calls the tool for private companies, which the registry does not hold. Which first step best fixes the cause?',
    decisiveConstraint:
      'Nothing in the tool interface tells Claude the required formats or the limits of what the tool covers.',
    options: [
      {
        id: 'A',
        text: 'Treat each rejected call as a search with no matches, and report to the coordinator that no filings exist.',
        isCorrect: false,
        rationale:
          'An empty list disguises a rejected request as a finding of no filings and leaves the interface unclear.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'B',
        text: 'Document both required formats with an example, and state that the registry excludes private firms.',
        isCorrect: true,
        rationale:
          'Explicit input formats, an example, and a coverage boundary give Claude what it needs to call the tool correctly.',
      },
      {
        id: 'C',
        text: 'Add a resolver subagent that converts every company name and time phrase before each tool call is made.',
        isCorrect: false,
        rationale:
          'A new agent is disproportionate when the required formats have never been stated in the tool itself.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'D',
        text: 'Force search_filings with tool_choice on every turn, so that the subagent has to keep using the tool.',
        isCorrect: false,
        rationale:
          'Forcing the call controls whether the tool runs, not whether its arguments are valid or its coverage fits.',
        trapIfWrong: 'convention-or-drift-confusion',
      },
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [
      guide(
        '2.1',
        'The importance of including input formats, example queries, edge cases, and boundary explanations in tool descriptions',
      ),
      C.namedInputs,
    ],
  },

  // ----- Task 2.3 -----------------------------------------------------------
  {
    id: 'q-exp-2-3-1',
    variant: 'standalone',
    taskId: '2.3',
    domainId: 'tool-design-mcp',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'A market research system gives all four subagents the same 17 tools for convenience. The report generator needs only a template loader, a chart renderer, a citation formatter, and a file writer.',
    stem: 'The report generator frequently runs its own web searches, adds unvetted claims, and picks the wrong one of several similar file tools. Its instructions already describe its role clearly. Which change best fixes this?',
    decisiveConstraint:
      'The agent holds many tools outside its role, which invites misuse and makes every selection harder.',
    options: [
      {
        id: 'A',
        text: 'Add a rule to its system prompt that forbids web searches and lists the four tools it should prefer.',
        isCorrect: false,
        rationale:
          'The role is already stated clearly, and a prompt rule leaves 13 distracting tools available to misuse.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'B',
        text: 'Add a reviewer subagent that inspects each report and strips the claims that came from web searches.',
        isCorrect: false,
        rationale:
          'Cleaning up afterwards adds a stage while the cause, an overly broad tool set, keeps producing errors.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'C',
        text: 'Restrict its AgentDefinition to those four tools, so that research stays with the research subagents.',
        isCorrect: true,
        rationale:
          'Role-scoped access removes cross-specialization misuse and reduces the selection problem to a handful of tools.',
      },
      {
        id: 'D',
        text: 'Set tool_choice to "any" for the report generator, so that it has to select a tool on every single turn.',
        isCorrect: false,
        rationale:
          'Requiring some call does not narrow the options, so all 17 tools remain open to the same misuse.',
        trapIfWrong: 'convention-or-drift-confusion',
      },
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'guide-only',
    driftNote:
      'The "18 instead of 4-5" figures come from Guide v1.1 as an illustration. Anthropic research supports the principle without fixing a number.',
    citations: [
      guide(
        '2.3',
        "Restricting each subagent's tool set to those relevant to its role, preventing cross-specialization misuse",
      ),
      C.tooManyTools,
    ],
  },
  {
    id: 'q-exp-2-3-2',
    variant: 'standalone',
    taskId: '2.3',
    domainId: 'tool-design-mcp',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief:
      'An insurer runs an intake step on each inbound message. Claude must record it with one of three tools: file_claim_report, file_billing_dispute, or file_policy_question. The right one depends on the message.',
    stem: 'Under the default setting, about 4% of messages get a polite text reply and no record, and downstream systems lose the case. Per Guide v1.1, which setting guarantees a filing tool call while leaving the choice of tool to Claude?',
    decisiveConstraint:
      'Some tool must be called on every message, but which of the three is correct varies with the content.',
    options: [
      {
        id: 'A',
        text: 'Set tool_choice to "any", so that Claude must call a tool but still chooses which of the three to use.',
        isCorrect: true,
        rationale:
          'Per the guide, "any" guarantees a tool call instead of conversational text and leaves the selection to the model.',
      },
      {
        id: 'B',
        text: 'Keep tool_choice at "auto", and state in bold that the agent must always finish with a filing tool call.',
        isCorrect: false,
        rationale:
          'Under "auto" the model may still return text, so emphasis in the prompt lowers the miss rate without removing it.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'C',
        text: 'Force {"type": "tool", "name": "file_claim_report"}, since claims are the most common kind of message.',
        isCorrect: false,
        rationale:
          'Forced selection would file billing disputes and policy questions as claims, so the records would be wrong.',
        trapIfWrong: 'convention-or-drift-confusion',
      },
      {
        id: 'D',
        text: 'Treat each text-only reply as a valid outcome, and store it as a policy question with blank case fields.',
        isCorrect: false,
        rationale:
          'Storing a missed call as a policy question hides the failure and fabricates a category for the message.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'drift',
    driftNote:
      'DRIFT-04: answer "any" on the exam. Fable 5.2, Mythos 5.2, Opus 5.5, Sonnet 5.5, Fable 5.1 and Mythos 5.1 (and any model with manual extended thinking) return HTTP 400 for "any" and forced selection, while Opus 5 and Haiku 5.5 still accept them. Check model support before using it in production.',
    citations: [
      guide(
        '2.3',
        'Setting tool_choice: "any" to guarantee the model calls a tool rather than returning conversational text',
      ),
      C.toolChoiceAny,
      C.forced400,
    ],
  },
  {
    id: 'q-exp-2-3-3',
    variant: 'standalone',
    taskId: '2.3',
    domainId: 'tool-design-mcp',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'A developer portal agent answers questions about internal services. read_service_manifest must run first, because its output decides which of five analysis tools apply. After that, Claude should choose freely.',
    stem: 'With tool_choice "any", Claude sometimes begins with an analysis tool and draws conclusions from the wrong service version. Per Guide v1.1, how should the requests be configured?',
    decisiveConstraint:
      'One specific tool must be called first, and the later steps must remain the choice of the model.',
    options: [
      {
        id: 'A',
        text: 'Keep "any" on every turn, and place read_service_manifest first in the list of tools that are supplied.',
        isCorrect: false,
        rationale:
          'List order carries no guarantee, and "any" ensures only that some tool is called, not which one comes first.',
        trapIfWrong: 'convention-or-drift-confusion',
      },
      {
        id: 'B',
        text: 'Force read_service_manifest on the first request, append the result, and use "auto" for later turns.',
        isCorrect: true,
        rationale:
          'Named forced selection guarantees the first call, and relaxing it afterwards lets Claude choose the analysis tools.',
      },
      {
        id: 'C',
        text: 'Force read_service_manifest on every request in the run, so the manifest is always the latest version.',
        isCorrect: false,
        rationale:
          'With selection forced on each turn, Claude can call only the manifest tool and never reaches any analysis.',
        trapIfWrong: 'convention-or-drift-confusion',
      },
      {
        id: 'D',
        text: 'Use "auto" on every turn, and explain in the system prompt that the manifest must be read before analysis.',
        isCorrect: false,
        rationale:
          'A prompt instruction about ordering is probabilistic, so some runs will still begin with an analysis tool.',
        trapIfWrong: 'prompt-as-guarantee',
      },
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'drift',
    driftNote:
      'DRIFT-04: forced selection is the exam answer. The models named in DRIFT-04 (and any model with manual extended thinking) reject it with HTTP 400. There, call the manifest tool from your own code first, or gate the analysis tools until it has run.',
    citations: [
      guide(
        '2.3',
        'Using tool_choice forced selection to ensure a specific tool is called first (e.g., forcing extract_metadata before enrichment tools), then processing subsequent steps in follow-up turns',
      ),
      C.forced400,
    ],
  },

  // ----- Reinforcing items: 1.1, 1.3, 1.7 -----------------------------------
  {
    id: 'q-exp-1-1-1',
    variant: 'standalone',
    taskId: '1.1',
    domainId: 'agentic-architecture',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief:
      'A streaming-hardware company hard-coded its support agent: every conversation calls get_customer, lookup_order, check_warranty, and check_shipping in that order, then asks Claude to write a reply from all four results.',
    stem: 'A password question triggers four lookups. A shipping case needs a second order lookup after a result arrives, and the script cannot make one. No step involves money or compliance. Which redesign fits best?',
    decisiveConstraint:
      'The useful next step depends on the request and on earlier results, and no step here requires enforced ordering.',
    options: [
      {
        id: 'A',
        text: 'Add a decision tree to the script, with one branch for every request type that appears in past tickets.',
        isCorrect: false,
        rationale:
          'A larger tree is still pre-configured, so it cannot react to new requests or to results that arrive mid-case.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'B',
        text: 'Keep the script, then tell Claude in the reply prompt to ignore whichever of the results are irrelevant.',
        isCorrect: false,
        rationale:
          'Ignoring results leaves the wasted calls in place and still gives Claude no way to request another lookup.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'C',
        text: 'Let Claude choose tools in a loop that appends each result and runs while stop_reason is "tool_use".',
        isCorrect: true,
        rationale:
          'Model-driven selection calls only what the request needs and can act on new results until "end_turn".',
      },
      {
        id: 'D',
        text: 'Let Claude choose tools in a loop that sends only the newest result and stops at the first text block.',
        isCorrect: false,
        rationale:
          'Dropping earlier results loses the facts Claude needs, and a text block can accompany a pending tool request.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
    ],
    primaryTrap: 'over-engineering-hook-overkill',
    driftStatus: 'aligned',
    citations: [
      guide(
        '1.1',
        'The distinction between model-driven decision-making (Claude reasons about which tool to call next based on context) and pre-configured decision trees or tool sequences',
      ),
      C.loopShape,
    ],
  },
  {
    id: 'q-exp-1-3-1',
    variant: 'standalone',
    taskId: '1.3',
    domainId: 'agentic-architecture',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'An energy consultancy has web and document subagents that return flowing prose. The coordinator condenses both into one paragraph and passes that paragraph to the synthesis subagent as its prompt.',
    stem: 'Final reports read well, but a fifth of their claims carry the wrong source or none. Audits show that the subagents did find correct pages and URLs. Which change best preserves attribution?',
    decisiveConstraint:
      'Sources are known at collection but are merged away before synthesis, which sees only what its prompt contains.',
    options: [
      {
        id: 'A',
        text: 'Instruct synthesis to cite a source for each claim and to leave out any claim that it cannot attribute.',
        isCorrect: false,
        rationale:
          'Synthesis cannot cite sources missing from its prompt, so the rule only removes claims that were well supported.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'B',
        text: 'Let synthesis search the web for a suitable source for each claim that arrives without any attribution.',
        isCorrect: false,
        rationale:
          'Searching again after the fact may attach a different source and gives synthesis a role outside its specialty.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'C',
        text: 'Have the coordinator append one combined list of all source URLs to the end of the condensed paragraph.',
        isCorrect: false,
        rationale:
          'A pooled list restores the URLs but not which claim each one supports, so attribution is still guesswork.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'D',
        text: 'Pass complete structured findings, with content apart from its URL, document name, and page number.',
        isCorrect: true,
        rationale:
          'Structured records carry each claim together with its own metadata through the only channel synthesis can see.',
      },
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [
      guide(
        '1.3',
        'Using structured data formats to separate content from metadata (source URLs, document names, page numbers) when passing context between agents to preserve attribution',
      ),
      C.delegateBrief,
    ],
  },
  {
    id: 'q-exp-1-7-1',
    variant: 'standalone',
    taskId: '1.7',
    domainId: 'agentic-architecture',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'Two weeks ago an engineer named a session "tariff-engine" after it read 48 source files. The module has since been restructured: most of those files were split, renamed, or deleted. The documented pricing rules are unchanged.',
    stem: 'The engineer wants to continue the investigation today with reliable conclusions about the current code, and without losing what was learned about the pricing rules. Which approach is best?',
    decisiveConstraint:
      'Nearly all stored tool results are stale, while a small set of conclusions remains valid and worth carrying over.',
    options: [
      {
        id: 'A',
        text: 'Run --resume tariff-engine and ask Claude to keep in mind that parts of the module may have changed since.',
        isCorrect: false,
        rationale:
          'A vague warning leaves 48 outdated file reads in context, where they compete with what the code says now.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'B',
        text: 'Start a new session seeded with a structured summary of the pricing rules, then read the current files.',
        isCorrect: true,
        rationale:
          'A fresh start with injected conclusions keeps what is still true and discards the stale tool results.',
      },
      {
        id: 'C',
        text: 'Use fork_session to branch from tariff-engine, so the investigation continues in an independent copy.',
        isCorrect: false,
        rationale:
          'A fork starts with a copy of the same history, so every stale file read comes along into the new branch.',
        trapIfWrong: 'convention-or-drift-confusion',
      },
      {
        id: 'D',
        text: 'Start an empty session and re-explore the whole repository, since nothing from the old one can be used.',
        isCorrect: false,
        rationale:
          'The pricing conclusions are still valid, so discarding them repeats finished work for no gain in reliability.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'aligned',
    citations: [
      guide(
        '1.7',
        'Choosing between session resumption (when prior context is mostly valid) and starting fresh with injected summaries (when prior tool results are stale)',
      ),
      guide(
        '1.7',
        'starting a new session with a structured summary is more reliable than resuming with stale tool results',
      ),
    ],
  },
];

// ---------------------------------------------------------------------------
// 3. Scenario playbooks (Scenarios 1, 3 and 4)
// ---------------------------------------------------------------------------

export const SCENARIO_PLAYBOOKS_1_3_4: ScenarioPlaybook[] = [
  {
    scenarioId: 'customer-support-agent',
    overview:
      'You are building a support agent with the Claude Agent SDK that handles returns, billing disputes, and account issues through custom MCP tools. Requests are ambiguous and often contain several concerns. The target is 80% or better first-contact resolution, while money and identity rules hold on every call and the right cases reach a human.',
    architecturePattern:
      'One model-driven agent loop controlled by stop_reason. Claude chooses tools freely, code enforces the few rules that must never fail, PostToolUse normalizes what tools return, and a case-facts block carries exact IDs, amounts, and dates. Escalation is a structured handoff that a human can act on without the transcript.',
    keyToolsAndFiles: [
      'get_customer: returns the verified customer ID that gates later financial tools',
      'lookup_order: order details, trimmed to relevant fields before they enter history',
      'process_refund: blocked until verification passes and while above the policy cap',
      'escalate_to_human: carries customer ID, root cause, amount, and recommended action',
      'Outgoing-call hook (live name PreToolUse): denies violations and redirects the agent',
      'PostToolUse hook: one format for dates and status codes from every backend',
      'Case-facts block: exact amounts, dates, and order IDs outside summarized history',
    ],
    typicalFailureModes: [
      'A mandatory identity or refund rule lives only in the prompt and is skipped on some calls.',
      'Two tools with one-line descriptions are confused, and a router is proposed before better descriptions.',
      'Escalation depends on sentiment or self-rated confidence instead of explicit triggers.',
      'A timeout is returned as an empty result, so the agent states that no order exists.',
      'A multi-concern message is partly resolved, or handed off with a note that cannot stand alone.',
    ],
    primaryTaskIds: ['1.1', '1.4', '1.5', '2.1', '2.2', '2.3', '5.1', '5.2'],
    examLens:
      'Ask what one miss costs. Money, identity, or compliance points to code that blocks the call before execution. A preference or an unclear boundary points to better descriptions, explicit criteria, or examples first. Reject answers that measure mood, trust self-rated confidence, or add a classifier before the simple fix.',
  },
  {
    scenarioId: 'multi-agent-research',
    overview:
      'You are building a research system in which a coordinator delegates to subagents that search the web, analyze documents, synthesize findings, and generate reports. Output must be comprehensive and cited. Most exam difficulty lies in what crosses the boundaries between agents: scope, context, errors, and attribution.',
    architecturePattern:
      'Hub and spoke. The coordinator chooses subagents to fit the query, partitions scope, spawns independent work in one response, and receives every result and error. Each subagent has a role-scoped tool set and explicit context. The coordinator evaluates the synthesis for gaps and re-delegates until coverage is sufficient.',
    keyToolsAndFiles: [
      'Task tool in the coordinator allowedTools (exam answer; live docs name it "Agent")',
      'AgentDefinition: description, system prompt, and tool restrictions for each role',
      'Delegation prompt: goal, scope limits, quality criteria, and complete prior findings',
      'Finding record: claim, excerpt, source URL, document name, page, and publication date',
      'Structured error: failure type, attempted query, partial results, and alternatives',
      'verify_fact: a narrow cross-role tool for frequent simple checks during synthesis',
      'MCP resources: a catalog of available documents that avoids exploratory searches',
    ],
    typicalFailureModes: [
      'Decomposition is too narrow, so every subagent succeeds and whole areas are still missing.',
      'A delegation refers to earlier conversation that the isolated subagent has never seen.',
      'Findings are condensed into prose, and the link between each claim and its source is lost.',
      'A failed search is passed on as an empty success, or one failure ends the entire run.',
      'Every subagent has every tool, so synthesis starts searching and adds unvetted claims.',
    ],
    primaryTaskIds: ['1.2', '1.3', '2.1', '2.2', '2.3', '2.4', '5.3', '5.6'],
    examLens:
      'Find the boundary where information went missing, then fix it there. If each worker met its brief, examine what the coordinator assigned. If a worker lacked a fact, examine its prompt. Prefer structured records and structured errors that travel through the hub over side channels, broader tool access, or later clean-up.',
  },
  {
    scenarioId: 'developer-productivity-tooling',
    overview:
      'You are building developer productivity tools with the Claude Agent SDK. The agent helps engineers explore unfamiliar codebases, understand legacy systems, generate boilerplate, and automate repetitive tasks, using built-in tools and MCP servers. Shared configuration has to work for everyone who clones the repository.',
    architecturePattern:
      'Incremental exploration with scoped tooling. Search locates entry points, Read follows imports, and subagents absorb verbose discovery. Team servers and skills live in the repository while personal ones stay in user scope. Open-ended work uses an adaptive plan, known work uses a fixed chain, and sessions are resumed, forked, or restarted according to how valid their context still is.',
    keyToolsAndFiles: [
      'Grep for file contents, Glob for paths, Read and Write for whole files',
      'Edit with a unique anchor, falling back to Read plus Write',
      '.mcp.json: shared servers in version control with ${ENV_VAR} credentials',
      '~/.claude.json: personal and experimental MCP servers',
      'MCP resources: issue summaries, documentation hierarchies, and database schemas',
      '.claude/skills/ and .claude/commands/: shared on-demand team workflows',
      '--resume <session-name> and fork_session: continue or branch an investigation',
    ],
    typicalFailureModes: [
      'Whole directories are read upfront, so context fills before the entry point is found.',
      'Claude prefers Grep over a more capable MCP tool whose description says almost nothing.',
      'A team server sits in user scope, or a token is committed in the shared configuration.',
      'A session is resumed after a major rewrite and reasons from file contents that no longer exist.',
      'A custom server or a fixed pipeline is built where a community server or an adaptive plan fits.',
    ],
    primaryTaskIds: ['1.6', '1.7', '2.1', '2.4', '2.5', '3.2', '3.4', '5.4'],
    examLens:
      'Decide three things in order: what you already know (contents, path, or neither), who needs the configuration (team or one person), and how much stored context is still true. Choose the smallest mechanism that fits, and be wary of answers that load everything, build custom infrastructure, or trust a stale session.',
  },
];
