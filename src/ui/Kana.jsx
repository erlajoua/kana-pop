import React, { useMemo, useState } from 'react';
import { FREE_MODES } from '../conf.js';
import { say } from '../core/audio.js';
import { currentUnit, daysAway, isSeen, markUnitsKnown, seenKana, unitState } from '../core/progress.js';
import { buildWave, freeSpam } from '../core/wave.js';
import { blocks, unitsForScript, unitsOfBlock } from '../data/kana.js';
import { BlockPicker } from './BlockPicker.jsx';
import { Lesson } from './Lesson.jsx';
import { Mixups } from './Mixups.jsx';
import { StationSign } from './StationSign.jsx';
import { plural } from './signs.js';

const describe = (wave, away) => {
  if (wave.comeback) return `${plural(away, 'jour')} sans jouer : on réveille ce que tu sais, rien de nouveau`;
  if (wave.drilled.length) return `${wave.drilled.map(k => k.char).join(' ')} sont encore frais`;
  const parts = [];
  if (wave.fresh.length) parts.push(`${plural(wave.fresh.length, 'nouveau', 'nouveaux')} : ${wave.fresh.map(k => k.char).join(' ')}`);
  if (wave.reviews.length) parts.push(`${wave.reviews.length} à revoir`);
  return parts.join(', ');
};

function Spam({ store, commit, onPlay }) {
  const selected = store.spam.blocks;
  const mode = FREE_MODES.some(m => m.id === store.spam.mode) ? store.spam.mode : FREE_MODES[0].id;
  const save = change => commit(s => ({ ...s, spam: { ...s.spam, ...change } }));
  const unitIds = blocks.filter(b => selected.includes(b.id)).flatMap(b => unitsOfBlock(b, store.script)).map(u => u.id);
  return <section className="spam">
    <h2>Blocs à spammer</h2>
    <BlockPicker store={store} commit={commit} selected={selected} onSelect={list => save({ blocks: list })} />
    <div className="segmented small" role="group" aria-label="Exercice à spammer">
      {FREE_MODES.map(m => <button key={m.id} aria-pressed={mode === m.id} onClick={() => save({ mode: m.id })}>{m.name}</button>)}
    </div>
    <button className="primary wide" disabled={!unitIds.length} onClick={() => onPlay(freeSpam(store, unitIds, mode))}>
      {unitIds.length ? 'Spammer la sélection ∞' : 'Choisis au moins un bloc'}</button>
  </section>;
}

function Stations({ store, commit, onPlay, here }) {
  const [open, setOpen] = useState(null);
  return <ol className="line">
    {unitsForScript(store.script).map(u => {
      const { known, total, done } = unitState(store, u);
      return <li key={u.id} className={`line-${u.script} ${done ? 'done' : ''} ${here?.id === u.id ? 'here' : ''}`}>
        <button aria-expanded={open === u.id} onClick={() => setOpen(open === u.id ? null : u.id)}>
          <i aria-hidden="true" />
          <span className="stop-kana" lang="ja">{u.kana.slice(0, 5).map(k => k.char).join(' ')}{u.kana.length > 5 ? ' …' : ''}</span>
          <span className="stop-count">{here?.id === u.id ? 'Tu es ici. ' : ''}{done ? 'Acquis' : `${known} sur ${total}`}</span>
        </button>
        {open === u.id && <div className="stop-actions">
          <button className="link" onClick={() => onPlay(freeSpam(store, [u.id], FREE_MODES[0].id))}>Spammer ∞</button>
          {!done && <button className="link" onClick={() => commit({ target: u.id })}>Continuer à partir d’ici</button>}
          {!done && <button className="link" onClick={() => commit(s => markUnitsKnown(s, [u.id], Date.now()))}>Je connais déjà</button>}
        </div>}
      </li>;
    })}
  </ol>;
}

export function Kana({ store, commit, onPlay, onScan }) {
  const now = useMemo(() => Date.now(), [store]);
  const wave = useMemo(() => buildWave(store, now), [store.skills, store.script, store.target, store.draw, store.mixups]);
  const here = currentUnit(store);
  const unit = here || unitsForScript(store.script).at(-1);
  const hasMore = Boolean(here?.kana.some(k => !isSeen(store, k.id)));
  const title = wave.comeback ? 'Se remettre en route' : !seenKana(store).length ? 'Apprendre mes premiers kana' : wave.fresh.length ? 'Continuer' : 'Réviser';

  return <div className="page">
    <h1>Kana</h1>
    <StationSign unit={unit} store={store} onKana={say} />
    <Lesson title={title} detail={describe(wave, daysAway(store, now))} isDrill={wave.drilled.length > 0} onPlay={() => onPlay({ kind: 'wave', cards: wave.cards })}
      onSkip={hasMore ? () => onPlay({ kind: 'wave', cards: buildWave(store, Date.now(), Math.random, { force: true }).cards }) : null} />
    <Mixups store={store} onPlay={onPlay} />
    <Spam store={store} commit={commit} onPlay={onPlay} />
    <h2>Toutes les lignes</h2>
    <p className="lead">Touche une ligne pour la spammer, repartir de là ou dire que tu la connais.</p>
    <button className="link" onClick={onScan}>Refaire le test éclair</button>
    <Stations store={store} commit={commit} onPlay={onPlay} here={here} />
  </div>;
}
