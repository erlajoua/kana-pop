import React from 'react';
import { needsReading } from '../core/phraseCards.js';

export function Phrase({ phrase, store, gap, filled, full, glossed, focus = [] }) {
  return <span className="phrase" lang="ja">
    {phrase.chunks.map((c, i) => <span key={i} className={`chunk of-${c.script} ${c.particle ? 'particle' : ''} ${i === gap ? 'hole' : ''} ${focus.includes(c.char) ? 'focus' : ''}`}>
      <b>{i === gap && !filled ? '？' : c.char}</b>
      {(full || (needsReading(store, c) && (i !== gap || filled))) && <i lang="ja-Latn">{c.romaji}</i>}
      {glossed && <small lang="fr">{c.gloss}</small>}
    </span>)}
  </span>;
}
