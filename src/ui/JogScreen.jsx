import React, { useEffect, useState } from 'react';
import { FAMILIES } from '../conf.js';
import { hush, prepare, say } from '../core/audio.js';
import { mixWithMusic } from '../core/audioContext.js';
import { jogDeck, jogLetters, jogLines, jogPieces, jogStep } from '../core/jog.js';
import { keepScreenOn } from '../core/wakeLock.js';

export function JogScreen({ session, onEnd }) {
  const { pool, seconds, voice } = session;
  const [run, setRun] = useState(() => ({ deck: jogDeck(pool), index: 0, solved: false, turn: 0 }));
  const [paused, setPaused] = useState(false);
  const [awake, setAwake] = useState(true);
  const item = run.deck[run.index];

  useEffect(() => mixWithMusic(), []);
  useEffect(() => keepScreenOn(setAwake), []);
  useEffect(() => hush, []);
  useEffect(() => {
    const onHide = () => { if (document.visibilityState === 'hidden') setPaused(true); };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);
  useEffect(() => {
    if (paused) { hush(); return undefined; }
    if (voice) (run.solved ? say : prepare)(item);
    const timer = setTimeout(() => setRun(r => jogStep(r, pool)), seconds * 1000);
    return () => clearTimeout(timer);
  }, [run.turn, paused]);

  return <section className={`jog of-${item.script} ${paused ? 'is-paused' : ''} ${run.solved ? 'is-solved' : ''} ${item.chunks ? 'is-phrase' : ''}`} data-item={item.id} onClick={() => setPaused(p => !p)}>
    <button className="round-btn" onClick={event => { event.stopPropagation(); onEnd(); }} aria-label="Arrêter">✕</button>
    <div className="jog-card" style={{ '--letters': jogLetters(item), '--lines': jogLines(item) }}>
      <p className="jog-face" lang="ja">{jogPieces(item).map((piece, i) => <span key={i}>{piece}</span>)}</p>
      <div className="jog-answer" aria-hidden={!run.solved}>
        <p className="jog-sound">{item.romaji}</p>
        {item.fr && <p className="jog-fr">{item.fr}</p>}
      </div>
    </div>
    <p className="jog-note" role="status">{paused ? 'En pause. Touche pour reprendre.' : awake ? 'Touche l’écran pour faire une pause.' : 'Ton écran peut s’éteindre : règle le verrouillage automatique sur « Jamais » le temps de la course.'}</p>
    <div className="jog-time" aria-hidden="true"><i key={`${run.turn}${paused}`} style={{ animationDuration: `${seconds}s` }} /></div>
    <p className="jog-family">{FAMILIES[item.script]}</p>
  </section>;
}
