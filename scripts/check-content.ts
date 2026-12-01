import ts from 'typescript';
import type { ZodType, ZodTypeDef } from 'zod';
import { UI_COPY } from '../src/copy.ts';
import {
  ALL_TASK_BRIEFS, ALL_FLIP_PAIRS, ALL_QUESTIONS, ALL_SCENARIO_PLAYBOOKS, DRIFT_CARDS, LAPTOP_LABS,
} from '../src/data/index.ts';
import {
  DriftCardSchema,
  FlipPairSchema,
  LaptopLabSchema,
  QuestionItemSchema,
  ScenarioIdSchema,
  ScenarioPlaybookSchema,
  TaskBriefSchema,
  TRAP_LABELS,
  type Citation,
  type QuestionItem,
} from '../src/types/content.ts';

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

const diagnostics: string[] = [];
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

    if (option.isCorrect) checkScope(`${label} correct option ${option.id}`, option.text);
    else if (!option.trapIfWrong) diagnostics.push(`${label}: wrong option ${option.id} needs trapIfWrong`);
  }
  checkCitations(label, question.citations);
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

const answerCounts = { A: 0, B: 0, C: 0, D: 0, E: 0 };
const singleSelect = questions.filter(({ selectCount }) => selectCount === 1);
for (const { options } of singleSelect) {
  const correct = options.filter(({ isCorrect }) => isCorrect);
  if (correct.length === 1) answerCounts[correct[0].id] += 1;
}
for (const [letter, count] of Object.entries(answerCounts)) {
  if (count * 5 > singleSelect.length * 3) {
    diagnostics.push(
      `Single-select key ${letter} accounts for ${count}/${singleSelect.length} answers. Maximum allowed is 60%.`,
    );
  }
}

checkCopy();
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
    { Content: 'Scenarios with questions', Count: representedScenarios.size },
    { Content: 'Drift cards', Count: drift.length },
    { Content: 'Laptop labs', Count: labs.length },
    { Content: 'Single-select keys', Count: singleSelect.length },
  ]);
  console.table(answerCounts);
}
