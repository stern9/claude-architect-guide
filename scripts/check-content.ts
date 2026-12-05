import ts from 'typescript';
import type { ZodType, ZodTypeDef } from 'zod';
import { UI_COPY } from '../src/copy.ts';
import {
  ALL_TASK_BRIEFS, ALL_FLIP_PAIRS, ALL_QUESTIONS, ALL_SCENARIO_PLAYBOOKS, BASE_PRACTICE_QUESTIONS,
  DRIFT_CARDS, LAPTOP_LABS, PRACTICE_QUESTIONS,
} from '../src/data/index.ts';
import { MOCK_SCENARIO_DRAWS, SLOT_MANIFEST, solveMockDraw } from '../src/data/slot-manifest.ts';
import { FIXED_MOCKS, FIXED_MOCK_QUESTIONS_PER_FORM } from '../src/data/mock-exams.ts';
import {
  DOMAINS,
  SCENARIOS,
  DriftCardSchema,
  FlipPairSchema,
  LaptopLabSchema,
  QuestionItemSchema,
  ScenarioIdSchema,
  ScenarioPlaybookSchema,
  TaskBriefSchema,
  TRAP_LABELS,
  getQuestionFamilyId,
  type Citation,
  type QuestionItem,
} from '../src/types/content.ts';

export { MOCK_SCENARIO_DRAWS, solveMockDraw };

declare const process: { exitCode?: number };

const ALLOWED_CITATION_PREFIXES = [
  'https://cc.sj-cdn.net/',
  'https://anthropic-partners.skilljar.com/',
  'https://www.pearsonvue.com/',
  'https://code.claude.com/',
  'https://platform.claude.com/',
  'https://modelcontextprotocol.io/',
  'https://github.com/modelcontextprotocol/',
  'https://www.anthropic.com/research/',
];
const OUT_OF_SCOPE = /\b(?:fine[\s\p{Pd}]*tun(?:e[ds]?|ing)|RLHF|Constitutional[\s\p{Pd}]+AI|AWS[\s\p{Pd}]+Bedrock|Google[\s\p{Pd}]+Vertex|Azure[\s\p{Pd}]+OpenAI|vector[\s\p{Pd}]+databases?|embedding[\s\p{Pd}]+models?|computer[\s\p{Pd}]+use|API[\s\p{Pd}]+key[\s\p{Pd}]+rotation|OAuth)\b/giu;
const EXPECTED_TASK_IDS = [7, 5, 6, 6, 6].flatMap((count, domain) =>
  Array.from({ length: count }, (_, index) => `${domain + 1}.${index + 1}`),
);

