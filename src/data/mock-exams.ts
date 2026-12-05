import type { QuestionItem, ScenarioId } from '../types/content';
import { MOCK_A_PART_1 } from './mocks/mock-a-1';
import { MOCK_A_PART_2 } from './mocks/mock-a-2';
import { MOCK_B_PART_1 } from './mocks/mock-b-1';
import { MOCK_B_PART_2 } from './mocks/mock-b-2';

export type FixedMockId = 'mock-a' | 'mock-b';

/**
 * A fixed 60-question mock exam form. Unlike the randomized Exam Simulation, every
 * learner sees the same items, so a first attempt is a clean, comparable baseline.
 * Items stay out of every practice pool until the form has been submitted once.
 */
export interface FixedMockForm {
  id: FixedMockId;
  title: string;
  shortTitle: string;
  /** Scenario blocks in exam order (four of the six canonical scenarios). */
  scenarios: ScenarioId[];
  questions: QuestionItem[];
}

export const FIXED_MOCK_QUESTIONS_PER_FORM = 60;
export const FIXED_MOCK_DURATION_MS = 120 * 60 * 1000;

function asMock(questions: QuestionItem[]): QuestionItem[] {
  return questions.map((question) => ({ ...question, pool: 'mock' as const }));
}

export const FIXED_MOCKS: FixedMockForm[] = [
  {
    id: 'mock-a',
    title: 'Mock Exam A',
    shortTitle: 'Mock A',
    scenarios: [
      'customer-support-agent',
      'multi-agent-research',
      'code-generation-claude-code',
      'structured-data-extraction',
    ],
    questions: asMock([...MOCK_A_PART_1, ...MOCK_A_PART_2]),
  },
  {
    id: 'mock-b',
    title: 'Mock Exam B',
    shortTitle: 'Mock B',
    scenarios: [
      'developer-productivity-tooling',
      'claude-code-ci-cd',
      'customer-support-agent',
      'multi-agent-research',
    ],
    questions: asMock([...MOCK_B_PART_1, ...MOCK_B_PART_2]),
  },
];

export function getFixedMock(formId: string | undefined): FixedMockForm | undefined {
  return FIXED_MOCKS.find(({ id }) => id === formId);
}

/** Questions in exam order: grouped into the form's scenario blocks, authored order within a block. */
export function orderFixedMockQuestions(form: FixedMockForm): QuestionItem[] {
  const blocks = form.scenarios.flatMap((scenarioId) =>
    form.questions.filter((question) => question.scenarioId === scenarioId));
  const leftovers = form.questions.filter((question) => !form.scenarios.includes(question.scenarioId));
  return [...blocks, ...leftovers];
}
