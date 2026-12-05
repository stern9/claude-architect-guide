import {
  getQuestionById, orderFixedMockQuestions, practicePool as getPracticePool,
  type FixedMockForm, type PracticePoolOptions,
} from '../data';
import { solveMockDraw } from '../data/slot-manifest';
import {
  DOMAINS, SCENARIOS, getQuestionFamilyId,
  type AttemptRecord, type DomainId, type QuestionItem, type ScenarioId,
  type TaskFsrsState, type TrapCategory,
} from '../types/content';
import { isTaskDue } from './fsrs';
import { computeDueReviewTasks } from './studyPath';

const RECENT_MISS_MS = 7 * 24 * 60 * 60 * 1000;
const QUESTIONS_PER_SCENARIO = 15;

const releasedPools = new WeakSet<QuestionItem[]>();

/**
 * Use the returned pool directly when selecting questions after checkpoint release
 * or after a fixed mock form has been submitted.
 */
export function practicePool(progress: PracticePoolOptions): QuestionItem[] {
  const pool = getPracticePool(progress);
  if (progress.checkpointReleased || progress.releasedMockFormIds?.length) releasedPools.add(pool);
  return pool;
}

/** Any pool not authorized by practicePool() drops sealed and fixed-mock items. */
function practiceCandidates(pool: QuestionItem[]): QuestionItem[] {
  return releasedPools.has(pool)
    ? pool
    : pool.filter(({ pool: kind }) => kind !== 'sealed' && kind !== 'mock');
}

function latestQuestionTimes(attempts: AttemptRecord[]): Map<string, number> {
  const latest = new Map<string, number>();
  for (const { questionId, timestamp } of attempts) {
    latest.set(questionId, Math.max(latest.get(questionId) ?? -Infinity, Date.parse(timestamp)));
  }
  return latest;
}

function rankQuestions(
  questions: QuestionItem[],
  latest: Map<string, number>,
  rng: () => number,
): QuestionItem[] {
  return questions
    .map((question) => ({ question, seenAt: latest.get(question.id) ?? -Infinity, tie: rng() }))
    .sort((a, b) => a.seenAt - b.seenAt || a.tie - b.tie || a.question.id.localeCompare(b.question.id))
    .map(({ question }) => question);
}

export function buildLessonCheck(
  pool: QuestionItem[],
  taskId: string,
  attempts: AttemptRecord[],
  limit = 2,
  rng: () => number = Math.random,
): QuestionItem[] {
  const eligible = practiceCandidates(pool).filter((question) =>
    question.taskId === taskId && question.variant !== 'flipped');
  const ranked = rankQuestions(eligible, latestQuestionTimes(attempts), rng);
  const families = new Set<string>();
  return ranked.filter((question) => {
    const family = getQuestionFamilyId(question);
    if (families.has(family)) return false;
    families.add(family);
    return true;
  }).slice(0, Math.max(0, limit));
}

export function buildDueReviewQueue(
  pool: QuestionItem[],
  fsrsByTask: Record<string, TaskFsrsState>,
  attempts: AttemptRecord[],
  limit = 5,
  now = new Date(),
  rng: () => number = Math.random,
): QuestionItem[] {
  const dueTasks = computeDueReviewTasks(fsrsByTask, now);
  const due = new Set(dueTasks);
  const candidates = practiceCandidates(pool).filter(({ taskId }) => due.has(taskId));
  const ranked = rankQuestions(candidates, latestQuestionTimes(attempts), rng);
  const firstByTask = new Map<string, QuestionItem>();
  for (const question of ranked) {
    if (!firstByTask.has(question.taskId)) firstByTask.set(question.taskId, question);
  }
  return dueTasks.flatMap((taskId) => {
    const question = firstByTask.get(taskId);
    return question ? [question] : [];
  }).slice(0, Math.max(0, limit));
}

interface TaskReview {
  questions: QuestionItem[];
  time: number;
}

