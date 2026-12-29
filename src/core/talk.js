import { KNOWN_LEVEL, POINTS, TALK } from '../conf.js';
import { chapterById, chapters, isValidOrder, particles, phraseById, phrases } from '../data/phrases.js';
import { pointsFor } from './arcade.js';
import { progressMissions } from './missions.js';
import { canBuild, canGap, isPhraseSeen, phraseLevel, talkCard } from './phraseCards.js';
import { grade, touchDay } from './progress.js';
import { shuffle } from './random.js';

export function chapterState(store, chapter) {
  const seen = chapter.phrases.filter(p => isPhraseSeen(store, p.id)).length;
  const known = chapter.phrases.filter(p => phraseLevel(store, p.id) >= KNOWN_LEVEL).length;
  return { seen, known, total: chapter.phrases.length };
}
export const chaptersOf = course => (course === 'particles' ? particles : chapters);
export const currentChapter = (store, course) => chaptersOf(course).find(c => chapterState(store, c).seen < c.phrases.length) || null;

const reviewKinds = phrase => ['listen', 'meaning', ...(canBuild(phrase) ? ['build'] : []), ...(canGap(phrase) ? ['gap'] : [])];
const practice = (phrase, i, rng) => {
  const kinds = reviewKinds(phrase);
  return talkCard(kinds[i % kinds.length], phrase, rng);
};

function pickReviews(store, isWanted, count, now, rng) {
  const seen = shuffle(phrases.filter(p => isPhraseSeen(store, p.id) && isWanted(p)), rng);
  const isDue = p => store.phrases[p.id].due <= now;
  return seen.sort((a, b) => isDue(b) - isDue(a) || phraseLevel(store, a.id) - phraseLevel(store, b.id)).slice(0, count);
}

export function buildTalk(store, chapterId, now, rng = Math.random, course = 'phrases') {
  const chapter = chapterId ? chapterById.get(chapterId) : currentChapter(store, course);
  const isParticle = (chapter?.course || course) === 'particles';
  const fresh = chapter ? chapter.phrases.filter(p => !isPhraseSeen(store, p.id)).slice(0, TALK.newPhrases) : [];
  const count = fresh.length ? TALK.reviewsWithNew : TALK.reviewsAlone;
  const inCourse = p => chapterById.get(p.chapterId).course === (isParticle ? 'particles' : 'phrases');
  const offset = Math.floor(rng() * reviewKinds(phrases[0]).length);
  const reviews = pickReviews(store, p => (fresh.length || !chapterId ? inCourse(p) : p.chapterId === chapterId), count, now, rng)
    .map((p, i) => (isParticle && i % 2 === 0 ? talkCard('gap', p, rng) : practice(p, i + offset, rng)));
  const cards = [];
  if (fresh.length && !chapterState(store, chapter).seen) cards.push({ id: chapter.id, kind: 'rule', chapter, choices: [] });
  const last = [];
  for (const phrase of fresh) {
    cards.push(talkCard('show', phrase), talkCard(isParticle ? 'gap' : 'meaning', phrase, rng), ...reviews.splice(0, 1));
    last.push(talkCard(canBuild(phrase) ? 'build' : 'listen', phrase, rng));
    if (last.length > 1) cards.push(last.shift());
  }
  cards.push(...last, ...shuffle(fresh, rng).map(p => talkCard(canGap(p) && !isParticle ? 'gap' : 'listen', p, rng)), ...reviews);
  return cards;
}

export const isRight = (card, choice) =>
  (card.kind === 'build' ? isValidOrder(card.phrase, choice) : choice === card.answer);

export function answerTalk(store, card, ok, combo, now) {
  const earned = ok ? pointsFor(combo) : POINTS.wrong;
  const graded = {
    ...store, points: store.points + earned,
    phrases: { ...store.phrases, [card.id]: grade(store.phrases[card.id], ok, now) }
  };
  const { store: next, done } = progressMissions(graded, { correct: ok ? 1 : 0, particle: ok && card.kind === 'gap' ? 1 : 0, combo: ok ? combo + 1 : 0 });
  return { store: touchDay(next, now), earned, missions: done };
}

export function requeueTalk(cards, index, maxRetries, gap, rng = Math.random) {
  const card = cards[index];
  const retries = (card.retries || 0) + 1;
  if (retries > maxRetries) return cards;
  const at = Math.min(cards.length, index + gap);
  return [...cards.slice(0, at), { ...talkCard(card.kind, phraseById.get(card.id), rng), retries }, ...cards.slice(at)];
}
