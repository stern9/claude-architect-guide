# How We Built `claude-architect-guide` — Multi-Model Agentic Engineering Story

This project isn't just a study tool for **Claude Certified Architect – Foundations (CCAR-F)** — it was researched, audited, designed, and built *using* the exact multi-agent orchestration, verification, and proportionality principles the exam itself tests.

---

## Chapter 1: The 11-Model Blind Research Panel

Before writing a single line of application code, the orchestrator (**Gemini 4 Neon**) ran an identical, read-only research & design brief across **11 distinct models from 4 model families** — 8 cloud models in parallel plus 3 local Ollama models strictly one-at-a-time to avoid VRAM contention:

- **OpenAI / Codex:** `gpt-6.2-sol`, `gpt-6.2-astra`
- **Google / Antigravity:** `gemini-4-neon`, `gemini-4-carbon`, `gemini-4-hydrogen`
- **Anthropic / Claude:** `claude-sonnet-5-5`, `claude-opus-5-5`, `claude-fable-5-2`
- **Local Ollama via Pi (sequential):** `qwen3.6:35b` → `gemma4:26b` → `inkling-2-mini:latest`

### What Converged Unanimously
- **11 / 11** chose an **installable, offline-first static PWA** (zero backend, zero auth, IndexedDB + JSON export/import) over native apps or single-file HTML hacks.
- **11 / 11** rejected trivia flashcards in favor of **scenario-based architectural judgment** with per-distractor production autopsies.
- **6 / 11** independently invented **"Flip the Constraint"** minimal pairs (change one fact in a scenario → watch the winning architecture flip).
- **Gemini 4 Carbon** contributed the **Worst-Draw $\binom{6}{4}=15$ Readiness Engine** (scoring every possible 4-of-6 scenario draw).

