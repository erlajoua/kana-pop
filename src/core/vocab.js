import { DRILL, FLASH_MS, KNOWN_LEVEL, RECENT, VOCAB } from '../conf.js';
import { themes, themeById, themeOfWord } from '../data/themes.js';
import { wordCard } from './cards.js';
import { drillCards, isTender, lastLearned, spamCards, toDrill } from './drill.js';
import { rivalsIn } from './mixups.js';
import { inScript, isReadable, readableWords, runOf } from './progress.js';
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

export const flashTime = level => FLASH_MS[Math.min(Math.max(level, 0), FLASH_MS.length - 1)];

export function vocabCard(kind, word, store, rng = Math.random) {
  const readable = readableWords(store);
  const mates = themeOfWord.get(word.id).words.filter(w => (kind === 'wordFind' ? readable.includes(w) : true));
  const entry = store.words[word.id];
  const card = wordCard(kind, word, mates, rng, { spare: readable, rivals: rivalsIn(store), hard: Boolean(entry) && runOf(entry) >= DRILL.hardRun });
  return kind === 'flash' ? { ...card, flashMs: flashTime(wordLevel(store, word.id)) } : card;
}

const scopeOf = (store, themeId) => {
  const mine = readableWords(store).filter(w => isMet(store, w));
  const ranked = themes.flatMap(t => t.words).filter(w => mine.includes(w));
  return themeId ? ranked.filter(w => themeOfWord.get(w.id).id === themeId) : ranked;
};
const exercise = (store, rng) => (word, i) => vocabCard(VOCAB.kinds[i % VOCAB.kinds.length], word, store, rng);
export const wordsToDrill = (store, themeId) => toDrill(store.words, scopeOf(store, themeId), VOCAB.newWords);

export function buildVocab(store, themeId, now, rng = Math.random, { force = false } = {}) {
  const drilled = force ? [] : wordsToDrill(store, themeId);
  if (drilled.length) return drillCards(drilled, DRILL.rounds, exercise(store, rng), rng);
  const readable = readableWords(store);
  const theme = themeId ? themeById.get(themeId) : currentTheme(store);
  const fresh = theme ? themeState(store, theme).fresh.slice(0, VOCAB.newWords) : [];
  const isDue = w => store.words[w.id].due <= now;
  const tender = w => isTender(store.words[w.id]);
  const reviews = shuffle(readable.filter(w => isMet(store, w) && (fresh.length || !themeId || theme.words.includes(w))), rng)
    .sort((a, b) => tender(b) - tender(a) || isDue(b) - isDue(a) || wordLevel(store, a.id) - wordLevel(store, b.id))
    .slice(0, fresh.length ? VOCAB.reviewsWithNew : VOCAB.reviewsAlone)
    .map(exercise(store, rng));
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

export const spammableWords = (store, picks) => [...new Set(picks.flatMap(id => (id === RECENT
  ? lastLearned(store.words, scopeOf(store), DRILL.recent)
  : scopeOf(store, id))))];

export function vocabSpam(store, picks) {
  const list = spammableWords(store, picks);
  const more = (s, previousId, rng = Math.random) => spamCards(s.words, list, exercise(s, rng), rng, previousId);
  return { kind: 'vocab', more, cards: more(store) };
}
