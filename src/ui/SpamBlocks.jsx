import React from 'react';
import { DRILL, RECENT } from '../conf.js';

export function SpamBlocks({ blocks, recent, unit, selected, onSelect, count, onSpam }) {
  const open = [{ id: RECENT, label: 'Derniers appris', sample: 'いま', size: recent }, ...blocks].filter(b => b.size);
  const toggle = id => onSelect(selected.includes(id) ? selected.filter(b => b !== id) : [...selected, id]);
  const isAll = open.every(b => selected.includes(b.id));
  const isReady = count >= DRILL.minSpam;

  return <section className="spam">
    <h2>Blocs à spammer</h2>
    {!open.length && <p className="lead">Fais une première leçon : ce que tu apprends arrive ici, prêt à spammer.</p>}
    {open.length > 0 && <>
      <button className="primary wide" disabled={!isReady} onClick={onSpam}>
        {isReady ? 'Spammer la sélection ∞' : count ? 'Ajoute un bloc' : 'Choisis au moins un bloc'}
        {isReady && <small>{count} {unit}</small>}</button>
      <div className="blocks">
        {open.map(b => <button key={b.id} className="of-hiragana" aria-pressed={selected.includes(b.id)} onClick={() => toggle(b.id)}>
          <b>{b.label}</b><span lang="ja">{b.sample}</span><small>{b.size}</small></button>)}
        <button className="all" onClick={() => onSelect(isAll ? [] : open.map(b => b.id))}><b>{isAll ? 'Tout enlever' : 'Tout prendre'}</b></button>
      </div>
    </>}
  </section>;
}
