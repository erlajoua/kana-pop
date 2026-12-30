import React, { useState } from 'react';
import { COURSES, TALK } from '../conf.js';
import { say } from '../core/audio.js';
import { buildMix, canMix } from '../core/phraseCards.js';
import { buildTalk, chaptersOf, chapterState, currentChapter } from '../core/talk.js';
import { Phrase } from './Phrase.jsx';
import { Vocab } from './Vocab.jsx';

const LEAD = {
  phrases: 'Tu peux avancer ici en même temps que les kana. Ceux que tu n’as pas encore appris ont leur lecture écrite dessous.',
  particles: 'Les petits mots collés après un nom : ils disent qui, quoi, où, avec quoi. Une leçon par particule.'
};
const FIRST = { phrases: 'Apprendre mes premières phrases', particles: 'Apprendre ma première particule' };
const ALL_SEEN = { phrases: 'Tu as vu toutes les phrases', particles: 'Tu as vu toutes les particules' };

function Chapters({ store, onPlay }) {
  const { course } = store;
  const list = chaptersOf(course);
  const here = currentChapter(store, course);
  const [open, setOpen] = useState(null);
  const isParticles = course === 'particles';
  const play = chapterId => onPlay({ kind: 'phrases', course, chapterId, cards: buildTalk(store, chapterId, Date.now(), Math.random, course) });
  const started = list.some(c => chapterState(store, c).seen);
  const mixable = canMix(store);

  return <>
    <p className="lead">{LEAD[course]}</p>
    <button className="primary wide start" onClick={() => play(null)}>
      {here ? started ? 'Continuer' : FIRST[course] : 'Tout réviser'}
      <small>{here ? isParticles ? `${here.jp} : ${here.name}` : here.name : ALL_SEEN[course]}</small>
    </button>
    {isParticles && <div className="pair one"><button disabled={!mixable} onClick={() => onPlay({ kind: 'phrases', course, mix: true, cards: buildMix(store) })}>
      <b>Mélanger les particules</b><span>{mixable ? 'Trouve la bonne à chaque phrase' : `Après ${TALK.mixFrom} phrases vues`}</span></button></div>}
    <ol className="chapters">
      {list.map((c, i) => {
        const { seen, known, total } = chapterState(store, c);
        const isOpen = open === c.id;
        return <li key={c.id} className={here?.id === c.id ? 'here' : ''}>
          <button className={`cabinet tint-${i % 7}`} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : c.id)}>
            <span className={`cabinet-sign ${c.jp.length === 1 ? 'short' : ''}`} lang="ja" aria-hidden="true">{c.jp}</span>
            <span className="cabinet-text"><b>{i + 1}. {c.name}</b>
              <span>{!seen ? `${total} phrases` : known === total ? 'Acquis' : `${seen} vues sur ${total}, ${known} acquises`}</span></span>
          </button>
          {isOpen && <div className="chapter-open">
            <p>{c.rule}</p>
            <button className="primary wide" onClick={() => play(c.id)}>{seen === total ? 'Réviser ce chapitre' : 'Travailler ce chapitre'}</button>
            <ul>{c.phrases.map(p => <li key={p.id}><button onClick={() => say(p)}><Phrase phrase={p} store={store} full focus={c.focus} /><span>{p.fr}</span>{p.why && <small>{p.why}</small>}</button></li>)}</ul>
          </div>}
        </li>;
      })}
    </ol>
  </>;
}

export function Phrases({ store, commit, onPlay }) {
  return <div className="page">
    <h1>Parler</h1>
    <div className="segmented small" role="group" aria-label="Ce que tu veux apprendre">
      {COURSES.map(c => <button key={c.id} aria-pressed={store.course === c.id} onClick={() => commit({ course: c.id })}>{c.name}</button>)}
    </div>
    {store.course === 'words' ? <Vocab store={store} onPlay={onPlay} /> : <Chapters key={store.course} store={store} onPlay={onPlay} />}
  </div>;
}
