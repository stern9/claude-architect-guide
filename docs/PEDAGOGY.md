# Education Flow & Study Strategy

CCAR-F tests **production architectural judgment** across 6 canonical enterprise scenarios under time pressure (~2 min/item). Passive reading and vocabulary flashcards fail; active decision-making, distractor diagnosis, spaced retrieval, and hands-on failure inspection succeed.

## The Core Learning Loop: Commit → Diagnose → Contrast → Revisit

1. **Commit First (Pre-Test & Predict):**
   - Read the scenario vignette (or use **Stem-First Mode** to lock onto the deciding constraint first).
   - Commit to your answer before revealing hints. For multiple-response items, evaluate every option independently against the decisive constraint (`Select N`, all-or-nothing scoring).
2. **Diagnose Every Distractor ("Miss Fingerprint"):**
   - Instant feedback leads with **the deciding fact**, followed by one concise line on *why each wrong option fails in production* and a direct Tier 0/1 citation.
   - Every miss is tagged with its reasoning habit (`Prompt-as-Guarantee`, `Over-Engineering / Hook Overkill`, `Wrong Layer / Scope`, `Silent Suppression / Context Loss`, `Convention / Drift Confusion`) to auto-build your **Top Blindspots** sheet.
3. **Contrast via "Flip the Constraint":**
   - Immediately after solving a scenario, tap **Flip Constraint** to change **one material fact** (e.g., *overnight batch → blocking pre-merge check*; *formatting slip → irreversible financial refund*; *uncalibrated escalation → calibrated field-level review routing*) and predict how the winning architecture changes.
4. **Spaced Revisit on Unseen Scenarios (FSRS-5):**
   - **FSRS-5** schedules **task statements / decision rules** (not memorized verbatim stems), interleaving across scenarios weighted toward the `27 / 18 / 20 / 20 / 15%` blueprint while letting mistakes drive daily review.

---

## Hybrid Phone + Laptop Split (~70% Phone / ~30% Desk)

- **Phone Micro-Sessions (5–10 min daily):** Daily Smart Queue, 60-second Task Briefs, Flip-the-Constraint drills, Drift Radar (`Guide v1.1` vs `Product Today`), and quick 15-question sprints.
- **Laptop Hands-On Labs (4 official prep exercises):** Deliberately build and **break** each core pattern once so the trace sticks:
  1. **Agentic Loop + Programmatic Compliance Gate** (Domains 1, 2, 5)
  2. **Claude Code Config, `.claude/rules/` Globs, Skills & Headless CI** (Domain 3)
  3. **Structured Extraction + Validation Retry + Batch SLA** (Domain 4)
  4. **Multi-Agent Coordinator + Isolated Subagents + Error Propagation** (Domains 1, 5)

---

## Honest Readiness Gates (No Fake Scaled Scores)

Anthropic does **not** publish its raw-to-scaled equating formula (`720/1000`), so this app refuses to invent fake predicted scaled scores. Instead, it tracks **honest, verifiable signals**:

1. **Blueprint Coverage:** All 30 task statements practiced and reviewed.
2. **Unseen Accuracy by Domain:** Target **≥ 85% overall** on unseen items with **no single domain below 75%** (our conservative heuristic, not an official guarantee).
3. **Worst-Draw 4-of-6 Scenario Accuracy:** Across all $\binom{6}{4} = 15$ possible 4-scenario exam draws, check your weakest draw so no unlucky combination catches you off guard.
4. **Exam Pacing:** Complete timed 60-question mocks in **≤ 110 minutes** (leaving 10+ minutes for flagged reviews).
