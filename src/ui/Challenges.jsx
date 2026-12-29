import React from 'react';
import { ARCADE } from '../conf.js';
import { isArcadeOpen } from '../core/arcade.js';
import { formatPoints } from './signs.js';
import { Missions } from './Home.jsx';

export function Challenges({ store, onPlay }) {
  return <div className="page">
    <h1>Défis</h1>
    <p className="lead">Autant de parties que tu veux. Une erreur ici ne fait jamais reculer ta progression.</p>
    <div className="arcade">
      {ARCADE.map((game, i) => {
        const open = isArcadeOpen(game, store);
        return <button key={game.id} className={`cabinet tint-${i}`} disabled={!open} onClick={() => onPlay({ kind: 'arcade', game })}>
          <span className="cabinet-sign" lang="ja" aria-hidden="true">{game.jp}</span>
          <span className="cabinet-text"><b>{game.name}</b><span>{open ? game.rule : game.needsPhrases ? `Il te faut ${game.needsPhrases} phrases vues pour jouer.` : `Il te faut ${game.needsWords} mots lisibles pour jouer.`}</span>
            {store.records[game.id] ? <em>Record : {formatPoints(store.records[game.id])}</em> : null}</span>
        </button>;
      })}
    </div>
    <h2>Missions en cours</h2>
    <Missions store={store} />
  </div>;
}
