import { FIND_CHANCE, FIND_GUARANTEED_AFTER } from '../conf.js';
import { finds } from '../data/finds.js';
import { pick } from './random.js';

export function drawFind(store, rng = Math.random) {
  const left = finds.filter(f => !store.finds.includes(f.id));
  const lucky = store.sinceFind + 1 >= FIND_GUARANTEED_AFTER || rng() < FIND_CHANCE;
  if (!left.length || !lucky) return { store: { ...store, sinceFind: store.sinceFind + 1 }, find: null };
  const find = pick(left, rng);
  return { store: { ...store, finds: [...store.finds, find.id], sinceFind: 0 }, find };
}
