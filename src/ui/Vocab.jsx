import React, { useState } from 'react';
import { RECENT } from '../conf.js';
import { say } from '../core/audio.js';
import { missingKana, readableWords } from '../core/progress.js';
import { buildVocab, currentTheme, spammableWords, themeState, vocabSpam, wordLevel, wordsToDrill } from '../core/vocab.js';
import { themes } from '../data/themes.js';
import { Lesson } from './Lesson.jsx';
import { SpamBlocks } from './SpamBlocks.jsx';
import { plural } from './signs.js';

export function Vocab({ store, commit, onPlay }) {
  const [open, setOpen] = useState(null);
  const here = currentTheme(store);
  const readable = readableWords(store).length;
  const drilled = wordsToDrill(store, null);
  const picks = store.picks.words || [RECENT];
  const play = (themeId, options) => onPlay({ kind: 'vocab', themeId, cards: buildVocab(store, themeId, Date.now(), Math.random, options) });
  const detail = drilled.length ? drilled.map(w => w.char).join(', ')
    : here ? here.name : readable ? 'Tu as vu tous les mots que tu sais lire' : 'Tes premiers mots arrivent avec les voyelles';

  return <div className="page">
    <h1>Mots</h1>
    <Lesson title={here ? 'Continuer' : readable ? 'Tout réviser' : 'Apprends d’abord quelques kana'} detail={detail} disabled={!readable}
      isDrill={drilled.length > 0} onPlay={() => play(null)} onSkip={here ? () => play(null, { force: true }) : null} />
    <SpamBlocks unit="mots" selected={picks} onSelect={ids => commit(s => ({ ...s, picks: { ...s.picks, words: ids } }))}
      recent={spammableWords(store, [RECENT]).length} count={spammableWords(store, picks).length}
      blocks={themes.map(t => ({ id: t.id, label: t.name, sample: t.jp, size: spammableWords(store, [t.id]).length }))}
      onSpam={() => onPlay(vocabSpam(store, picks))} />
    <h2>Tous les thèmes</h2>
    <p className="lead">Seuls les mots que tu sais déjà lire te sont demandés.</p>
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
  </div>;
}
