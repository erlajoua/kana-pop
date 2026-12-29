import React, { useEffect, useState } from 'react';
import { FAMILIES } from '../conf.js';
import { hush, prepare, say } from '../core/audio.js';
import { mixWithMusic } from '../core/audioContext.js';
import { jogDeck, jogLetters } from '../core/jog.js';
import { keepScreenOn } from '../core/wakeLock.js';

export function JogScreen({ session, onEnd }) {
  const { pool, seconds, voice } = session;
  const [run, setRun] = useState(() => ({ deck: jogDeck(pool), index: 0, turn: 0 }));
  const [paused, setPaused] = useState(false);
  const [awake, setAwake] = useState(true);
  const item = run.deck[run.index];

  useEffect(() => mixWithMusic(), []);
  useEffect(() => keepScreenOn(setAwake), []);
  useEffect(() => hush, []);
  useEffect(() => {
    if (paused) { hush(); return undefined; }
    if (voice) { say(item); prepare(run.deck[run.index + 1]); }
    const timer = setTimeout(() => setRun(r => {
      const last = r.index + 1 >= r.deck.length;
      return { deck: last ? jogDeck(pool, r.deck[r.index]) : r.deck, index: last ? 0 : r.index + 1, turn: r.turn + 1 };
    }), seconds * 1000);
    return () => clearTimeout(timer);
  }, [run.turn, paused]);

  return <section className={`jog of-${item.script} ${paused ? 'is-paused' : ''}`} data-item={item.id} onClick={() => setPaused(p => !p)}>
    <button className="round-btn" onClick={event => { event.stopPropagation(); onEnd(); }} aria-label="Arrêter">✕</button>
    <div className="jog-card" key={run.turn} style={{ '--letters': jogLetters(item.char) }}>
      <p className="jog-face" lang="ja">{item.char}</p>
      <p className="jog-sound">{item.romaji}</p>
      {item.fr && <p className="jog-fr">{item.fr}</p>}
    </div>
    <p className="jog-note" role="status">{paused ? 'En pause. Touche pour reprendre.' : awake ? 'Touche l’écran pour faire une pause.' : 'Ton écran peut s’éteindre : règle le verrouillage automatique sur « Jamais » le temps de la course.'}</p>
    <div className="jog-time" aria-hidden="true"><i key={`${run.turn}${paused}`} style={{ animationDuration: `${seconds}s` }} /></div>
    <p className="jog-family">{FAMILIES[item.script]}</p>
  </section>;
}
