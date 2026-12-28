import React, { useState } from 'react';
import { FAMILIES, VOICES, VOICE_CREDIT, VOICE_MIX, VOICE_SAMPLE } from '../conf.js';
import { unitsForScript } from '../data/kana.js';
import { wordById } from '../data/words.js';
import { finds } from '../data/finds.js';
import { levelOf, litWords } from '../core/progress.js';
import { say } from '../core/audio.js';
import { plural } from './signs.js';

const TABS = [['kana', 'Kana'], ['words', 'Mots'], ['finds', 'Trouvailles'], ['settings', 'Réglages']];
const version = (import.meta.env.VITE_COMMIT_REF || 'dev').slice(0, 7);

function KanaTable({ store }) {
  const [script, setScript] = useState(store.script === 'katakana' ? 'katakana' : 'hiragana');
  return <>
    <div className="segmented small" role="group" aria-label="Alphabet">
      {['hiragana', 'katakana'].map(s => <button key={s} aria-pressed={script === s} className={`of-${s}`} onClick={() => setScript(s)}>{FAMILIES[s]}</button>)}
    </div>
    <p className="lead">Plus la case est lumineuse, mieux tu connais le kana. Touche pour écouter.</p>
    {unitsForScript(script).map(u => <div key={u.id} className={`kana-row n${u.kana.length} of-${u.script}`}>
      {u.kana.map(k => <button key={k.id} data-level={levelOf(store, k.id)} onClick={() => say(k, store.voice)}><b lang="ja">{k.char}</b><span>{k.romaji}</span></button>)}
    </div>)}
  </>;
}

function Settings({ store, commit }) {
  const chooseVoice = voice => { commit({ voice }); say(wordById.get(VOICE_SAMPLE), voice); };
  const toggles = [
    ['sound', 'Voix automatique', 'Prononce chaque kana et chaque mot.'],
    ['effects', 'Effets sonores', 'Les notes montent quand tu enchaînes.'],
    ['draw', 'Écriture dans les sessions', 'Ajoute des kana à dessiner au doigt.']
  ];
  return <div className="settings">
    <h2>Voix</h2>
    <div className="voices">
      <button aria-pressed={store.voice === VOICE_MIX} onClick={() => chooseVoice(VOICE_MIX)}><b>Toutes</b><span>Elles alternent</span></button>
      {VOICES.map(v => <button key={v.id} aria-pressed={store.voice === v.id} onClick={() => chooseVoice(v.id)}><b>{v.name}</b><span>{v.mood}</span></button>)}
    </div>
    {toggles.map(([key, name, help]) => <label key={key} className="toggle"><span><b>{name}</b><small>{help}</small></span>
      <input type="checkbox" checked={store[key]} onChange={e => commit({ [key]: e.target.checked })} /></label>)}
    <p className="credits">Voix : {VOICE_CREDIT}.<br />Version {version}. {plural(store.days, 'jour')} de jeu.</p>
  </div>;
}

export function Notebook({ store, commit, onPickWord }) {
  const [tab, setTab] = useState('kana');
  const lit = litWords(store);
  return <div className="page">
    <h1>Carnet</h1>
    <div className="tabs" role="tablist">{TABS.map(([id, name]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{name}</button>)}</div>
    {tab === 'kana' && <KanaTable store={store} />}
    {tab === 'words' && (lit.length
      ? <ul className="word-list">{lit.map(w => <li key={w.id} className={`of-${w.script}`}><button onClick={() => onPickWord(w)}><b lang="ja">{w.char}</b><span>{w.romaji}</span><em>{w.fr}</em></button></li>)}</ul>
      : <p className="empty">Aucun mot pour l’instant. Les premiers arrivent dès les voyelles : lance une session depuis la rue.</p>)}
    {tab === 'finds' && <>
      <p className="lead">{store.finds.length} sur {finds.length}. Elles tombent au hasard en fin de session.</p>
      {finds.map(f => (store.finds.includes(f.id)
        ? <article key={f.id} className="find"><button lang="ja" onClick={() => say(f, store.voice)}>{f.char}</button><div><h2>{f.title}</h2><p>{f.text}</p></div></article>
        : null))}
      {store.finds.length < finds.length && <p className="empty">Encore {finds.length - store.finds.length} à découvrir.</p>}
    </>}
    {tab === 'settings' && <Settings store={store} commit={commit} />}
  </div>;
}