const SLOT_MATRICES = {
  practice: [
    [1, 4, 0, 2, 2, 5],
    [1, 2, 1, 0, 4, 3],
    [3, 0, 2, 1, 3, 4],
    [3, 5, 1, 3, 0, 0],
    [0, 1, 0, 0, 3, 0],
  ],
  sealed: [
    [2, 1, 2, 2, 0, 1],
    [1, 0, 1, 1, 1, 1],
    [0, 2, 0, 1, 2, 1],
    [0, 1, 1, 0, 2, 2],
    [2, 1, 1, 1, 0, 0],
  ],
} as const;
const PRACTICE_TARGET = 120;
const MOCK_DOMAIN_QUOTAS = [16, 11, 12, 12, 9];
const OPTION_REFERENCE = /\boptions?\s*(?:\(\s*)?[A-E]\b|\b[A-E]\s*(?:,|and\b|or\b|&)\s*(?:and\s+|or\s+)?[A-E]\b|\b(?:all|none) of the above\b/;

const diagnostics: string[] = [];
const warnings: string[] = [];
const copyDiagnostics: string[] = [];
const BANNED_COPY = /\b(?:Prompt\s*!=\s*Gate|Bad\s+Signal|Drift\s*&\s*Traps|Stem-1st|exact\s+set|Miss\s+Fingerprint)\b/gi;

function checkCopy(): void {
  for (const group of ['tabs', 'activities'] as const) {
    for (const [name, { guidance }] of Object.entries(UI_COPY[group])) {
      const label = `UI_COPY.${group}.${name}.guidance`;
      const text = guidance.trim();
      const withoutAbbreviations = text.replace(/\b(?:vs|e\.g|i\.e)\.(?=\s+\S)/gi, '');
      const sentenceEndings = [...withoutAbbreviations.matchAll(/[.!?]+(?=\s|$)/g)];
      if (
        text !== guidance || [...text].length > 100 || sentenceEndings.length !== 1
        || !/[.!?]$/.test(text)
      ) {
        copyDiagnostics.push(`${label}: use one sentence of at most 100 characters.`);
      }
    }
  }

  const copyPath = 'src/copy.ts';
  const sources = [
    [copyPath, ts.sys.readFile(copyPath) ?? ''],
    ...Object.entries(TRAP_LABELS).map(([trap, labels]) => [
      `TRAP_LABELS.${trap}`, Object.values(labels).join('\n'),
    ]),
  ];
  for (const [label, content] of sources) {
    for (const phrase of new Set(content.match(BANNED_COPY))) {
      copyDiagnostics.push(`${label}: replace jargon “${phrase}” with plain English.`);
    }
  }
}

function validate<Output>(
  title: string,
  records: readonly unknown[],
  schema: ZodType<Output, ZodTypeDef, unknown>,
): Output[] {
  return records.flatMap((record, index) => {
    const result = schema.safeParse(record);
    if (result.success) return [result.data];

    const id = typeof record === 'object' && record
      ? ('id' in record ? record.id : 'pairId' in record ? record.pairId : 'scenarioId' in record ? record.scenarioId : undefined)
      : undefined;
    const label = typeof id === 'string' ? id : `#${index + 1}`;
    for (const issue of result.error.issues) {
      diagnostics.push(`${title} ${label} ${issue.path.join('.') || '(record)'}: ${issue.message}`);
    }
    return [];
  });
}

function checkCitations(label: string, citations: Citation[]): void {
  for (const { url } of citations) {
    if (!ALLOWED_CITATION_PREFIXES.some((prefix) => url.startsWith(prefix))) {
      diagnostics.push(`${label}: citation is outside the official source allowlist (${url})`);
    }
  }
}

function checkScope(label: string, text: string): void {
  const matches = [...new Set(text.match(OUT_OF_SCOPE)?.map((match) => match.toLowerCase()))];
  if (matches.length) diagnostics.push(`${label}: out-of-scope topic (${matches.join(', ')})`);
}

function checkQuestion(label: string, question: QuestionItem): void {
  const correct = question.options.filter(({ isCorrect }) => isCorrect);
  if (question.selectCount !== correct.length) {
    diagnostics.push(`${label}: selectCount is ${question.selectCount}, but ${correct.length} options are keyed correct`);
  }
  const optionIds = new Set<string>();
  for (const option of question.options) {
    if (optionIds.has(option.id)) diagnostics.push(`${label}: duplicate option ID ${option.id}`);
    optionIds.add(option.id);

    if (OPTION_REFERENCE.test(option.text)) {
      diagnostics.push(`${label}: option ${option.id} refers to another option by position`);
    }

    if (option.isCorrect) checkScope(`${label} correct option ${option.id}`, option.text);
    else if (!option.trapIfWrong) diagnostics.push(`${label}: wrong option ${option.id} needs trapIfWrong`);
  }
  if (question.artifact) {
    const lines = question.artifact.code.split(/\r\n|[\n\r\u2028\u2029]/);
    if (lines.length > 14 || lines.some((line) => [...line].length > 42)) {
      diagnostics.push(`${label}: artifact must fit within 14 lines and 42 characters per line`);
    }
    checkScope(`${label} artifact code`, question.artifact.code);
  }
  checkCitations(label, question.citations);
}

function checkSlotManifest(): void {
  const ids = new Set<string>();
  if (SLOT_MANIFEST.length !== 84) diagnostics.push('Slot manifest must contain exactly 84 entries.');
  for (const slot of SLOT_MANIFEST) {
    const { id, pool, taskId, domainId, scenarioId, authorTrack, focusSubskill } = slot;
    if (ids.has(id)) diagnostics.push(`Duplicate slot ID ${id}`);
    ids.add(id);
    const domain = DOMAINS.find(({ id: candidate }) => candidate === domainId);
    if (!EXPECTED_TASK_IDS.includes(taskId) || domain?.number !== Number(taskId[0])) {
      diagnostics.push(`Slot ${id}: task ${taskId} does not belong to domain ${domainId}`);
    }
    const expectedTrack = pool === 'sealed' ? 'sealed' : Number(taskId[0]) <= 2 ? 'd1-d2' : 'd3-d5';
    if (authorTrack !== expectedTrack || !focusSubskill.trim() || !ScenarioIdSchema.safeParse(scenarioId).success
      || (slot.selectCount !== 1 && slot.selectCount !== 2)) {
      diagnostics.push(`Slot ${id}: invalid author track, focus subskill, scenario, or select count`);
    }
  }

  for (const pool of ['practice', 'sealed'] as const) {
    const slots = SLOT_MANIFEST.filter((slot) => slot.pool === pool);
    const artifactCount = pool === 'practice' ? 19 : 5;
    const multiSelectCount = pool === 'practice' ? 10 : 5;
    if (slots.filter(({ artifact }) => artifact).length !== artifactCount) {
      diagnostics.push(`${pool} manifest must contain exactly ${artifactCount} artifact slots`);
    }
    if (slots.filter(({ selectCount }) => selectCount === 2).length !== multiSelectCount) {
      diagnostics.push(`${pool} manifest must contain exactly ${multiSelectCount} Select TWO slots`);
    }

    for (const [domainIndex, { id: domainId, number }] of DOMAINS.entries()) {
      const row = SLOT_MATRICES[pool][domainIndex];
      const domainSlots = slots.filter((slot) => slot.domainId === domainId);
      for (const [scenarioIndex, { id: scenarioId }] of SCENARIOS.entries()) {
        const count = domainSlots.filter((slot) => slot.scenarioId === scenarioId).length;
        if (count !== row[scenarioIndex]) {
          diagnostics.push(`${pool} manifest D${number}/S${scenarioIndex + 1}: expected ${row[scenarioIndex]} slots, got ${count}`);
        }
      }

      if (pool === 'practice') {
        const rowTotal = row.reduce<number>((sum, count) => sum + count, 0);
        for (let index = 1; index <= rowTotal; index += 1) {
          const id = `q-v2-p-d${number}-${String(index).padStart(2, '0')}`;
          if (!domainSlots.some((slot) => slot.id === id)) diagnostics.push(`Missing practice slot ${id}`);
        }
      }
    }
  }

  const sealed = SLOT_MANIFEST.filter(({ pool }) => pool === 'sealed');
  for (let index = 1; index <= 30; index += 1) {
    const id = `q-v2-s-${String(index).padStart(2, '0')}`;
    if (!sealed.some((slot) => slot.id === id)) diagnostics.push(`Missing sealed slot ${id}`);
  }
  for (const taskId of EXPECTED_TASK_IDS) {
    const count = sealed.filter((slot) => slot.taskId === taskId).length;
    const expected = taskId === '1.2' ? 2 : taskId === '5.6' ? 0 : 1;
    if (count !== expected) diagnostics.push(`Task ${taskId}: expected ${expected} sealed slots, got ${count}`);
  }

  const practice = SLOT_MANIFEST.filter(({ pool }) => pool === 'practice');
  for (const taskId of ['2.2', '3.1', '3.2', '4.1', '4.3', '4.6', '5.2', '5.5']) {
    if (practice.filter((slot) => slot.taskId === taskId).length < 2) {
      diagnostics.push(`Task ${taskId}: expected at least two new practice slots`);
    }
  }
  const plannedPractice = [
    ...BASE_PRACTICE_QUESTIONS,
    ...practice.map((slot) => ({ ...slot, variant: 'standalone' as const })),
  ];
  checkPracticeCoverage('Planned bank', plannedPractice);
  checkMockDraws('Planned bank', plannedPractice);
}

function checkPracticeCoverage(label: string, pool: readonly Pick<QuestionItem, 'taskId'>[]): void {
  for (const taskId of EXPECTED_TASK_IDS) {
    if (pool.filter((item) => item.taskId === taskId).length < 3) {
      diagnostics.push(`${label}: task ${taskId} needs at least three practice items`);
    }
  }
}

function checkMockDraws(
  label: string,
  pool: readonly Parameters<typeof solveMockDraw>[0][number][],
): void {
  const drawKeys = new Set(MOCK_SCENARIO_DRAWS.map((draw) => [...draw].sort().join(',')));
  if (MOCK_SCENARIO_DRAWS.length !== 15 || drawKeys.size !== 15) {
    diagnostics.push('Expected all 15 unique four-scenario mock draws');
  }

  let passed = 0;
  for (const draw of MOCK_SCENARIO_DRAWS) {
    const items = solveMockDraw(pool, draw);
    if (
      !items || items.length !== 60 || new Set(items.map(getQuestionFamilyId)).size !== 60
      || items.some((item) => item.variant === 'flipped' || item.pool === 'sealed')
      || !draw.every((id) => items.filter(({ scenarioId }) => scenarioId === id).length === 15)
      || !DOMAINS.every(({ id }, index) =>
        items.filter(({ domainId }) => domainId === id).length === MOCK_DOMAIN_QUOTAS[index])
    ) {
      diagnostics.push(`${label}: cannot build a 60-item mock with exact quotas for ${draw.join(', ')}`);
    } else {
      passed += 1;
    }
  }
  console.log(`${label} mock quotas: ${passed}/15 draws feasible.`);
}

function checkAuthoredSlots(questions: readonly QuestionItem[]): void {
  const slots = new Map(SLOT_MANIFEST.map((slot) => [slot.id, slot]));
  const baselineIds = new Set(BASE_PRACTICE_QUESTIONS.map(({ id }) => id));
  for (const question of questions) {
    const slot = slots.get(question.id);
    if (!slot) {
      if (!baselineIds.has(question.id)) diagnostics.push(`Question ${question.id}: no matching authoring slot`);
      continue;
    }
    const { id, pool, taskId, domainId, scenarioId, selectCount, artifact } = slot;
    if ((question.pool ?? 'practice') !== pool || question.taskId !== taskId || question.domainId !== domainId
      || question.scenarioId !== scenarioId || question.selectCount !== selectCount
      || Boolean(question.artifact) !== artifact) {
      diagnostics.push(`Question ${id}: task, scenario, pool, select count, or artifact differs from its slot`);
    }
    if (selectCount === 2 && question.options.length !== 5) {
      diagnostics.push(`Question ${id}: Select TWO items require five options`);
    }
  }
}

/**
 * Fixed mock forms (Mock Exam A/B) live in their own 'mock' pool. Both forms are required
 * release deliverables: each must be a complete, exam-shaped 60-item form (errors, not warnings).
 */
function checkFixedMocks(seenIds: Set<string>): number {
  let validCount = 0;
  // Release gate: both named forms must exist with a full 60 items.
  for (const requiredId of ['mock-a', 'mock-b']) {
    if (!FIXED_MOCKS.some(({ id }) => id === requiredId)) diagnostics.push(`Fixed mock form ${requiredId} is missing`);
  }
  for (const form of FIXED_MOCKS) {
    const label = form.title;
    if (form.questions.length === 0) {
      diagnostics.push(`${label}: has no questions (expected ${FIXED_MOCK_QUESTIONS_PER_FORM})`);
      continue;
    }
    const valid = validate(`${label} question`, form.questions, QuestionItemSchema);
    validCount += valid.length;
    for (const question of valid) {
      const itemLabel = `${label} ${question.id}`;
      if (seenIds.has(question.id)) diagnostics.push(`${itemLabel}: duplicate question ID across pools`);
      seenIds.add(question.id);
      if (question.pool !== 'mock') diagnostics.push(`${itemLabel}: fixed mock items must use pool 'mock'`);
      if (question.pairId || question.variant !== 'standalone') {
        diagnostics.push(`${itemLabel}: fixed mock items must be standalone without a pairId`);
      }
      if (!form.scenarios.includes(question.scenarioId)) {
        diagnostics.push(`${itemLabel}: scenario ${question.scenarioId} is not one of this form's four scenarios`);
      }
      if (question.selectCount >= 2 && question.options.length !== 5) {
        diagnostics.push(`${itemLabel}: Select ${question.selectCount} items require five options`);
      }
      checkQuestion(itemLabel, question);
    }

    if (form.questions.length !== FIXED_MOCK_QUESTIONS_PER_FORM) {
      diagnostics.push(`${label}: expected ${FIXED_MOCK_QUESTIONS_PER_FORM} questions, found ${form.questions.length}`);
      continue;
    }
    for (const [index, { id, number }] of DOMAINS.entries()) {
      const count = form.questions.filter(({ domainId }) => domainId === id).length;
      if (count !== MOCK_DOMAIN_QUOTAS[index]) {
        diagnostics.push(`${label}: Domain ${number} has ${count} items, expected ${MOCK_DOMAIN_QUOTAS[index]}`);
      }
    }
    for (const scenarioId of form.scenarios) {
      const count = form.questions.filter((question) => question.scenarioId === scenarioId).length;
      if (count !== 15) diagnostics.push(`${label}: scenario ${scenarioId} has ${count} items, expected 15`);
    }
  }
  return validCount;
}

// TaskBriefSchema also validates every deepDive that is present.
const briefs = validate('Task brief', ALL_TASK_BRIEFS, TaskBriefSchema);
const pairs = validate('Flip pair', ALL_FLIP_PAIRS, FlipPairSchema);
const questions = validate('Question', ALL_QUESTIONS, QuestionItemSchema);
const drift = validate('Drift card', DRIFT_CARDS, DriftCardSchema);
const labs = validate('Laptop lab', LAPTOP_LABS, LaptopLabSchema);
const playbooks = validate('Scenario playbook', ALL_SCENARIO_PLAYBOOKS, ScenarioPlaybookSchema);
if (ALL_SCENARIO_PLAYBOOKS.length > 0) {
  const scenarioIds = new Set<string>();
  for (const { scenarioId } of playbooks) {
    if (scenarioIds.has(scenarioId)) diagnostics.push(`Duplicate scenario playbook ${scenarioId}`);
    scenarioIds.add(scenarioId);
  }
  for (const scenarioId of ScenarioIdSchema.options) {
    if (!scenarioIds.has(scenarioId)) diagnostics.push(`Missing scenario playbook ${scenarioId}`);
  }
}

const taskIds = new Set<string>();
for (const brief of briefs) {
  const label = `Task brief ${brief.id}`;
  if (taskIds.has(brief.id)) diagnostics.push(`${label}: duplicate task ID`);
  if (!EXPECTED_TASK_IDS.includes(brief.id)) diagnostics.push(`${label}: task ID is outside the 30-task blueprint`);
  taskIds.add(brief.id);
  checkScope(`${label} oneLineRule`, brief.oneLineRule);
  checkScope(`${label} mentalModel`, brief.mentalModel);
  checkCitations(label, brief.citations);
}
for (const id of EXPECTED_TASK_IDS) {
  if (!taskIds.has(id)) diagnostics.push(`Missing task brief ${id}`);
}

const representedScenarios = new Set(questions.map(({ scenarioId }) => scenarioId));
for (const id of ScenarioIdSchema.options) {
  if (!representedScenarios.has(id)) diagnostics.push(`No questions for scenario ${id}`);
}
for (const pair of pairs) {
  checkQuestion(`Flip pair ${pair.pairId} base (${pair.base.id})`, pair.base);
  checkQuestion(`Flip pair ${pair.pairId} flipped (${pair.flipped.id})`, pair.flipped);
}
const seenQuestionIds = new Set<string>();
for (const question of questions) {
  if (seenQuestionIds.has(question.id)) {
    diagnostics.push(`Duplicate question ID: ${question.id}`);
  }
  seenQuestionIds.add(question.id);
  checkQuestion(`Question ${question.id}`, question);
}
for (const card of drift) checkCitations(`Drift card ${card.id}`, card.citations);
const fixedMockCount = ts.sys.args.includes('--copy') ? 0 : checkFixedMocks(seenQuestionIds);

const fullPracticeBank = PRACTICE_QUESTIONS.length >= PRACTICE_TARGET;
if (!ts.sys.args.includes('--copy')) {
  checkSlotManifest();
  checkAuthoredSlots(questions);
  if (fullPracticeBank) {
    checkPracticeCoverage('Published practice bank', PRACTICE_QUESTIONS);
    checkMockDraws('Published practice bank', PRACTICE_QUESTIONS);
  }
}

const answerCounts = { A: 0, B: 0, C: 0, D: 0, E: 0 };
const singleSelect = questions.filter(({ selectCount }) => selectCount === 1);
for (const { options } of singleSelect) {
  const correct = options.filter(({ isCorrect }) => isCorrect);
  if (correct.length === 1) answerCounts[correct[0].id] += 1;
}
for (const [letter, count] of Object.entries(answerCounts)) {
  if (fullPracticeBank && count * 5 > singleSelect.length * 3) {
    diagnostics.push(
      `Single-select key ${letter} accounts for ${count}/${singleSelect.length} answers. Maximum allowed is 60%.`,
    );
  }
}

// A tie with a distractor gives the learner no unique length cue.
const correctIsLongest = questions.filter(({ options }) => {
  const longestCorrect = Math.max(...options.filter(({ isCorrect }) => isCorrect).map(({ text }) => text.length));
  const longestWrong = Math.max(...options.filter(({ isCorrect }) => !isCorrect).map(({ text }) => text.length));
  return longestCorrect > longestWrong;
}).length;
const longestRatio = questions.length ? correctIsLongest / questions.length : 0;
if (fullPracticeBank && longestRatio > 0.35) {
  diagnostics.push(`Correct option is longest in ${correctIsLongest}/${questions.length} items. Maximum allowed is 35%.`);
}
// The inverse cue ("the longest option is never right") is just as exploitable.
const isCorrectLongest = ({ options }: (typeof questions)[number]) =>
  Math.max(...options.filter(({ isCorrect }) => isCorrect).map(({ text }) => text.length))
  > Math.max(...options.filter(({ isCorrect }) => !isCorrect).map(({ text }) => text.length));
if (fullPracticeBank && longestRatio < 0.15) {
  diagnostics.push(`Correct option is longest in only ${correctIsLongest}/${questions.length} items. Minimum is 15% (avoid an inverse length cue).`);
}
const sealedItems = questions.filter(({ pool }) => pool === 'sealed');
const sealedLongest = sealedItems.filter(isCorrectLongest).length;
if (fullPracticeBank && sealedItems.length && sealedLongest / sealedItems.length < 0.15) {
  diagnostics.push(`Sealed checkpoint: correct option is longest in only ${sealedLongest}/${sealedItems.length} items. Minimum is 15%.`);
}

checkCopy();
for (const message of warnings) console.warn(`WARN ${message}`);
if (copyDiagnostics.length > 0) {
  console.error(`check:copy failed with ${copyDiagnostics.length} issue(s).`);
  for (const message of copyDiagnostics) console.error(`- ${message}`);
  process.exitCode = 1;
} else {
  console.log('check:copy passed.');
}

if (!ts.sys.args.includes('--copy') && diagnostics.length > 0) {
  console.error(`Content check failed with ${diagnostics.length} issue(s).`);
  for (const message of diagnostics) console.error(`- ${message}`);
  process.exitCode = 1;
} else if (!ts.sys.args.includes('--copy')) {
  console.log('Content check passed.');
  console.table([
    { Content: 'Task briefs', Count: briefs.length },
    { Content: 'Task deep dives', Count: briefs.filter(({ deepDive }) => deepDive).length },
    { Content: 'Scenario playbooks', Count: playbooks.length },
    { Content: 'Flip pairs', Count: pairs.length },
    { Content: 'Questions', Count: questions.length },
    { Content: 'Fixed mock items', Count: fixedMockCount },
    { Content: 'Scenarios with questions', Count: representedScenarios.size },
    { Content: 'Drift cards', Count: drift.length },
    { Content: 'Laptop labs', Count: labs.length },
    { Content: 'Single-select keys', Count: singleSelect.length },
  ]);
  console.table(answerCounts);
  const gateStatus = fullPracticeBank ? 'enforced' : `enforcement starts at ${PRACTICE_TARGET} practice items`;
  console.log(`Correct option longest: ${correctIsLongest}/${questions.length} (${(longestRatio * 100).toFixed(1)}%, limit 35%, ${gateStatus}).`);
}
