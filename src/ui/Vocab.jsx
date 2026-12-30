import React, { useState } from 'react';
import { ARCADE } from '../conf.js';
import { isArcadeOpen } from '../core/arcade.js';
import { say } from '../core/audio.js';
import { missingKana, readableWords } from '../core/progress.js';
import { buildVocab, currentTheme, themeState, wordLevel } from '../core/vocab.js';
import { themes } from '../data/themes.js';
import { plural } from './signs.js';

const FLASH_GAME = ARCADE.find(g => g.id === 'flash');

export function Vocab({ store, onPlay }) {
  const [open, setOpen] = useState(null);
  const here = currentTheme(store);
  const readable = readableWords(store).length;
  const flashable = isArcadeOpen(FLASH_GAME, store);
  const play = themeId => onPlay({ kind: 'vocab', themeId, cards: buildVocab(store, themeId, Date.now()) });

  return <>
    <p className="lead">Reconnais les mots d’un coup d’œil, sans les déchiffrer. Seuls ceux que tu sais déjà lire te sont demandés.</p>
    <button className="primary wide start" disabled={!readable} onClick={() => play(null)}>
      {here ? 'Continuer' : readable ? 'Tout réviser' : 'Apprends d’abord quelques kana'}
      <small>{here ? here.name : readable ? 'Tu as vu tous les mots que tu sais lire' : 'Tes premiers mots arrivent avec les voyelles'}</small>
    </button>
    <div className="pair one"><button disabled={!flashable} onClick={() => onPlay({ kind: 'arcade', game: FLASH_GAME })}>
      <b>{FLASH_GAME.name}</b><span>{flashable ? 'Le mot apparaît, puis disparaît. De plus en plus vite.' : `Il te faut ${FLASH_GAME.needsWords} mots lisibles`}</span></button></div>
    <ol className="chapters">
      {themes.map((t, i) => {
        const { all, readable: list, known, total } = themeState(store, t);
        if (!total) return null;
        const isOpen = open === t.id;
        return <li key={t.id} className={here?.id === t.id ? 'here' : ''}>
          <button className={`cabinet tint-${i % 7}`} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : t.id)}>
            <span className="cabinet-sign" lang="ja" aria-hidden="true">{t.jp}</span>
            <span className="cabinet-text"><b>{t.name}</b>
              <span>{known === total ? 'Acquis' : list.length ? `${plural(known, 'mot acquis', 'mots acquis')}, ${plural(list.length, 'lisible')} sur ${total}` : 'Il te manque encore des kana'}</span></span>
          </button>
          {isOpen && <div className="chapter-open">
            <button className="primary wide" disabled={!list.length} onClick={() => play(t.id)}>{list.length ? 'Travailler ce thème' : 'Pas encore de mot lisible'}</button>
            <ul className="theme-words">{all.map(w => {
              const missing = missingKana(store, w);
              return <li key={w.id} className={`of-${w.script} ${missing.length ? 'later' : ''}`} data-level={wordLevel(store, w.id)}><button onClick={() => say(w)}>
                <b lang="ja">{w.char}</b><span>{w.romaji}</span><em>{w.fr}</em>
                {missing.length > 0 && <small>Il te manque <span lang="ja">{missing.map(k => k.char).join(' ')}</span></small>}</button></li>;
            })}</ul>
          </div>}
        </li>;
      })}
    </ol>
  </>;
}
