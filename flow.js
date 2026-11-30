import { SITUATIONS, NIGHT_ACTIONS } from './content.js';
import { POOL } from './verses.js';

export const isNight = date => date.getHours() >= 23 || date.getHours() < 5;

export function createFlow(startIndex = 0, { night = false, quick = false, favorite = '' } = {}) {
  let step = quick ? 'situation' : 'breathe';
  let round = 0;
  let actions = [];
  const rotated = POOL.map((_, i) => POOL[(startIndex + i) % POOL.length]);
  // The favorite, if any, is shown first.
  const verses = [...rotated].sort((a, b) => (b.id === favorite) - (a.id === favorite));
  return {
    current() {
      if (step === 'action') return { step, action: actions[round] };
      if (step === 'reminder') return { step, verse: verses[round % verses.length] };
      return { step };
    },
    next() {
      step = { breathe: 'situation', action: 'reminder', reminder: 'better', closing: 'done' }[step] ?? step;
    },
    choose(id) {
      const chosen = SITUATIONS.find(s => s.id === id);
      if (step !== 'situation' || !chosen) return;
      // The chosen situation's actions come first, then the rest, each only once.
      actions = [chosen, ...SITUATIONS.filter(s => s !== chosen)].flatMap(s => s.actions);
      if (night) actions = [...NIGHT_ACTIONS, ...actions.filter(a => !a.day)];
      step = 'action';
    },
    answer(better) {
      if (step !== 'better') return;
      if (better) { step = 'closing'; return; }
      round++;
      step = round < actions.length ? 'action' : 'rest';
    },
  };
}
