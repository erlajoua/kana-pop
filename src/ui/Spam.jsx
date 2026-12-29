import React from 'react';
import { FREE_MODES } from '../conf.js';
import { blocks, unitsOfBlock, units } from '../data/kana.js';
import { freeCards } from '../core/wave.js';
import { BlockPicker } from './BlockPicker.jsx';

export function Spam({ store, commit, onPlay }) {
  const { blocks: selected, mode } = store.spam;
  const save = change => commit(s => ({ ...s, spam: { ...s.spam, ...change } }));
  const unitIds = blocks.filter(b => selected.includes(b.id)).flatMap(b => unitsOfBlock(b, store.script)).map(u => u.id);
  const play = () => onPlay({ kind: 'free', cards: freeCards(store, unitIds, units, mode), unitIds, mode });
  const hasCards = unitIds.length > 0 && freeCards(store, unitIds, units, mode).length > 0;

  return <section className="spam">
    <h2>Spammer des blocs</h2>
    <BlockPicker store={store} commit={commit} selected={selected} onSelect={list => save({ blocks: list })} />
    <div className="segmented small" role="group" aria-label="Exercice à spammer">
      {FREE_MODES.map(m => <button key={m.id} aria-pressed={mode === m.id} onClick={() => save({ mode: m.id })}>{m.name}</button>)}
    </div>
    <button className="primary wide" disabled={!hasCards} onClick={play}>
      {hasCards ? 'Spammer la sélection ∞' : unitIds.length ? 'Ajoute un bloc pour avoir des mots' : 'Choisis au moins un bloc'}</button>
  </section>;
}
