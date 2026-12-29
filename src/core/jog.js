import { JOG } from '../conf.js';
import { blocks, unitsOfBlock } from '../data/kana.js';
import { allChapters } from '../data/phrases.js';
import { words } from '../data/words.js';
import { isSeen } from './progress.js';
import { shuffle } from './random.js';
import { isPhraseSeen } from './phraseCards.js';

const startedOrFirst = (list, isStarted) => {
  const started = list.filter(isStarted).map(x => x.id);
  return started.length ? started : [list[0].id];
};

export const jogSettings = store => ({
  ...JOG.defaults,
  blocks: startedOrFirst(blocks, b => unitsOfBlock(b, store.script).some(u => u.kana.some(k => isSeen(store, k.id)))),
  chapters: startedOrFirst(allChapters, c => c.phrases.some(p => isPhraseSeen(store, p.id))),
  ...store.jog
});

export const jogSeconds = ({ show, pace }) => JOG.shows.find(s => s.id === show).seconds[pace];

export function jogPool(store) {
  const { blocks: selected, chapters: opened, show } = jogSettings(store);
  if (show === 'phrases') return allChapters.filter(c => opened.includes(c.id)).flatMap(c => c.phrases);
  const kana = blocks.filter(b => selected.includes(b.id)).flatMap(b => unitsOfBlock(b, store.script)).flatMap(u => u.kana);
  if (show === 'kana') return kana;
  const ids = new Set(kana.map(k => k.id));
  return words.filter(w => w.kanaIds.every(id => ids.has(id)));
}

export function jogDeck(pool, previous, rng = Math.random) {
  const deck = shuffle(pool, rng);
  if (deck.length > 1 && deck[0].id === previous?.id) deck.push(deck.shift());
  return deck;
}

export function jogStep(run, pool, rng = Math.random) {
  const turn = run.turn + 1;
  if (!run.solved) return { ...run, solved: true, turn };
  const last = run.index + 1 >= run.deck.length;
  return { deck: last ? jogDeck(pool, run.deck[run.index], rng) : run.deck, index: last ? 0 : run.index + 1, solved: false, turn };
}

export const jogPieces = item => (item.chunks ? item.chunks.map(c => c.char) : [item.char]);
export function jogLetters(item) {
  if (item.chunks) return Math.max(JOG.phraseLetters, ...jogPieces(item).map(c => c.length));
  const size = item.char.length;
  if (size > JOG.lettersPerLine) return Math.ceil(size / 2) + 1;
  return item.fr ? Math.max(JOG.wordLetters, size) : size;
}
export function jogLines(item) {
  if (item.chunks) return JOG.phraseLines;
  return item.char.length > JOG.lettersPerLine ? 2 : 1;
}
