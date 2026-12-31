import React from 'react';
import { SCRIPTS } from '../conf.js';
import { seenKana } from '../core/progress.js';
import { wordById } from '../data/words.js';
import { Sign } from './Sign.jsx';

const SHOWCASE = ['w-ラーメン', 'w-すし', 'w-カラオケ', 'w-ねこ', 'w-おんせん'];

export function Welcome({ store, commit, onScan, onSkip }) {
  const back = store.returning;
  return <section className="welcome">
    <div className="showcase" aria-hidden="true">{SHOWCASE.map((id, i) => <Sign key={id} word={wordById.get(id)} delay={i * 220} />)}</div>
    <h1>{back ? 'Te revoilà.' : 'Apprends à lire et à parler japonais.'}</h1>
    <p>{back
      ? `Tes ${seenKana({ ...store, script: 'both' }).length} kana sont toujours là. Un test éclair vérifie ce qui est resté et te place au bon endroit, sans refaire les lignes une par une.`
      : 'Les kana, les mots, les phrases et les particules, chacun dans son onglet. Une leçon à continuer, des blocs à spammer.'}</p>
    <div className="segmented" role="group" aria-label="Alphabet à apprendre">
      {SCRIPTS.map(s => <button key={s.id} className={`of-${s.id}`} aria-pressed={store.script === s.id} onClick={() => commit({ script: s.id })}><b lang="ja">{s.sample}</b>{s.name}</button>)}
    </div>
    <button className="primary wide" onClick={back ? onScan : onSkip}>{back ? 'Faire le test éclair' : 'Je pars de zéro'}</button>
    <button className="plain wide" onClick={back ? onSkip : onScan}>{back ? 'Reprendre là où j’en étais' : 'Je connais déjà des kana'}</button>
  </section>;
}
