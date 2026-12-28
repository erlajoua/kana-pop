import assert from 'node:assert/strict';
import { blocks, kana, units, unitsOfBlock, unitOfKana, unitsForScript } from '../src/data/kana.js';
import { mnemonicOf } from '../src/data/mnemonics.js';

assert.equal(kana.length, 208, 'Le catalogue doit contenir 208 unités');
assert.equal(new Set(kana.map(k => k.id)).size, 208, 'Chaque unité doit avoir un identifiant unique');
for (const script of ['hiragana', 'katakana']) {
  assert.equal(kana.filter(k => k.script === script).length, 104);
  assert.equal(unitsForScript(script).flatMap(u => u.kana).length, 104, `Les stations ${script} couvrent tout l'alphabet`);
}
assert.equal(blocks.flatMap(b => unitsOfBlock(b, 'both')).length, units.length, 'Les blocs couvrent toutes les stations');
for (const k of kana) {
  assert.ok(k.char && k.romaji && k.pair);
  assert.ok(unitOfKana.has(k.id), `${k.char} n'appartient à aucune station`);
  assert.ok(mnemonicOf(k).length > 10, `${k.char} n'a pas d'astuce`);
}
console.log(`✓ 208 kana valides, répartis dans ${units.length} stations, tous avec une astuce`);
