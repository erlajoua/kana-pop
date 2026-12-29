export function keepScreenOn(onChange) {
  let lock = null;
  let active = true;
  const request = async () => {
    if (!active || document.visibilityState !== 'visible') return;
    try {
      lock = await navigator.wakeLock.request('screen');
      if (!active) { await lock.release(); return; }
      onChange(true);
    } catch {
      if (active) onChange(false);
    }
  };
  request();
  document.addEventListener('visibilitychange', request);
  return () => {
    active = false;
    document.removeEventListener('visibilitychange', request);
    lock?.release().catch(() => {});
  };
}
