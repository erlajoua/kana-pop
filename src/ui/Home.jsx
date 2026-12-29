import React, { useMemo } from 'react';
import { MISSION_REWARD } from '../conf.js';
import { buildWave } from '../core/wave.js';
import { currentUnit, daysAway, fragileKana, dueKana, litWords, seenKana } from '../core/progress.js';
import { missionLabel } from '../core/missions.js';
import { unitsForScript } from '../data/kana.js';
import { words } from '../data/words.js';
import { say } from '../core/audio.js';
import { Spam } from './Spam.jsx';
import { Street } from './Street.jsx';
import { StationSign } from './StationSign.jsx';
import { formatPoints, plural } from './signs.js';

const describe = (wave, away) => {
  if (wave.comeback) return `${plural(away, 'jour')} sans jouer : on réveille ce que tu sais, rien de nouveau.`;
  const parts = [];
  if (wave.fresh.length) parts.push(plural(wave.fresh.length, 'nouveau kana', 'nouveaux kana'));
  if (wave.newWords.length) parts.push(plural(wave.newWords.length, 'enseigne à allumer', 'enseignes à allumer'));
  if (wave.particle) parts.push(`la particule ${wave.particle.jp}`);
  if (wave.reviews.length) parts.push(`${wave.reviews.length} à revoir`);
  return parts.join(', ');
};

export function Missions({ store }) {
  return <ul className="missions">{store.missions.map(m => <li key={m.id}>
    <p>{missionLabel(m)}</p><span>{m.n} / {m.goal}</span>
    <i><b style={{ width: `${m.n / m.goal * 100}%` }} /></i>
  </li>)}</ul>;
}

export function Home({ store, commit, onPlay, onSurprise, onPickWord, goTo }) {
  const now = useMemo(() => Date.now(), [store]);
  const wave = useMemo(() => buildWave(store, now), [store.skills, store.words, store.script, store.target, store.draw]);
  const unit = currentUnit(store) || unitsForScript(store.script).at(-1);
  const toConsolidate = new Set([...fragileKana(store), ...dueKana(store, now)].map(k => k.id)).size;
  const lit = litWords(store).length;

  return <>
    <div className="scene">
      <header><p className="brand">Kana Pop</p><p className="meter"><b>{formatPoints(store.points)}</b> W</p></header>
      <Street store={store} unit={unit} onPick={onPickWord} />
    </div>
    <div className="platform">
      <StationSign unit={unit} store={store} onKana={k => say(k)} />
      <button className="primary wide start" onClick={() => onPlay({ kind: 'wave', cards: wave.cards })}>
        {wave.comeback ? 'Se remettre en route' : seenKana(store).length ? 'Continuer' : 'Allumer la première enseigne'}
        <small>{describe(wave, daysAway(store, now))}</small>
      </button>
      <div className="pair">
        <button onClick={() => onPlay({ kind: 'basics', cards: buildWave(store, Date.now(), Math.random, { basics: true }).cards })} disabled={!seenKana(store).length}>
          <b>Consolider</b><span>{!seenKana(store).length ? 'Après ta première session' : toConsolidate ? `${toConsolidate} kana à renforcer` : 'Tes bases tiennent bien'}</span>
        </button>
        <button onClick={onSurprise}><b>Défi surprise</b><span>Un jeu tiré au hasard</span></button>
      </div>
      <Spam store={store} commit={commit} onPlay={onPlay} />
      <section className="home-missions">
        <h2>Missions en cours</h2>
        <p>Une mission finie rapporte {MISSION_REWARD} W et une autre la remplace aussitôt.</p>
        <Missions store={store} />
      </section>
      <p className="street-total">{lit} enseignes allumées sur {words.length}. <button className="link" onClick={() => goTo('notebook')}>Voir mon carnet</button></p>
    </div>
  </>;
}
