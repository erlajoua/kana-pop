import React, { useCallback, useEffect, useRef, useState } from 'react';
import { REVEAL_MS, SKIP_GUARD_MS, WAVE } from '../conf.js';
import { multiplier } from '../core/arcade.js';
import { hush, prepare, say } from '../core/audio.js';
import { effects } from '../core/effects.js';
import { answerTalk, introducePhrase, isRight, needsReading, requeueTalk } from '../core/talk.js';
import { Phrase } from './Phrase.jsx';
import { SpeakerIcon } from './SpeakerIcon.jsx';

const ASK = {
  meaning: 'Que veut dire cette phrase ?', listen: 'Écoute. Que veut dire cette phrase ?',
  build: 'Remets la phrase dans l’ordre', gap: 'Quel petit mot manque ?'
};
const firstRun = cards => ({
  cards, index: 0, answered: 0, right: 0, wrong: 0, combo: 0, best: 0, points: 0,
  learned: [], lit: [], missed: [], missions: []
});

export function Talk({ store, commit, session, onEnd }) {
  const [run, setRun] = useState(() => firstRun(session.cards));
  const [status, setStatus] = useState('ask');
  const [picked, setPicked] = useState(null);
  const [built, setBuilt] = useState([]);
  const ended = useRef(false);
  const revealedAt = useRef(0);
  const card = run.cards[run.index];
  const { phrase, chapter } = card;
  const speak = () => { if (phrase) say(phrase); };

  const end = useCallback(state => {
    if (ended.current) return;
    ended.current = true;
    hush();
    onEnd(state);
  }, [onEnd]);

  useEffect(() => {
    prepare(run.cards[run.index + 1]?.phrase);
    if (card.kind === 'listen' || (store.sound && card.kind === 'show')) speak();
  }, [run.index]);

  function answer(choice) {
    if (status !== 'ask') return;
    const ok = isRight(card, choice);
    let result = { earned: 0, missions: [] };
    commit(previous => {
      result = answerTalk(previous, card, ok, run.combo, Date.now());
      return result.store;
    });
    if (store.effects) (ok ? effects.right(run.combo + 1) : effects.wrong());
    if (store.sound && card.kind !== 'listen') speak();
    const combo = ok ? run.combo + 1 : 0;
    setPicked(choice);
    setStatus(ok ? 'right' : 'wrong');
    setRun(r => ({
      ...r, combo, best: Math.max(r.best, combo), points: r.points + result.earned,
      answered: r.answered + 1, right: r.right + (ok ? 1 : 0), wrong: r.wrong + (ok ? 0 : 1),
      missed: ok || r.missed.some(m => m.id === phrase.id) ? r.missed : [...r.missed, phrase],
      missions: [...r.missions, ...result.missions],
      cards: ok ? r.cards : requeueTalk(r.cards, r.index, WAVE.maxRetries, WAVE.retryGap)
    }));
  }

  function next() {
    if (ended.current) return;
    if (card.kind === 'show') commit(s => introducePhrase(s, phrase.id, Date.now()));
    if (run.index + 1 >= run.cards.length) { end(run); return; }
    setRun({ ...run, index: run.index + 1 });
    setStatus('ask');
    setPicked(null);
    setBuilt([]);
  }

  useEffect(() => {
    if (status !== 'right') return undefined;
    revealedAt.current = performance.now();
    const timer = setTimeout(next, REVEAL_MS.phrase);
    return () => clearTimeout(timer);
  }, [status, run.index]);
  function skip(event) {
    if (status !== 'right' || event.target.closest('button') || performance.now() - revealedAt.current < SKIP_GUARD_MS) return;
    next();
  }

  function place(slot) {
    if (status !== 'ask' || built.includes(slot)) return;
    const chosen = [...built, slot];
    setBuilt(chosen);
    if (chosen.length === phrase.chunks.length) answer(chosen.map(i => card.choices[i].char));
  }

  const done = status !== 'ask';
  const isQuiz = ['meaning', 'listen', 'gap'].includes(card.kind);
  const mult = multiplier(run.combo);

  return <section className={`play talk is-${status}`} data-kind={card.kind} data-answer-id={card.id} onClick={skip}>
    <div className="play-top">
      <button className="round-btn" onClick={() => end(run)} aria-label="Arrêter">✕</button>
      <div className="lamps" aria-label={`Carte ${run.index + 1} sur ${run.cards.length}`}>
        {run.cards.map((_, i) => <i key={i} className={i < run.index || (i === run.index && status === 'right') ? 'on' : i === run.index ? 'here' : ''} />)}</div>
      <button className="round-btn" onClick={() => commit(s => ({ ...s, sound: !s.sound }))} aria-pressed={store.sound}
        aria-label={store.sound ? 'Couper la voix' : 'Activer la voix'}><SpeakerIcon on={store.sound} /></button>
    </div>
    <div className="score" aria-live="off"><b>{run.points} W</b>
      {run.combo >= 3 && <span key={run.combo} className={`combo x${mult}`}>{run.combo} d’affilée{mult > 1 ? `, ×${mult}` : ''}</span>}</div>

    {card.kind === 'rule' && <div className="intro rule">
      <p className="talk-sign" lang="ja">{chapter.jp}</p>
      <h1>{chapter.name}</h1>
      <p className="intro-tip">{chapter.rule}</p>
      <button className="primary wide" onClick={next}>C’est parti</button>
    </div>}

    {card.kind === 'show' && <div className="intro">
      <p className="ask">Nouvelle phrase</p>
      <button className="phrase-box on" onClick={speak} aria-label="Écouter"><Phrase phrase={phrase} store={store} full glossed /></button>
      <p className="phrase-fr">{phrase.fr}</p>
      <button className="primary wide" onClick={next}>C’est vu</button>
    </div>}

    {isQuiz && <>
      <p className="ask">{ASK[card.kind]}</p>
      {card.kind === 'gap' && <p className="phrase-fr">{phrase.fr}</p>}
      <button className={`phrase-box ${status === 'right' ? 'on' : ''}`} onClick={() => (card.kind !== 'gap' || done) && speak()} aria-label="Écouter">
        {card.kind === 'listen' && !done
          ? <SpeakerIcon on />
          : <Phrase phrase={phrase} store={store} gap={card.gap} filled={done} full={done} glossed={done} />}
      </button>
      <div className={`choices of-${card.kind === 'gap' ? 'find' : 'meaning'} ${card.kind === 'gap' ? '' : 'long'}`}>
        {card.choices.map(c => <button key={c} disabled={done} lang={card.kind === 'gap' ? 'ja' : undefined} onClick={() => answer(c)}
          className={!done ? '' : c === card.answer ? 'right' : c === picked ? 'wrong' : 'faded'}>{c}</button>)}
      </div>
    </>}

    {card.kind === 'build' && <>
      <p className="ask">{ASK.build}</p>
      <p className="phrase-fr">{phrase.fr}</p>
      <div className="phrase-line" lang="ja">{built.length
        ? built.map((slot, i) => <button key={slot} className="chunk-tile" disabled={done} onClick={() => setBuilt(b => b.slice(0, i))}
          aria-label={`Retirer ${card.choices[slot].char}`}>{card.choices[slot].char}</button>)
        : <span>Touche les mots dans l’ordre</span>}</div>
      {done
        ? <>{status === 'wrong' && <p className="slots-title">Il fallait</p>}
          <button className={`phrase-box ${status === 'right' ? 'on' : ''}`} onClick={speak} aria-label="Écouter"><Phrase phrase={phrase} store={store} full glossed /></button></>
        : <div className="chunk-choices" lang="ja">{card.choices.map((c, i) => <button key={i} className={`chunk-tile of-${c.script}`} disabled={built.includes(i)} onClick={() => place(i)}>
          {c.char}{needsReading(store, c) && <i lang="ja-Latn">{c.romaji}</i>}</button>)}</div>}
    </>}

    {!['rule', 'show'].includes(card.kind) && <div className={`verdict ${status}`} role="status">
      {done && card.kind === 'listen' && status === 'wrong' && <p>{phrase.fr}</p>}
      {status === 'wrong' && <button className="primary" onClick={next}>Continuer</button>}
    </div>}
  </section>;
}
