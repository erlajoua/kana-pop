import React, { useState } from 'react';
import { FAMILIES, VOICE_CREDIT } from '../conf.js';
import { unitsForScript } from '../data/kana.js';
import { finds } from '../data/finds.js';
import { knownWords, levelOf } from '../core/progress.js';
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
      {u.kana.map(k => <button key={k.id} data-level={levelOf(store, k.id)} onClick={() => say(k)}><b lang="ja">{k.char}</b><span>{k.romaji}</span></button>)}
    </div>)}
  </>;
}

const syncText = state => {
  if (!state) return 'Synchronisation en cours…';
  const time = new Date(state.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return state.ok ? `Synchronisée à ${time}. Ton tel et ton Mac avancent ensemble.` : 'Pas de réseau : tout est gardé ici et partira dès que possible.';
};

function Settings({ store, commit, syncState }) {
  const toggles = [
    ['sound', 'Son', 'Coupé : ni voix ni effets, et aucune question d’écoute.'],
    ['effects', 'Effets sonores', 'Les notes montent quand tu enchaînes.'],
    ['draw', 'Écriture dans les sessions', 'Ajoute des kana à dessiner au doigt.']
  ];
  return <div className="settings">
    {toggles.map(([key, name, help]) => <label key={key} className="toggle"><span><b>{name}</b><small>{help}</small></span>
      <input type="checkbox" checked={store[key]} onChange={e => commit({ [key]: e.target.checked })} /></label>)}
    <p className="sync" role="status"><b>Progression partagée</b><small>{syncText(syncState)}</small></p>
    <p className="credits">Voix : {VOICE_CREDIT}.<br />Version {version}. {plural(store.days, 'jour')} de jeu.</p>
  </div>;
}

export function Notebook({ store, commit, syncState }) {
  const [tab, setTab] = useState('kana');
  const known = knownWords(store);
  return <div className="page">
    <h1>Carnet</h1>
    <div className="tabs" role="tablist">{TABS.map(([id, name]) => <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{name}</button>)}</div>
    {tab === 'kana' && <KanaTable store={store} />}
    {tab === 'words' && (known.length
      ? <ul className="word-list">{known.map(w => <li key={w.id} className={`of-${w.script}`}><button onClick={() => say(w)}><b lang="ja">{w.char}</b><span>{w.romaji}</span><em>{w.fr}</em></button></li>)}</ul>
      : <p className="empty">Aucun mot pour l’instant. Les premiers arrivent dès les voyelles, dans l’onglet Mots.</p>)}
    {tab === 'finds' && <>
      <p className="lead">{store.finds.length} sur {finds.length}. Elles tombent au hasard en fin de session.</p>
      {finds.map(f => (store.finds.includes(f.id)
        ? <article key={f.id} className="find"><button lang="ja" onClick={() => say(f)}>{f.char}</button><div><h2>{f.title}</h2><p>{f.text}</p></div></article>
        : null))}
      {store.finds.length < finds.length && <p className="empty">Encore {finds.length - store.finds.length} à découvrir.</p>}
    </>}
    {tab === 'settings' && <Settings store={store} commit={commit} syncState={syncState} />}
  </div>;
}
