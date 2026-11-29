import { REMINDERS, PLANS } from './content.js';

export function createFlow(startIndex = 0) {
  let step = 'breathe';
  let round = 0;
  const pick = list => list[(startIndex + round) % list.length];
  return {
    current() {
      if (step !== 'support') return { step };
      return { step, verse: pick(REMINDERS), plan: PLANS[round % PLANS.length], reachOut: round >= 2 };
    },
    next() {
      step = { breathe: 'support', support: 'better', closing: 'done' }[step] ?? step;
    },
    answer(better) {
      if (step !== 'better') return;
      if (better) { step = 'closing'; return; }
      round++;
      step = 'support';
    },
  };
}
