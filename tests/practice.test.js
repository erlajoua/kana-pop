import assert from 'node:assert/strict';
import { MIXUP, RECENT, STEADY_RUN, TALK } from '../src/conf.js';
import { kana, kanaById } from '../src/data/kana.js';
import { phrases } from '../src/data/phrases.js';
import { wordById } from '../src/data/words.js';
import { kanaCard, silentCard, wordCard } from '../src/core/cards.js';
import { isTender } from '../src/core/drill.js';
import { duelCards, duelSpam, kanaMixups, mixedPair, noteAnswer, rivalsIn } from '../src/core/mixups.js';
import { introducePhrase, talkCard } from '../src/core/phraseCards.js';
import { emptyStore } from '../src/core/progress.js';
import { answerTalk, buildTalk, phrasesToDrill, talkSpam } from '../src/core/talk.js';
import { buildVocab, vocabSpam, wordsToDrill } from '../src/core/vocab.js';
import { buildWave } from '../src/core/wave.js';

const NOW = 1_800_000_000_000;
let seed = 5;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const kanaOf = id => kanaById.get(id);
const sameRow = (choices, a, b) => choices.indexOf(a) >= 0 && choices.indexOf(b) >= 0 && choices.indexOf(a) >> 1 === choices.indexOf(b) >> 1;

const reader = {
  ...emptyStore(), script: 'hiragana',
  skills: Object.fromEntries(kana.filter(k => k.script === 'hiragana' && k.order < 71).map(k => [k.id, { s: 3, due: NOW * 2 }]))
};
const nu = kanaCard('read', kanaOf('h-ぬ'), [kanaOf('h-め')], rng);
let mixed = noteAnswer(reader, nu, 'me', false, NOW);
assert.deepEqual(rivalsIn(mixed)('h-ぬ'), ['h-め']);
assert.deepEqual(rivalsIn(mixed)('h-め'), ['h-ぬ'], 'La confusion vaut dans les deux sens');
for (let i = 0; i < 40; i++) {
  assert.ok(sameRow(kanaCard('find', kanaOf('h-ぬ'), kana, rng, rivalsIn(mixed)).choices, 'ぬ', 'め'), 'Les sosies sont côte à côte');
}
assert.ok(buildWave(mixed, NOW, rng).cards.some(c => c.kana?.id === 'h-ぬ' && c.choices.includes('め')), 'La session suivante remet les sosies');
const duel = duelCards(mixed, 2, 2, rng);
assert.deepEqual([...new Set(duel.map(c => c.id))].sort(), ['h-ぬ', 'h-め'].sort());
for (const card of duel) mixed = noteAnswer(mixed, card, card.answer, true, NOW);
assert.equal(kanaMixups(mixed).length, 0, 'Quelques bonnes réponses lèvent le doute');
assert.equal(duelSpam(mixed).cards.length, 0);
let stubborn = reader;
for (let i = 0; i < 9; i++) stubborn = noteAnswer(stubborn, nu, 'me', false, NOW);
assert.equal(Object.values(stubborn.mixups)[0].n, MIXUP.max);
assert.equal(noteAnswer(reader, nu, null, false, NOW), reader, 'Sans réponse, pas de confusion');

const dog = wordById.get('w-いぬ');
assert.deepEqual(mixedPair(wordCard('wordRead', dog, [], rng), 'ine'), ['h-ぬ', 'h-ね']);
assert.deepEqual(mixedPair(wordCard('build', dog, [], rng), 'いね'), ['h-ぬ', 'h-ね']);
assert.equal(mixedPair(wordCard('build', dog, [], rng), 'ぬい'), null, 'Un ordre inversé n’est pas une confusion');
assert.deepEqual(mixedPair(wordCard('wordFind', dog, [], rng), 'いえ'), ['w-いぬ', 'w-いえ']);
const gap = talkCard('gap', phrases.find(p => p.char === 'パンをかいます') || phrases.find(p => p.chunks.some(c => c.char === 'を')), rng);
assert.deepEqual(mixedPair(gap, 'に'), [`g-${gap.answer}`, 'g-に']);

const lesson = store => {
  let next = store;
  const shown = [];
  for (const card of buildTalk(store, null, NOW, rng)) {
    if (card.kind === 'rule') continue;
    if (card.kind === 'show') { shown.push(card.id); next = introducePhrase(next, card.id, NOW); continue; }
    next = answerTalk(next, card, true, NOW);
  }
  return { next, shown };
};
const { next: learned, shown } = lesson(reader);
assert.equal(shown.length, TALK.newPhrases);
assert.deepEqual(phrasesToDrill(learned, 'phrases').map(p => p.id).sort(), [...shown].sort(), 'Ce qui vient d’être appris est à consolider');
const { next: drilled, shown: none } = lesson(learned);
assert.equal(none.length, 0, 'La session suivante consolide au lieu d’ajouter du nouveau');
assert.ok(shown.every(id => !isTender(drilled.phrases[id]) && drilled.phrases[id].run === STEADY_RUN));
assert.equal(lesson(drilled).shown.length, TALK.newPhrases, 'Puis le nouveau revient');
assert.ok(buildTalk(learned, null, NOW, rng, 'phrases', { force: true }).some(c => c.kind === 'show'), 'On peut passer outre');
const old = { ...reader, phrases: Object.fromEntries(shown.map(id => [id, { s: 2, due: NOW }])) };
assert.equal(phrasesToDrill(old, 'phrases').length, 3, 'La progression d’avant est consolidée aussi');

const spam = talkSpam(learned, 'phrases', [RECENT]);
assert.ok(spam.cards.length >= 12 && spam.cards.every(c => shown.includes(c.id)));
assert.ok(spam.cards.every((c, i) => !i || c.id !== spam.cards[i - 1].id), 'Jamais deux fois la même phrase de suite');
assert.notEqual(spam.more(learned, shown[0])[0].id, shown[0]);
assert.ok(new Set(spam.cards.map(c => c.kind)).size >= 3);

const words = ['w-いぬ', 'w-ねこ', 'w-とり', 'w-さかな'].filter(id => wordById.has(id));
const wordy = { ...reader, words: Object.fromEntries(words.map((id, i) => [id, { s: 1, due: 0, at: NOW, since: NOW + i, run: 1 }])) };
assert.ok(wordsToDrill(wordy, null).length >= 3 && buildVocab(wordy, null, NOW, rng).every(c => words.includes(c.id)));
assert.ok(vocabSpam(wordy, [RECENT]).cards.every(c => words.includes(c.id)));
const picked = talkSpam({ ...learned, phrases: { ...learned.phrases, 'p-これはなんですか': { s: 3, due: 0 } } }, 'phrases', ['quoi']);
assert.deepEqual([...new Set(picked.cards.map(c => c.phrase.chapterId))], ['quoi'], 'Un bloc choisi ne sort que ses phrases');
assert.equal(talkSpam(learned, 'phrases', []).cards.length, 0);
assert.equal(talkSpam(learned, 'particles', [RECENT]).cards.length, 0, 'Phrases et particules restent séparées');
assert.equal(silentCard(kanaCard('listen', kanaOf('h-ぬ'), kana, rng)).kind, 'find');
assert.equal(silentCard(wordCard('wordHear', dog, [], rng)).kind, 'meaning');
assert.equal(silentCard(talkCard('listen', phrases[0], rng)).kind, 'meaning');
assert.equal(silentCard(nu), nu, 'Les autres questions ne changent pas');
console.log('✓ consolidation, spam sans fin et sosies');
