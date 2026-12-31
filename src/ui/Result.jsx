import React, { useEffect } from 'react';
import { TABS } from '../conf.js';
import { effects } from '../core/effects.js';
import { say } from '../core/audio.js';

const titleOf = run => {
  if (run.learned.length) return `${run.learned.map(k => k.char).join(' ')} : c’est acquis`;
  if (run.right === run.answered) return 'Aucune erreur';
  return `${run.right} sur ${run.answered}`;
};

export function Result({ store, result, onAgain, onHome, onNext, onSpam }) {
  const { session, run, find } = result;
  const isLesson = ['phrases', 'vocab'].includes(session.kind);
  useEffect(() => { if (store.effects) effects.win(); }, []);

  return <section className="result">
    <h1>{titleOf(run)}</h1>
    <dl className="tally">
      <div><dt>Bonnes réponses</dt><dd>{run.right} sur {run.answered}</dd></div>
      <div><dt>Plus longue série</dt><dd>{run.best}</dd></div>
    </dl>

    {find && <article className="find">
      <button lang="ja" onClick={() => say(find)}>{find.char}</button>
      <div><h2>{find.title}</h2><p>{find.text}</p></div>
    </article>}

    {run.missed.length > 0 && <div className="missed"><h2>À revoir</h2>
      <ul>{run.missed.slice(0, 8).map(m => <li key={m.id} className={`of-${m.script}`}><button onClick={() => say(m)}><b lang="ja">{m.char}</b><span>{m.romaji}</span></button></li>)}</ul>
    </div>}

    <div className="result-actions">
      <button className="primary wide" autoFocus onClick={session.more ? onAgain : onNext}>{session.more ? 'Continuer à spammer ∞' : 'Session suivante'}</button>
      {isLesson && !session.more && <button className="plain wide" onClick={onSpam}>Spammer mes derniers appris ∞</button>}
      {session.more && <button className="plain wide" onClick={onNext}>Reprendre la leçon</button>}
      <button className="plain wide" onClick={onHome}>Retour à {TABS.find(t => t.id === session.from).name}</button>
    </div>
  </section>;
}