export function buildSmartQueue(
  questions: QuestionItem[],
  fsrsByTask: Record<string, TaskFsrsState>,
  attempts: AttemptRecord[],
  count = 15,
  now = new Date(),
  rng: () => number = Math.random,
): QuestionItem[] {
  const latestByQuestion = latestQuestionTimes(attempts);
  const latestByTask = new Map<string, AttemptRecord>();
  const coverage = new Map<string, number>();
  const countedQuestions = new Set<string>();
  for (const attempt of attempts) {
    const taskId = getQuestionById(attempt.questionId)?.taskId ?? attempt.taskId;
    const previous = latestByTask.get(taskId);
    if (!previous || Date.parse(attempt.timestamp) >= Date.parse(previous.timestamp)) {
      latestByTask.set(taskId, attempt);
    }
    if (!countedQuestions.has(attempt.questionId)) {
      countedQuestions.add(attempt.questionId);
      coverage.set(taskId, (coverage.get(taskId) ?? 0) + 1);
    }
  }

  const ranked = rankQuestions(practiceCandidates(questions), latestByQuestion, rng);
  const questionsByTask = new Map<string, QuestionItem[]>();
  for (const question of ranked) {
    const variants = questionsByTask.get(question.taskId) ?? [];
    variants.push(question);
    questionsByTask.set(question.taskId, variants);
  }

  const due: TaskReview[] = [];
  const missed: TaskReview[] = [];
  for (const [taskId, variants] of questionsByTask) {
    const state = fsrsByTask[taskId];
    const latest = latestByTask.get(taskId);
    const alternatives = variants.filter(({ id }) => id !== latest?.questionId);
    const options = alternatives.length ? alternatives : variants;
    if (state && isTaskDue(state, now)) {
      due.push({ questions: options, time: Date.parse(state.due) });
    } else if (latest && !latest.isCorrect) {
      const time = Date.parse(latest.timestamp);
      if (time >= now.getTime() - RECENT_MISS_MS) missed.push({ questions: options, time });
    }
  }
  due.sort((a, b) => a.time - b.time);
  missed.sort((a, b) => b.time - a.time);

  const result: QuestionItem[] = [];
  const used = new Set<string>();
  const add = (question: QuestionItem) => {
    result.push(question);
    used.add(question.id);
    if (!latestByQuestion.has(question.id)) {
      coverage.set(question.taskId, (coverage.get(question.taskId) ?? 0) + 1);
    }
  };

  while (result.length < count && (due.length || missed.length)) {
    const previousScenario = result.at(-1)?.scenarioId;
    const interleaves = ({ scenarioId }: QuestionItem) => scenarioId !== previousScenario;
    const canInterleave = ({ questions }: TaskReview) => questions.some(interleaves);
    const dueIndex = due.findIndex(canInterleave);
    const missedIndex = missed.findIndex(canInterleave);
    const [next] = dueIndex >= 0 ? due.splice(dueIndex, 1)
      : missedIndex >= 0 ? missed.splice(missedIndex, 1)
      : (due.length ? due : missed).splice(0, 1);
    add(next.questions.find(interleaves) ?? next.questions[0]);
  }

  const credit = new Map<DomainId, number>();
  const unseen = ranked.filter(({ id }) => !latestByQuestion.has(id));
  while (result.length < count) {
    const remaining = unseen.filter(({ id }) => !used.has(id));
    if (!remaining.length) break;

    const minimumCoverage = Math.min(...remaining.map(({ taskId }) => coverage.get(taskId) ?? 0));
    const leastCovered = remaining.filter(({ taskId }) => (coverage.get(taskId) ?? 0) === minimumCoverage);
    const domains = DOMAINS.filter(({ id }) => leastCovered.some(({ domainId }) => domainId === id));
    const activeWeight = domains.reduce((sum, { id, weight }) => {
      credit.set(id, (credit.get(id) ?? 0) + weight);
      return sum + weight;
    }, 0);
    const { id } = domains.sort((a, b) => credit.get(b.id)! - credit.get(a.id)!)[0];
    credit.set(id, credit.get(id)! - activeWeight);

    const taskLastSeen = ({ taskId }: QuestionItem) => {
      const latest = latestByTask.get(taskId);
      return latest ? Date.parse(latest.timestamp) : -Infinity;
    };
    const question = leastCovered.filter(({ domainId }) => domainId === id)
      .sort((a, b) => taskLastSeen(a) - taskLastSeen(b))[0];
    add(question);
  }

  return result;
}

export function buildScenarioSprint(
  questions: QuestionItem[],
  scenarioIds: ScenarioId[],
  limit = 15,
  attempts: AttemptRecord[] = [],
  rng: () => number = Math.random,
): QuestionItem[] {
  const selected = new Set(scenarioIds);
  const eligible = practiceCandidates(questions).filter(({ scenarioId }) => selected.has(scenarioId));
  return rankQuestions(eligible, latestQuestionTimes(attempts), rng).slice(0, Math.max(0, limit));
}

export function buildTrapDrill(
  questions: QuestionItem[],
  trap: TrapCategory,
  limit = 8,
  attempts: AttemptRecord[] = [],
  rng: () => number = Math.random,
): QuestionItem[] {
  const eligible = practiceCandidates(questions).filter(({ primaryTrap, options }) =>
    primaryTrap === trap || options.some(({ trapIfWrong }) => trapIfWrong === trap),
  );
  return rankQuestions(eligible, latestQuestionTimes(attempts), rng).slice(0, Math.max(0, limit));
}

