import { FLASH, KNOWN_LEVEL, VOCAB } from '../conf.js';
import { themes, themeById, themeOfWord } from '../data/themes.js';
import { wordCard } from './cards.js';
import { inScript, isReadable, readableWords } from './progress.js';
import { shuffle } from './random.js';

export const wordLevel = (store, id) => store.words[id]?.s ?? -1;
const isMet = (store, word) => wordLevel(store, word.id) >= 0;

export function themeState(store, theme) {
  const all = theme.words.filter(w => inScript(store, w));
  const readable = all.filter(w => isReadable(store, w));
  return {
    all, readable, total: all.length,
    fresh: readable.filter(w => !isMet(store, w)),
    known: readable.filter(w => wordLevel(store, w.id) >= KNOWN_LEVEL).length
  };
}
export const currentTheme = store => themes.find(t => themeState(store, t).fresh.length) || null;

export const flashTime = (level, count = 0) =>
  Math.max(FLASH.min, FLASH.byLevel[Math.min(Math.max(level, 0), FLASH.byLevel.length - 1)] - count * FLASH.step);

export function vocabCard(kind, word, store, rng = Math.random) {
  const readable = readableWords(store);
  const mates = themeOfWord.get(word.id).words.filter(w => (kind === 'wordFind' ? readable.includes(w) : true));
  const card = wordCard(kind, word, mates, rng, readable);
  return kind === 'flash' ? { ...card, flashMs: flashTime(wordLevel(store, word.id)) } : card;
}

export function buildVocab(store, themeId, now, rng = Math.random) {
  const readable = readableWords(store);
  const theme = themeId ? themeById.get(themeId) : currentTheme(store);
  const fresh = theme ? themeState(store, theme).fresh.slice(0, VOCAB.newWords) : [];
  const isDue = w => store.words[w.id].due <= now;
  const reviews = shuffle(readable.filter(w => isMet(store, w) && (fresh.length || !themeId || theme.words.includes(w))), rng)
    .sort((a, b) => isDue(b) - isDue(a) || wordLevel(store, a.id) - wordLevel(store, b.id))
    .slice(0, fresh.length ? VOCAB.reviewsWithNew : VOCAB.reviewsAlone)
    .map((w, i) => vocabCard(VOCAB.kinds[i % VOCAB.kinds.length], w, store, rng));
  const cards = [];
  fresh.forEach((word, i) => {
    cards.push({ id: word.id, kind: 'wordShow', word, choices: [] }, vocabCard('meaning', word, store, rng));
    if (i > 0) cards.push(vocabCard('wordFind', fresh[i - 1], store, rng));
    cards.push(...reviews.splice(0, 1));
  });
  if (fresh.length) cards.push(vocabCard('wordFind', fresh.at(-1), store, rng));
  cards.push(...shuffle(fresh, rng).map((w, i) => vocabCard(i % 2 ? 'wordHear' : 'flash', w, store, rng)), ...reviews);
  return cards;
}
