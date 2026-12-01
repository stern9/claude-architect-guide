import {
  DOMAINS, SCENARIOS, getQuestionFamilyId, type DomainId, type QuestionItem, type ScenarioId,
} from '../types/content';

export interface AuthoringSlot {
  id: string;
  taskId: string;
  domainId: DomainId;
  scenarioId: ScenarioId;
  pool: 'practice' | 'sealed';
  artifact: boolean;
  selectCount: 1 | 2;
  focusSubskill: string;
  authorTrack: 'd1-d2' | 'd3-d5' | 'sealed';
}

type SlotSpec = [
  taskId: string,
  scenario: (typeof SCENARIOS)[number]['number'],
  focusSubskill: string,
  requirements?: Partial<Pick<AuthoringSlot, 'artifact' | 'selectCount'>>,
];

const practice: SlotSpec[] = [
  ['1.4', 1, 'Write a standalone escalation handoff summary with verified facts and pending decisions'],
  ['1.2', 2, 'Avoid overly narrow decomposition that loses cross-module dependencies'],
  ['1.2', 2, 'Evaluate findings, re-delegate gaps, and re-synthesize iteratively', { selectCount: 2 }],
  ['1.7', 2, 'Use --resume to continue the prior session when its context still applies'],
  ['1.7', 2, 'Name modified files for targeted re-analysis after resuming', { artifact: true }],
  ['1.3', 4, 'Configure AgentDefinition description, system prompt, and restricted tools', { artifact: true, selectCount: 2 }],
  ['1.3', 4, 'Provide a goal and success criteria in the subagent prompt'],
  ['1.4', 5, 'Decompose independent concerns before applying mandatory CI gates'],
  ['1.6', 5, 'Use adaptive investigation for failing tests and fixed checks for known requirements'],
  ['1.1', 6, 'Handle stop_reason and feed tool results back into the extraction loop', { artifact: true }],
  ['1.4', 6, 'Gate the write step on successful document validation'],
  ['1.5', 6, 'Normalize heterogeneous tool results with a PostToolUse hook', { artifact: true }],
  ['1.5', 6, 'Use a blocking hook to redirect an invalid write to a safe review path'],
  ['1.6', 6, 'Split document processing by concern and preserve integration checks', { selectCount: 2 }],

  ['2.2', 1, 'Mark a business-rule failure as isRetryable: false', { artifact: true }],
  ['2.5', 2, 'Use Glob to discover files by naming pattern'],
  ['2.5', 2, 'Trace the wrapper module export in two steps before looking up callers'],
  ['2.3', 3, 'Give multiple roles access to a scoped verify_fact tool without sharing all tools'],
  ['2.1', 5, 'Rename overlapping tools to make the intended action distinct'],
  ['2.4', 5, 'Improve MCP tool descriptions so Claude chooses the indexed search over Grep', { artifact: true }],
  ['2.4', 5, 'Choose a community versus custom MCP server based on capability and ownership'],
  ['2.4', 5, 'Use ~/.claude.json for user-level server setup and account for simultaneous discovery', { artifact: true, selectCount: 2 }],
  ['2.2', 6, 'Distinguish validation errors from permission errors and choose the recovery path', { artifact: true }],
  ['2.2', 6, 'Distinguish access failure from a valid empty result'],
  ['2.3', 6, 'Replace general fetching with a constrained load_document tool', { selectCount: 2 }],

  ['3.1', 1, 'Use selective @import directives from each package CLAUDE.md', { artifact: true }],
  ['3.2', 1, 'Use argument-hint to surface required parameters on argument-free invocation', { artifact: true }],
  ['3.5', 1, 'Refine support workflow changes with incremental verification'],
  ['3.3', 3, 'Apply path-specific source-handling rules to research connectors', { artifact: true }],
  ['3.4', 3, 'Use Plan Mode for cross-module changes to a research workflow'],
  ['3.2', 4, 'Keep a personal skill variant in ~/.claude/skills/'],
  ['3.6', 5, 'Generate CI tests with existing suites supplied to avoid duplicating coverage'],
  ['3.6', 5, 'Use headless structured output for downstream CI parsing', { artifact: true }],
  ['3.6', 5, 'Scope PR review to the relevant diff and actionable findings', { selectCount: 2 }],
  ['3.1', 6, 'Account for concatenated CLAUDE.md instructions when two scopes conflict'],
  ['3.1', 6, 'Split a monolithic CLAUDE.md into path-specific .claude/rules/ files', { artifact: true }],
  ['3.2', 6, 'Distinguish skill allowed-tools behavior and load task-specific instructions on demand', { artifact: true, selectCount: 2 }],
  ['3.6', 6, 'Put reusable testing standards and fixture conventions in CLAUDE.md'],

  ['4.1', 1, 'Temporarily disable a high false-positive review category while refining it'],
  ['4.3', 1, 'Use extensible unclear or other enums with a detail string', { artifact: true }],
  ['4.3', 1, 'Use nullable fields for facts the source does not establish', { artifact: true }],
  ['4.1', 2, 'Define explicit severity criteria with concrete code examples'],
  ['4.1', 2, 'Resolve contradictory review guidelines before adding more criteria'],
  ['4.6', 2, 'Avoid attention dilution from one review pass over many files'],
  ['4.6', 2, 'Use an independent verification pass and route findings by confidence', { selectCount: 2 }],
  ['4.6', 2, 'Separate per-file review from an integration pass for cross-file findings'],
  ['4.3', 3, 'Order extraction before enrichment using auto, any, or a named tool', { artifact: true }],
  ['4.3', 4, 'State prompt normalization rules when schema validation accepts several representations'],
  ['4.5', 4, 'Resubmit only failed custom_ids in independently tracked chunks', { artifact: true, selectCount: 2 }],
  ['4.5', 4, 'Refine the prompt on a labeled sample before running the full batch'],

  ['5.5', 2, 'Segment fixture extraction accuracy by field and layout to expose weak groups'],
  ['5.2', 5, 'Honor an immediate human request and escalate when policy is silent'],
  ['5.2', 5, 'Resolve multiple matching customer records before an automated action', { artifact: true }],
  ['5.5', 5, 'Use stratified random sampling of high-confidence extractions to audit routing', { selectCount: 2 }],
];

