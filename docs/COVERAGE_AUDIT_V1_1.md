# Exam Guide v1.1 Coverage Audit

Audited **2026-12-01** against the live 42-page *Claude Certified Architect – Foundations Exam Guide v1.1* (`CCAR-F`, PDF generated 2026-11-17). All 30 task statements in §6 were checked bullet by bullet. The PDF was read from a temporary copy that has been deleted.

## Method and limits

- **Baseline:** the 30 briefs in `domains-1-2.ts` and `domains-3-4-5.ts` as they stood on 2026-11-29. D1–D2 deep dives are scored separately (next point).
- **Second score:** the same bullets with both deep-dive sets included: D1–D2 (this track) and D3–D5 (`domains-3-4-5-expansion.ts`, as saved 2026-12-01 13:04 CST by the parallel track). If that file changes later, its rows need a re-check.
- **Bullet count:** bullets were recovered from PDF line positions (240) and matched a separate manual count for all 30 tasks. Row labels are paraphrases, not guide text.
- **Covered:** every testable clause of the bullet is taught in a brief (its own, or one named by cross-reference). Missing illustrative examples do not lower the score.
- **Partial:** the main idea is taught but a testable clause is not. **Missing:** no brief teaches it.
- Scoring is one reviewer’s reading of the text. It measures what is taught, not whether learners retain it.
- Pointers: `rule` = oneLineRule, `MM` = mentalModel, `KMn` / `APn` = nth keyMechanic / antiPattern, `code` = codeSnippet.

## Summary

| Domain | Official bullets | Covered by briefs | Partial in briefs | Missing in briefs | Covered with deep dives |
|---|---:|---:|---:|---:|---:|
| D1 Agentic Architecture & Orchestration | 48 | 47 | 1 | 0 | **48/48** |
| D2 Tool Design & MCP Integration | 43 | 42 | 1 | 0 | **43/43** |
| D3 Claude Code Configuration & Workflows | 49 | 42 | 7 | 0 | **49/49** |
| D4 Prompt Engineering & Structured Output | 47 | 42 | 5 | 0 | **47/47** |
| D5 Context Management & Reliability | 53 | 44 | 5 | 4 | **53/53** |
| **Total** | **240** | **217** | **19** | **4** | **240/240 (100%)** |

The briefs alone left 23 bullets short (19 partial, 4 missing). The deep dives close 18 of them, and the five that remained open are now patched in both the briefs and the deep dives (`src/data/domains-3-4-5.ts`, `src/data/domains-3-4-5-expansion.ts`), so **all 240 bullets are covered (240/240, 100%)**. The columns for briefs show the baseline taken before those patches.

### Per task

| Task | Bullets | Covered by briefs | Partial | Missing | Open with deep dives |
|---|---:|---:|---:|---:|---:|
| 1.1 | 6 | 6 | 0 | 0 | 0 |
| 1.2 | 8 | 8 | 0 | 0 | 0 |
| 1.3 | 8 | 7 | 1 | 0 | 0 |
| 1.4 | 6 | 6 | 0 | 0 | 0 |
| 1.5 | 6 | 6 | 0 | 0 | 0 |
| 1.6 | 6 | 6 | 0 | 0 | 0 |
| 1.7 | 8 | 8 | 0 | 0 | 0 |
| 2.1 | 8 | 8 | 0 | 0 | 0 |
| 2.2 | 8 | 8 | 0 | 0 | 0 |
| 2.3 | 9 | 8 | 1 | 0 | 0 |
| 2.4 | 9 | 9 | 0 | 0 | 0 |
| 2.5 | 9 | 9 | 0 | 0 | 0 |
| 3.1 | 8 | 7 | 1 | 0 |0 |
| 3.2 | 9 | 7 | 2 | 0 |0 |
| 3.3 | 6 | 6 | 0 | 0 | 0 |
| 3.4 | 8 | 8 | 0 | 0 | 0 |
| 3.5 | 9 | 8 | 1 | 0 | 0 |
| 3.6 | 9 | 6 | 3 | 0 | 0 |
| 4.1 | 6 | 5 | 1 | 0 | 0 |
| 4.2 | 9 | 9 | 0 | 0 | 0 |
| 4.3 | 10 | 8 | 2 | 0 |0 |
| 4.4 | 8 | 8 | 0 | 0 | 0 |
| 4.5 | 8 | 7 | 1 | 0 | 0 |
| 4.6 | 6 | 5 | 1 | 0 | 0 |
| 5.1 | 10 | 8 | 1 | 1 |0 |
| 5.2 | 9 | 9 | 0 | 0 | 0 |
| 5.3 | 8 | 7 | 1 | 0 | 0 |
| 5.4 | 9 | 5 | 2 | 2 | 0 |
| 5.5 | 8 | 8 | 0 | 0 | 0 |
| 5.6 | 9 | 7 | 1 | 1 |0 |

