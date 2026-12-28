import React, { useEffect, useMemo, useRef } from 'react';
import { unitsForScript } from '../data/kana.js';
import { wordsOfUnit } from '../data/words.js';
import { isLit, isReadable, unitState } from '../core/progress.js';
import { Sign } from './Sign.jsx';

const EDGE = 16;
const PEEK_PREVIOUS = 150;

export function Street({ store, unit, onPick }) {
  const track = useRef(null);
  const line = unitsForScript(unit.script);
  const visible = useMemo(() => line.slice(0, unit.index + 2), [unit.id]);

  useEffect(() => {
    const block = track.current?.querySelector(`[data-unit="${unit.id}"]`);
    if (block) track.current.scrollLeft = block.offsetLeft - (unit.index ? PEEK_PREVIOUS : EDGE);
  }, [unit.id]);

  return <div className="street" ref={track} tabIndex={0} aria-label="La rue et ses enseignes">
    {visible.map(u => {
      const list = wordsOfUnit(u.id);
      const lit = list.filter(w => isLit(store, w.id)).length;
      const ahead = u.index > unit.index && !unitState(store, u).seen;
      return <section key={u.id} data-unit={u.id} className={`block ${ahead ? 'ahead' : ''}`}>
        <div className="facade">
          {list.map(w => <Sign key={w.id} word={w} lit={isLit(store, w.id)} ready={isReadable(store, w)} onClick={() => onPick(w)} />)}
        </div>
        <p className="kerb"><b lang="ja">{u.kana[0].char}</b> {lit} sur {list.length} allumées</p>
      </section>;
    })}
  </div>;
}
