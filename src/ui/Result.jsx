import React, { useEffect } from 'react';
import { effects } from '../core/effects.js';
import { say } from '../core/audio.js';
import { MISSION_REWARD, PRAISE } from '../conf.js';
import { missionLabel } from '../core/missions.js';
import { pick } from '../core/random.js';
import { formatPoints, plural } from './signs.js';
import { Sign } from './Sign.jsx';

const titleOf = ({ session, run, record }) => {
  if (session.kind === 'arcade') return record ? 'Record battu' : `${formatPoints(run.points)} points`;
  if (run.lit.length) return `${plural(run.lit.length, 'enseigne')} de plus dans la rue`;
  if (run.learned.length) return `${run.learned.map(k => k.char).join(' ')} : c’est acquis`;
  if (run.answered && run.right === run.answered) return 'Aucune erreur';
  return `${run.right} sur ${run.answered}`;
};

export function Result({ store, result, onAgain, onHome, onNext }) {
  const { session, run, record, best, find } = result;
  const isArcade = session.kind === 'arcade';

  useEffect(() => {
    if (store.effects) {
      if (run.lit.length) run.lit.forEach((_, i) => effects.light(i));
      else effects.win();
    }
    const line = record ? PRAISE.record : isArcade && !run.right ? PRAISE.retry : pick(PRAISE.win);
    const timer = store.sound ? setTimeout(() => say(line, store.voice), 500) : null;
    return () => clearTimeout(timer);
  }, []);

  return <section className="result">
    <h1>{titleOf(result)}</h1>
    {isArcade && <p className="result-sub">{record ? `${formatPoints(run.points)} points à ${session.game.name}` : `Ton record : ${formatPoints(best)}`}</p>}

    {run.lit.length > 0 && <div className="result-signs">
      {run.lit.map((w, i) => <figure key={w.id}><Sign word={w} lit loose delay={i * 180} onClick={() => say(w, store.voice)} /><figcaption>{w.fr}</figcaption></figure>)}
    </div>}

    <dl className="tally">
      <div><dt>Bonnes réponses</dt><dd>{run.right} sur {run.answered}</dd></div>
      <div><dt>Plus longue série</dt><dd>{run.best}</dd></div>
      <div><dt>Watts gagnés</dt><dd>{formatPoints(run.points)}</dd></div>
    </dl>

    {run.missions.map(m => <p key={m.id} className="mission-done">Mission réussie : {missionLabel(m).toLowerCase()}. <b>+{MISSION_REWARD} W</b></p>)}

    {find && <article className="find">
      <button lang="ja" onClick={() => say(find, store.voice)}>{find.char}</button>
      <div><h2>{find.title}</h2><p>{find.text}</p></div>
    </article>}

    {run.missed.length > 0 && <div className="missed"><h2>À revoir</h2>
      <ul>{run.missed.slice(0, 8).map(m => <li key={m.id}><button onClick={() => say(m, store.voice)}><b lang="ja">{m.char}</b><span>{m.romaji}</span></button></li>)}</ul>
    </div>}

    <div className="result-actions">
      <button className="primary wide" autoFocus onClick={isArcade || session.kind === 'free' ? onAgain : onNext}>
        {isArcade ? 'Rejouer' : session.kind === 'free' ? 'Continuer l’entraînement' : 'Session suivante'}
      </button>
      <button className="plain wide" onClick={onHome}>Retour à la rue</button>
    </div>
  </section>;
}
