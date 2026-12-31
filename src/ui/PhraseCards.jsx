import React from 'react';
import { chapterById } from '../data/phrases.js';
import { Phrase } from './Phrase.jsx';
import { SpeakerIcon } from './SpeakerIcon.jsx';

const ASK = {
  meaning: 'Que veut dire cette phrase ?', listen: 'Écoute. Que veut dire cette phrase ?', gap: 'Quel petit mot manque ?'
};

export function ShowCard({ card, store, onSpeak, onNext }) {
  const { phrase } = card;
  return <div className="intro">
    <p className="ask">Nouvelle phrase</p>
    <button className="phrase-box on" onClick={onSpeak} aria-label="Écouter">
      <Phrase phrase={phrase} store={store} full glossed focus={chapterById.get(phrase.chapterId).focus} /></button>
    <p className="phrase-fr">{phrase.fr}</p>
    {phrase.why && <p className="intro-tip why">{phrase.why}</p>}
    <button className="primary wide" onClick={onNext}>C’est vu</button>
  </div>;
}

export function QuizCard({ card, store, status, picked, onSpeak, onAnswer }) {
  const { kind, phrase, gap, answer, choices } = card;
  const done = status !== 'ask';
  const isGap = kind === 'gap';
  return <>
    <p className="ask">{ASK[kind]}</p>
    {isGap && <p className="phrase-fr">{phrase.fr}</p>}
    <button className={`phrase-box ${status === 'right' ? 'on' : ''}`} onClick={() => (!isGap || done) && onSpeak()} aria-label="Écouter">
      {kind === 'listen' && !done
        ? <SpeakerIcon on />
        : <Phrase phrase={phrase} store={store} gap={gap} filled={done} full={done} glossed={done} />}
    </button>
    <div className={`choices of-${isGap ? 'find' : 'meaning'} ${isGap ? '' : 'long'}`}>
      {choices.map(c => <button key={c} disabled={done} lang={isGap ? 'ja' : undefined} onClick={() => onAnswer(c)}
        className={!done ? '' : c === answer ? 'right' : c === picked ? 'wrong' : 'faded'}>{c}</button>)}
    </div>
  </>;
}
