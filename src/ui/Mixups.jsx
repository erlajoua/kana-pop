import React from 'react';
import { MIXUP } from '../conf.js';
import { duelSpam, kanaMixups } from '../core/mixups.js';

export function Mixups({ store, onPlay }) {
  const pairs = kanaMixups(store).slice(0, MIXUP.spamDuels);
  if (!pairs.length) return null;
  return <section className="mixups">
    <h2>Tes sosies</h2>
    <p>Tu les as confondus. Ils reviennent côte à côte jusqu’à ce que ça rentre.</p>
    <ul lang="ja">{pairs.map(([a, b]) => <li key={`${a.id}${b.id}`}><b className={`of-${a.script}`}>{a.char}</b><b className={`of-${b.script}`}>{b.char}</b></li>)}</ul>
    <button className="primary wide" onClick={() => onPlay(duelSpam(store))}>Spammer mes sosies ∞</button>
  </section>;
}