## Domain 1: Agentic Architecture & Orchestration

| Bullet | Guide topic (paraphrased) | Briefs | With deep dives | Where in briefs / what they omit |
|---|---|---|---|---|
| 1.1-K1 | Loop lifecycle: send, inspect stop_reason, execute, return results | Covered | Covered | KM1, KM2, code |
| 1.1-K2 | Tool results appended to history so the model can reason | Covered | Covered | KM2 |
| 1.1-K3 | Model-driven decisions vs pre-configured decision trees | Covered | Covered | KM3 |
| 1.1-S1 | Continue on "tool_use", terminate on "end_turn" | Covered | Covered | rule, KM1 |
| 1.1-S2 | Add tool results to context between iterations | Covered | Covered | KM2, AP3 |
| 1.1-S3 | Avoid prose parsing, iteration cap as primary stop, text-content check | Covered | Covered | MM, AP1, AP2 |
| 1.2-K1 | Hub-and-spoke: coordinator owns communication, errors, routing | Covered | Covered | MM, KM1 |
| 1.2-K2 | Subagents have isolated context; no inherited history | Covered | Covered | KM2 |
| 1.2-K3 | Coordinator role: decompose, delegate, aggregate, choose subagents by complexity | Covered | Covered | MM, KM3 |
| 1.2-K4 | Risk of overly narrow decomposition | Covered | Covered | MM, AP3 |
| 1.2-S1 | Dynamically select subagents vs full pipeline | Covered | Covered | KM3, AP2 |
| 1.2-S2 | Partition scope by subtopic or source type | Covered | Covered | KM4 |
| 1.2-S3 | Iterative refinement: evaluate, re-delegate, re-synthesize | Covered | Covered | KM5 |
| 1.2-S4 | Route all communication through the coordinator | Covered | Covered | KM1, AP1 |
| 1.3-K1 | Task tool; allowedTools must include "Task" | Covered | Covered | KM1, DRIFT-01 |
| 1.3-K2 | Context passed explicitly; no inheritance or shared memory | Covered | Covered | KM3 |
| 1.3-K3 | AgentDefinition: description, system prompt, tool restrictions | Covered | Covered | KM2 |
| 1.3-K4 | Fork-based session management for divergent approaches from a shared baseline | **Partial** | Covered | Taught only in 1.7 and pair-1-3-subagent, not linked to spawning; **closed in deep dive 1.3** |
| 1.3-S1 | Complete prior findings in the subagent prompt | Covered | Covered | KM3, AP1 |
| 1.3-S2 | Structured data separating content from metadata | Covered | Covered | KM4 |
| 1.3-S3 | Parallel subagents: several Task calls in one response | Covered | Covered | KM5, AP2 |
| 1.3-S4 | Coordinator prompts state goals and quality criteria, not procedure | Covered | Covered | KM5 |
| 1.4-K1 | Programmatic enforcement vs prompt guidance for ordering | Covered | Covered | MM, KM1 |
| 1.4-K2 | Prompt instructions alone have a non-zero failure rate | Covered | Covered | KM1, AP1 |
| 1.4-K3 | Structured handoff protocols for mid-process escalation | Covered | Covered | KM4 |
| 1.4-S1 | Prerequisites that block downstream calls | Covered | Covered | KM2, code |
| 1.4-S2 | Multi-concern decomposition, parallel with shared context, unified resolution | Covered | Covered | KM3 |
| 1.4-S3 | Handoff summary for humans who lack the transcript | Covered | Covered | KM4, KM5, AP3 |
| 1.5-K1 | PostToolUse hooks transform results before the model | Covered | Covered | KM3 |
| 1.5-K2 | Hooks that intercept outgoing calls to enforce compliance | Covered | Covered | KM1 |
| 1.5-K3 | Deterministic guarantees (hooks) vs probabilistic compliance (prompts) | Covered | Covered | KM5 |
| 1.5-S1 | PostToolUse normalizes Unix time, ISO 8601, numeric codes | Covered | Covered | KM4 |
| 1.5-S2 | Interception blocks violations and redirects (e.g. escalation) | Covered | Covered | KM1, KM2 |
| 1.5-S3 | Choose hooks when rules require guaranteed compliance | Covered | Covered | KM5 |
| 1.6-K1 | Fixed pipelines (prompt chaining) vs dynamic adaptive decomposition | Covered | Covered | rule, KM1, KM2 |
| 1.6-K2 | Chaining reviews: per-file passes, then cross-file integration | Covered | Covered | KM3 |
| 1.6-K3 | Adaptive plans generate subtasks from what is discovered | Covered | Covered | KM2 |
| 1.6-S1 | Select the pattern that suits the workflow | Covered | Covered | MM, AP3 |
| 1.6-S2 | Split large reviews to avoid attention dilution | Covered | Covered | MM, KM3 |
| 1.6-S3 | Open-ended work: map structure, find high impact, adaptive priority plan | Covered | Covered | KM4 (legacy-tests example added in deep dive) |
| 1.7-K1 | --resume <session-name> | Covered | Covered | KM1 |
| 1.7-K2 | fork_session for independent branches from a baseline | Covered | Covered | KM2 |
| 1.7-K3 | Inform the agent about changed files when resuming | Covered | Covered | KM3 |
| 1.7-K4 | New session plus structured summary beats stale resume | Covered | Covered | KM4 |
| 1.7-S1 | Continue named investigations across work sessions | Covered | Covered | KM1 |
| 1.7-S2 | Fork to compare testing or refactoring approaches | Covered | Covered | KM2, AP2 |
| 1.7-S3 | Choose resume (mostly valid) vs fresh with summary (stale) | Covered | Covered | rule, KM4 |
| 1.7-S4 | Name specific file changes for targeted re-analysis | Covered | Covered | KM3, AP3 |

