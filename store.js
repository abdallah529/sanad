const KEY = 'companion.v1';
const MOODS = ['good', 'soso', 'low'];
export const PLACES = ['room', 'bathroom', 'work', 'outside', 'other'];
export const FEELINGS = ['lonely', 'bored', 'stressed', 'sad', 'tired'];
const str = v => (typeof v === 'string' ? v : '');

export function localDate(d) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// Arabic-Indic digits become Western ones so the number works in a tel: link.
function cleanPhone(text) {
  const t = str(text).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).trim();
  return (t.startsWith('+') ? '+' : '') + t.replace(/\D/g, '');
}

const items = v => (Array.isArray(v) ? v : []);

export function createStore(storage) {
  function load() {
    let raw = null;
    try { raw = JSON.parse(storage.getItem(KEY)); } catch { /* unreadable: start empty */ }
    return {
      checkins: items(raw?.checkins).filter(c => c && typeof c.date === 'string' && MOODS.includes(c.mood))
        .map(c => ({ date: c.date, mood: c.mood, note: str(c.note) }))
        .sort((a, b) => b.date.localeCompare(a.date)),
      reasons: str(raw?.reasons),
      protect: str(raw?.protect),
      phone: str(raw?.phone),
      draft: { date: str(raw?.draft?.date), note: str(raw?.draft?.note) },
      plans: items(raw?.plans).filter(p => str(p?.when) && str(p?.then)).map(p => ({ when: p.when, then: p.then })),
      triggers: items(raw?.triggers).filter(t => PLACES.includes(t?.place) && FEELINGS.includes(t?.feeling) && Number.isInteger(t?.hour))
        .map(t => ({ date: str(t.date), hour: t.hour, place: t.place, feeling: t.feeling })),
      wins: Number.isInteger(raw?.wins) && raw.wins > 0 ? raw.wins : 0,
    };
  }
  function save(patch) {
    try { storage.setItem(KEY, JSON.stringify({ ...load(), ...patch })); return true; } catch { return false; }
  }
  return {
    load,
    saveCheckin(mood, note, now) {
      if (!MOODS.includes(mood)) return false;
      const date = localDate(now);
      const rest = load().checkins.filter(c => c.date !== date);
      return save({ checkins: [{ date, mood, note: str(note) }, ...rest], draft: { date: '', note: '' } });
    },
    // A note typed before a mood is chosen.
    saveDraft: (note, now) => save({ draft: { date: localDate(now), note: str(note) } }),
    saveReasons: text => save({ reasons: str(text) }),
    saveProtect: text => save({ protect: str(text) }),
    savePhone: text => save({ phone: cleanPhone(text) }),
    addPlan(when, then) {
      const plan = { when: str(when).trim(), then: str(then).trim() };
      if (!plan.when || !plan.then) return false;
      return save({ plans: [...load().plans, plan] });
    },
    removePlan: index => save({ plans: load().plans.filter((_, i) => i !== index) }),
    addWin: () => save({ wins: load().wins + 1 }),
    addTrigger(place, feeling, now) {
      if (!PLACES.includes(place) || !FEELINGS.includes(feeling)) return false;
      const entry = { date: localDate(now), hour: now.getHours(), place, feeling };
      return save({ triggers: [...load().triggers, entry].slice(-500) });
    },
    clear() { try { storage.removeItem(KEY); return true; } catch { return false; } },
  };
}
