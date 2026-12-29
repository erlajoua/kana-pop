import assert from 'node:assert/strict';
import { ARCADE, DAY, KNOWN_LEVEL, MISSION_SLOTS, TWIN_SHAPES } from '../src/conf.js';
import { comboParts, kana, unitById, units } from '../src/data/kana.js';
import { words } from '../src/data/words.js';
import {
  applyAnswer, currentUnit, emptyStore, forgetGuessedCombos, grade, introduce, isKnown, isLit, markUnitsKnown, migrateLegacy, touchDay
} from '../src/core/progress.js';
import { buildWave, freeCards, requeue } from '../src/core/wave.js';
import { kanaCard, revealTime, wordCard } from '../src/core/cards.js';
import { arcadeCard, cardSeconds, isArcadeOpen, pointsFor } from '../src/core/arcade.js';
import { fillMissions, progressMissions } from '../src/core/missions.js';
import { answerScan, applyScan, scanCard, startScan } from '../src/core/scan.js';
import { jogDeck, jogPool, jogSeconds, jogSettings, jogStep } from '../src/core/jog.js';
import { introducePhrase, isPhraseSeen } from '../src/core/phraseCards.js';
import { particles, phraseById } from '../src/data/phrases.js';
import { drawFind } from '../src/core/finds.js';

const NOW = 1_800_000_000_000;
let seed = 1;
const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const checkChoices = card => {
  if (card.kind === 'intro' || ['draw', 'build', 'show'].includes(card.kind)) return;
  if (card.kind === 'family') {
    assert.deepEqual([card.choices.length, card.answer], [2, card.kana.script]);
    assert.ok(!TWIN_SHAPES.test(card.kana.char), `${card.kana.char} existe à l'identique dans les deux familles`);
    return;
  }
  assert.equal(card.choices.length, 4, `${card.kind} ${card.id} : quatre choix attendus`);
  assert.equal(new Set(card.choices).size, 4, `${card.kind} ${card.id} : choix en double`);
  assert.equal(card.choices.filter(c => c === card.answer).length, 1, `${card.kind} ${card.id} : réponse absente`);
};
function playWave(store, wave, now) {
  let next = store;
  for (const card of wave.cards) {
    checkChoices(card);
    next = card.kind === 'intro' ? introduce(next, card.kana.id, now) : card.kind === 'show' ? introducePhrase(next, card.id, now) : applyAnswer(next, card, true, now).store;
  }
  return next;
}

for (const k of kana) for (const kind of ['read', 'find', 'listen']) checkChoices(kanaCard(kind, k, [], rng));
for (const w of words) {
  checkChoices(wordCard('wordRead', w, [], rng));
  checkChoices(wordCard('meaning', w, [], rng));
  const build = wordCard('build', w, [], rng);
  for (const t of w.tokens) assert.ok(build.choices.includes(t.char));
}
const ji = kanaCard('find', kana.find(k => k.char === 'じ'), kana, rng);
assert.ok(!ji.choices.includes('ぢ'), 'じ et ぢ se lisent pareil : jamais ensemble');

const legacy = {
  xp: 420, streak: 6, lastDay: '2026-11-02', script: 'hiragana', sound: false,
  seen: { 'h-あ': 3, 'h-か': 1, 'w-あい': 2, inconnu: 1 }, mastered: { 'h-あ': true, 'w-あい': true }
};
const migrated = migrateLegacy(legacy, NOW);
assert.equal(migrated.points, 420);
assert.equal(migrated.days, 6);
assert.equal(migrated.sound, false);
assert.ok(isKnown(migrated, 'h-あ') && !isKnown(migrated, 'h-か'), 'Les acquis de l’ancienne version sont repris');
assert.ok(isLit(migrated, 'w-あい'));
assert.ok(migrated.returning && !migrateLegacy(null, NOW).returning);

assert.equal(grade({ s: 3, due: NOW + DAY }, true, NOW).s, 3, 'Réviser trop tôt ne fait pas monter');
assert.equal(grade({ s: 3, due: NOW }, true, NOW).s, 4);
assert.equal(grade({ s: 5, due: NOW }, false, NOW).s, 3);
assert.equal(grade({ s: 5, due: NOW }, false, NOW, { gentle: true }).s, 5, 'Une erreur en défi ne fait rien perdre');

