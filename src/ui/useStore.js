import { useCallback, useEffect, useRef, useState } from 'react';
import { LEGACY_STORE_KEY, STORE_KEY } from '../conf.js';
import { adopt, stamp } from '../core/merge.js';
import { hush } from '../core/audio.js';
import { setMuted } from '../core/audioContext.js';
import { emptyStore, forgetGuessedCombos, migrateLegacy } from '../core/progress.js';
import { createSync } from '../core/sync.js';

const parse = key => {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
};
const load = () => {
  const saved = parse(STORE_KEY);
  const store = saved ? { ...emptyStore(), ...saved } : migrateLegacy(parse(LEGACY_STORE_KEY), Date.now());
  return forgetGuessedCombos(adopt(store));
};

const applySound = ({ sound }) => {
  setMuted(!sound);
  if (!sound) hush();
};

export function useStore() {
  const [store, setStore] = useState(() => {
    const loaded = load();
    applySound(loaded);
    return loaded;
  });
  const [syncState, setSyncState] = useState(null);
  const latest = useRef(store);
  const sync = useRef(null);
  const save = useCallback(next => {
    applySound(next);
    latest.current = next;
    localStorage.setItem(STORE_KEY, JSON.stringify(next));
    setStore(next);
  }, []);
  const commit = useCallback(change => {
    const before = latest.current;
    const next = typeof change === 'function' ? change(before) : { ...before, ...change };
    save(stamp(before, next, Date.now()));
    sync.current?.changed();
    return latest.current;
  }, []);
  useEffect(() => {
    sync.current = createSync({ read: () => latest.current, write: save, onState: setSyncState });
    return sync.current.start();
  }, []);
  return [store, commit, syncState];
}
