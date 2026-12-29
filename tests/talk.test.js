import assert from 'node:assert/strict';
import { DAY, KNOWN_LEVEL } from '../src/conf.js';
import { chapters, isValidOrder, particles, phrases } from '../src/data/phrases.js';
import { emptyStore } from '../src/core/progress.js';
import { fillMissions } from '../src/core/missions.js';
import {
  answerTalk, buildTalk, chapterState, currentChapter, isRight, requeueTalk
} from '../src/core/talk.js';
import { buildMix, canMix, introducePhrase, needsReading, phraseLevel, talkCard } from '../src/core/phraseCards.js';

const NOW = 1_800_000_000_000;
let seed = 7;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const solve = card => (card.kind === 'build' ? card.phrase.chunks.map(c => c.char) : card.answer);
const checkCard = card => {
  if (['rule', 'show'].includes(card.kind)) return;
  assert.ok(isRight(card, solve(card)), `${card.id} : bonne réponse refusée`);
  if (card.kind === 'build') {
    const tiles = card.choices.map(c => c.char);
    for (const c of card.phrase.chunks) assert.ok(tiles.includes(c.char), `${card.id} : il manque ${c.char}`);
    return;
  }
  assert.equal(new Set(card.choices).size, 4, `${card.kind} ${card.id} : quatre choix différents attendus`);
  assert.equal(card.choices.filter(c => c === card.answer).length, 1);
};

assert.equal(new Set(phrases.map(p => p.id)).size, phrases.length, 'Phrase en double');
assert.equal(new Set(phrases.map(p => p.fr)).size, phrases.length, 'Traduction en double');
for (const p of phrases) {
  assert.ok(p.chunks.every(c => c.gloss && c.tokens && c.romaji), `${p.char} : mot à mot incomplet`);
  assert.equal(new Set(p.chunks.map(c => c.char)).size, p.chunks.length, `${p.char} : un mot revient deux fois`);
  for (const kind of ['meaning', 'listen', 'build']) checkCard(talkCard(kind, p, rng));
  if (p.chunks.some(c => c.particle)) checkCard(talkCard('gap', p, rng));
}
const byText = text => phrases.find(p => p.char === text);
assert.equal(byText('わたしはマリーです').romaji, 'watashi wa marī desu', 'は se lit « wa »');
const film = byText('きのうえいがをみました');
assert.ok(isValidOrder(film, ['えいが', 'を', 'きのう', 'みました']), 'Un autre ordre correct est accepté');
assert.ok(!isValidOrder(film, ['きのう', 'を', 'えいが', 'みました']));
assert.ok(!isValidOrder(film, ['みました', 'きのう', 'えいが', 'を']), 'Le verbe reste à la fin');
assert.ok(!isValidOrder(byText('わたしのなまえはマリーです'), ['なまえ', 'の', 'わたし', 'は', 'マリー', 'です']));

let store = fillMissions(emptyStore());
assert.ok(needsReading(store, phrases[0].chunks[0]), 'La lecture est donnée tant que les kana sont inconnus');
assert.ok(!needsReading({ ...store, skills: Object.fromEntries(phrases[0].chunks[0].kanaIds.map(id => [id, { s: 1, due: 0 }])) }, phrases[0].chunks[0]));
const first = buildTalk(store, null, NOW, rng);
assert.deepEqual(first.slice(0, 2).map(c => c.kind), ['rule', 'show'], 'La règle, puis la phrase, avant toute question');
for (let i = 0; i < 60 && currentChapter(store); i++) {
  for (const card of buildTalk(store, null, NOW + i * 1000, rng)) {
    checkCard(card);
    if (card.kind === 'rule') continue;
    if (card.kind === 'show') { store = introducePhrase(store, card.id, NOW); continue; }
    assert.ok(phraseLevel(store, card.id) >= 0, `${card.id} demandée avant d’être montrée`);
    store = answerTalk(store, card, true, 0, NOW + i * 1000).store;
  }
}
assert.equal(currentChapter(store), null, 'On peut voir toutes les phrases sans être bloqué par le calendrier');
assert.ok(chapters.every(c => chapterState(store, c).known === c.phrases.length));
assert.ok(store.points > 0 && store.days === 1);
assert.ok(buildTalk(store, null, NOW, rng).length >= 8, 'Il reste toujours des phrases à réviser');
assert.ok(buildTalk(store, 'hier', NOW, rng).every(c => c.phrase.chapterId === 'hier'), 'Réviser un chapitre reste dans ce chapitre');
const lost = answerTalk(store, talkCard('meaning', phrases[0], rng), false, 0, NOW + 9 * DAY).store;
assert.ok(phraseLevel(lost, phrases[0].id) < phraseLevel(store, phrases[0].id) || phraseLevel(lost, phrases[0].id) < KNOWN_LEVEL);
assert.equal(requeueTalk(first, 2, 2, 3, rng).length, first.length + 1);
for (const lesson of particles) {
  for (const p of lesson.phrases) {
    assert.ok(p.why, `${p.char} : explication absente`);
    for (let i = 0; i < 6; i++) {
      const card = talkCard('gap', p, rng);
      checkCard(card);
      assert.ok(lesson.focus.includes(card.answer), `${p.char} : la question porte sur la particule de la leçon`);
    }
  }
}
let pupil = fillMissions(emptyStore());
assert.ok(!canMix(pupil));
for (let i = 0; i < 60 && currentChapter(pupil, 'particles'); i++) {
  for (const card of buildTalk(pupil, null, NOW + i * 1000, rng, 'particles')) {
    checkCard(card);
    if (card.kind === 'rule') continue;
    assert.ok(particles.some(l => l.id === card.phrase.chapterId), 'Les particules restent entre elles');
    pupil = card.kind === 'show' ? introducePhrase(pupil, card.id, NOW) : answerTalk(pupil, card, true, 0, NOW + i * 1000).store;
  }
}
assert.equal(currentChapter(pupil, 'particles'), null);
assert.ok(canMix(pupil) && buildMix(pupil, rng).every(c => c.kind === 'gap'));
console.log(`✓ ${phrases.length} phrases en ${chapters.length} chapitres et ${particles.length} leçons de particules, exercices et ordre des mots`);
