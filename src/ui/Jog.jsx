import React, { useEffect } from 'react';
import { JOG } from '../conf.js';
import { mixWithMusic } from '../core/audioContext.js';
import { jogPool, jogSettings } from '../core/jog.js';
import { BlockPicker } from './BlockPicker.jsx';

export function Jog({ store, commit, onPlay }) {
  const { blocks, show, seconds, voice } = jogSettings(store);
  const save = change => commit(s => ({ ...s, jog: { ...jogSettings(s), ...change } }));
  const pool = jogPool(store);
  useEffect(() => mixWithMusic(), []);

  return <div className="page">
    <h1>Course</h1>
    <p className="lead">Cours et regarde : tout défile en très gros, sans rien toucher.</p>
    <button className="primary wide start" disabled={!pool.length} onClick={() => onPlay({ kind: 'jog', pool, seconds, voice })}>
      {pool.length ? 'Lancer le défilé' : blocks.length ? 'Ajoute un bloc pour avoir des mots' : 'Choisis au moins un bloc'}</button>
    <div className="segmented small" role="group" aria-label="Ce qui défile">
      {JOG.shows.map(m => <button key={m.id} aria-pressed={show === m.id} onClick={() => save({ show: m.id })}>{m.name}</button>)}
    </div>
    <div className="segmented small" role="group" aria-label="Durée de chaque carte">
      {JOG.speeds.map(n => <button key={n} aria-pressed={seconds === n} onClick={() => save({ seconds: n })}>{n} s</button>)}
    </div>
    <label className="toggle"><span>Dire chaque son<small>Coupe le mode silencieux de l’iPhone pour l’entendre.</small></span>
      <input type="checkbox" checked={voice} onChange={e => save({ voice: e.target.checked })} /></label>
    <BlockPicker store={store} commit={commit} selected={blocks} onSelect={list => save({ blocks: list })} />
  </div>;
}
