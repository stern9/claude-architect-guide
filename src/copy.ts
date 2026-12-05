/**
 * Centralized plain-English guidance copy for every tab and study activity.
 * Validated by `npm run check:content` so every surface clearly tells the learner
 * what it is for and how to use it—without jargon.
 */

export const UI_COPY = {
  tabs: {
    today: {
      label: 'Today',
      heading: 'CCAR-F Study Guide',
      guidance: 'Read one short lesson, check yourself with two questions, and let reviews return on time.',
    },
    learn: {
      label: 'Learn',
      heading: 'Learn the Exam Topics',
      guidance: 'Read 30 short lessons, explore 6 exam scenarios, and run 4 laptop labs.',
    },
    review: {
      label: 'Review',
      heading: 'Review & Avoid Traps',
      guidance: 'See where the exam differs from live docs and drill mistakes you repeat.',
    },
    practice: {
      label: 'Practice',
      heading: 'Choose How to Practice',
      guidance: 'Start with short drills; save the full simulation and the one-time checkpoint for last.',
    },
  },
  activities: {
    dailyMix: {
      title: "Start today's practice",
      guidance: 'Five quick questions with due reviews first, then a mix weighted like the real exam.',
    },
    flipPairs: {
      title: 'Original → Twist pairs',
      guidance: 'Answer a scenario, then see how changing one fact flips the right architecture.',
    },
    scenarioSprint: {
      title: 'Timed scenario practice',
      guidance: 'Pick 1 to 4 of the 6 exam scenarios with a live 2-minute pace clock.',
    },
    examSimulation: {
      title: 'Exam Simulation',
      guidance: 'Answer 60 questions across 4 drawn scenarios under a strict 120-minute deadline.',
    },
    coldCheckpoint: {
      title: 'Cold Checkpoint',
      guidance: 'Test yourself once on 30 sealed questions in 60 minutes, then unlock them in practice.',
    },
    savedQuestions: {
      title: 'Saved questions',
      guidance: 'Re-practice questions you bookmarked while studying.',
    },
    learnLessons: {
      title: '30 Exam Lessons',
      guidance: 'Every official CCAR-F topic: 60-second rule first, expandable deep-dive below.',
    },
    learnScenarios: {
      title: '6 Exam Scenarios',
      guidance: 'Learn the six enterprise systems from which every sitting draws four.',
    },
    learnLabs: {
      title: '4 Laptop Labs',
      guidance: 'Build each workflow on your laptop, trigger one failure on purpose, then fix it.',
    },
    reviewDrift: {
      title: 'Exam vs. Live Docs',
      guidance: 'Compare places where Exam Guide v1.1 differs from current Claude docs.',
    },
    reviewTraps: {
      title: 'Mistake Patterns',
      guidance: 'Six recurring reasons wrong answers look tempting—tracked from your misses.',
    },
    reviewFacts: {
      title: 'Must-memorize fact sheet',
      guidance: 'Exact flags, paths, and limits that scenario questions hinge on, grouped by domain.',
    },
    sprint: {
      title: '7-Day Sprint',
      guidance: 'One checklist per day until your exam, with each step one tap away.',
    },
    fixedMocks: {
      title: 'Fixed mock exams',
      guidance: 'The same 60 questions for everyone, so a first try is an honest, comparable score.',
    },
    examTips: {
      title: 'Exam tips',
      guidance: 'Four habits that protect points on test day.',
    },
  },
  sprintSetup: {
    heading: 'How long until your exam?',
    intro:
      'Pick your exam date and time. The app turns the days before it into a step-by-step plan: one short checklist per day, with the exam itself as Day 7.',
    optOut: "I'm not on a 7-day sprint",
  },
  guideSteps: [
    {
      stage: 1,
      title: 'Cover 30 topics',
      tab: 'Learn',
      summary: 'Read one short lesson, then answer 2 quick questions on it. Today always shows your next lesson.',
    },
    {
      stage: 2,
      title: 'Exam Simulation',
      tab: 'Practice',
      summary: 'Once every topic is covered, take 60 questions in 120 minutes. Aim for 51 or more correct.',
    },
    {
      stage: 3,
      title: 'Cold Checkpoint last',
      tab: 'Practice',
      summary: 'One time only: 30 unseen questions in 60 minutes. Save it for after a passing simulation.',
    },
  ],
} as const;

interface AppointmentLike {
  dueLaterTodayCount: number;
  nextDayLabel: string | null;
  nextDayCount: number;
  estimatedMinutes: number;
}

function reviews(count: number): string {
  return `${count} ${count === 1 ? 'review' : 'reviews'}`;
}

/** Plain-English line for the next spaced-repetition appointment. */
export function formatAppointment(appointment: AppointmentLike): string | null {
  if (appointment.dueLaterTodayCount > 0) {
    return `${reviews(appointment.dueLaterTodayCount)} due later today`;
  }
  if (appointment.nextDayLabel && appointment.nextDayCount > 0) {
    return `${reviews(appointment.nextDayCount)} due ${appointment.nextDayLabel} (~${appointment.estimatedMinutes} min)`;
  }
  return null;
}
