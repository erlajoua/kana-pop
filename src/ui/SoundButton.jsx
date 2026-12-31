import React from 'react';
import { SpeakerIcon } from './SpeakerIcon.jsx';

export const SoundButton = ({ store, commit, labelled = false }) => <button className={`round-btn sound-btn ${store.sound ? '' : 'is-muted'}`}
  onClick={() => commit(s => ({ ...s, sound: !s.sound }))} aria-label={store.sound ? 'Passer en mode muet' : 'Remettre le son'}>
  <SpeakerIcon on={store.sound} />{labelled && !store.sound && <b>Muet</b>}</button>;
