import type {
  DriftCard,
  FlipPair,
  LaptopLab,
  QuestionItem,
  ScenarioId,
  ScenarioPlaybook,
  TaskBrief,
} from '../types/content';
import { DOMAIN_1_2_BRIEFS, DOMAIN_1_2_FLIP_PAIRS } from './domains-1-2';
import {
  DOMAIN_1_2_DEEP_DIVES,
  DOMAIN_1_2_EXTRA_QUESTIONS,
  SCENARIO_PLAYBOOKS_1_3_4,
} from './domains-1-2-expansion';
import {
  DOMAIN_3_4_5_BRIEFS,
  DOMAIN_3_4_5_FLIP_PAIRS,
  DRIFT_CARDS as BASE_DRIFT_CARDS,
  LAPTOP_LABS,
} from './domains-3-4-5';
import {
  DOMAIN_3_4_5_DEEP_DIVES,
  DOMAIN_3_4_5_EXTRA_QUESTIONS,
  EXTRA_DRIFT_CARDS,
  SCENARIO_PLAYBOOKS_2_5_6,
} from './domains-3-4-5-expansion';

const ALL_DEEP_DIVES = {
  ...DOMAIN_1_2_DEEP_DIVES,
  ...DOMAIN_3_4_5_DEEP_DIVES,
};

export const ALL_TASK_BRIEFS: TaskBrief[] = [
  ...DOMAIN_1_2_BRIEFS,
  ...DOMAIN_3_4_5_BRIEFS,
].map((brief) => ({
  ...brief,
  deepDive: ALL_DEEP_DIVES[brief.id] ?? brief.deepDive,
}));

export const ALL_FLIP_PAIRS: FlipPair[] = [
  ...DOMAIN_1_2_FLIP_PAIRS,
  ...DOMAIN_3_4_5_FLIP_PAIRS,
];

export const ALL_QUESTIONS: QuestionItem[] = [
  ...ALL_FLIP_PAIRS.flatMap((pair) => [pair.base, pair.flipped]),
  ...DOMAIN_1_2_EXTRA_QUESTIONS,
  ...DOMAIN_3_4_5_EXTRA_QUESTIONS,
];

export const ALL_SCENARIO_PLAYBOOKS: ScenarioPlaybook[] = [
  ...SCENARIO_PLAYBOOKS_1_3_4,
  ...SCENARIO_PLAYBOOKS_2_5_6,
].sort((a, b) => a.scenarioId.localeCompare(b.scenarioId));

export const DRIFT_CARDS: DriftCard[] = [...BASE_DRIFT_CARDS, ...EXTRA_DRIFT_CARDS];

export { LAPTOP_LABS };

export function getTaskBrief(taskId: string): TaskBrief | undefined {
  return ALL_TASK_BRIEFS.find((b) => b.id === taskId);
}

export function getFlipPair(pairId: string): FlipPair | undefined {
  return ALL_FLIP_PAIRS.find((p) => p.pairId === pairId);
}

export function getSiblingQuestion(question: QuestionItem): QuestionItem | undefined {
  if (!question.pairId) return undefined;
  const pair = getFlipPair(question.pairId);
  if (!pair) return undefined;
  return question.variant === 'base' ? pair.flipped : pair.base;
}

export function getDriftCardsForTask(taskId: string): DriftCard[] {
  return DRIFT_CARDS.filter((d) => d.taskIds.includes(taskId));
}

export function getScenarioPlaybook(scenarioId: ScenarioId): ScenarioPlaybook | undefined {
  return ALL_SCENARIO_PLAYBOOKS.find((p) => p.scenarioId === scenarioId);
}

export function getLabsForDomain(domainId: string): LaptopLab[] {
  return LAPTOP_LABS.filter((lab) => lab.domains.includes(domainId as LaptopLab['domains'][number]));
}
