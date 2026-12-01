import type { QuestionItem, TrapCategory } from '../types/content';

export interface AnswerEvaluation {
  isCorrect: boolean;
  correctOptionIds: string[];
  missedCorrectIds: string[];
  extraWrongIds: string[];
  missedTraps: TrapCategory[];
}

export function evaluateAnswer(
  question: QuestionItem,
  selectedOptionIds: string[],
): AnswerEvaluation {
  const correctOptionIds = question.options.filter((option) => option.isCorrect).map(({ id }) => id);
  const correctIds = new Set<string>(correctOptionIds);
  const selectedIds = new Set(selectedOptionIds);
  const missedCorrectIds = correctOptionIds.filter((id) => !selectedIds.has(id));
  const extraWrongIds = [...selectedIds].filter((id) => !correctIds.has(id));
  const isCorrect = missedCorrectIds.length === 0 && extraWrongIds.length === 0;
  const missedTraps = new Set<TrapCategory>();

  for (const id of extraWrongIds) {
    const option = question.options.find((option) => option.id === id);
    missedTraps.add(option?.trapIfWrong ?? question.primaryTrap);
  }
  if (missedCorrectIds.length > 0 && missedTraps.size === 0) {
    missedTraps.add(question.primaryTrap);
  }

  return { isCorrect, correctOptionIds, missedCorrectIds, extraWrongIds, missedTraps: [...missedTraps] };
}
