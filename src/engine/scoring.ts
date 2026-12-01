import { DOMAINS, type DomainId, type QuestionItem, type TrapCategory } from '../types/content';

export type OptionId = QuestionItem['options'][number]['id'];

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

export interface ExamQuestionScore {
  question: QuestionItem;
  selected: OptionId[];
  isComplete: boolean;
  isCorrect: boolean;
  missedTraps: TrapCategory[];
}

export interface ExamDraftScore {
  correctCount: number;
  answeredCount: number;
  blankCount: number;
  perQuestion: ExamQuestionScore[];
  domainBreakdown: Record<DomainId, { correct: number; total: number }>;
}

export function scoreExamDraft(
  questions: QuestionItem[],
  answers: Record<string, OptionId[]>,
): ExamDraftScore {
  const domainBreakdown = Object.fromEntries(
    DOMAINS.map(({ id }) => [id, { correct: 0, total: 0 }]),
  ) as ExamDraftScore['domainBreakdown'];
  let correctCount = 0;
  let answeredCount = 0;
  const perQuestion = questions.map((question) => {
    const selected = [...(answers[question.id] ?? [])];
    const isComplete = selected.length === question.selectCount;
    const evaluation = evaluateAnswer(question, selected);
    const isCorrect = isComplete && evaluation.isCorrect;

    const domain = domainBreakdown[question.domainId];
    domain.total += 1;
    domain.correct += Number(isCorrect);
    correctCount += Number(isCorrect);
    answeredCount += Number(isComplete);

    return { question, selected, isComplete, isCorrect, missedTraps: evaluation.missedTraps };
  });
  return { correctCount, answeredCount, blankCount: questions.length - answeredCount, perQuestion, domainBreakdown };
}