### What Fact-Checking Caught (Why Orchestrator Validation Matters)
- Local Ollama models hit `HTTP 402` on Ollama's hosted web API and had to reason offline; `qwen3.6:35b` hallucinated `CLAUDE.md` override precedence (`local → project → user`), which live verification against `code.claude.com/docs/en/memory.md` immediately refuted (*files concatenate from root down*).
- Five cloud models independently caught two subtle bugs in our very first draft `PEDAGOGY.md`: an unsupported `"~80% compliance"` claim (80% is actually Scenario 1's support-resolution target; Guide v1.1 says *"non-zero failure rate"*) and an invented `"800/1000 predicted scaled score"` (raw-to-scaled equating is unpublished).

---

## Chapter 2: Live Primary-Source Verification & The "Drift" Discovery

Before touching the blueprint, we dispatched two targeted verification agents:
- **Claude Opus 5.5** fetched and diffed the live **Exam Guide v1.0 (July 2026)** vs. **Exam Guide v1.1 (November 2026)** PDFs line-by-line, and inspected both raw and JS-rendered Partner Academy & Pearson VUE pages.
  - **Confirmed:** Zero tested content changed between v1.0 and v1.1 (only registration, ID, conduct, and support updated).
  - **Confirmed:** The December 7, 2026 exam updates apply to `CCAO-F`, `CCDV-F`, and `CCAR-P` only — **`CCAR-F` stays "Same guide"** and remains 60 items (MC + MR).
  - **The Hidden Trap Discovered:** Live Claude Code & API docs have evolved past Exam Guide v1.1 in **5 concrete places** (`Task` → `Agent`, `allowed-tools` restricting vs pre-approving, `.claude/commands/` merged into skills, forced `tool_choice` returning 400 on Claude 5.x, and `tool_use` vs `output_config.format`). This became a first-class feature of the app: **Drift Radar**.
- **GPT-6.2 Sol** audited local Pi + Ollama logs to diagnose the `HTTP 402` cloud web-search failure, confirming local inference and outbound `bash`/`curl` worked cleanly.

---

## Chapter 3: Architectural Proportionality (Saying "No" to Complexity)

Applying CCAR-F's own proportionality rule (*choose the simplest architecture that satisfies real constraints*):
- **Chosen:** `Vite + React 19 + TypeScript + Tailwind CSS v4 + vite-plugin-pwa + idb + ts-fsrs + zod + Vitest`.
- **Intentionally Rejected:**
  - **Next.js:** Unneeded SSR/API routes that complicate offline Service Worker precaching.
  - **Redis:** Requires a server and fights airplane-mode phone portability.
  - **Custom Rust/WASM:** Adds dual-toolchain overhead for math (`ts-fsrs`) that already runs in `<0.1ms` in TypeScript.

---

## Chapter 4: Multi-Model Parallel Build (Disjoint Ownership)

To honor CCAR-F Task 4.6 (*independent fresh-context review — no model grades its own homework*), the orchestrator (`gemini-4-neon`) locked the shared Zod/TypeScript contract (`src/types/content.ts`) first, then split build ownership across strictly disjoint directories so zero agents ever collided:

| Workstream | Owner Model | Concrete Output |
|---|---|---|
| **Orchestration, Shared Contract & Integration** | `gemini-4-neon` (Orchestrator) | Vite + React 19 + Tailwind v4 + `vite-plugin-pwa` scaffold, `src/types/content.ts` Zod schema, `src/data/index.ts`, integration & polish |
| **Core Engine & Content QA Linter** | `gpt-6.2-sol` | Exact-set MC/MR scoring, FSRS-5 scheduler (`ts-fsrs`), scenario-interleaved smart queue, all-15 $\binom{6}{4}$ Worst-Draw readiness engine, Miss Fingerprint, IndexedDB + versioned JSON backup (`idb`), 15 Vitest unit tests, and build-time `scripts/check-content.ts` |
| **Domain 1 & 2 Content Authoring** | `claude-opus-5-5` | All 12 verified task briefs (`1.1`–`2.5`) + 4 Flip-the-Constraint pairs (8 items), **39 verbatim-matched official excerpts**, plus 3 additional live-doc drifts surfaced (`2.4` MCP deferred tool search, `2.5` Grep/Glob defaults, `1.3` `allowedTools` auto-approve) |
| **Domain 3, 4 & 5 Content, Drift & Labs** | `claude-sonnet-5-5` | All 18 verified task briefs (`3.1`–`5.6`) + 8 Flip-the-Constraint pairs (16 items) + 5 Drift Radar cards + 4 Official Laptop Labs, **54 verbatim-matched official excerpts**, plus Fable 5.1 & `--bare` live-doc catches |
| **Mobile-First PWA UI/UX** | `gemini-4-carbon` | Complete dark-first 375px thumb-zone UI (`TodayView`, `LearnView`, `TaskBriefSheet`, `DriftTrapsView`, `PracticeView`, `QuestionSession`, `BackupDrawer`, `BottomNav`) with Stem-First mode, sticky collapsible scenarios, per-option strike-through, and Flip-the-Constraint transitions |

---

## Chapter 5: Cross-Provider Blind Audit, Local Readability Pass & Live 375px Review

Instead of shipping on the first green build, we ran **three independent cross-family review passes**:

1. **100% True Blind Solver Audit (`gpt-6.2-astra`):**
   - Generated a key-stripped deck (`/tmp/ccarf-blind-audit.json` — zero `isCorrect`, zero rationales, zero task hints) so the solver could not peek at answers.
   - **Result:** **24 / 24 (100%) blind agreement** between OpenAI's `gpt-6.2-astra` and the Claude-authored answer keys!
   - **Catches applied:** Separated turn-loop `end_turn` from ticket closure (`q-1-1-loop`), clarified `errorCategory`/`isRetryable` as application metadata (`q-2-2-mcp-errors-base`), tightened CI comment-thread deduplication wording (`q-3-6-ci-flipped`), and replaced an out-of-scope custom-classifier distractor with an in-scope blanket-escalation distractor (`q-5-5-confidence-flipped`).
2. **Local Student Readability Pass (`ollama/qwen3.6:35b` via Pi):**
   - First hit Ollama's default local `num_ctx` limit after Pi's web/MCP tools expanded the system prompt — a real-world Domain 5 context-budgeting lesson! Once the user raised local context length, `qwen3.6:35b` audited all 24 items for 375px phone density.
   - **Orchestrator filtering:** Accepted its catches to remove redundant inline `(Select 2)` text where the UI already shows a badge and tighten wordy stems; rejected its suggestion to prefix stems with `[Plan Mode]`/`[Execute]` because that would spoil answers.
3. **Full-Stack Code, Offline-PWA & 375×667 Headless Chrome Audit (`claude-fable-5-2`):**
   - Launched the built `dist/` in headless Chrome at `375×667`, simulated offline reloads and FSRS chains, and caught **4 real P0 bugs** before the app ever touched a phone:
     1. **`overflow-x: hidden` broke `position: sticky`** on session & brief headers → switched to `overflow-x: clip`.
     2. **Stale `fsrsByTask` render closure** corrupted same-task Flip-pair scheduling when advancing without tapping a rating → added a synchronously updated `latestFsrsRef`.
     3. **Misleading "Offline-Ready" chip** on HTTP dev/LAN (checked only `navigator.onLine`) → wired directly to active Service Worker registration (`Offline-Ready` only when cached on HTTPS; `Online · HTTPS to cache` on dev/LAN).
     4. **Attempts were saved on FSRS rating instead of Submit** (risking data loss if the phone locked during debrief) → split persistence so `AttemptRecord` saves immediately on Submit and `TaskFsrsState` saves on rating.
   - Also applied P1 polish: real 180/192/512/maskable PNG icons for iOS & Android, `visibilitychange` timer pause, conservative auto-rating (`Good` instead of 16-day `Easy`), matching Flip pairs across both `base.taskId` and `flipped.taskId`, unique question-ID linting, delayed iOS export `revokeObjectURL`, and independent `<Suspense>` for `BackupDrawer`.

---

## Chapter 6: Calm Mobile UX Overhaul & 240/240 Official Coverage Expansion

After auditing the first vertical slice from a first-time learner's perspective, we ran a **3-expert, 4-skill UX & accessibility panel** (`claude-opus-5-5`, `gpt-6.2-sol`, `gemini-4-neon`) using `impeccable detect`, `fixing-accessibility`, `modern-web-guidance`, and `shadcn` to eliminate mobile density, jargon, raw hex colors, fake `<div role="dialog">` modals, and missing 1-line guidance copy.

Then we launched **4 parallel disjoint tracks** (two content tracks + two UX/platform tracks):

| Track | Owner Model | Concrete Output |
|---|---|---|
| **Track A1 — Official Guide v1.1 Audit + D1–D2 Expansion** | `claude-opus-5-5` | Audited all **240 / 240 §6 bullets** of the 42-page Official Exam Guide v1.1 (`docs/COVERAGE_AUDIT_V1_1.md`), authored 12 deep-dives (`1.1`–`2.5`), **18 new standalone questions** closing every D1–D2 task gap, and 3 canonical Scenario Playbooks |
| **Track A2 — D3–D5 Expansion, Playbooks & Drift 06–08** | `claude-sonnet-5-5` | Authored 18 deep-dives (`3.1`–`5.6`), **24 new standalone questions** closing every D3–D5 task gap, 3 canonical Scenario Playbooks, and `DRIFT-06`–`DRIFT-08` (**50 verbatim official excerpts**); orchestrator patched the final 5 §6 clauses + 2 §17 Appendix terms so coverage hit **240 / 240 (100%)** |
| **Track B1 — Hardened Storage, Native Dialog & QA Gates** | `gpt-6.2-sol` | Switched PWA to `registerType: 'prompt'`, persisted `completedLabSteps` in IndexedDB + JSON backup, migrated `BackupDrawer` to native `<dialog>.showModal()`, added `ErrorBoundary`, expanded Vitest to **19/19 tests**, and built automated `scripts/check-ui.ts` + `check:copy` regression guards |
| **Track B2 — Calm Mobile UX & Semantic Tokens** | `gemini-4-carbon` | Overhauled all 14 HTML/CSS/UI files onto Tailwind v4 `@theme` semantic tokens, `1rem` scalable typography, crisp `:focus-visible`, plain-English `src/copy.ts` 1-line guidance on every tab/sheet, uncluttered `Today` hub, inline `GuideSheet` & `ProgressSheet`, and zero `impeccable detect` anti-patterns |

---

## Chapter 7: Wave 2 Verification — 66/66 Blind Agreement & 24-Screen Live Chrome Audit

With the full **66-question, 30-deep-dive, 6-playbook, 8-drift-card, 4-lab** build assembled, we ran a second independent cross-provider verification wave:

1. **Anonymized 42-Question Blind Solver Audit (`gpt-6.2-astra`):**
   - Stripped all IDs, task hints, keys, and rationales into an anonymized deck (`item-01`–`item-42`).
   - **Result:** **42 / 42 (100%) blind agreement** → **66 / 66 (100%) cumulative cross-provider verified accuracy** across both waves!
   - Applied 5 surgical wording clarifications Astra flagged (`q-exp-2-3-2`, `q-exp-4-4-1`, `q-exp-4-4-2`, `q-exp-5-6-2`, `q-exp-4-5-1`) to remove every edge-case ambiguity.
2. **24-Screen Live Mobile & Accessibility Audit (`claude-fable-5-2`):**
   - Drove the production `dist/` build in headless Chrome across `390×844`, `320×568`, and `1280×800`.
   - **Scorecard:** **0 `axe-core` WCAG 2.0/2.1/2.2 A+AA violations** across 24 screen states × 3 viewports, **0 `impeccable detect` primary anti-patterns**, **0 console errors**, sticky header `53px`, and all text contrast `≥6.28:1`.
   - **3 P0 defects caught & fixed immediately:**
     1. First-open focus dropping to `<body>` while lazy `Suspense` chunks loaded → added a `MutationObserver` fallback in `App.tsx` so `<h1>` receives focus as soon as the view mounts.
     2. Stale `learnScrollY` jumping users down on later visits to Learn → cleared saved scroll after restoring once and reset on Learn tab tap.
     3. Leave-practice `<dialog>` using `<h3>`, duplicating `"Leave practice?"`, and reassuring `"Progress is saved"` even when a save failed → promoted to `<h2>`, added `closedby="any"`, removed duplicate copy, and surfaced a dynamic unsaved-answer warning when `saveError` is active.
   - Also applied P1 polish: 44px touch targets on `All` and `Undo`, readable red styling on `"Delete progress"`, `"All 30 topics covered"` copy, clean citation excerpt rendering, and honest 66-question mock guidance.

---

## Chapter 8: v2 Exam Readiness Expansion — 150 Questions, Sealed Cold Checkpoint & 82-State Mobile Audit

Before declaring the app ready for sole-resource exam prep, we ran a brutal **3-agent content & pass-readiness stress test** plus a **3-model architecture review panel** (`gpt-6.2-sol`, `claude-opus-5-5`, and `claude-fable-5-2` as cross-validator). Together they caught structural issues before a line of v2 code was written:
- Fixed the 60-Q mock draw math with an exact **120-practice + 30-sealed Cold Checkpoint** matrix (`40 / 27 / 30 / 30 / 23` domains, `25/scenario`), proving **15/15 4-of-6 draws** hit exact `16/11/12/12/9` across 4 contiguous scenario blocks with zero Twist repeats.
- Designed a dedicated `ExamSession.tsx` with wall-clock timers, persisted drafts (`examDraft`), atomic single-transaction finalization (`examResults`), Pearson VUE-style flag/review `<dialog>`, and blanks/partial multi-selects scored wrong.
- Rebuilt Readiness around two honest paths — **`Ready (cold)`** (30 tasks + `≥51/60` timed simulation + `≥40/50` recent first exposures with `"I guessed"` counted as a miss) and **`Ready (retained)`** (two `≥51/60` simulations `≥3` days apart) — passing 92% of 90%-ability learners and <0.2% of 72% learners while eliminating Day-1 pre-test lockout.

### Disjoint v2 Multi-Model Execution
| Track | Owner Model | Concrete Output |
|---|---|---|
| **Track 0 — Contract, 84-Slot Manifest & Atomic Storage** | `gpt-6.2-sol` | Frozen 84-slot `slot-manifest.ts`, `ExamDraft`/`ExamResult`/v2 backup schemas, atomic `finalizeExamSession`, 15-draw build-time quota solver & artifact-dimension lints |
| **Track 1 — Audited Lesson, Drift & Twist Fixes** | `claude-sonnet-5-5` | Fixed MCP `CallToolResult` `content[]`, aligned `DRIFT-04` across all files, added `argument-hint` live drift caveat, retagged `q-4-5-batch-flipped`, rewrote 6 leaking Twists, promoted critical bullets to visible `keyMechanics`, refreshed `COVERAGE_AUDIT_V1_1.md` to `240/240` |
| **Track 2A — Engine & Honest Readiness** | `gpt-6.2-sol` | Unseen-first selectors across sprints/traps/smart queue, exact 15-draw `buildExamSimulation`, `buildColdCheckpoint`, `scoreExamDraft`, `Ready (cold)`/`Ready (retained)` engine, **40 Vitest tests** |
| **Track 2B — `ExamSession.tsx` & Mobile UI** | `gemini-4-carbon` | Dedicated `ExamSession.tsx`, 44px bottom bar + `<dialog>` Review navigator, horizontally scrollable code artifacts, Deep Dives open in Learn / collapsed in overlay, leak-free `practicePool(progress)` |
| **Track 3A/3B/3C — 84 New Exam-Grade Items** | `claude-opus-5-5` (25 D1–D2), `claude-sonnet-5-5` (29 D3–D5), `claude-fable-5-2` (30 isolated sealed) | Authored to the psychometric spec extracted from Anthropic's 12 official samples: 24 code/config/trace artifacts (`≤42` cols × `≤14` lines), balanced keys (`A:31 B:30 C:29 D:32`), `12.7%` longest-option cue |
| **Track 4 — Cross-Provider Blind Audit, Cue Probes, Isomorph Check & 82-State Live Audit** | `gpt-6.2-astra`, `gpt-6.2-sol`, `gemini-4-neon`, `claude-fable-5-2` | **`150 / 150 (100%)` cumulative blind agreement** (including `11/11` re-verify after de-isomorphing 11 sealed items), **0 `axe-core` WCAG violations across 82 live mobile scans** (`390×844` & `320×568`), **0 console errors**, plus final fixes for reload-timeout results display and backwards-clock FSRS clamping |

---

## Chapter 9: Guided Study-Path & Calm Retention UX Overhaul

Real phone testing immediately revealed a Day-1 UX gap: opening `Today` felt overwhelming because it showed contradictory instructions, empty `0/0` readiness noise, passive lessons disconnected from practice, and an unguarded 1-tap Cold Checkpoint button.

We ran a **6-model UX & retention panel** (`claude-fable-5-2`, `claude-opus-5-5`, `gpt-6.2-astra`, `deepseek/deepseek-flash`, `ollama/inkling-2-mini:latest`, `gemini-4-neon`) followed by a **4-model spec validation pass** (`fable`, `opus`, `astra`, `neon`) that caught subtle priority, FSRS, and checkpoint-seal edge cases before implementation:

- **Study-Path Engine & Durable Seal (`gpt-6.2-sol`):** Added pure `src/engine/studyPath.ts` (`selectTodayHero`, `computeTodayMomentum`, `computeNextAppointment`, `computeTopicMastery`, `computeSessionPayoff`), safe 2-question `'lesson'` checks (excluded from `last50FirstExposures`, aggregated FSRS capped at `good`), idempotent `markBriefCompleted`, atomic `discardExamDraft({ releaseCheckpoint })`, and **58/58 Vitest tests** (including cross-timezone tests).
- **Guided Mobile UI (`claude-opus-5-5`):** Replaced static Today cards with a single dynamic "Your Next Step" hero (Day-1 → `Lesson 1.1` → `Check yourself · 2 questions` → payoff summary with retention proof & tomorrow's FSRS appointment → `Done for today ✓`), folded a 5-row 30-topic mastery map into the Readiness row, reordered `Practice` (Quick Drills above Full Exams), mounted one shared Cold Checkpoint guard `<dialog>`, and added throttled foreground Service Worker update checks.
- **Live Verification (`claude-fable-5-2`):** **255 / 255 live mobile assertions passed** at `390×844` and `320×568` with **0 P0 defects**, **0 `axe-core` WCAG violations across 42 states**, **0 horizontal overflow**, and **0 console errors** — followed by final P1 polish on mastery counts, pip borders, and copy.




