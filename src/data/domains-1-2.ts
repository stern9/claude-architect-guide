import type { Citation, FlipPair, TaskBrief } from '../types/content';

/**
 * Domain 1 (Agentic Architecture & Orchestration) and
 * Domain 2 (Tool Design & MCP Integration) study content.
 *
 * Scenarios are original and synthetic. Every citation excerpt is quoted from the
 * cited page (Markdown formatting removed), checked on VERIFIED_AT.
 */

const VERIFIED_AT = '2026-11-29';

const GUIDE_URL =
  'https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf';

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

function research(title: string, url: string, anchor: string, excerpt: string): Citation {
  return { title, url, anchor, excerpt, authority: 'anthropic-research', verifiedAt: VERIFIED_AT };
}

const lines = (...rows: string[]): string => rows.join('\n');

// ---------------------------------------------------------------------------
// Task briefs
// ---------------------------------------------------------------------------

export const DOMAIN_1_2_BRIEFS: TaskBrief[] = [
  {
    id: '1.1',
    domainId: 'agentic-architecture',
    title: 'Design and implement agentic loops for autonomous task execution',
    oneLineRule:
      'Let stop_reason drive the loop: run tools on "tool_use", finish on "end_turn". Never infer completion from prose or a turn count.',
    mentalModel:
      'Claude asks for a tool, your code runs it, you append the result, and Claude decides what comes next. The structured stop_reason tells you whose move it is. The loop breaks when code guesses instead: a reply can contain text and a tool request together, so reading the text exits early, and an end_turn phrased unexpectedly loops forever.',
    keyMechanics: [
      'Continue while stop_reason is "tool_use"; terminate when it is "end_turn".',
      'Append the assistant turn and every matching tool result to history, or Claude cannot reason about what it just learned.',
      'Next steps are model-driven: Claude picks the tool from context instead of following a pre-configured decision tree.',
      'An iteration cap is a safety circuit breaker, not the primary stop. Report a tripped cap as incomplete, never as done.',
      'Live API detail: other values such as "max_tokens" and "refusal" also exit the loop and need their own handling.',
    ],
    antiPatterns: [
      {
        temptingChoice: 'End the loop when the reply says "done" or "resolved".',
        whyItFails:
          'Wording is not a control signal, and text can arrive in the same response as a pending tool request.',
        trap: 'uncalibrated-proxy-or-metric',
      },
      {
        temptingChoice: 'Set a low fixed turn limit as the normal way to finish.',
        whyItFails:
          'A long but valid tool chain is cut off midway, and the partial work looks like a finished answer.',
        trap: 'uncalibrated-proxy-or-metric',
      },
      {
        temptingChoice: 'Send Claude only the latest tool result each turn.',
        whyItFails:
          'Without the accumulated history, Claude repeats calls and loses facts that earlier steps established.',
        trap: 'silent-suppression-context-loss',
      },
    ],
    codeSnippet: {
      label: 'Loop keyed on stop_reason',
      code: lines(
        'r = ask(messages)',
        'while r.stop_reason == "tool_use":',
        '    results = run_tools(r.content)',
        '    messages += [assistant(r), user(results)]',
        '    r = ask(messages)',
        'if r.stop_reason != "end_turn":',
        '    handle_incomplete(r)',
      ),
    },
    driftStatus: 'aligned',
    citations: [
      guide('1.1', 'continues when stop_reason is "tool_use" and terminates when stop_reason is "end_turn"'),
      live(
        'How tool use works',
        'https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works',
        '#the-agentic-loop-client-tools',
        'The canonical shape is a while loop keyed on stop_reason',
      ),
    ],
  },
  {
    id: '1.2',
    domainId: 'agentic-architecture',
    title: 'Orchestrate multi-agent systems with coordinator-subagent patterns',
    oneLineRule:
      'Route everything through one coordinator that picks only the subagents a query needs. When coverage has gaps, inspect its decomposition first.',
    mentalModel:
      'Think hub and spoke. The coordinator decomposes, delegates, aggregates, and re-delegates until coverage is sufficient. Subagents work in isolated context and report back only to the hub. It breaks when the split is too narrow: every subagent succeeds at its assignment, yet the report misses whole areas nobody was assigned.',
    keyMechanics: [
      'The coordinator owns all inter-subagent communication, error handling, and information routing, which keeps the system observable.',
      'Subagents have isolated context and do not inherit the coordinator conversation history.',
      'Select subagents dynamically by query complexity instead of running the full pipeline every time.',
      'Partition scope by subtopic or source type so subagents do not duplicate work.',
      'Iterate: evaluate the synthesis for gaps, re-delegate targeted queries, then synthesize again.',
    ],
    antiPatterns: [
      {
        temptingChoice: 'Let subagents message each other to save round trips.',
        whyItFails:
          'Side channels bypass the hub, so errors are handled inconsistently and no one can trace how facts moved.',
        trap: 'wrong-layer-or-scope',
      },
      {
        temptingChoice: 'Run every specialist on every query for completeness.',
        whyItFails:
          'Simple lookups pay for the full pipeline, adding latency and noise without improving the answer.',
        trap: 'over-engineering-hook-overkill',
      },
      {
        temptingChoice: 'Fix missing topics by rewriting the search subagent prompt.',
        whyItFails:
          'If the coordinator never assigned the topic, a better searcher still never looks for it.',
        trap: 'wrong-layer-or-scope',
      },
    ],
    driftStatus: 'aligned',
    citations: [
      guide(
        '1.2',
        'Routing all subagent communication through the coordinator for observability, consistent error handling, and controlled information flow',
      ),
      research(
        'How we built our multi-agent research system',
        'https://www.anthropic.com/research/multi-agent-research-system',
        'Teach the orchestrator how to delegate',
        'Without detailed task descriptions, agents duplicate work, leave gaps, or fail to find necessary information.',
      ),
    ],
  },
  {
    id: '1.3',
    domainId: 'agentic-architecture',
    title: 'Configure subagent invocation, context passing, and spawning',
    oneLineRule:
      'Allow "Task", put every needed finding in the subagent prompt, and emit independent Task calls together in one response.',
    mentalModel:
      'A subagent is a fresh worker who sees only its own definition and the brief you hand over. Spawning needs the Task tool; knowledge needs explicit passing; parallelism needs several calls in one coordinator response. It breaks when you assume shared memory: the synthesizer invents or drops facts because the findings never reached it.',
    keyMechanics: [
      'The coordinator spawns subagents with the Task tool, so allowedTools must include "Task" (exam answer).',
      'AgentDefinition sets each subagent type: description, system prompt, and tool restrictions.',
      'Pass complete prior findings in the prompt. Nothing is inherited, and memory is not shared between invocations.',
      'Separate content from metadata (source URL, document name, page number) so attribution survives the handoff.',
      'Parallel means multiple Task calls in a single response. Coordinator prompts state goals and quality criteria, not step-by-step procedure.',
      'Fork-based session management (fork_session) branches divergent approaches from a shared baseline; the branches then run independently.',
    ],
    antiPatterns: [
      {
        temptingChoice: 'Tell the synthesizer to use the findings gathered above.',
        whyItFails:
          'Its context starts fresh, so there is no "above" and it must guess or ask for material it never received.',
        trap: 'silent-suppression-context-loss',
      },
      {
        temptingChoice: 'Spawn independent subagents one per turn to keep order.',
        whyItFails:
          'Independent work becomes serial for no benefit; emitting the calls together runs them concurrently.',
        trap: 'wrong-layer-or-scope',
      },
      {
        temptingChoice: 'Prompt "you must delegate" while leaving out Task.',
        whyItFails:
          'Instructions cannot supply a missing capability; the spawning tool itself has to be allowed.',
        trap: 'prompt-as-guarantee',
      },
    ],
    codeSnippet: {
      label: 'Coordinator options (Guide v1.1)',
      code: lines(
        'options = ClaudeAgentOptions(',
        '    allowed_tools=["Task", "Read"],',
        '    agents={',
        '        "web": web_agent,',
        '        "docs": docs_agent,',
        '    },',
        ')  # live docs: "Agent"',
      ),
    },
    driftStatus: 'drift',
    driftNote:
      'DRIFT-01: answer "Task" on the exam. Live docs renamed the tool "Agent" and keep "Task" as an alias. The live SDK also treats allowedTools as an auto-approve list, while the guide treats "Task" there as required for spawning.',
    citations: [
      guide('1.3', 'allowedTools must include "Task" for a coordinator to invoke subagents'),
      live(
        'Subagents in the SDK',
        'https://code.claude.com/docs/en/agent-sdk/subagents',
        '#what-subagents-inherit',
        "The only content you pass from parent to subagent is the Agent tool's prompt string",
      ),
    ],
  },
  {
    id: '1.4',
    domainId: 'agentic-architecture',
    title: 'Implement multi-step workflows with enforcement and handoff patterns',
    oneLineRule:
      'If skipping a step could cost money or break compliance, block the next tool in code. If variation is harmless, a clear prompt is enough.',
    mentalModel:
      'Prompts shape behavior; code gates it. Prompt instructions alone have a non-zero failure rate, so ask what one miss costs. When the cost is high, a prerequisite gate keeps the downstream tool blocked until the earlier result exists. It breaks in both directions: prompting a financial rule, or building gates around style preferences.',
    keyMechanics: [
      'Prompt instructions alone have a non-zero failure rate, so deterministic compliance needs hooks or prerequisite gates.',
      'Gate on state: block process_refund until get_customer has returned a verified customer ID.',
      'Split multi-concern requests into distinct items, investigate in parallel with shared context, then give one unified resolution.',
      'Escalation handoffs are structured: customer ID, root cause, refund amount, recommended action.',
      'Assume the human agent cannot see the transcript, so the handoff summary must stand alone.',
    ],
    antiPatterns: [
      {
        temptingChoice: 'Write "ALWAYS verify identity first" in capital letters.',
        whyItFails:
          'Emphasis lowers the miss rate but leaves it non-zero, which is unacceptable for a financial prerequisite.',
        trap: 'prompt-as-guarantee',
      },
      {
        temptingChoice: 'Add a blocking hook for every stylistic preference.',
        whyItFails:
          'The engineering and failure modes outweigh a harmless miss that clear criteria would mostly prevent.',
        trap: 'over-engineering-hook-overkill',
      },
      {
        temptingChoice: 'Escalate with a one-line note and a transcript link.',
        whyItFails:
          'The human may lack transcript access, so root cause and recommended action are lost at the handoff.',
        trap: 'silent-suppression-context-loss',
      },
    ],
    codeSnippet: {
      label: 'Prerequisite gate on state',
      code: lines(
        'def gate(tool, args, state):',
        '    if tool != "process_refund":',
        '        return ALLOW',
        '    if state.verified_id == args["customer_id"]:',
        '        return ALLOW',
        '    return deny("Verify identity first")',
      ),
    },
    driftStatus: 'aligned',
    citations: [
      guide('1.4', 'prompt instructions alone have a non-zero failure rate'),
      live(
        'Agent SDK hooks',
        'https://code.claude.com/docs/en/agent-sdk/hooks',
        '#available-hooks',
        'Tool call request (can block or modify)',
      ),
    ],
  },
  {
    id: '1.5',
    domainId: 'agentic-architecture',
    title: 'Apply Agent SDK hooks for tool call interception and data normalization',
    oneLineRule:
      'Intercept outgoing calls to block violations before they happen; use PostToolUse to normalize results before Claude reads them.',
    mentalModel:
      'Hooks are code on both sides of a tool call. The outgoing side can stop an action that has not happened yet. The return side can reshape data that came back. It breaks when you pick the wrong side: a PostToolUse check on a refund cap discovers the violation after the money has moved.',
    keyMechanics: [
      'Outgoing-call interception enforces rules deterministically, such as blocking refunds above a $500 policy cap.',
      'A block should redirect to an alternative workflow, such as human escalation, not just fail.',
      'PostToolUse intercepts results for transformation before the model processes them.',
      'Normalize mixed formats across MCP tools: Unix timestamps, ISO 8601, and numeric status codes.',
      'Choose hooks for guaranteed compliance and prompts for probabilistic guidance.',
    ],
    antiPatterns: [
      {
        temptingChoice: 'Enforce the refund cap in a PostToolUse hook.',
        whyItFails:
          'PostToolUse runs after execution, so the over-cap refund has already been issued when the check fires.',
        trap: 'wrong-layer-or-scope',
      },
      {
        temptingChoice: 'Explain every vendor date format in the system prompt.',
        whyItFails:
          'Claude must re-interpret mixed formats on each call and will sometimes slip; one hook normalizes them all.',
        trap: 'prompt-as-guarantee',
      },
      {
        temptingChoice: 'Silently drop the blocked call and return success.',
        whyItFails:
          'Claude believes the action happened and tells the customer so, with no path to escalation.',
        trap: 'silent-suppression-context-loss',
      },
    ],
    codeSnippet: {
      label: 'Outgoing hook (live SDK name)',
      code: lines(
        'async def cap(data, tool_use_id, ctx):',
        '    if data["tool_input"]["amount"] <= 500:',
        '        return {}',
        '    return {"hookSpecificOutput": {',
        '        "hookEventName": "PreToolUse",',
        '        "permissionDecision": "deny",',
        '        "permissionDecisionReason": "Escalate",',
        '    }}',
      ),
    },
    driftStatus: 'aligned',
    driftNote:
      'Wording, not contradiction: Guide v1.1 names PostToolUse and otherwise says hooks that "intercept outgoing tool calls". The live SDK name for that outgoing hook is PreToolUse, which the guide never prints.',
    citations: [
      guide(
        '1.5',
        'Hook patterns that intercept outgoing tool calls to enforce compliance rules (e.g., blocking refunds above a threshold)',
      ),
      live(
        'Agent SDK hooks',
        'https://code.claude.com/docs/en/agent-sdk/hooks',
        '#outputs',
        "To replace the tool's output before Claude sees it, set updatedToolOutput",
      ),
    ],
  },
  {
    id: '1.6',
    domainId: 'agentic-architecture',
    title: 'Design task decomposition strategies for complex workflows',
    oneLineRule:
      'Known steps get a fixed prompt chain; unknown steps get adaptive decomposition. Large reviews get per-file passes plus one cross-file pass.',
    mentalModel:
      'Ask whether you could write the steps down before starting. If yes, chain them for predictability. If each finding changes the next question, let the plan adapt. Packing everything into one pass breaks through attention dilution: some files get deep review, others a glance, and identical code gets opposite verdicts.',
    keyMechanics: [
      'Prompt chaining suits predictable, multi-aspect reviews with fixed sequential steps.',
      'Dynamic decomposition suits open-ended investigation, generating subtasks from what each step discovers.',
      'Large code reviews: analyze each file locally, then run a separate cross-file integration pass.',
      'Open-ended work: map the structure, identify high-impact areas, then follow a prioritized plan that adapts to dependencies.',
    ],
    antiPatterns: [
      {
        temptingChoice: 'Move to a larger context window and keep one pass.',
        whyItFails:
          'Capacity is not attention; more room does not make the model examine every file with equal depth.',
        trap: 'wrong-layer-or-scope',
      },
      {
        temptingChoice: 'Review each file alone and stop there.',
        whyItFails:
          'Local passes cannot see broken contracts or data flow between files without an integration pass.',
        trap: 'silent-suppression-context-loss',
      },
      {
        temptingChoice: 'Spin up adaptive agents for a fixed three-step check.',
        whyItFails:
          'The steps are already known, so dynamic planning adds cost and variability where a chain is predictable.',
        trap: 'over-engineering-hook-overkill',
      },
    ],
    driftStatus: 'aligned',
    citations: [
      guide(
        '1.6',
        'Splitting large code reviews into per-file local analysis passes plus a separate cross-file integration pass to avoid attention dilution',
      ),
      research(
        'Building effective agents',
        'https://www.anthropic.com/research/building-effective-agents',
        'Workflow: Prompt chaining',
        'This workflow is ideal for situations where the task can be easily and cleanly decomposed into fixed subtasks.',
      ),
    ],
  },
  {
    id: '1.7',
    domainId: 'agentic-architecture',
    title: 'Manage session state, resumption, and forking',
    oneLineRule:
      'Resume when prior context is mostly valid, fork to compare approaches from one baseline, and start fresh with a summary when tool results are stale.',
    mentalModel:
      'A session is accumulated context, and its value depends on whether it is still true. Resume continues it, fork copies it into an independent branch, and a fresh start keeps only the conclusions you inject. Resuming breaks quietly when files have changed: Claude reasons confidently from tool results that no longer match reality.',
    keyMechanics: [
      '--resume <session-name> continues a specific named conversation across work sessions.',
      'fork_session creates independent branches from a shared analysis baseline to explore divergent approaches.',
      'When resuming after small edits, name the changed files so Claude re-analyzes only those.',
      'When tool results are stale, a new session with a structured summary is more reliable than resuming.',
      'Live caveat: a fork branches the conversation, not the filesystem, so edits remain visible to other sessions.',
    ],
    antiPatterns: [
      {
        temptingChoice: 'Resume last week\'s session after a major refactor.',
        whyItFails:
          'Stale file contents stay in context and compete with reality; a summary-seeded fresh start avoids that.',
        trap: 'silent-suppression-context-loss',
      },
      {
        temptingChoice: 'Explore both rival designs in the same session.',
        whyItFails:
          'Reasoning from the first design colors the second, so the comparison is no longer independent.',
        trap: 'wrong-layer-or-scope',
      },
      {
        temptingChoice: 'Re-explore the whole repo after a two-file edit.',
        whyItFails:
          'Most prior context is valid; resuming and naming the two changed files gives targeted re-analysis.',
        trap: 'over-engineering-hook-overkill',
      },
    ],
    codeSnippet: {
      label: 'Fork from a baseline session',
      code: lines(
        'branch = ClaudeAgentOptions(',
        '    resume=baseline_id,',
        '    fork_session=True,',
        ')',
        '# baseline_id stays unchanged',
      ),
    },
    driftStatus: 'aligned',
    citations: [
      guide('1.7', 'starting a new session with a structured summary is more reliable than resuming with stale tool results'),
      live(
        'Work with sessions',
        'https://code.claude.com/docs/en/agent-sdk/sessions',
        '#fork-to-explore-alternatives',
        'Forking branches the conversation history, not the filesystem.',
      ),
    ],
  },
  {
    id: '2.1',
    domainId: 'tool-design-mcp',
    title: 'Design effective tool interfaces with clear descriptions and boundaries',
    oneLineRule:
      'When Claude picks the wrong tool, fix names, descriptions, and boundaries first. The description is the selection interface.',
    mentalModel:
      'Claude chooses tools by reading their descriptions, much as a new hire reads a handbook. Two vague entries that sound alike produce coin-flip routing. Make each entry state its inputs, outputs, examples, and when to use the other tool instead. It also breaks upstream: a keyword in the system prompt can pull Claude toward the wrong tool.',
    keyMechanics: [
      'Descriptions are the primary selection mechanism; minimal ones make choice among similar tools unreliable.',
      'Include input formats, example queries, edge cases, and explicit boundaries versus similar tools.',
      'Rename to remove overlap, for example analyze_content becomes extract_web_results.',
      'Split a generic tool into purpose-specific ones with defined input and output contracts.',
      'Audit the system prompt for keyword-sensitive instructions that override good descriptions.',
    ],
    antiPatterns: [
      {
        temptingChoice: 'Add a keyword router that pre-selects the tool.',
        whyItFails:
          'It bypasses language understanding and adds a component before the cheap root-cause fix was tried.',
        trap: 'over-engineering-hook-overkill',
      },
      {
        temptingChoice: 'Stack few-shot examples over vague descriptions.',
        whyItFails:
          'Examples add tokens while the ambiguous interface that caused the misrouting remains in place.',
        trap: 'wrong-layer-or-scope',
      },
      {
        temptingChoice: 'Tell Claude in the prompt to choose carefully.',
        whyItFails:
          'Care cannot separate two tools whose text gives no distinguishing information.',
        trap: 'prompt-as-guarantee',
      },
    ],
    codeSnippet: {
      label: 'Description with boundaries',
      code: lines(
        'name: lookup_order',
        'description: >',
        '  Get one order by ID (format ORD-12345).',
        '  Returns status, items, and ship date.',
        '  Example: "Where is ORD-20417?"',
        '  Not for profile or contact data:',
        '  use get_customer instead.',
      ),
    },
    driftStatus: 'aligned',
    driftNote:
      'Emphasis differs: the guide teaches splitting a vague generic tool into purpose-specific ones, while live docs also advise consolidating related operations. Both aim to remove selection ambiguity.',
    citations: [
      guide('2.1', 'Tool descriptions as the primary mechanism LLMs use for tool selection'),
      live(
        'Define tools',
        'https://platform.claude.com/docs/en/agents-and-tools/tool-use/define-tools',
        '#best-practices-for-tool-definitions',
        'This is by far the most important factor in tool performance.',
      ),
    ],
  },
  {
    id: '2.2',
    domainId: 'tool-design-mcp',
    title: 'Implement structured error responses for MCP tools',
    oneLineRule:
      'Return tool failures as isError: true results with a category, a retryable flag, and a readable message, so the agent can choose the right recovery.',
    mentalModel:
      'An error is an input to the next decision. "Operation failed" offers no decision; a category plus isRetryable tells Claude to retry, fix the input, explain a policy, or ask for access. It breaks in two ways: burying the failure as an empty success, or blindly retrying a policy block that will never change.',
    keyMechanics: [
      'isError: true marks a tool execution failure the model can act on. JSON-RPC errors are for protocol faults such as an unknown tool or malformed request.',
      'App-level errorCategory separates transient, validation, business/policy, and permission failures.',
      'isRetryable prevents wasted retries. Business violations carry retriable: false plus a customer-friendly explanation.',
      'Recover transient failures inside the subagent; propagate only what it cannot resolve, with partial results and what was tried.',
      'An access failure needs a retry decision. A successful query with no matches is a valid empty result, not an error.',
    ],
    antiPatterns: [
      {
        temptingChoice: 'Return one uniform "Operation failed" for everything.',
        whyItFails:
          'The agent cannot tell a timeout from a policy block, so it retries both or abandons both.',
        trap: 'silent-suppression-context-loss',
      },
      {
        temptingChoice: 'Return an empty list when the backend times out.',
        whyItFails:
          'Claude reports that no records exist, turning an outage into a confident false answer.',
        trap: 'silent-suppression-context-loss',
      },
      {
        temptingChoice: 'Raise JSON-RPC errors for business-rule rejections.',
        whyItFails:
          'Protocol errors describe bad requests and are less likely to support recovery than a tool result would.',
        trap: 'convention-or-drift-confusion',
      },
    ],
    codeSnippet: {
      label: 'Tool result for a policy block',
      code: lines(
        '{ "isError": true,',
        '  "content": [{ "type": "text",',
        '    "text": "Refund exceeds policy limit"',
        '  }],',
        '  "structuredContent": {',
        '    "errorCategory": "business",',
        '    "isRetryable": false',
        '  } }',
      ),
    },
    driftStatus: 'guide-only',
    driftNote:
      'isError: true is part of the MCP tool-result spec. errorCategory and isRetryable (the guide also writes "retriable") are application-level conventions taught by the guide, not required protocol fields.',
    citations: [
      guide(
        '2.2',
        'Returning structured error metadata including errorCategory (transient/validation/permission), isRetryable boolean, and human-readable descriptions',
      ),
      live(
        'MCP specification: Tools',
        'https://modelcontextprotocol.io/specification/2026-07-28/server/tools',
        '#error-handling',
        'Tool Execution Errors contain actionable feedback that language models can use to self-correct and retry with adjusted parameters',
      ),
    ],
  },
  {
    id: '2.3',
    domainId: 'tool-design-mcp',
    title: 'Distribute tools appropriately across agents and configure tool choice',
    oneLineRule:
      'Give each agent only its role\'s tools, about 4-5 rather than 18, and use tool_choice only for the guarantee you actually need.',
    mentalModel:
      'Every extra tool is another option to get wrong, and tools outside an agent\'s specialty invite misuse. Scope by role, then add one narrow cross-role tool for a frequent need. tool_choice is a separate lever: it decides whether a call must happen, not which agent should own it. It breaks when used to mask a bloated toolset.',
    keyMechanics: [
      'Too many tools (the guide says 18 instead of 4-5) degrades selection reliability.',
      'Restrict each subagent to role-relevant tools, so a synthesis agent does not start web searching.',
      'Replace generic tools with constrained ones, such as load_document in place of fetch_url.',
      'Allow a scoped cross-role tool such as verify_fact for frequent needs; route complex cases via the coordinator.',
      'tool_choice: "auto" may answer in text, "any" must call some tool, {"type": "tool", "name": "..."} must call that one first.',
      'After forcing a tool first (such as extract_metadata), relax tool_choice on follow-up turns so later steps can proceed.',
    ],
    antiPatterns: [
      {
        temptingChoice: 'Give every subagent all tools for flexibility.',
        whyItFails:
          'Decision complexity rises and agents misuse tools outside their specialization.',
        trap: 'wrong-layer-or-scope',
      },
      {
        temptingChoice: 'Use "any" when one specific tool must run first.',
        whyItFails:
          '"any" guarantees a call but not which call; ordering needs forced selection of the named tool.',
        trap: 'convention-or-drift-confusion',
      },
      {
        temptingChoice: 'Prompt "always respond with a tool call".',
        whyItFails:
          'Under "auto" Claude may still return conversational text; the exam answer for a guarantee is "any".',
        trap: 'prompt-as-guarantee',
      },
    ],
    codeSnippet: {
      label: 'tool_choice on the exam',
      code: lines(
        '{"type": "auto"}  # text or a tool',
        '{"type": "any"}   # must call some tool',
        '{"type": "tool",  # must call this tool',
        ' "name": "extract_metadata"}',
      ),
    },
    driftStatus: 'drift',
    driftNote:
      'DRIFT-04: the exam treats "any" and forced selection as reliable controls. Live docs: Fable 5.2, Mythos 5.2, Opus 5.5, Sonnet 5.5, Fable 5.1 and Mythos 5.1, plus manual extended thinking (thinking: {type: "enabled"}) on any model, return HTTP 400 for both; Opus 5 and Haiku 5.5 still accept them. "none" is a valid API option the guide does not cover.',
    citations: [
      guide('2.3', 'Setting tool_choice: "any" to guarantee the model calls a tool rather than returning conversational text'),
      live(
        'API errors',
        'https://platform.claude.com/docs/en/api/errors',
        '#forced-tool-use-not-supported',
        'tool_choice: type "tool" and "any" are not supported for this model.',
      ),
    ],
  },
  {
    id: '2.4',
    domainId: 'tool-design-mcp',
    title: 'Integrate MCP servers into Claude Code and agent workflows',
    oneLineRule:
      'Shared servers go in .mcp.json with ${ENV_VAR} secrets, personal ones in ~/.claude.json, and content catalogs become MCP resources.',
    mentalModel:
      'Ask three questions: who needs it, does a community server already exist, and is this an action or a catalog? Scope follows the first, build-versus-adopt the second, tool-versus-resource the third. It breaks when agents hunt with search tools for what a resource could list, or when a secret is committed with the config.',
    keyMechanics: [
      'Project .mcp.json is shared team tooling in version control; user ~/.claude.json is personal or experimental.',
      'Reference secrets as ${GITHUB_TOKEN} in .mcp.json, so the config is committed and the value is not.',
      'MCP resources expose catalogs (issue summaries, doc hierarchies, database schemas) and cut exploratory tool calls.',
      'Adopt an existing community server for standard integrations such as Jira; build custom for team-specific workflows.',
      'Tools from all configured servers are discovered at connection time. Detailed descriptions stop Claude from defaulting to Grep.',
    ],
    antiPatterns: [
      {
        temptingChoice: 'Put the team server in each dev\'s ~/.claude.json.',
        whyItFails:
          'User scope is private to one person, so setups diverge and a new clone gets nothing.',
        trap: 'wrong-layer-or-scope',
      },
      {
        temptingChoice: 'Commit the token in .mcp.json so setup just works.',
        whyItFails:
          'The secret lands in history for everyone; ${ENV_VAR} expansion shares the config without the value.',
        trap: 'convention-or-drift-confusion',
      },
      {
        temptingChoice: 'Build a custom Jira server for full control.',
        whyItFails:
          'A standard integration usually has a community server; custom work belongs to team-specific workflows.',
        trap: 'over-engineering-hook-overkill',
      },
    ],
    codeSnippet: {
      label: 'Project .mcp.json',
      code: lines(
        '{ "mcpServers": {',
        '  "github": {',
        '    "command": "github-mcp",',
        '    "env": {',
        '      "GITHUB_TOKEN": "${GITHUB_TOKEN}"',
        '    } } } }',
      ),
    },
    driftStatus: 'drift',
    driftNote:
      'The guide says tools from all configured servers are available simultaneously after connection. Claude Code today defers MCP tool definitions by default and loads them on demand through tool search. Scoping, ${VAR} expansion, and resources still match.',
    citations: [
      guide(
        '2.4',
        'Exposing content catalogs as MCP resources to give agents visibility into available data without requiring exploratory tool calls',
      ),
      live(
        'Connect Claude Code to tools via MCP',
        'https://code.claude.com/docs/en/mcp',
        '#project-scope',
        'Check .mcp.json into version control so everyone on your team gets the same MCP tools and services.',
      ),
    ],
  },
  {
    id: '2.5',
    domainId: 'tool-design-mcp',
    title: 'Select and apply built-in tools (Read, Write, Edit, Bash, Grep, Glob) effectively',
    oneLineRule:
      'Grep finds text inside files, Glob finds file paths, Edit needs a unique anchor, and Read + Write is the fallback when it has none.',
    mentalModel:
      'Match the tool to what you know. Know a symbol or error string: Grep. Know a name pattern: Glob. Know the exact text to replace: Edit. Build understanding outward from entry points. It breaks when you read everything upfront and flood context, or keep retrying an Edit whose anchor appears more than once.',
    keyMechanics: [
      'Grep searches contents: function callers, error messages, import statements.',
      'Glob matches paths by name or extension, such as **/*.test.tsx.',
      'Edit makes targeted changes through unique text matching; if no unique anchor exists, Read the file and then Write it.',
      'Explore incrementally: Grep for entry points, then Read to follow imports and trace flows.',
      'Trace wrappers by listing all exported names first, then searching for each across the codebase.',
    ],
    antiPatterns: [
      {
        temptingChoice: 'Use Glob to find every caller of a function.',
        whyItFails:
          'Glob matches path names and never looks inside files, so callers are invisible to it.',
        trap: 'wrong-layer-or-scope',
      },
      {
        temptingChoice: 'Read every file upfront to understand the repo.',
        whyItFails:
          'Context fills with irrelevant code before the relevant entry point is even identified.',
        trap: 'silent-suppression-context-loss',
      },
      {
        temptingChoice: 'Retry Edit with the same repeated text anchor.',
        whyItFails:
          'The match is still non-unique; the guide\'s reliable fallback is to Read the file and Write it back.',
        trap: 'convention-or-drift-confusion',
      },
    ],
    codeSnippet: {
      label: 'Which tool?',
      code: lines(
        'Callers of a function  -> Grep',
        'All *.test.tsx files   -> Glob',
        'One unique line        -> Edit',
        'No unique anchor       -> Read + Write',
        'Run the test suite     -> Bash',
      ),
    },
    driftStatus: 'drift',
    driftNote:
      'Exam: Grep and Glob are standard built-ins, and Read + Write is the Edit fallback. Live docs: on macOS, Linux, and WSL both search tools are absent by default (Claude uses find and grep through Bash), and Edit also offers replace_all or a longer anchor.',
    citations: [
      guide('2.5', 'When Edit fails due to non-unique text matches, using Read + Write as a fallback for reliable file modifications'),
      live(
        'Tools reference',
        'https://code.claude.com/docs/en/tools-reference',
        '#edit-tool-behavior',
        'old_string must appear exactly once.',
      ),
    ],
  },
];

