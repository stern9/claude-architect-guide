/**
 * Domains 3, 4 & 5 expansion: task deep-dives, 24 scenario questions, Scenario Playbooks
 * for scenarios 2, 5 and 6, and three extra Drift Radar cards.
 * All scenarios are original and synthetic. Citation excerpts are quoted from sources
 * listed in docs/SOURCES.md, as read on VERIFIED_AT.
 */
import type {
  Citation,
  DriftCard,
  QuestionItem,
  ScenarioPlaybook,
  TaskDeepDive,
} from '../types/content';

const VERIFIED_AT = '2026-12-01';

const GUIDE_URL =
  'https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf';
const CC = 'https://code.claude.com/docs/en';
const API = 'https://platform.claude.com/docs/en';
const PROMPTING = `${API}/build-with-claude/prompt-engineering/claude-prompting-best-practices`;
const RESEARCH = 'https://www.anthropic.com/research';

/** Tier 0: Official Exam Guide v1.1 */
const guide = (anchor: string, excerpt: string): Citation => ({
  title: 'CCAR-F Exam Guide v1.1',
  url: GUIDE_URL,
  anchor,
  excerpt,
  authority: 'exam-guide-v1.1',
  verifiedAt: VERIFIED_AT,
});

/** Tier 1: live official docs */
const docs = (title: string, url: string, anchor: string, excerpt: string): Citation => ({
  title,
  url,
  anchor,
  excerpt,
  authority: 'live-docs',
  verifiedAt: VERIFIED_AT,
});

/** Tier 2: Anthropic research and engineering guides */
const research = (title: string, slug: string, anchor: string, excerpt: string): Citation => ({
  title,
  url: `${RESEARCH}/${slug}`,
  anchor,
  excerpt,
  authority: 'anthropic-research',
  verifiedAt: VERIFIED_AT,
});

const memory = (anchor: string, excerpt: string) =>
  docs('How Claude remembers your project', `${CC}/memory`, anchor, excerpt);
const headless = (anchor: string, excerpt: string) =>
  docs('Run Claude Code programmatically', `${CC}/headless`, anchor, excerpt);
const prompting = (anchor: string, excerpt: string) =>
  docs('Prompting best practices', PROMPTING, anchor, excerpt);
const batchDocs = (anchor: string, excerpt: string) =>
  docs('Batch processing', `${API}/build-with-claude/batch-processing`, anchor, excerpt);

/* ------------------------------------------------------------------ */
/* 1. Task deep-dives                                                  */
/* ------------------------------------------------------------------ */

