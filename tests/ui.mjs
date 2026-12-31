import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { STORE_KEY, SYNC, LEGACY_STORE_KEY } from '../src/conf.js';
import { kana, kanaById } from '../src/data/kana.js';
import { jogLetters, jogLines, jogPieces } from '../src/core/jog.js';
import { particles, phraseById } from '../src/data/phrases.js';
import { wordById, words } from '../src/data/words.js';
import { saveProgress } from '../server/saveProgress.js';
import { memoryBlobs } from './memoryBlobs.js';

const URL_APP = process.env.APP_URL || 'http://127.0.0.1:5173/';
const LAUNCH = {
  headless: true,
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--autoplay-policy=no-user-gesture-required']
};
const REAL_SYNC = Boolean(process.env.REAL_SYNC);
const errors = [];

async function open(browser, blobs = memoryBlobs()) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await context.route('**/api/progress*', route => (REAL_SYNC
    ? route.continue({ url: `${route.request().url()}?space=${SYNC.trialSpace}` })
    : saveProgress(blobs, SYNC.space, route.request().postDataJSON(), Date.now()).then(json => route.fulfill({ json }))));
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => errors.push(error.stack || error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.addInitScript(() => {
    window.played = 0;
    window.robot = 0;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function track(...args) { window.played += 1; window.usedContext = this.context; return start.apply(this, args); };
    window.speechSynthesis.speak = () => { window.robot += 1; };
  });

  const boot = async (legacy, store) => {
    await page.goto(new URL('/icon.svg', URL_APP).href);
    await page.evaluate(([oldKey, newKey, before, after]) => {
      localStorage.clear();
      if (before) localStorage.setItem(oldKey, JSON.stringify(before));
      if (after) localStorage.setItem(newKey, JSON.stringify(after));
    }, [LEGACY_STORE_KEY, STORE_KEY, legacy, store]);
    await page.goto(URL_APP, { waitUntil: 'networkidle' });
  };
  const readStore = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), STORE_KEY);
  const play = page.locator('.play');
  const tab = name => page.locator('nav button').filter({ hasText: name }).click();
  const button = name => page.getByRole('button', { name });

  async function current() {
    const [kind, id, count] = await play.evaluate(el => [el.dataset.kind, el.dataset.answerId, el.className]);
    const word = wordById.get(id);
    const answer = { read: () => kanaById.get(id).romaji, flash: () => word.fr, wordHear: () => word.fr, wordFind: () => word.char, wordRead: () => word.romaji, meaning: () => word.fr, build: () => word.char }[kind]?.() ?? kanaById.get(id)?.char;
    return { kind, id, word, answer, count };
  }
  async function respond({ right = true } = {}) {
    const card = await current();
    if (['intro', 'wordShow'].includes(card.kind)) { await button('C’est vu').click(); return card; }
    if (card.kind === 'build') {
      const tiles = card.word.tokens.map(t => t.char);
      if (right) for (const char of tiles) await page.locator('.choices button:not(:disabled)').getByText(char, { exact: true }).first().click();
      else for (let i = 0; i < tiles.length; i++) {
        const wanted = i === 0 ? await page.locator('.choices button').evaluateAll((all, first) => all.findIndex(b => b.textContent !== first), tiles[0]) : 0;
        await page.locator('.choices button:not(:disabled)').nth(i === 0 ? wanted : 0).click();
      }
      return card;
    }
    const choices = await page.locator('.choices button').allTextContents();
    const index = right ? choices.indexOf(card.answer) : choices.findIndex(c => c !== card.answer);
    assert.ok(index >= 0, `${card.kind} ${card.id} : réponse introuvable dans ${choices}`);
    await page.locator('.choices button').nth(index).click();
    return card;
  }
  const waitNext = () => page.waitForFunction(() => !document.querySelector('.play') || document.querySelector('.play.is-ask'), null, { timeout: 5000 });
  async function finishWave() {
    const kinds = new Set();
    for (let i = 0; i < 80 && await play.count(); i++) {
      kinds.add((await respond()).kind);
      await hurry();
    }
    return kinds;
  }

  const known = kana.filter(k => k.script === 'hiragana' && k.order < 46).map(k => k.id);
  const flags = value => Object.fromEntries(known.map(id => [id, value]));
  const snap = async name => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
  const exact = name => page.getByRole('button', { name, exact: true });
  const shot = async name => { if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }); };
  const fits = async where => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${where} dépasse de l’écran`);
  const talkKinds = new Set();
  let missedOnce = false;
  async function respondTalk() {
    const [kind, id] = await play.evaluate(el => [el.dataset.kind, el.dataset.answerId]);
    const phrase = phraseById.get(id);
    if (!talkKinds.has(kind)) await shot(`talk-${kind}`);
    talkKinds.add(kind);
    await fits(kind);
    if (kind === 'rule') return button('C’est parti').click();
    if (kind === 'show') return button('C’est vu').click();
    if (kind === 'build') {
      for (const c of phrase.chunks) await page.locator('.chunk-choices button:not(:disabled)').evaluateAll((all, char) => all.find(b => b.firstChild.textContent === char).click(), c.char);
      await page.locator('.play.is-right').waitFor();
      await shot('talk-built');
    } else if (!missedOnce) {
      missedOnce = true;
      await page.locator('.choices button').evaluateAll((all, fr) => all.find(b => b.textContent !== fr).click(), phrase.fr);
      await page.locator('.play.is-wrong').waitFor();
      await shot('talk-wrong');
      return button('Continuer').click();
    } else {
      const wanted = kind === 'gap' ? null : phrase.fr;
      const answers = await page.locator('.choices button').allTextContents();
      const gap = kind === 'gap' && (await page.locator('.phrase .chunk').evaluateAll(all => all.findIndex(c => c.classList.contains('hole'))));
      await page.locator('.choices button').nth(answers.indexOf(wanted ?? phrase.chunks[gap].char)).click();
      await page.locator('.play.is-right').waitFor();
    }
    await page.waitForTimeout(350);
    await page.locator('.play p.ask').click();
    return page.waitForFunction(() => !document.querySelector('.play.is-right'), null, { timeout: 1000 });
  }
  const learner = change => boot(null, {
    welcomed: true, script: 'hiragana',
    skills: Object.fromEntries(known.map(id => [id, { s: 2, due: 0 }])), ...change
  });
  const leaveAndReturn = () => page.evaluate(() => {
    for (const state of ['hidden', 'visible']) {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => state });
      document.dispatchEvent(new Event('visibilitychange'));
    }
    delete document.visibilityState;
  });
  const hurry = async () => {
    await page.waitForTimeout(320);
    if (await page.locator('.play.is-right').count()) await page.locator('.play p.ask').click();
    await waitNext();
  };
  return { leaveAndReturn, hurry, page, boot, readStore, play, tab, button, current, respond, waitNext, finishWave, known, flags, snap, exact, shot, fits, talkKinds, respondTalk, learner };
}

const parts = {
  async sync(ui, browser, blobs) {
    const { page, readStore, button, respond, hurry, learner } = ui;
    await learner({ words: { 'w-いえ': { s: 2, due: 0 } } });
    await page.locator('.start').click();
    for (let i = 0; i < 6; i++) { await respond(); await hurry(); }
    await button('Arrêter').click();
    const saved = page.waitForResponse('**/api/progress*');
    await ui.leaveAndReturn();
    await saved;
    await page.waitForTimeout(600);
    const phone = await readStore();

    const mac = await open(browser, blobs);
    await mac.page.goto(URL_APP);
    await mac.page.locator('.station').waitFor();
    const other = await mac.readStore();
    for (const id of Object.keys(phone.skills)) assert.ok(other.skills[id]?.s >= phone.skills[id].s, `${id} n’a pas suivi sur le Mac`);
    assert.ok(other.words['w-いえ'].s >= 2 && other.script === 'hiragana');
    await mac.tab('Carnet');
    await mac.page.getByRole('tab', { name: 'Réglages' }).click();
    await mac.page.getByText(/Synchronisée à/).waitFor();
    if (process.env.SHOTS) await mac.page.screenshot({ path: `${process.env.SHOTS}/sync.png` });
  },
  async mute(ui) {
    const { page, play, tab, button, shot, fits, hurry, respond, respondTalk, learner, talkKinds, leaveAndReturn } = ui;
    const verbs = [...phraseById.values()].filter(p => p.chapterId === 'verbes').slice(0, 3);
    const recent = list => Object.fromEntries(list.map(x => [x.id, { s: 1, due: 0 }]));
    await learner({ phrases: recent(verbs), words: recent(words.filter(w => ['いえ', 'いぬ', 'ねこ', 'かお'].includes(w.char))) });
    await page.evaluate(() => {
      window.tones = 0;
      const start = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function track(...args) { window.tones += 1; return start.apply(this, args); };
    });
    await tab('Mots');
    await button(/^Spammer la sélection ∞/).click();
    while (await play.getAttribute('data-kind') !== 'wordHear') { await respond(); await hurry(); }
    await button('Passer en mode muet').click();
    assert.equal(await play.getAttribute('data-kind'), 'meaning', 'La question d’écoute en cours devient une question à lire');
    assert.notEqual(await page.locator('.lightbox .face').innerText(), '？', 'Le mot est affiché');
    await shot('mute-word');
    const heard = () => page.evaluate(() => window.played + window.tones);
    const before = await heard();
    for (let i = 0; i < 14; i++) {
      assert.notEqual(await play.getAttribute('data-kind'), 'wordHear');
      await respond({ right: i !== 2 });
      if (i === 2) await button('Continuer').click();
      await hurry();
    }
    await button('Arrêter').click();
    await button('Retour à Mots').click();
    await shot('mute-tab');
    await tab('Phrases');
    talkKinds.clear();
    await button(/^Spammer la sélection ∞/).click();
    for (let i = 0; i < 12; i++) await respondTalk();
    assert.ok(!talkKinds.has('listen'), 'Aucune phrase à écouter en mode muet');
    await button('Arrêter').click();
    await button('Retour à Phrases').click();
    await tab('Kana');
    await page.locator('.station-kana button').first().click();
    await leaveAndReturn();
    assert.equal(await heard(), before, 'Aucun son en mode muet');
    await tab('Course');
    await fits('Course en muet');
    assert.ok(await page.locator('.toggle input').isDisabled());
    await page.reload();
    await button('Remettre le son').click();
    await page.locator('.station-kana button').first().click();
    await page.waitForFunction(() => window.played > 0);
  },
  async mixups(ui) {
    const { page, readStore, play, button, current, hurry, learner, shot, respond } = ui;
    await learner();
    await button(/^Spammer la sélection ∞/).click();
    const card = await current();
    await page.locator('.choices button').evaluateAll((all, answer) => all.find(b => b.textContent !== answer).click(), card.answer);
    await button('Continuer').click();
    await button('Arrêter').click();
    if (await page.locator('.result').count()) await button('Retour à Kana').click();
    const [pair] = Object.keys((await readStore()).mixups);
    assert.ok(pair.split('|').includes(card.id), 'L’erreur est retenue');
    await page.locator('.mixups').scrollIntoViewIfNeeded();
    await shot('mixups');
    await button('Spammer mes sosies ∞').click();
    const { kind, id: asked, answer } = await current();
    const rival = kanaById.get(pair.split('|').find(id => id !== asked));
    const choices = await page.locator('.choices button').allTextContents();
    const [a, b] = [answer, kind === 'find' ? rival.char : rival.romaji].map(c => choices.indexOf(c));
    assert.ok(a >= 0 && b >= 0 && a >> 1 === b >> 1, `Les deux sosies sont côte à côte : ${choices}`);
    await shot('mixups-duel');
    for (let i = 0; i < 8 && await play.count(); i++) { await respond(); await hurry(); }
    assert.equal(await play.count(), 0, 'Une fois le doute levé, le spam des sosies s’arrête');
  },
  async drill(ui) {
    const { page, play, tab, button, shot, fits, respondTalk, learner } = ui;
    const verbs = [...phraseById.values()].filter(p => p.chapterId === 'verbes').slice(0, 3);
    await learner({ phrases: Object.fromEntries(verbs.map(p => [p.id, { s: 2, due: 0 }])) });
    await tab('Phrases');
    await button(/^Consolider/).waitFor();
    await shot('drill-home');
    await button(/^Spammer la sélection ∞/).click();
    const ids = new Set();
    for (let i = 0; i < 15; i++) { ids.add(await play.getAttribute('data-answer-id')); await respondTalk(); }
    assert.deepEqual([...ids].sort(), verbs.map(p => p.id).sort(), 'Le spam ne sort que ce que je viens d’apprendre, sans fin');
    await button('Arrêter').click();
    await fits('Le résultat');
    await shot('drill-result');
    await button('Retour à Phrases').click();
    await button(/^(Continuer|Consolider)/).waitFor();
    await page.locator('.chapters .cabinet').filter({ hasText: 'Manger, boire' }).click();
    await page.locator('.blocks button').filter({ hasText: 'Derniers appris' }).click();
    assert.ok(await button('Choisis au moins un bloc').isDisabled());
    await page.locator('.blocks button').filter({ hasText: 'Manger, boire' }).click();
    await button(/^Spammer la sélection ∞/).click();
    await play.waitFor();
  },
  async start(ui) {
    const { leaveAndReturn, page, boot, readStore, play, button, finishWave, current, shot } = ui;
    await boot(null, null);
    await button('Je pars de zéro').click();
    await button(/Apprendre mes premiers kana/).click();
    const firstKinds = await finishWave();
    assert.deepEqual([...firstKinds].sort(), ['find', 'intro', 'listen', 'read'], 'La leçon de kana ne contient que des kana');
    await page.locator('.result').waitFor();
    assert.equal((await readStore()).days, 1);
    await button('Session suivante').click();
    await play.waitFor();
    assert.notEqual((await current()).kind, 'intro', 'La session suivante consolide');
    assert.ok(await page.evaluate(() => window.played) > 5, 'Les voix enregistrées sont bien jouées');
    await button('Arrêter').click();
    await button(/^Consolider/).waitFor();
    await shot('kana-drill');
    await button('Passer directement à du nouveau').click();
    await page.locator('.play[data-kind=intro]').waitFor({ timeout: 9000 }).catch(() => {});
    await button('Arrêter').click();
    assert.equal(await page.evaluate(() => window.robot), 0, 'La voix robotique du navigateur n’est plus utilisée');

    await page.evaluate(() => { window.oldContext = window.usedContext; });
    await leaveAndReturn();
    await page.locator('.station-kana button').first().click();
    await page.waitForFunction(() => window.usedContext !== window.oldContext && window.usedContext.state === 'running', null, { timeout: 2000 });
    assert.equal(await page.evaluate(() => window.oldContext.state), 'closed', 'Au retour dans l’app, le son repart sur une sortie neuve');
  },
  async scan(ui) {
    const { page, boot, readStore, play, button, current, respond, waitNext, flags } = ui;
    await boot({ xp: 300, streak: 4, script: 'hiragana', sound: false, seen: flags(2), mastered: flags(true) }, null);
    await page.getByText('Te revoilà.').waitFor();
    await button('Faire le test éclair').click();
    for (let i = 0; i < 80 && await play.count(); i++) {
      const { id } = await current();
      if (kanaById.get(id).order < 25) await respond();
      else await button('Je ne sais pas').click();
      await waitNext();
    }
    await page.locator('.station').waitFor();
    assert.match(await page.locator('.station-kana').innerText(), /は/, 'Le test éclair replace à la première station oubliée');
    assert.equal((await readStore()).days, 4, 'Les jours de l’ancienne version sont conservés');

    await page.locator('.start').click();
    while ((await current()).kind === 'intro') await respond();
    await respond({ right: false });
    await page.locator('.verdict.wrong').waitFor();
    await page.keyboard.press('Enter');
    await page.locator('.play.is-ask').waitFor();
    await button('Arrêter').click();
    await page.locator('.station').waitFor();
  },
  async spam(ui) {
    const { hurry, page, boot, readStore, play, button, current, respond, learner } = ui;
    await learner();
    await page.locator('.blocks button').filter({ hasText: 'K et S' }).click();
    await button(/^Spammer la sélection ∞/).click();
    const spammed = new Set();
    for (let i = 0; i < 32; i++) { spammed.add((await respond()).id); await hurry(); }
    assert.ok(await play.count(), 'Le spam ne s’arrête jamais tout seul');
    assert.equal(spammed.size, 15, `Voyelles + K et S attendus, vus : ${[...spammed]}`);
    await button('Arrêter').click();
    await button('Retour à Kana').click();
    assert.deepEqual((await readStore()).spam.blocks, ['voyelles', 'k-s'], 'La sélection est retenue');

    const guessedStore = await readStore();
    await boot(null, { ...guessedStore, combosTaught: false, skills: { ...guessedStore.skills, 'h-きゃ': { s: 1, due: 0 } }, spam: { blocks: ['combo'], mode: 'quiz' } });
    await button(/^Spammer la sélection ∞/).click();
    const comboSeen = new Set();
    for (let i = 0; i < 14; i++) {
      const { kind, id } = await current();
      if (kind === 'intro') {
        assert.equal(await page.locator('.combo-sum button').count(), 3, `${id} : la combinaison est décomposée`);
        comboSeen.add(id);
      } else assert.ok(comboSeen.has(id), `${id} demandé avant sa leçon`);
      await respond();
      if (kind !== 'intro') {
        await page.waitForTimeout(1500);
        assert.ok(await page.locator('.play.is-right').count(), 'La réponse reste affichée le temps de la lire');
        if (process.env.SHOT && id === 'h-きょ') await page.screenshot({ path: process.env.SHOT });
        await page.locator('.verdict').click();
        await page.waitForFunction(() => document.querySelector('.play.is-ask'), null, { timeout: 400 });
      }
    }
    await button('Arrêter').click();
    await button('Retour à Kana').click();
  },
  async jog(ui) {
    const { leaveAndReturn, page, tab, button, snap, exact, learner } = ui;
    await learner();
    await tab('Course');
    await exact('2 s + 2 s').click();
    await button('Lancer le défilé').click();
    const jogItem = () => page.locator('.jog').getAttribute('data-item');
    const jogFirst = await jogItem();
    assert.ok(!await page.locator('.jog-sound').isVisible(), 'La réponse est d’abord cachée');
    await snap('jog-kana');
    await page.locator('.jog.is-solved').waitFor({ timeout: 2600 });
    assert.ok(await page.locator('.jog-sound').isVisible());
    assert.equal(await jogItem(), jogFirst, 'La réponse est celle du kana affiché');
    await snap('jog-kana-solved');
    await page.waitForFunction(id => document.querySelector('.jog').dataset.item !== id, jogFirst, { timeout: 2600 });
    const tapJog = () => page.locator('.jog').click({ position: { x: 190, y: 300 } });
    await tapJog();
    const jogHeld = await jogItem();
    await page.waitForTimeout(4400);
    assert.equal(await jogItem(), jogHeld, 'La pause arrête le défilé');
    await button('Arrêter').click();
    await page.locator('.segmented button').filter({ hasText: 'Phrases' }).click();
    await exact('5 s + 5 s').click();
    await snap('jog-tab');
    await button('Tout prendre').click();
    await button('Lancer le défilé').click();
    await snap('jog-phrase');
    await page.locator('.jog.is-solved').waitFor({ timeout: 5600 });
    await snap('jog-phrase-solved');
    await leaveAndReturn();
    await page.locator('.jog.is-paused').waitFor();
    for (const [width, height] of [[320, 568], [390, 844], [844, 390]]) {
      await page.setViewportSize({ width, height });
      const spill = await page.evaluate(list => {
        const [screen, card, face, answer, note] = ['', '-card', '-face', '-answer', '-note'].map(n => document.querySelector(`.jog${n}`));
        const before = [screen.className, card.style.cssText, face.innerHTML, answer.innerHTML];
        const bad = list.filter(({ pieces, letters, lines, romaji, fr, phrase }) => {
          screen.classList.toggle('is-phrase', phrase);
          card.style.setProperty('--letters', letters);
          card.style.setProperty('--lines', lines);
          face.innerHTML = pieces.map(p => `<span>${p}</span>`).join('');
          answer.innerHTML = `<p class="jog-sound">${romaji}</p>${fr ? `<p class="jog-fr">${fr}</p>` : ''}`;
          const wide = document.querySelector('.jog-family').getBoundingClientRect().bottom > innerHeight + 1 || [face, ...face.children, ...answer.children].some(el => el.getBoundingClientRect().left < 0 || el.scrollWidth > innerWidth);
          return wide || face.getBoundingClientRect().top < 0 || Math.max(face.getBoundingClientRect().bottom, answer.getBoundingClientRect().bottom) > note.getBoundingClientRect().top + 1 || screen.scrollHeight > innerHeight;
        }).map(({ pieces }) => pieces.join(''));
        [screen.className, card.style.cssText, face.innerHTML, answer.innerHTML] = before;
        return bad;
      }, [...kana, ...words, ...phraseById.values()].map(k => ({ pieces: jogPieces(k), letters: jogLetters(k), lines: jogLines(k), romaji: k.romaji, fr: k.fr, phrase: Boolean(k.chunks) })));
      if (spill.length) errors.push(`Course ${width}×${height}, dépasse : ${spill.join(' ')}`);
    }
    await snap('jog-wide');
    await page.setViewportSize({ width: 390, height: 844 });
    await button('Arrêter').click();
  },
  async talk(ui) {
    const { page, readStore, play, tab, button, shot, fits, talkKinds, respondTalk, learner } = ui;
    await learner();
    await tab('Phrases');
    await shot('phrases');
    await button(/Apprendre mes premières phrases/).waitFor();
    const greetings = [...phraseById.values()].filter(p => p.chapterId === 'saluer');
    await learner({ phrases: Object.fromEntries(greetings.map(p => [p.id, { s: 3, due: Date.now() * 2 }])) });
    await tab('Phrases');
    await button(/^Continuer/).click();
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < 40 && await play.count(); i++) await respondTalk();
      await page.locator('.result').waitFor();
      if (round < 1) { await button('Session suivante').click(); await play.waitFor(); }
    }
    assert.deepEqual([...talkKinds].sort(), ['build', 'gap', 'listen', 'meaning', 'rule', 'show'], 'Tous les exercices de phrases sont passés');
    await shot('talk-result');
    await button('Retour à Phrases').click();
    assert.ok(Object.keys((await readStore()).phrases).length >= 9, 'Les phrases vues sont enregistrées');
    await page.locator('.chapters .cabinet').nth(8).click();
    await fits('Le chapitre ouvert');
    await shot('chapter');
  },
  async particles(ui) {
    const { page, play, tab, button, shot, fits, respondTalk, learner } = ui;
    await learner({ phrases: Object.fromEntries(particles.slice(0, 2).flatMap(l => l.phrases).map(p => [p.id, { s: 2, due: 0 }])) });
    await tab('Particules');
    await shot('particles');
    await fits('La liste des particules');
    await page.locator('.chapters .cabinet').nth(4).click();
    await shot('particle-open');
    await button('Travailler ce chapitre').click();
    await respondTalk();
    await shot('particle-show');
    await respondTalk();
    await shot('particle-gap');
    await button('Arrêter').click();
    await button(/Mélanger les particules/).click();
    const phrase = phraseById.get(await play.getAttribute('data-answer-id'));
    const hole = await page.locator('.phrase .chunk').evaluateAll(all => all.findIndex(c => c.classList.contains('hole')));
    await page.locator('.choices button').evaluateAll((all, answer) => all.find(b => b.textContent !== answer).click(), phrase.chunks[hole].char);
    await page.locator('.play.is-wrong .why').waitFor();
    await shot('particle-why');
    await button('Arrêter').click();
    await tab('Kana');
  },
  async vocab(ui) {
    const { hurry, page, play, tab, button, current, respond, shot, fits, learner } = ui;
    await learner();
    await tab('Mots');
    await shot('vocab');
    await fits('La liste des thèmes');
    await page.locator('.chapters .cabinet').filter({ hasText: 'Les animaux' }).click();
    await shot('vocab-theme');
    await button('Travailler ce thème').click();
    const vocabKinds = new Set();
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < 60 && await play.count(); i++) {
        const { kind } = await current();
        if (!vocabKinds.has(kind)) await shot(`vocab-${kind}`);
        if (kind === 'flash' && !vocabKinds.has(kind)) {
          assert.ok(!await page.locator('.choices').isVisible(), 'Les réponses attendent que le mot disparaisse');
          await page.locator('.choices button').first().waitFor();
          assert.equal(await page.locator('.lightbox .face').innerText(), '？');
          await shot('vocab-flash-gone');
        }
        vocabKinds.add(kind);
        await respond();
        await hurry();
      }
      await page.locator('.result').waitFor();
      if (round < 1) { await button('Session suivante').click(); await play.waitFor(); }
    }
    assert.deepEqual([...vocabKinds].sort(), ['build', 'flash', 'meaning', 'wordFind', 'wordHear', 'wordRead', 'wordShow'], 'Tous les exercices de mots sont passés');
    await button('Retour à Mots').click();
    await tab('Kana');
  },
  async line(ui) {
    const { page, boot, readStore, play, tab, button, current, waitNext, learner, shot, fits } = ui;
    await learner();
    await page.locator('.line li>button').nth(1).click();
    await shot('kana-line');
    await button('Spammer ∞').click();
    assert.match((await current()).id, /^h-[かきくけこ]$/);
    await button('Arrêter').click();
    await page.locator('.line li>button').nth(12).click();
    await button('Je connais déjà').click();
    assert.ok(Object.keys((await readStore()).skills).length > 46, 'Une ligne déclarée connue est notée');
    await button('Écrire').click();
    await button(/^Spammer la sélection ∞/).click();
    const toDraw = kanaById.get((await current()).id);
    await page.locator('canvas').evaluate((canvas, char) => {
      const ctx = canvas.getContext('2d');
      const { width, height } = canvas.getBoundingClientRect();
      ctx.fillStyle = '#16213a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = "900 220px 'Noto Sans JP', sans-serif";
      ctx.fillText(char, width / 2, height / 2);
    }, toDraw.char);
    await button('Vérifier').click();
    await page.locator('.play.is-right').waitFor();
    await waitNext();
    await button('Je ne sais plus').click();
    await page.locator('.play.is-wrong').waitFor();
    await button('Arrêter').click();

    const full = list => Object.fromEntries(list.map(x => [x.id, { s: 2, due: 0 }]));
    const store = await readStore();
    await boot(null, { ...store, script: 'both', target: null, skills: full(kana), words: full(words), phrases: full([...phraseById.values()]),
      mixups: { 'h-ぬ|h-め': { n: 3, at: 1 }, 'k-シ|k-ツ': { n: 3, at: 1 }, 'h-きゃ|h-きゅ': { n: 3, at: 1 } } });
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const name of ['Kana', 'Mots', 'Phrases', 'Particules', 'Course', 'Carnet']) {
        await tab(name);
        await fits(`${name} en ${width}px`);
        const cut = await page.locator('nav button, .blocks b, .blocks span').evaluateAll(all => all.filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.textContent));
        if (cut.length) errors.push(`${name} en ${width}px, texte coupé : ${cut.join(' | ')}`);
        await shot(`tab-${name}-${width}`);
      }
    }
    await page.setViewportSize({ width: 320, height: 640 });
    await tab('Mots');
    await page.locator('.start').click();
    await play.waitFor();
    const faces = await page.evaluate(list => {
      const box = document.querySelector('.play').appendChild(document.createElement('div'));
      box.className = 'lightbox';
      return list.filter(([char, size]) => {
        box.innerHTML = `<span class="face ${size}"></span>`;
        box.firstChild.textContent = char;
        return box.firstChild.getBoundingClientRect().width > box.clientWidth;
      }).map(([char]) => char);
    }, words.map(w => { const n = [...w.char].length; return [w.char, n > 6 ? 'xs' : n > 4 ? 'sm' : n > 2 ? 'md' : 'lg']; }));
    if (faces.length) errors.push(`Mots trop larges pour le panneau : ${faces.join(' ')}`);
  }
};

const jobs = Object.entries(parts);
const only = process.env.PART;
await Promise.all(jobs.filter(([name]) => !only || name.startsWith(only)).map(async ([name, run]) => {
  const browser = await chromium.launch(LAUNCH);
  const began = performance.now();
  try {
    const blobs = memoryBlobs();
    await run(await open(browser, blobs), browser, blobs);
    console.log(`✓ ${name} (${Math.round((performance.now() - began) / 1000)} s)`);
  } catch (error) {
    errors.push(`${name} : ${error.stack}`);
  } finally {
    await browser.close();
  }
}));
if (errors.length) { console.log('erreurs :', errors.join('\n')); process.exit(1); }
console.log(`✓ ${jobs.length} parcours`);
