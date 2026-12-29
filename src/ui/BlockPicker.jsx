import React from 'react';
import { SCRIPTS } from '../conf.js';
import { isKnown } from '../core/progress.js';
import { blocks, unitsOfBlock } from '../data/kana.js';

export function BlockPicker({ store, commit, selected, onSelect }) {
  const toggle = id => onSelect(selected.includes(id) ? selected.filter(b => b !== id) : [...selected, id]);
  const all = selected.length === blocks.length;
  return <>
    <div className="segmented small" role="group" aria-label="Alphabet">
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
      <button className="all" onClick={() => onSelect(all ? [] : blocks.map(b => b.id))}><b>{all ? 'Tout enlever' : 'Tout prendre'}</b></button>
    </div>
  </>;
}
