import React from 'react';
import { FREE_MODES, SCRIPTS } from '../conf.js';
import { blocks, unitsOfBlock, units } from '../data/kana.js';
import { isKnown } from '../core/progress.js';
import { freeCards } from '../core/wave.js';

export function Spam({ store, commit, onPlay }) {
  const { blocks: selected, mode } = store.spam;
  const save = change => commit(s => ({ ...s, spam: { ...s.spam, ...change } }));
  const toggle = id => save({ blocks: selected.includes(id) ? selected.filter(b => b !== id) : [...selected, id] });
  const unitIds = blocks.filter(b => selected.includes(b.id)).flatMap(b => unitsOfBlock(b, store.script)).map(u => u.id);
  const play = () => onPlay({ kind: 'free', cards: freeCards(store, unitIds, units, mode), unitIds, mode });
  const hasCards = unitIds.length > 0 && freeCards(store, unitIds, units, mode).length > 0;

  return <section className="spam">
    <h2>Spammer des blocs</h2>
    <div className="segmented small" role="group" aria-label="Alphabet à spammer">
      {SCRIPTS.map(s => <button key={s.id} className={`of-${s.id}`} aria-pressed={store.script === s.id} onClick={() => commit({ script: s.id })}>{s.name}</button>)}
    </div>
    <div className="blocks">
      {blocks.map(b => {
        const list = unitsOfBlock(b, store.script).flatMap(u => u.kana);
        const known = list.filter(k => isKnown(store, k.id)).length;
        return <button key={b.id} className={`of-${store.script}`} aria-pressed={selected.includes(b.id)} onClick={() => toggle(b.id)}>
          <b>{b.label}</b><span lang="ja">{b.sample[store.script === 'katakana' ? 1 : 0]}</span><small>{known} sur {list.length}</small>
        </button>;
      })}
      <button className="all" onClick={() => save({ blocks: selected.length === blocks.length ? [] : blocks.map(b => b.id) })}>
        <b>{selected.length === blocks.length ? 'Tout enlever' : 'Tout prendre'}</b></button>
    </div>
    <div className="segmented small" role="group" aria-label="Exercice à spammer">
      {FREE_MODES.map(m => <button key={m.id} aria-pressed={mode === m.id} onClick={() => save({ mode: m.id })}>{m.name}</button>)}
    </div>
    <button className="primary wide" disabled={!hasCards} onClick={play}>
      {hasCards ? 'Spammer la sélection ∞' : unitIds.length ? 'Ajoute un bloc pour avoir des mots' : 'Choisis au moins un bloc'}</button>
  </section>;
}
