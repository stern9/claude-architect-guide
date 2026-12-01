# CCAR-F Official Exam Blueprint (v1.1)

Verified verbatim against **Claude Certified Architect – Foundations Exam Guide, Version 1.1 (Effective November 2026, exam code `CCAR-F`)** — confirmed unchanged in tested content from v1.0 (July 2026) and **not** among the December 7, 2026 updating exams (`CCAO-F`, `CCDV-F`, `CCAR-P`).

> **Note on Drift:** Where live Claude Code / Claude API docs have evolved beyond Guide v1.1 wording, items below reflect **Guide v1.1** and cross-reference [`docs/DRIFT_LEDGER.md`](DRIFT_LEDGER.md).

## Domain Weights

| # | Domain | Weight | Target Mock Items (of 60) | Task Statements |
|---|---|---:|---:|---:|
| 1 | Agentic Architecture & Orchestration | **27%** | ~16 | 1.1 – 1.7 (7) |
| 2 | Tool Design & MCP Integration | **18%** | ~11 | 2.1 – 2.5 (5) |
| 3 | Claude Code Configuration & Workflows | **20%** | ~12 | 3.1 – 3.6 (6) |
| 4 | Prompt Engineering & Structured Output | **20%** | ~12 | 4.1 – 4.6 (6) |
| 5 | Context Management & Reliability | **15%** | ~9 | 5.1 – 5.6 (6) |
| **Total** | | **100%** | **60** | **30** |

---

## Detailed Task Statements (v1.1)

### Domain 1: Agentic Architecture & Orchestration (27%)
- **1.1** Design and implement agentic loops for autonomous task execution (`stop_reason`: `tool_use` vs `end_turn`; rejecting text-parsing termination and arbitrary iteration caps as primary controls)
- **1.2** Orchestrate multi-agent systems with coordinator-subagent patterns (hub-and-spoke communication through coordinator, dynamic subagent selection, isolated subagent context)
- **1.3** Configure subagent invocation, context passing, and spawning (`Task` tool in coordinator `allowedTools` *[drift: renamed `Agent` in live docs]*, `AgentDefinition`, structured handoffs separating findings from metadata, parallel spawning)
- **1.4** Implement multi-step workflows with enforcement and handoff patterns (prompts alone have a **non-zero failure rate**; enforce mandatory prerequisites like identity verification before refunds programmatically)
- **1.5** Apply Agent SDK hooks for tool call interception and data normalization (`PostToolUse` for result transformation/normalization + outgoing tool-call interception hooks to enforce compliance rules like refund caps *[enrichment: live SDK names outgoing hook `PreToolUse`]*)
- **1.6** Design task decomposition strategies for complex workflows (preventing attention dilution; multi-pass per-file analysis + cross-file synthesis; fixed pipelines vs adaptive dynamic decomposition)
- **1.7** Manage session state, resumption, and forking (`--resume` for named session continuation, `fork_session` for branching exploratory paths, knowing when stale file/tool context warrants a fresh summary-seeded start)

### Domain 2: Tool Design & MCP Integration (18%)
- **2.1** Design effective tool interfaces with clear descriptions and boundaries (tool description as primary selection interface, splitting overlapping tools, explicit input formats, examples, edge cases, boundaries)
- **2.2** Implement structured error responses for MCP tools (MCP `isError: true` flag paired with app-level structured error metadata such as error category and `isRetryable` — transient vs validation vs business/policy vs permission; distinguishing protocol JSON-RPC errors from tool execution errors)
- **2.3** Distribute tools appropriately across agents and configure tool choice (scoping tools by agent role — guide illustrates ~4–5 focused tools per agent — and `tool_choice`: `"auto"`, `"any"`, forced `{"type": "tool", "name": "..."}` *[drift: forced/`any` returns 400 on Fable 5.2, Mythos 5.2, Opus 5.5, Sonnet 5.5, Fable 5.1, Mythos 5.1 and with manual extended thinking; Opus 5 and Haiku 5.5 still accept it; `"none"` is valid API enrichment absent from guide]*)
- **2.4** Integrate MCP servers into Claude Code and agent workflows (project-level `.mcp.json` vs user-level `~/.claude.json`, `${ENV_VAR}` secret expansion, exposing content catalogs via **MCP resources** for discovery, evaluating community MCP servers before building custom)
- **2.5** Select and apply built-in tools (`Read`, `Write`, `Edit`, `Bash`, `Grep`, `Glob`) effectively (`Grep` for content search, `Glob` for path patterns, `Edit` unique-anchor matching + fallback to `Read`/`Write`)