let store = { ...emptyStore(), script: 'hiragana' };
let wave = buildWave(store, NOW, rng);
assert.deepEqual(wave.fresh.map(k => k.char), ['あ', 'い', 'う'], 'On commence par les voyelles, dans l’ordre');
assert.ok(wave.cards.some(c => c.word), 'Des mots dès la première session');
assert.ok(!wave.cards.some(c => c.phrase), 'Pas de particule tant que ses kana sont inconnus');
const lessonsMet = [];
for (let i = 0; i < 300 && currentUnit(store); i++) {
  const next = buildWave(store, NOW + i * 1000, rng);
  if (next.particle) lessonsMet.push(next.particle.jp);
  for (const c of next.cards.filter(c => c.phrase)) {
    assert.ok(phraseById.get(c.id).chunks.flatMap(x => x.kanaIds).every(id => store.skills[id]?.s >= 1), `${c.id} arrive avant ses kana`);
  }
  assert.ok(next.cards.filter(c => c.kind === 'show').length <= 1, 'Une phrase nouvelle au plus par session');
  store = playWave(store, next, NOW + i * 1000);
}
for (let i = 0; i < 80; i++) store = playWave(store, buildWave({ ...store, script: 'both' }, NOW + i * 1000, rng), NOW + i * 1000);
assert.ok(lessonsMet.length >= 5, `Les particules arrivent au fil des sessions, vues : ${lessonsMet}`);
assert.ok(particles.flatMap(l => l.phrases).filter(p => isPhraseSeen(store, p.id)).length >= 30);
assert.equal(currentUnit(store), null, 'On peut finir tout l’alphabet sans jamais être bloqué par le calendrier');
assert.ok(buildWave(store, NOW, rng).cards.length >= 8, 'Il reste toujours de quoi jouer');

const known = markUnitsKnown(emptyStore(), units.slice(0, 5).map(u => u.id), NOW, rng);
assert.equal(currentUnit(known).id, 'h-ha', 'Les stations déclarées connues sont sautées');
const away = { ...known, lastPlayed: NOW - 9 * DAY };
const comeback = buildWave(away, NOW, rng);
assert.ok(comeback.comeback && !comeback.fresh.length, 'Après une pause : du rappel, rien de nouveau');
assert.ok(!buildWave(touchDay(away, NOW), NOW, rng).comeback, 'La remise en route ne dure qu’une session');
assert.ok(!comeback.cards.some(c => c.kind === 'show'), 'Après une pause, pas de particule nouvelle');
assert.ok(buildWave(known, NOW, rng, { basics: true }).cards.every(c => c.kana && c.kind !== 'intro'));
assert.equal(requeue(comeback.cards, 0, away, rng).length, comeback.cards.length + 1);
for (const mode of ['quiz', 'draw', 'mixed', 'words']) {
  const cards = freeCards(known, ['h-a', 'h-ka'], units, mode, rng);
  assert.ok(cards.length, `Mode libre ${mode} vide`);
  cards.forEach(checkChoices);
}

const hold = (id, status, options) => revealTime(kanaCard('read', kana.find(k => k.id === id), kana, rng), status, options);
assert.ok(hold('h-しょ', 'right', { isFragile: true }) > hold('h-あ', 'right', { isFragile: true }));
assert.ok(hold('h-あ', 'right', { isFragile: true }) > hold('h-あ', 'right', { isFragile: false }), 'Un kana fragile reste affiché plus longtemps');
assert.equal(hold('h-あ', 'wrong', {}), null, 'Après une erreur, c’est le joueur qui continue');
const combos = kana.filter(k => k.group === 'combo');
for (const k of combos) assert.ok(comboParts(k).big.romaji.endsWith('i') && comboParts(k).full.romaji.startsWith('y'), `${k.char} mal décomposé`);
const comboUnits = units.filter(u => u.group === 'combo').map(u => u.id);
for (const mode of ['quiz', 'draw', 'mixed', 'words']) {
  let learner = known;
  for (let round = 0; round < 40; round++) {
    const cards = freeCards(learner, mode === 'words' ? units.map(u => u.id) : comboUnits, units, mode, rng);
    assert.ok(cards.length);
    for (const card of cards) {
      checkChoices(card);
      if (card.kind === 'intro') { learner = introduce(learner, card.kana.id, NOW); continue; }
      for (const id of card.word?.kanaIds || [card.kana.id]) assert.ok(learner.skills[id], `${id} demandé sans leçon en mode ${mode}`);
      learner = applyAnswer(learner, card, true, NOW).store;
    }
  }
  if (mode !== 'words') assert.ok(combos.every(k => learner.skills[k.id]), `Toutes les combinaisons finissent par arriver en ${mode}`);
}
assert.deepEqual(jogSettings(emptyStore()).blocks, ['voyelles']);
assert.deepEqual(jogSettings({ ...known, script: 'hiragana' }).blocks, ['voyelles', 'k-s', 't-n'], 'La course reprend les blocs commencés');
assert.equal(jogPool({ ...emptyStore(), script: 'hiragana' }).length, 5);
const jogWords = jogPool({ ...emptyStore(), jog: { blocks: ['voyelles', 'k-s'], show: 'words' } });
assert.ok(jogWords.length > 5 && jogWords.every(w => w.fr));
for (let i = 0; i < 50; i++) {
  const deck = jogDeck(jogWords, jogWords[0], rng);
  assert.ok(deck.length === jogWords.length && deck[0].id !== jogWords[0].id, 'Jamais deux fois la même carte de suite');
}
const jogTalk = { ...emptyStore(), jog: { show: 'phrases' } };
assert.ok(jogPool(jogTalk).length > 5 && jogPool(jogTalk).every(p => p.chapterId === 'saluer'), 'Les phrases commencent au premier chapitre');
assert.ok(jogSeconds({ show: 'phrases', pace: 1 }) > jogSeconds({ show: 'words', pace: 1 }), 'Une phrase reste plus longtemps');
const asked = { deck: jogDeck(jogWords, null, rng), index: 0, solved: false, turn: 0 };
const solved = jogStep(asked, jogWords, rng);
assert.ok(solved.solved && solved.index === 0, 'La réponse arrive avant la carte suivante');
assert.ok(!jogStep(solved, jogWords, rng).solved && jogStep(solved, jogWords, rng).index === 1);
assert.equal(jogStep({ ...solved, index: jogWords.length - 1 }, jogWords, rng).index, 0, 'Le défilé ne s’arrête jamais');
const guessed = forgetGuessedCombos({ ...known, skills: { ...known.skills, 'h-しょ': { s: 2, due: 0 }, 'h-きゃ': { s: 5, due: 0 } } });
assert.ok(!guessed.skills['h-しょ'] && guessed.skills['h-きゃ'] && guessed.skills['h-あ'], 'Seules les combinaisons devinées sont à réapprendre');
assert.equal(forgetGuessedCombos({ ...guessed, skills: { 'h-しょ': { s: 1, due: 0 } } }).skills['h-しょ'].s, 1, 'Une seule remise à zéro');
assert.ok(startScan('both', rng).queue.every(id => unitById.get(id).group !== 'combo'), 'Le test éclair ne fait pas deviner les combinaisons');

