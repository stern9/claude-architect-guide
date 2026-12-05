import type { Citation, QuestionItem, QuestionOption, TrapCategory } from '../../types/content';

/**
 * Fixed Mock B, part 1 (30 items).
 * Scenario 4: a platform team rolling out shared Claude Code skills, rules and MCP servers across 40 repositories.
 * Scenario 5: headless Claude Code in GitHub Actions doing PR review and test generation for a payments codebase.
 * All settings, names and numbers are original and synthetic.
 */

const GUIDE_URL =
  'https://cc.sj-cdn.net/instructor/6nizmqk8tpzpfjvt6qmmav7rh/public/1794946250/Claude_Certified_Architect_-_Foundations_Exam_Guide.pdf';
const CC = 'https://code.claude.com/docs/en';
const RESEARCH = 'https://www.anthropic.com/research';
const VERIFIED = '2026-12-04';

const guide = (taskId: string, excerpt: string): Citation => ({
  title: 'CCAR-F Exam Guide v1.1',
  url: GUIDE_URL,
  anchor: `Task Statement ${taskId}`,
  excerpt,
  authority: 'exam-guide-v1.1',
  verifiedAt: VERIFIED,
});

const live = (title: string, url: string, anchor: string, excerpt: string): Citation => ({
  title,
  url,
  anchor,
  excerpt,
  authority: 'live-docs',
  verifiedAt: VERIFIED,
});

const research = (title: string, slug: string, anchor: string, excerpt: string): Citation => ({
  title,
  url: `${RESEARCH}/${slug}`,
  anchor,
  excerpt,
  authority: 'anthropic-research',
  verifiedAt: VERIFIED,
});

const lines = (...rows: string[]): string => rows.join('\n');

const right = (id: QuestionOption['id'], text: string, rationale: string): QuestionOption => ({
  id,
  text,
  isCorrect: true,
  rationale,
});

const wrong = (
  id: QuestionOption['id'],
  text: string,
  trapIfWrong: TrapCategory,
  rationale: string,
): QuestionOption => ({ id, text, isCorrect: false, rationale, trapIfWrong });

const C = {
  mcpEnvGuide: guide(
    '2.4',
    'Configuring shared MCP servers in project-scoped .mcp.json with environment variable expansion for authentication tokens',
  ),
  mcpEnvLive: live(
    'Connect Claude Code to tools via MCP',
    `${CC}/mcp`,
    'Environment variable expansion in .mcp.json',
    'Claude Code supports environment variable expansion in `.mcp.json` files',
  ),
  mcpResources: guide(
    '2.4',
    'Exposing content catalogs as MCP resources to give agents visibility into available data without requiring exploratory tool calls',
  ),
  globGuide: guide('2.5', 'Selecting Glob for finding files matching naming patterns'),
  grepGuide: guide('2.5', 'Selecting Grep for searching code content across a codebase'),
  globDefault: live(
    'Tools reference',
    `${CC}/tools-reference`,
    'Glob tool behavior',
    'On macOS, Linux, and WSL, Claude Code leaves Glob and [Grep](#grep-tool-behavior) out of the default tool set',
  ),
  errorMetadata: guide(
    '2.2',
    'Returning structured error metadata including errorCategory (transient/validation/permission), isRetryable boolean, and human-readable descriptions',
  ),
  uniformErrors: guide(
    '2.2',
    'Why uniform error responses (generic "Operation failed") prevent the agent from making appropriate recovery decisions',
  ),
  userLevelNotShared: guide(
    '3.1',
    'instructions in ~/.claude/CLAUDE.md are not shared with teammates via version control',
  ),
  memoryCommand: guide(
    '3.1',
    'Using the /memory command to verify which memory files are loaded and diagnose inconsistent behavior across sessions',
  ),
  selectiveImport: guide(
    '3.1',
    "Using @import to selectively include relevant standards files in each package's CLAUDE.md based on maintainer domain knowledge",
  ),
  skillFork: guide(
    '3.2',
    'Using context: fork to isolate skills that produce verbose output (e.g., codebase analysis)',
  ),
  argumentHint: guide(
    '3.2',
    'Using argument-hint frontmatter to prompt developers for required parameters when they invoke the skill without arguments',
  ),
  skillVsClaudeMd: guide(
    '3.2',
    'Choosing between skills (on-demand invocation for task-specific workflows) and CLAUDE.md (always-loaded universal standards)',
  ),
  importsNoSaving: live(
    'How Claude remembers your project',
    `${CC}/memory`,
    'Write effective instructions',
    "Imports help you organize a long file but don't reduce its context cost",
  ),
  pathRulesLive: live(
    'How Claude remembers your project',
    `${CC}/memory`,
    'Path-specific rules',
    'Rules can be scoped to specific files using YAML frontmatter with the `paths` field.',
  ),
  rulesOverSubdirectory: guide(
    '3.3',
    'Choosing path-specific rules over subdirectory CLAUDE.md files when conventions must apply to files spread across the codebase',
  ),
  globByType: guide(
    '3.3',
    'Using glob patterns in path-specific rules to apply conventions to files by type regardless of directory location',
  ),
  planMode: guide(
    '3.4',
    'Combining plan mode for investigation with direct execution for implementation',
  ),
  exploreSubagent: guide(
    '3.4',
    'The Explore subagent for isolating verbose discovery output and returning summaries to preserve main conversation context',
  ),
  ioExamples: guide(
    '3.5',
    'Providing 2-3 concrete input/output examples to clarify transformation requirements when natural language descriptions produce inconsistent results',
  ),
  testFirst: guide(
    '3.5',
    'Writing test suites covering expected behavior, edge cases, and performance requirements before implementation, then iterating by sharing test failures',
  ),
  ciJsonSchema: guide(
    '3.6',
    'Using --output-format json with --json-schema to produce machine-parseable structured findings for automated posting as inline PR comments',
  ),
  headlessSchemaLive: live(
    'Run Claude Code programmatically',
    `${CC}/headless`,
    'Get structured output',
    'the structured output in the `structured_output` field',
  ),
  priorFindings: guide(
    '3.6',
    'instructing Claude to report only new or still-unaddressed issues to avoid duplicate comments',
  ),
  ciTestContext: guide(
    '3.6',
    'Documenting testing standards, valuable test criteria, and available fixtures in CLAUDE.md to improve test generation quality',
  ),
  existingTests: guide(
    '3.6',
    'Providing existing test files in context so test generation avoids suggesting duplicate scenarios',
  ),
  dynamicDecomp: guide(
    '1.6',
    'Decomposing open-ended tasks (e.g., "add comprehensive tests to a legacy codebase") by first mapping structure, identifying high-impact areas',
  ),
  postToolUseNormalize: guide(
    '1.5',
    'Implementing PostToolUse hooks to normalize heterogeneous data formats (Unix timestamps, ISO 8601, numeric status codes)',
  ),
  hooksReplaceOutput: live(
    'Agent SDK hooks',
    `${CC}/agent-sdk/hooks`,
    '#outputs',
    "To replace the tool's output before Claude sees it, set updatedToolOutput",
  ),
  forkGuide: guide(
    '1.7',
    'Using fork_session to create parallel exploration branches (e.g., comparing two testing strategies or refactoring approaches from a shared codebase analysis)',
  ),
  forkLive: live(
    'Work with sessions',
    `${CC}/agent-sdk/sessions`,
    '#fork-to-explore-alternatives',
    'Forking branches the conversation history, not the filesystem.',
  ),
  scratchpad: guide(
    '5.4',
    'Having agents maintain scratchpad files recording key findings, referencing them for subsequent questions to counteract context degradation',
  ),
  degradation: guide(
    '5.4',
    'models start giving inconsistent answers and referencing "typical patterns" rather than specific classes discovered earlier',
  ),
  trimOutputs: guide(
    '5.1',
    'Trimming verbose tool outputs to only relevant fields before they accumulate in context',
  ),
  explicitCriteria: guide(
    '4.1',
    'Writing specific review criteria that define which issues to report (bugs, security) versus skip (minor style, local patterns)',
  ),
  vagueInstructions: guide(
    '4.1',
    'How general instructions like "be conservative" or "only report high-confidence findings" fail to improve precision',
  ),
  severityExamples: guide(
    '4.1',
    'Defining explicit severity criteria with concrete code examples for each severity level to achieve consistent classification',
  ),
  fewShotAcceptable: guide(
    '4.2',
    'Providing few-shot examples distinguishing acceptable code patterns from genuine issues to reduce false positives while enabling generalization',
  ),
  nullableFields: guide(
    '4.3',
    'Designing schema fields as optional (nullable) when source documents may not contain the information',
  ),
  otherEnum: guide(
    '4.3',
    'Adding enum values like "unclear" for ambiguous cases and "other" + detail fields for extensible categorization',
  ),
  retryFeedback: guide(
    '4.4',
    'Implementing follow-up requests that include the original document, the failed extraction, and specific validation errors for model self-correction',
  ),
  retryLimits: guide(
    '4.4',
    'retries are ineffective when the required information is simply absent from the source document',
  ),
  batchLatency: guide(
    '4.5',
    'Matching API approach to workflow latency requirements',
  ),
  batchCustomId: guide('4.5', 'custom_id fields for correlating batch request/response pairs'),
  independentReview: guide(
    '4.6',
    'Using a second independent Claude instance to review generated code without the generator\'s reasoning context',
  ),
  selfReviewLimits: guide(
    '4.6',
    'Independent review instances (without prior reasoning context) are more effective at catching subtle issues than self-review instructions or extended thinking',
  ),
  multiPass: guide(
    '4.6',
    'Splitting large multi-file reviews into focused per-file passes for local issues plus separate integration passes for cross-file data flow analysis',
  ),
  overlappingTools: research(
    'Writing effective tools for agents',
    'writing-tools-for-agents',
    'Choosing the right tools for agents',
    'Too many tools or overlapping tools can also distract agents from pursuing efficient strategies.',
  ),
};

