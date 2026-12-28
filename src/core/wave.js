import { WAVE, COMEBACK_AFTER, COMEBACK_MIN_KANA, COMEBACK_REVIEWS } from '../conf.js';
import {
  currentUnit, dueKana, fragileKana, inScript, isLit, isSeen, levelOf, readableWords, seenKana
} from './progress.js';
import { words } from '../data/words.js';
import { kanaCard, wordCard } from './cards.js';
import { shuffle } from './random.js';

export const isComeback = (store, now) =>
  Boolean(store.lastPlayed) && now - store.lastPlayed >= COMEBACK_AFTER && seenKana(store).length >= COMEBACK_MIN_KANA;

const reviewKinds = store => (store.draw ? ['read', 'find', 'draw', 'listen'] : ['read', 'find', 'listen']);
const kindFor = (kana, i, kinds) => {
  const kind = kinds[i % kinds.length];
  return kind === 'listen' && kana.romaji === 'wo' ? 'read' : kind;
};

function pickReviews(store, now, count, rng) {
  const due = dueKana(store, now);
  const rest = shuffle(seenKana(store).filter(k => !due.includes(k)), rng)
    .sort((a, b) => levelOf(store, a.id) - levelOf(store, b.id));
  return shuffle([...due, ...rest].slice(0, count), rng);
}

function pickWords(store, fresh, now, rng) {
  const freshIds = new Set(fresh.map(k => k.id));
  const candidates = words.filter(w => inScript(store, w)
    && w.kanaIds.every(id => levelOf(store, id) >= 1 || freshIds.has(id)));
  const unitId = currentUnit(store)?.id;
  const weight = w => (w.kanaIds.some(id => freshIds.has(id)) ? 2 : 0) + (w.unitId === unitId ? 1 : 0);
  const unlit = shuffle(candidates.filter(w => !isLit(store, w.id)), rng).sort((a, b) => weight(b) - weight(a));
  const due = shuffle(candidates.filter(w => isLit(store, w.id) && store.words[w.id].due <= now), rng);
  return { unlit: unlit.slice(0, WAVE.newWords), due: due.slice(0, WAVE.dueWords), pool: candidates };
}

export function buildWave(store, now, rng = Math.random, { basics = false } = {}) {
  const comeback = isComeback(store, now);
  const unit = currentUnit(store);
  const canLearn = !basics && !comeback && unit && fragileKana(store).length <= WAVE.maxFragile;
  const fresh = canLearn ? unit.kana.filter(k => !isSeen(store, k.id)).slice(0, WAVE.newKana) : [];
  const count = comeback ? COMEBACK_REVIEWS : fresh.length ? WAVE.reviewsWithNew : WAVE.reviewsAlone;
  const reviews = pickReviews(store, now, count, rng);
  const pool = [...seenKana(store), ...fresh];
  const kinds = reviewKinds(store);
  const reviewCards = reviews.map((k, i) => kanaCard(kindFor(k, i, kinds), k, pool, rng));

  const cards = reviewCards.splice(0, fresh.length ? 1 : 2);
  fresh.forEach((k, i) => {
    cards.push(kanaCard('intro', k, pool, rng), kanaCard('read', k, pool, rng));
    if (i > 0) cards.push(kanaCard('find', fresh[i - 1], pool, rng));
    cards.push(...reviewCards.splice(0, 1));
  });
  if (fresh.length) cards.push(kanaCard('find', fresh.at(-1), pool, rng));

  const picked = basics ? { unlit: [], due: [], pool: [] } : pickWords(store, fresh, now, rng);
  const meanings = [];
  picked.unlit.forEach((w, i) => {
    cards.push(wordCard('wordRead', w, picked.pool, rng));
    meanings.push(wordCard('meaning', w, picked.pool, rng));
    if (i > 0) cards.push(meanings.shift());
    cards.push(...reviewCards.splice(0, 1));
  });
  cards.push(...reviewCards, ...meanings);
  cards.push(...picked.due.map(w => wordCard('build', w, picked.pool, rng)));
  return { kind: basics ? 'basics' : 'wave', comeback, cards, fresh, reviews, newWords: picked.unlit };
}

export function freeCards(store, unitIds, unitList, mode, rng = Math.random) {
  const pool = unitList.filter(u => unitIds.includes(u.id)).flatMap(u => u.kana);
  if (mode === 'words') {
    const ids = new Set(pool.map(k => k.id));
    const list = words.filter(w => w.kanaIds.every(id => ids.has(id)));
    return shuffle(list, rng).slice(0, 10).flatMap(w => [
      wordCard('wordRead', w, list, rng), wordCard('meaning', w, list, rng)
    ]);
  }
  const kinds = { quiz: ['read', 'find'], draw: ['draw'], mixed: ['read', 'draw', 'find'] }[mode];
  const weakFirst = shuffle(pool, rng).sort((a, b) => levelOf(store, a.id) - levelOf(store, b.id));
  return shuffle(weakFirst.slice(0, 20), rng).map((k, i) => kanaCard(kinds[i % kinds.length], k, pool, rng));
}

export function requeue(cards, index, store, rng = Math.random) {
  const card = cards[index];
  const retries = (card.retries || 0) + 1;
  if (retries > WAVE.maxRetries) return cards;
  const again = card.word
    ? wordCard(card.kind, card.word, readableWords(store), rng)
    : kanaCard(card.kind === 'draw' ? 'draw' : 'read', card.kana, seenKana(store), rng);
  const at = Math.min(cards.length, index + WAVE.retryGap);
  return [...cards.slice(0, at), { ...again, retries }, ...cards.slice(at)];
}
