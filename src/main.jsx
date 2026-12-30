import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ARCADE, MIN_ANSWERS_FOR_RESULT } from './conf.js';
import { isArcadeOpen } from './core/arcade.js';
import { hush, preloadVoice } from './core/audio.js';
import { drawFind } from './core/finds.js';
import { progressMissions } from './core/missions.js';
import { pick } from './core/random.js';
import { applyScan, startScan } from './core/scan.js';
import { buildMix } from './core/phraseCards.js';
import { buildVocab } from './core/vocab.js';
import { buildTalk } from './core/talk.js';
import { buildWave, freeCards } from './core/wave.js';
import { units } from './data/kana.js';
import { Challenges } from './ui/Challenges.jsx';
import { Home } from './ui/Home.jsx';
import { Jog } from './ui/Jog.jsx';
import { JogScreen } from './ui/JogScreen.jsx';
import { Line } from './ui/Line.jsx';
import { Notebook } from './ui/Notebook.jsx';
import { Phrases } from './ui/Phrases.jsx';
import { Play } from './ui/Play.jsx';
import { Result } from './ui/Result.jsx';
import { Talk } from './ui/Talk.jsx';
import { Welcome } from './ui/Welcome.jsx';
import { WordSheet } from './ui/WordSheet.jsx';
import { unlockAudio } from './core/audioContext.js';
import { useStore } from './ui/useStore.js';
import './styles.css';

const NAV = [['home', 'Rue', 'まち'], ['phrases', 'Parler', 'はなす'], ['jog', 'Course', 'はしる'], ['challenges', 'Défis', 'ゲーム'], ['line', 'Ligne', 'えき'], ['notebook', 'Carnet', 'ノート']];

function App() {
  const [store, commit] = useStore();
  const [view, setView] = useState(store.welcomed ? 'home' : 'welcome');
  const [session, setSession] = useState(null);
  const [result, setResult] = useState(null);
  const [word, setWord] = useState(null);

  useEffect(() => { preloadVoice(); }, []);
  useEffect(() => { if (import.meta.env.PROD && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js'); }, []);
  useEffect(() => { window.scrollTo(0, 0); }, [view, session?.key]);

  const play = useCallback(next => { setSession({ ...next, key: Date.now() }); setView('play'); }, []);
  const goTo = useCallback(next => { hush(); setView(next); }, []);
  const scan = () => { commit({ welcomed: true }); play({ kind: 'scan', scan: startScan(store.script) }); };
  const nextWave = () => (session.kind === 'phrases'
    ? play({ ...session, cards: session.mix ? buildMix(store) : buildTalk(store, session.chapterId, Date.now(), Math.random, session.course) })
    : session.kind === 'vocab'
    ? play({ ...session, cards: buildVocab(store, session.themeId, Date.now()) })
    : play({ kind: 'wave', cards: buildWave(store, Date.now()).cards }));
  const homeOf = kind => (['phrases', 'vocab'].includes(kind) ? 'phrases' : 'home');
  const surprise = () => play({ kind: 'arcade', game: pick(ARCADE.filter(g => isArcadeOpen(g, store))) });
  const again = () => (session.kind === 'free'
    ? play({ ...session, cards: freeCards(store, session.unitIds, units, session.mode) })
    : play(session));

  const finish = useCallback(run => {
    if (session.kind === 'scan') {
      commit(s => applyScan(s, run.scan, Date.now()));
      setView('home');
      return;
    }
    if (run.answered < MIN_ANSWERS_FOR_RESULT && session.kind !== 'arcade') { setView(homeOf(session.kind)); return; }
    const isArcade = session.kind === 'arcade';
    const previousBest = store.records[session.game?.id] || 0;
    const record = isArcade && run.points > previousBest;
    let find = null;
    let missions = [];
    commit(s => {
      const events = isArcade ? { arcade: 1, [session.game.id]: run.points } : { waves: 1 };
      const progressed = progressMissions(s, events);
      missions = progressed.done;
      const drawn = drawFind(progressed.store);
      find = drawn.find;
      return record ? { ...drawn.store, records: { ...drawn.store.records, [session.game.id]: run.points } } : drawn.store;
    });
    setResult({ session, run: { ...run, missions: [...run.missions, ...missions] }, record, best: Math.max(previousBest, run.points), find });
    setView('result');
  }, [session, store.records, store.sound]);

  const tabbed = NAV.some(([id]) => id === view);
  return <div className={`app view-${view}`}>
    <main>
      {view === 'welcome' && <Welcome store={store} commit={commit} onScan={scan} onSkip={() => { commit({ welcomed: true }); setView('home'); }} />}
      {view === 'home' && <Home store={store} commit={commit} onPlay={play} onSurprise={surprise} onPickWord={setWord} goTo={goTo} />}
      {view === 'challenges' && <Challenges store={store} onPlay={play} />}
      {view === 'line' && <Line store={store} commit={commit} onPlay={play} onScan={scan} />}
      {view === 'notebook' && <Notebook store={store} commit={commit} onPickWord={setWord} />}
      {view === 'phrases' && <Phrases store={store} commit={commit} onPlay={play} />}
      {view === 'play' && session.kind === 'phrases' && <Talk key={session.key} store={store} commit={commit} session={session} onEnd={finish} />}
      {view === 'jog' && <Jog store={store} commit={commit} onPlay={play} />}
      {view === 'play' && session.kind === 'jog' && <JogScreen key={session.key} session={session} onEnd={() => goTo('jog')} />}
      {view === 'play' && !['phrases', 'jog'].includes(session.kind) && <Play key={session.key} store={store} commit={commit} session={session} onEnd={finish} />}
      {view === 'result' && <Result key={session.key} store={store} result={result} onAgain={again} onNext={nextWave} onHome={() => goTo(homeOf(session.kind))} />}
    </main>
    {tabbed && <nav aria-label="Navigation">{NAV.map(([id, name, glyph]) => <button key={id} aria-current={view === id ? 'page' : undefined} onClick={() => goTo(id)}>
      <b lang="ja" aria-hidden="true">{glyph}</b>{name}</button>)}</nav>}
    {word && <WordSheet word={word} store={store} onClose={() => setWord(null)} />}
  </div>;
}

unlockAudio();
createRoot(document.getElementById('root')).render(<App />);
