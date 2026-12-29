import { CHOICE_COUNT, PARTICLE_CHOICES, TALK } from '../conf.js';
import { ROLES } from '../data/particles.js';
import { chapterById, particles, phrases } from '../data/phrases.js';
import { levelOf } from './progress.js';
import { pick, shuffle } from './random.js';

export const phraseLevel = (store, id) => store.phrases[id]?.s ?? -1;
export const isPhraseSeen = (store, id) => phraseLevel(store, id) >= 0;
export const needsReading = (store, chunk) => chunk.kanaIds.some(id => levelOf(store, id) < 1);

export const canBuild = phrase => phrase.chunks.length > 1;
export const canGap = phrase => phrase.chunks.some(c => c.particle);
const cardId = (kind, phrase) => ({ id: phrase.id, kind, phrase });

export function talkCard(kind, phrase, rng = Math.random) {
  const card = cardId(kind, phrase);
  if (kind === 'show') return { ...card, choices: [] };
  const { focus, against, phrases: lesson } = chapterById.get(phrase.chapterId);
  const siblings = lesson.filter(p => p.id !== phrase.id);
  if (kind === 'build') {
    const own = phrase.chunks.map(c => c.char);
    const others = siblings.flatMap(p => p.chunks).filter(c => !own.includes(c.char));
    const decoys = shuffle([...new Map(others.map(c => [c.char, c])).values()], rng).slice(0, TALK.buildDecoys);
    return { ...card, answer: phrase.char, choices: shuffle([...phrase.chunks, ...decoys], rng) };
  }
  if (kind === 'gap') {
    const gap = pick(phrase.chunks.map((c, i) => ((focus ? focus.includes(c.char) : c.particle) ? i : -1)).filter(i => i >= 0), rng);
    const answer = phrase.chunks[gap].char;
    const rivals = focus ? [...against, ...focus] : PARTICLE_CHOICES;
    const decoys = shuffle(rivals.filter(p => p !== answer), rng).slice(0, CHOICE_COUNT - 1);
    return { ...card, gap, answer, why: phrase.why || ROLES[answer], choices: shuffle([answer, ...decoys], rng) };
  }
  const decoys = shuffle(siblings, rng).slice(0, CHOICE_COUNT - 1).map(p => p.fr);
  return { ...card, answer: phrase.fr, choices: shuffle([phrase.fr, ...decoys], rng) };
}

export const mixPool = store => phrases.filter(p => isPhraseSeen(store, p.id) && canGap(p));
export const canMix = store => mixPool(store).length >= TALK.mixFrom;
export const buildMix = (store, rng = Math.random) => shuffle(mixPool(store), rng)
  .sort((a, b) => phraseLevel(store, a.id) - phraseLevel(store, b.id))
  .slice(0, TALK.mix)
  .map(p => talkCard('gap', p, rng));

export const introducePhrase = (store, id, now) => (isPhraseSeen(store, id)
  ? store
  : { ...store, phrases: { ...store.phrases, [id]: { s: 0, due: now } } });

const PATH = particles
  .flatMap((lesson, i) => lesson.phrases.map((phrase, j) => ({ phrase, rank: i + j * TALK.lessonPace })))
  .sort((a, b) => a.rank - b.rank)
  .map(({ phrase }) => phrase);
const isReadablePhrase = (store, phrase) => phrase.chunks.every(c => !needsReading(store, c));

export function waveParticles(store, now, rng, { canLearn }) {
  if (store.script === 'katakana') return { lesson: null, cards: [] };
  const readable = PATH.filter(p => isReadablePhrase(store, p));
  const next = canLearn ? readable.find(p => !isPhraseSeen(store, p.id)) : null;
  const due = shuffle(readable.filter(p => isPhraseSeen(store, p.id) && store.phrases[p.id].due <= now), rng).slice(0, TALK.waveReviews);
  const lesson = next ? chapterById.get(next.chapterId) : null;
  const opening = lesson && !lesson.phrases.some(p => isPhraseSeen(store, p.id)) ? lesson : null;
  return {
    lesson: opening,
    cards: [
      ...(next ? [{ ...talkCard('show', next), opening }, talkCard('gap', next, rng)] : []),
      ...due.map(p => talkCard('gap', p, rng))
    ]
  };
}
