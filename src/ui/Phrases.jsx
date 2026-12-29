import React, { useState } from 'react';
import { say } from '../core/audio.js';
import { buildTalk, chapterState, currentChapter } from '../core/talk.js';
import { chapters } from '../data/phrases.js';
import { Phrase } from './Phrase.jsx';

export function Phrases({ store, onPlay }) {
  const here = currentChapter(store);
  const [open, setOpen] = useState(null);
  const play = chapterId => onPlay({ kind: 'phrases', chapterId, cards: buildTalk(store, chapterId, Date.now()) });
  const started = Object.keys(store.phrases).length > 0;

  return <div className="page">
    <h1>Phrases</h1>
    <p className="lead">Tu peux avancer ici en même temps que les kana. Ceux que tu n’as pas encore appris ont leur lecture écrite dessous.</p>
    <button className="primary wide start" onClick={() => play(null)}>
      {here ? started ? 'Continuer' : 'Apprendre mes premières phrases' : 'Tout réviser'}
      <small>{here ? here.name : 'Tu as vu toutes les phrases'}</small>
    </button>
    <ol className="chapters">
      {chapters.map((c, i) => {
        const { seen, known, total } = chapterState(store, c);
        const isOpen = open === c.id;
        return <li key={c.id} className={here?.id === c.id ? 'here' : ''}>
          <button className={`cabinet tint-${i % 7}`} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : c.id)}>
            <span className="cabinet-sign" lang="ja" aria-hidden="true">{c.jp}</span>
            <span className="cabinet-text"><b>{i + 1}. {c.name}</b>
              <span>{!seen ? `${total} phrases` : known === total ? 'Acquis' : `${seen} vues sur ${total}, ${known} acquises`}</span></span>
          </button>
          {isOpen && <div className="chapter-open">
            <p>{c.rule}</p>
            <button className="primary wide" onClick={() => play(c.id)}>{seen === total ? 'Réviser ce chapitre' : 'Travailler ce chapitre'}</button>
            <ul>{c.phrases.map(p => <li key={p.id}><button onClick={() => say(p)}><Phrase phrase={p} store={store} full /><span>{p.fr}</span></button></li>)}</ul>
          </div>}
        </li>;
      })}
    </ol>
  </div>;
}
