import { SYNC } from '../conf.js';
import { mergeProgress, sharedPart } from './merge.js';

export function createSync({ read, write, onState }) {
  let timer = null;
  let isBusy = false;
  let isDirty = true;

  async function run({ leaving = false } = {}) {
    clearTimeout(timer);
    timer = null;
    if (isBusy) { later(); return; }
    isBusy = true;
    isDirty = false;
    try {
      const body = JSON.stringify(sharedPart(read()));
      const response = await fetch(SYNC.url, {
        method: 'POST', body, headers: { 'Content-Type': 'application/json' },
        keepalive: leaving && new Blob([body]).size < SYNC.keepaliveMaxBytes,
        signal: AbortSignal.timeout(SYNC.timeoutMs)
      });
      if (!response.ok) throw new Error(`${SYNC.url} : ${response.status}`);
      write(mergeProgress(read(), await response.json()));
      onState({ ok: true, at: Date.now() });
    } catch {
      isDirty = true;
      onState({ ok: false, at: Date.now() });
    } finally {
      isBusy = false;
    }
  }
  const later = () => { timer ??= setTimeout(run, SYNC.delayMs); };
  const onVisibility = () => {
    if (document.visibilityState === 'visible') run();
    else if (isDirty) run({ leaving: true });
  };
  const onOnline = () => run();

  return {
    changed() { isDirty = true; later(); },
    start() {
      document.addEventListener('visibilitychange', onVisibility);
      window.addEventListener('online', onOnline);
      run();
      return () => {
        clearTimeout(timer);
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('online', onOnline);
      };
    }
  };
}