export const DOMAIN_3_4_5_DEEP_DIVES: Record<string, TaskDeepDive> = {
  '3.1': {
    explanation:
      'CLAUDE.md is context Claude reads, not enforced configuration. The guide names three levels: user (~/.claude/CLAUDE.md, only you), project (root CLAUDE.md or .claude/CLAUDE.md, shared through version control) and directory (a CLAUDE.md in a subfolder). Discovered files are concatenated, ordered from the filesystem root down to the working directory. Nothing is overridden, so two contradicting lines both reach the model and either may win. Files at and above the working directory load at launch; a subdirectory file loads when Claude reads files there. @path/to/import keeps files modular, resolves relative to the importing file and nests up to four hops. Imports organise text but do not save context, because imported content loads with its parent, so import selectively: each package’s CLAUDE.md pulls in only the standards its maintainers know apply to that package. When one person or session behaves differently, check which memory files are in play with /memory (current docs also point to /context to see what loaded). For rules that must never be broken, use permissions or hooks instead.',
    workedExample: {
      title: 'A payments team whose new hire gets different reviews',
      scenario:
        'A payments monorepo has a short root CLAUDE.md. A new engineer finds Claude writes errors in a different style from what their mentor sees, and the mentor remembers adding the error rules to their own ~/.claude/CLAUDE.md.',
      decision:
        'Move the shared error rules into the project CLAUDE.md, import the longer API standard with @docs/standards/api.md, commit both, and have each engineer check /memory.',
      why: 'The problem is who receives the instruction. User-level files never travel with git, while project files and their imports reach every clone, and /memory shows which files a person is working with.',
    },
    decisionChecklist: [
      'Who must receive this instruction: only me, everyone on the repository, or work in one directory?',
      'Am I assuming a nested file overrides a parent, when both are actually in context together?',
      'Is this universal enough to load every session, or should it be a path rule or a skill?',
      'Could /memory or /context show that the file I rely on is not loaded at all?',
    ],
  },
  '3.2': {
    explanation:
      'Commands and skills are on-demand procedures; CLAUDE.md is always-loaded standards. Scope decides the audience: .claude/commands/ and .claude/skills/ in the repository reach the whole team through version control, while the same folders under ~/.claude/ are personal. A personal variant should take a different name so teammates are unaffected. Three SKILL.md frontmatter keys are examinable. context: fork runs the skill in an isolated subagent that cannot see your conversation, so the instructions must stand alone; use it for verbose analysis or exploratory brainstorming. argument-hint prompts developers for required parameters when they invoke the skill without arguments (that is the Guide v1.1 framing; live Claude Code shows it as an autocomplete hint). allowed-tools is framed by Guide v1.1 as restricting tool access during execution. Live docs say it only pre-approves listed tools for that turn, and disallowed-tools or permission deny rules do the blocking. Live docs also report that custom commands have merged into skills, although existing command files still work.',
    workedExample: {
      title: 'A dependency audit that floods the session',
      scenario:
        'A team wants a shared dependency audit that reads hundreds of manifest lines. Developers run it mid-feature and then find Claude has lost track of what they were building. One developer also wants a stricter personal version.',
      decision:
        'Commit .claude/skills/dep-audit/SKILL.md with context: fork and argument-hint, and have that developer create ~/.claude/skills/dep-audit-strict/ under a new name.',
      why: 'Forking keeps search output in separate context and returns only the result. A differently named personal skill customises behaviour for one person without changing what the rest of the team runs.',
    },
    decisionChecklist: [
      'Should this load on demand (skill or command) or apply to every session (CLAUDE.md)?',
      'Project scope or user scope: who is supposed to get it after a git pull?',
      'Will the output be noisy enough that context: fork is needed, and does the skill stand alone?',
      'If the item says allowed-tools, am I answering the exam framing and not live behaviour by accident?',
    ],
  },
  '3.3': {
    explanation:
      'Files in .claude/rules/ are topic-specific instructions, one subject per Markdown file, discovered recursively. YAML frontmatter with a paths list of globs makes a rule conditional: it loads when Claude works with a matching file and stays out of context otherwise. A rule with no paths field loads at launch like project memory. Globs are the key advantage over subdirectory CLAUDE.md files, which are bound to one folder: **/*.test.tsx covers tests wherever they sit. When a rule misbehaves, debug the pattern first. In current docs a pattern is relative to the project directory, and src/components/*.tsx matches only direct children, while ** reaches nested folders. Frontmatter that fails to parse is ignored, so the rule loads unconditionally. Rules are still context rather than enforcement, so a loaded rule guides Claude but cannot block an action.',
    workedExample: {
      title: 'Migration rules that skip nested services',
      scenario:
        'A rule with paths: ["migrations/*.sql"] works for the top-level folder but is ignored when Claude edits services/billing/migrations/0042.sql, although the conventions are meant for every migration.',
      decision:
        'Change the glob to **/migrations/**/*.sql, start a fresh session, open a nested migration and confirm the rule appears in the loaded context.',
      why: 'The original pattern is anchored to one top-level folder. A recursive glob follows the file type across the tree, and verifying in a clean session proves the trigger rather than assuming it.',
    },
    decisionChecklist: [
      'Does the convention follow a file type or pattern spread across many folders?',
      'Does my glob actually match a deeply nested example path, not only the one I had in mind?',
      'Did I forget paths, or break the YAML, so the rule now loads every session?',
      'Is this a guideline, or something that needs a hook or permission rule to be guaranteed?',
    ],
  },
  '3.4': {
    explanation:
      'Choose the mode by how costly a wrong first move would be. Plan mode lets Claude read, search and propose without editing source until you approve; it suits large changes, several valid approaches, architectural decisions and multi-file work such as a library migration touching dozens of files. Direct execution suits a well-understood change with clear scope, such as a single-file fix with a stack trace or one added validation. Complexity already stated in the task is a reason to plan from the start, not after the first surprise. The Explore subagent is a read-only helper that absorbs verbose discovery and returns a summary, which protects the main context during multi-phase work. The two modes combine well: plan the migration, approve it, then execute directly. Enter plan mode with Shift+Tab or a /plan prefix in current Claude Code.',
    workedExample: {
      title: 'Swapping a date library across a booking product',
      scenario:
        'A booking product must replace its date library. Usage spans about fifty files, two replacement libraries are plausible, and timezone behaviour differs between them.',
      decision:
        'Start in plan mode, have Explore inventory the call patterns, compare the two options and approve a migration order, then execute that plan in direct mode with tests.',
      why: 'Choice of library and migration order are open design decisions spread over many files. Settling them before edits avoids reworking half-migrated code, and Explore keeps the inventory noise out of the main thread.',
    },
    decisionChecklist: [
      'Are there multiple plausible designs or unclear dependencies?',
      'Would the change touch many files, so a late discovery means rework?',
      'Is the cause, location and success check already known (then just execute)?',
      'Will discovery output be verbose enough to hand to the Explore subagent?',
    ],
  },
  '3.5': {
    explanation:
      'Iterate by improving the feedback signal, not by repeating the same prose louder. When a description is read inconsistently, give two or three concrete input and output pairs, including awkward cases such as nulls or malformed values. For behaviour you can verify, write tests first, covering expected behaviour, edge cases and performance needs, then paste the failures back so each iteration has an objective target. In an unfamiliar domain use the interview pattern: ask Claude to question you about cache invalidation, failure modes, concurrency or other considerations before it writes code. Finally, batch or sequence your feedback correctly. If several problems interact, describe them together in one detailed message so a fix for one does not undo another. If they are independent, fix and verify them one at a time so each change is easy to check.',
    workedExample: {
      title: 'An address cleaner that keeps drifting',
      scenario:
        'A team describes address normalisation in a paragraph. Claude returns a different format for unit numbers on each attempt, and rows with only a postcode are filled with guessed streets.',
      decision:
        'Send three input/output pairs, one showing a unit number and one showing a postcode-only row mapping to null, then add them as tests and iterate on the failures.',
      why: 'Examples settle the ambiguous format and show that missing data stays missing. Tests turn that agreement into a repeatable check, so later iterations cannot silently regress it.',
    },
    decisionChecklist: [
      'Would a few input/output examples remove the ambiguity that prose leaves?',
      'Is there a test or other objective check I can feed back as failures?',
      'Do I know the domain well enough, or should Claude interview me first?',
      'Do the open issues interact (one message) or stand alone (one at a time)?',
    ],
  },
  '3.6': {
    explanation:
      'A pipeline has no human to answer prompts, so run Claude Code with -p (--print), which processes the request and exits. For a script to consume results, add --output-format json with --json-schema and read structured_output, checking that the field exists. Grant the tools the job needs up front with permission flags. Each run starts without memory, so inject context deliberately: CLAUDE.md for testing standards, fixtures and review criteria; existing test files so generated tests do not duplicate coverage; and prior findings on re-review, asking for only new or still-unaddressed issues. Review code with an independent session, since the session that wrote it keeps the reasoning that justified it. Current docs recommend --bare for scripted runs; it skips automatic CLAUDE.md discovery, so you must then pass the needed context with flags.',
    workedExample: {
      title: 'Nightly test generation that repeats itself',
      scenario:
        'A nightly job asks Claude to write missing tests for changed modules. Most proposals duplicate scenarios already covered, and several ignore the shared fixtures the team maintains.',
      decision:
        'Run claude -p with the existing test files in context and document fixtures and what counts as a valuable test in CLAUDE.md, returning schema-shaped results.',
      why: 'The duplicates come from missing context, not weak wording. Showing current coverage and available fixtures lets the run aim at real gaps, and a schema gives the job a predictable result to post.',
    },
    decisionChecklist: [
      'Is the call non-interactive (-p) with the needed permissions granted in advance?',
      'Does a program read the output, requiring --output-format json and --json-schema?',
      'What must this fresh run be told: standards, existing tests, prior findings?',
      'If --bare is used, which context am I now responsible for passing in?',
    ],
  },
  '4.1': {
    explanation:
      'Precision improves when the model has a decision boundary it can apply. Instructions such as "be conservative" or "only report high-confidence findings" move no boundary, because the model still has to guess what counts. State which categories to report, such as bugs and security problems, and which to skip, such as minor style and local patterns. Prefer testable conditions: flag a comment only when the behaviour it claims contradicts what the code does. Give each severity level a definition plus a short code example so ratings stay consistent between runs. False positives cost trust: one noisy category makes developers ignore the accurate ones too. A practical move is to switch off the noisy category temporarily, keep the reliable ones running, and rewrite its criteria against a sample before turning it back on. Try this before adding extra models or filters.',
    workedExample: {
      title: 'A documentation checker nobody reads',
      scenario:
        'A CI check asks Claude to "make sure comments are accurate". It flags wording preferences on most pull requests, and engineers now dismiss every comment, including a real mismatch about retry behaviour.',
      decision:
        'Replace the instruction with: flag only when the stated behaviour contradicts the code. Add one reportable and one non-reportable example, and pause the style category.',
      why: 'A contradiction is something the model can check against the code, unlike general accuracy. Removing the noisy category restores trust while the remaining findings stay actionable.',
    },
    decisionChecklist: [
      'Does the prompt say what to report and what to skip, by category?',
      'Could two reviewers apply my criterion to the same line and agree?',
      'Does each severity level have a concrete example?',
      'Is one noisy category damaging trust enough to disable it while fixing it?',
    ],
  },
  '4.2': {
    explanation:
      'Few-shot examples are the guide’s answer when detailed instructions still give inconsistent results. Use two to four targeted examples aimed at the ambiguous boundary, not at the easy case, and include why the chosen action beats the plausible alternative. Reasoning lets the model generalise judgment to new situations instead of matching only the shown strings. To fix format drift, demonstrate the exact shape, for example location, issue, severity and suggested fix. To cut review false positives, pair an acceptable pattern with a genuine defect that looks similar. In extraction, show varied layouts, such as inline citations versus a bibliography or values buried in narrative, which reduces empty and invented fields. Current docs suggest three to five diverse examples wrapped in <example> tags; the guide’s figure is two to four, so answer with the guide’s range on the exam.',
    workedExample: {
      title: 'Lab reports with measurements in prose',
      scenario:
        'An extractor reliably reads results tables but returns null for dosage when a report states it informally in a sentence, such as "about half a gram twice a day".',
      decision:
        'Add three examples: a table, an informal sentence normalised to value and unit with a short rationale, and a report that truly omits dosage and returns null.',
      why: 'The examples teach how to read the new layout and also where the boundary lies, so the model extracts informal values without inventing them when they are absent.',
    },
    decisionChecklist: [
      'Have detailed instructions already failed to give consistent output?',
      'Do my examples target the hesitation cases and explain the choice?',
      'Is there a negative or "leave it empty" example next to the positive ones?',
      'Are the examples varied enough to avoid teaching an accidental pattern?',
    ],
  },
  '4.3': {
    explanation:
      'For the exam, tool_use with a JSON schema as the tool input is the most reliable way to get schema-compliant data and remove JSON syntax errors: define the schema as the tool’s input parameters, then read the extracted data from the tool_use block in the response. Know tool_choice: auto may answer in plain text; any forces some tool, useful when the document type is unknown and several schemas exist; a named tool forces that one, for example metadata extraction before enrichment. A schema cannot check meaning: totals can fail to add up and values can sit in the wrong field. Make fields optional or nullable when sources may lack them, so the model need not invent values. Add an "unclear" enum value, and "other" with a detail string. State normalisation rules for dates and units in the prompt. Live drift (DRIFT-04): the models listed in that card, and manual extended thinking, reject any and forced selection (Opus 5 and Haiku 5.5 still accept them), and output_config.format offers native JSON outputs.',
    workedExample: {
      title: 'Mixed claim forms of unknown type',
      scenario:
        'An insurer receives dental, vehicle and travel claims in one queue. Each has its own extraction schema, responses sometimes arrive as prose, and many forms omit a policy number.',
      decision:
        'Define one extraction tool per claim type, use tool_choice "any" (or auto with strict tools where forced use is rejected), and make policy_number nullable.',
      why: 'The queue needs a structured call without knowing the type in advance. Nullability keeps a missing policy number honest, and code still has to check that amounts and dates make sense.',
    },
    decisionChecklist: [
      'Do I need to prevent syntax errors, meaning errors, or both?',
      'auto, any or a named tool: must a tool be called, and do I know which?',
      'Can the source lack this value, so the field should be nullable?',
      'Is this the exam answer, or a live-model constraint such as rejected forced tool use?',
    ],
  },
  '4.4': {
    explanation:
      'A retry only helps when it carries new information. Send the original document, the failed extraction and the specific validation error, then let the model correct itself. This works for format mismatches, structural mistakes and misplaced values. It cannot recover information that is absent from the source, for instance a figure that lives in an attachment you never provided: return null or route to a person instead of looping. Tool use removes syntax errors, so your validators should target semantics (for example Pydantic validators in code). Extract calculated_total beside stated_total to expose mismatches, and add conflict_detected when the document contradicts itself. Never patch a failed field with a typical default, because it looks valid downstream. For review-style output, record detected_pattern on every finding, naming the code construct that triggered it, so dismissal data reveals systematic prompt flaws rather than isolated misses.',
    workedExample: {
      title: 'Purchase orders that fail the sum check',
      scenario:
        'Validation rejects orders whose line items do not add to the total. Some are misread quantities; others are scans whose second page was never uploaded.',
      decision:
        'Retry once with the document, failed JSON and the exact arithmetic error. If the missing page is the cause, flag the record and request the page without retrying further.',
      why: 'A misread number can be corrected from content already supplied. A page that was never provided cannot be reconstructed, so more attempts only invite a fabricated balancing figure.',
    },
    decisionChecklist: [
      'Is the needed information actually present in what I send?',
      'Does the retry include the document, failed output and the exact error?',
      'Is this a syntax problem (schema) or a meaning problem (validator)?',
      'Am I tracking patterns so a recurring failure gets fixed in the prompt?',
    ],
  },
  '4.5': {
    explanation:
      'The Message Batches API gives 50% cost savings with up to a 24-hour processing window and no guaranteed latency. Use it when nobody is blocked: overnight reports, weekly audits, nightly test generation. Keep blocking work, such as a pre-merge check, synchronous. Each request carries a unique custom_id; match results by it, never by order. Do the arithmetic before committing: worst case equals the wait until the next submission, plus 24 hours, plus your own post-processing. A 30-hour SLA with no other delay allows a gap of at most six hours, and the guide’s four-hour window leaves margin. Resubmit only failed or expired items, changing them if needed, such as chunking an oversized document. Poll the batch’s processing status until it ends before collecting results, and refine the prompt on a sample first. The guide says a batch request cannot execute tools mid-request and return results.',
    workedExample: {
      title: 'Contract summaries with a next-day promise',
      scenario:
        'A legal team promises summaries within 36 hours of upload. Post-processing takes up to 3 hours, and documents arrive continuously through the day.',
      decision:
        'Submit batches at most every 9 hours, choosing 8 to keep an hour spare, key each document with custom_id, and resubmit only errored or expired entries.',
      why: 'The worst case is 8 hours waiting, 24 processing and 3 post-processing, which is 35 hours. That fits the promise without paying synchronous prices for work nobody is waiting on.',
    },
    decisionChecklist: [
      'Is anyone blocked waiting for this result?',
      'Does submission wait + 24 hours + post-processing fit inside the SLA?',
      'Are results joined by custom_id, and only failures resubmitted?',
      'Would the design need my tool to run in the middle of a single request?',
    ],
  },
  '4.6': {
    explanation:
      'A session that generated code keeps the reasoning that justified each choice, so it tends to agree with itself. A second, independent instance with no generator history catches subtle problems better than self-review instructions or extended thinking. Large changes add a different failure: attention dilution, where some files get deep comments, others shallow ones, and identical code receives contradictory verdicts. Split the work into per-file passes for local issues, followed by a separate integration pass that follows data across files and checks interfaces. A further verification pass can ask the model to report confidence with each finding so review attention can be routed, provided the thresholds are calibrated before anyone relies on them. Match the architecture to the failure: independence fixes self-bias, splitting fixes dilution, and clearer criteria, not more passes, fix noisy output.',
    workedExample: {
      title: 'Generated API client that passed its own review',
      scenario:
        'Claude generates a client across nine files and reviews it in the same session. The review approves it, yet pagination parameters differ between the request builder and the response parser.',
      decision:
        'Start a fresh review instance, run one pass per file for local defects, then a cross-file pass that traces pagination fields from request to parser.',
      why: 'A fresh reviewer does not inherit the assumption that the two sides match, and the integration pass is the step that actually compares them rather than reading each in isolation.',
    },
    decisionChecklist: [
      'Is the reviewer free of the generator’s reasoning history?',
      'Is the change large enough that one pass would dilute attention?',
      'Which defects only appear when files are compared together?',
      'Before routing on confidence, have the thresholds been calibrated?',
    ],
  },
  '5.1': {
    explanation:
      'Context is limited working memory, and recall degrades as it grows. Progressive summarisation turns exact amounts, percentages, dates and customer expectations into vague phrases, so pull transactional facts into a structured case-facts block that is sent with every request, outside the summarised history. With several issues, keep one structured entry per issue. Tool results are a major source of bloat: an order lookup may return forty fields when five matter, so trim before the result accumulates. The lost-in-the-middle effect means material at the start and end of a long input is handled more reliably than the middle: put a key-findings summary first and label sections clearly. The API is stateless between calls, so pass the conversation history each time. When downstream agents have limited context budgets, upstream agents should return key facts, citations and relevance scores, with dates and sources, not long reasoning chains.',
    workedExample: {
      title: 'A hotel dispute that loses the numbers',
      scenario:
        'After forty turns about two bookings, the agent refers to "a recent charge" and no longer knows which reservation the guest was promised a partial refund on.',
      decision:
        'Maintain a case-facts block with one entry per booking holding reference, amount, date, status and promise, and trim reservation lookups to those fields.',
      why: 'The facts that drive decisions survive any summarising of the chat, separate entries stop the two bookings blending, and smaller tool results leave room for what matters.',
    },
    decisionChecklist: [
      'Which exact values would a summary blur, and are they pinned outside it?',
      'Are tool results trimmed to the fields this task uses?',
      'Is the key finding at the start, not buried mid-input?',
      'With multiple issues, is each tracked separately?',
    ],
  },
  '5.2': {
    explanation:
      'Write escalation as explicit policy. Valid triggers are a customer asking for a human, a policy exception or gap, and inability to make meaningful progress. An explicit request for a person is honoured immediately, without first investigating. A frustrated customer with a straightforward issue is different: acknowledge the frustration, offer the resolution, and escalate if they repeat that they want a human. When policy is silent or ambiguous, such as a competitor price match under a policy that covers only your own prices, escalate rather than improvise. When a lookup returns several matching customers, ask for another identifier instead of picking the likeliest. Put these criteria, with a few worked examples, in the system prompt. Sentiment scores and self-reported confidence are unreliable proxies: anger does not measure complexity, and a model can be confidently wrong.',
    workedExample: {
      title: 'Two accounts under one name',
      scenario:
        'A calm customer asks to cancel their plan. The lookup returns two accounts with the same name, one active family plan and one dormant individual plan.',
      decision:
        'Ask for an additional identifier such as the billing email before acting, and escalate only if identity still cannot be established or the customer asks for a person.',
      why: 'Choosing by recency or activity is a guess with an irreversible effect. One clarifying question resolves the ambiguity, while a handoff is reserved for the explicit triggers.',
    },
    decisionChecklist: [
      'Did the customer explicitly ask for a human?',
      'Does written policy actually cover this exact request?',
      'Can one clarifying identifier or question unblock progress?',
      'Am I tempted to use mood or self-rated confidence as the trigger?',
    ],
  },
  '5.3': {
    explanation:
      'A coordinator can only recover from what it is told. Subagents should handle transient faults themselves, for example by retrying a timeout, and propagate only what they cannot resolve, as structured context: failure type, what was attempted, partial results and alternative approaches. Two anti-patterns bracket this. Silent suppression returns an empty result marked successful, so the coordinator concludes nothing exists. Total termination throws away finished work because one source failed. A generic "search unavailable" status is little better, since it hides what could be tried next. Keep access failures distinct from valid empty results: a timeout or permission error calls for a retry or alternative decision, while a successful query with no matches is a real answer. When the system continues with partial data, the synthesis should annotate coverage, stating which findings are well supported and which areas have gaps.',
    workedExample: {
      title: 'A regulatory scan with one source down',
      scenario:
        'Three subagents search regulators in different regions. One portal returns repeated server errors after retries, having already yielded two relevant notices.',
      decision:
        'Return the failure type, query, the two notices and an alternative gazette source; let the coordinator try it or finish with an explicit gap for that region.',
      why: 'The finished work is preserved and the coordinator can choose. Readers can tell that the region was only partly checked instead of reading silence as the absence of new rules.',
    },
    decisionChecklist: [
      'Is this a failure to access, or a successful search with no matches?',
      'Did the subagent try local recovery before propagating?',
      'Does the error carry attempt, partial results and alternatives?',
      'Will the final output show the gap instead of hiding it or aborting?',
    ],
  },
  '5.4': {
    explanation:
      'Long exploration degrades: Claude starts citing "typical patterns" instead of the specific classes it found earlier. Locate before loading: Grep for content, Glob for path patterns, then Read only what matters, following imports from the entry points. Delegate noisy questions, such as finding all test files or tracing a refund flow, to subagents that return summaries while the main session coordinates. Keep a scratchpad file of key findings and consult it for later questions, because it survives context boundaries. Summarise one phase before spawning the next and inject that summary into the new prompt. Use /compact when discovery output has filled the context. For crash resilience, have agents export structured state to a known location; on resume the coordinator loads the manifest and injects it into agent prompts, so finished work is not repeated.',
    workedExample: {
      title: 'Mapping a legacy claims system over two days',
      scenario:
        'An engineer traces claim adjudication through a large unfamiliar codebase. By afternoon Claude gives generic answers about classes it named precisely that morning, and the machine may restart overnight.',
      decision:
        'Write findings to a scratchpad, hand flow tracing to subagents, compact when output piles up, and keep a manifest of traced and pending modules.',
      why: 'The files hold facts that compaction or restart would blur or lose. Subagents keep verbose reads away from the main thread, and the manifest says exactly where to continue.',
    },
    decisionChecklist: [
      'Have I searched with Grep or Glob before reading whole files?',
      'Which question can a subagent answer and return as a summary?',
      'Where are key findings written so they outlive this context?',
      'If the run died now, what would tell a new session where to resume?',
    ],
  },
  '5.5': {
    explanation:
      'A confidence number is only useful after you have measured what it predicts. Ask for confidence per field, then calibrate review thresholds with a labelled validation set. An overall figure such as 97% accuracy can hide a document type or field that fails badly, so check accuracy by document type and by field before reducing human review. Even after automating high-confidence items, keep stratified random sampling of them to measure the ongoing error rate and to catch new error patterns. Spend scarce reviewer time first on low-confidence extractions and on documents that are ambiguous or contradict themselves. Keep this separate from escalation in task 5.2: there, an uncalibrated self-rating is a poor reason to hand off a conversation; here, field scores validated against labels are a sound way to route review.',
    workedExample: {
      title: 'Automating shipping manifest checks',
      scenario:
        'Overall field accuracy is 98%, and a manager wants to drop review. Handwritten manifests are 4% of volume and their weight field has never been measured separately.',
      decision:
        'Break accuracy down by document type and field on labelled data, set thresholds per segment, and keep stratified sampling of auto-accepted items.',
      why: 'The small handwritten segment can be mostly wrong without moving the average. Segment results show where automation is safe, and sampling detects drift after review is reduced.',
    },
    decisionChecklist: [
      'Is accuracy known for each document type and field, not only overall?',
      'Were confidence thresholds set against labelled data?',
      'Is a stratified sample of high-confidence items still reviewed?',
      'Is this review routing (calibrated) or escalation (explicit triggers)?',
    ],
  },
  '5.6': {
    explanation:
      'Attribution disappears when a summary compresses findings without keeping the link between claim and source. Require subagents to emit structured claim-source mappings: claim, evidence excerpt, URL or document name, and publication or collection date, plus methodological context. The synthesis step must preserve and merge these mappings. When credible sources give different figures, report both with attribution rather than averaging them or silently picking one; a document-analysis agent can include both and annotate the conflict so the coordinator decides how to reconcile it before passing findings to synthesis. Dates matter because two numbers may reflect change over time, not disagreement. Structure reports so well-established findings are separate from contested ones, keep each source’s own characterisation, and note coverage gaps. Choose the form that fits the content: tables for financial figures, prose for news, structured lists for technical findings.',
    workedExample: {
      title: 'Two market share figures for one product',
      scenario:
        'An analyst report says a product holds 22% of a market and a trade body says 31%. One was collected in early 2025, the other in mid 2026 with a wider definition of the market.',
      decision:
        'Present both values with source, date and market definition in a table, mark the point as contested, and avoid producing a blended figure.',
      why: 'The gap may come from timing and definition. Keeping both with their context lets the reader judge, while an average would be a number that neither source ever reported.',
    },
    decisionChecklist: [
      'Can every claim still be traced to a named source after synthesis?',
      'Is each source dated, so change over time is not read as conflict?',
      'Are disagreements shown with both values rather than resolved silently?',
      'Are gaps and weak evidence labelled as such in the output?',
    ],
  },
};

