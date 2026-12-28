import React from 'react';
import { isKnown, isSeen, neighbours } from '../core/progress.js';

export function StationSign({ unit, store, onKana }) {
  const { previous, next } = neighbours(unit);
  return <div className={`station line-${unit.script}`}>
    <div className={`station-kana ${unit.kana.length > 6 ? 'dense' : ''}`}>
      {unit.kana.map(k => <button key={k.id} onClick={() => onKana(k)}
        className={isKnown(store, k.id) ? 'known' : isSeen(store, k.id) ? 'seen' : ''}>
        <b lang="ja">{k.char}</b><span>{k.romaji}</span>
      </button>)}
    </div>
    <div className="station-band" aria-hidden="true">
      <span lang="ja">{previous ? previous.kana[0].char : ''}</span>
      <i />
      <span lang="ja">{next ? next.kana[0].char : ''}</span>
    </div>
  </div>;
}
