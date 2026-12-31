import { DRILL, KNOWN_LEVEL, STEADY_RUN } from '../conf.js';
import { runOf } from './progress.js';
import { shuffle } from './random.js';

export const isTender = entry => entry.s <= KNOWN_LEVEL && runOf(entry) < STEADY_RUN;

export const lastLearned = (entries, items, count) => items
  .map((item, order) => ({ item, order, since: entries[item.id]?.since || 0 }))
  .filter(({ item }) => entries[item.id])
  .sort((a, b) => b.since - a.since || b.order - a.order)
  .slice(0, count)
  .map(({ item }) => item);

export function toDrill(entries, items, lessonSize) {
  const tender = list => list.filter(item => isTender(entries[item.id]));
  if (tender(lastLearned(entries, items, lessonSize)).length <= DRILL.maxTender) return [];
  return tender(lastLearned(entries, items, DRILL.recent)).slice(0, DRILL.items);
}

export function drillCards(items, rounds, cardOf, rng, previousId = null) {
  const offset = Math.floor(rng() * items.length);
  const cards = [];
  for (let round = 0; round < rounds; round++) {
    const order = shuffle(items, rng);
    if (order.length > 1 && order[0].id === (cards.at(-1)?.id ?? previousId)) order.push(order.shift());
    cards.push(...order.map(item => cardOf(item, offset + round + items.indexOf(item))));
  }
  return cards;
}

export const spamCards = (entries, items, cardOf, rng, previousId) => {
  const weakFirst = shuffle(items, rng).sort((a, b) => runOf(entries[a.id]) - runOf(entries[b.id])).slice(0, DRILL.spam);
  return weakFirst.length ? drillCards(weakFirst, Math.ceil(DRILL.spam / weakFirst.length), cardOf, rng, previousId) : [];
};