/* ------------------------------------------------------------------ */
/* 2. Extra scenario questions                                         */
/* ------------------------------------------------------------------ */

const C = {
  guideExamples: guide(
    'Task Statement 3.5',
    'Concrete input/output examples as the most effective way to communicate expected transformations',
  ),
  guideInterview: guide(
    'Task Statement 3.5',
    'The interview pattern: having Claude ask questions to surface considerations the developer may not have anticipated before implementing',
  ),
  guideTdd: guide(
    'Task Statement 3.5',
    'Test-driven iteration: writing test suites first, then iterating by sharing test failures to guide progressive improvement',
  ),
  guideInteracting: guide(
    'Task Statement 3.5',
    'Addressing multiple interacting issues in a single detailed message when fixes interact',
  ),
  guideFormat: guide(
    'Task Statement 4.2',
    'Including few-shot examples that demonstrate specific desired output format (location, issue, severity, suggested fix) to achieve consistency',
  ),
  guideFewShotAmbiguous: guide(
    'Task Statement 4.2',
    'show reasoning for why one action was chosen over plausible alternatives',
  ),
  guideFewShotGeneralize: guide(
    'Task Statement 4.2',
    'How few-shot examples enable the model to generalize judgment to novel patterns rather than matching only pre-specified cases',
  ),
  guideVariedDocs: guide(
    'Task Statement 4.2',
    'Using few-shot examples to demonstrate correct handling of varied document structures',
  ),
  useExamples: prompting(
    'Use examples effectively',
    'Examples are one of the most reliable ways to steer Claude’s output format, tone, and structure.',
  ),
  guideRetry: guide(
    'Task Statement 4.4',
    'include the original document, the failed extraction, and specific validation errors for model self-correction',
  ),
  guideRetryLimits: guide(
    'Task Statement 4.4',
    'retries are ineffective when the required information is simply absent from the source document',
  ),
  guideNullable: guide(
    'Task Statement 4.3',
    'preventing the model from fabricating values to satisfy required fields',
  ),
  guideDetectedPattern: guide(
    'Task Statement 4.4',
    'Adding detected_pattern fields to structured findings to enable analysis of false positive patterns when developers dismiss findings',
  ),
  guideSemantic: guide(
    'Task Statement 4.3',
    'strict JSON schemas via tool use eliminate syntax errors but do not prevent semantic errors',
  ),
  guideTotals: guide(
    'Task Statement 4.4',
    'extracting "calculated_total" alongside "stated_total" to flag discrepancies',
  ),
  strictTools: docs(
    'Strict tool use',
    `${API}/agents-and-tools/tool-use/strict-tool-use`,
    'Overview',
    'Strict tool use guarantees type-safe parameters',
  ),
  guideSla: guide(
    'Task Statement 4.5',
    'Calculating batch submission frequency based on SLA constraints',
  ),
  batchSavings: batchDocs(
    'Message Batches API',
    'while reducing costs by 50 percent and increasing throughput',
  ),
  batchExpiry: batchDocs(
    'Batch limitations',
    'Batches expire if processing does not complete within 24 hours.',
  ),
  guidePaths: guide(
    'Task Statement 3.3',
    'Using glob patterns in path-specific rules to apply conventions to files by type regardless of directory location',
  ),
  globDirect: memory(
    'Path-specific rules',
    '`.tsx` files directly in the base directory\'s `src/components/`, not in subfolders',
  ),
  guideCaseFacts: guide(
    'Task Statement 5.1',
    'into a persistent "case facts" block included in each prompt, outside summarized history',
  ),
  guideSummaryRisk: guide(
    'Task Statement 5.1',
    'condensing numerical values, percentages, dates, and customer-stated expectations into vague summaries',
  ),
  guideTrim: guide(
    'Task Statement 5.1',
    'Trimming verbose tool outputs to only relevant fields before they accumulate in context',
  ),
  guidePosition: guide(
    'Task Statement 5.1',
    'Placing key findings summaries at the beginning of aggregated inputs and organizing detailed results with explicit section headers to mitigate position effects',
  ),
  contextRot: docs(
    'Context windows',
    `${API}/build-with-claude/context-windows`,
    'Understanding the context window',
    'This makes curating what’s in context just as important as how much space is available.',
  ),
  guideErrorContext: guide(
    'Task Statement 5.3',
    'Structured error context (failure type, attempted query, partial results, alternative approaches)',
  ),
  guideLocalRecovery: guide(
    'Task Statement 5.3',
    'Having subagents implement local recovery for transient failures and only propagate errors they cannot resolve',
  ),
  guideAccessVsEmpty: guide(
    'Task Statement 5.3',
    'The distinction between access failures (timeouts needing retry decisions) and valid empty results',
  ),
  guideCoverage: guide(
    'Task Statement 5.3',
    'Structuring synthesis output with coverage annotations indicating which findings are well-supported versus which topic areas have gaps due to unavailable sources',
  ),
  guideScratch: guide(
    'Task Statement 5.4',
    'Having agents maintain scratchpad files recording key findings, referencing them for subsequent questions to counteract context degradation',
  ),
  guideSubagentExplore: guide(
    'Task Statement 5.4',
    'Spawning subagents to investigate specific questions',
  ),
  guideGrep: guide(
    'Task Statement 2.5',
    'starting with Grep to find entry points, then using Read to follow imports and trace flows',
  ),
  guideManifest: guide(
    'Task Statement 5.4',
    'Designing crash recovery using structured agent state exports (manifests) that the coordinator loads on resume and injects into agent prompts',
  ),
  guideCompact: guide(
    'Task Statement 5.4',
    'Using /compact to reduce context usage during extended exploration sessions when context fills with verbose discovery output',
  ),
  exploreAgent: docs(
    'Create custom subagents',
    `${CC}/sub-agents`,
    'Built-in subagents: Explore',
    'This keeps exploration results out of your main conversation context.',
  ),
  noteTaking: research(
    'Effective Context Engineering for AI Agents',
    'effective-context-engineering-for-ai-agents',
    'Structured note-taking',
    'the agent regularly writes notes persisted to memory outside of the context window',
  ),
  guideClaimSource: guide(
    'Task Statement 5.6',
    'Requiring subagents to output structured claim-source mappings (source URLs, document names, relevant excerpts) that downstream agents preserve through synthesis',
  ),
  guideConflicts: guide(
    'Task Statement 5.6',
    'annotating conflicts with source attribution rather than arbitrarily selecting one value',
  ),
  guideDates: guide(
    'Task Statement 5.6',
    'requiring publication/collection dates in structured outputs to prevent temporal differences from being misinterpreted as contradictions',
  ),
  guideContested: guide(
    'Task Statement 5.6',
    'distinguishing well-established findings from contested ones',
  ),
  apiCitations: docs(
    'Citations',
    `${API}/build-with-claude/citations`,
    'Overview',
    'helping you track and verify the sources behind each response',
  ),
} satisfies Record<string, Citation>;

