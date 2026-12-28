import React, { useEffect, useRef } from 'react';
import { isLit, missingKana } from '../core/progress.js';
import { say, spell } from '../core/audio.js';
import { Family } from './Family.jsx';
import { Sign } from './Sign.jsx';

export function WordSheet({ word, store, onClose }) {
  const dialog = useRef(null);
  const lit = isLit(store, word.id);
  const missing = missingKana(store, word);
  useEffect(() => {
    dialog.current.showModal();
    if (lit) say(word, store.voice);
  }, []);
  return <dialog ref={dialog} className="sheet" onClose={onClose} onClick={e => e.target === dialog.current && dialog.current.close()}>
    <div>
      <Sign word={word} lit={lit} ready={!missing.length} loose onClick={() => lit && say(word, store.voice)} />
      <Family script={word.script} />
      {lit
        ? <><h2>{word.fr}</h2><p>{word.romaji}{word.kanji ? <>. Dans la rue, on l’écrit souvent <b lang="ja">{word.kanji}</b>.</> : '.'}</p></>
        : missing.length
          ? <><h2>Encore illisible</h2><p>Il te manque <b lang="ja">{missing.map(k => k.char).join(' ')}</b>.</p></>
          : <><h2>Tu peux déjà la lire</h2><p>Elle s’allumera dans une prochaine session.</p></>}
      {lit && <button className="link" onClick={() => spell(word, store.voice)}>Écouter syllabe par syllabe</button>}
      <button className="plain wide" onClick={() => dialog.current.close()}>Fermer</button>
    </div>
  </dialog>;
}
