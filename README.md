# Claude Architect Guide (`CCAR-F`)

A phone-first, offline-capable study guide and active-recall trainer for the **Claude Certified Architect – Foundations (`CCAR-F`, Exam Guide v1.1, Nov 2026)** certification.

## What's Inside

- **100% Official Blueprint Coverage:** All **30 task statements** and **240 / 240 §6 bullets** from Exam Guide v1.1, with deep-dive explanations, worked examples, and checklists.
- **66 Scenario-Based Questions:** Covering all 30 tasks and all 6 canonical enterprise scenarios — including **12 Flip-the-Constraint pairs**, per-option rationales, and a timed mock simulator.
- **6 Scenario Playbooks & 4 Laptop Labs:** End-to-end architecture blueprints plus hands-on terminal labs synced to your local progress.
- **8 Drift Radar Cards:** Side-by-side alerts where **Exam Guide v1.1** differs from **live Claude Code / API behavior** (`Task` vs `Agent`, `allowed-tools`, `.claude/commands/`, forced `tool_choice` on Claude 5.x, `output_config.format`, MCP Tool Search, built-in `Grep`/`Glob`, `--bare`).
- **Offline-First Static PWA:** Zero backend, zero login. Progress lives in IndexedDB with FSRS-5 spaced repetition, all-15 $\binom{6}{4}$ Worst-Draw readiness scoring, and 1-tap JSON backup/restore.

## Exam Snapshot (`CCAR-F` v1.1)

| Attribute | Value |
|---|---|
| **Format** | 60 scenario-based items (multiple-choice + multiple-response) |
| **Scenarios** | 4 of 6 canonical enterprise scenarios per sitting |
| **Time & Passing** | 120 minutes · 720 / 1000 scaled score |
| **Domain Weights** | 27% / 18% / 20% / 20% / 15% across 5 domains (30 tasks) |
| **Guide Status** | Version 1.1 (Nov 2026) — unchanged by the Dec 7, 2026 updates to other tracks |

## Multi-Model Build Process

This guide was researched, built, and verified across multiple model families using disjoint ownership and independent blind review — no model graded its own work:

- **Research & Architecture:** An 11-model blind research panel (Claude, OpenAI, Gemini, and local Ollama models) converged on the offline PWA, Flip-the-Constraint pedagogy, and Worst-Draw readiness engine.
- **Content & Coverage Audit:** `claude-opus-5-5` audited all 240 official v1.1 bullets and authored Domains 1–2 + 3 playbooks; `claude-sonnet-5-5` authored Domains 3–5, 3 playbooks, 8 Drift cards, and 4 laptop labs.
- **Engine, Storage & Mobile UX:** `gpt-6.2-sol` built the FSRS-5/readiness engine, IndexedDB persistence, native dialogs, Vitest suite, and automated content/UI QA gates; `gemini-4-carbon` built the calm mobile-first Tailwind v4 UI; `gemini-4-neon` orchestrated specs and integration.
- **Independent Verification:** `gpt-6.2-astra` achieved **66 / 66 (100%) blind agreement** on key-stripped, anonymized question decks; `claude-fable-5-2` verified the live built app in headless Chrome across 24 screen states (**0 `axe-core` WCAG violations**, **0 `impeccable` anti-patterns**).

Full chronicle: [`docs/BUILD_STORY.md`](docs/BUILD_STORY.md) · Coverage audit: [`docs/COVERAGE_AUDIT_V1_1.md`](docs/COVERAGE_AUDIT_V1_1.md)

## Quick Start & Deploy

```bash
npm install
npm run dev -- --host   # local LAN preview (HTTP: no offline SW cache)
npm run check           # typecheck + 19 Vitest tests + content/copy/UI gates
npm run build           # production static PWA in dist/
```

Deploy `dist/` to **Vercel** or **Cloudflare Pages** (both auto-detect Vite: build command `npm run build`, output directory `dist`, zero config files required). Open the HTTPS URL on your phone and tap **Add to Home Screen** for full offline use.

## Reference Docs

- [`docs/BLUEPRINT.md`](docs/BLUEPRINT.md) — Verified domains, weights, 30 task statements, and §17 scope boundaries
- [`docs/DRIFT_LEDGER.md`](docs/DRIFT_LEDGER.md) — Exam Guide v1.1 vs. live product behavior
- [`docs/SOURCES.md`](docs/SOURCES.md) — Verified primary source registry
- [`docs/PEDAGOGY.md`](docs/PEDAGOGY.md) — Active-recall, FSRS-5, and readiness methodology
