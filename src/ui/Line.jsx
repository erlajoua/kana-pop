import React, { useState } from 'react';
import { FREE_MODES, SCRIPTS } from '../conf.js';
import { units, unitsForScript } from '../data/kana.js';
import { currentUnit, markUnitsKnown, unitState } from '../core/progress.js';
import { freeCards } from '../core/wave.js';
import { plural } from './signs.js';

export function Line({ store, commit, onPlay, onScan }) {
  const [selected, setSelected] = useState([]);
  const [mode, setMode] = useState('quiz');
  const here = currentUnit(store);
  const toggle = id => setSelected(s => (s.includes(id) ? s.filter(x => x !== id) : [...s, id]));
  const cards = selected.length ? freeCards(store, selected, units, mode) : [];

  return <div className={`page ${selected.length ? 'with-tray' : ''}`}>
    <h1>La ligne</h1>
    <div className="segmented" role="group" aria-label="Alphabet à apprendre">
      {SCRIPTS.map(s => <button key={s.id} className={`of-${s.id}`} aria-pressed={store.script === s.id} onClick={() => { commit({ script: s.id }); setSelected([]); }}>
        <b lang="ja">{s.sample}</b>{s.name}</button>)}
    </div>
    <p className="lead">Choisis une ou plusieurs stations pour t’entraîner dessus, ou <button className="link" onClick={onScan}>refais le test éclair</button>.</p>
    <ol className="line">
      {unitsForScript(store.script).map(u => {
        const { known, total, done } = unitState(store, u);
        return <li key={u.id} className={`line-${u.script} ${done ? 'done' : ''} ${here?.id === u.id ? 'here' : ''}`}>
          <button aria-pressed={selected.includes(u.id)} onClick={() => toggle(u.id)}>
            <i aria-hidden="true" />
            <span className="stop-kana" lang="ja">{u.kana.slice(0, 5).map(k => k.char).join(' ')}{u.kana.length > 5 ? ' …' : ''}</span>
            <span className="stop-count">{here?.id === u.id ? 'Tu es ici. ' : ''}{done ? 'Acquis' : `${known} sur ${total}`}</span>
          </button>
        </li>;
      })}
    </ol>
    {selected.length > 0 && <div className="tray">
      <div className="segmented small" role="group" aria-label="Type d’exercice">
        {FREE_MODES.map(m => <button key={m.id} aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>{m.name}</button>)}
      </div>
      <button className="primary wide" disabled={!cards.length} onClick={() => onPlay({ kind: 'free', cards, unitIds: selected, mode })}>
        {cards.length ? `S’entraîner sur ${plural(selected.length, 'station')}` : 'Aucun mot avec ces seules stations'}</button>
      <div className="tray-links">
        {selected.length === 1 && <button className="link" onClick={() => { commit({ target: selected[0] }); setSelected([]); }}>Continuer à partir d’ici</button>}
        <button className="link" onClick={() => { commit(s => markUnitsKnown(s, selected, Date.now())); setSelected([]); }}>Je connais déjà</button>
      </div>
    </div>}
  </div>;
}