## Domain 2: Tool Design & MCP Integration

| Bullet | Guide topic (paraphrased) | Briefs | With deep dives | Where in briefs / what they omit |
|---|---|---|---|---|
| 2.1-K1 | Descriptions are the primary selection mechanism | Covered | Covered | KM1 |
| 2.1-K2 | Include input formats, example queries, edge cases, boundaries | Covered | Covered | KM2 |
| 2.1-K3 | Ambiguous or overlapping descriptions cause misrouting | Covered | Covered | MM (analyze_content vs analyze_document added in deep dive) |
| 2.1-K4 | System prompt keywords can create unintended associations | Covered | Covered | MM, KM5 |
| 2.1-S1 | Differentiate purpose, inputs, outputs, when to use | Covered | Covered | MM, KM2 |
| 2.1-S2 | Rename and re-describe to remove overlap | Covered | Covered | KM3 |
| 2.1-S3 | Split generic tools into purpose-specific contracts | Covered | Covered | KM4 (three-way split example added in deep dive) |
| 2.1-S4 | Review system prompts for overriding keyword instructions | Covered | Covered | KM5 |
| 2.2-K1 | MCP isError flag pattern | Covered | Covered | KM1 |
| 2.2-K2 | Transient vs validation vs business vs permission errors | Covered | Covered | KM2 |
| 2.2-K3 | Why uniform "Operation failed" prevents recovery | Covered | Covered | MM, AP1 |
| 2.2-K4 | Retryable vs non-retryable; metadata prevents wasted retries | Covered | Covered | KM3 |
| 2.2-S1 | Return errorCategory, isRetryable, human-readable description | Covered | Covered | rule, KM2, KM3 |
| 2.2-S2 | retriable: false plus customer-friendly explanation | Covered | Covered | KM3 |
| 2.2-S3 | Local recovery; propagate with partial results and attempts | Covered | Covered | KM4 |
| 2.2-S4 | Access failure vs valid empty result | Covered | Covered | KM5, AP2 |
| 2.3-K1 | Too many tools (18 vs 4-5) degrades selection | Covered | Covered | KM1 |
| 2.3-K2 | Agents misuse tools outside their specialization | Covered | Covered | KM2, AP1 |
| 2.3-K3 | Scoped access with limited cross-role tools | Covered | Covered | MM, KM2, KM4 |
| 2.3-K4 | tool_choice "auto", "any", forced selection | Covered | Covered | KM5, DRIFT-04 |
| 2.3-S1 | Restrict each subagent to role-relevant tools | Covered | Covered | KM2 |
| 2.3-S2 | Replace generic tools with constrained ones | Covered | Covered | KM3 (URL-validation detail added in deep dive) |
| 2.3-S3 | Scoped cross-role tool; complex cases through the coordinator | Covered | Covered | KM4 |
| 2.3-S4 | Force a tool first, then process later steps in follow-up turns | **Partial** | Covered | KM5 covers forcing; follow-up turns not stated; **closed in deep dive 2.3 and q-exp-2-3-3** |
| 2.3-S5 | "any" guarantees a tool call instead of text | Covered | Covered | KM5, AP3 |
| 2.4-K1 | Project .mcp.json vs user ~/.claude.json | Covered | Covered | KM1 |
| 2.4-K2 | Environment variable expansion for credentials | Covered | Covered | KM2 |
| 2.4-K3 | Tools from all servers discovered at connection, available together | Covered | Covered | KM5, drift note |
| 2.4-K4 | MCP resources as content catalogs | Covered | Covered | KM3 |
| 2.4-S1 | Shared servers in .mcp.json with variable expansion | Covered | Covered | KM1, KM2 |
| 2.4-S2 | Personal or experimental servers in ~/.claude.json | Covered | Covered | KM1 |
| 2.4-S3 | Enhance MCP descriptions so built-ins are not preferred | Covered | Covered | KM5 |
| 2.4-S4 | Community servers for standard integrations; custom for team-specific | Covered | Covered | KM4, AP3 |
| 2.4-S5 | Expose catalogs as resources to avoid exploratory calls | Covered | Covered | KM3 |
| 2.5-K1 | Grep for content search | Covered | Covered | KM1 |
| 2.5-K2 | Glob for path patterns | Covered | Covered | KM2 |
| 2.5-K3 | Read/Write for full files; Edit via unique text | Covered | Covered | rule, KM3 |
| 2.5-K4 | Read + Write fallback for a non-unique Edit | Covered | Covered | KM3, AP3 |
| 2.5-S1 | Select Grep for callers and error messages | Covered | Covered | KM1 |
| 2.5-S2 | Select Glob for naming patterns | Covered | Covered | KM2 |
| 2.5-S3 | Read then Write when no unique anchor exists | Covered | Covered | KM3 |
| 2.5-S4 | Incremental understanding: Grep, then Read | Covered | Covered | KM4, AP2 |
| 2.5-S5 | Trace wrappers: list exported names, search each | Covered | Covered | KM5 |

