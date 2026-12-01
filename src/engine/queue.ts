import { DOMAINS, type AttemptRecord, type DomainId, type QuestionItem, type ScenarioId, type TaskFsrsState } from '../types/content';
import { isTaskDue } from './fsrs';

const RECENT_MISS_MS = 7 * 24 * 60 * 60 * 1000;

interface TaskQuestions {
  questions: QuestionItem[];
  time: number;
}

function takeInterleaved(questions: QuestionItem[], limit: number): QuestionItem[] {
  const result: QuestionItem[] = [];
  const remaining = [...questions];
  while (result.length < limit && remaining.length > 0) {
    const previousScenario = result.at(-1)?.scenarioId;
    const index = remaining.findIndex(({ scenarioId }) => scenarioId !== previousScenario);
    result.push(remaining.splice(Math.max(0, index), 1)[0]);
  }
  return result;
}

export function buildSmartQueue(
  questions: QuestionItem[],
  fsrsByTask: Record<string, TaskFsrsState>,
  attempts: AttemptRecord[],
  count = 15,
  now = new Date(),
): QuestionItem[] {
  const latestByTask = new Map<string, AttemptRecord>();
  const seenQuestions = new Set<string>();
  for (const attempt of attempts) {
    seenQuestions.add(attempt.questionId);
    const previous = latestByTask.get(attempt.taskId);
    if (!previous || Date.parse(attempt.timestamp) >= Date.parse(previous.timestamp)) {
      latestByTask.set(attempt.taskId, attempt);
    }
  }

  const questionsByTask = new Map<string, QuestionItem[]>();
  for (const question of questions) {
    const variants = questionsByTask.get(question.taskId) ?? [];
    variants.push(question);
    questionsByTask.set(question.taskId, variants);
  }

  const due: TaskQuestions[] = [];
  const missed: TaskQuestions[] = [];
  const unseen = new Map<DomainId, TaskQuestions[]>();
  for (const [taskId, variants] of questionsByTask) {
    const state = fsrsByTask[taskId];
    const latest = latestByTask.get(taskId);
    const alternatives = variants.filter(({ id }) => id !== latest?.questionId);
    const options = (alternatives.length ? alternatives : [...variants]).sort((a, b) =>
      Number(seenQuestions.has(a.id)) - Number(seenQuestions.has(b.id)),
    );

    if (state && isTaskDue(state, now)) {
      due.push({ questions: options, time: Date.parse(state.due) });
    } else if (latest && !latest.isCorrect) {
      const time = Date.parse(latest.timestamp);
      if (time >= now.getTime() - RECENT_MISS_MS) missed.push({ questions: options, time });
    } else if (!latest && !state) {
      const domain = options[0].domainId;
      const tasks = unseen.get(domain) ?? [];
      tasks.push({ questions: options, time: 0 });
      unseen.set(domain, tasks);
    }
  }

  due.sort((a, b) => a.time - b.time);
  missed.sort((a, b) => b.time - a.time);

  const result: QuestionItem[] = [];
  const credit = new Map<DomainId, number>();
  while (result.length < count) {
    const previousScenario = result.at(-1)?.scenarioId;

    // Try every tier for an interleaved item before repeating a scenario.
    const interleave = (task: TaskQuestions) =>
      task.questions.some((question) => question.scenarioId !== previousScenario);
    const domains = DOMAINS.filter(({ id }) => unseen.get(id)?.length);
    const shouldInterleave =
      due.some(interleave) || missed.some(interleave) ||
      domains.some(({ id }) => unseen.get(id)?.some(interleave));
    const eligible = (task: TaskQuestions) => !shouldInterleave || interleave(task);

    let next: TaskQuestions | undefined;
    for (const tier of [due, missed]) {
      const index = tier.findIndex(eligible);
      if (index >= 0) {
        [next] = tier.splice(index, 1);
        break;
      }
    }

    if (!next) {
      const activeWeight = domains.reduce((sum, domain) => sum + domain.weight, 0);
      for (const { id, weight } of domains) {
        credit.set(id, (credit.get(id) ?? 0) + weight);
      }
      const domain = domains
        .filter(({ id }) => unseen.get(id)?.some(eligible))
        .sort((a, b) => (credit.get(b.id) ?? 0) - (credit.get(a.id) ?? 0))[0];
      if (!domain) break;

      const tasks = unseen.get(domain.id) ?? [];
      [next] = tasks.splice(tasks.findIndex(eligible), 1);
      credit.set(domain.id, (credit.get(domain.id) ?? 0) - activeWeight);
    }

    const question = next.questions.find(({ scenarioId }) => scenarioId !== previousScenario);
    result.push(question ?? next.questions[0]);
  }

  return result;
}

export function buildScenarioSprint(
  questions: QuestionItem[],
  scenarioIds: ScenarioId[],
  limit = 15,
): QuestionItem[] {
  const selected = new Set(scenarioIds);
  return takeInterleaved(questions.filter(({ scenarioId }) => selected.has(scenarioId)), limit);
}
