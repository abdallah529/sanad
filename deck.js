// Deals items in a mixed order, so none returns until all have been shown. Saves only the position.
const KEY = 'sanad.verse';

function mixed(items) {
  const order = [...items];
  let seed = 7;
  for (let i = order.length - 1; i > 0; i--) {
    seed = (seed * 48271) % 2147483647;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

export function createDeck(storage, items) {
  const order = mixed(items);
  // Used when nothing can be saved: start somewhere different each time.
  let position = Math.floor(Math.random() * order.length);
  return {
    next() {
      try {
        const saved = Number.parseInt(storage.getItem(KEY), 10);
        if (saved >= 0) position = saved % order.length;
        else position = 0;
        storage.setItem(KEY, String((position + 1) % order.length));
        return order[position];
      } catch { return order[position++ % order.length]; }
    },
  };
}
