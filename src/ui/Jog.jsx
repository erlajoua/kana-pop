import React, { useEffect } from 'react';
import { JOG } from '../conf.js';
import { mixWithMusic } from '../core/audioContext.js';
import { jogPool, jogSeconds, jogSettings } from '../core/jog.js';
import { BlockPicker } from './BlockPicker.jsx';
import { ChapterPicker } from './ChapterPicker.jsx';

export function Jog({ store, commit, onPlay }) {
  const settings = jogSettings(store);
  const { blocks, chapters, show, pace, voice } = settings;
  const save = change => commit(s => ({ ...s, jog: { ...s.jog, ...change } }));
  const pool = jogPool(store);
  const isPhrases = show === 'phrases';
  const missing = isPhrases ? 'Choisis au moins un chapitre' : blocks.length ? 'Ajoute un bloc pour avoir des mots' : 'Choisis au moins un bloc';
  useEffect(() => mixWithMusic(), []);

  return <div className="page">
    <h1>Course</h1>
    <p className="lead">Cours et devine dans ta tête : le japonais s’affiche seul, puis la réponse arrive. Rien à toucher.</p>
    <button className="primary wide start" disabled={!pool.length} onClick={() => onPlay({ kind: 'jog', pool, seconds: jogSeconds(settings), voice })}>
      {pool.length ? 'Lancer le défilé' : missing}</button>
    <div className="segmented small" role="group" aria-label="Ce qui défile">
      {JOG.shows.map(m => <button key={m.id} aria-pressed={show === m.id} onClick={() => save({ show: m.id })}>{m.name}</button>)}
    </div>
    <div className="segmented small" role="group" aria-label="Temps pour deviner, puis pour lire la réponse">
      {JOG.shows.find(m => m.id === show).seconds.map((n, i) => <button key={n} aria-pressed={pace === i} onClick={() => save({ pace: i })}>{n} s + {n} s</button>)}
    </div>
    <label className="toggle"><span>Dire la réponse<small>{store.sound ? 'Coupe le mode silencieux de l’iPhone pour l’entendre.' : 'Mode muet : la réponse s’affiche sans être dite.'}</small></span>
      <input type="checkbox" checked={voice && store.sound} disabled={!store.sound} onChange={e => save({ voice: e.target.checked })} /></label>
    {isPhrases
      ? <ChapterPicker store={store} selected={chapters} onSelect={list => save({ chapters: list })} />
      : <BlockPicker store={store} commit={commit} selected={blocks} onSelect={list => save({ blocks: list })} />}
  </div>;
}
