import { createEmptyCard, FSRS5_DEFAULT_DECAY, fsrs, Rating, type Card, type Grade } from 'ts-fsrs';
import type { FsrsRating, TaskFsrsState } from '../types/content';

// FSRS-5 defaults in the installed library's extended parameter format.
// https://github.com/open-spaced-repetition/fsrs4anki/wiki/The-Algorithm/0eb4a73e143e81ab9b1fea6c6f8e431762902956
const scheduler = fsrs({
  w: [
    0.40255, 1.18385, 3.173, 15.69105, 7.1949, 0.5345, 1.4604, 0.0046, 1.54575, 0.1192,
    1.01925, 1.9395, 0.11, 0.29605, 2.2698, 0.2315, 2.9898, 0.51655, 0.6621, 0, FSRS5_DEFAULT_DECAY,
  ],
  learning_steps: ['1m'],
  relearning_steps: ['10m'],
});

const RATINGS: Record<FsrsRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

function toCard(state: TaskFsrsState): Card {
  return {
    due: new Date(state.due),
    stability: state.stability,
    difficulty: state.difficulty,
    elapsed_days: state.elapsedDays,
    scheduled_days: state.scheduledDays,
    // Each learning phase has one step, so the current step is always zero.
    learning_steps: 0,
    reps: state.reps,
    lapses: state.lapses,
    state: state.state,
    last_review: state.lastReview ? new Date(state.lastReview) : undefined,
  };
}

export function scheduleTaskReview(
  current: TaskFsrsState | undefined,
  taskId: string,
  rating: FsrsRating,
  now = new Date(),
): TaskFsrsState {
  const card = current ? toCard(current) : createEmptyCard(now);
  // Clamp against backwards device clocks or future-dated imported backups so ts-fsrs never throws Invalid delta_t.
  const effectiveNow =
    card.last_review && now.getTime() < card.last_review.getTime()
      ? card.last_review
      : now;
  const { card: next } = scheduler.next(card, effectiveNow, RATINGS[rating]);
  return {
    taskId,
    due: next.due.toISOString(),
    stability: next.stability,
    difficulty: next.difficulty,
    elapsedDays: next.elapsed_days,
    scheduledDays: next.scheduled_days,
    reps: next.reps,
    lapses: next.lapses,
    state: next.state,
    lastReview: next.last_review?.toISOString(),
  };
}

export function isTaskDue(state: TaskFsrsState | undefined, now = new Date()): boolean {
  return state === undefined || Date.parse(state.due) <= now.getTime();
}

export function suggestRating(isCorrect: boolean, elapsedMs: number): FsrsRating {
  if (!isCorrect) return 'again';
  if (elapsedMs > 120_000) return 'hard';
  if (elapsedMs <= 30_000) return 'easy';
  return 'good';
}