## Domain 3: Claude Code Configuration & Workflows

| Bullet | Guide topic (paraphrased) | Briefs | With deep dives | Where in briefs / what they omit |
|---|---|---|---|---|
| 3.1-K1 | User, project, and directory hierarchy | Covered | Covered | MM |
| 3.1-K2 | User-level settings are not shared by version control | Covered | Covered | KM4, AP1 |
| 3.1-K3 | @import syntax for modular files | Covered | Covered | KM3, code |
| 3.1-K4 | .claude/rules/ as an alternative to a monolithic file | Covered | Covered | Cross-covered in 3.3 MM, KM1 |
| 3.1-S1 | Diagnose hierarchy issues (new teammate) | Covered | Covered | AP1, pair-3-1-rules |
| 3.1-S2 | @import selectively per package, using maintainer domain knowledge | **Partial** | Covered (resolved) | Resolved: selective per-package `@import` added to 3.1 `keyMechanics` and the 3.1 deep dive |
| 3.1-S3 | Split large CLAUDE.md into topic files | Covered | Covered | Cross-covered in 3.3 KM1 |
| 3.1-S4 | /memory to verify loaded files | Covered | Covered | KM5 |
| 3.2-K1 | Project vs user command directories | Covered | Covered | KM1 |
| 3.2-K2 | SKILL.md frontmatter: context, allowed-tools, argument-hint | Covered | Covered | KM2, KM3, KM4 |
| 3.2-K3 | context: fork isolates skill output | Covered | Covered | MM, KM2 |
| 3.2-K4 | Personal variants under different names | Covered | Covered | KM5 |
| 3.2-S1 | Create project-scoped commands | Covered | Covered | KM1 |
| 3.2-S2 | Fork for verbose output or exploratory context (brainstorming alternatives) | **Partial** | Covered | Verbose output is taught; exploratory/brainstorming use is not |
| 3.2-S3 | allowed-tools to restrict tool access | Covered | Covered | KM3, DRIFT-02 |
| 3.2-S4 | argument-hint prompts for required parameters when invoked without arguments | **Partial** | Covered (resolved) | Resolved: no-argument trigger stated in 3.2 `keyMechanics` and deep dive (plus the live autocomplete-hint caveat) |
| 3.2-S5 | Skills (on demand) vs CLAUDE.md (always loaded) | Covered | Covered | MM, AP1 |
| 3.3-K1 | rules files with YAML paths globs | Covered | Covered | MM, KM2 |
| 3.3-K2 | Rules load only for matching files, saving context | Covered | Covered | MM, AP1 |
| 3.3-K3 | Globs beat directory CLAUDE.md for scattered files | Covered | Covered | KM4, AP2 |
| 3.3-S1 | Create path-scoped rules | Covered | Covered | code |
| 3.3-S2 | Apply conventions by file type anywhere | Covered | Covered | KM2 |
| 3.3-S3 | Choose rules over subdirectory CLAUDE.md | Covered | Covered | KM4 |
| 3.4-K1 | Plan mode for large, multi-approach, architectural work | Covered | Covered | MM |
| 3.4-K2 | Direct execution for simple, scoped changes | Covered | Covered | rule, MM |
| 3.4-K3 | Explore and design safely before committing | Covered | Covered | MM, AP1 |
| 3.4-K4 | Explore subagent isolates verbose discovery | Covered | Covered | KM3 |
| 3.4-S1 | Select plan mode for architectural implications | Covered | Covered | MM, KM5 |
| 3.4-S2 | Select direct execution for well-understood changes | Covered | Covered | MM, AP2 |
| 3.4-S3 | Use Explore to prevent context exhaustion | Covered | Covered | MM, KM3 |
| 3.4-S4 | Combine plan mode and direct execution | Covered | Covered | KM4 |
| 3.5-K1 | Concrete input/output examples | Covered | Covered | KM1 |
| 3.5-K2 | Test-driven iteration | Covered | Covered | KM2 |
| 3.5-K3 | Interview pattern | Covered | Covered | KM3 |
| 3.5-K4 | All issues together vs sequentially | Covered | Covered | KM4 |
| 3.5-S1 | Provide 2-3 input/output examples | Covered | Covered | KM1 |
| 3.5-S2 | Test suites cover expected behavior, edge cases, and performance requirements | **Partial** | Covered | Tests-first is taught; what the suite must cover, notably performance, is not |
| 3.5-S3 | Interview for unfamiliar domains | Covered | Covered | rule, MM, KM3 |
| 3.5-S4 | Specific test cases for edge cases (nulls) | Covered | Covered | KM5 |
| 3.5-S5 | Interacting issues in one message, independent ones sequentially | Covered | Covered | KM4, AP2 |
| 3.6-K1 | -p / --print for non-interactive mode | Covered | Covered | KM1 |
| 3.6-K2 | --output-format json and --json-schema | Covered | Covered | KM2 |
| 3.6-K3 | CLAUDE.md supplies testing standards, fixture conventions, review criteria | **Partial** | Covered | "Standards from CLAUDE.md" only; fixtures and review criteria unnamed |
| 3.6-K4 | Session isolation: the author session reviews poorly | Covered | Covered | KM5 |
| 3.6-S1 | Run CI with -p to prevent hangs | Covered | Covered | KM1 |
| 3.6-S2 | Structured findings for inline PR comments | Covered | Covered | KM2, pair-3-6-ci |
| 3.6-S3 | Prior findings; report only new or unaddressed issues | Covered | Covered | KM4 |
| 3.6-S4 | Supply existing test files so generation avoids duplicate scenarios | **Partial** | Covered | Mentioned in MM; the purpose (no duplicate tests) is not |
| 3.6-S5 | Document standards, valuable test criteria, fixtures to cut low-value tests | **Partial** | Covered | Not taught as a test-quality lever |

