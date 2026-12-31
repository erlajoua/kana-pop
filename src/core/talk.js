import { DRILL, KNOWN_LEVEL, RECENT, TALK, WAVE } from '../conf.js';
import { chapterById, chapters, isValidOrder, particles, phraseById, phrases } from '../data/phrases.js';
import { drillCards, isTender, lastLearned, spamCards, toDrill } from './drill.js';
import { canBuild, canGap, isPhraseSeen, phraseLevel, talkCard, talkCardFor } from './phraseCards.js';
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
const practice = (store, phrase, i, rng) => {
  const kinds = reviewKinds(phrase);
  return talkCardFor(store, kinds[i % kinds.length], phrase, rng);
};
const courseOf = phrase => chapterById.get(phrase.chapterId).course;
const exercise = (store, rng) => (phrase, i) => (courseOf(phrase) === 'particles' && i % 2 === 0
  ? talkCardFor(store, 'gap', phrase, rng)
  : practice(store, phrase, i, rng));
const scopeOf = (course, chapterId) => (chapterId
  ? chapterById.get(chapterId).phrases
  : phrases.filter(p => courseOf(p) === (course === 'particles' ? 'particles' : 'phrases')));
export const phrasesToDrill = (store, course, chapterId) => toDrill(store.phrases, scopeOf(course, chapterId), TALK.newPhrases);

function pickReviews(store, isWanted, count, now, rng) {
  const seen = shuffle(phrases.filter(p => isPhraseSeen(store, p.id) && isWanted(p)), rng);
  const isDue = p => store.phrases[p.id].due <= now;
  const tender = p => isTender(store.phrases[p.id]);
  return seen.sort((a, b) => tender(b) - tender(a) || isDue(b) - isDue(a) || phraseLevel(store, a.id) - phraseLevel(store, b.id)).slice(0, count);
}

function drillTalk(store, drilled, course, chapterId, now, rng) {
  const scope = scopeOf(course, chapterId);
  const filler = drilled.length < DRILL.fillUnder
    ? pickReviews(store, p => scope.includes(p) && !drilled.includes(p), DRILL.fill, now, rng) : [];
  const cardOf = exercise(store, rng);
  const cards = drillCards(drilled, DRILL.rounds, cardOf, rng);
  filler.forEach((p, i) => cards.splice((i + 1) * drilled.length + i, 0, cardOf(p, i)));
  return cards;
}

export function buildTalk(store, chapterId, now, rng = Math.random, course = 'phrases', { force = false } = {}) {
  const drilled = force ? [] : phrasesToDrill(store, course, chapterId);
  if (drilled.length) return drillTalk(store, drilled, course, chapterId, now, rng);
  const chapter = chapterId ? chapterById.get(chapterId) : currentChapter(store, course);
  const isParticle = (chapter?.course || course) === 'particles';
  const fresh = chapter ? chapter.phrases.filter(p => !isPhraseSeen(store, p.id)).slice(0, TALK.newPhrases) : [];
  const count = fresh.length ? TALK.reviewsWithNew : TALK.reviewsAlone;
  const inCourse = p => chapterById.get(p.chapterId).course === (isParticle ? 'particles' : 'phrases');
  const offset = Math.floor(rng() * reviewKinds(phrases[0]).length);
  const reviews = pickReviews(store, p => (fresh.length || !chapterId ? inCourse(p) : p.chapterId === chapterId), count, now, rng)
    .map((p, i) => (isParticle && i % 2 === 0 ? talkCardFor(store, 'gap', p, rng) : practice(store, p, i + offset, rng)));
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

export const answerTalk = (store, card, ok, now) => touchDay({
  ...store, phrases: { ...store.phrases, [card.id]: grade(store.phrases[card.id], ok, now) }
}, now);

export function requeueTalk(cards, index, store, rng = Math.random) {
  const card = cards[index];
  const retries = (card.retries || 0) + 1;
  if (retries > WAVE.maxRetries) return cards;
  const at = Math.min(cards.length, index + WAVE.retryGap);
  return [...cards.slice(0, at), { ...talkCardFor(store, card.kind, phraseById.get(card.id), rng), retries }, ...cards.slice(at)];
}

export const spammablePhrases = (store, course, picks) => [...new Set(picks.flatMap(id => (id === RECENT
  ? lastLearned(store.phrases, scopeOf(course), DRILL.recent)
  : scopeOf(course, id).filter(p => isPhraseSeen(store, p.id)))))];

export function talkSpam(store, course, picks) {
  const list = spammablePhrases(store, course, picks);
  const more = (s, previousId, rng = Math.random) => spamCards(s.phrases, list, exercise(s, rng), rng, previousId);
  return { kind: 'phrases', course, more, cards: more(store) };
}
