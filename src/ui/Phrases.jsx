import React, { useState } from 'react';
import { RECENT, TALK } from '../conf.js';
import { say } from '../core/audio.js';
import { buildMix, canMix } from '../core/phraseCards.js';
import { buildTalk, chaptersOf, chapterState, currentChapter, phrasesToDrill, spammablePhrases, talkSpam } from '../core/talk.js';
import { Lesson } from './Lesson.jsx';
import { Phrase } from './Phrase.jsx';
import { SpamBlocks } from './SpamBlocks.jsx';

const TITLE = { phrases: 'Phrases', particles: 'Particules' };
const LEAD = {
  phrases: 'Tu peux avancer ici en même temps que les kana. Ceux que tu n’as pas encore appris ont leur lecture écrite dessous.',
  particles: 'Les petits mots collés après un nom : ils disent qui, quoi, où, avec quoi. Une leçon par particule.'
};
const FIRST = { phrases: 'Apprendre mes premières phrases', particles: 'Apprendre ma première particule' };
const ALL_SEEN = { phrases: 'Tu as vu toutes les phrases', particles: 'Tu as vu toutes les particules' };

export function Phrases({ course, store, commit, onPlay }) {
  const [open, setOpen] = useState(null);
  const list = chaptersOf(course);
  const here = currentChapter(store, course);
  const isParticles = course === 'particles';
  const drilled = phrasesToDrill(store, course);
  const picks = store.picks[course] || [RECENT];
  const mixable = canMix(store);
  const play = (chapterId, options) => onPlay({ kind: 'phrases', course, chapterId, cards: buildTalk(store, chapterId, Date.now(), Math.random, course, options) });
  const started = list.some(c => chapterState(store, c).seen);
  const detail = drilled.length
    ? `Tes ${drilled.length} dernières phrases, avant d’en voir d’autres`
    : here ? isParticles ? `${here.jp} : ${here.name}` : here.name : ALL_SEEN[course];

  return <div className="page">
    <h1>{TITLE[course]}</h1>
    <Lesson title={here ? started ? 'Continuer' : FIRST[course] : 'Tout réviser'} detail={detail} isDrill={drilled.length > 0}
      onPlay={() => play(null)} onSkip={here ? () => play(null, { force: true }) : null} />
    <SpamBlocks unit="phrases" selected={picks} onSelect={ids => commit(s => ({ ...s, picks: { ...s.picks, [course]: ids } }))}
      recent={spammablePhrases(store, course, [RECENT]).length} count={spammablePhrases(store, course, picks).length}
      blocks={list.map(c => ({ id: c.id, label: c.name, sample: c.jp, size: chapterState(store, c).seen }))}
      onSpam={() => onPlay(talkSpam(store, course, picks))} />
    {isParticles && <div className="pair one"><button disabled={!mixable} onClick={() => onPlay({ kind: 'phrases', course, mix: true, cards: buildMix(store) })}>
      <b>Mélanger les particules</b><span>{mixable ? 'Trouve la bonne à chaque phrase' : `Après ${TALK.mixFrom} phrases vues`}</span></button></div>}
    <h2>{isParticles ? 'Toutes les leçons' : 'Tous les chapitres'}</h2>
    <p className="lead">{LEAD[course]}</p>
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
  </div>;
}
