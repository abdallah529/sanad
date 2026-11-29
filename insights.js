export function partOfDay(hour) {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
}

function mostCommon(values) {
  const counts = new Map();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1])[0][0];
}

export function summarize(triggers) {
  if (!triggers.length) return null;
  return {
    count: triggers.length,
    place: mostCommon(triggers.map(t => t.place)),
    feeling: mostCommon(triggers.map(t => t.feeling)),
    time: mostCommon(triggers.map(t => partOfDay(t.hour))),
  };
}