### Domain 3: Claude Code Configuration & Workflows (20%)
- **3.1** Configure `CLAUDE.md` files with appropriate hierarchy, scoping, and modular organization (user-level `~/.claude/CLAUDE.md`, project-level `.claude/CLAUDE.md` or root `CLAUDE.md`, and **directory-level** subdirectory `CLAUDE.md` files; files **concatenate** into context rather than overriding; `@path/to/import` modular imports; `/memory` inspection)
- **3.2** Create and configure custom slash commands and skills (project `.claude/commands/` & `.claude/skills/` vs user `~/.claude/`; `SKILL.md` frontmatter: `context: fork`, `allowed-tools` *[drift: guide frames as restricting; live docs say pre-approves while `disallowed-tools` restricts]*, `argument-hint`)
- **3.3** Apply path-specific rules for conditional convention loading (`.claude/rules/` with YAML `paths:` glob frontmatter so domain rules load conditionally without polluting global context)
- **3.4** Determine when to use plan mode vs direct execution (Plan Mode & **Explore** subagent for complex/ambiguous/multi-file architecture; direct execution for well-scoped deterministic edits)
- **3.5** Apply iterative refinement techniques for progressive improvement (concrete I/O examples, test-driven feedback loops covering edge cases & performance, **interview pattern** for clarifying requirements, grouping interacting issues vs. sequential independent fixes)
- **3.6** Integrate Claude Code into CI/CD pipelines (non-interactive `-p` flag, `--output-format json`, `--json-schema`, supplying **prior findings** to avoid duplicate review comments, explicit context & existing test files *[enrichment: live CI permissions]*)

### Domain 4: Prompt Engineering & Structured Output (20%)
- **4.1** Design prompts with explicit criteria to improve precision and reduce false positives (categorical severity/inclusion rules over vague adjectives like "be conservative")
- **4.2** Apply few-shot prompting to improve output consistency and quality (targeted input/output examples for ambiguous boundaries and edge cases)
- **4.3** Enforce structured output using tool use and JSON schemas (`tool_use` + strict JSON schemas as the guide's most reliable approach to eliminate JSON syntax errors; semantic validation still required *[drift: live API also offers `output_config.format`]*)
- **4.4** Implement validation, retry, and feedback loops for extraction quality (feeding validation errors back for self-correction, nullable fields instead of hallucinated defaults, `detected_pattern` tracking to separate systemic prompt flaws from one-off misses)
- **4.5** Design efficient batch processing strategies (Message Batches API: **50% cost savings**, **24-hour** processing window, **no multi-turn tool calling**, `custom_id` request correlation, and **batch SLA arithmetic** to verify whether async batching fits latency constraints)
- **4.6** Design multi-instance and multi-pass review architectures (fresh-context independent reviewer to eliminate self-confirmation bias; per-file analysis followed by cross-file integration pass; confidence-routed verification)

### Domain 5: Context Management & Reliability (15%)
- **5.1** Manage conversation context to preserve critical information across long interactions (mitigating lost-in-the-middle, extracting transactional state into persistent case-facts blocks, trimming verbose tool payloads)
- **5.2** Design effective escalation and ambiguity resolution patterns (explicit triggers: customer request, policy exceptions/gaps, inability to make meaningful progress — **NOT** self-reported confidence or sentiment-only proxies)
- **5.3** Implement error propagation strategies across multi-agent systems (structured error context returned to coordinator with failure type, attempted action, and partial results; avoiding silent suppression or total pipeline crash; distinguishing access failures from valid empty results)
- **5.4** Manage context effectively in large codebase exploration (scratchpads, targeted `Grep`/`Glob` before `Read`, subagent isolation, `/compact`, and **crash-recovery manifests** to resume long multi-file workflows cleanly)
- **5.5** Design human review workflows and confidence calibration (**calibrated field-level confidence** validated on labeled sets — contrasting with uncalibrated self-reported confidence in 5.2 — tracking accuracy by **document type and field**, stratified sampling)
- **5.6** Preserve information provenance and handle uncertainty in multi-source synthesis (explicit source attribution/URLs/dates, preserving conflicting claims with provenance rather than averaging away contradictions)

---

## The 6 Canonical Exam Scenarios

Every sitting draws **4 of these 6 scenarios** at random:

1. **Customer Support Resolution Agent** — Primary: Domains 1, 2, 5 *(target: 80%+ first-contact resolution while knowing when to escalate)*
2. **Code Generation with Claude Code** — Primary: Domains 3, 5
3. **Multi-Agent Research System** — Primary: Domains 1, 2, 5
4. **Developer Productivity with Claude** — Primary: Domains 2, 3, 1
5. **Claude Code for Continuous Integration** — Primary: Domains 3, 4
6. **Structured Data Extraction** — Primary: Domains 4, 5

---

## Explicitly Out of Scope (Official Guide v1.1 Appendix §17)

Our content linter blocks these so study time stays 100% focused on scored CCAR-F objectives:

- Fine-tuning or training custom models
- API authentication, billing, account management, OAuth, API key rotation
- Language- or framework-specific boilerplate beyond tool & schema configuration
- Deploying or hosting MCP servers (infrastructure, networking, containers)
- Claude's internal architecture, training process, weights, Constitutional AI, RLHF, safety training
- Embedding models or vector database implementation details
- Computer use (browser automation, desktop interaction) & vision/image analysis
- Streaming API / SSE implementation details
- Rate limiting, quotas, or pricing calculations *(note: Batch API 50% savings & SLA window arithmetic under 4.5 IS in scope)*
- Cloud provider configuration (AWS Bedrock, GCP Vertex, Azure)
- Performance benchmarking or model comparison metrics
- Prompt caching implementation details (beyond knowing it exists)
- Token counting algorithms or tokenization specifics
