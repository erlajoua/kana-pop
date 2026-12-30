import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FAMILIES, KNOWN_LEVEL, SKIP_GUARD_MS, TICK_MS } from '../conf.js';
import { flashTime } from '../core/vocab.js';
import { introducePhrase } from '../core/phraseCards.js';
import { applyAnswer, introduce, levelOf, touchDay } from '../core/progress.js';
import { arcadeCard, cardSeconds, multiplier, pointsFor } from '../core/arcade.js';
import { revealTime } from '../core/cards.js';
import { freeCards, requeue } from '../core/wave.js';
import { answerScan, scanCard } from '../core/scan.js';
import { progressMissions } from '../core/missions.js';
import { comboParts, units } from '../data/kana.js';
import { markHints, mnemonicOf } from '../data/mnemonics.js';
import { hush, prepare, say, spell } from '../core/audio.js';
import { effects } from '../core/effects.js';
import { DrawChallenge } from './DrawChallenge.jsx';
import { Family } from './Family.jsx';
import { QuizCard, ShowCard } from './PhraseCards.jsx';
import { signFont } from './signs.js';
import { SpeakerIcon } from './SpeakerIcon.jsx';

const ASK = {
  read: 'Quel son ?', find: 'Quel kana ?', listen: 'Qu’as-tu entendu ?',
  wordRead: 'Comment ça se lit ?', meaning: 'Que veut dire ce mot ?', build: 'Écris ce mot',
  family: 'Quelle famille ?', flash: 'Vite, que veut dire ce mot ?', wordHear: 'Écoute. Que veut dire ce mot ?', wordFind: 'Quel est ce mot ?'
};

const WRITTEN = ['find', 'listen', 'build', 'wordFind'];
const isHeard = card => ['listen', 'wordHear'].includes(card.kind);

const firstState = session => ({
  cards: session.cards || [], index: 0, scan: session.scan || null,
  answered: 0, right: 0, combo: 0, best: 0, points: 0, wrong: 0,
  learned: [], lit: [], missed: [], missions: []
});

