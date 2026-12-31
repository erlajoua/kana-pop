import { SYNC } from '../src/conf.js';
import { cleanProgress, mergeProgress } from '../src/core/merge.js';
import { localDay } from '../src/core/progress.js';

export async function saveProgress(blobs, space, raw, now) {
  const incoming = cleanProgress(raw, now);
  if (!incoming) return null;
  for (let attempt = 0; attempt < SYNC.maxAttempts; attempt++) {
    const stored = await blobs.getWithMetadata(space, { type: 'json', consistency: 'strong' });
    const merged = mergeProgress(incoming, stored?.data || incoming);
    if (stored) await blobs.setJSON(`copies/${space}/${localDay(now)}`, stored.data, { onlyIfNew: true });
    const { modified } = await blobs.setJSON(space, merged, stored ? { onlyIfMatch: stored.etag } : { onlyIfNew: true });
    if (modified) return merged;
  }
  throw new Error('Sauvegarde concurrente');
}
