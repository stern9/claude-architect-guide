# Claude Architect Guide (`CCAR-F`)

A phone-first, offline-capable study guide and active-recall trainer for the **Claude Certified Architect – Foundations (`CCAR-F`, Exam Guide v1.1, Nov 2026)** certification.

**Live App:** [https://claude-architect-guide.pages.dev](https://claude-architect-guide.pages.dev)

## What's Inside

- **100% Official Blueprint Coverage:** All **30 task statements** and **240 / 240 §6 bullets** from Exam Guide v1.1, with deep-dive explanations, worked examples, and always-visible decision checklists.
- **150 Scenario-Based Questions (`120 Practice + 30 Sealed Cold Checkpoint`):** Balanced to exact `27/18/20/20/15%` domain weights (`40/27/30/30/23`) and `25/scenario`, including **12 Flip-the-Constraint pairs** and **24 code/config/trace artifact debugging questions**.
- **Timed Exam Simulation & Cold Checkpoint:** True 4-of-6 **Exam Simulation (60 Q / 120 min)** with exact `16/11/12/12/9` domain quotas across 4 scenario blocks, wall-clock timer, persisted draft resume, and flag/review navigator — plus a one-time **30 Q / 60 min Cold Checkpoint** that stays sealed until submitted.
- **6 Scenario Playbooks & 4 Laptop Labs:** End-to-end architecture blueprints plus hands-on terminal labs synced to your local progress.
- **8 Drift Radar Cards:** Side-by-side alerts where **Exam Guide v1.1** differs from **live Claude Code / API behavior** (`Task` vs `Agent`, `allowed-tools`, `.claude/commands/`, forced `tool_choice` on newer models, `output_config.format`, MCP Tool Search, built-in `Grep`/`Glob`, `--bare`).
- **Offline-First Static PWA:** Zero backend, zero login. Progress lives in IndexedDB with FSRS-5 spaced repetition, honest `Ready (cold)` / `Ready (retained)` exam readiness, and 1-tap JSON backup/restore (v1 & v2).

## 7-Day Sprint

For candidates with a week or less to go. On first launch the Today tab asks **"How long until your exam?"** (default: 6 days from today at 16:00; change it later from Settings, or choose *I'm not on a 7-day sprint* to keep the regular study path).

- **Day N of 7:** the exam is Day 7. Today shows the day's theme, a countdown, a 7-day strip (tap to preview any day), and an ordered checklist. Each step has a one-line why, a time estimate, and a button that deep-links to the exact screen (a domain's lessons, a lab, a mock, the Cold Checkpoint, Mistake Patterns, the fact sheet, drift cards, or an external page).
- **Auto-ticks:** steps complete themselves when the app can tell (mock submitted, checkpoint taken, every lesson in a domain opened, lab marked done); everything else has a *Mark done* tick.
- **Late start:** with fewer than 7 days left, the remaining plan days are merged and only must-do steps are kept. If no full study day is left before the 48-hour planning deadline, Today shows a banner from the start with the exact planning deadline ("Plan to decide by …" or "Your 48-hour planning target has passed") and the official cut-offs below it. The same banner appears whenever the time left before the deadline is shorter than the unfinished steps listed up to the decision, and the Cold Checkpoint and go/no-go then move to the top of that day's list.
- **Fixed mocks:** *Mock Exam A* (Day 1, cold) and *Mock Exam B* (Day 6) are fixed 60-question forms, kept out of every practice pool until submitted. Once started, a fixed mock can be resumed or ended and submitted (blank answers count as wrong) but not discarded. Only the first sitting counts toward readiness; retakes are allowed but are not predictive.
- **Go/No-go:** a heuristic card from the Cold Checkpoint (≥26 Go · 22–25 Go only if Domain 1 first-try accuracy ≥80% and labs done · <22 reschedule). The checkpoint and card are placed on the latest study day whose local 14:00 is at or before the displayed **48-hour planning target** (Day 5 for most afternoon exams, Day 4 for most morning exams). In the 22–25 band the card shows **Pending** while labs are outstanding, links them and shows the time left until the planning deadline. The target is safe for both delivery modes; the official cut-offs (Pearson, updated 2026-12-04) are 48 hours for test-centre and 1 hour for online (OnVUE) appointments, so always check your booking confirmation. Rescheduling keeps your booked price; switching delivery mode means cancelling and rebooking at the current price.
- **How to use this app:** a 2-minute in-app guide (the **?** button on Today, highlighted as *New here?* until your first answer) covering the daily routine, where each tab's content lives, the five rules that keep scores honest, and backups.
- **Free study** opens the regular Today view without the daily cap; **Exam tips** and the **Must-memorize fact sheet** (Review tab) are always one tap away.
- Edit the plan in [`src/data/sprint-plan.ts`](src/data/sprint-plan.ts). Sprint settings, ticks, and opened lessons are included in backups.

## Exam Snapshot (`CCAR-F` v1.1)

| Attribute | Value |
|---|---|
| **Format** | 60 scenario-based items (multiple-choice + multiple-response) |
| **Scenarios** | 4 of 6 canonical enterprise scenarios per sitting |
| **Time & Passing** | 120 minutes · 720 / 1000 scaled score |
| **Domain Weights** | 27% / 18% / 20% / 20% / 15% across 5 domains (30 tasks) |
| **Guide Status** | Version 1.1 (Nov 2026) — unchanged by the Dec 7, 2026 updates to other tracks |

## Learning Resources & Sources Used

All study material, blueprints, and questions are grounded strictly in verified official sources (zero third-party dumps or NDA-recalled items):

- **Official Exam Guide & Program (Tier 0):**
  - [Claude Certified Architect – Foundations Exam Guide (v1.1, Nov 2026 PDF)](https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf)
  - [Anthropic Partner Academy — Certification Overview](https://anthropic-partners.skilljar.com/claude-certified-architect-foundations-certification) & [Official Prep Courses](https://anthropic-partners.skilljar.com/page/claude-certification-exam-prep-courses) (*Building with the Claude API*, *Claude Code in Action*, *Introduction to Model Context Protocol*)
  - [Pearson VUE Anthropic Program Page](https://www.pearsonvue.com/us/en/anthropic.html)
- **Primary Official Documentation (Tier 1):**
  - [Claude Agent SDK Docs](https://code.claude.com/docs/en/agent-sdk/overview) — agent loops, subagents, hooks, sessions, TypeScript SDK
  - [Claude Code Docs](https://code.claude.com/docs/en/common-workflows) — `CLAUDE.md` memory, settings, permissions, skills, subagents, hooks, headless CI, GitHub Actions, MCP
  - [Claude Developer Platform Docs](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices) — tool use, MCP connector, structured outputs, strict tool use, batch processing, context windows/editing, citations, errors
  - [Model Context Protocol Specification (`2026-07-28`)](https://modelcontextprotocol.io/specification/2026-07-28) & [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk)
- **Anthropic Engineering & Research Guides (Tier 2):**
  - [*Building Effective Agents*](https://www.anthropic.com/research/building-effective-agents)
  - [*How We Built Our Multi-Agent Research System*](https://www.anthropic.com/research/multi-agent-research-system)
  - [*Writing Effective Tools for Agents*](https://www.anthropic.com/research/writing-tools-for-agents)
  - [*Effective Context Engineering for AI Agents*](https://www.anthropic.com/research/effective-context-engineering-for-ai-agents)

Complete per-domain URL registry (all links live-verified `HTTP 200`): [`docs/SOURCES.md`](docs/SOURCES.md)

## Multi-Model Build Process

This guide was researched, built, and verified across multiple model families using disjoint ownership and independent blind review — no model graded its own work:

- **Research & Architecture:** An 11-model blind research panel (Claude, OpenAI, Gemini, and local Ollama models) followed by a 3-model v2 architecture review (`gpt-6.2-sol`, `claude-opus-5-5`, `claude-fable-5-2`) locked the offline PWA, 120+30 matrix, and honest readiness engine.
- **Content & Coverage Audit:** `claude-opus-5-5` audited all 240 official v1.1 bullets and authored Domains 1–2; `claude-sonnet-5-5` authored Domains 3–5, 8 Drift cards, and 4 laptop labs; `claude-fable-5-2` authored the isolated 30-item Cold Checkpoint.
- **Engine, Storage & Mobile UX:** `gpt-6.2-sol` built the FSRS-5/readiness engine, exact 15-draw simulation builder, atomic IndexedDB storage, 40 Vitest tests, and automated content/UI QA gates; `gemini-4-carbon` built `ExamSession.tsx` and the calm mobile-first Tailwind v4 UI; `gemini-4-neon` orchestrated specs and integration.
- **Independent Verification:** `gpt-6.2-astra` achieved **150 / 150 (100%) cumulative blind agreement** on key-stripped, shuffled decks; `gpt-6.2-sol` ran options-only and artifact-removed cue probes; `claude-fable-5-2` verified the live built app in headless Chrome across **82 mobile screen states** (`390×844` & `320×568`, **0 `axe-core` WCAG violations**, **0 console errors**).

Full chronicle: [`docs/BUILD_STORY.md`](docs/BUILD_STORY.md) · Coverage audit: [`docs/COVERAGE_AUDIT_V1_1.md`](docs/COVERAGE_AUDIT_V1_1.md)

## Quick Start & Deploy

```bash
npm install
npm run dev -- --host   # local LAN preview (HTTP: no offline SW cache)
npm run check           # typecheck + Vitest tests + content gates + the four fixed-mock part validators + UI gate
npm run check:guide -- <path to Exam Guide v1.1 text>   # optional: verify mock guide excerpts verbatim
npm run build           # production static PWA in dist/
```

Deploy `dist/` to **Vercel** or **Cloudflare Pages** (both auto-detect Vite: build command `npm run build`, output directory `dist`, zero config files required). Open the HTTPS URL on your phone and tap **Add to Home Screen** for full offline use.

## Reference Docs

- [`docs/BLUEPRINT.md`](docs/BLUEPRINT.md) — Verified domains, weights, 30 task statements, and §17 scope boundaries
- [`docs/DRIFT_LEDGER.md`](docs/DRIFT_LEDGER.md) — Exam Guide v1.1 vs. live product behavior
- [`docs/SOURCES.md`](docs/SOURCES.md) — Verified primary source registry
- [`docs/PEDAGOGY.md`](docs/PEDAGOGY.md) — Active-recall, FSRS-5, and readiness methodology
