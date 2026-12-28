import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { kana, unitById } from '../src/data/kana.js';
import { tokenize, romanize, words, wordsOfUnit } from '../src/data/words.js';
import { finds } from '../src/data/finds.js';
import { PRAISES, VOICES } from '../src/conf.js';

const reading = text => romanize(tokenize(text));
assert.deepEqual(tokenize('きょう').map(u => u.romaji), ['kyo', 'u'], 'きょ doit compter pour une seule unité');
assert.equal(tokenize('abc'), null, 'Un texte non kana ne se découpe pas');
assert.equal(reading('きって'), 'kitte', 'っ double la consonne');
assert.equal(reading('サンドイッチ'), 'sandoitchi', 'ッ devant ch donne tch');
assert.equal(reading('コーヒー'), 'kōhī', 'ー allonge la voyelle');

assert.ok(words.length >= 350, 'Le lexique doit contenir au moins 350 mots');
assert.equal(new Set(words.map(w => w.id)).size, words.length, 'Chaque mot doit avoir un identifiant unique');
for (const w of words) {
  const unit = unitById.get(w.unitId);
  assert.ok(w.char && w.romaji && w.fr, `Mot incomplet : ${w.id}`);
  assert.equal(unit.script, w.script, `${w.char} est rangé dans le mauvais alphabet`);
}
assert.ok(words.find(w => w.char === 'きって').kanaIds.includes('h-つ'), 'っ demande de connaître つ');
assert.ok(wordsOfUnit('h-a').length >= 4, 'La première station doit déjà donner des mots');

const voiceKeys = [...new Set([
  ...kana.map(k => k.romaji), ...words.map(w => w.id), ...finds.map(f => f.id), ...PRAISES.map(p => `p-${p}`)
])];
for (const voice of VOICES) {
  const path = new URL(`../public/voices/${voice.id}`, import.meta.url);
  assert.ok(existsSync(`${path.pathname}.json`), `Voix ${voice.id} absente`);
  const index = JSON.parse(readFileSync(`${path.pathname}.json`));
  const size = readFileSync(`${path.pathname}.bin`).length;
  for (const key of voiceKeys) {
    assert.ok(index[key]?.[1] > 500, `${voice.id} ne dit pas ${key}`);
    assert.ok(index[key][0] + index[key][1] <= size, `${voice.id} : ${key} sort du fichier`);
  }
}
console.log(`✓ ${words.length} mots lisibles et ${voiceKeys.length} sons présents pour ${VOICES.length} voix`);
