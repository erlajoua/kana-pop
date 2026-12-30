import { BUILD_DECOYS, CHOICE_COUNT, REVEAL_MS } from '../conf.js';
import { kana, unitOfKana, unitsForScript } from '../data/kana.js';
import { romanize, words } from '../data/words.js';
import { pick, shuffle } from './random.js';

const LOOKALIKES = [
  'ぬめあお', 'ねれわ', 'るろ', 'さきち', 'はほま', 'いりこに', 'たなに', 'しつん', 'くへ', 'すむ',
  'シツソン', 'クケタ', 'ワウフヲ', 'ラヲフ', 'コユヨロ', 'ノメソ', 'チテ', 'ナメ', 'マムア', 'スヌ', 'セヤ', 'ルレ', 'ホオネ'
].map(group => [...group]);
const SOUND_ALIAS = { wo: 'o' };

const soundOf = k => SOUND_ALIAS[k.romaji] || k.romaji;
const lookAlike = (a, b) => LOOKALIKES.some(group => group.includes(a.char) && group.includes(b.char));

export function kanaDecoys(target, pool, rng, count = CHOICE_COUNT - 1) {
  const eligible = k => k.script === target.script && soundOf(k) !== soundOf(target);
  const unit = unitOfKana.get(target.id);
  const line = unitsForScript(target.script);
  const nearby = [unit, line[unit.index - 1], line[unit.index + 1]].filter(Boolean).flatMap(u => u.kana);
  const near = shuffle(pool.filter(k => eligible(k) && lookAlike(k, target)), rng).slice(0, 2);
  const candidates = [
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

export function kanaCard(kind, target, pool, rng = Math.random) {
  const card = { id: target.id, kind, kana: target };
  if (kind === 'intro' || kind === 'draw') return { ...card, answer: target.romaji, choices: [] };
  const field = kind === 'read' ? 'romaji' : 'char';
  const options = [target, ...kanaDecoys(target, pool, rng)].map(k => k[field]);
  return { ...card, answer: target[field], choices: shuffle(options, rng) };
}

function readingDecoys(word, rng) {
  const own = kana.filter(k => k.script === word.script && k.group === 'base');
  const slots = word.tokens.map((t, i) => (t.mark ? -1 : i)).filter(i => i >= 0);
  const out = new Set();
  for (let guard = 0; out.size < CHOICE_COUNT - 1 && guard < 200; guard++) {
    const at = pick(slots, rng);
    const token = word.tokens[at];
    const close = own.filter(k => k.id !== token.id
      && (lookAlike(k, token) || k.romaji.at(-1) === token.romaji.at(-1) || k.romaji[0] === token.romaji[0]));
    const swap = pick(close.length ? close : own, rng);
    const reading = romanize(word.tokens.map((t, i) => (i === at ? swap : t)));
    if (reading !== word.romaji && reading !== romanize(word.tokens)) out.add(reading);
  }
  return [...out];
}

const bare = fr => fr.replace(/ ?\(.*\)/, '');
const likeness = (a, b) => [...a.char].filter(c => b.char.includes(c)).length + (a.char.length === b.char.length ? 1 : 0);

function writtenDecoys(word, pool, spare, rng) {
  const others = list => shuffle(list.filter(w => w.script === word.script && w.id !== word.id && bare(w.fr) !== bare(word.fr)), rng)
    .sort((a, b) => likeness(b, word) - likeness(a, word));
  return [...new Set([...others(pool), ...others(spare), ...others(words)].map(w => w.char))].slice(0, CHOICE_COUNT - 1);
}

export function wordCard(kind, word, pool, rng = Math.random, spare = []) {
  const card = { id: word.id, kind, word };
  if (kind === 'wordRead') {
    return { ...card, answer: word.romaji, choices: shuffle([word.romaji, ...readingDecoys(word, rng)], rng) };
  }
  if (kind === 'wordFind') {
    return { ...card, answer: word.char, choices: shuffle([word.char, ...writtenDecoys(word, pool, spare, rng)], rng) };
  }
  if (['meaning', 'flash', 'wordHear'].includes(kind)) {
    const meanings = [...new Set([...shuffle(pool, rng), ...shuffle(words, rng)].map(w => w.fr))].filter(fr => bare(fr) !== bare(word.fr));
    return { ...card, answer: word.fr, choices: shuffle([word.fr, ...meanings.slice(0, CHOICE_COUNT - 1)], rng) };
  }
  const own = word.tokens.map(t => t.char);
  const decoys = shuffle(kana.filter(k => k.script === word.script && k.group === 'base' && !own.includes(k.char)), rng)
    .slice(0, BUILD_DECOYS).map(k => k.char);
  return { ...card, answer: word.char, choices: shuffle([...own, ...decoys], rng) };
}

export function revealTime(card, status, { isArcade, isScan, isFragile }) {
  if (isScan) return REVEAL_MS.scan;
  if (isArcade) return status === 'wrong' ? REVEAL_MS.arcadeWrong : REVEAL_MS.arcadeRight;
  if (status === 'wrong') return null;
  if (card.phrase) return REVEAL_MS.phrase;
  if (card.word) return REVEAL_MS.word;
  if (!isFragile) return REVEAL_MS.known;
  return card.kana.group === 'combo' ? REVEAL_MS.combo : REVEAL_MS.fragile;
}