// ---------------------------------------------------------------------------
// Flip-the-Constraint pairs
// ---------------------------------------------------------------------------

export const DOMAIN_1_2_FLIP_PAIRS: FlipPair[] = [
  {
    pairId: 'pair-1-4-gate',
    title: 'Same miss, different stakes: gate or prompt?',
    scenarioId: 'customer-support-agent',
    taskId: '1.4',
    domainId: 'agentic-architecture',
    changedConstraintLabel: 'Cost of one miss: lost funds → harmless layout variation',
    whyDecisionFlips:
      'The agent skips an instruction equally often in both versions. When a miss releases money to an unverified caller, only a code gate is acceptable. When a miss changes the layout of an internal note, clear prompt criteria are proportionate and a gate is wasted machinery.',
    base: {
      id: 'q-1-4-gate-base',
      pairId: 'pair-1-4-gate',
      variant: 'base',
      taskId: '1.4',
      domainId: 'agentic-architecture',
      scenarioId: 'customer-support-agent',
      selectCount: 1,
      scenarioBrief:
        'A home-appliance retailer runs a support agent with the Claude Agent SDK. Company policy says any refund above $300 requires a completed step-up identity check first. The system prompt states this rule in its opening line.',
      stem: 'An audit finds that in about 2% of refunds above $300, the agent called process_refund without the identity check. Several payments went to callers impersonating customers and could not be recovered. Which change best meets the policy?',
      decisiveConstraint:
        'An irreversible financial loss makes even a small miss rate unacceptable, so the prerequisite must be enforced deterministically.',
      options: [
        {
          id: 'A',
          text: 'Move the rule to the end of the system prompt, mark it as mandatory, and add five examples that verify before refunding.',
          isCorrect: false,
          rationale:
            'Better prompting lowers the miss rate, but prompt instructions alone still have a non-zero failure rate.',
          trapIfWrong: 'prompt-as-guarantee',
        },
        {
          id: 'B',
          text: 'Add a PostToolUse hook that inspects every completed refund above $300 and alerts the fraud team if no check is found.',
          isCorrect: false,
          rationale:
            'PostToolUse fires after process_refund has run, so it reports unrecoverable losses instead of preventing them.',
          trapIfWrong: 'wrong-layer-or-scope',
        },
        {
          id: 'C',
          text: 'Add a hook that intercepts outgoing process_refund calls above $300 and blocks them until a passed check is recorded.',
          isCorrect: true,
          rationale:
            'Intercepting the call before execution makes the identity check a deterministic prerequisite, whatever Claude decides to do.',
        },
        {
          id: 'D',
          text: 'Have the agent rate its confidence in the caller\'s identity, and require the check only when that score is below 8 of 10.',
          isCorrect: false,
          rationale:
            'Self-reported confidence is uncalibrated and lets a persuasive impostor skip a check that policy makes mandatory.',
          trapIfWrong: 'uncalibrated-proxy-or-metric',
        },
      ],
      primaryTrap: 'prompt-as-guarantee',
      driftStatus: 'aligned',
      driftNote:
        'Guide v1.1 describes hooks that intercept outgoing tool calls without naming them. The live SDK name is PreToolUse.',
      citations: [
        guide(
          '1.4',
          'When deterministic compliance is required (e.g., identity verification before financial operations), prompt instructions alone have a non-zero failure rate',
        ),
        live(
          'Agent SDK hooks',
          'https://code.claude.com/docs/en/agent-sdk/hooks',
          '#available-hooks',
          'Tool call request (can block or modify)',
        ),
      ],
    },
    flipped: {
      id: 'q-1-4-gate-flipped',
      pairId: 'pair-1-4-gate',
      variant: 'flipped',
      flippedFactSummary:
        'The skipped instruction is now an internal note layout, and occasional variation harms no one.',
      taskId: '1.4',
      domainId: 'agentic-architecture',
      scenarioId: 'customer-support-agent',
      selectCount: 1,
      scenarioBrief:
        'A home-appliance retailer runs a support agent with the Claude Agent SDK. After each case it writes an internal ticket summary. Team leads prefer three bullets: issue, action taken, next step. The system prompt only says "keep summaries tidy".',
      stem: 'Layouts vary between tickets. Leads can read every version, nothing parses the text, and occasional variation is harmless, but they want more consistency at low effort. Which change is the best first step?',
      decisiveConstraint:
        'A missed layout has no financial, security, or compliance cost, so probabilistic guidance is sufficient.',
      options: [
        {
          id: 'A',
          text: 'State the three-bullet format as explicit criteria in the system prompt, with one short example summary.',
          isCorrect: true,
          rationale:
            'The vague instruction is the root cause, and explicit criteria fix it at a cost that matches a harmless failure.',
        },
        {
          id: 'B',
          text: 'Add an interception hook that blocks each ticket update until its summary matches a strict three-bullet pattern.',
          isCorrect: false,
          rationale:
            'A deterministic gate can stall real case work to enforce a preference whose violation harms nobody.',
          trapIfWrong: 'over-engineering-hook-overkill',
        },
        {
          id: 'C',
          text: 'Document the three-bullet layout in the description of the lookup_order tool that the agent reads in each case.',
          isCorrect: false,
          rationale:
            'A lookup tool description guides tool selection, so output style there is misplaced and blurs the tool boundary.',
          trapIfWrong: 'wrong-layer-or-scope',
        },
        {
          id: 'D',
          text: 'Spawn a formatting subagent after each case that rewrites the summary into three bullets and checks the result.',
          isCorrect: false,
          rationale:
            'An extra agent on every ticket adds latency and a lossy handoff before the one-line prompt fix has been tried.',
          trapIfWrong: 'over-engineering-hook-overkill',
        },
      ],
      primaryTrap: 'over-engineering-hook-overkill',
      driftStatus: 'aligned',
      citations: [
        guide(
          '1.4',
          'The difference between programmatic enforcement (hooks, prerequisite gates) and prompt-based guidance for workflow ordering',
        ),
      ],
    },
  },
  {
    pairId: 'pair-1-1-loop',
    title: 'Who ends the loop: prose, a counter, or stop_reason?',
    scenarioId: 'customer-support-agent',
    taskId: '1.1',
    domainId: 'agentic-architecture',
    changedConstraintLabel: 'Faulty control: text parsing → low turn cap as primary stop',
    whyDecisionFlips:
      'Replacing text parsing with stop_reason fixes the first harness. In the second, stop_reason is already read, yet a low cap ends valid chains first. Now the fix is to demote the cap to a circuit breaker and make a tripped breaker visible as incomplete work.',
    base: {
      id: 'q-1-1-loop-base',
      pairId: 'pair-1-1-loop',
      variant: 'base',
      taskId: '1.1',
      domainId: 'agentic-architecture',
      scenarioId: 'customer-support-agent',
      selectCount: 1,
      scenarioBrief:
        'A luggage brand built its own loop for a warranty support agent. The harness scans each assistant reply: if the text contains "done" or "resolved" it closes the ticket; otherwise it sends another request.',
      stem: 'Some tickets close when Claude writes "I\'m done with the order lookup, checking warranty next" beside a tool request that never runs. Others loop for minutes after Claude has finished and said "You\'re all set". Which change fixes both failures?',
      decisiveConstraint:
        'Each response already carries a structured stop_reason that says whether Claude wants a tool run or has finished its turn.',
      options: [
        {
          id: 'A',
          text: 'Instruct Claude to print a unique token such as CASE_CLOSED when it is finished, and end the loop only when it appears.',
          isCorrect: false,
          rationale:
            'A prompted sentinel is still text parsing, and Claude can omit it or emit it while a tool request is pending.',
          trapIfWrong: 'prompt-as-guarantee',
        },
        {
          id: 'B',
          text: 'Close the ticket on the first reply that includes any text block, and keep looping while replies hold only tool requests.',
          isCorrect: false,
          rationale:
            'Text often accompanies a tool request, so its presence is not a completion indicator and early exits continue.',
          trapIfWrong: 'uncalibrated-proxy-or-metric',
        },
        {
          id: 'C',
          text: 'Send every reply to a second Claude call that judges whether the case is resolved, and loop until it answers yes.',
          isCorrect: false,
          rationale:
            'A judge adds cost and a new error source to infer a state that the API already reports directly.',
          trapIfWrong: 'over-engineering-hook-overkill',
        },
        {
          id: 'D',
          text: 'Execute the tools and append their results while stop_reason is "tool_use", and end the turn loop on "end_turn".',
          isCorrect: true,
          rationale:
            'The structured stop_reason runs the pending warranty call in the first case and ends the assistant turn cleanly in the second, separate from ticket closure.',
        },
      ],
      primaryTrap: 'uncalibrated-proxy-or-metric',
      driftStatus: 'aligned',
      citations: [
        guide('1.1', 'parsing natural language signals to determine loop termination'),
        live(
          'How tool use works',
          'https://platform.claude.com/docs/en/agents-and-tools/tool-use/how-tool-use-works',
          '#the-agentic-loop-client-tools',
          'The canonical shape is a while loop keyed on stop_reason',
        ),
      ],
    },
    flipped: {
      id: 'q-1-1-loop-flipped',
      pairId: 'pair-1-1-loop',
      variant: 'flipped',
      flippedFactSummary:
        'The harness now reads stop_reason, but max_turns = 4 ends long, valid tool chains and reports them as finished.',
      taskId: '1.1',
      domainId: 'agentic-architecture',
      scenarioId: 'customer-support-agent',
      selectCount: 2,
      scenarioBrief:
        'A luggage brand\'s warranty agent loops on stop_reason but also has max_turns set to 4. When the cap trips, the harness sends the latest assistant text to the customer and marks the ticket complete.',
      stem: 'Multi-item claims legitimately need 7 to 15 tool turns, yet end with confident, incomplete answers. Finance still insists that runaway loops be impossible. Which TWO changes solve this?',
      decisiveConstraint:
        'Valid chains vary in length, so a cap may bound runaway cost but must not define what counts as finished.',
      options: [
        {
          id: 'A',
          text: 'Set max_turns to 15, the longest chain seen so far, and keep completing the ticket when the cap is reached.',
          isCorrect: false,
          rationale:
            'A number fitted to past tickets still acts as the stop condition, so the next longer claim is silently truncated.',
          trapIfWrong: 'uncalibrated-proxy-or-metric',
        },
        {
          id: 'B',
          text: 'End the turn loop normally on stop_reason "end_turn", continuing through "tool_use" while within the run\'s turn budget.',
          isCorrect: true,
          rationale:
            'Normal completion comes from the model\'s structured stop_reason, so a 12-turn claim finishes cleanly inside a generous budget.',
        },
        {
          id: 'C',
          text: 'Keep a generous cap as a circuit breaker that marks the run incomplete and hands off its partial findings if tripped.',
          isCorrect: true,
          rationale:
            'A high breaker satisfies the runaway limit, and a visible incomplete outcome prevents partial work posing as done.',
        },
        {
          id: 'D',
          text: 'Keep the cap at 4 and instruct Claude in the system prompt to plan each claim so that it fits within four tool turns.',
          isCorrect: false,
          rationale:
            'An instruction cannot shrink work that truly needs up to 15 turns, so claims are rushed, skipped, or still cut off.',
          trapIfWrong: 'prompt-as-guarantee',
        },
      ],
      primaryTrap: 'uncalibrated-proxy-or-metric',
      driftStatus: 'aligned',
      citations: [
        guide('1.1', 'setting arbitrary iteration caps as the primary stopping mechanism'),
        live(
          'How the agent loop works',
          'https://code.claude.com/docs/en/agent-sdk/agent-loop',
          '#turns-and-budget',
          'Hit the maxTurns limit before finishing',
        ),
      ],
    },
  },
  {
    pairId: 'pair-1-3-subagent',
    title: 'Delegate with explicit context, or fork a shared baseline?',
    scenarioId: 'multi-agent-research',
    taskId: '1.3',
    domainId: 'agentic-architecture',
    changedConstraintLabel: 'Context need: compact findings → the full, still-valid baseline',
    whyDecisionFlips:
      'Independent specialists need fresh context plus explicit findings, so you spawn subagents with Task. Two rival explorations of one finished, still-valid analysis need that entire history without sharing new reasoning, so you fork the session instead.',
    base: {
      id: 'q-1-3-subagent-base',
      pairId: 'pair-1-3-subagent',
      variant: 'base',
      taskId: '1.3',
      domainId: 'agentic-architecture',
      scenarioId: 'multi-agent-research',
      selectCount: 1,
      scenarioBrief:
        'A food-policy institute uses a coordinator with three independent collector subagents (trade data, farm surveys, regulations) and a synthesis subagent. The coordinator\'s allowedTools is ["Read", "Write"], and all four AgentDefinitions are valid.',
      stem: 'In normal runs the coordinator never spawns a subagent. In a trial with spawning enabled, collectors ran one per turn, and synthesis asked for "the findings mentioned above". Per Guide v1.1, which change fixes all three problems?',
      decisiveConstraint:
        'Spawning requires the Task tool, parallelism requires calls in one response, and subagents inherit none of the coordinator history.',
      options: [
        {
          id: 'A',
          text: 'Add "Task" to allowedTools, emit three collector calls in one response, then put sourced findings in the synthesis prompt.',
          isCorrect: true,
          rationale:
            'This enables spawning, runs the independent collectors concurrently, and passes synthesis the context it cannot inherit.',
        },
        {
          id: 'B',
          text: 'Add "Task" to allowedTools, emit all four calls in one response, and let synthesis read findings from the coordinator\'s history.',
          isCorrect: false,
          rationale:
            'Synthesis would start before any findings exist and cannot see the coordinator history in any case.',
          trapIfWrong: 'silent-suppression-context-loss',
        },
        {
          id: 'C',
          text: 'Give each collector the "Task" tool so that it can spawn synthesis directly and pass on its own findings when it completes.',
          isCorrect: false,
          rationale:
            'Subagents spawning each other bypasses the coordinator hub and gives synthesis three separate, partial inputs.',
          trapIfWrong: 'wrong-layer-or-scope',
        },
        {
          id: 'D',
          text: 'Tell the coordinator that it must always delegate, with one collector per turn so that each can build on the earlier results.',
          isCorrect: false,
          rationale:
            'A prompt cannot grant the missing spawning tool, and serializing independent collectors only adds latency.',
          trapIfWrong: 'prompt-as-guarantee',
        },
      ],
      primaryTrap: 'silent-suppression-context-loss',
      driftStatus: 'drift',
      driftNote:
        'DRIFT-01: on the exam the tool is "Task". Live docs renamed it "Agent" and keep "Task" as an alias. Live allowedTools is also an auto-approve list, so omission alone may not block spawning in production.',
      citations: [
        guide('1.3', 'Spawning parallel subagents by emitting multiple Task tool calls in a single coordinator response'),
        live(
          'Subagents in the SDK',
          'https://code.claude.com/docs/en/agent-sdk/subagents',
          '#what-subagents-inherit',
          "The only content you pass from parent to subagent is the Agent tool's prompt string",
        ),
      ],
    },
    flipped: {
      id: 'q-1-3-subagent-flipped',
      pairId: 'pair-1-3-subagent',
      variant: 'flipped',
      flippedFactSummary:
        'A long baseline analysis is finished and still valid, and two rival hypotheses must each build on all of it independently.',
      taskId: '1.7',
      domainId: 'agentic-architecture',
      scenarioId: 'multi-agent-research',
      selectCount: 1,
      scenarioBrief:
        'A food-policy institute has a saved session holding a detailed baseline analysis of 62 price reports. All reports were re-checked today and none has changed. Every step in the exploration is read-only.',
      stem: 'Analysts want to test two competing explanations for a price spike. Each must draw on the full baseline detail, neither may be influenced by the other\'s reasoning, and the main session must stay clean. Which approach fits best?',
      decisiveConstraint:
        'The baseline is valid and needed in full, while the two branches must be isolated from each other and from the original.',
      options: [
        {
          id: 'A',
          text: 'Resume the baseline session, explore the first hypothesis, and then ask Claude to disregard it before exploring the second.',
          isCorrect: false,
          rationale:
            'Asking Claude to ignore text still in context is not isolation, and the main session is contaminated as well.',
          trapIfWrong: 'prompt-as-guarantee',
        },
        {
          id: 'B',
          text: 'Start two new sessions, each seeded with a one-page structured summary, because resumed tool results cannot be trusted.',
          isCorrect: false,
          rationale:
            'A summary-seeded fresh start suits stale sources; here they are unchanged, so it discards detail that is required.',
          trapIfWrong: 'silent-suppression-context-loss',
        },
        {
          id: 'C',
          text: 'Spawn two subagents from the baseline session, one per hypothesis, so that each one inherits its parent\'s analysis.',
          isCorrect: false,
          rationale:
            'Subagents do not automatically inherit parent context, so neither one would see the baseline analysis.',
          trapIfWrong: 'convention-or-drift-confusion',
        },
        {
          id: 'D',
          text: 'Use fork_session to branch twice from the baseline, explore one hypothesis in each branch, and compare the outcomes.',
          isCorrect: true,
          rationale:
            'Each fork starts with a copy of the full baseline, diverges independently, and leaves the original session unchanged.',
        },
      ],
      primaryTrap: 'convention-or-drift-confusion',
      driftStatus: 'aligned',
      citations: [
        guide(
          '1.7',
          'fork_session for creating independent branches from a shared analysis baseline to explore divergent approaches',
        ),
        live(
          'Work with sessions',
          'https://code.claude.com/docs/en/agent-sdk/sessions',
          '#fork-to-explore-alternatives',
          "the original's ID and history stay unchanged",
        ),
      ],
    },
  },
  {
    pairId: 'pair-2-2-mcp-errors',
    title: 'Wasted MCP calls: unclear errors or unseen content?',
    scenarioId: 'multi-agent-research',
    taskId: '2.2',
    domainId: 'tool-design-mcp',
    changedConstraintLabel: 'Cause of waste: ambiguous failures → no view of available content',
    whyDecisionFlips:
      'Both teams see wasted tool calls. In the first, calls fail and the coordinator cannot tell which are worth retrying, so errors need structure. In the second, calls succeed but the agent is guessing what exists, so it needs a catalog and distinct tool boundaries.',
    base: {
      id: 'q-2-2-mcp-errors-base',
      pairId: 'pair-2-2-mcp-errors',
      variant: 'base',
      taskId: '2.2',
      domainId: 'tool-design-mcp',
      scenarioId: 'multi-agent-research',
      selectCount: 1,
      scenarioBrief:
        'A clinical research group\'s MCP tool, get_trial_record, fails in two ways: the upstream registry times out briefly under load, or a data-use policy forbids access to an embargoed trial. Both currently return the text "Operation failed".',
      stem: 'The coordinator retries embargoed trials over and over, yet gives up on timeouts that would succeed moments later. How should the MCP server report these two failures?',
      decisiveConstraint:
        'The coordinator needs machine-readable evidence of whether a retry can help and what kind of failure occurred.',
      options: [
        {
          id: 'A',
          text: 'Return a JSON-RPC protocol error for each failure, with a distinct numeric code for timeouts and another for embargoes.',
          isCorrect: false,
          rationale:
            'Protocol errors signal faults such as malformed requests; execution failures belong in the tool result, where models can recover.',
          trapIfWrong: 'convention-or-drift-confusion',
        },
        {
          id: 'B',
          text: 'Return MCP tool results with isError: true plus structured app metadata (errorCategory, isRetryable, and cause message).',
          isCorrect: true,
          rationale:
            'The tool result stays visible to the agent, so a retryable timeout is retried and a non-retryable policy block is explained cleanly.',
        },
        {
          id: 'C',
          text: 'Return a successful result with an empty record for both failures, and write the actual cause to the server log.',
          isCorrect: false,
          rationale:
            'An outage and a policy block would both look like valid empty results, so the coordinator reports missing trials as fact.',
          trapIfWrong: 'silent-suppression-context-loss',
        },
        {
          id: 'D',
          text: 'Return isError: true with the same text, and instruct the coordinator to work out from context which failures to retry.',
          isCorrect: false,
          rationale:
            'Uniform text carries no signal to reason from, so a prompt cannot produce reliable retry decisions.',
          trapIfWrong: 'prompt-as-guarantee',
        },
      ],
      primaryTrap: 'silent-suppression-context-loss',
      driftStatus: 'guide-only',
      driftNote:
        'isError: true comes from the MCP specification. errorCategory and isRetryable are application-level conventions taught by Guide v1.1, not required protocol fields.',
      citations: [
        guide(
          '2.2',
          'Why uniform error responses (generic "Operation failed") prevent the agent from making appropriate recovery decisions',
        ),
        live(
          'MCP specification: Tools',
          'https://modelcontextprotocol.io/specification/2026-07-28/server/tools',
          '#error-handling',
          'They are reported in tool results with isError: true',
        ),
      ],
    },
    flipped: {
      id: 'q-2-2-mcp-errors-flipped',
      pairId: 'pair-2-2-mcp-errors',
      variant: 'flipped',
      flippedFactSummary:
        'Calls now succeed, but the agent burns them guessing which documents exist and which of two look-alike tools to use.',
      taskId: '2.4',
      domainId: 'tool-design-mcp',
      scenarioId: 'multi-agent-research',
      selectCount: 2,
      scenarioBrief:
        'A clinical research group\'s MCP server fronts about 300 protocol documents through two tools: search_docs ("Searches documents") and find_records ("Finds document records"). Every call succeeds, and the document list changes rarely.',
      stem: 'Traces show 10 to 20 exploratory searches per task just to learn which documents exist, plus frequent mix-ups between the two tools. Which TWO changes address the root causes? (Select TWO.)',
      decisiveConstraint:
        'The agent lacks visibility into what exists, and near-identical descriptions give it no basis for choosing a tool.',
      options: [
        {
          id: 'A',
          text: 'Expose the document catalog as MCP resources, with IDs, titles, and topics, so the agent can see what exists.',
          isCorrect: true,
          rationale:
            'A content catalog exposed as resources gives visibility directly, replacing the exploratory search calls.',
        },
        {
          id: 'B',
          text: 'Raise the result limit of both tools to 300, so that any single search returns close to the entire document set.',
          isCorrect: false,
          rationale:
            'Oversized results flood the context on every call and leave the ambiguity between the two tools untouched.',
          trapIfWrong: 'wrong-layer-or-scope',
        },
        {
          id: 'C',
          text: 'Rewrite both tool descriptions with distinct purposes, input formats, example queries, and when to use the other.',
          isCorrect: true,
          rationale:
            'Descriptions drive tool selection, so clear purposes and boundaries remove the overlap that causes the mix-ups.',
        },
        {
          id: 'D',
          text: 'Add a routing subagent that reads each request, guesses the right tool and query, and passes both to the caller.',
          isCorrect: false,
          rationale:
            'A router would guess from the same vague descriptions with no catalog, adding a hop without fixing either cause.',
          trapIfWrong: 'over-engineering-hook-overkill',
        },
      ],
      primaryTrap: 'wrong-layer-or-scope',
      driftStatus: 'aligned',
      citations: [
        guide('2.4', 'MCP resources as a mechanism for exposing content catalogs'),
        live(
          'MCP specification: Resources',
          'https://modelcontextprotocol.io/specification/2026-07-28/server/resources',
          '#resources',
          'Resources allow servers to share data that provides context to language models',
        ),
      ],
    },
  },
];