export const DOMAIN_3_4_5_EXTRA_QUESTIONS: QuestionItem[] = [
  /* ---------------------------- 3.5 ---------------------------- */
  {
    id: 'q-exp-3-5-1',
    variant: 'standalone',
    taskId: '3.5',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'A developer asks Claude Code to convert legacy shift-roster strings into a new JSON shape. Two rounds of longer prose instructions have produced three different treatments of overnight shifts and blank break times.',
    stem: 'What should the developer do next to get the intended transformation?',
    decisiveConstraint: 'Prose is being interpreted inconsistently for specific input cases.',
    options: [
      {
        id: 'A',
        text: 'Rewrite the description in stricter language and state that overnight shifts must be handled carefully',
        isCorrect: false,
        rationale: 'Stronger wording still leaves the expected output for each case undefined.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'B',
        text: 'Provide a few sample rosters with their exact expected JSON, including overnight and blank-break rows',
        isCorrect: true,
        rationale: 'Concrete input and output pairs pin down the behaviour the prose left open.',
      },
      {
        id: 'C',
        text: 'Ask Claude to produce several alternative converters and keep whichever one looks most reasonable',
        isCorrect: false,
        rationale: 'Picking by appearance never tells Claude what the correct result is.',
        trapIfWrong: 'uncalibrated-proxy-or-metric',
      },
      {
        id: 'D',
        text: 'Add a post-edit hook that rejects any converter file whose code does not mention overnight shifts',
        isCorrect: false,
        rationale: 'A hook that checks for a word adds machinery without defining the transformation.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.guideExamples, C.useExamples],
  },
  {
    id: 'q-exp-3-5-2',
    variant: 'standalone',
    taskId: '3.5',
    domainId: 'claude-code-config',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'An engineer who has never built a distributed job scheduler wants Claude to add one to an internal tool. They can describe the goal but suspect there are failure and concurrency questions they do not yet know to ask.',
    stem: 'Which opening move is most likely to surface the missing requirements?',
    decisiveConstraint: 'The domain is unfamiliar and the unknown considerations come before code.',
    options: [
      {
        id: 'A',
        text: 'Ask Claude to implement the simplest scheduler now and discover the gaps from later production incidents',
        isCorrect: false,
        rationale: 'Learning requirements from incidents is the most expensive way to find them.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'B',
        text: 'Give Claude input and output examples for one successful job and have it infer the remaining behaviour',
        isCorrect: false,
        rationale: 'A happy-path example cannot reveal retries, duplicate runs or crash handling.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'C',
        text: 'Write a long specification alone and instruct Claude to follow it exactly without asking anything',
        isCorrect: false,
        rationale: 'The engineer cannot specify considerations they have not yet recognised.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'D',
        text: 'Ask Claude to interview them about failure modes, concurrency and recovery before it writes any code',
        isCorrect: true,
        rationale: 'The interview pattern draws out design considerations ahead of implementation.',
      },
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.guideInterview],
  },
  {
    id: 'q-exp-3-5-3',
    variant: 'standalone',
    taskId: '3.5',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 2,
    scenarioBrief:
      'Claude is implementing a tiered discount calculator. Review notes say rounding and tier boundaries affect each other, behaviour must stay within a performance budget, and the developer has no automated checks yet.',
    stem: 'Which TWO practices will drive the most reliable improvement?',
    decisiveConstraint: 'Success is verifiable and two of the known problems interact.',
    options: [
      {
        id: 'A',
        text: 'Write tests for expected, edge and performance behaviour first, then feed failures back each round',
        isCorrect: true,
        rationale: 'Failing tests give every iteration an objective target.',
      },
      {
        id: 'B',
        text: 'Report the rounding issue now and mention the tier boundary only after rounding has been signed off',
        isCorrect: false,
        rationale: 'Sequencing interacting fixes lets the second one undo the first.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'C',
        text: 'Describe rounding and tier boundaries together in one message with the failing input values',
        isCorrect: true,
        rationale: 'Interacting problems need to be solved with both constraints in view.',
      },
      {
        id: 'D',
        text: 'Ask the same session to state that it has double-checked the arithmetic before it finishes',
        isCorrect: false,
        rationale: 'A stated self-check is not evidence that any case was executed.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'E',
        text: 'Add several reviewer agents that vote on whether each calculated discount seems plausible',
        isCorrect: false,
        rationale: 'Voting on plausibility is costlier and weaker than running exact tests.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.guideTdd, C.guideInteracting],
  },

  /* ---------------------------- 4.2 ---------------------------- */
  {
    id: 'q-exp-4-2-1',
    variant: 'standalone',
    taskId: '4.2',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A CI reviewer prompt lists in detail that each comment needs a location, the issue, a severity and a fix. Output still varies: some runs write paragraphs, some omit severity and some bury the fix.',
    stem: 'Which prompt change is most likely to make the comments consistent?',
    decisiveConstraint: 'Detailed format instructions already exist and still give inconsistent output.',
    options: [
      {
        id: 'A',
        text: 'Add two to four example findings written in the exact shape, covering a few different kinds of issue',
        isCorrect: true,
        rationale: 'Demonstrating the format is the reliable remedy once instructions alone have failed.',
      },
      {
        id: 'B',
        text: 'Expand the format section with a longer paragraph explaining why every field matters to developers',
        isCorrect: false,
        rationale: 'More prose repeats a technique that has already produced inconsistency.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'C',
        text: 'Run each review twice and publish whichever of the two outputs happens to be the longer one',
        isCorrect: false,
        rationale: 'Length says nothing about whether the required fields are present.',
        trapIfWrong: 'uncalibrated-proxy-or-metric',
      },
      {
        id: 'D',
        text: 'Add a second model call that rewrites any free-form review into the team’s comment layout',
        isCorrect: false,
        rationale: 'A rewrite stage adds cost and can distort findings before the prompt is fixed.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    driftNote:
      'The guide suggests 2-4 targeted examples; live prompting docs suggest 3-5. A schema can additionally enforce the field structure.',
    citations: [C.guideFormat, C.useExamples],
  },
  {
    id: 'q-exp-4-2-2',
    variant: 'standalone',
    taskId: '4.2',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A reviewer keeps flagging intentional catch-and-log blocks in background jobs as defects, while sometimes missing catch blocks that return an empty result and hide a real failure. The two look alike.',
    stem: 'What addition best teaches the reviewer to tell these cases apart?',
    decisiveConstraint: 'The boundary between acceptable and defective code is ambiguous.',
    options: [
      {
        id: 'A',
        text: 'Contrasting examples of an acceptable block and a defective one, each with the reason for its verdict',
        isCorrect: true,
        rationale: 'Paired cases with reasoning define the boundary and generalise to new code.',
      },
      {
        id: 'B',
        text: 'A dozen examples of obviously broken error handling so the defective side is thoroughly covered',
        isCorrect: false,
        rationale: 'Easy positives never show where the acceptable case begins.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'C',
        text: 'A rule telling the reviewer to ignore every catch block so that background jobs stop being flagged',
        isCorrect: false,
        rationale: 'Suppressing the whole construct also hides the genuine swallowed failures.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'D',
        text: 'A request that the reviewer report these findings only when it is highly confident they are bugs',
        isCorrect: false,
        rationale: 'A confidence instruction supplies no criterion for separating the two cases.',
        trapIfWrong: 'uncalibrated-proxy-or-metric',
      },
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.guideFewShotAmbiguous, C.guideFewShotGeneralize],
  },
  {
    id: 'q-exp-4-2-3',
    variant: 'standalone',
    taskId: '4.2',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'An extractor reads study reports well when methods sit under a Methodology heading. When the same details are woven into the introduction or results, the required methods fields often come back empty.',
    stem: 'Which change should the team try first?',
    decisiveConstraint: 'The information is present but arranged in structures the prompt never showed.',
    options: [
      {
        id: 'A',
        text: 'Retry every empty record with the identical prompt until the methods fields are eventually filled',
        isCorrect: false,
        rationale: 'An unchanged retry gives no new guidance and invites invented values.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'B',
        text: 'Make the methods fields strictly required and non-null so the model cannot leave any of them empty',
        isCorrect: false,
        rationale: 'Forcing a value encourages fabrication when a report truly lacks one.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'C',
        text: 'Build a separate parser for each journal’s layout before sending any report text to Claude',
        isCorrect: false,
        rationale: 'Per-layout parsers are heavy and brittle compared with teaching the variation.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'D',
        text: 'Add examples that extract correctly from headed sections and from details embedded in running text',
        isCorrect: true,
        rationale: 'Examples of varied document structure show where else the information lives.',
      },
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.guideVariedDocs, C.useExamples],
  },

  /* ---------------------------- 4.4 ---------------------------- */
  {
    id: 'q-exp-4-4-1',
    variant: 'standalone',
    taskId: '4.4',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'Tool-use extraction of freight invoices returns valid JSON, but code validation finds that some line items do not add up to the stated total. The full invoice text is available to the pipeline.',
    stem: 'How should the retry request be built?',
    decisiveConstraint: 'The source is available and the validator knows exactly what failed.',
    options: [
      {
        id: 'A',
        text: 'Resend the original prompt unchanged, since a second sample will often come out correct by chance',
        isCorrect: false,
        rationale: 'Without the error the model has nothing specific to correct.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'B',
        text: 'Send the invoice, the failed extraction and the specific mismatch so Claude can correct extraction errors or flag a source discrepancy',
        isCorrect: true,
        rationale: 'Evidence plus the exact error is what lets the model self-correct.',
      },
      {
        id: 'C',
        text: 'Send only the failed JSON and ask the model to adjust figures until the total balances',
        isCorrect: false,
        rationale: 'Without the source it can only invent numbers that satisfy the sum.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'D',
        text: 'Overwrite the stated total with the computed line sum in code and mark the record as passed',
        isCorrect: false,
        rationale: 'This hides an extraction or source error behind a manufactured match.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'guide-only',
    driftNote:
      'Guide-only: the retry-with-error-feedback recipe comes from the Exam Guide; it is a design practice, not a product feature.',
    citations: [C.guideRetry, C.guideRetryLimits],
  },
  {
    id: 'q-exp-4-4-2',
    variant: 'standalone',
    taskId: '4.4',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 2,
    scenarioBrief:
      'A lease extraction schema requires a security deposit amount. Some leases never state one because it is set in a side letter that is not supplied. Retries keep returning plausible round figures.',
    stem: 'Which TWO changes address this correctly?',
    decisiveConstraint: 'The value is absent from every document the model receives.',
    options: [
      {
        id: 'A',
        text: 'Raise the retry limit so the model has more attempts to locate the deposit in the lease',
        isCorrect: false,
        rationale: 'No number of attempts can find information that was never provided.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'B',
        text: 'Make the deposit field nullable and instruct the model to return null when it is not stated',
        isCorrect: true,
        rationale: 'The schema now allows an honest absence instead of forcing a value.',
      },
      {
        id: 'C',
        text: 'Default a missing deposit to one month of rent because most leases in the portfolio use that',
        isCorrect: false,
        rationale: 'A typical value becomes an unsupported fact that looks real downstream.',
        trapIfWrong: 'uncalibrated-proxy-or-metric',
      },
      {
        id: 'D',
        text: 'Skip retries for this case and flag the record to obtain the side letter or a human check',
        isCorrect: true,
        rationale: 'Only the missing document or a person can supply the true figure.',
      },
      {
        id: 'E',
        text: 'Tell the model in the system prompt that it must never guess, and keep the deposit field as a required non-null number',
        isCorrect: false,
        rationale: 'A required field still pushes toward a value despite the warning.',
        trapIfWrong: 'prompt-as-guarantee',
      },
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.guideNullable, C.guideRetryLimits],
  },
  {
    id: 'q-exp-4-4-3',
    variant: 'standalone',
    taskId: '4.4',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'Developers dismiss about a third of automated review findings. The team stores each comment as free text plus severity, and cannot tell whether dismissals cluster around particular code constructs.',
    stem: 'Which change best supports systematic improvement of the review prompt?',
    decisiveConstraint: 'The team needs to analyse which triggers produce dismissed findings.',
    options: [
      {
        id: 'A',
        text: 'Lower the severity of every finding so that developers feel less need to dismiss them',
        isCorrect: false,
        rationale: 'Relabelling severity hides the problem and explains no dismissal.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'B',
        text: 'Have the reviewer attach a confidence score and automatically delete the lowest-scoring comments',
        isCorrect: false,
        rationale: 'An unvalidated score filters blindly and shows no pattern.',
        trapIfWrong: 'uncalibrated-proxy-or-metric',
      },
      {
        id: 'C',
        text: 'Add a detected_pattern field naming the triggering construct and compare it with dismissals',
        isCorrect: true,
        rationale: 'Structured trigger data shows which criteria are systematically wrong.',
      },
      {
        id: 'D',
        text: 'After each dismissal, add a sentence to the prompt forbidding that exact comment text',
        isCorrect: false,
        rationale: 'Patching single instances never addresses the recurring cause.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'guide-only',
    driftNote:
      'Guide-only: detected_pattern is an application-defined schema field taught by the Exam Guide, not an API feature.',
    citations: [C.guideDetectedPattern],
  },

  /* ---------------------------- 5.1 ---------------------------- */
  {
    id: 'q-exp-5-1-1',
    variant: 'standalone',
    taskId: '5.1',
    domainId: 'context-management-reliability',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'A synthesis agent receives one long concatenation of findings from six subagents. Its reports reflect the first and last agents well but regularly omit important results from the third and fourth.',
    stem: 'Which change most directly counters this behaviour?',
    decisiveConstraint: 'Omissions track the position of material inside a long input.',
    options: [
      {
        id: 'A',
        text: 'Put a key-findings summary at the start and give each agent’s details a clearly headed section',
        isCorrect: true,
        rationale: 'Front-loading and explicit headers mitigate lost-in-the-middle position effects.',
      },
      {
        id: 'B',
        text: 'Move to a model with a much larger context window and keep the concatenated input unchanged',
        isCorrect: false,
        rationale: 'Extra capacity does not change where material sits or how it is organised.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'C',
        text: 'Tell the synthesis agent to pay equal attention to every part of the input before writing',
        isCorrect: false,
        rationale: 'An attention instruction cannot be relied on to remove a position effect.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'D',
        text: 'Cut the middle agents’ output to one line each so that less content can be overlooked there',
        isCorrect: false,
        rationale: 'Truncating by position discards the very findings that are being missed.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.guidePosition, C.contextRot],
  },
  {
    id: 'q-exp-5-1-2',
    variant: 'standalone',
    taskId: '5.1',
    domainId: 'context-management-reliability',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief:
      'A furniture retailer’s support agent summarises older turns to stay within context. Late in long threads covering two orders, it misstates the promised credit and confuses which item was due on which date.',
    stem: 'What design change best protects these details?',
    decisiveConstraint: 'Exact transactional facts must survive summarisation across multiple issues.',
    options: [
      {
        id: 'A',
        text: 'Ask the summariser to be especially careful with numbers and dates whenever it condenses turns',
        isCorrect: false,
        rationale: 'Repeated condensing can still blur values despite the instruction.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'B',
        text: 'Stop summarising and keep every raw message and tool payload for as long as the thread runs',
        isCorrect: false,
        rationale: 'Unbounded history buries the facts and eventually exhausts the window.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'C',
        text: 'Have the agent ask the customer to restate order details each time it is no longer certain',
        isCorrect: false,
        rationale: 'It pushes lost state back onto the customer and relies on self-noticed doubt.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'D',
        text: 'Keep a per-order case-facts block of IDs, amounts, dates and promises in every request',
        isCorrect: true,
        rationale: 'Structured facts held outside the summary stay exact and separated by order.',
      },
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.guideCaseFacts, C.guideSummaryRisk],
  },
  {
    id: 'q-exp-5-1-3',
    variant: 'standalone',
    taskId: '5.1',
    domainId: 'context-management-reliability',
    scenarioId: 'customer-support-agent',
    selectCount: 1,
    scenarioBrief:
      'Every shipment lookup returns more than fifty fields, but return handling uses only status, delivery date, item and price. After several lookups the agent starts overlooking the customer’s earlier requests.',
    stem: 'Which change should be made?',
    decisiveConstraint: 'Irrelevant tool fields are accumulating and crowding out useful context.',
    options: [
      {
        id: 'A',
        text: 'Instruct the agent to disregard any field in a tool result that is unrelated to returns',
        isCorrect: false,
        rationale: 'Ignored fields still occupy context on every later turn.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'B',
        text: 'Limit the agent to one shipment lookup per conversation to keep the history reasonably small',
        isCorrect: false,
        rationale: 'A call limit blocks legitimate work and leaves each payload oversized.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'C',
        text: 'Trim each lookup result to the return-relevant fields before adding it to the history',
        isCorrect: true,
        rationale: 'Filtering at the source stops the noise from ever accumulating.',
      },
      {
        id: 'D',
        text: 'Delete the oldest customer messages first whenever the shipment results grow too large',
        isCorrect: false,
        rationale: 'It removes the requests that matter while keeping the irrelevant fields.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.guideTrim],
  },

  /* ---------------------------- 5.3 ---------------------------- */
  {
    id: 'q-exp-5-3-1',
    variant: 'standalone',
    taskId: '5.3',
    domainId: 'context-management-reliability',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'A patent-search subagent forwards every momentary connection drop to the coordinator, which relaunches it from the beginning and repeats finished searches. Separately, one registry rejects a query syntax no matter how often it is sent.',
    stem: 'How should error handling be divided between the subagent and the coordinator?',
    decisiveConstraint: 'Some faults are transient and local; others need a coordinator decision.',
    options: [
      {
        id: 'A',
        text: 'Keep forwarding every fault, and have the coordinator relaunch the subagent with the same task each time',
        isCorrect: false,
        rationale: 'Relaunching repeats completed work and cannot clear a persistent syntax rejection.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'B',
        text: 'Retry transient faults inside the subagent; escalate unresolved ones with the attempt and partial results',
        isCorrect: true,
        rationale: 'Local recovery handles the noise while the coordinator gets what it needs to decide.',
      },
      {
        id: 'C',
        text: 'Have the subagent retry every fault without limit and report to the coordinator only after full success',
        isCorrect: false,
        rationale: 'A permanent fault would loop forever while the coordinator learns nothing.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'D',
        text: 'Add a dedicated recovery agent that reviews each connection drop before any retry is allowed to happen',
        isCorrect: false,
        rationale: 'A new agent for routine transient faults adds latency without better information.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.guideLocalRecovery, C.guideErrorContext],
  },
  {
    id: 'q-exp-5-3-2',
    variant: 'standalone',
    taskId: '5.3',
    domainId: 'context-management-reliability',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'An incident-history subagent returns an empty array both when the tracker has no matching incidents and when its access token lacks permission. Engineers have been told a component had no past outages when it did.',
    stem: 'How should the result contract change?',
    decisiveConstraint: 'An access failure and a genuine no-match currently look identical.',
    options: [
      {
        id: 'A',
        text: 'Add a prompt line telling the coordinator to treat any empty array with a degree of suspicion',
        isCorrect: false,
        rationale: 'Suspicion cannot recover a distinction the data no longer carries.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'B',
        text: 'Retry every empty array three times and accept it as a true negative if it remains empty',
        isCorrect: false,
        rationale: 'A permission failure stays empty on every retry and still looks valid.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'C',
        text: 'Raise an error for both cases so that an engineer must investigate each empty search by hand',
        isCorrect: false,
        rationale: 'A valid no-match is a real answer and should not be treated as failure.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'D',
        text: 'Report permission problems as structured errors and a completed search with no matches as success',
        isCorrect: true,
        rationale: 'Each outcome now supports the right decision: fix access or accept none.',
      },
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.guideAccessVsEmpty],
  },
  {
    id: 'q-exp-5-3-3',
    variant: 'standalone',
    taskId: '5.3',
    domainId: 'context-management-reliability',
    scenarioId: 'multi-agent-research',
    selectCount: 2,
    scenarioBrief:
      'Four regional subagents research recycling rules. Three finish. The fourth collects two relevant documents, then hits a source that stays unavailable after local retries and no substitute can be reached before the deadline.',
    stem: 'Which TWO actions should the coordinator take?',
    decisiveConstraint: 'Useful work exists and one region is only partly covered.',
    options: [
      {
        id: 'A',
        text: 'Synthesize the three finished regions plus the two documents gathered for the fourth',
        isCorrect: true,
        rationale: 'Partial results are preserved and still inform the report.',
      },
      {
        id: 'B',
        text: 'Cancel the report and discard all findings until every regional source is reachable again',
        isCorrect: false,
        rationale: 'One unavailable source does not justify losing completed research.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
      {
        id: 'C',
        text: 'Fill the fourth region from the model’s general knowledge and present it like the others',
        isCorrect: false,
        rationale: 'Unsourced filler is indistinguishable from verified findings.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'D',
        text: 'Drop the fourth region entirely so the report reads as complete for the regions it lists',
        isCorrect: false,
        rationale: 'Silent omission hides both the evidence found and the gap.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'E',
        text: 'Annotate the fourth region as partially covered and name the source that was unavailable',
        isCorrect: true,
        rationale: 'A coverage note tells readers how far to trust that section.',
      },
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.guideCoverage, C.guideErrorContext],
  },

  /* ---------------------------- 5.4 ---------------------------- */
  {
    id: 'q-exp-5-4-1',
    variant: 'standalone',
    taskId: '5.4',
    domainId: 'context-management-reliability',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'Three hours into exploring a large billing codebase, an agent that earlier named exact classes now answers with "services like this typically use a factory". The engineer still has many questions to ask.',
    stem: 'Which practice best counteracts this degradation?',
    decisiveConstraint: 'Specific discoveries are being lost as the session grows long.',
    options: [
      {
        id: 'A',
        text: 'Remind the agent in each new question to be specific and to avoid talking about typical patterns',
        isCorrect: false,
        rationale: 'A reminder cannot restore details that have faded from usable context.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'B',
        text: 'Re-read every file explored so far before answering each question to refresh the agent’s memory',
        isCorrect: false,
        rationale: 'Repeated bulk reading refills context and worsens the degradation.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'C',
        text: 'Record key classes and relationships in a scratchpad file and consult it for later questions',
        isCorrect: true,
        rationale: 'Written findings persist across context boundaries and stay precise.',
      },
      {
        id: 'D',
        text: 'Accept general answers late in the session because the early ones already covered the key modules',
        isCorrect: false,
        rationale: 'Generic answers silently replace verified facts about this codebase.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.guideScratch, C.noteTaking],
  },
  {
    id: 'q-exp-5-4-2',
    variant: 'standalone',
    taskId: '5.4',
    domainId: 'context-management-reliability',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'Before changing how loyalty points expire, a developer needs to know every path that writes point balances in a repository of several thousand files. The main session also has to design the change afterwards.',
    stem: 'Which exploration approach best preserves context for the design work?',
    decisiveConstraint: 'Discovery is verbose and the main conversation must stay usable.',
    options: [
      {
        id: 'A',
        text: 'Delegate the trace to an exploring subagent that searches first, reads matches and returns a summary',
        isCorrect: true,
        rationale: 'Search-led reading in isolated context returns only what the design needs.',
      },
      {
        id: 'B',
        text: 'Read every file under the source folder in the main session so nothing relevant can be missed',
        isCorrect: false,
        rationale: 'The window fills with unrelated code before design begins.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'C',
        text: 'List files whose names contain "points" and treat that list as the complete set of writers',
        isCorrect: false,
        rationale: 'File names do not reveal which code writes balances.',
        trapIfWrong: 'uncalibrated-proxy-or-metric',
      },
      {
        id: 'D',
        text: 'Paste the whole directory tree into CLAUDE.md so each session already knows where code lives',
        isCorrect: false,
        rationale: 'A static tree loads every time and still does not locate the writes.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    driftNote:
      'On macOS, Linux and WSL current Claude Code searches with grep and find through Bash by default; the search-before-read principle is unchanged.',
    citations: [C.guideSubagentExplore, C.guideGrep, C.exploreAgent],
  },
  {
    id: 'q-exp-5-4-3',
    variant: 'standalone',
    taskId: '5.4',
    domainId: 'context-management-reliability',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 2,
    scenarioBrief:
      'A multi-agent code inventory runs for hours across forty modules. The coordinator’s context fills with verbose search output, and last week a machine restart forced the whole inventory to begin again.',
    stem: 'Which TWO measures address these two problems?',
    decisiveConstraint: 'Context must shrink during the run and progress must survive a restart.',
    options: [
      {
        id: 'A',
        text: 'Keep all findings in the conversation only, so that a single history stays the source of truth',
        isCorrect: false,
        rationale: 'State held only in context is vulnerable to compaction and restarts.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'B',
        text: 'Use /compact when discovery output has filled the context, with key findings already saved',
        isCorrect: true,
        rationale: 'Compaction reclaims room while saved findings protect the specifics.',
      },
      {
        id: 'C',
        text: 'Instruct the coordinator to remember which modules are finished even if the process restarts',
        isCorrect: false,
        rationale: 'No instruction can carry memory across a process that has ended.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'D',
        text: 'Have agents export state to a manifest that the coordinator loads and injects on resume',
        isCorrect: true,
        rationale: 'A structured manifest lets a new run continue from completed work.',
      },
      {
        id: 'E',
        text: 'Start a second coordinator that runs the identical inventory in parallel as a live backup',
        isCorrect: false,
        rationale: 'Duplicating the run doubles cost and still keeps no recoverable state.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.guideCompact, C.guideManifest],
  },

  /* ---------------------------- 5.6 ---------------------------- */
  {
    id: 'q-exp-5-6-1',
    variant: 'standalone',
    taskId: '5.6',
    domainId: 'context-management-reliability',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'Research subagents return polished prose summaries. After the synthesis agent merges them, readers cannot tell which report supports a given adoption figure or when that figure was published.',
    stem: 'Which fix preserves attribution through synthesis?',
    decisiveConstraint: 'Claim-to-source links are lost when findings are compressed into prose.',
    options: [
      {
        id: 'A',
        text: 'Append a single bibliography of every source consulted at the end of the finished report',
        isCorrect: false,
        rationale: 'A flat list does not say which source supports which claim.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'B',
        text: 'Ask the synthesis agent to recall where each statement came from while it writes the report',
        isCorrect: false,
        rationale: 'It cannot reliably reconstruct links that were absent from its input.',
        trapIfWrong: 'prompt-as-guarantee',
      },
      {
        id: 'C',
        text: 'Require claim, excerpt, source and date records from subagents and keep them through merging',
        isCorrect: true,
        rationale: 'Structured mappings carry provenance from collection to final output.',
      },
      {
        id: 'D',
        text: 'Have a later agent search the web for a plausible source for each uncited statement afterwards',
        isCorrect: false,
        rationale: 'A source found later may not be the one that informed the claim.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.guideClaimSource, C.apiCitations],
  },
  {
    id: 'q-exp-5-6-2',
    variant: 'standalone',
    taskId: '5.6',
    domainId: 'context-management-reliability',
    scenarioId: 'multi-agent-research',
    selectCount: 1,
    scenarioBrief:
      'Two reputable studies measuring the same country, year, household population, and uptake definition report different heat-pump adoption figures. The document-analysis agent must pass its results to a coordinator that will prepare them for synthesis.',
    stem: 'How should the agent handle the two figures?',
    decisiveConstraint: 'Both sources are credible and the disagreement itself is information.',
    options: [
      {
        id: 'A',
        text: 'Report the mean of the two figures as the best estimate and mention that sources vary slightly',
        isCorrect: false,
        rationale: 'The average is a number neither study measured.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'B',
        text: 'Include both figures, annotated with source, date and method, and mark them as conflicting',
        isCorrect: true,
        rationale: 'The conflict stays visible so reconciliation can be decided with context.',
      },
      {
        id: 'C',
        text: 'Keep the figure from the study with the larger sample and drop the other without comment',
        isCorrect: false,
        rationale: 'Silent selection removes a credible result and the reason for the choice.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'D',
        text: 'Stop the analysis and return an error until a person has decided which study is the right one',
        isCorrect: false,
        rationale: 'The work can be completed with both values; halting is unnecessary.',
        trapIfWrong: 'over-engineering-hook-overkill',
      },
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.guideConflicts],
  },
  {
    id: 'q-exp-5-6-3',
    variant: 'standalone',
    taskId: '5.6',
    domainId: 'context-management-reliability',
    scenarioId: 'structured-data-extraction',
    selectCount: 2,
    scenarioBrief:
      'A pipeline consolidates supplier capacity from many documents into a planning report. Some are years old, some are undated, and newer filings sometimes state very different capacities for the same plant.',
    stem: 'Which TWO design choices handle this uncertainty well?',
    decisiveConstraint: 'Readers must judge age and reliability instead of seeing one merged number.',
    options: [
      {
        id: 'A',
        text: 'Remove source details from the final table so planners are not distracted by caveats',
        isCorrect: false,
        rationale: 'Without provenance, stale or disputed values cannot be recognised.',
        trapIfWrong: 'silent-suppression-context-loss',
      },
      {
        id: 'B',
        text: 'Treat the most recently processed document as current and overwrite earlier values with it',
        isCorrect: false,
        rationale: 'Processing order says nothing about when a fact was true.',
        trapIfWrong: 'uncalibrated-proxy-or-metric',
      },
      {
        id: 'C',
        text: 'Extract each document’s publication or collection date and carry it with every value',
        isCorrect: true,
        rationale: 'Dates separate change over time from a real contradiction.',
      },
      {
        id: 'D',
        text: 'Ask the model to rate each capacity from one to ten and publish only the top-rated value',
        isCorrect: false,
        rationale: 'An unvalidated rating hides competing values behind false certainty.',
        trapIfWrong: 'uncalibrated-proxy-or-metric',
      },
      {
        id: 'E',
        text: 'Separate settled values from contested, stale or undated ones, showing the sources for each',
        isCorrect: true,
        rationale: 'The structure tells planners which figures need caution and why.',
      },
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.guideDates, C.guideContested],
  },

  /* ------------------------ reinforcing ------------------------ */
  {
    id: 'q-exp-3-3-1',
    variant: 'standalone',
    taskId: '3.3',
    domainId: 'claude-code-config',
    scenarioId: 'code-generation-claude-code',
    selectCount: 1,
    scenarioBrief:
      'A rule in .claude/rules/ has paths: ["src/handlers/*.ts"]. Claude follows it for src/handlers/health.ts but not for src/handlers/orders/refund.ts, though every handler at any depth should comply.',
    stem: 'What is the right fix?',
    decisiveConstraint: 'Only files directly inside the folder are matching the glob.',
    options: [
      {
        id: 'A',
        text: 'Remove the paths frontmatter so the handler rule is loaded into every session in the project',
        isCorrect: false,
        rationale: 'It matches nested files only by giving up conditional loading entirely.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'B',
        text: 'Change the glob to src/handlers/**/*.ts and confirm it loads when a nested handler is opened',
        isCorrect: true,
        rationale: 'The recursive wildcard matches handlers at any depth and stays scoped.',
      },
      {
        id: 'C',
        text: 'Copy the rule into a CLAUDE.md placed in each handler subfolder that exists in the repository',
        isCorrect: false,
        rationale: 'Copies drift and every new subfolder must be remembered.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'D',
        text: 'Add a line inside the rule body saying it also applies to handlers kept in nested folders',
        isCorrect: false,
        rationale: 'Body text is not read until the glob has already matched.',
        trapIfWrong: 'prompt-as-guarantee',
      },
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.globDirect, C.guidePaths],
  },
  {
    id: 'q-exp-4-3-1',
    variant: 'standalone',
    taskId: '4.3',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'structured-data-extraction',
    selectCount: 1,
    scenarioBrief:
      'Payslips are extracted with a strict tool schema. Every response parses and has the right types, yet audits find net pay and gross pay swapped on some layouts and deductions that do not reconcile.',
    stem: 'Which statement and remedy are correct?',
    decisiveConstraint: 'The output is structurally valid but wrong in meaning.',
    options: [
      {
        id: 'A',
        text: 'The schema is not strict enough; adding more required fields will stop values being swapped',
        isCorrect: false,
        rationale: 'Required fields govern presence, not whether a value is in the right place.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'B',
        text: 'Tool use should have prevented this; switch to asking for JSON in plain prose and parse that',
        isCorrect: false,
        rationale: 'Prose JSON reintroduces syntax errors and fixes no semantic ones.',
        trapIfWrong: 'convention-or-drift-confusion',
      },
      {
        id: 'C',
        text: 'Schemas prevent syntax, not meaning errors; add code checks for reconciliation and flag failures',
        isCorrect: true,
        rationale: 'Business arithmetic must be validated separately from the output shape.',
      },
      {
        id: 'D',
        text: 'A schema-valid result is verified data; sample a few payslips only when users complain about pay',
        isCorrect: false,
        rationale: 'Validity of shape is a poor proxy for correctness of values.',
        trapIfWrong: 'uncalibrated-proxy-or-metric',
      },
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'drift',
    driftNote:
      'DRIFT-05: the guide centres tool_use schemas; live docs also offer output_config.format. Neither checks business meaning.',
    citations: [C.guideSemantic, C.guideTotals, C.strictTools],
  },
  {
    id: 'q-exp-4-5-1',
    variant: 'standalone',
    taskId: '4.5',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A compliance scan runs continuously: each changed repository needs a report within 40 hours of the change. Reports use the Message Batches API (assuming each submitted batch completes within its 24-hour window), and publishing results afterwards takes up to 6 hours.',
    stem: 'What is the longest interval between batch submissions that keeps the worst case within 40 hours?',
    decisiveConstraint: 'Worst case includes the wait to submit, 24 hours of processing and publishing.',
    options: [
      {
        id: 'A',
        text: 'Submit every 10 hours, since 40 minus 24 hours of processing and 6 of publishing leaves 10',
        isCorrect: true,
        rationale: 'A change just missing a batch waits 10, then 24, then 6, totalling 40.',
      },
      {
        id: 'B',
        text: 'Submit every 16 hours, since 40 minus the 24-hour processing window leaves 16 hours',
        isCorrect: false,
        rationale: 'It ignores publishing time, giving a 46-hour worst case.',
        trapIfWrong: 'wrong-layer-or-scope',
      },
      {
        id: 'C',
        text: 'Submit every 34 hours, since most batches finish quickly and only publishing time matters',
        isCorrect: false,
        rationale: 'Typical completion time cannot underwrite a guaranteed deadline.',
        trapIfWrong: 'uncalibrated-proxy-or-metric',
      },
      {
        id: 'D',
        text: 'No interval works, because any batched job can never meet a deadline shorter than 48 hours',
        isCorrect: false,
        rationale: 'The window is up to 24 hours, so a 40-hour commitment can be met.',
        trapIfWrong: 'convention-or-drift-confusion',
      },
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    driftNote:
      'The arithmetic assumes a result arrives within the 24-hour window. Requests can expire unprocessed, so production designs keep slack and handle resubmission.',
    citations: [C.guideSla, C.batchExpiry, C.batchSavings],
  },
];

/* ------------------------------------------------------------------ */
/* 3. Scenario Playbooks (scenarios 2, 5 and 6)                        */
/* ------------------------------------------------------------------ */

export const SCENARIO_PLAYBOOKS_2_5_6: ScenarioPlaybook[] = [
  {
    scenarioId: 'code-generation-claude-code',
    overview:
      'A team uses Claude Code for generation, refactoring, debugging and documentation. Items test where instructions live, when they load, when to plan before editing, how to iterate on imperfect output and how to keep long sessions accurate in a large repository.',
    architecturePattern:
      'Layer the configuration: short shared standards in project CLAUDE.md, file-type conventions in .claude/rules/ with paths globs, on-demand procedures in skills or commands. Plan and Explore for open design questions, execute directly for scoped fixes, and persist findings outside the conversation.',
    keyToolsAndFiles: [
      'CLAUDE.md with @path imports (project, user, directory)',
      '.claude/rules/*.md with paths: frontmatter',
      '.claude/skills/<name>/SKILL.md and .claude/commands/',
      'Plan mode and the Explore subagent',
      '/memory, /compact and scratchpad files',
      'Grep, Glob, Read, Edit',
    ],
    typicalFailureModes: [
      'Team conventions sit in one person’s ~/.claude/CLAUDE.md, so teammates never receive them.',
      'A monolithic CLAUDE.md loads everything every session instead of using path-scoped rules.',
      'A large migration starts in direct execution and dependencies surface after files are edited.',
      'Prose requirements are repeated when examples or failing tests would remove the ambiguity.',
      'Long exploration fills context until answers turn generic about the specific codebase.',
    ],
    primaryTaskIds: ['3.1', '3.2', '3.3', '3.4', '3.5', '5.4'],
    examLens:
      'Ask who needs the instruction, when it should load and how risky a wrong first edit is. Prefer the native mechanism at the right scope over reminders, copies or extra machinery.',
  },
  {
    scenarioId: 'claude-code-ci-cd',
    overview:
      'Claude Code runs unattended in a pipeline to review pull requests, generate tests and post feedback. Items test non-interactive invocation, machine-readable output, precision and false positives, review architecture and whether work belongs on a synchronous or batch path.',
    architecturePattern:
      'Run claude -p with a JSON schema, inject standards, existing tests and prior findings, and review with an independent instance. Split large diffs into per-file passes plus a cross-file pass. Keep blocking checks synchronous and move latency-tolerant work to batches.',
    keyToolsAndFiles: [
      'claude -p (--print)',
      '--output-format json with --json-schema (structured_output)',
      'CLAUDE.md with review criteria and fixtures',
      'Few-shot examples with severity definitions',
      'Message Batches API with custom_id',
      '--allowedTools and permission flags',
    ],
    typicalFailureModes: [
      'The job hangs because the command was not run in non-interactive mode.',
      'Vague instructions such as "be conservative" leave a high false-positive rate and erode trust.',
      'Each push reposts old comments because prior findings were not passed to the new run.',
      'The generating session reviews its own work, or one pass over many files dilutes attention.',
      'A blocking merge check is moved to batch processing to save money.',
    ],
    primaryTaskIds: ['3.6', '4.1', '4.2', '4.4', '4.5', '4.6'],
    examLens:
      'There is no human and no memory between runs, and a script reads the result. Supply context explicitly, define criteria categorically, and match the API path to who is waiting.',
  },
  {
    scenarioId: 'structured-data-extraction',
    overview:
      'A system extracts fields from varied unstructured documents, validates them against JSON schemas and feeds downstream systems. Items test schema design, hallucination avoidance, retry limits, batch economics, human review routing and provenance when sources disagree.',
    architecturePattern:
      'Extract with tool_use and a JSON schema that permits null and "unclear". Validate meaning in code, retry with the specific error only when the source can satisfy it, batch latency-tolerant volume, and route review using field-level confidence calibrated on labelled data.',
    keyToolsAndFiles: [
      'Extraction tools with JSON schemas (tool_use)',
      'tool_choice: auto, any or a named tool',
      'Nullable fields, "other" plus detail enums',
      'Validation and retry-with-error loop',
      'Message Batches API with custom_id',
      'Labelled validation set and stratified sampling',
    ],
    typicalFailureModes: [
      'Required fields force fabricated values when the document does not contain them.',
      'Schema-valid output is trusted although totals fail to reconcile or values are misplaced.',
      'Retries loop on information that is absent from every document supplied.',
      'A strong aggregate accuracy figure hides a failing document type or field.',
      'Conflicting source values are averaged or silently overwritten, losing provenance.',
    ],
    primaryTaskIds: ['4.2', '4.3', '4.4', '4.5', '5.5', '5.6'],
    examLens:
      'Separate shape from truth. Let the model say a value is missing, check meaning in code, and spend human review where measured error is highest.',
  },
];

/* ------------------------------------------------------------------ */
/* 4. Extra Drift Radar cards (wording mirrors docs/DRIFT_LEDGER.md)   */
/* ------------------------------------------------------------------ */

export const EXTRA_DRIFT_CARDS: DriftCard[] = [
  {
    id: 'DRIFT-06',
    taskIds: ['2.4'],
    topic: 'MCP tool loading: all at connect vs deferred',
    examGuideAnswer:
      'Tools from all configured MCP servers are discovered at connection time and available simultaneously to the agent.',
    liveDocsToday:
      'Current Claude Code defers MCP tools through Tool Search by default to save context; supported models load definitions on demand.',
    examTakeaway:
      'On the exam, expect all configured servers’ tools to be available at once. In real sessions, expect a search step and write clear server instructions and tool descriptions.',
    citations: [
      guide(
        'Task Statement 2.4',
        'tools from all configured MCP servers are discovered at connection time and available simultaneously to the agent',
      ),
      docs(
        'Connect Claude Code to tools via MCP',
        `${CC}/mcp`,
        'Configure tool search',
        'Tool search is enabled by default: MCP tools are deferred and discovered on demand.',
      ),
    ],
  },
  {
    id: 'DRIFT-07',
    taskIds: ['2.5'],
    topic: 'Built-in Grep/Glob defaults and Edit replace_all',
    examGuideAnswer:
      'Choose built-in Grep for content search and Glob for path patterns directly; when Edit cannot find a unique anchor, use Read then Write.',
    liveDocsToday:
      'On macOS, Linux and WSL, standalone Grep and Glob are omitted by default in favour of Bash search, and Edit also supports replace_all.',
    examTakeaway:
      'Answer with Grep, Glob and Read plus Write on the exam. Today, use replace_all only when every occurrence should change.',
    citations: [
      guide('Task Statement 2.5', 'Selecting Grep for searching code content across a codebase'),
      docs(
        'Tools reference',
        `${CC}/tools-reference`,
        'Glob tool behavior',
        'On macOS, Linux, and WSL, Claude Code leaves Glob and [Grep](#grep-tool-behavior) out of the default tool set',
      ),
      docs(
        'Tools reference',
        `${CC}/tools-reference`,
        'Edit tool behavior',
        'or sets `replace_all: true` to replace them all',
      ),
    ],
  },
  {
    id: 'DRIFT-08',
    taskIds: ['3.6'],
    topic: 'Headless --bare runs and CLAUDE.md',
    examGuideAnswer:
      'Run CI with -p; CLAUDE.md is the mechanism that gives CI-invoked Claude Code its project context.',
    liveDocsToday:
      'Docs recommend --bare for scripted runs; it skips automatic discovery of CLAUDE.md and other local configuration, so needed context must be passed explicitly.',
    examTakeaway:
      'On the exam rely on CLAUDE.md for CI context. If your pipeline adds --bare, pass standards with flags such as --append-system-prompt-file.',
    citations: [
      guide(
        'Task Statement 3.6',
        'CLAUDE.md as the mechanism for providing project context (testing standards, fixture conventions, review criteria) to CI-invoked Claude Code',
      ),
      headless(
        'Start faster with bare mode',
        'Add `--bare` to reduce startup time by skipping auto-discovery of your hooks, skills, custom commands',
      ),
      headless(
        'Start faster with bare mode',
        '`--bare` is the recommended mode for scripted and SDK calls that don\'t need hooks',
      ),
    ],
  },
];
