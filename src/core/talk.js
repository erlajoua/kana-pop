import { CHOICE_COUNT, KNOWN_LEVEL, PARTICLE_CHOICES, POINTS, TALK } from '../conf.js';
import { chapterById, chapters, isValidOrder, phraseById, phrases } from '../data/phrases.js';
import { pointsFor } from './arcade.js';
import { progressMissions } from './missions.js';
import { grade, levelOf, touchDay } from './progress.js';
import { pick, shuffle } from './random.js';

export const phraseLevel = (store, id) => store.phrases[id]?.s ?? -1;
export const isPhraseSeen = (store, id) => phraseLevel(store, id) >= 0;
export const needsReading = (store, chunk) => chunk.kanaIds.some(id => levelOf(store, id) < 1);

export function chapterState(store, chapter) {
  const seen = chapter.phrases.filter(p => isPhraseSeen(store, p.id)).length;
  const known = chapter.phrases.filter(p => phraseLevel(store, p.id) >= KNOWN_LEVEL).length;
  return { seen, known, total: chapter.phrases.length };
}
export const currentChapter = store => chapters.find(c => chapterState(store, c).seen < c.phrases.length) || null;

const canBuild = phrase => phrase.chunks.length > 1;
const canGap = phrase => phrase.chunks.some(c => c.particle);
const cardId = (kind, phrase) => ({ id: phrase.id, kind, phrase });

export function talkCard(kind, phrase, rng = Math.random) {
  const card = cardId(kind, phrase);
  if (kind === 'show') return { ...card, choices: [] };
  const siblings = chapterById.get(phrase.chapterId).phrases.filter(p => p.id !== phrase.id);
  if (kind === 'build') {
    const own = phrase.chunks.map(c => c.char);
    const others = siblings.flatMap(p => p.chunks).filter(c => !own.includes(c.char));
    const decoys = shuffle([...new Map(others.map(c => [c.char, c])).values()], rng).slice(0, TALK.buildDecoys);
    return { ...card, answer: phrase.char, choices: shuffle([...phrase.chunks, ...decoys], rng) };
  }
  if (kind === 'gap') {
    const gap = pick(phrase.chunks.map((c, i) => (c.particle ? i : -1)).filter(i => i >= 0), rng);
    const answer = phrase.chunks[gap].char;
    const decoys = shuffle(PARTICLE_CHOICES.filter(p => p !== answer), rng).slice(0, CHOICE_COUNT - 1);
    return { ...card, gap, answer, choices: shuffle([answer, ...decoys], rng) };
  }
  const decoys = shuffle(siblings, rng).slice(0, CHOICE_COUNT - 1).map(p => p.fr);
  return { ...card, answer: phrase.fr, choices: shuffle([phrase.fr, ...decoys], rng) };
}

const reviewKinds = phrase => ['listen', 'meaning', ...(canBuild(phrase) ? ['build'] : []), ...(canGap(phrase) ? ['gap'] : [])];
const practice = (phrase, i, rng) => {
  const kinds = reviewKinds(phrase);
  return talkCard(kinds[i % kinds.length], phrase, rng);
};

function pickReviews(store, chapterId, count, now, rng) {
  const seen = shuffle(phrases.filter(p => isPhraseSeen(store, p.id) && (!chapterId || p.chapterId === chapterId)), rng);
  const isDue = p => store.phrases[p.id].due <= now;
  return seen.sort((a, b) => isDue(b) - isDue(a) || phraseLevel(store, a.id) - phraseLevel(store, b.id)).slice(0, count);
}

export function buildTalk(store, chapterId, now, rng = Math.random) {
  const chapter = chapterId ? chapterById.get(chapterId) : currentChapter(store);
  const fresh = chapter ? chapter.phrases.filter(p => !isPhraseSeen(store, p.id)).slice(0, TALK.newPhrases) : [];
  const count = fresh.length ? TALK.reviewsWithNew : TALK.reviewsAlone;
  const offset = Math.floor(rng() * reviewKinds(phrases[0]).length);
  const reviews = pickReviews(store, fresh.length ? null : chapterId, count, now, rng).map((p, i) => practice(p, i + offset, rng));
  const cards = [];
  if (fresh.length && !chapterState(store, chapter).seen) cards.push({ id: chapter.id, kind: 'rule', chapter, choices: [] });
  const last = [];
  for (const phrase of fresh) {
    cards.push(talkCard('show', phrase), talkCard('meaning', phrase, rng), ...reviews.splice(0, 1));
    last.push(talkCard(canBuild(phrase) ? 'build' : 'listen', phrase, rng));
    if (last.length > 1) cards.push(last.shift());
  }
  cards.push(...last, ...shuffle(fresh, rng).map(p => talkCard(canGap(p) ? 'gap' : 'listen', p, rng)), ...reviews);
  return cards;
}

export const isRight = (card, choice) =>
  (card.kind === 'build' ? isValidOrder(card.phrase, choice) : choice === card.answer);

export const introducePhrase = (store, id, now) => (isPhraseSeen(store, id)
  ? store
  : { ...store, phrases: { ...store.phrases, [id]: { s: 0, due: now } } });

export function answerTalk(store, card, ok, combo, now) {
  const earned = ok ? pointsFor(combo) : POINTS.wrong;
  const graded = {
    ...store, points: store.points + earned,
    phrases: { ...store.phrases, [card.id]: grade(store.phrases[card.id], ok, now) }
  };
  const { store: next, done } = progressMissions(graded, { correct: ok ? 1 : 0, combo: ok ? combo + 1 : 0 });
  return { store: touchDay(next, now), earned, missions: done };
}

export function requeueTalk(cards, index, maxRetries, gap, rng = Math.random) {
  const card = cards[index];
  const retries = (card.retries || 0) + 1;
  if (retries > maxRetries) return cards;
  const at = Math.min(cards.length, index + gap);
  return [...cards.slice(0, at), { ...talkCard(card.kind, phraseById.get(card.id), rng), retries }, ...cards.slice(at)];
}