## Domain 4: Prompt Engineering & Structured Output

| Bullet | Guide topic (paraphrased) | Briefs | With deep dives | Where in briefs / what they omit |
|---|---|---|---|---|
| 4.1-K1 | Explicit criteria over vague instructions | Covered | Covered | rule, KM2 |
| 4.1-K2 | "Be conservative" does not improve precision | Covered | Covered | rule, AP1 |
| 4.1-K3 | High false-positive categories undermine trust in accurate ones | **Partial** | Covered | Disabling is taught (KM4); the trust spillover that justifies it is not |
| 4.1-S1 | Criteria for report vs skip | Covered | Covered | KM1, code |
| 4.1-S2 | Temporarily disable noisy categories | Covered | Covered | KM4 |
| 4.1-S3 | Severity criteria with code examples | Covered | Covered | KM3 |
| 4.2-K1 | Few-shot as most effective for consistent format | Covered | Covered | MM, AP2 |
| 4.2-K2 | Few-shot for ambiguous cases | Covered | Covered | rule, MM |
| 4.2-K3 | Examples generalize judgment to novel patterns | Covered | Covered | MM |
| 4.2-K4 | Few-shot reduces hallucination in extraction | Covered | Covered | KM4 |
| 4.2-S1 | 2-4 targeted examples with reasoning | Covered | Covered | KM1 |
| 4.2-S2 | Examples show the output format | Covered | Covered | KM2 |
| 4.2-S3 | Acceptable patterns vs genuine issues | Covered | Covered | KM3 |
| 4.2-S4 | Varied document structures | Covered | Covered | KM4 |
| 4.2-S5 | Varied formats to fix empty/null required fields | Covered | Covered | KM4 |
| 4.3-K1 | tool_use with JSON schema eliminates syntax errors | Covered | Covered | MM |
| 4.3-K2 | auto vs any vs forced | Covered | Covered | KM1 |
| 4.3-K3 | Schemas do not prevent semantic errors | Covered | Covered | rule, MM, AP1 |
| 4.3-K4 | Required vs optional; enum "other" plus detail | Covered | Covered | KM3, KM4, AP2 |
| 4.3-S1 | Schema as tool input parameters; read data from the tool_use response | **Partial** | Covered (resolved) | Resolved: schema-as-tool-input and reading `tool_use` stated in 4.3 `keyMechanics` and deep dive |
| 4.3-S2 | "any" when several extraction schemas exist and document type is unknown | **Partial** | Covered | "any" is defined; the trigger condition is not given |
| 4.3-S3 | Force a named tool before enrichment | Covered | Covered | KM1; ordering in 2.3 KM5 |
| 4.3-S4 | Nullable fields prevent fabrication | Covered | Covered | KM3, AP2 |
| 4.3-S5 | "unclear" and "other" plus detail enums | Covered | Covered | KM4, code |
| 4.3-S6 | Format normalization rules in the prompt | Covered | Covered | KM5 |
| 4.4-K1 | Retry with specific error feedback | Covered | Covered | KM1 |
| 4.4-K2 | Retries fail when information is absent | Covered | Covered | MM, KM2 |
| 4.4-K3 | detected_pattern for dismissal analysis | Covered | Covered | KM5 |
| 4.4-K4 | Semantic errors vs schema syntax errors | Covered | Covered | KM3; 4.3 MM |
| 4.4-S1 | Follow-up has document, failed output, errors | Covered | Covered | KM1 |
| 4.4-S2 | Identify when retries will not help | Covered | Covered | MM, KM2 |
| 4.4-S3 | Add detected_pattern fields | Covered | Covered | KM5 |
| 4.4-S4 | calculated_total vs stated_total; conflict_detected | Covered | Covered | KM3, KM4 |
| 4.5-K1 | 50% savings, up to 24h, no latency SLA | Covered | Covered | MM, KM1 |
| 4.5-K2 | Non-blocking vs blocking workloads | Covered | Covered | rule, AP1 |
| 4.5-K3 | No multi-turn tool calling in one request | Covered | Covered | KM4 |
| 4.5-K4 | custom_id correlation | Covered | Covered | KM3 |
| 4.5-S1 | Match API to latency requirement | Covered | Covered | rule, AP1 |
| 4.5-S2 | Submission frequency from the SLA | Covered | Covered | KM2, code |
| 4.5-S3 | Resubmit only failures, with modifications such as chunking oversized documents | **Partial** | Covered | Resubmission is taught; modifying or chunking before resubmission is not |
| 4.5-S4 | Refine the prompt on a sample first | Covered | Covered | KM5 |
| 4.6-K1 | Self-review limits: retained reasoning | Covered | Covered | MM, AP1 |
| 4.6-K2 | Independent review beats self-review instructions or extended thinking | **Partial** | Covered | Extended thinking appears only as a distractor in pair-4-6-review |
| 4.6-K3 | Per-file plus cross-file passes | Covered | Covered | KM2, KM3 |
| 4.6-S1 | Second independent instance | Covered | Covered | KM1 |
| 4.6-S2 | Per-file passes plus integration pass | Covered | Covered | KM2, KM3 |
| 4.6-S3 | Verification pass with self-reported confidence for calibrated routing | Covered | Covered | KM4 |

