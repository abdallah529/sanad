// The garden saves counts only, no dates. It only ever grows, unless the person deletes it.
const KEY = 'sanad.garden';
export const TREE = 20; // leaves and blossoms that complete one tree
const KINDS = ['leaves', 'blooms'];
const count = v => (Number.isInteger(v) && v > 0 ? v : 0);
const sum = list => list.reduce((a, b) => a + b, 0);

// What is on the tree that is still growing.
export function current({ leaves, blooms, trees }) {
  const done = sum(trees);
  return { leaves: leaves - (trees.length * TREE - done), blooms: blooms - done };
}

// Each full tree joins the orchard. `trees` keeps how many blossoms each one had.
function settle({ leaves, blooms, trees }) {
  const next = { leaves, blooms, trees: [...trees] };
  for (let now = current(next); now.leaves + now.blooms >= TREE; now = current(next)) {
    next.trees.push(Math.min(TREE, now.blooms, Math.max(TREE - now.leaves, Math.round(now.blooms * TREE / (now.leaves + now.blooms)))));
  }
  return next;
}

export function createGarden(storage) {
  function load() {
    try {
      const raw = JSON.parse(storage.getItem(KEY));
      const saved = { leaves: count(raw?.leaves), blooms: count(raw?.blooms), trees: [] };
      const trees = Array.isArray(raw?.trees) ? raw.trees : [];
      const sound = trees.every(t => Number.isInteger(t) && t >= 0 && t <= TREE)
        && sum(trees) <= saved.blooms && trees.length * TREE - sum(trees) <= saved.leaves;
      return settle({ ...saved, trees: sound ? trees : [] });
    } catch { return { leaves: 0, blooms: 0, trees: [] }; }
  }
  return {
    load,
    grow(kind) {
      if (!KINDS.includes(kind)) return false;
      const now = load();
      try { storage.setItem(KEY, JSON.stringify(settle({ ...now, [kind]: now[kind] + 1 }))); return true; } catch { return false; }
    },
    clear() { try { storage.removeItem(KEY); return true; } catch { return false; } },
  };
}
