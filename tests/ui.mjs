import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { ARCADE, STORE_KEY, LEGACY_STORE_KEY } from '../src/conf.js';
import { kana, kanaById } from '../src/data/kana.js';
import { jogLetters, jogLines, jogPieces } from '../src/core/jog.js';
import { particles, phraseById } from '../src/data/phrases.js';
import { wordById, words } from '../src/data/words.js';

const URL_APP = process.env.APP_URL || 'http://127.0.0.1:5173/';
const LAUNCH = {
  headless: true,
  executablePath: process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args: ['--autoplay-policy=no-user-gesture-required']
};
const GAMES_PER_JOB = 3;
const errors = [];

async function open(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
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
    await page.goto(URL_APP);
    await page.evaluate(([oldKey, newKey, before, after]) => {
      localStorage.clear();
      if (before) localStorage.setItem(oldKey, JSON.stringify(before));
      if (after) localStorage.setItem(newKey, JSON.stringify(after));
    }, [LEGACY_STORE_KEY, STORE_KEY, legacy, store]);
    await page.reload({ waitUntil: 'networkidle' });
  };
  const readStore = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), STORE_KEY);
  const play = page.locator('.play');
  const tab = name => page.locator('nav button').filter({ hasText: name }).click();
  const button = name => page.getByRole('button', { name });

  async function current() {
    const [kind, id, count] = await play.evaluate(el => [el.dataset.kind, el.dataset.answerId, el.className]);
    const word = wordById.get(id);
    const hole = kind === 'gap' ? await page.locator('.phrase .chunk').evaluateAll(all => all.findIndex(c => c.classList.contains('hole'))) : -1;
    const answer = { gap: () => phraseById.get(id).chunks[hole].char, family: () => ({ hiragana: 'Hiragana', katakana: 'Katakana' })[kanaById.get(id).script], read: () => kanaById.get(id).romaji, flash: () => word.fr, wordHear: () => word.fr, wordFind: () => word.char, wordRead: () => word.romaji, meaning: () => word.fr, build: () => word.char }[kind]?.() ?? kanaById.get(id)?.char;
    return { kind, id, word, answer, count };
  }
  async function respond({ right = true } = {}) {
    const card = await current();
    if (['intro', 'show', 'wordShow'].includes(card.kind)) { await button('C’est vu').click(); return card; }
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
      await waitNext();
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
    await page.locator('.play .score').click();
    return page.waitForFunction(() => !document.querySelector('.play.is-right'), null, { timeout: 1000 });
  }
  const learner = change => boot(null, {
    welcomed: true, script: 'hiragana', sound: false, points: 300,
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
    if (await page.locator('.play.is-right').count()) await page.locator('.play .score').click();
    await waitNext();
  };
  return { leaveAndReturn, hurry, page, boot, readStore, play, tab, button, current, respond, waitNext, finishWave, known, flags, snap, exact, shot, fits, talkKinds, respondTalk, learner };
}