## Domain 5: Context Management & Reliability

| Bullet | Guide topic (paraphrased) | Briefs | With deep dives | Where in briefs / what they omit |
|---|---|---|---|---|
| 5.1-K1 | Progressive summarization risks | Covered | Covered | MM, AP1 |
| 5.1-K2 | Lost in the middle | Covered | Covered | MM, KM3 |
| 5.1-K3 | Tool results accumulate disproportionately | Covered | Covered | MM, AP2 |
| 5.1-K4 | Pass complete history in later requests | Covered | Covered | KM5 |
| 5.1-S1 | Case-facts block outside summarized history | Covered | Covered | KM1, code |
| 5.1-S2 | Structured issue data for multi-issue sessions | Covered | Covered | KM4 |
| 5.1-S3 | Trim tool outputs to relevant fields | Covered | Covered | KM2 |
| 5.1-S4 | Key findings first, explicit headers | Covered | Covered | KM3 |
| 5.1-S5 | Require subagent metadata: dates, source locations, methodological context | **Partial** | Covered | Dates and sources are in 5.6; methodological context appears nowhere |
| 5.1-S6 | Upstream agents return key facts, citations, relevance scores when downstream budgets are limited | **Missing** | Covered (resolved) | Resolved: relevance scores and the limited-budget trigger added to 5.1 `keyMechanics` and deep dive |
| 5.2-K1 | Triggers: human request, policy gap, no progress | Covered | Covered | MM |
| 5.2-K2 | Escalate immediately on demand vs offer to resolve | Covered | Covered | KM1, KM2 |
| 5.2-K3 | Sentiment and self-reported confidence are unreliable | Covered | Covered | AP1, AP2 |
| 5.2-K4 | Multiple matches need clarification | Covered | Covered | KM4 |
| 5.2-S1 | Explicit criteria with few-shot in the prompt | Covered | Covered | KM5 |
| 5.2-S2 | Honor explicit requests without investigating first | Covered | Covered | KM1 |
| 5.2-S3 | Acknowledge frustration; escalate if reiterated | Covered | Covered | KM2 |
| 5.2-S4 | Escalate when policy is ambiguous or silent | Covered | Covered | KM3 |
| 5.2-S5 | Ask for additional identifiers | Covered | Covered | KM4 |
| 5.3-K1 | Structured error context enables recovery | Covered | Covered | MM, KM1 |
| 5.3-K2 | Access failure vs valid empty result | Covered | Covered | KM3 |
| 5.3-K3 | Generic statuses ("search unavailable") hide context | **Partial** | Covered | Implied by MM; not named as an anti-pattern here (2.2 AP1 is tool-level) |
| 5.3-K4 | Silent suppression and full termination are anti-patterns | Covered | Covered | AP1, AP2 |
| 5.3-S1 | Return failure type, attempt, partial results, alternatives | Covered | Covered | KM1, code |
| 5.3-S2 | Distinguish access failures from empty results | Covered | Covered | KM3 |
| 5.3-S3 | Local recovery; propagate the unresolved | Covered | Covered | KM2 |
| 5.3-S4 | Coverage annotations in synthesis | Covered | Covered | KM4 |
| 5.4-K1 | Degradation symptoms: inconsistent answers, "typical patterns" instead of discovered classes | **Missing** | Covered | No brief names the symptoms |
| 5.4-K2 | Scratchpad files | Covered | Covered | KM2 |
| 5.4-K3 | Subagent delegation isolates verbose exploration | Covered | Covered | KM3 |
| 5.4-K4 | Crash recovery: each agent exports state to a known location; coordinator loads a manifest | **Partial** | Covered | Single-session manifest is taught; per-agent export and coordinator load are not |
| 5.4-S1 | Subagents investigate specific questions | Covered | Covered | KM3 |
| 5.4-S2 | Maintain and consult scratchpads | Covered | Covered | KM2 |
| 5.4-S3 | Summarize one phase, then inject into the initial context of the next phase's subagents | **Missing** | Covered | Not taught in any brief |
| 5.4-S4 | Manifests loaded on resume and injected into agent prompts | **Partial** | Covered | Loading is taught; injection into agent prompts is not |
| 5.4-S5 | /compact during extended exploration | Covered | Covered | KM4 |
| 5.5-K1 | Aggregate metrics can mask weak segments | Covered | Covered | MM, AP1 |
| 5.5-K2 | Stratified random sampling | Covered | Covered | KM3 |
| 5.5-K3 | Field-level confidence calibrated on labeled sets | Covered | Covered | rule, KM1 |
| 5.5-K4 | Validate by document type and field before automating | Covered | Covered | KM2 |
| 5.5-S1 | Ongoing stratified sampling | Covered | Covered | KM3 |
| 5.5-S2 | Analyze accuracy by type and field | Covered | Covered | KM2 |
| 5.5-S3 | Calibrate thresholds with labeled sets | Covered | Covered | KM1 |
| 5.5-S4 | Route low-confidence or contradictory items; prioritize capacity | Covered | Covered | KM4 |
| 5.6-K1 | Attribution lost during summarization | Covered | Covered | MM |
| 5.6-K2 | Claim-source mappings preserved and merged | Covered | Covered | MM, KM2 |
| 5.6-K3 | Annotate conflicting statistics | Covered | Covered | KM3, AP1 |
| 5.6-K4 | Temporal data prevents false contradictions | Covered | Covered | MM, KM1 |
| 5.6-S1 | Subagents output claim-source mappings | Covered | Covered | KM1, code |
| 5.6-S2 | Well-established vs contested sections; preserve source characterizations and methodological context | **Partial** | Covered | The split is taught; characterizations and methodology are not |
| 5.6-S3 | Complete document analysis with conflicts annotated; coordinator reconciles before synthesis | **Missing** | Covered (resolved) | Resolved: coordinator reconciles before synthesis, in 5.6 `keyMechanics` and deep dive |
| 5.6-S4 | Require publication or collection dates | Covered | Covered | KM1 |
| 5.6-S5 | Render by content type | Covered | Covered | KM5 |

