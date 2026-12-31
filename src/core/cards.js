import { BUILD_DECOYS, CHOICE_COUNT, REVEAL_MS } from '../conf.js';
import { kana, kanaById, unitOfKana, unitsForScript } from '../data/kana.js';
import { romanize, wordById, words } from '../data/words.js';
import { pick, shuffle } from './random.js';

const LOOKALIKES = [
  'ぬめあお', 'ねれわ', 'るろ', 'さきち', 'はほま', 'いりこに', 'たなに', 'しつん', 'くへ', 'すむ',
  'シツソン', 'クケタ', 'ワウフヲ', 'ラヲフ', 'コユヨロ', 'ノメソ', 'チテ', 'ナメ', 'マムア', 'スヌ', 'セヤ', 'ルレ', 'ホオネ'
].map(group => [...group]);
const SOUND_ALIAS = { wo: 'o' };

const soundOf = k => SOUND_ALIAS[k.romaji] || k.romaji;
const lookAlike = (a, b) => LOOKALIKES.some(group => group.includes(a.char) && group.includes(b.char));

const noRivals = () => [];

export function arrange(answer, others, rival, rng) {
  if (!others.includes(rival)) return shuffle([answer, ...others], rng);
  const pair = shuffle([answer, rival], rng);
  const rest = shuffle(others.filter(o => o !== rival), rng);
  return rng() < 0.5 ? [...pair, ...rest] : [...rest, ...pair];
}

export function kanaDecoys(target, pool, rng, rivals = [], count = CHOICE_COUNT - 1) {
  const eligible = k => k.script === target.script && soundOf(k) !== soundOf(target);
  const unit = unitOfKana.get(target.id);
  const line = unitsForScript(target.script);
  const nearby = [unit, line[unit.index - 1], line[unit.index + 1]].filter(Boolean).flatMap(u => u.kana);
  const near = shuffle(pool.filter(k => eligible(k) && lookAlike(k, target)), rng).slice(0, 2);
  const candidates = [
    ...rivals.filter(eligible),
    ...near,
    ...shuffle(pool.filter(eligible), rng),
    ...shuffle(nearby.filter(eligible), rng)
  ];
  const chosen = [];
  for (const k of candidates) {
    if (chosen.length === count) break;
    if (!chosen.some(c => soundOf(c) === soundOf(k))) chosen.push(k);
  }
  return chosen;
}

export function kanaCard(kind, target, pool, rng = Math.random, rivals = noRivals) {
  const card = { id: target.id, kind, kana: target };
  if (kind === 'intro' || kind === 'draw') return { ...card, answer: target.romaji, choices: [] };
  const field = kind === 'read' ? 'romaji' : 'char';
  const feared = rivals(target.id).map(id => kanaById.get(id)).filter(Boolean);
  const decoys = kanaDecoys(target, pool, rng, feared);
  const rival = decoys.find(k => feared.includes(k));
  return { ...card, answer: target[field], choices: arrange(target[field], decoys.map(k => k[field]), rival?.[field], rng) };
}

function readingDecoys(word, rng, rivals) {
  const own = kana.filter(k => k.script === word.script && k.group === 'base');
  const slots = word.tokens.map((t, i) => (t.mark ? -1 : i)).filter(i => i >= 0);
  const swapped = (at, swap) => romanize(word.tokens.map((t, i) => (i === at ? swap : t)));
  const isWrong = reading => reading !== word.romaji && reading !== romanize(word.tokens);
  const feared = slots.flatMap(at => rivals(word.tokens[at].id).map(id => kanaById.get(id)).filter(k => own.includes(k)).map(k => swapped(at, k)));
  const out = new Set(shuffle(feared.filter(isWrong), rng).slice(0, 2));
  for (let guard = 0; out.size < CHOICE_COUNT - 1 && guard < 200; guard++) {
    const at = pick(slots, rng);
    const token = word.tokens[at];
    const close = own.filter(k => k.id !== token.id
      && (lookAlike(k, token) || k.romaji.at(-1) === token.romaji.at(-1) || k.romaji[0] === token.romaji[0]));
    const swap = pick(close.length ? close : own, rng);
    const reading = swapped(at, swap);
    if (isWrong(reading)) out.add(reading);
  }
  return [...out];
}

const bare = fr => fr.replace(/ ?\(.*\)/, '');
const likeness = (a, b) => [...a.char].filter(c => b.char.includes(c)).length + (a.char.length === b.char.length ? 1 : 0);

const alikeFirst = (word, list, rng) => shuffle(list, rng).sort((a, b) => likeness(b, word) - likeness(a, word));

function writtenDecoys(word, pool, spare, feared, rng) {
  const others = list => alikeFirst(word, list.filter(w => w.script === word.script && w.id !== word.id && bare(w.fr) !== bare(word.fr)), rng);
  return [...new Set([...others(feared), ...others(pool), ...others(spare), ...others(words)].map(w => w.char))].slice(0, CHOICE_COUNT - 1);
}

function tileDecoys(word, rng, rivals) {
  const own = word.tokens.map(t => t.char);
  const feared = word.tokens.flatMap(t => (t.mark ? [] : rivals(t.id)));
  const spare = shuffle(kana.filter(k => k.script === word.script && k.group === 'base' && !own.includes(k.char)), rng);
  const tricky = spare.filter(k => feared.includes(k.id) || word.tokens.some(t => lookAlike(k, t)))
    .sort((a, b) => feared.includes(b.id) - feared.includes(a.id)).slice(0, BUILD_DECOYS - 1);
  return [...new Set([...tricky, ...spare])].slice(0, BUILD_DECOYS).map(k => k.char);
}

export function wordCard(kind, word, pool, rng = Math.random, { spare = [], rivals = noRivals, hard = false } = {}) {
  const card = { id: word.id, kind, word };
  const feared = rivals(word.id).map(id => wordById.get(id)).filter(Boolean);
  if (kind === 'wordRead') {
    return { ...card, answer: word.romaji, choices: shuffle([word.romaji, ...readingDecoys(word, rng, rivals)], rng) };
  }
  if (kind === 'wordFind') {
    return { ...card, answer: word.char, choices: arrange(word.char, writtenDecoys(word, pool, spare, feared, rng), feared[0]?.char, rng) };
  }
  if (['meaning', 'flash', 'wordHear'].includes(kind)) {
    const alike = hard ? alikeFirst(word, spare.filter(w => w.id !== word.id), rng).slice(0, 2) : [];
    const meanings = [...new Set([...feared, ...alike, ...shuffle(pool, rng), ...shuffle(words, rng)].map(w => w.fr))].filter(fr => bare(fr) !== bare(word.fr));
    return { ...card, answer: word.fr, choices: arrange(word.fr, meanings.slice(0, CHOICE_COUNT - 1), feared[0]?.fr, rng) };
  }
  return { ...card, answer: word.char, choices: shuffle([...word.tokens.map(t => t.char), ...tileDecoys(word, rng, rivals)], rng) };
}

export function silentCard(card) {
  if (card.kind === 'wordHear') return { ...card, kind: 'meaning' };
  if (card.kind === 'listen') return { ...card, kind: card.phrase ? 'meaning' : 'find' };
  return card;
}

export function revealTime(card, status, { isScan, isFragile }) {
  if (isScan) return REVEAL_MS.scan;
  if (status === 'wrong') return null;
  if (card.word) return REVEAL_MS.word;
  if (!isFragile) return REVEAL_MS.known;
  return card.kana.group === 'combo' ? REVEAL_MS.combo : REVEAL_MS.fragile;
}
