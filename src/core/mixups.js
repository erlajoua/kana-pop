import { MIXUP } from '../conf.js';
import { kana, kanaById } from '../data/kana.js';
import { phrases } from '../data/phrases.js';
import { romanize, tokenize, words } from '../data/words.js';
import { kanaCard } from './cards.js';
import { inScript, isSeen } from './progress.js';
import { shuffle } from './random.js';

const SEPARATOR = '|';
const wordByMeaning = new Map(words.map(w => [w.fr, w.id]));
const phraseByMeaning = new Map(phrases.map(p => [p.fr, p.id]));
const keyOf = pair => [...pair].sort().join(SEPARATOR);

function misreadKana(word, reading) {
  for (const [at, token] of word.tokens.entries()) {
    if (token.mark) continue;
    const swap = kana.find(k => k.script === word.script && k.group === 'base' && k.id !== token.id
      && romanize(word.tokens.map((t, i) => (i === at ? k : t))) === reading);
    if (swap) return [token.id, swap.id];
  }
  return null;
}

function misplacedKana(word, text) {
  const given = tokenize(text);
  if (given?.length !== word.tokens.length) return null;
  const wrong = word.tokens.map((t, i) => [t, given[i]]).filter(([a, b]) => a.char !== b.char);
  if (wrong.length !== 1 || wrong[0].some(t => t.mark) || word.kanaIds.includes(wrong[0][1].id)) return null;
  return wrong[0].map(t => t.id);
}

const byChar = (card, choice) => [card.id, `${card.id[0]}-${choice}`];
const byMeaning = (card, choice) => [card.id, (card.phrase ? phraseByMeaning : wordByMeaning).get(choice)];
const PAIRS = {
  read: ({ kana: target }, choice) => [target.id, kana.find(k => k.script === target.script && k.romaji === choice)?.id],
  find: byChar, listen: (card, choice) => (card.phrase ? byMeaning(card, choice) : byChar(card, choice)),
  wordFind: byChar, meaning: byMeaning, flash: byMeaning, wordHear: byMeaning,
  gap: (card, choice) => [`g-${card.answer}`, `g-${choice}`],
  wordRead: ({ word }, choice) => misreadKana(word, choice),
  build: (card, choice) => (card.word ? misplacedKana(card.word, choice) : null)
};

export function mixedPair(card, choice) {
  if (!choice || choice === card.answer) return null;
  const pair = PAIRS[card.kind]?.(card, choice);
  return pair && pair[1] && pair[0] !== pair[1] ? pair : null;
}

export function noteAnswer(store, card, choice, ok, now) {
  const mixups = { ...store.mixups };
  if (!ok) {
    const pair = mixedPair(card, choice);
    if (!pair) return store;
    const key = keyOf(pair);
    mixups[key] = { n: Math.min(MIXUP.max, (mixups[key]?.n || 0) + MIXUP.gain), at: now };
    return { ...store, mixups };
  }
  if (card.kind === 'build') return store;
  const beaten = (card.choices || []).map(c => mixedPair(card, c)).filter(Boolean).map(keyOf).filter(key => mixups[key]?.n);
  if (!beaten.length) return store;
  for (const key of beaten) mixups[key] = { n: mixups[key].n - 1, at: now };
  return { ...store, mixups };
}

const active = store => Object.entries(store.mixups)
  .filter(([, { n }]) => n > 0)
  .sort(([, a], [, b]) => b.n - a.n || b.at - a.at)
  .map(([key]) => key.split(SEPARATOR));

export const rivalsIn = store => {
  const pairs = active(store);
  return id => pairs.filter(pair => pair.includes(id)).map(([a, b]) => (a === id ? b : a));
};

export const kanaMixups = store => active(store)
  .map(pair => pair.map(id => kanaById.get(id)))
  .filter(pair => pair.every(k => k && inScript(store, k) && isSeen(store, k.id)));

export function duelCards(store, count, rounds, rng = Math.random) {
  const pairs = kanaMixups(store).slice(0, count);
  const pool = pairs.flat();
  const rivals = rivalsIn(store);
  return Array.from({ length: rounds }, (_, round) => shuffle(pairs, rng).flatMap(pair => {
    const [a, b] = round % 2 ? [...pair].reverse() : pair;
    return [kanaCard('find', a, pool, rng, rivals), kanaCard('read', b, pool, rng, rivals)];
  })).flat();
}
export const duelSpam = store => {
  const more = s => duelCards(s, MIXUP.spamDuels, 2);
  return { kind: 'free', cards: more(store), more };
};
