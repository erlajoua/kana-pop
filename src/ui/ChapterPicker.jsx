import React from 'react';
import { chapterState } from '../core/talk.js';
import { allChapters } from '../data/phrases.js';

export function ChapterPicker({ store, selected, onSelect }) {
  const toggle = id => onSelect(selected.includes(id) ? selected.filter(c => c !== id) : [...selected, id]);
  const all = selected.length === allChapters.length;
  return <div className="blocks">
    {allChapters.map(c => {
      const { seen, total } = chapterState(store, c);
      return <button key={c.id} className="of-hiragana" aria-pressed={selected.includes(c.id)} onClick={() => toggle(c.id)}>
        <b>{c.name}</b><span lang="ja">{c.jp}</span><small>{seen} sur {total}</small>
      </button>;
    })}
    <button className="all" onClick={() => onSelect(all ? [] : allChapters.map(c => c.id))}><b>{all ? 'Tout enlever' : 'Tout prendre'}</b></button>
  </div>;
}