const parts = {
  async start(ui) {
    const { leaveAndReturn, page, boot, readStore, play, button, finishWave } = ui;
    await boot(null, null);
    await button('Je pars de zéro').click();
    await button(/Allumer la première enseigne/).click();
    const firstKinds = await finishWave();
    assert.ok(['intro', 'read', 'find', 'wordRead', 'meaning'].every(k => firstKinds.has(k)), `Première session incomplète : ${[...firstKinds]}`);
    await page.locator('.result').waitFor();
    let store = await readStore();
    assert.ok(Object.keys(store.words).length > 0, 'La première session allume au moins une enseigne');
    assert.ok(store.points > 0 && store.days === 1);
    await button('Session suivante').click();
    await play.waitFor();
    assert.ok(await page.evaluate(() => window.played) > 5, 'Les voix enregistrées sont bien jouées');
    await button('Arrêter').click();
    await page.locator('.street .sign.lit').first().click();
    await page.waitForTimeout(500);
    const before = await page.evaluate(() => window.played);
    await button('Écouter syllabe par syllabe').click();
    await page.waitForTimeout(500);
    assert.ok(await page.evaluate(() => window.played) >= before + 2, 'Le mot est épelé syllabe par syllabe');
    await button('Fermer').click();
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
    assert.equal((await readStore()).points, 300, 'Les points de l’ancienne version sont conservés');

    await button(/^Continuer/).click();
    while ((await current()).kind === 'intro') await respond();
    await respond({ right: false });
    await page.locator('.verdict.wrong').waitFor();
    await page.keyboard.press('Enter');
    await page.locator('.play.is-ask').waitFor();
    await button('Arrêter').click();
    await page.locator('.station').waitFor();
  },
  async spam(ui) {
    const { hurry, page, readStore, play, button, current, respond, learner } = ui;
    await learner();
    await page.locator('.blocks button').filter({ hasText: 'K et S' }).click();
    await button('Spammer la sélection ∞').click();
    const spammed = new Set();
    for (let i = 0; i < 32; i++) { spammed.add((await respond()).id); await hurry(); }
    assert.ok(await play.count(), 'Le spam ne s’arrête jamais tout seul');
    assert.equal(spammed.size, 15, `Voyelles + K et S attendus, vus : ${[...spammed]}`);
    await button('Arrêter').click();
    await button('Retour à la rue').click();
    assert.deepEqual((await readStore()).spam.blocks, ['voyelles', 'k-s'], 'La sélection est retenue');

    const guessedStore = await readStore();
    await page.evaluate(([key, value]) => localStorage.setItem(key, JSON.stringify(value)),
      [STORE_KEY, { ...guessedStore, combosTaught: false, skills: { ...guessedStore.skills, 'h-きゃ': { s: 1, due: 0 } }, spam: { blocks: ['combo'], mode: 'quiz' } }]);
    await page.reload();
    await button('Spammer la sélection ∞').click();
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
    await button('Retour à la rue').click();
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
    await tab('Parler');
    await shot('phrases');
    await button(/Apprendre mes premières phrases/).click();
    for (let round = 0; round < 4; round++) {
      for (let i = 0; i < 40 && await play.count(); i++) await respondTalk();
      await page.locator('.result').waitFor();
      if (round < 3) { await button('Session suivante').click(); await play.waitFor(); }
    }
    assert.deepEqual([...talkKinds].sort(), ['build', 'gap', 'listen', 'meaning', 'rule', 'show'], 'Tous les exercices de phrases sont passés');
    await shot('talk-result');
    await button('Retour aux phrases').click();
    assert.ok(Object.keys((await readStore()).phrases).length >= 9, 'Les phrases vues sont enregistrées');
    await page.locator('.chapters .cabinet').nth(8).click();
    await fits('Le chapitre ouvert');
    await shot('chapter');
  },
  async particles(ui) {
    const { page, play, tab, button, current, respond, shot, fits, respondTalk, learner } = ui;
    await learner({ course: 'particles', phrases: Object.fromEntries(particles.slice(0, 2).flatMap(l => l.phrases).map(p => [p.id, { s: 2, due: 0 }])) });
    await tab('Parler');
    await page.locator('.segmented button').filter({ hasText: 'Particules' }).click();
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
    await tab('Parler');
    await button(/Mélanger les particules/).click();
    assert.equal((await current()).kind, 'gap');
    await respond({ right: false });
    await page.locator('.play.is-wrong .why').waitFor();
    await shot('particle-why');
    await button('Arrêter').click();
    await tab('Rue');
  },
  async vocab(ui) {
    const { hurry, page, play, tab, button, current, respond, shot, fits, learner } = ui;
    await learner();
    await tab('Parler');
    await page.locator('.segmented button').filter({ hasText: 'Mots' }).click();
    await shot('vocab');
    await fits('La liste des thèmes');
    await page.locator('.chapters .cabinet').filter({ hasText: 'Les animaux' }).click();
    await shot('vocab-theme');
    await button('Travailler ce thème').click();
    const vocabKinds = new Set();
    for (let round = 0; round < 3; round++) {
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
      if (round < 2) { await button('Session suivante').click(); await play.waitFor(); }
    }
    assert.deepEqual([...vocabKinds].sort(), ['flash', 'meaning', 'wordFind', 'wordHear', 'wordShow'], 'Tous les exercices de mots sont passés');
    await button('Retour aux mots').click();
    await tab('Rue');
  },
  async wave(ui) {
    const { hurry, page, play, button, current, respond, shot, learner } = ui;
    const solid = Object.fromEntries(kana.filter(k => k.script === 'hiragana' && k.order < 71).map(k => [k.id, { s: 4, due: Date.now() + 864e5 }]));
    await learner({ script: 'hiragana', skills: solid, phrases: {}, target: null });
    await page.getByText('la particule は').waitFor();
    await shot('wave-home');
    await button(/^Continuer/).click();
    const waveKinds = new Set();
    for (let i = 0; i < 80 && await play.count(); i++) {
      const { kind } = await current();
      if (['show', 'gap'].includes(kind) && !waveKinds.has(kind)) await shot(`wave-${kind}`);
      waveKinds.add(kind);
      await respond();
      await hurry();
    }
    assert.ok(waveKinds.has('show') && waveKinds.has('gap'), `Une particule arrive dans la session, vus : ${[...waveKinds]}`);
  },
  async line(ui) {
    const { page, boot, readStore, play, tab, button, current, respond, waitNext, learner } = ui;
    await learner();
    await tab('Ligne');
    await page.locator('.line button').first().click();
    for (const [mode, kind] of [['Reconnaître', /read|find/], ['Mots', /wordRead/], ['Écrire', /draw/]]) {
      await button(mode).click();
      await button(/S’entraîner sur 1 station/).click();
      assert.match((await current()).kind, kind);
      if (mode === 'Reconnaître') for (let i = 0; i < 14; i++) { await respond(); await waitNext(); }
      if (mode !== 'Écrire') {
        await button('Arrêter').click();
        if (await page.locator('.result').count()) await button('Retour à la rue').click();
        await tab('Ligne');
        if (!await page.locator('.tray').count()) await page.locator('.line button').first().click();
      }
    }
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

    const { missions, missionsDone, ...rest } = await readStore();
    assert.equal(missions.length, 3);
    await boot(null, { ...rest, missions, missionsDone, script: 'both', target: null,
      skills: Object.fromEntries(kana.map(k => [k.id, { s: 2, due: 0 }])),
      words: Object.fromEntries(words.map(w => [w.id, { s: 1, due: 0 }])) });
    for (const width of [320, 390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      for (const name of ['Rue', 'Défis', 'Ligne', 'Carnet']) {
        await tab(name);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        if (overflow > 0) errors.push(`${name} déborde de ${overflow}px en ${width}px`);
      }
      await tab('Rue');
      const cut = await page.locator('.street .sign').evaluateAll(all => all.filter(s => {
        const [a, b] = [s.getBoundingClientRect(), s.firstChild.getBoundingClientRect()];
        return b.width > a.width + 1 || b.height > a.height + 1;
      }).map(s => s.textContent));
      if (cut.length) errors.push(`Enseignes coupées en ${width}px : ${cut.join(' ')}`);
    }
    await page.setViewportSize({ width: 320, height: 640 });
    await button(/^Continuer/).click();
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
  },
  async arcade(ui, games) {
    const { page, readStore, play, tab, button, respond, waitNext, learner } = ui;
    const seenPhrases = Object.fromEntries(particles.slice(0, 2).flatMap(l => l.phrases).map(p => [p.id, { s: 2, due: 0 }]));
    await learner({ phrases: seenPhrases });

    for (const game of games) {
      await tab('Défis');
      await page.locator('.cabinet').filter({ hasText: game.name }).click();
      await play.waitFor();
      for (let i = 0; i < 4; i++) { await respond(); await waitNext(); }
      if (game.lives) {
        for (let i = 0; i < game.lives; i++) {
          const { word } = await respond({ right: false });
          if (game.id === 'signs') {
            assert.equal((await page.locator('.slots.expected span').allTextContents()).join(''), word.char, 'La bonne réponse est montrée à part');
            assert.notEqual((await page.locator('.slots.yours button').allTextContents()).join(''), word.char, 'Ce que j’ai tapé reste affiché');
          } await waitNext();
        }
      } else await button('Arrêter').click();
      await page.getByText('Record battu').waitFor();
      assert.ok((await readStore()).records[game.id] >= 40, `${game.name} : record non enregistré`);
      await button('Retour à la rue').click();
    }
  }
};

const jobs = Object.entries(parts).flatMap(([name, run]) => (name === 'arcade'
  ? Array.from({ length: Math.ceil(ARCADE.length / GAMES_PER_JOB) }, (_, i) =>
    [`arcade ${i + 1}`, ui => run(ui, ARCADE.slice(i * GAMES_PER_JOB, (i + 1) * GAMES_PER_JOB))])
  : [[name, run]]));
const only = process.env.PART;
await Promise.all(jobs.filter(([name]) => !only || name.startsWith(only)).map(async ([name, run]) => {
  const browser = await chromium.launch(LAUNCH);
  const began = performance.now();
  try {
    await run(await open(browser));
    console.log(`✓ ${name} (${Math.round((performance.now() - began) / 1000)} s)`);
  } catch (error) {
    errors.push(`${name} : ${error.stack}`);
  } finally {
    await browser.close();
  }
}));
if (errors.length) { console.log('erreurs :', errors.join('\n')); process.exit(1); }
console.log(`✓ ${jobs.length} parcours`);