const sealed: SlotSpec[] = [
  ['1.1', 1, 'Continue on tool_use and finish on end_turn even when interim text appears'],
  ['1.4', 1, 'Route an unresolved verification case with a self-contained handoff'],
  ['1.7', 2, 'Fork an existing session to compare alternative implementations from a common baseline'],
  ['1.2', 3, 'Partition research by source and re-delegate when the first pass leaves gaps', { selectCount: 2 }],
  ['1.3', 3, 'Pass findings and constraints explicitly to the selected isolated subagent'],
  ['1.2', 4, 'Keep coordination and specialist error routing in the hub'],
  ['1.6', 4, 'Choose fixed stages and adaptive investigation at separate points in a workflow'],
  ['1.5', 6, 'Intercept external writes with the appropriate hook and return corrective feedback', { artifact: true }],

  ['2.2', 1, 'Choose distinct recovery behavior for retryable and terminal tool errors'],
  ['2.3', 3, 'Give specialists narrow tool grants and reserve broad tools for the coordinator', { selectCount: 2 }],
  ['2.4', 4, 'Select MCP configuration scope from who should receive the server setup', { artifact: true }],
  ['2.5', 5, 'Find review targets by file pattern, then trace references with content search'],
  ['2.1', 6, 'Define differentiated tool names, intent, and input boundaries'],

  ['3.1', 2, 'Diagnose inconsistent team conventions from CLAUDE.md import scope'],
  ['3.4', 2, 'Choose an exploration-first workflow for an unfamiliar, cross-cutting refactor'],
  ['3.2', 4, 'Interpret skill frontmatter and select personal or project scope', { artifact: true }],
  ['3.5', 5, 'Refine review automation one change at a time and verify with representative diffs'],
  ['3.6', 5, 'Configure non-interactive output and keep CI review scoped to actionable changes', { selectCount: 2 }],
  ['3.3', 6, 'Limit extraction standards to matching paths and keep generic instructions shared'],

  ['4.6', 2, 'Separate per-file findings from cross-file review conclusions'],
  ['4.2', 3, 'Use contrasting examples to show how findings should cite uncertain evidence'],
  ['4.1', 5, 'Improve review precision by clarifying severity and suppression criteria'],
  ['4.5', 5, 'Choose eligible batch work and route failed requests through targeted retries'],
  ['4.3', 6, 'Design schema handling for unknown values and optional evidence', { artifact: true, selectCount: 2 }],
  ['4.4', 6, 'Feed specific validation errors back for a targeted retry'],

  ['5.1', 1, 'Preserve verified facts and provenance as conversation context grows'],
  ['5.2', 1, 'Route mandatory escalation and disambiguate matching records before actions', { selectCount: 2 }],
  ['5.4', 2, 'Use targeted exploration and carry forward relevant codebase findings'],
  ['5.3', 3, 'Propagate a failed source lookup alongside partial findings', { artifact: true }],
  ['5.5', 4, 'Calibrate human review routing by measured accuracy for each input segment'],
];