for (const game of ARCADE) {
  assert.equal(isArcadeOpen(game, emptyStore()), !game.needsWords && !game.needsPhrases);
  const player = { ...known, phrases: Object.fromEntries(particles[0].phrases.concat(particles[1].phrases).map(p => [p.id, { s: 1, due: 0 }])) };
  assert.ok(isArcadeOpen(game, player), `${game.name} fermé`);
  let previous = null;
  for (let i = 0; i < 60; i++) {
    const card = arcadeCard(game, player, previous, rng);
    checkChoices(card);
    assert.notEqual(card.id, previous, 'Jamais deux fois la même carte de suite');
    previous = card.id;
  }
}
const familyCard = arcadeCard(ARCADE.find(g => g.id === 'family'), known, null, rng);
assert.equal(applyAnswer(known, familyCard, true, NOW).store, known, 'Trier les familles ne compte pas comme savoir lire');
assert.equal(pointsFor(0), 10);
assert.equal(pointsFor(100), 50);
assert.ok(cardSeconds(ARCADE[1], 0) > cardSeconds(ARCADE[1], 100));

let missions = fillMissions(emptyStore());
for (let i = 0; i < 200; i++) {
  assert.equal(missions.missions.length, MISSION_SLOTS, 'Toujours trois missions en cours');
  assert.equal(new Set(missions.missions.map(m => m.type)).size, MISSION_SLOTS);
  const { type, goal } = missions.missions[0];
  const result = progressMissions(missions, { [type]: goal });
  assert.equal(result.done.length, 1);
  missions = result.store;
}
assert.equal(missions.missionsDone, 200, 'Les missions n’ont pas de limite');

const runScan = answers => {
  let scan = startScan('both', rng);
  while (scan.unitId) scan = answerScan(scan, answers(scanCard(scan, rng)), rng);
  return scan;
};
const upTo = runScan(card => card.kana.script === 'hiragana' && card.kana.order < 46);
const scanned = applyScan(emptyStore(), upTo, NOW, rng);
assert.equal(currentUnit(scanned).id, 'h-ga', 'Le test place après la dernière station connue');
assert.ok(isKnown(scanned, 'h-ん') && !scanned.skills['k-ア']);
assert.ok(upTo.results.length < 20, 'Le test s’arrête vite quand on ne sait plus');
const lapsed = applyScan(known, runScan(() => false), NOW, rng);
assert.ok(unitById.get('h-a').kana.some(k => lapsed.skills[k.id].s < KNOWN_LEVEL), 'Un kana raté redevient fragile');

let luck = emptyStore();
for (let i = 0; i < 4; i++) luck = drawFind(luck, () => 0.99).store;
assert.equal(luck.finds.length, 1, 'Une trouvaille au pire toutes les quatre sessions');

console.log('✓ migration, sessions, retour de pause, défis, missions, test éclair et trouvailles');
