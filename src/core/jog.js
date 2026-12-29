import { JOG } from '../conf.js';
import { blocks, unitsOfBlock } from '../data/kana.js';
import { words } from '../data/words.js';
import { isSeen } from './progress.js';
import { shuffle } from './random.js';

export function jogSettings(store) {
  if (store.jog?.blocks) return { ...JOG.defaults, ...store.jog };
  const started = blocks.filter(b => unitsOfBlock(b, store.script).some(u => u.kana.some(k => isSeen(store, k.id)))).map(b => b.id);
  return { ...JOG.defaults, ...store.jog, blocks: started.length ? started : [blocks[0].id] };
}

export function jogPool(store) {
  const { blocks: selected, show } = jogSettings(store);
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

export const jogLetters = char => Math.min(JOG.lettersPerLine, Math.max(JOG.minLetters, [...char].length));
