import { getQuestionById } from '../data';
import type { AttemptRecord, ExamDraft, ExamResult, QuestionItem, TaskFsrsState } from '../types/content';
import { scheduleTaskReview } from './fsrs';
import { scoreExamDraft } from './scoring';
import { examResultId } from './storage';

function makeAttemptId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `att-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Scores a sitting into the records finalizeExamSession writes. Storage calls it with its own
 * authoritative copy of the draft and FSRS states (never a tab's local snapshot).
 */
export function buildFinalizeArtifacts(
  draft: ExamDraft,
  currentFsrs: Readonly<Record<string, TaskFsrsState>>,
) {
  const questions = draft.questionIds
    .map((id) => getQuestionById(id))
    .filter((q): q is QuestionItem => Boolean(q));
  const score = scoreExamDraft(questions, draft.answers);
  // Some questions were retired by a content update: the sitting is still spent (so the form's
  // first sitting can't be taken cold again), but it can't be scored fairly.
  const unscored = questions.length === 0 || questions.length !== draft.questionIds.length;

  const nowMs = Date.now();
  const completedAt = new Date(nowMs).toISOString();
  const effectiveEndMs = Math.min(nowMs, Date.parse(draft.deadlineAt));
  const durationMs = Math.max(0, effectiveEndMs - Date.parse(draft.startedAt));
  const perItemElapsedMs =
    questions.length > 0 ? Math.round(durationMs / questions.length) : 0;

  const attempts: AttemptRecord[] = score.perQuestion
    // An unscored sitting keeps only real answers to surviving questions (they were seen).
    .filter((item) => !unscored || item.selected.length > 0)
    .map((item) => ({
    id: draft.attemptIds[item.question.id] ?? makeAttemptId(),
    questionId: item.question.id,
    taskId: item.question.taskId,
    domainId: item.question.domainId,
    scenarioId: item.question.scenarioId,
    selectedOptionIds: [...item.selected],
    correctOptionIds: item.question.options
      .filter((opt) => opt.isCorrect)
      .map((opt) => opt.id),
    isCorrect: item.isCorrect,
    missedTraps: item.missedTraps,
    elapsedMs: perItemElapsedMs,
    mode: draft.mode,
    contentVersion: draft.contentVersion,
    timestamp: completedAt,
  }));

  const taskAllCorrect = new Map<string, boolean>();
  for (const item of score.perQuestion) {
    const prev = taskAllCorrect.get(item.question.taskId) ?? true;
    taskAllCorrect.set(item.question.taskId, prev && item.isCorrect);
  }
  const reviewDate = new Date(nowMs);
  const fsrsUpdates: TaskFsrsState[] = unscored ? [] : [...taskAllCorrect.entries()].map(
    ([taskId, allRight]) =>
      scheduleTaskReview(
        currentFsrs[taskId],
        taskId,
        allRight ? 'good' : 'again',
        reviewDate,
      ),
  );

  const result: ExamResult = {
    id: examResultId(draft),
    mode: draft.mode,
    ...(draft.formId ? { formId: draft.formId } : {}),
    startedAt: draft.startedAt,
    completedAt,
    durationMs,
    questionIds: [...draft.questionIds],
    drawnScenarios: [...draft.drawnScenarios],
    contentVersion: draft.contentVersion,
    totalQuestions: unscored ? draft.questionIds.length : questions.length,
    correctCount: score.correctCount,
    answeredCount: score.answeredCount,
    blankCount: unscored ? draft.questionIds.length - score.answeredCount : score.blankCount,
    domainBreakdown: score.domainBreakdown,
    answers: structuredClone(draft.answers),
    flags: [...draft.flags],
    ...(unscored ? { unscored: true } : {}),
  };

  return {
    attempts,
    fsrsUpdates,
    result,
    score,
    releaseCheckpoint: draft.mode === 'checkpoint',
  };
}