export const MOCK_B_PART_1: QuestionItem[] = [
  // ───────────────────────── Scenario 4: Developer Productivity ─────────────────────────
  // 2.4 Shared MCP server with env-var expansion
  {
    id: 'MB-S4-01',
    variant: 'standalone',
    taskId: '2.4',
    domainId: 'tool-design-mcp',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      "Larkspur Maps' platform team is rolling out an internal svc-catalog MCP server to all 40 product repositories. Every engineer has a personal catalog token exported in their shell as CATALOG_TOKEN. A first draft of the config, shown below, was opened as a pull request against one repo.",
    artifact: {
      label: 'Draft .mcp.json (repo root)',
      code: lines(
        '{',
        '  "mcpServers": {',
        '    "svc-catalog": {',
        '      "type": "http",',
        '      "url": "https://larkspur.test/mcp",',
        '      "headers": {',
        '        "Authorization":',
        '          "Bearer lk_live_7f3a9c..."',
        '      }',
        '    }',
        '  }',
        '}',
      ),
    },
    stem: 'The server must appear automatically for anyone who clones any of the 40 repos, and no credential may be committed. What should the team merge?',
    decisiveConstraint: 'Shared, version-controlled server definition, but each person authenticates with their own token.',
    options: [
      wrong(
        'A',
        'Keep the draft as written, mark the repository private, and rotate the shared token every month.',
        'wrong-layer-or-scope',
        'A committed live token is still a leaked secret, and one shared credential removes per-engineer accountability.',
      ),
      right(
        'B',
        'Commit .mcp.json at each repo root with the header set to "Bearer ${CATALOG_TOKEN}".',
        'Project-scoped .mcp.json is shared through version control, and environment variable expansion lets each engineer supply their own token at runtime.',
      ),
      wrong(
        'C',
        'Have each engineer add svc-catalog to ~/.claude.json with their own token pasted in.',
        'wrong-layer-or-scope',
        'User-level config is private to one machine, so the server would not appear automatically for new clones and would drift across 40 repos.',
      ),
      wrong(
        'D',
        'Describe the server URL in each repo’s CLAUDE.md and tell Claude to connect when needed.',
        'convention-or-drift-confusion',
        'CLAUDE.md is instruction text; it does not register MCP servers. Servers are discovered from MCP configuration at connection time.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.mcpEnvGuide, C.mcpEnvLive],
  },
  // 2.4 MCP resources for content catalogs
  {
    id: 'MB-S4-02',
    variant: 'standalone',
    taskId: '2.4',
    domainId: 'tool-design-mcp',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'Larkspur’s svc-catalog MCP server offers two tools, list_services and get_service. Engineers ask questions such as "which repo owns the tile geocoder schema?". The catalog of 310 services and their schema files changes only a few times a week.',
    stem: 'Traces show 15–30 list/get calls per question before Claude even knows which services exist. Which change most directly cuts these exploratory calls?',
    decisiveConstraint: 'The agent lacks visibility into what content exists; the content itself is a stable catalog.',
    options: [
      wrong(
        'A',
        'Add a system-prompt rule that Claude may call list_services at most twice per question.',
        'prompt-as-guarantee',
        'A call budget does not give Claude the missing overview; it just forces guesses sooner and can still be ignored.',
      ),
      wrong(
        'B',
        'Merge both tools into get_everything, which returns the whole catalog on every call.',
        'silent-suppression-context-loss',
        'Dumping 310 full service records into every call floods context with mostly irrelevant data.',
      ),
      wrong(
        'C',
        'Raise the agent’s maximum turn count so long explorations stop timing out mid-answer.',
        'uncalibrated-proxy-or-metric',
        'More turns let the wasteful exploration finish but do nothing to reduce it.',
      ),
      right(
        'D',
        'Expose the service index and schema hierarchy as MCP resources that the agent can see.',
        'MCP resources expose content catalogs so the agent knows what data exists without spending tool calls exploring for it.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.mcpResources],
  },
  // 2.5 Glob vs Grep
  {
    id: 'MB-S4-03',
    variant: 'standalone',
    taskId: '2.5',
    domainId: 'tool-design-mcp',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 2,
    scenarioBrief:
      'An engineer in Larkspur’s map-viewer repo asks Claude for two lists before a cleanup: every Storybook file, named like Button.stories.tsx and scattered across 60 folders, and every call site of the deprecated helper projectTile().',
    stem: 'Per Exam Guide v1.1 tool guidance, which TWO built-in tool uses produce these lists most directly? Select two.',
    decisiveConstraint: 'One list is defined by file names, the other by file contents.',
    options: [
      right(
        'A',
        'Glob with the pattern **/*.stories.tsx to collect the Storybook files.',
        'Glob matches file paths by name pattern regardless of directory, which is exactly how the story files are defined.',
      ),
      right(
        'B',
        'Grep for the text projectTile( across source files to find the callers.',
        'Grep searches file contents, so it finds every line that calls the helper.',
      ),
      wrong(
        'C',
        'Read every file under src/ first, then filter both lists from what was loaded.',
        'over-engineering-hook-overkill',
        'Loading thousands of files up front wastes context; targeted search tools answer both questions directly.',
      ),
      wrong(
        'D',
        'Grep for the word "stories" across the repo to locate the Storybook files.',
        'convention-or-drift-confusion',
        'Grep matches contents, so it returns imports and comments mentioning stories rather than the set of files named *.stories.tsx.',
      ),
      wrong(
        'E',
        'Glob with the pattern **/*projectTile* to locate every caller of the helper.',
        'convention-or-drift-confusion',
        'Glob matches file names, so it only finds files named after the helper, not the files that call it.',
      ),
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'drift',
    driftNote:
      'Current Claude Code on macOS, Linux and WSL omits standalone Glob and Grep from the default tool set and searches through Bash. The exam still expects Glob for name patterns and Grep for contents.',
    citations: [C.globGuide, C.globDefault],
  },
  // 2.2 Structured MCP errors
  {
    id: 'MB-S4-04',
    variant: 'standalone',
    taskId: '2.2',
    domainId: 'tool-design-mcp',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'Larkspur’s deploy-history MCP server answers every failure the same way, as shown below: expired tokens, upstream rate limits, and misspelled service names all produce the same text. Claude keeps retrying expired-token calls and tells engineers that misspelled services "have no deploys".',
    artifact: {
      label: 'Current failure response from deploy-history',
      code: lines(
        '{',
        '  "content": [{',
        '    "type": "text",',
        '    "text": "Operation failed"',
        '  }]',
        '}',
      ),
    },
    stem: 'What should the server return so Claude can choose the right recovery for each failure?',
    decisiveConstraint: 'The agent cannot tell retryable, input, and permission failures apart from one generic message.',
    options: [
      right(
        'A',
        'isError: true plus errorCategory, an isRetryable flag, and a human-readable description.',
        'Structured error metadata lets Claude retry transient faults, fix bad input, and report permission problems instead of guessing.',
      ),
      wrong(
        'B',
        'An empty deploy list for unknown service names, and the generic text for everything else.',
        'silent-suppression-context-loss',
        'Returning empty success for invalid input hides the error and makes a typo look like a valid "no deploys" answer.',
      ),
      wrong(
        'C',
        'The same text, with the server retrying every failed request three times internally first.',
        'wrong-layer-or-scope',
        'Blind server retries waste time on non-retryable errors such as expired tokens and still give the agent nothing to act on.',
      ),
      wrong(
        'D',
        'The same text, plus a system-prompt rule telling Claude to stop after any tool failure.',
        'prompt-as-guarantee',
        'Stopping on every failure discards easy recoveries, and the agent still cannot explain what went wrong.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.errorMetadata, C.uniformErrors],
  },
  // 3.1 User-level vs project-level CLAUDE.md
  {
    id: 'MB-S4-05',
    variant: 'standalone',
    taskId: '3.1',
    domainId: 'claude-code-config',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'While piloting Claude Code, Larkspur’s platform lead wrote "Never import from legacy/geo-v1; use @larkspur/geo instead" in her ~/.claude/CLAUDE.md. After the 40-repo rollout, Claude sessions run by new hires keep importing geo-v1, while hers never do.',
    stem: 'What is the most likely cause, and what should the team do?',
    decisiveConstraint: 'The rule works only for the one person whose machine holds it.',
    options: [
      wrong(
        'A',
        'Ask every new hire to paste the same line into their own ~/.claude/CLAUDE.md file.',
        'wrong-layer-or-scope',
        'Copying into user-level files keeps the rule out of version control, so every future hire hits the same gap.',
      ),
      wrong(
        'B',
        'Move the line into a CLAUDE.local.md at each repo root so it loads for everyone.',
        'convention-or-drift-confusion',
        'CLAUDE.local.md is for personal, gitignored preferences, so it would not be shared either.',
      ),
      right(
        'C',
        'The rule is user-level only; commit it to each repo’s CLAUDE.md and check with /memory.',
        'User-level instructions are not shared through version control. A project-level file reaches every clone, and /memory confirms which files load.',
      ),
      wrong(
        'D',
        'Add a hook that blocks any file write containing geo-v1 in all 40 repositories.',
        'over-engineering-hook-overkill',
        'A blocking hook treats a configuration-scope mistake as an enforcement problem and still leaves the guidance missing.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.userLevelNotShared, C.memoryCommand],
  },
  // 3.2 Skill frontmatter: context fork + argument-hint
  {
    id: 'MB-S4-06',
    variant: 'standalone',
    taskId: '3.2',
    domainId: 'claude-code-config',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 2,
    scenarioBrief:
      'Larkspur ships a shared repo-audit skill in every repository. Two complaints arrive: an audit prints about 2,000 lines of search output into the main session, and answers get worse afterwards; and engineers often type /repo-audit with no argument, so it audits the wrong package.',
    artifact: {
      label: '.claude/skills/repo-audit/SKILL.md (frontmatter)',
      code: lines(
        '---',
        'name: repo-audit',
        'description: Audit one package for dead',
        '  exports, stale flags and TODO debt',
        '---',
        'Audit the package at $ARGUMENTS ...',
      ),
    },
    stem: 'Which TWO frontmatter additions address these complaints? Select two.',
    decisiveConstraint: 'One problem is verbose output polluting the main context; the other is a missing required parameter.',
    options: [
      right(
        'A',
        'context: fork, so the audit runs in an isolated sub-agent context.',
        'A forked skill keeps its verbose search output out of the main conversation and returns only the result.',
      ),
      right(
        'B',
        'argument-hint: "[package-path]", to show the expected parameter.',
        'argument-hint tells developers which parameter the skill expects when they invoke it.',
      ),
      wrong(
        'C',
        'allowed-tools: Read, so the audit can no longer run noisy searches.',
        'convention-or-drift-confusion',
        'This neither isolates output nor supplies the package path, and in current Claude Code allowed-tools pre-approves tools rather than removing them.',
      ),
      wrong(
        'D',
        'disable-model-invocation: true, so only engineers can start the audit.',
        'convention-or-drift-confusion',
        'Controlling who invokes the skill does not shrink its output or prompt for the missing argument.',
      ),
      wrong(
        'E',
        'Move the audit steps into CLAUDE.md so they are always available.',
        'wrong-layer-or-scope',
        'Always-loaded instructions add context to every session and still run the audit inline in the main conversation.',
      ),
    ],
    primaryTrap: 'convention-or-drift-confusion',
    driftStatus: 'drift',
    driftNote:
      'The guide says argument-hint prompts developers for required parameters; current docs describe it as a hint shown during autocomplete. Both support the keyed answer. Likewise, the guide describes allowed-tools as restricting tools, while current docs say it pre-approves them; option C is wrong either way because it neither isolates output nor supplies the argument.',
    citations: [C.skillFork, C.argumentHint],
  },
  // 3.3 Path-scoped rule vs alternatives
  {
    id: 'MB-S4-07',
    variant: 'standalone',
    taskId: '3.3',
    domainId: 'claude-code-config',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'Across Larkspur’s repos, SQL migration files live in db/migrations/, services/*/migrations/, and tools/backfill/sql/, depending on the repo’s age. The platform team has a 70-line migration convention (reversible steps, no table locks over 2 seconds) that is irrelevant for most sessions.',
    stem: 'The convention should load only when Claude works on a .sql file, wherever it sits. What should the team add to each repo?',
    decisiveConstraint: 'Files of one type are spread across differently named directories, and the rule should not load otherwise.',
    options: [
      right(
        'A',
        'A .claude/rules/migrations.md file with paths: ["**/*.sql"] in its frontmatter.',
        'A path-scoped rule loads only when matching files are touched and matches by file type regardless of directory.',
      ),
      wrong(
        'B',
        'A CLAUDE.md inside every directory that currently holds migration files.',
        'wrong-layer-or-scope',
        'Directory files must be duplicated per location and miss any new folder, which path-glob rules handle once.',
      ),
      wrong(
        'C',
        'A .claude/rules/migrations.md file with the convention text and no frontmatter.',
        'wrong-layer-or-scope',
        'A rule without paths frontmatter loads in every session, which is what the team wants to avoid.',
      ),
      wrong(
        'D',
        'A section near the top of each repository’s root CLAUDE.md marked "SQL only".',
        'prompt-as-guarantee',
        'The root file always loads, so the 70 lines cost context everywhere and rely on Claude to ignore them.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.globByType, C.pathRulesLive],
  },
  // 3.2 Skill vs CLAUDE.md
  {
    id: 'MB-S4-08',
    variant: 'standalone',
    taskId: '3.2',
    domainId: 'claude-code-config',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'Larkspur’s shared root CLAUDE.md has grown to 480 lines. It contains a 60-line release-cut checklist that each repo uses about twice a month, and a one-line rule that every exported function needs a TSDoc comment.',
    stem: 'The team wants to shrink what loads in every session without losing either piece. What split fits best?',
    decisiveConstraint: 'One item is an occasional task workflow; the other is a universal standard.',
    options: [
      wrong(
        'A',
        'Move both items into project skills so each loads only when someone asks for it.',
        'wrong-layer-or-scope',
        'A universal coding standard must apply in every session, so making it on-demand means it is often missing.',
      ),
      wrong(
        'B',
        'Keep both in CLAUDE.md but move them into separate files referenced with @import.',
        'wrong-layer-or-scope',
        'Imported files load together with the CLAUDE.md that imports them, so nothing is removed from each session.',
      ),
      wrong(
        'C',
        'Put the checklist in each release manager’s ~/.claude/skills/ and keep TSDoc in CLAUDE.md.',
        'wrong-layer-or-scope',
        'Personal skills are not shared, so other engineers who cut releases lose the checklist.',
      ),
      right(
        'D',
        'Move the checklist to .claude/skills/release-cut/SKILL.md and keep TSDoc in CLAUDE.md.',
        'A project skill is shared and loads on demand for the occasional workflow, while CLAUDE.md keeps the always-on standard.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.skillVsClaudeMd, C.importsNoSaving],
  },
  // 3.4 Plan mode + Explore, then execute
  {
    id: 'MB-S4-09',
    variant: 'standalone',
    taskId: '3.4',
    domainId: 'claude-code-config',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'Larkspur must move all 40 repos from a home-grown logger to OpenTelemetry. About 600 files are affected, and the team is still choosing between a compatibility shim, a codemod, and a dual-write period. A first attempt in one repo filled the session with search output before any decision was made.',
    stem: 'How should the engineer leading the migration use Claude Code?',
    decisiveConstraint: 'Large, multi-approach change with verbose discovery, followed by well-defined implementation.',
    options: [
      wrong(
        'A',
        'Start direct execution in the smallest repo and let the chosen approach emerge from edits.',
        'wrong-layer-or-scope',
        'Committing to edits before comparing approaches risks costly rework across 40 repositories.',
      ),
      right(
        'B',
        'Plan first, with an Explore subagent for discovery, then execute the approved plan directly.',
        'Plan mode suits architectural choices across many files, Explore keeps verbose discovery out of the main context, and execution follows the agreed plan.',
      ),
      wrong(
        'C',
        'Stay in plan mode for every step, including each mechanical edit after the decision.',
        'over-engineering-hook-overkill',
        'Once the approach is chosen, the edits are well scoped; staying in planning slows implementation for no benefit.',
      ),
      wrong(
        'D',
        'Add "be careful and think through options" to CLAUDE.md, then run the migration directly.',
        'prompt-as-guarantee',
        'An instruction does not create a safe exploration phase or stop discovery output from filling the context.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.planMode, C.exploreSubagent],
  },
  // 3.5 Concrete input/output examples
  {
    id: 'MB-S4-10',
    variant: 'standalone',
    taskId: '3.5',
    domainId: 'claude-code-config',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'A Larkspur skill rewrites old fetchTiles(z, x, y, opts) calls into tiles.get({ zoom, x, y, ...opts }). It is described in two paragraphs of prose. Results vary: some rewrites drop opts, others keep z instead of renaming it to zoom, and calls with opts spread from a variable are mangled.',
    stem: 'What change to the skill is most likely to make the rewrites consistent?',
    decisiveConstraint: 'Prose descriptions of a transformation are being interpreted inconsistently.',
    options: [
      wrong(
        'A',
        'Rewrite the prose in capital letters and add "follow these rules exactly" at the end.',
        'prompt-as-guarantee',
        'More emphatic prose is still prose; the ambiguity about how each argument maps remains.',
      ),
      wrong(
        'B',
        'Add a hook that rejects any edit whose result still contains the text fetchTiles(.',
        'over-engineering-hook-overkill',
        'The hook catches leftovers but not dropped or misnamed arguments, which are the actual failures.',
      ),
      right(
        'C',
        'Add two or three before-and-after call examples, including one with spread opts.',
        'Concrete input/output pairs show exactly how each argument maps, including the edge case that is currently mangled.',
      ),
      wrong(
        'D',
        'Ask Claude to rate its confidence in each rewrite and skip those rated below 0.8.',
        'uncalibrated-proxy-or-metric',
        'Self-rated confidence is not calibrated against correctness, and skipping rewrites leaves the migration unfinished.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.ioExamples],
  },
  // 1.6 Dynamic decomposition for open-ended test work
  {
    id: 'MB-S4-11',
    variant: 'standalone',
    taskId: '1.6',
    domainId: 'agentic-architecture',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'Larkspur’s productivity agent, built on the Agent SDK with Read, Grep, Glob and Bash, is asked to "add meaningful tests to tile-cache", a 180-file repo at 3% coverage whose internal dependencies nobody has documented.',
    stem: 'Which decomposition strategy should the agent follow?',
    decisiveConstraint: 'The work is open-ended and the structure is unknown until explored.',
    options: [
      right(
        'A',
        'Map the structure, rank high-impact modules, then follow a plan that adapts as it learns.',
        'Open-ended work suits dynamic decomposition: understand the structure first, then re-plan as dependencies are discovered.',
      ),
      wrong(
        'B',
        'Run a fixed pipeline that writes tests for each file in alphabetical order until done.',
        'wrong-layer-or-scope',
        'A fixed sequence ignores impact and dependencies, so effort goes to trivial files first.',
      ),
      wrong(
        'C',
        'Spawn 180 parallel subagents, one per file, and merge whatever tests each writes.',
        'over-engineering-hook-overkill',
        'Per-file agents without a structural map duplicate fixtures and miss cross-module behaviour.',
      ),
      wrong(
        'D',
        'Let the agent loop freely but stop it after 50 iterations, whatever it has done.',
        'uncalibrated-proxy-or-metric',
        'An arbitrary iteration cap is not a plan and stops work regardless of what has been covered.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.dynamicDecomp],
  },
  // 1.5 PostToolUse normalization
  {
    id: 'MB-S4-12',
    variant: 'standalone',
    taskId: '1.5',
    domainId: 'agentic-architecture',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'Larkspur’s on-call helper, built with the Agent SDK, reads two MCP servers. deploy-history returns Unix epoch seconds; incident-tracker returns ISO 8601 timestamps with local offsets and status codes 1, 2 and 3. In about one timeline in eight, the agent orders deploys and incidents wrongly.',
    stem: 'Neither server team can change its format this quarter. What is the most reliable fix?',
    decisiveConstraint: 'Heterogeneous result formats must be made consistent every time before the model reasons over them.',
    options: [
      wrong(
        'A',
        'Tell the agent in its system prompt to convert every timestamp to UTC before comparing.',
        'prompt-as-guarantee',
        'Prompted conversion is probabilistic, which is exactly how the current one-in-eight errors arise.',
      ),
      wrong(
        'B',
        'Add a PreToolUse hook that asks both servers for UTC values on each outgoing call.',
        'wrong-layer-or-scope',
        'Outgoing-call hooks inspect requests; the servers cannot change format, so the results still arrive mixed.',
      ),
      wrong(
        'C',
        'Add a convert_time MCP tool and instruct the agent to call it for every timestamp.',
        'over-engineering-hook-overkill',
        'An extra tool adds calls and still depends on the model remembering to use it every time.',
      ),
      right(
        'D',
        'Add a PostToolUse hook that rewrites times to UTC ISO 8601 and status codes to names.',
        'A PostToolUse hook transforms every result deterministically before the model sees it.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.postToolUseNormalize, C.hooksReplaceOutput],
  },
  // 1.7 fork_session
  {
    id: 'MB-S4-13',
    variant: 'standalone',
    taskId: '1.7',
    domainId: 'agentic-architecture',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'A Larkspur platform engineer spent two hours in a session named build-graph mapping how the monorepo’s 40 packages depend on each other. She now wants to explore two options in depth: adding a remote build cache, or splitting the repo into separately versioned packages.',
    stem: 'Both explorations should start from the same analysis without influencing each other. What should she do?',
    decisiveConstraint: 'Two divergent explorations must share one baseline and stay independent.',
    options: [
      wrong(
        'A',
        'Continue build-graph, explore the cache option, then explore the split in the same session.',
        'silent-suppression-context-loss',
        'The second exploration inherits the first one’s reasoning, so the comparison is no longer independent.',
      ),
      right(
        'B',
        'Use fork_session from build-graph to create two branches, one for each option.',
        'Forking creates independent branches that share the baseline analysis, which is what a side-by-side comparison needs.',
      ),
      wrong(
        'C',
        'Start two brand-new sessions and have each re-map the full dependency graph first.',
        'over-engineering-hook-overkill',
        'Re-exploring throws away two hours of valid analysis that both branches could share.',
      ),
      wrong(
        'D',
        'Run --resume build-graph in two terminals at once and explore one option in each.',
        'convention-or-drift-confusion',
        'Resuming continues one conversation; it does not create separate branches with their own histories.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    driftNote:
      'Clarification, not a conflict with the guide: live docs note that forking branches conversation history, not the filesystem, so file edits in one branch are visible to the other. In the Agent SDK the option is fork_session (Python) / forkSession (TypeScript) with resume; the CLI equivalent is --resume <session> --fork-session.',
    citations: [C.forkGuide, C.forkLive],
  },
  // 5.4 Context degradation in long exploration
  {
    id: 'MB-S4-14',
    variant: 'standalone',
    taskId: '5.4',
    domainId: 'context-management-reliability',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 2,
    scenarioBrief:
      'A Larkspur engineer has spent four hours in one Claude Code session mapping a legacy route-planning service. Claude named exact classes such as SegmentStitcher early on, but now answers with "planners like this usually use a graph builder" and contradicts its earlier findings. Two more days of exploration remain.',
    stem: 'Which TWO practices best keep the remaining exploration accurate? Select two.',
    decisiveConstraint: 'Context degradation in an extended session; findings must survive across many more questions.',
    options: [
      right(
        'A',
        'Keep a scratchpad file of key classes and call paths, and consult it per question.',
        'A persistent findings file carries specifics across context limits, so answers rely on what was found, not on typical patterns.',
      ),
      right(
        'B',
        'Hand each verbose discovery question to a subagent that returns only a short summary.',
        'Subagents keep noisy exploration output out of the main session, which keeps the high-level picture intact.',
      ),
      wrong(
        'C',
        'Have Claude read every file in the service at once so nothing needs to be remembered.',
        'over-engineering-hook-overkill',
        'Loading everything up front fills the context faster and worsens the degradation.',
      ),
      wrong(
        'D',
        'Ask Claude to attach a confidence score and re-check any answer below 70 percent.',
        'uncalibrated-proxy-or-metric',
        'Self-reported confidence is uncalibrated; a degraded session can be confidently wrong.',
      ),
      wrong(
        'E',
        'Add "always name specific classes, never generic patterns" to the project CLAUDE.md.',
        'prompt-as-guarantee',
        'The instruction does not restore lost findings; Claude cannot name classes it no longer has in context.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.scratchpad, C.degradation],
  },
  // 5.1 Trim verbose tool output
  {
    id: 'MB-S4-15',
    variant: 'standalone',
    taskId: '5.1',
    domainId: 'context-management-reliability',
    scenarioId: 'developer-productivity-tooling',
    selectCount: 1,
    scenarioBrief:
      'A Larkspur fleet audit checks all 40 repos for four facts: Node version, lint config, CODEOWNERS presence, and default branch. Its get_repo_metadata MCP tool returns about 90 fields per repo. After roughly 25 repos the context is nearly full, and the final report misses facts for several later repos.',
    stem: 'Which change most directly prevents the lost facts?',
    decisiveConstraint: 'Tool results consume context out of all proportion to the few fields that matter.',
    options: [
      wrong(
        'A',
        'Add "focus only on the four audit fields" to the audit prompt and rerun it.',
        'prompt-as-guarantee',
        'The full 90-field payloads still enter context, so the token growth that drops facts is unchanged.',
      ),
      wrong(
        'B',
        'Run /compact after every ten repositories so earlier results get summarized.',
        'silent-suppression-context-loss',
        'Progressive summarization can blur or drop exact values such as version numbers, the very facts being audited.',
      ),
      right(
        'C',
        'Trim each result to the four needed fields before it is added to the context.',
        'Keeping only the relevant fields stops irrelevant data from accumulating, so all 40 repos fit with exact values.',
      ),
      wrong(
        'D',
        'Audit the repos in a shuffled order so that no repo is always among the last.',
        'uncalibrated-proxy-or-metric',
        'Shuffling spreads the losses across different repos but does not stop them.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.trimOutputs],
  },

  // ───────────────────────── Scenario 5: Claude Code for CI/CD ─────────────────────────
  // 3.6 --output-format json + --json-schema
  {
    id: 'MB-S5-01',
    variant: 'standalone',
    taskId: '3.6',
    domainId: 'claude-code-config',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'Tallyline, a payments processor, reviews pull requests with headless Claude Code in GitHub Actions. A Python script regex-parses the prose review into inline comments, and it breaks whenever Claude phrases a finding differently.',
    artifact: {
      label: '.github/workflows/review.yml (step)',
      code: lines(
        '- name: Claude review',
        '  run: |',
        '    claude -p \\',
        '      "$(cat .github/review-prompt.md)" \\',
        '      > review.txt',
        '    python scripts/post_comments.py \\',
        '      review.txt',
      ),
    },
    stem: 'Which change gives the posting script reliably machine-parseable findings?',
    decisiveConstraint: 'The output must conform to a schema, not depend on how the prose is worded.',
    options: [
      wrong(
        'A',
        'Keep text output and add "respond only with valid JSON" to the end of review-prompt.md.',
        'prompt-as-guarantee',
        'A prompt request for JSON is not enforcement; occasional malformed or wrapped output will still break the script.',
      ),
      wrong(
        'B',
        'Add --verbose so each finding is printed on its own line with a predictable prefix.',
        'convention-or-drift-confusion',
        'Verbose output adds detail about the run; it does not impose a schema on findings.',
      ),
      wrong(
        'C',
        'Add --resume with the previous run’s session ID so wording stays consistent across runs.',
        'convention-or-drift-confusion',
        'Resuming carries over conversation history; it neither structures output nor fits a fresh PR review.',
      ),
      right(
        'D',
        'Add --output-format json --json-schema with a findings schema; read structured_output.',
        'These flags produce schema-conforming findings in the structured_output field that the script can post directly.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.ciJsonSchema, C.headlessSchemaLive],
  },
  // 3.1 Selective @import per package
  {
    id: 'MB-S5-02',
    variant: 'standalone',
    taskId: '3.1',
    domainId: 'claude-code-config',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'Tallyline’s monorepo has three packages, ledger/, gateway/ and webhooks/, and five standards files in docs/standards/ (money-math, pci-logging, retries, http-api, event-schemas). The CI reviewer currently sees all five for every package and comments on webhook handlers using ledger rules.',
    stem: 'Package maintainers know which standards apply to their code. How should the context be organized for the CI reviewer?',
    decisiveConstraint: 'Each package needs a different subset of shared standards, chosen by its maintainers.',
    options: [
      right(
        'A',
        'Give each package a CLAUDE.md that @imports only the standards files its maintainers pick.',
        'Selective @import keeps each package’s context to the standards that apply, using maintainer knowledge, while the files stay shared.',
      ),
      wrong(
        'B',
        'Keep one root CLAUDE.md that @imports all five files, labelled with the package each covers.',
        'prompt-as-guarantee',
        'Every package still loads all five files and relies on Claude to ignore the irrelevant ones.',
      ),
      wrong(
        'C',
        'Place all five standards in ~/.claude/CLAUDE.md of the user account on the CI runner image.',
        'wrong-layer-or-scope',
        'User-level files are outside version control and still load every standard for every package.',
      ),
      wrong(
        'D',
        'Turn each standards file into a skill and let the CI reviewer decide which ones to invoke.',
        'wrong-layer-or-scope',
        'Standards a reviewer must always apply should not depend on whether the model chooses to invoke them.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.selectiveImport],
  },
  // 3.3 Glob pattern for scattered test files
  {
    id: 'MB-S5-03',
    variant: 'standalone',
    taskId: '3.3',
    domainId: 'claude-code-config',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'Tallyline’s test conventions (use the fakeCardToken() fixture, never real card numbers, assert amounts in minor units) sit in the root CLAUDE.md and load on every review run. Test files are named *.test.ts and sit next to source files in 14 service folders.',
    stem: 'The conventions should load only when the test-generation job touches test files. Which rule definition fits?',
    decisiveConstraint: 'Test files share a naming pattern but are spread across many directories.',
    options: [
      wrong(
        'A',
        '.claude/rules/testing.md with paths: ["tests/**/*.ts"] in its YAML frontmatter.',
        'wrong-layer-or-scope',
        'Tests sit beside source files rather than under a tests/ directory, so this pattern matches almost nothing.',
      ),
      wrong(
        'B',
        'A CLAUDE.md file holding the conventions in each of the 14 service folders.',
        'wrong-layer-or-scope',
        'Fourteen copies drift apart, and they load for source edits in those folders too, not only for tests.',
      ),
      right(
        'C',
        '.claude/rules/testing.md with paths: ["**/*.test.ts"] in its YAML frontmatter.',
        'A glob on the file-name pattern matches every test file wherever it sits, and the rule loads only for them.',
      ),
      wrong(
        'D',
        '.claude/rules/testing.md with the conventions and no frontmatter at all.',
        'wrong-layer-or-scope',
        'Without paths frontmatter the rule loads in every session, just like the root CLAUDE.md.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.rulesOverSubdirectory, C.pathRulesLive],
  },
  // 3.6 Re-run with prior findings
  {
    id: 'MB-S5-04',
    variant: 'standalone',
    taskId: '3.6',
    domainId: 'claude-code-config',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'Tallyline’s reviewer runs on every push to a pull request. On one PR the first run posted 14 findings; after the author pushed fixes, the second run posted 11 findings again, including two the author had already fixed and nine near-duplicates of open threads.',
    stem: 'How should the re-run be set up so it neither repeats itself nor misses unresolved problems?',
    decisiveConstraint: 'Each run starts without memory of earlier findings.',
    options: [
      wrong(
        'A',
        'Review only the newest commit’s diff, so earlier code is never commented on again.',
        'silent-suppression-context-loss',
        'Unfixed findings in earlier commits drop out of view, and cross-commit problems are missed.',
      ),
      right(
        'B',
        'Pass in prior findings with the diff; ask only for new or still-unaddressed issues.',
        'With prior findings in context, Claude can skip what is fixed or already reported and still raise what remains.',
      ),
      wrong(
        'C',
        'Have the posting script drop any comment whose text exactly matches an earlier comment.',
        'uncalibrated-proxy-or-metric',
        'Wording varies between runs, so exact-text matching misses near-duplicates and cannot detect fixes.',
      ),
      wrong(
        'D',
        'Resume the first run’s session with --resume so Claude remembers what it posted before.',
        'convention-or-drift-confusion',
        'The resumed session holds stale reads of the old code; passing the findings explicitly is the guided approach.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.priorFindings],
  },
  // 3.6 Test generation context (select three)
  {
    id: 'MB-S5-05',
    variant: 'standalone',
    taskId: '3.6',
    domainId: 'claude-code-config',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 3,
    scenarioBrief:
      'A nightly Tallyline job runs claude -p to generate tests for modules changed that day. Reviewers reject about 60% of them: some build card numbers by hand instead of using the MockGateway and fakeCardToken() fixtures, many repeat cases already in refunds.test.ts, and many test trivial getters.',
    stem: 'Which THREE changes address the rejected output most directly? Select three.',
    decisiveConstraint: 'CI runs start with no project knowledge beyond what the repo and the prompt provide.',
    options: [
      right(
        'A',
        'Document the available fixtures, MockGateway and fakeCardToken(), in the repo’s CLAUDE.md.',
        'CLAUDE.md is how CI-invoked Claude Code learns project conventions, including which fixtures exist.',
      ),
      right(
        'B',
        'Describe valuable tests in CLAUDE.md, such as state changes and rounding, and skip getters.',
        'Explicit test-value criteria steer generation away from low-value cases like trivial getters.',
      ),
      right(
        'C',
        'Include the existing test files for each changed module in the generation context.',
        'Seeing current tests lets Claude avoid proposing scenarios the suite already covers.',
      ),
      wrong(
        'D',
        'Ask Claude for a confidence score per test and keep only tests scored above 0.8.',
        'uncalibrated-proxy-or-metric',
        'Self-rated confidence does not track duplication or fixture misuse, so the same rejects pass.',
      ),
      wrong(
        'E',
        'Switch the job to --output-format json so the generated tests arrive as structured data.',
        'convention-or-drift-confusion',
        'Output format changes how results are packaged, not which tests are written or what they use.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.ciTestContext, C.existingTests],
  },
  // 3.5 Test-driven iteration
  {
    id: 'MB-S5-06',
    variant: 'standalone',
    taskId: '3.5',
    domainId: 'claude-code-config',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A Tallyline CI job asks Claude Code to implement a new toMinorUnits() function with half-even rounding. After four prose-only rounds, each version still fails some case: negative refunds, JPY with zero decimals, or exact .5 ties.',
    stem: 'Which iteration approach is most likely to converge on a correct implementation?',
    decisiveConstraint: 'The requirements contain specific edge cases that prose keeps failing to pin down.',
    options: [
      wrong(
        'A',
        'Expand the prose spec with a longer explanation of half-even rounding and run it again.',
        'prompt-as-guarantee',
        'Four prose rounds have already failed; more prose leaves the edge cases just as open to interpretation.',
      ),
      wrong(
        'B',
        'Ask Claude to review its own implementation in the same session before each commit.',
        'uncalibrated-proxy-or-metric',
        'Same-session self-review shares the reasoning that produced the bugs and offers no concrete signal.',
      ),
      wrong(
        'C',
        'Raise the job’s turn limit so Claude has more attempts to arrive at a correct version.',
        'uncalibrated-proxy-or-metric',
        'More attempts without a concrete failure signal just repeat the guessing.',
      ),
      right(
        'D',
        'Write tests for negatives, JPY and .5 ties first, then feed back the failures.',
        'Test-driven iteration turns each edge case into a precise, checkable target and gives Claude specific failures to fix.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.testFirst],
  },
  // 4.1 Explicit criteria vs "be conservative"
  {
    id: 'MB-S5-07',
    variant: 'standalone',
    taskId: '4.1',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'Tallyline’s review prompt says: "Flag risky code. Be conservative and only report high-confidence issues." Around 70% of posted comments are about naming, formatting, or patterns copied from neighbouring files, and developers have started ignoring the bot.',
    stem: 'What change will most improve the precision of the review comments?',
    decisiveConstraint: 'Vague confidence wording does not tell the reviewer which categories matter.',
    options: [
      right(
        'A',
        'List what to report, such as float math on money, and what to skip, such as style.',
        'Explicit report and skip categories define precision directly, rather than relying on the model’s sense of confidence.',
      ),
      wrong(
        'B',
        'Have Claude score each finding’s confidence and post only those scoring above 0.9.',
        'uncalibrated-proxy-or-metric',
        'Uncalibrated self-confidence does not separate style noise from real defects.',
      ),
      wrong(
        'C',
        'Strengthen the wording to "be extremely conservative" and repeat it at the end.',
        'prompt-as-guarantee',
        'General conservatism instructions fail to improve precision compared with specific categorical criteria.',
      ),
      wrong(
        'D',
        'Drop any comment shorter than 200 characters, since terse comments tend to be style.',
        'uncalibrated-proxy-or-metric',
        'Comment length is a weak proxy; it removes short true positives and keeps long style essays.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.explicitCriteria, C.vagueInstructions],
  },
  // 4.1 Severity criteria with code examples
  {
    id: 'MB-S5-08',
    variant: 'standalone',
    taskId: '4.1',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'Tallyline’s reviewer assigns severities of critical, major or minor. The same defect, a POST /charges retry without an idempotency key, was labelled critical on one PR and minor on another last week. The on-call rota pages only for critical findings.',
    stem: 'What change will make severity classification consistent?',
    decisiveConstraint: 'Severity labels drive paging, and the model has no shared definition of each level.',
    options: [
      wrong(
        'A',
        'Run the review three times and keep the severity that a majority of runs agree on.',
        'over-engineering-hook-overkill',
        'Voting triples cost and still averages over an undefined scale rather than fixing it.',
      ),
      wrong(
        'B',
        'Have Claude add a confidence value to each severity and page only above 0.85.',
        'uncalibrated-proxy-or-metric',
        'An uncalibrated score on top of an undefined scale does not make labels consistent.',
      ),
      right(
        'C',
        'Define each severity level explicitly, with a concrete code example for each level.',
        'Explicit criteria with code examples give the model a shared scale, so the same defect gets the same label.',
      ),
      wrong(
        'D',
        'Tell Claude to "use severity carefully and consistently" at the top of the prompt.',
        'prompt-as-guarantee',
        'An exhortation adds no definition of what separates critical from minor.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.severityExamples],
  },
  // 4.2 Few-shot acceptable vs genuine patterns
  {
    id: 'MB-S5-09',
    variant: 'standalone',
    taskId: '4.2',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'Tallyline’s reviewer flags every retry around a charge call as a double-charge risk, including retries wrapped in the withIdempotency() helper, which are safe. It also misses unsafe raw retries written with newer helpers whose names it has never seen.',
    stem: 'What addition to the review prompt best teaches it to tell these cases apart?',
    decisiveConstraint: 'The reviewer must generalize the distinction to helper names it has not seen.',
    options: [
      wrong(
        'A',
        'A list of every retry helper in the codebase, each marked as safe or unsafe.',
        'wrong-layer-or-scope',
        'A fixed list matches only named helpers and goes stale as soon as a new one is written.',
      ),
      right(
        'B',
        'Two to four examples contrasting safe and unsafe retries, each with its reasoning.',
        'Few-shot examples with reasoning show the underlying distinction, so the model can generalize to new helper names.',
      ),
      wrong(
        'C',
        'An instruction never to flag code that calls withIdempotency() under any condition.',
        'prompt-as-guarantee',
        'This silences one helper but teaches nothing about unseen raw retries, the missed case.',
      ),
      wrong(
        'D',
        'Disable the double-charge category entirely until the false positives stop arriving.',
        'silent-suppression-context-loss',
        'Pausing a noisy category can protect trust short term, but it teaches the reviewer nothing and hides the real unsafe retries too.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.fewShotAcceptable],
  },
  // 4.3 Schema design: nullable + other/detail
  {
    id: 'MB-S5-10',
    variant: 'standalone',
    taskId: '4.3',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'Tallyline passes the schema below to --json-schema. Every output validates, yet about 20% of findings carry invented CWE IDs for business-logic bugs that have no CWE, and race conditions are forced into the money-math category.',
    artifact: {
      label: 'Excerpt of the findings schema',
      code: lines(
        '"finding": {',
        '  "type": "object",',
        '  "required": ["file", "line", "category",',
        '               "cwe_id"],',
        '  "properties": {',
        '    "category": { "enum": [',
        '      "injection", "authz", "money-math",',
        '      "secrets"] },',
        '    "cwe_id":   { "type": "string" }',
        '  }',
        '}',
      ),
    },
    stem: 'Which schema change best stops these fabricated and misfiled values?',
    decisiveConstraint: 'Required fields and closed enums force values even when none truthfully applies.',
    options: [
      wrong(
        'A',
        'Keep the schema and add "never invent CWE IDs" to the review prompt in bold.',
        'prompt-as-guarantee',
        'The schema still demands a value, so the instruction fights the contract and the model keeps filling it.',
      ),
      wrong(
        'B',
        'Validate cwe_id against the CWE list and drop any finding whose ID is not on it.',
        'silent-suppression-context-loss',
        'Real business-logic bugs would be discarded because the schema forced them to carry an ID.',
      ),
      wrong(
        'C',
        'Add "race-condition" to the enum and keep cwe_id required as a non-empty string.',
        'wrong-layer-or-scope',
        'This fixes one misfiled category but leaves fabricated CWE IDs and the next unlisted category.',
      ),
      right(
        'D',
        'Make cwe_id nullable and not required; add "other" to the enum with a category_detail.',
        'Nullable fields remove pressure to fabricate, and an "other" value with detail captures categories the enum does not list.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.nullableFields, C.otherEnum],
  },
  // 4.4 Retry with specific validation errors
  {
    id: 'MB-S5-11',
    variant: 'standalone',
    taskId: '4.4',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'Before posting, Tallyline’s workflow checks that each finding’s file is in the PR and its line falls inside a changed hunk. About 8% of findings fail, usually because of an off-by-a-few line number or a renamed path. Today the whole run is discarded and repeated with the same prompt.',
    stem: 'What should the workflow do with the failing findings?',
    decisiveConstraint: 'The information needed to correct the findings is present; only the output is malformed.',
    options: [
      right(
        'A',
        'Send a follow-up with the diff, the failed findings, and each specific validation error.',
        'Retry with specific error feedback gives Claude what it needs to fix structural mistakes that the source can correct.',
      ),
      wrong(
        'B',
        'Drop failing findings silently and post the rest, since 92% already pass validation.',
        'silent-suppression-context-loss',
        'Some dropped findings are real defects with a wrong line number, so true issues disappear.',
      ),
      wrong(
        'C',
        'Loosen the check so findings outside a hunk are attached to the nearest changed line.',
        'wrong-layer-or-scope',
        'Moving comments to arbitrary lines hides the error and misleads authors about where the problem is.',
      ),
      wrong(
        'D',
        'Keep repeating the identical run until every finding in the output passes validation.',
        'uncalibrated-proxy-or-metric',
        'Repeating without feedback burns cost and may never converge, because nothing tells Claude what was wrong.',
      ),
    ],
    primaryTrap: 'silent-suppression-context-loss',
    driftStatus: 'aligned',
    citations: [C.retryFeedback],
  },
  // 4.4 Retries cannot supply absent information
  {
    id: 'MB-S5-12',
    variant: 'standalone',
    taskId: '4.4',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A Tallyline CI job generates contract tests for a webhook handler that must match an acquiring bank’s callback payload. The payload spec lives in a private repo that the job does not check out. Generated tests use guessed field names, and three retries with detailed validation errors have not helped.',
    stem: 'What should the team do next?',
    decisiveConstraint: 'The information the output depends on is absent from the context.',
    options: [
      wrong(
        'A',
        'Retry with even more detailed error messages that list every mismatched field name.',
        'uncalibrated-proxy-or-metric',
        'Retries fix format and structure errors, not missing source facts; Claude can only guess again.',
      ),
      wrong(
        'B',
        'Mark the payload fields optional in the test schema so the generated tests validate.',
        'silent-suppression-context-loss',
        'Loosening the schema hides the problem and lets tests built on invented fields pass.',
      ),
      right(
        'C',
        'Stop retrying and give the job the payload spec, by checkout or by adding it to context.',
        'When required information is absent, retries cannot help; supplying the source is the fix.',
      ),
      wrong(
        'D',
        'Add few-shot examples of other banks’ callback payloads so Claude can infer the fields.',
        'prompt-as-guarantee',
        'Examples from other banks invite plausible but wrong field names rather than the real contract.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.retryLimits],
  },
  // 4.5 Batch vs synchronous (select two)
  {
    id: 'MB-S5-13',
    variant: 'standalone',
    taskId: '4.5',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 2,
    scenarioBrief:
      'Tallyline runs two Claude workloads. A release-gate risk check blocks each production deploy and must finish within 6 minutes. A weekly test-gap audit covers 2,300 modules; it starts Friday at 20:00 and results are needed by Monday at 08:00. Finance wants API costs cut.',
    stem: 'Which TWO decisions fit these requirements? Select two.',
    decisiveConstraint: 'One workload is blocking with a short deadline; the other tolerates a day or more of latency.',
    options: [
      right(
        'A',
        'Keep the release-gate check on synchronous calls, since the deploy waits for its result.',
        'Blocking checks need predictable latency, which the synchronous API provides.',
      ),
      right(
        'B',
        'Send the weekly audit through the Message Batches API with one custom_id per module.',
        'The latency-tolerant audit fits within the 24-hour batch window at about half the cost, and custom_id maps each result to its module.',
      ),
      wrong(
        'C',
        'Move the release-gate check to the Message Batches API to save 50% on every deploy.',
        'uncalibrated-proxy-or-metric',
        'Batches have no latency guarantee and can take up to 24 hours, which would stall deploys.',
      ),
      wrong(
        'D',
        'Have each batch request call file-reading tools mid-request to explore its module.',
        'convention-or-drift-confusion',
        'A batch request cannot execute tools mid-request and return results, so module content must be included up front.',
      ),
      wrong(
        'E',
        'Match batch results to modules by their order, as results return in submission order.',
        'convention-or-drift-confusion',
        'Result order is not guaranteed; custom_id is the field for correlating requests and responses.',
      ),
    ],
    primaryTrap: 'uncalibrated-proxy-or-metric',
    driftStatus: 'aligned',
    citations: [C.batchLatency, C.batchCustomId],
  },
  // 4.6 Independent reviewer instance
  {
    id: 'MB-S5-14',
    variant: 'standalone',
    taskId: '4.6',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A Tallyline job writes tests for a new partial-refund flow and then, in the same session, is told to "review your tests for gaps". The review has passed every run for a month, but production then hit a refund-after-chargeback case that no test covered.',
    stem: 'What change most improves the chance of catching such gaps?',
    decisiveConstraint: 'The reviewer shares the generator’s reasoning context.',
    options: [
      wrong(
        'A',
        'Enable extended thinking in the same session so the self-review reasons more deeply.',
        'wrong-layer-or-scope',
        'Deeper reasoning in the same context still inherits the generator’s blind spots.',
      ),
      right(
        'B',
        'Have a second, independent Claude instance review the tests against the code.',
        'An instance without the generator’s reasoning context is more likely to question assumptions and spot missing cases.',
      ),
      wrong(
        'C',
        'Ask the same session to give a confidence score and add tests where it is unsure.',
        'uncalibrated-proxy-or-metric',
        'The session is confidently wrong about its own gaps, so self-reported confidence will not surface them.',
      ),
      wrong(
        'D',
        'Make the self-review prompt stricter: "assume your tests are wrong and find the gaps".',
        'prompt-as-guarantee',
        'Stronger self-review instructions do not remove the shared context that makes self-review weak.',
      ),
    ],
    primaryTrap: 'wrong-layer-or-scope',
    driftStatus: 'aligned',
    citations: [C.independentReview, C.selfReviewLimits],
  },
  // 4.6 Per-file plus integration pass
  {
    id: 'MB-S5-15',
    variant: 'standalone',
    taskId: '4.6',
    domainId: 'prompt-engineering-structured-output',
    scenarioId: 'claude-code-ci-cd',
    selectCount: 1,
    scenarioBrief:
      'A 31-file Tallyline PR moves the daily settlement cutoff from local time to UTC in the scheduler, and touches reconciliation and payout code that read the cutoff. A single-pass review left shallow comments and called payout_window.ts safe, and never noticed that reconcile.ts still computes the cutoff in local time.',
    stem: 'Which review structure is most likely to give consistent, deep findings?',
    decisiveConstraint: 'Attention is diluted across many files, and the risk lies in data flow between them.',
    options: [
      wrong(
        'A',
        'Keep one pass but add "give every file equal depth and stay consistent" to the review prompt.',
        'prompt-as-guarantee',
        'An instruction does not remove the attention dilution of reading 31 files at once, so shallow comments and missed cross-file issues persist.',
      ),
      wrong(
        'B',
        'Review only the five largest files in the PR, where most of the risk is likely to sit.',
        'silent-suppression-context-loss',
        'Skipping files can miss the small consumer that still assumes local time.',
      ),
      wrong(
        'C',
        'Have the same session re-check its findings for contradictions before posting them.',
        'uncalibrated-proxy-or-metric',
        'Self-review in the same context inherits the diluted reading; it may reconcile wording but cannot add depth or trace the cutoff across files.',
      ),
      right(
        'D',
        'Review each file in its own pass, then run a cross-file pass on the cutoff flow.',
        'Per-file passes give focused local analysis, and an integration pass checks how the changed cutoff flows between files.',
      ),
    ],
    primaryTrap: 'prompt-as-guarantee',
    driftStatus: 'aligned',
    citations: [C.multiPass],
  },
];
