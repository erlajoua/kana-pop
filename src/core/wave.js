import { FREE, WAVE, COMEBACK_AFTER, COMEBACK_MIN_KANA, COMEBACK_REVIEWS } from '../conf.js';
import {
  currentUnit, dueKana, fragileKana, inScript, isLit, isSeen, levelOf, seenKana
} from './progress.js';
import { kanaById } from '../data/kana.js';
import { words } from '../data/words.js';
import { talkCard, waveParticles } from './phraseCards.js';
import { kanaCard, wordCard } from './cards.js';
import { shuffle } from './random.js';
import { vocabCard } from './vocab.js';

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

function lessonCards(fresh, reviewCards, [first, second = first], pool, rng) {
  const cards = [];
  fresh.forEach((k, i) => {
    cards.push(kanaCard('intro', k, pool, rng), kanaCard(first, k, pool, rng));
    if (i > 0) cards.push(kanaCard(second, fresh[i - 1], pool, rng));
    cards.push(...reviewCards.splice(0, 1));
  });
  if (fresh.length) cards.push(kanaCard(second, fresh.at(-1), pool, rng));
  return cards;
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
  cards.push(...lessonCards(fresh, reviewCards, ['read', 'find'], pool, rng));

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
  const particle = basics ? { lesson: null, cards: [] } : waveParticles(store, now, rng, { canLearn: !comeback });
  cards.push(...particle.cards);
  return { kind: basics ? 'basics' : 'wave', comeback, cards, particle: particle.lesson, fresh, reviews, newWords: picked.unlit };
}

function freeWordCards(store, pool, rng) {
  const ids = new Set(pool.map(k => k.id));
  const list = words.filter(w => w.kanaIds.every(id => ids.has(id)));
  const unseen = w => w.kanaIds.filter(id => !isSeen(store, id));
  const ordered = shuffle(list, rng).sort((a, b) => new Set(unseen(a)).size - new Set(unseen(b)).size);
  const shown = new Set();
  const cards = [];
  let count = 0;
  for (const word of ordered) {
    const fresh = [...new Set(unseen(word))].filter(id => !shown.has(id));
    if (count === FREE.words || (count && shown.size + fresh.length > FREE.newKana)) break;
    fresh.forEach(id => {
      shown.add(id);
      cards.push(kanaCard('intro', kanaById.get(id), pool, rng), kanaCard('read', kanaById.get(id), pool, rng));
    });
    cards.push(wordCard('wordRead', word, list, rng), wordCard('meaning', word, list, rng));
    count += 1;
  }
  return cards;
}

export function freeCards(store, unitIds, unitList, mode, rng = Math.random) {
  const pool = unitList.filter(u => unitIds.includes(u.id)).flatMap(u => u.kana);
  if (mode === 'words') return freeWordCards(store, pool, rng);
  const kinds = { quiz: ['read', 'find'], draw: ['draw'], mixed: ['read', 'draw', 'find'] }[mode];
  const fresh = pool.filter(k => !isSeen(store, k.id)).slice(0, FREE.newKana);
  const seen = pool.filter(k => isSeen(store, k.id));
  const weakFirst = shuffle(seen, rng).sort((a, b) => levelOf(store, a.id) - levelOf(store, b.id));
  const choices = [...seen, ...fresh];
  const reviews = shuffle(weakFirst.slice(0, FREE.cards), rng).map((k, i) => kanaCard(kinds[i % kinds.length], k, choices, rng));
  const lesson = lessonCards(fresh, reviews, kinds, choices, rng);
  return [...lesson, ...reviews];
}

export function requeue(cards, index, store, rng = Math.random) {
  const card = cards[index];
  const retries = (card.retries || 0) + 1;
  if (retries > WAVE.maxRetries) return cards;
  const again = card.phrase
    ? talkCard(card.kind, card.phrase, rng)
    : card.word
    ? vocabCard(card.kind, card.word, store, rng)
    : kanaCard(card.kind === 'draw' ? 'draw' : 'read', card.kana, seenKana(store), rng);
  const at = Math.min(cards.length, index + WAVE.retryGap);
  return [...cards.slice(0, at), { ...again, retries }, ...cards.slice(at)];
}
