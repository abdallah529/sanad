import { POOL } from './verses.js';

// The only thing the app saves: which reminder is closest to the heart.
const KEY = 'sanad.favorite';
const known = id => POOL.some(r => r.id === id);

export function createFavorite(storage) {
  const load = () => { try { const id = storage.getItem(KEY); return known(id) ? id : ''; } catch { return ''; } };
  return {
    load,
    // Choosing the same one again removes it.
    toggle(id) {
      if (!known(id)) return false;
      try {
        if (load() === id) storage.removeItem(KEY); else storage.setItem(KEY, id);
        return true;
      } catch { return false; }
    },
  };
}
