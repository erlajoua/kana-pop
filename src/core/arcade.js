import { FAMILIES, POINTS, TWIN_SHAPES } from '../conf.js';
import { currentUnit, levelOf, readableWords, seenKana } from './progress.js';
import { kanaById, units } from '../data/kana.js';
import { kanaCard, wordCard } from './cards.js';
import { canMix, mixPool, phraseLevel, talkCard } from './phraseCards.js';
import { vocabCard } from './vocab.js';
import { pick } from './random.js';

const MIN_POOL = 5;

export function arcadePool(store) {
  const seen = seenKana(store).filter(k => levelOf(store, k.id) >= 1);
  return seen.length >= MIN_POOL ? seen : (currentUnit(store) || units[0]).kana;
}

export const isArcadeOpen = (game, store) => (game.needsPhrases
  ? canMix(store)
  : !game.needsWords || readableWords(store).length >= game.needsWords);

export function arcadeCard(game, store, previousId, rng = Math.random) {
  const kind = pick(game.kinds, rng);
  if (kind === 'build') {
    const list = readableWords(store);
    const others = list.filter(w => w.id !== previousId);
    return wordCard('build', pick(others.length ? others : list, rng), list, rng);
  }
  if (kind === 'flash') {
    const others = readableWords(store).filter(w => w.id !== previousId);
    return vocabCard('flash', pick(others, rng), store, rng);
  }
  if (kind === 'gap') {
    const others = mixPool(store).filter(p => p.id !== previousId);
    const [a, b] = [pick(others, rng), pick(others, rng)];
    return talkCard('gap', phraseLevel(store, a.id) <= phraseLevel(store, b.id) ? a : b, rng);
  }
  const pool = arcadePool(store);
  if (kind === 'family') {
    const twins = pool.flatMap(k => [k, kanaById.get(`${k.script === 'hiragana' ? 'k' : 'h'}-${k.pair}`)]);
    const target = pick(twins.filter(k => k.id !== previousId && !TWIN_SHAPES.test(k.char)), rng);
    return { id: target.id, kind, kana: target, answer: target.script, choices: Object.keys(FAMILIES) };
  }
  const others = pool.filter(k => k.id !== previousId && (kind !== 'listen' || k.romaji !== 'wo'));
  const [a, b] = [pick(others, rng), pick(others, rng)];
  return kanaCard(kind, levelOf(store, a.id) <= levelOf(store, b.id) ? a : b, pool, rng);
}

export const multiplier = combo => Math.min(POINTS.maxMultiplier, 1 + Math.floor(combo / POINTS.comboStep));
export const pointsFor = combo => POINTS.correct * multiplier(combo);
export const cardSeconds = (game, count) =>
  (game.perCard ? Math.max(game.perCardMin, game.perCard - count * game.perCardStep) : 0);
