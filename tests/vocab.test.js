import assert from 'node:assert/strict';
import { kana } from '../src/data/kana.js';
import { themes, themeOfWord } from '../src/data/themes.js';
import { words } from '../src/data/words.js';
import { applyAnswer, emptyStore, isReadable } from '../src/core/progress.js';
import { buildVocab, currentTheme, flashTime, themeState, vocabCard, wordLevel } from '../src/core/vocab.js';

const NOW = 1_800_000_000_000;
let seed = 11;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const bare = fr => fr.replace(/ ?\(.*\)/, '');
const byAnswer = kind => new Map(words.map(w => [kind === 'wordFind' ? w.char : w.fr, w]));
const checkCard = card => {
  if (card.kind === 'wordShow') return;
  if (card.kind === 'build') { assert.ok(card.word.tokens.every(t => card.choices.includes(t.char))); return; }
  assert.equal(new Set(card.choices).size, 4, `${card.kind} ${card.id} : quatre choix différents attendus`);
  assert.equal(card.choices.filter(c => c === card.answer).length, 1);
  if (card.kind === 'wordRead') return;
  const meanings = card.choices.map(c => bare(byAnswer(card.kind).get(c).fr));
  assert.equal(meanings.filter(m => m === bare(card.word.fr)).length, 1, `${card.id} : deux réponses possibles`);
};

for (const w of words) assert.equal(themes.filter(t => t.words.includes(w)).length, 1, `${w.char} doit avoir un seul thème`);

const store = { ...emptyStore(), skills: Object.fromEntries(kana.filter(k => k.script === 'hiragana' && k.order < 71).map(k => [k.id, { s: 3, due: 0 }])) };
for (const w of words) for (const kind of ['meaning', 'wordFind', 'wordHear', 'flash']) checkCard(vocabCard(kind, w, store, rng));

assert.equal(buildVocab(emptyStore(), null, NOW, rng).length, 0, 'Aucun mot tant qu’aucun kana n’est connu');
let player = store;
const first = buildVocab(player, null, NOW, rng);
assert.equal(first[0].kind, 'wordShow');
for (let i = 0; i < 500 && currentTheme(player); i++) {
  const shown = new Set();
  for (const card of buildVocab(player, null, NOW + i * 1000, rng)) {
    checkCard(card);
    assert.ok(isReadable(player, card.word), `${card.id} demandé alors qu’il est illisible`);
    if (card.kind === 'wordShow') { shown.add(card.id); continue; }
    assert.ok(shown.has(card.id) || wordLevel(player, card.id) >= 0, `${card.id} demandé avant d’être montré`);
    player = applyAnswer(player, card, true, NOW + i * 1000).store;
  }
}
assert.equal(currentTheme(player), null);
assert.ok(themes.every(t => themeState(player, t).fresh.length === 0));
assert.ok(buildVocab(player, 'animaux', NOW, rng).every(c => themeOfWord.get(c.id).id === 'animaux'), 'Réviser un thème reste dans ce thème');
assert.ok(flashTime(3) < flashTime(0), 'Le mot disparaît de plus en plus vite');
console.log(`✓ ${themes.length} thèmes de mots, reconnaissance et consolidation`);
