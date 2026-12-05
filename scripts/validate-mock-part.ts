/**
 * Validate one fixed-mock part file in isolation.
 * Usage: npx tsx scripts/validate-mock-part.ts <a-1|a-2|b-1|b-2>
 */
import { QuestionItemSchema, type QuestionItem } from '../src/types/content';

const SPEC: Record<string, { exportName: string; prefix: string; quotas: Record<string, Record<string, number>> }> = {
  'a-1': { exportName: 'MOCK_A_PART_1', prefix: 'MA-', quotas: {
    'customer-support-agent': { 'agentic-architecture': 6, 'tool-design-mcp': 4, 'prompt-engineering-structured-output': 2, 'context-management-reliability': 3 },
    'multi-agent-research': { 'agentic-architecture': 7, 'tool-design-mcp': 4, 'prompt-engineering-structured-output': 1, 'context-management-reliability': 3 },
  } },
  'b-2': { exportName: 'MOCK_B_PART_2', prefix: 'MB-', quotas: {
    'customer-support-agent': { 'agentic-architecture': 6, 'tool-design-mcp': 4, 'prompt-engineering-structured-output': 2, 'context-management-reliability': 3 },
    'multi-agent-research': { 'agentic-architecture': 7, 'tool-design-mcp': 3, 'prompt-engineering-structured-output': 1, 'context-management-reliability': 4 },
  } },
  'a-2': { exportName: 'MOCK_A_PART_2', prefix: 'MA-', quotas: {
    'code-generation-claude-code': { 'claude-code-config': 11, 'agentic-architecture': 1, 'tool-design-mcp': 1, 'context-management-reliability': 2 },
    'structured-data-extraction': { 'prompt-engineering-structured-output': 9, 'agentic-architecture': 2, 'tool-design-mcp': 2, 'claude-code-config': 1, 'context-management-reliability': 1 },
  } },
  'b-1': { exportName: 'MOCK_B_PART_1', prefix: 'MB-', quotas: {
    'developer-productivity-tooling': { 'tool-design-mcp': 4, 'claude-code-config': 6, 'agentic-architecture': 3, 'context-management-reliability': 2 },
    'claude-code-ci-cd': { 'claude-code-config': 6, 'prompt-engineering-structured-output': 9 },
  } },
};

const DOMAIN_OF_TASK: Record<string, string> = {
  '1': 'agentic-architecture', '2': 'tool-design-mcp', '3': 'claude-code-config',
  '4': 'prompt-engineering-structured-output', '5': 'context-management-reliability',
};

const part = process.argv[2];
const spec = SPEC[part];
if (!spec) { console.error('usage: validate-mock-part.ts <a-1|a-2|b-1|b-2>'); process.exit(2); }

const mod = await import(`../src/data/mocks/mock-${part}.ts`);
const items: QuestionItem[] = mod[spec.exportName];
const errors: string[] = [];
const warn: string[] = [];
const ids = new Set<string>();
let longest = 0;
const letters: Record<string, number> = {};
const selects: Record<number, number> = {};
const tasks = new Set<string>();

for (const raw of items) {
  const r = QuestionItemSchema.safeParse(raw);
  const label = (raw as QuestionItem)?.id ?? '?';
  if (!r.success) { errors.push(`${label}: schema: ${r.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`); continue; }
  const q = r.data;
  if (!q.id.startsWith(spec.prefix)) errors.push(`${q.id}: id must start with ${spec.prefix}`);
  if (ids.has(q.id)) errors.push(`${q.id}: duplicate id`);
  ids.add(q.id);
  if (q.pairId) errors.push(`${q.id}: no pairId in fixed mocks`);
  if (q.variant !== 'standalone') errors.push(`${q.id}: variant must be standalone`);
  if (DOMAIN_OF_TASK[q.taskId[0]] !== q.domainId) errors.push(`${q.id}: taskId ${q.taskId} does not match domain ${q.domainId}`);
  const correct = q.options.filter((o) => o.isCorrect);
  if (correct.length !== q.selectCount) errors.push(`${q.id}: selectCount ${q.selectCount} but ${correct.length} correct`);
  const expectedIds = ['A', 'B', 'C', 'D', 'E'].slice(0, q.options.length);
  if (q.options.map((o) => o.id).join() !== expectedIds.join()) errors.push(`${q.id}: option ids must be ${expectedIds.join(',')} in order`);
  if (q.selectCount === 1 && q.options.length !== 4) errors.push(`${q.id}: single-select must have 4 options`);
  if (q.selectCount >= 2 && q.options.length !== 5) errors.push(`${q.id}: multi-select must have 5 options`);
  for (const o of q.options) if (!o.isCorrect && !o.trapIfWrong) errors.push(`${q.id}/${o.id}: wrong option needs trapIfWrong`);
  if (!(q.scenarioId in spec.quotas)) errors.push(`${q.id}: scenario ${q.scenarioId} not in this part`);
  const maxC = Math.max(...correct.map((o) => o.text.length));
  const maxW = Math.max(...q.options.filter((o) => !o.isCorrect).map((o) => o.text.length));
  if (maxC > maxW) longest += 1;
  if (q.selectCount === 1) letters[correct[0].id] = (letters[correct[0].id] ?? 0) + 1;
  selects[q.selectCount] = (selects[q.selectCount] ?? 0) + 1;
  tasks.add(q.taskId);
}

for (const [scenario, quota] of Object.entries(spec.quotas)) {
  for (const [domain, n] of Object.entries(quota)) {
    const got = items.filter((q) => q.scenarioId === scenario && q.domainId === domain).length;
    if (got !== n) errors.push(`quota ${scenario}/${domain}: need ${n}, have ${got}`);
  }
}
const total = Object.values(spec.quotas).flatMap((q) => Object.values(q)).reduce((a, b) => a + b, 0);
if (items.length !== total) errors.push(`need ${total} items, have ${items.length}`);
const ratio = items.length ? longest / items.length : 0;
if (ratio > 0.3) errors.push(`correct option is longest in ${longest}/${items.length} (max 30%)`);
if (ratio < 0.15 && items.length) errors.push(`correct option is longest in only ${longest}/${items.length} (min 15%; avoid an inverse length tell)`);
const multi = (selects[2] ?? 0) + (selects[3] ?? 0);
if (multi < 5 || multi > 9) errors.push(`multi-select count ${multi}; want 5-9 per 30`);
if ((selects[3] ?? 0) < 1) errors.push('need at least 1 select-three item per 30');
const singles = selects[1] ?? 0;
for (const L of ['A', 'B', 'C', 'D']) {
  const n = letters[L] ?? 0;
  if (singles >= 20 && (n < singles * 0.15 || n > singles * 0.35)) warn.push(`answer letter ${L} used ${n}/${singles} single-select times`);
}

console.log(`part ${part}: ${items.length} items, tasks covered: ${[...tasks].sort().join(' ')}`);
console.log(`selectCount: ${JSON.stringify(selects)}, single-select answer letters: ${JSON.stringify(letters)}, correct-longest ${longest}/${items.length}`);
warn.forEach((w) => console.log(`WARN ${w}`));
if (errors.length) { errors.forEach((e) => console.log(`ERROR ${e}`)); process.exit(1); }
console.log('OK');
