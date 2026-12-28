import { useCallback, useRef, useState } from 'react';
import { LEGACY_STORE_KEY, STORE_KEY, VOICES, DEFAULT_VOICE } from '../conf.js';
import { emptyStore, migrateLegacy } from '../core/progress.js';
import { fillMissions } from '../core/missions.js';

const parse = key => {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
};
const load = () => {
  const saved = parse(STORE_KEY);
  const store = saved ? { ...emptyStore(), ...saved } : migrateLegacy(parse(LEGACY_STORE_KEY), Date.now());
  const voice = VOICES.some(v => v.id === store.voice) ? store.voice : DEFAULT_VOICE;
  return fillMissions({ ...store, voice });
};

export function useStore() {
  const [store, setStore] = useState(load);
  const latest = useRef(store);
  const commit = useCallback(change => {
    latest.current = typeof change === 'function' ? change(latest.current) : { ...latest.current, ...change };
    localStorage.setItem(STORE_KEY, JSON.stringify(latest.current));
    setStore(latest.current);
    return latest.current;
  }, []);
  return [store, commit];
}
