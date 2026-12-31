import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MIN_ANSWERS_FOR_RESULT, RECENT, TABS } from './conf.js';
import { unlockAudio } from './core/audioContext.js';
import { hush, preloadVoice } from './core/audio.js';
import { drawFind } from './core/finds.js';
import { buildMix } from './core/phraseCards.js';
import { applyScan, startScan } from './core/scan.js';
import { buildTalk, talkSpam } from './core/talk.js';
import { buildVocab, vocabSpam } from './core/vocab.js';
import { buildWave } from './core/wave.js';
import { Jog } from './ui/Jog.jsx';
import { JogScreen } from './ui/JogScreen.jsx';
import { Kana } from './ui/Kana.jsx';
import { Notebook } from './ui/Notebook.jsx';
import { Phrases } from './ui/Phrases.jsx';
import { Play } from './ui/Play.jsx';
import { Result } from './ui/Result.jsx';
import { SoundButton } from './ui/SoundButton.jsx';
import { Talk } from './ui/Talk.jsx';
import { Vocab } from './ui/Vocab.jsx';
import { Welcome } from './ui/Welcome.jsx';
import { useStore } from './ui/useStore.js';
import './styles.css';

const HOME = TABS[0].id;
const isTab = view => TABS.some(t => t.id === view);
const nextLesson = (store, { kind, course, chapterId, themeId, mix }) => {
  if (kind === 'phrases') return { kind, course, chapterId, mix, cards: mix ? buildMix(store) : buildTalk(store, chapterId, Date.now(), Math.random, course) };
  if (kind === 'vocab') return { kind, themeId, cards: buildVocab(store, themeId, Date.now()) };
  return { kind: 'wave', cards: buildWave(store, Date.now()).cards };
};

function App() {
  const [store, commit, syncState] = useStore();
  const [view, setView] = useState(store.welcomed ? HOME : 'welcome');
  const [session, setSession] = useState(null);
  const [result, setResult] = useState(null);

  useEffect(() => { preloadVoice(); }, []);
  useEffect(() => { if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js'); }, []);
  useEffect(() => { if (view === 'welcome' && store.welcomed) setView(HOME); }, [view, store.welcomed]);
  useEffect(() => { window.scrollTo(0, 0); }, [view, session?.key]);

  const play = next => { setSession({ ...next, from: isTab(view) ? view : session?.from || HOME, key: Date.now() }); setView('play'); };
  const goTo = useCallback(next => { hush(); setView(next); }, []);
  const scan = () => { commit({ welcomed: true }); play({ kind: 'scan', scan: startScan(store.script) }); };
  const again = () => {
    const cards = session.more(store);
    if (cards.length) play({ ...session, cards });
    else goTo(session.from);
  };
  const spam = () => play(session.kind === 'vocab' ? vocabSpam(store, [RECENT]) : talkSpam(store, session.course, [RECENT]));

  const finish = useCallback(run => {
    if (session.kind === 'scan') {
      commit(s => applyScan(s, run.scan, Date.now()));
      setView(session.from);
      return;
    }
    if (run.answered < MIN_ANSWERS_FOR_RESULT) { setView(session.from); return; }
    let find = null;
    commit(s => {
      const drawn = drawFind(s);
      find = drawn.find;
      return drawn.store;
    });
    setResult({ session, run, find });
    setView('result');
  }, [session]);

  const tab = { store, commit, onPlay: play };
  const Screen = { phrases: Talk, jog: JogScreen }[session?.kind] || Play;
  return <div className={`app view-${view}`}>
    {isTab(view) && <SoundButton store={store} commit={commit} labelled />}
    <main>
      {view === 'welcome' && <Welcome store={store} commit={commit} onScan={scan} onSkip={() => commit({ welcomed: true })} />}
      {view === 'kana' && <Kana {...tab} onScan={scan} />}
      {view === 'words' && <Vocab {...tab} />}
      {['phrases', 'particles'].includes(view) && <Phrases key={view} course={view} {...tab} />}
      {view === 'jog' && <Jog {...tab} />}
      {view === 'notebook' && <Notebook store={store} commit={commit} syncState={syncState} />}
      {view === 'play' && <Screen key={session.key} store={store} commit={commit} session={session} onEnd={session.kind === 'jog' ? () => goTo('jog') : finish} />}
      {view === 'result' && <Result key={session.key} store={store} result={result} onAgain={again} onNext={() => play(nextLesson(store, session))} onSpam={spam} onHome={() => goTo(session.from)} />}
    </main>
    {isTab(view) && <nav aria-label="Navigation">{TABS.map(({ id, name, glyph }) => <button key={id} aria-current={view === id ? 'page' : undefined} onClick={() => goTo(id)}>
      <b lang="ja" aria-hidden="true">{glyph}</b>{name}</button>)}</nav>}
  </div>;
}

unlockAudio();
createRoot(document.getElementById('root')).render(<App />);