function authoringSlot(
  [taskId, scenario, focusSubskill, requirements]: SlotSpec,
  pool: AuthoringSlot['pool'],
  id: string,
): AuthoringSlot {
  const { id: domainId, number } = DOMAINS[Number(taskId[0]) - 1];
  return {
    id,
    taskId,
    domainId,
    scenarioId: SCENARIOS[scenario - 1].id,
    pool,
    artifact: requirements?.artifact ?? false,
    selectCount: requirements?.selectCount ?? 1,
    focusSubskill,
    authorTrack: pool === 'sealed' ? 'sealed' : number <= 2 ? 'd1-d2' : 'd3-d5',
  };
}

export const SLOT_MANIFEST: AuthoringSlot[] = [
  ...DOMAINS.flatMap(({ number }) => practice
    .filter(([taskId]) => taskId.startsWith(`${number}.`))
    .map((spec, index) => authoringSlot(spec, 'practice', `q-v2-p-d${number}-${String(index + 1).padStart(2, '0')}`))),
  ...sealed.map((spec, index) => authoringSlot(spec, 'sealed', `q-v2-s-${String(index + 1).padStart(2, '0')}`)),
];

export const MOCK_SCENARIO_DRAWS: readonly (readonly ScenarioId[])[] = SCENARIOS.flatMap((_, first) =>
  SCENARIOS.slice(first + 1).map((_, offset) =>
    SCENARIOS.filter((_, index) => index !== first && index !== first + offset + 1).map(({ id }) => id),
  ),
);

type MockCandidate = Pick<QuestionItem, 'id' | 'pairId' | 'domainId' | 'scenarioId' | 'pool' | 'variant'>;
type Edge = { to: number; capacity: number; reverse: Edge };

export function solveMockDraw<T extends MockCandidate>(
  candidates: readonly T[],
  draw: readonly ScenarioId[],
): T[] | null {
  if (draw.length !== 4 || new Set(draw).size !== 4) return null;

  const graph: Edge[][] = [];
  const node = () => graph.push([]) - 1;
  const source = node();
  const sink = node();
  const domains = new Map(DOMAINS.map(({ id }) => [id, node()]));
  const scenarios = new Map(draw.map((id) => [id, node()]));

  const connect = (from: number, to: number, capacity: number): Edge => {
    const forward = { to, capacity } as Edge;
    const reverse = { to: from, capacity: 0, reverse: forward };
    forward.reverse = reverse;
    graph[from].push(forward);
    graph[to].push(reverse);
    return forward;
  };

  for (const { id, targetMockItems } of DOMAINS) connect(source, domains.get(id)!, targetMockItems);
  for (const scenario of scenarios.values()) connect(scenario, sink, 15);

  // A family can supply one item, even if it has eligible variants in multiple scenarios.
  const families = new Map<string, { node: number; domain: number }>();
  const questionEdges: { candidate: T; edge: Edge }[] = [];
  for (const candidate of candidates) {
    const scenario = scenarios.get(candidate.scenarioId);
    const domain = domains.get(candidate.domainId);
    if (scenario === undefined || domain === undefined || candidate.variant === 'flipped' || candidate.pool === 'sealed') continue;

    const familyId = getQuestionFamilyId(candidate);
    let family = families.get(familyId);
    if (!family) {
      family = { node: node(), domain };
      families.set(familyId, family);
      connect(domain, family.node, 1);
    }
    if (family.domain !== domain) return null;
    questionEdges.push({ candidate, edge: connect(family.node, scenario, 1) });
  }

  // Augment through residual edges so a previous choice can be reassigned to meet both quotas.
  for (let selected = 0; selected < draw.length * 15; selected += 1) {
    const previous = new Map<number, Edge>();
    const visited = new Set([source]);
    const queue = [source];
    for (let index = 0; index < queue.length && !visited.has(sink); index += 1) {
      for (const edge of graph[queue[index]]) {
        if (edge.capacity === 0 || visited.has(edge.to)) continue;
        previous.set(edge.to, edge);
        visited.add(edge.to);
        queue.push(edge.to);
      }
    }

    if (!visited.has(sink)) return null;
    for (let current = sink; current !== source;) {
      const edge = previous.get(current)!;
      edge.capacity -= 1;
      edge.reverse.capacity += 1;
      current = edge.reverse.to;
    }
  }

  return questionEdges.filter(({ edge }) => edge.capacity === 0).map(({ candidate }) => candidate);
}
