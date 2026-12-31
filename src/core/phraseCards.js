import { CHOICE_COUNT, DRILL, PARTICLE_CHOICES, TALK } from '../conf.js';
import { ROLES } from '../data/particles.js';
import { chapterById, phraseById, phrases } from '../data/phrases.js';
import { arrange } from './cards.js';
import { rivalsIn } from './mixups.js';
import { freshEntry, levelOf, runOf } from './progress.js';
import { pick, shuffle } from './random.js';

export const phraseLevel = (store, id) => store.phrases[id]?.s ?? -1;
export const isPhraseSeen = (store, id) => phraseLevel(store, id) >= 0;
export const needsReading = (store, chunk) => chunk.kanaIds.some(id => levelOf(store, id) < 1);

export const canBuild = phrase => phrase.chunks.length > 1;
export const canGap = phrase => phrase.chunks.some(c => c.particle);
const cardId = (kind, phrase) => ({ id: phrase.id, kind, phrase });

const shared = (a, b) => a.chunks.filter(c => !c.particle && b.chunks.some(d => d.char === c.char)).length;

export function talkCard(kind, phrase, rng = Math.random, { rivals = () => [], hard = false } = {}) {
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
    const options = focus ? [...against, ...focus] : PARTICLE_CHOICES;
    const feared = rivals(`g-${answer}`).map(id => id.slice(2)).filter(p => options.includes(p));
    const decoys = [...new Set([...feared, ...shuffle(options, rng)])].filter(p => p !== answer).slice(0, CHOICE_COUNT - 1);
    return { ...card, gap, answer, why: phrase.why || ROLES[answer], choices: arrange(answer, decoys, feared[0], rng) };
  }
  const feared = rivals(phrase.id).map(id => phraseById.get(id)).filter(p => siblings.includes(p));
  const others = shuffle(siblings, rng);
  if (hard) others.sort((a, b) => shared(b, phrase) - shared(a, phrase));
  const decoys = [...new Set([...feared, ...others])].slice(0, CHOICE_COUNT - 1).map(p => p.fr);
  return { ...card, answer: phrase.fr, choices: arrange(phrase.fr, decoys, feared[0]?.fr, rng) };
}

export const talkCardFor = (store, kind, phrase, rng) => {
  const entry = store.phrases[phrase.id];
  return talkCard(kind, phrase, rng, { rivals: rivalsIn(store), hard: Boolean(entry) && runOf(entry) >= DRILL.hardRun });
};

export const mixPool = store => phrases.filter(p => isPhraseSeen(store, p.id) && canGap(p));
export const canMix = store => mixPool(store).length >= TALK.mixFrom;
export const buildMix = (store, rng = Math.random) => shuffle(mixPool(store), rng)
  .sort((a, b) => phraseLevel(store, a.id) - phraseLevel(store, b.id))
  .slice(0, TALK.mix)
  .map(p => talkCardFor(store, 'gap', p, rng));

export const introducePhrase = (store, id, now) => (isPhraseSeen(store, id)
  ? store
  : { ...store, phrases: { ...store.phrases, [id]: freshEntry(now) } });
