# Exam Guide v1.1 vs. Live Product Docs — Drift Ledger

Verified verbatim on **2026-11-29** against Official Exam Guide v1.1 (`CCAR-F`, Nov 2026) and live `code.claude.com` / `platform.claude.com` documentation.

**Why this matters:** CCAR-F v1.1 was authored against earlier Claude Code & API docs. Experienced daily Claude builders can lose exam points by answering from today's live product behavior—and conversely can hit runtime errors in production if they copy exam-era syntax blindly. Our app teaches **both** transparently with `Exam Guide v1.1` vs `Product Today` badges.

| ID | Task(s) | Topic | Exam Guide v1.1 (Answer on Exam) | Live Docs Today (Production Reality) | Verified Source |
|---|---|---|---|---|---|
| `DRIFT-01` | `1.3` | Subagent spawning tool name | Coordinator `allowedTools` must include `"Task"` to invoke subagents. | Renamed `"Agent"` (`"Task"` remains supported as a legacy alias). | `code.claude.com/docs/en/agent-sdk/subagents` |
| `DRIFT-02` | `3.2` | `SKILL.md` `allowed-tools` semantics | Framed as **restricting** tool access during skill execution (e.g., limiting to read/write to prevent destructive actions). | **Pre-approves** listed tools for the turn without prompting; does **not** restrict other tools (`disallowed-tools` removes tools from the pool). | `code.claude.com/docs/en/skills` |
| `DRIFT-03` | `3.2` | `.claude/commands/` vs `.claude/skills/` | Treats custom slash commands (`.claude/commands/`) and skills (`.claude/skills/`) as parallel mechanisms. | Custom commands have been **merged into skills**; legacy `.claude/commands/` files still work, while skills add supporting scripts & frontmatter. | `code.claude.com/docs/en/skills` |
| `DRIFT-04` | `2.3`, `4.3` | Forced `tool_choice` (`any` / named tool) | Tested as standard reliable control to guarantee tool invocation / structured output (`auto`, `any`, `{"type":"tool","name":"..."}`). | Fable 5.2, Mythos 5.2, Opus 5.5, Sonnet 5.5, Fable 5.1, and Mythos 5.1 — plus manual extended thinking (`thinking: {type: "enabled"}`) on any model — return **HTTP 400** (`Forced tool use not supported`) for `any` or forced tool selection; Opus 5 and Haiku 5.5 still accept it. | `platform.claude.com/docs/en/api/errors#forced-tool-use-not-supported` |
| `DRIFT-05` | `4.3` | Guaranteed structured output mechanism | Centers `tool_use` with JSON schemas as the most reliable mechanism; `output_config` appears zero times in Guide v1.1. | Live Messages API promotes native `output_config.format` JSON schema structured outputs alongside strict tool use. | `platform.claude.com/docs/en/build-with-claude/structured-outputs` |

## Additional Subtle Wording Distinctions (Not Contradictions, Just Exam Precision)

- **`CLAUDE.md` composition (`3.1`):** Guide lists user (`~/.claude/CLAUDE.md`), project (`.claude/CLAUDE.md` or root `CLAUDE.md`), and **directory-level** subdirectory `CLAUDE.md` files (`CLAUDE.local.md` is not in the guide). Live `memory.md` clarifies that all discovered files **concatenate** from root down rather than overriding each other, and modular imports use `@path/to/import`.
- **Hooks naming (`1.5`):** Guide v1.1 explicitly names `PostToolUse` and refers generically to *"hook patterns that intercept outgoing tool calls"* (`PreToolUse` does not appear by name in the PDF, though it is the exact SDK hook name in live docs).
- **MCP error fields (`2.2`):** Protocol-level `isError: true` is part of the MCP tool-result spec (distinct from JSON-RPC protocol errors). Structured fields like `errorCategory` and `isRetryable` are **application-level conventions** taught by the guide, not mandatory MCP protocol fields.
- **Confidence scores (`5.2` vs `5.5`):** Uncalibrated **self-reported** confidence is a trap for escalation (`5.2`), whereas **calibrated field-level confidence** validated against labeled sets is the right mechanism for human-review routing (`5.5`).
- **MCP deferred tool loading (`2.4`):** Guide v1.1 states tools from all configured MCP servers are discovered and available at once; current Claude Code defers MCP tools through Tool Search by default to save context.
- **`argument-hint` (`3.2`):** Exam Guide v1.1 describes `argument-hint` as prompting developers for required parameters when the skill is invoked without arguments, whereas live Claude Code shows it as an autocomplete hint.
- **Built-in `Grep`/`Glob` defaults (`2.5`):** Guide v1.1 teaches choosing built-in `Grep` and `Glob` directly; on macOS, Linux, and WSL current Claude Code omits standalone `Grep`/`Glob` by default in favor of Bash search, and `Edit` also supports `replace_all`.
- **Headless `--bare` flag (`3.6`):** Current Claude Code docs recommend `--bare` for scripted CI runs, which skips automatic `CLAUDE.md` discovery unless explicitly passed.
