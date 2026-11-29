import { REMINDERS, ACTIONS, WARNING, CLOSING_DUA } from './content.js';

export function createFlow({ reasons = '', protect = '', phone = '', plans = [], startIndex = 0 }) {
  const actions = ACTIONS.filter(a => a.id !== 'call' || phone);
  const guard = protect.trim() !== '';
  const queue = ['breathe'];
  if (reasons.trim()) queue.push('reasons');
  if (guard) queue.push('protect', 'warning');
  queue.push('reminder');
  if (plans.length) queue.push('plans');
  queue.push('action', 'urge', 'better');

  let r = startIndex % REMINDERS.length;
  // After a warning, the next reminder must be one of hope.
  if (guard) while (!REMINDERS[r].hope) r = (r + 1) % REMINDERS.length;
  let a = startIndex % actions.length;
  let i = 0;

  return {
    current() {
      const step = queue[i] ?? 'done';
      if (step === 'reminder') return { step, reminder: REMINDERS[r] };
      if (step === 'warning') return { step, reminder: WARNING };
      if (step === 'closing') return { step, reminder: CLOSING_DUA };
      if (step === 'action') return { step, action: actions[a] };
      return { step };
    },
    next() { if (queue[i] !== 'better' && i < queue.length) i++; },
    answer(better) {
      if (queue[i] !== 'better') return;
      if (better) { queue.push('closing'); i++; return; }
      r = (r + 1) % REMINDERS.length;
      a = (a + 1) % actions.length;
      queue.push('reminder', 'action', 'urge', 'better');
      i++;
    },
  };
}
