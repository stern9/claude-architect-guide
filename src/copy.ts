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
      guidance: 'Start here with five tailored questions in about five minutes.',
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
      guidance: 'Run quick sets, paired twists, scenario sprints, simulations, or the cold checkpoint.',
    },
  },
  activities: {
    dailyMix: {
      title: "Start today's practice",
      guidance: 'Five tailored questions: due reviews first, then new topics weighted to the exam.',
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
  },
  guideSteps: [
    {
      tab: 'Learn',
      summary: 'Read 2–3 short lessons a day across all 30 exam topics, and skim the 6 exam scenarios.',
    },
    {
      tab: 'Today',
      summary: 'Tap Start for a 5-minute daily mix. Reviews reschedule automatically based on your answers.',
    },
    {
      tab: 'Review',
      summary: 'Check where the exam differs from newer Claude docs and drill the traps that catch you.',
    },
    {
      tab: 'Practice',
      summary: 'Run Original → Twist pairs, scenario sprints, 60-question simulations, or the 30-question cold checkpoint.',
    },
  ],
} as const;