## Domain 1–2 gaps fixed in this track

| Bullet | Absent from the brief | Fixed in |
|---|---|---|
| 1.3-K4 | Fork-based session management as part of subagent configuration | Deep dive 1.3 |
| 2.3-S4 | After forcing a tool first, handle later steps in follow-up turns | Deep dive 2.3, `q-exp-2-3-3` |

Guide examples that the briefs left out were also added: the `analyze_content` / `analyze_document` overlap and the three-way split (2.1), `load_document` URL validation (2.3), comprehensive tests for a legacy codebase (1.6), and comparing two testing strategies (1.7).

### Question coverage for the five previously uncovered tasks

| Task | Items | Focus |
|---|---:|---|
| 1.2 | 3 | Hub routing, isolated context, dynamic selection plus partitioning |
| 1.5 | 3 | `PostToolUse` normalization, block and redirect, hook proportionality |
| 1.6 | 3 | Attention dilution, cross-file integration pass, fixed vs adaptive |
| 2.1 | 3 | Descriptions plus prompt keywords, splitting a generic tool, input formats and boundaries |
| 2.3 | 3 | Role scoping, `"any"`, forced first call |
| 1.1, 1.3, 1.7 | 1 each | Model-driven loop, structured handoff, stale session |

This track audits *teaching* coverage. Item coverage per bullet was not audited, and some taught bullets have no item yet, for example 1.2-K4 (narrow decomposition; avoided here because official sample question 7 covers it), 1.2-S3 (refinement loop), and 2.3-S2 (constrained alternatives).

