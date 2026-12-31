import { COMEBACK_AFTER, COMEBACK_MIN_KANA, COMEBACK_REVIEWS, DRILL, FREE, MIXUP, WAVE } from '../conf.js';
import { units, unitsForScript } from '../data/kana.js';
import { kanaCard } from './cards.js';
import { drillCards, toDrill } from './drill.js';
import { duelCards, rivalsIn } from './mixups.js';
import { currentUnit, dueKana, fragileKana, isSeen, levelOf, seenKana } from './progress.js';
import { shuffle } from './random.js';
import { vocabCard } from './vocab.js';

export const isComeback = (store, now) =>
  Boolean(store.lastPlayed) && now - store.lastPlayed >= COMEBACK_AFTER && seenKana(store).length >= COMEBACK_MIN_KANA;

const kindsOf = store => (store.draw ? ['read', 'find', 'draw', 'listen'] : ['read', 'find', 'listen']);
const audible = (kind, kana) => (kind === 'listen' && kana.romaji === 'wo' ? 'read' : kind);
const exercise = (store, pool, kinds, rng) => {
  const rivals = rivalsIn(store);
  return (kana, i) => kanaCard(audible(kinds[i % kinds.length], kana), kana, pool, rng, rivals);
};

export const kanaToDrill = store => toDrill(store.skills, unitsForScript(store.script).flatMap(u => u.kana), WAVE.newKana);

function pickReviews(store, now, count, rng) {
  const due = dueKana(store, now);
  const rest = shuffle(seenKana(store).filter(k => !due.includes(k)), rng)
    .sort((a, b) => levelOf(store, a.id) - levelOf(store, b.id));
  return shuffle([...due, ...rest].slice(0, count), rng);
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

export function buildWave(store, now, rng = Math.random, { force = false } = {}) {
  const comeback = isComeback(store, now) && !force;
  const kinds = kindsOf(store);
  const seen = seenKana(store);
  const drilled = comeback || force ? [] : kanaToDrill(store);
  const canLearn = force || (!comeback && !drilled.length && fragileKana(store).length <= WAVE.maxFragile);
  const fresh = canLearn ? (currentUnit(store)?.kana || []).filter(k => !isSeen(store, k.id)).slice(0, WAVE.newKana) : [];
  const count = comeback ? COMEBACK_REVIEWS : fresh.length || drilled.length ? WAVE.reviewsWithNew : WAVE.reviewsAlone;
  const reviews = pickReviews(store, now, count + drilled.length, rng).filter(k => !drilled.includes(k)).slice(0, count);
  const pool = [...seen, ...fresh];
  const cardOf = exercise(store, pool, kinds, rng);
  const reviewCards = reviews.map(cardOf);
  const cards = [
    ...reviewCards.splice(0, fresh.length ? 1 : 2),
    ...(drilled.length ? drillCards(drilled, DRILL.rounds, cardOf, rng) : []),
    ...lessonCards(fresh, reviewCards, ['read', 'find'], pool, rng),
    ...duelCards(store, MIXUP.waveDuels, 1, rng),
    ...shuffle(fresh, rng).map(k => kanaCard(audible('listen', k), k, pool, rng)),
    ...reviewCards
  ];
  return { comeback, cards, drilled, fresh, reviews };
}

export function freeCards(store, unitIds, mode, rng = Math.random) {
  const pool = units.filter(u => unitIds.includes(u.id)).flatMap(u => u.kana);
  const kinds = { quiz: ['read', 'find'], draw: ['draw'], mixed: ['read', 'draw', 'find'] }[mode];
  const fresh = pool.filter(k => !isSeen(store, k.id)).slice(0, FREE.newKana);
  const seen = pool.filter(k => isSeen(store, k.id));
  const choices = [...seen, ...fresh];
  const rivals = rivalsIn(store);
  const isMixed = k => rivals(k.id).length > 0;
  const weakFirst = shuffle(seen, rng).sort((a, b) => isMixed(b) - isMixed(a) || levelOf(store, a.id) - levelOf(store, b.id));
  const reviews = shuffle(weakFirst.slice(0, FREE.cards), rng).map(exercise(store, choices, kinds, rng));
  const lesson = lessonCards(fresh, reviews, kinds, choices, rng);
  return [...lesson, ...reviews];
}

export const freeSpam = (store, unitIds, mode) => {
  const more = s => freeCards(s, unitIds, mode);
  return { kind: 'free', more, cards: more(store) };
};

export function requeue(cards, index, store, rng = Math.random) {
  const card = cards[index];
  const retries = (card.retries || 0) + 1;
  if (retries > WAVE.maxRetries) return cards;
  const again = card.word
    ? vocabCard(card.kind, card.word, store, rng)
    : kanaCard(card.kind === 'draw' ? 'draw' : 'read', card.kana, seenKana(store), rng, rivalsIn(store));
  const at = Math.min(cards.length, index + WAVE.retryGap);
  return [...cards.slice(0, at), { ...again, retries }, ...cards.slice(at)];
}