export function Play({ store, commit, session, onEnd }) {
  const { kind, game } = session;
  const isArcade = kind === 'arcade';
  const isScan = kind === 'scan';
  const [run, setRun] = useState(() => {
    const state = firstState(session);
    if (isArcade) state.cards = [arcadeCard(game, store, null)];
    if (isScan) state.cards = [scanCard(session.scan)];
    return state;
  });
  const [status, setStatus] = useState('ask');
  const [picked, setPicked] = useState(null);
  const [built, setBuilt] = useState([]);
  const [gone, setGone] = useState(false);
  const [clock, setClock] = useState(game?.clock || cardSeconds(game || {}, 0));
  const ended = useRef(false);
  const card = run.cards[run.index];
  const subject = card.kana || card.word || card.phrase;
  const speak = useCallback(() => say(subject), [subject]);

  const end = useCallback(state => {
    if (ended.current) return;
    ended.current = true;
    hush();
    onEnd(state);
  }, [onEnd]);

  const upcoming = run.cards[run.index + 1];
  useEffect(() => {
    if (run.index === 0) prepare(subject);
    if (upcoming) prepare(upcoming.kana || upcoming.word || upcoming.phrase);
  }, [run.index, Boolean(upcoming)]);
  useEffect(() => {
    if (status !== 'ask') return;
    if (isArcade || isScan) prepare(subject);
    if (isHeard(card) || (store.sound && ['intro', 'draw', 'build', 'show', 'wordShow'].includes(card.kind))) speak();
  }, [run.index]);

  function answer(choice, forced) {
    if (status !== 'ask') return;
    const ok = forced ?? choice === card.answer;
    const combo = ok ? run.combo + 1 : 0;
    const earned = ok && !isScan ? pointsFor(run.combo) : 0;
    const now = Date.now();
    let events = { learned: 0, lit: 0 };
    let missions = [];
    if (!isScan) {
      commit(previous => {
        const graded = applyAnswer(previous, card, ok, now, { gentle: isArcade });
        events = graded.events;
        const progressed = progressMissions({ ...graded.store, points: graded.store.points + earned }, { ...events, combo });
        missions = progressed.done;
        return touchDay(progressed.store, now);
      });
    }
    if (store.effects) (ok ? effects.right(combo) : effects.wrong());
    if (store.sound && !isHeard(card)) speak();

    setPicked(choice);
    setStatus(ok ? 'right' : 'wrong');
    if (game?.clock) setClock(t => Math.max(0, t + (ok ? game.bonus : -game.malus)));
    setRun(r => ({
      ...r,
      answered: r.answered + 1, right: r.right + (ok ? 1 : 0), wrong: r.wrong + (ok ? 0 : 1),
      combo, best: Math.max(r.best, combo), points: r.points + earned,
      learned: events.learned ? [...r.learned, card.kana] : r.learned,
      lit: events.lit ? [...r.lit, card.word] : r.lit,
      missed: ok || r.missed.some(m => m.id === subject.id) ? r.missed : [...r.missed, subject],
      missions: [...r.missions, ...missions],
      cards: ok || isArcade || isScan ? r.cards : requeue(r.cards, r.index, store)
    }));
  }

  function next() {
    if (ended.current) return;
    if (card.kind === 'intro') commit(s => introduce(s, card.kana.id, Date.now()));
    if (card.kind === 'show') commit(s => introducePhrase(s, card.id, Date.now()));
    if (isArcade && ((game.lives && run.wrong >= game.lives) || (game.clock && clock <= 0))) { end(run); return; }
    let state = run;
    if (isArcade) state = { ...run, cards: [...run.cards, arcadeCard(game, store, subject.id)] };
    if (isScan) {
      const scan = answerScan(run.scan, status === 'right');
      if (!scan.unitId) { end({ ...run, scan }); return; }
      state = { ...run, scan, cards: [...run.cards, scanCard(scan)] };
    }
    if (run.index + 1 >= state.cards.length) {
      if (kind !== 'free') { end(run); return; }
      state = { ...run, cards: [...run.cards, ...freeCards(store, session.unitIds, units, session.mode)] };
    }
    setRun({ ...state, index: state.index + 1 });
    setStatus('ask');
    setPicked(null);
    setBuilt([]);
    setGone(false);
    if (game?.perCard) setClock(cardSeconds(game, state.answered));
  }

  useEffect(() => {
    if (card.kind !== 'flash') return undefined;
    const timer = setTimeout(() => setGone(true), isArcade ? flashTime(0, run.index) : card.flashMs);
    return () => clearTimeout(timer);
  }, [run.index]);

  const isFragile = Boolean(card.kana) && levelOf(store, card.kana.id) <= KNOWN_LEVEL;
  const reveal = status === 'ask' ? null : revealTime(card, status, { isArcade, isScan, isFragile });
  const revealedAt = useRef(0);
  useEffect(() => {
    if (!reveal) return undefined;
    revealedAt.current = performance.now();
    const timer = setTimeout(next, reveal);
    return () => clearTimeout(timer);
  }, [status, run.index]);
  function skip(event) {
    if (!reveal || event.target.closest('button') || performance.now() - revealedAt.current < SKIP_GUARD_MS) return;
    next();
  }

  const timed = Boolean(game?.clock || game?.perCard);
  useEffect(() => {
    if (!timed || status !== 'ask') return undefined;
    let last = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const spent = (now - last) / 1000;
      last = now;
      setClock(t => Math.max(0, t - spent));
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [timed, status, run.index]);
  useEffect(() => {
    if (!timed || clock > 0 || status !== 'ask') return;
    if (game.clock) end(run);
    else answer(null, false);
  }, [clock, status]);

  const tray = useRef([]);
  tray.current = built;
  function place(char, slot) {
    if (status !== 'ask' || tray.current.some(b => b.slot === slot) || tray.current.length >= card.word.tokens.length) return;
    const chosen = [...tray.current, { char, slot }];
    tray.current = chosen;
    setBuilt(chosen);
    if (chosen.length === card.word.tokens.length) {
      const text = chosen.map(c => c.char).join('');
      answer(text, text === card.answer);
    }
  }

  const isFlashing = card.kind === 'flash' && !gone;
  useEffect(() => {
    const onKey = event => {
      if (event.repeat) return;
      if (event.key === 'Enter' && (['intro', 'show', 'wordShow'].includes(card.kind) || status === 'wrong')) { event.preventDefault(); next(); }
      const choice = card.choices[Number(event.key) - 1];
      if (choice && card.kind !== 'build' && !(isFlashing && status === 'ask')) answer(choice);
      if (choice && card.kind === 'build' && !built.some(b => b.slot === Number(event.key) - 1)) place(choice, Number(event.key) - 1);
      if (event.key === 'Backspace' && card.kind === 'build' && status === 'ask') setBuilt(b => b.slice(0, -1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const combo = card.kind === 'intro' && card.kana.group === 'combo' ? comboParts(card.kana) : null;
  const answeredWell = status === 'right';
  const face = card.kind === 'find' ? card.kana.romaji : subject.char;
  const marks = useMemo(() => [...new Set((card.word?.tokens || []).map(t => t.mark).filter(Boolean))], [card]);
  const script = subject.script;
  const size = [...face].length;
  const faceSize = card.kind === 'find' ? 'latin' : size > 6 ? 'xs' : size > 4 ? 'sm' : size > 2 ? 'md' : size > 1 ? 'lg' : 'xl';
  const panelFont = game?.signFont ? { fontFamily: `'${signFont(`${card.id}${run.index}`)}'` } : undefined;
  const secret = status === 'ask' && (isHeard(card) || (card.kind === 'flash' && gone));
  const mult = multiplier(run.combo);

  return <section className={`play play-${kind} is-${status}`} data-kind={card.kind} data-answer-id={card.id} onClick={skip}>
    <div className="play-top">
      <button className="round-btn" onClick={() => end(run)} aria-label="Arrêter">✕</button>
      {timed
        ? <div className="fuse" role="timer" aria-label={`${Math.ceil(clock)} secondes`}><i style={{ width: `${Math.min(100, clock / (game.clock || cardSeconds(game, run.answered)) * 100)}%` }} /></div>
        : isScan || kind === 'free' || isArcade
          ? <div className="count">{run.index + 1}</div>
          : <div className="lamps" aria-label={`Carte ${run.index + 1} sur ${run.cards.length}`}>{run.cards.map((_, i) => <i key={i} className={i < run.index || (i === run.index && answeredWell) ? 'on' : i === run.index ? 'here' : ''} />)}</div>}
      {game?.lives ? <div className="lives" aria-label={`${game.lives - run.wrong} erreurs permises`}>{Array.from({ length: game.lives }, (_, i) => <i key={i} className={i < game.lives - run.wrong ? 'on' : ''} />)}</div> : null}
      <button className="round-btn" onClick={() => commit(s => ({ ...s, sound: !s.sound }))} aria-pressed={store.sound}
        aria-label={store.sound ? 'Couper la voix' : 'Activer la voix'}><SpeakerIcon on={store.sound} /></button>
    </div>

    {!isScan && <div className="score" aria-live="off">
      <b>{run.points} W</b>
      {run.combo >= 3 && <span key={run.combo} className={`combo x${mult}`}>{run.combo} d’affilée{mult > 1 ? `, ×${mult}` : ''}</span>}
    </div>}
    {isScan && <p className="scan-note">Réponds vite. Si tu hésites, passe.</p>}

    {card.kind === 'intro' && <div className="intro">
      <p className="ask">{combo ? 'Nouvelle combinaison' : 'Nouveau kana'}</p>
      <button className={`lightbox on of-${script}`} onClick={speak}><span className={`face ${combo ? 'lg' : 'xl'}`} lang="ja">{card.kana.char}</span><Family script={script} /></button>
      {combo && <div className="combo-sum" lang="ja">
        <button onClick={() => say(combo.big)}><b>{combo.big.char}</b><span>{combo.big.romaji}</span></button><i>+</i>
        <button onClick={() => say(combo.full)}><b>{combo.small}</b><span>{combo.full.romaji}</span></button><i>=</i>
        <button onClick={speak}><b>{card.kana.char}</b><span>{card.kana.romaji}</span></button>
      </div>}
      <p className="intro-sound">{card.kana.romaji}</p>
      <p className="intro-tip">{mnemonicOf(card.kana)}</p>
      <p className={`twin of-${script === 'hiragana' ? 'katakana' : 'hiragana'}`}>Même son en {script === 'hiragana' ? 'katakana' : 'hiragana'} : <b lang="ja">{card.kana.pair}</b></p>
      <button className="primary wide" onClick={next}>C’est vu</button>
    </div>}

    {card.kind === 'draw' && <DrawChallenge key={run.index} kana={card.kana} answered={status !== 'ask'}
      allowEither={store.script === 'both'} onListen={speak} onGrade={ok => answer(null, ok)} />}

    {card.kind === 'show' && <ShowCard card={card} store={store} onSpeak={speak} onNext={next} />}
    {card.kind === 'gap' && <QuizCard card={card} store={store} status={status} picked={picked} onSpeak={speak} onAnswer={answer} />}

    {card.kind === 'wordShow' && <div className="intro">
      <p className="ask">Nouveau mot</p>
      <button className={`lightbox on of-${script}`} onClick={speak} aria-label="Écouter"><span className={`face ${faceSize}`} lang="ja">{card.word.char}</span><Family script={script} /></button>
      <p className="intro-sound word">{card.word.romaji}</p>
      <p className="phrase-fr">{card.word.fr}</p>
      {card.word.kanji && <p className="intro-tip why">Dans la rue, on l’écrit souvent <b lang="ja">{card.word.kanji}</b>.</p>}
      <button className="primary wide" onClick={next}>C’est vu</button>
    </div>}

    {!['intro', 'draw', 'show', 'gap', 'wordShow'].includes(card.kind) && <>
      <p className="ask">{ASK[card.kind]}</p>
      {card.kind === 'build'
        ? <div className="build">
          <button className={`build-meaning ${status}`} onClick={speak}>{card.word.fr}</button>
          {status === 'wrong' && <p className="slots-title">Ta réponse</p>}
          <div className="slots yours">{card.word.tokens.map((t, i) => <button key={i} className={`${built[i] ? 'full' : ''} ${status === 'wrong' ? built[i]?.char === t.char ? 'fit' : 'miss' : ''} of-${script}`} lang="ja"
            onClick={() => status === 'ask' && setBuilt(b => b.slice(0, i))} aria-label={built[i] ? `Retirer ${built[i].char}` : 'Case vide'}>{built[i]?.char}</button>)}</div>
          {status === 'wrong' && <>
            <p className="slots-title">Il fallait</p>
            <div className="slots expected" lang="ja">{card.word.tokens.map((t, i) => <span key={i} className={`of-${script}`}>{t.char}</span>)}</div>
          </>}
        </div>
        : card.kind === 'wordFind' ? <p className="build-meaning solo">{card.word.fr}</p>
        : <button className={`lightbox ${answeredWell ? 'on' : ''} ${status === 'wrong' ? 'off' : ''} ${card.kind === 'family' && status === 'ask' ? '' : `of-${script}`}`} onClick={() => card.kind !== 'family' && !(card.kind === 'flash' && status === 'ask') && speak()} aria-label="Écouter">
          <span className={`face ${secret ? 'latin' : faceSize}`} style={panelFont} lang={card.kind === 'find' ? undefined : 'ja'}>{secret ? '？' : face}</span>
          {(card.kind !== 'family' || status !== 'ask') && <Family script={script} />}
        </button>}
      <div className={`choices of-${card.kind} ${isFlashing && status === 'ask' ? 'waiting' : ''}`}>
        {card.choices.map((c, i) => {
          const used = card.kind === 'build' && built.some(b => b.slot === i);
          const verdict = status === 'ask' || card.kind === 'build' ? '' : c === card.answer ? 'right' : c === picked ? 'wrong' : 'faded';
          const tile = WRITTEN.includes(card.kind) ? script : card.kind === 'family' ? c : '';
          return <button key={`${run.index}-${i}`} className={`${verdict} ${tile ? `tile of-${tile}` : ''}`} disabled={used || status !== 'ask'} lang={WRITTEN.includes(card.kind) ? 'ja' : undefined}
            onClick={() => (card.kind === 'build' ? place(c, i) : answer(c))}>{FAMILIES[c] || c}</button>;
        })}
      </div>
      {isScan && status === 'ask' && <button className="plain wide" onClick={() => answer(null, false)}>Je ne sais pas</button>}
    </>}

    <div className={`verdict ${status}`} role="status">
      {status !== 'ask' && card.why && <p className="why">{card.why}</p>}
      {status !== 'ask' && !isScan && <>
        {!card.phrase && <p>{card.word
          ? <><b lang="ja">{card.word.char}</b> {card.word.romaji}{card.kind !== 'wordRead' || !isArcade ? <> : {card.word.fr}</> : null}</>
          : <><b lang="ja">{card.kana.char}</b> {card.kana.romaji}</>}</p>}
        {!isArcade && card.kana && (status === 'wrong' || (isFragile && card.kana.group === 'combo')) && <small>{mnemonicOf(card.kana)}</small>}
        {!isArcade && marks.map(m => <small key={m}>{markHints[m]}</small>)}
        {status === 'wrong' && !isArcade && card.word && <button className="link" onClick={() => spell(card.word)}>Écouter syllabe par syllabe</button>}
        {status === 'wrong' && !isArcade && <button className="primary" onClick={next}>Continuer</button>}
      </>}
    </div>
  </section>;
}