## Domain 3–5 gaps

### Resolved: the five previously open bullets

Each missing clause is now one `keyMechanics` entry in the brief (`src/data/domains-3-4-5.ts`) and a sentence in the deep dive (`src/data/domains-3-4-5-expansion.ts`).

| Bullet | Clause that was absent | Resolved in |
|---|---|---|
| 3.1-S2 | Selective per-package imports based on maintainer knowledge | 3.1 `keyMechanics` (`Use @import selectively…`) and 3.1 deep dive |
| 3.2-S4 | The trigger: invoked *without arguments* | 3.2 KM4 and 3.2 deep dive; `DRIFT_LEDGER.md` records that live Claude Code shows `argument-hint` as an autocomplete hint |
| 4.3-S1 | Where the extracted data is read from | 4.3 KM1 and 4.3 deep dive (`tool_use` block in the response) |
| 5.1-S6 | Relevance scores, and the trigger (limited downstream context budget) | 5.1 KM6 and 5.1 deep dive |
| 5.6-S3 | Order: reconcile *before* passing to synthesis | 5.6 KM5 and 5.6 deep dive |

### Closed by the D3–D5 deep dives, now also visible in briefs

3.2-S2, 3.5-S2, 3.6-K3, 3.6-S4, 3.6-S5, 4.1-K3, 4.3-S2, 4.5-S3, 4.6-K2, 5.1-S5 (through 5.6), 5.3-K3, 5.4-K1, 5.4-K4, 5.4-S3, 5.4-S4, 5.6-S2.

The four bullets scored Missing in the briefs were 5.1-S6, 5.4-K1, 5.4-S3, and 5.6-S3. All four now appear in visible `keyMechanics` (5.1 KM6, 5.4 KM6 and KM7, 5.6 KM5), so a learner who reads only briefs meets them. The remaining deep-dive-only bullets are enrichment, not gaps.

Also resolved for the Domain 1–2 briefs: 1.3-K4 (fork-based session management) is now a 1.3 `keyMechanics` entry and 2.3-S4 (relax `tool_choice` on follow-up turns) is now a 2.3 `keyMechanics` entry, both in `src/data/domains-1-2.ts`.

### Resolved: Guide §17 Appendix terms (outside the 240 bullets)

Both in-scope terms are now taught: **Pydantic** (validation-retry loops) in the 4.4 brief and deep dive, and **polling for batch completion** in the 4.5 brief and deep dive (`src/data/domains-3-4-5.ts`, `src/data/domains-3-4-5-expansion.ts`).

## Wording fixes: resolved

1. **`docs/BLUEPRINT.md` 3.5** no longer lists "progressive verification checkpoints"; it now matches the 3.5 bullets.
2. **`docs/BLUEPRINT.md` 3.6** marks live CI permissions as `[enrichment: live CI permissions]` rather than guide content.
3. **`docs/BLUEPRINT.md` 5.2** lists the guide's triggers (customer request, policy exceptions/gaps, inability to make meaningful progress); "policy cap" is no longer named as an escalation trigger.
4. **`docs/DRIFT_LEDGER.md` DRIFT-04** now names Fable 5.2, Mythos 5.2, Opus 5.5, Sonnet 5.5, Fable 5.1 and Mythos 5.1, plus manual extended thinking (`thinking: {type: "enabled"}`) on any model, as returning HTTP 400 for `any` and forced selection; Opus 5 and Haiku 5.5 still accept it. The same wording is mirrored in `docs/BLUEPRINT.md` (Task 2.3), `src/data/domains-1-2.ts` (Task 2.3 `driftNote`), `src/data/domains-1-2-expansion.ts` and `src/data/domains-3-4-5.ts` (`DRIFT-04`).

### Still a candidate (not a wording fix)

New drift candidate for 1.2 / 1.3, not among the DRIFT-06 to DRIFT-08 cards: live subagent docs now describe background execution by default, nested subagents (default depth limit 3), a fork subagent that inherits the parent conversation, and `SendMessage` between named agents. Ordinary subagents still start with fresh context, so the exam answers (isolated context, routing through the coordinator) are unchanged.

## Sources checked on 2026-12-01

The Exam Guide v1.1 PDF (§5, §6, §9, §17), plus the live pages cited in `domains-1-2-expansion.ts`. Every citation excerpt in that file was matched by script against its source text, after removing Markdown formatting and normalizing whitespace and quotation marks. The official sample questions were read only to make sure that no item reuses their scenarios or options.