export interface ExamSimulationOptions {
  drawnScenarios?: ScenarioId[];
  rng?: () => number;
  attempts?: AttemptRecord[];
}

export interface ExamQuestionSet {
  drawnScenarios: ScenarioId[];
  questions: QuestionItem[];
}

// Cap both quotas even when an incomplete bank cannot supply a full draw.
// Augmenting paths can move a family to another scenario to make room.
function bestPartialDraw(candidates: QuestionItem[], draw: ScenarioId[]): QuestionItem[] {
  interface Edge {
    to: number;
    capacity: number;
    reverse: Edge;
  }

  const graph: Edge[][] = [];
  const node = () => graph.push([]) - 1;
  const source = node();
  const sink = node();
  const connect = (from: number, to: number, capacity: number): Edge => {
    const edge = { to, capacity } as Edge;
    edge.reverse = { to: from, capacity: 0, reverse: edge };
    graph[from].push(edge);
    graph[to].push(edge.reverse);
    return edge;
  };

  const domains = new Map(DOMAINS.map(({ id, targetMockItems }) => {
    const domain = node();
    connect(source, domain, targetMockItems);
    return [id, domain];
  }));
  const scenarios = new Map(draw.map((id) => {
    const scenario = node();
    connect(scenario, sink, QUESTIONS_PER_SCENARIO);
    return [id, scenario];
  }));
  const families = new Map<string, { node: number; domain: DomainId }>();
  const choices: { question: QuestionItem; edge: Edge }[] = [];
  for (const question of candidates) {
    const familyId = getQuestionFamilyId(question);
    let family = families.get(familyId);
    if (!family) {
      family = { node: node(), domain: question.domainId };
      families.set(familyId, family);
      connect(domains.get(question.domainId)!, family.node, 1);
    }
    if (family.domain === question.domainId) {
      choices.push({ question, edge: connect(family.node, scenarios.get(question.scenarioId)!, 1) });
    }
  }

  const augment = () => {
    const previous = new Map<number, Edge>();
    const pending = [source];
    for (let index = 0; index < pending.length && !previous.has(sink); index += 1) {
      for (const edge of graph[pending[index]]) {
        if (!edge.capacity || edge.to === source || previous.has(edge.to)) continue;
        previous.set(edge.to, edge);
        pending.push(edge.to);
      }
    }
    if (!previous.has(sink)) return false;

    for (let current = sink; current !== source;) {
      const edge = previous.get(current)!;
      edge.capacity -= 1;
      edge.reverse.capacity += 1;
      current = edge.reverse.to;
    }
    return true;
  };

  while (augment()) {
    // Stop when no residual path can add a question.
  }
  return choices.filter(({ edge }) => edge.capacity === 0).map(({ question }) => question);
}

function groupByScenario(questions: QuestionItem[], draw: ScenarioId[]): ExamQuestionSet {
  return {
    drawnScenarios: draw,
    questions: draw.flatMap((id) => questions.filter(({ scenarioId }) => scenarioId === id)),
  };
}

export function buildExamSimulation(
  pool: QuestionItem[],
  { drawnScenarios, rng = Math.random, attempts = [] }: ExamSimulationOptions = {},
): ExamQuestionSet {
  const draw = drawnScenarios
    ? [...new Set(drawnScenarios)].slice(0, 4)
    : SCENARIOS.map(({ id }) => ({ id, tie: rng() })).sort((a, b) => a.tie - b.tie)
      .slice(0, 4).map(({ id }) => id);
  const eligible = practiceCandidates(pool).filter(({ scenarioId, variant }) =>
    draw.includes(scenarioId) && variant !== 'flipped',
  );
  const ranked = rankQuestions(eligible, latestQuestionTimes(attempts), rng);

  // The content checker intentionally rejects sealed items. Pool authorization has
  // already happened here, so present released items to the same quota solver.
  const candidates = ranked.map((question) => ({
    ...question,
    pool: 'practice' as const,
    question,
  }));
  const exact = solveMockDraw(candidates, draw);
  return groupByScenario(exact?.map(({ question }) => question) ?? bestPartialDraw(ranked, draw), draw);
}

export function buildColdCheckpoint(
  sealedPool: QuestionItem[],
  rng: () => number = Math.random,
): ExamQuestionSet {
  const questions = rankQuestions(sealedPool.filter(({ pool }) => pool === 'sealed'), new Map(), rng);
  return groupByScenario(questions, SCENARIOS.map(({ id }) => id));
}

/** A fixed mock form is always the same 60 items, grouped into its four scenario blocks. */
export function buildFixedMockExam(form: FixedMockForm): ExamQuestionSet {
  return { drawnScenarios: [...form.scenarios], questions: orderFixedMockQuestions(form) };
}
