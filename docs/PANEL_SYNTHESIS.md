# 11-Model Research & Design Panel Synthesis (Validated)

**Panel Roster (11 models, identical read-only brief):**
- **Cloud (8, parallel):** `gpt-6.2-sol`, `gpt-6.2-astra`, `gemini-4-neon`, `gemini-4-carbon`, `gemini-4-hydrogen`, `claude-sonnet-5-5`, `claude-opus-5-5`, `claude-fable-5-2`
- **Local Ollama via Pi (3, sequential 1-at-a-time):** `ollama/qwen3.6:35b`, `ollama/gemma4:26b`, `ollama/inkling-2-mini:latest` *(note: local Ollama web API was offline/402, so local models analyzed our repo docs + learning science without web verification)*

---

## 1. Independent Fact-Check & Validation Audit

Every disputed claim and URL surfaced by the panel was verified directly against live primary sources on 2026-11-29.

### Verified Corrections Required in Our Existing Docs

| Doc | Finding (Verified Live) | Action Required |
|---|---|---|
| `README.md` / `BLUEPRINT.md` | Official Exam Guide is now **v1.1 (November 2026)** (`cc.sj-cdn.net/.../Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf`, HTTP 200). Same 5 weights (`27/18/20/20/15`), 30 tasks, 6 scenarios; changelog updates registration, ID, and support. | Update version from v1.0 → v1.1 and add PDF as Tier 0 source. |
| `PEDAGOGY.md` | `"~80% compliance"` is **false/unsupported**. Guide says *"non-zero failure rate"* (80% is Scenario 1's first-contact-resolution target). | Remove `"~80%"`; teach the actual invariant (prerequisites must be enforced programmatically). |
| `PEDAGOGY.md` | **Predicted scaled score (`800/1000`) is invalid** because Anthropic's raw-to-scaled equating is unpublished. | Report **raw unseen-item accuracy by domain**, task coverage, pacing, and **Worst-Draw (4 of 6) scenario accuracy**. |
| `PEDAGOGY.md` / `BLUEPRINT.md` | **`CLAUDE.md` files concatenate, they do NOT override** (`code.claude.com/docs/en/memory.md` verified verbatim). Import syntax is `@path/to/import`, not `@import`. | Replace "precedence/override" wording; explicitly include **directory-level `CLAUDE.md`** + `/memory`. |
| `BLUEPRINT.md` | Missing specific tested guide bullets: MCP **resources** & community servers (2.4); `isRetryable` app convention alongside MCP `isError` (2.2); **Explore** subagent (3.4); **interview pattern** (3.5); `--output-format json`, `--json-schema`, prior-findings reuse (3.6); `tool_use` + JSON Schema primary in guide vs `output_config.format` (4.3); `detected_pattern`, `custom_id`, 50% savings, 24h window, no multi-turn tool calls, batch SLA math (4.4–4.5); `/compact` & crash manifests (5.4); self-reported confidence wrong for escalation (5.2) vs calibrated field confidence right for review routing (5.5). | Expand `BLUEPRINT.md` to capture every tested bullet; label `tool_choice: none` and `output_config.format` as product-enrichment rather than guide core. |
| `SOURCES.md` | All 4 prompt-engineering URLs redirect to anchors on `claude-prompting-best-practices`; all `/engineering/*` links redirect to `/research/*`; `modelcontextprotocol.io/specification/latest` resolves to `2026-07-28`; `MCP: Advanced Topics` & `Intro to Agent Skills` are not on the official CCAR-F prep list. Missing: `tools-reference`, `common-workflows`, `agent-sdk/typescript`, `faq-certifications`, `claude-certification-exam-prep-courses`. | Clean all URLs, pin MCP spec date (`2026-07-28`), promote Exam Guide PDF to Tier 0, add missing Tier 1 links. |

### Verified "Exam Guide v1.1 vs. Product Today" Drift Table (Critical!)

Because CCAR-F v1.1 was authored against earlier docs while Claude Code & the Claude API kept evolving, **practitioners can lose exam points by answering from current docs alone** (and vice versa in production). Verified verbatim against live docs:

| Topic | Exam Guide v1.1 Framing | Live Product Docs Today (Verified) | How Our Tool Should Teach It |
|---|---|---|---|
| Subagent tool name (1.3) | `Task` tool in `allowedTools` | Renamed `Agent` (`Task` kept as alias) (`agent-sdk/subagents.md`) | Teach **both** with a `Guide / Today` badge. |
| Skill `allowed-tools` (3.2) | Framed as restricting tools | **Pre-approves** tools for the turn; does **not** restrict (`disallowed-tools` restricts) (`skills.md`) | Explicit Drift Card! |
| Custom commands (3.2) | `.claude/commands/` + `.claude/skills/` | Commands merged into skills (`.claude/commands/` still works) (`skills.md`) | Teach both paths cleanly. |
| Forced `tool_choice` (`any` / named) (2.3, 4.3) | Tested as standard structured-output enforcement | Returns **400** (`Forced tool use not supported`) on Claude 5.x models (`errors.md`) | Flag explicitly: exam tests `any`/forced; modern 5.x uses `output_config.format`. |
| Structured output (4.3) | Centers `tool_use` + JSON Schema | Promotes `output_config.format` | Primary: `tool_use` + JSON Schema; side-note modern API. |

### Hallucinations / Errors Caught in Panel Responses (Filtered Out)
- **`qwen3.6:35b`:** Falsely claimed `CLAUDE.md` precedence overrides (`local -> project -> user`) and conflated MCP `isError: true` across categories. *(Rejected — contradicted by live `memory.md` and MCP spec.)*
- **`inkling-2-mini`:** Repeated the unsupported `"~80% prompt compliance"` stat from our original `PEDAGOGY.md` and proposed keeping an `800/1000` scaled-score target. *(Rejected.)*
- **`gemini-4-neon`:** Questioned whether multiple-response items exist on CCAR-F based on some blogs. *(Resolved — official Exam Guide v1.1 confirms both MC and MR exist, and every MR item states how many options to select; all 12 official sample items happen to be single-select.)*

### Practical Exam Logistics Flagged by Panel
- **Eligibility check:** Registration requires a **Claude Partner Network corporate email** (`anthropic-partners.skilljar.com/page/faq-certifications`).
- **Retired mock:** The old official practice exam was retired; the **12 official sample items** (note: 10–11 of 12 are keyed `A` in the PDF — always shuffle!) + **4 official preparation exercises** are the only official practice.
- **Cancellation policy discrepancy:** Guide v1.1 says 1 hour before OnVUE vs. Pearson VUE FAQ saying 48 hours — confirm before booking.

---

## 2. Unanimous & Strong Consensus Across All 11 Models

| Dimension | Consensus | Agreement |
|---|---|---|
| **Portability & Packaging** | **Static, installable offline-first PWA** (Vite + TypeScript + Service Worker + versioned JSON content packs + IndexedDB). Zero required backend/auth. | **11 / 11** |
| **Storage & Sync Safety** | **IndexedDB + 1-tap versioned JSON Export/Import** (append-only review log with safe merge) to protect against iOS Safari/WebKit 7-day storage eviction and allow Mac ↔ Phone handoff without an account. | **10 / 11** *(only `gemma4` suggested Supabase)* |
| **Core Pedagogy** | **Judgment over trivia:** *Predict decisive constraint → Commit → Diagnose why each distractor fails → Revisit in a DIFFERENT scenario*. Drop vocabulary/definition flashcards. | **11 / 11** |
| **Spacing Algorithm** | **FSRS** scheduling **decision rules / task statements** (not verbatim questions, so you don't memorize stems), interleaved across scenarios rather than blocked chapters. | **10 / 11** |
| **Phone vs. Desk Split** | **Hybrid:** ~70–75% phone micro-sessions (5–8 min retrieval, diagnosis, pacing) + ~25–30% laptop hands-on labs (the 4 official guide exercises, deliberately breaking & inspecting traces). | **10 / 11** |
| **Multiple-Response Scoring** | Always show explicit **`Select N`**, require evaluating every option independently, and score **all-or-nothing** (conservative default since partial credit isn't published). | **9 / 11** |
| **Anti-Hallucination Pipeline** | **Typed Content-as-Code** with strict citation ledger (`taskId`, `scenarioId`, `sourceUrl`, verbatim quote, verification date, drift status) + **build-time link/scope linter** + **fresh-context blind-solver audit** before publishing. | **10 / 11** |
| **Mobile UI Ergonomics** | Dark-first, 17–18px readable text, `≥48px` thumb-zone answer cards & bottom Submit bar, **collapsible sticky scenario header** (goal + constraints pinned), no required swipe gestures, zero horizontal-scroll code. | **11 / 11** |

---

## 3. Genuine Design Trade-offs to Decide Together

1. **V1 Scope & Authoring Strategy**
   - *Lean Prototype First (Opus 5.5):* Fix docs, author **12 high-craft minimal-pair scenarios** across the 6 canonical scenarios, validate on your real phone, then scale to full bank.
   - *Complete Baseline Deck (Sonnet/Carbon/Neon):* Ship all **30 task-statement briefs + decision matrices + drift cards + 60-item bank** so full timed mocks work from day 1.
2. **Primary Navigation Frame**
   - *Task-First (`Today` / `Learn 30` / `Drill` / `Sim`)* — mirrors official blueprint coverage directly.
   - *Scenario-First (`Today` / `6 Scenarios` / `Traps & Drift` / `Sim`)* — mirrors how the actual exam clusters questions into 4 of 6 enterprise scenarios.
3. **Cross-Device Handoff**
   - *JSON Export/Import only* (simplest, rock-solid) vs. *JSON + QR/URL-hash instant snapshot* (Carbon/Hydrogen/Neon idea for instant Mac ↔ Phone jump without files or accounts).
4. **Source Reuse**
   - Leverage the verified official docs already fetched in `~/Documents/code/study-harness/content/sources/` + newly fetched Exam Guide v1.1 & updated URLs, OR fetch a clean standalone snapshot inside `claude-architect-guide/`.

---

## 4. Top Standout Ideas ("Unfair Advantages") Across the Panel

Ranked by consensus convergence + highest exam ROI:

1. **"Flip the Constraint" Minimal Pairs** *(independently proposed by 6 models: Neon, Astra, Sol, Sonnet 5.5, Opus 5.5, Fable 5.2)*
   - Same scenario, change **one constraint** (e.g., *overnight batch → blocking pre-merge CI*; *formatting slip → irreversible refund*; *self-reported escalation → calibrated review routing*) and watch the right architectural answer flip. Eliminates rote stem memorization and directly trains architectural judgment.
2. **"Drift Radar" / Guide-vs-Product Lens** *(Sonnet 5.5, Opus 5.5, Fable 5.2, Carbon, Neon)*
   - A dedicated toggle/deck flagging the exact 5 places where Exam Guide v1.1 differs from live Claude Code / API docs (`Task` vs `Agent`, `allowed-tools` pre-approval vs restriction, `.claude/commands/`, forced `tool_choice` on 5.x, `output_config.format`), so real-world Claude experience never costs you exam points.
3. **Personal "Miss Fingerprint" / Distractor Autopsy** *(Hydrogen, Sonnet 5.5, Opus 5.5, Fable 5.2, Carbon, qwen3.6, inkling-2-mini)*
   - Every miss is tagged by *reasoning habit* (`Prompt-as-Guarantee`, `Over-Engineering/Hook-Overkill`, `Wrong Layer`, `Context Pollution`, `Convention Confusion`). Builds a dynamic 2-minute **"Your Top 3 Blindspots"** pre-exam sheet—and **Astra's twist**: days later, re-serve your favorite wrong distractor in a *different scenario where it IS right*!
4. **Worst-Draw Readiness Engine ($\binom{6}{4} = 15$ Combinations)** *(Gemini 4 Carbon)*
   - Since every sitting draws 4 of 6 canonical scenarios, compute unseen accuracy across all 15 possible 4-scenario combinations and surface your **Worst-Draw Accuracy** so no bad draw surprises you on exam day.
5. **"Stem-First" Pacing Mode** *(Hydrogen, Neon, Carbon)*
   - Optional drill mode highlighting only the **final question sentence + hard constraints** for a few seconds before expanding the long scenario prose—directly training the #1 time-management technique for 60 dense questions in 120 minutes.
6. **"Spot the Production Bug" Config & Trace Mini-Debuggers** *(Neon, Astra, Sol, qwen3.6, Fable 5.2)*
   - Compact 6–10 line `CLAUDE.md`, `.mcp.json`, `SKILL.md`, or tool-call trace snippets where you tap the exact broken line or first violated invariant (e.g., missing `-p`, wrong scope path, silent error suppression).
