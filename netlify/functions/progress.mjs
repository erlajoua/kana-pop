import { getStore } from '@netlify/blobs';
import { saveProgress } from '../../server/saveProgress.js';
import { SYNC } from '../../src/conf.js';

export const config = { path: '/api/progress', method: 'POST' };

const reply = (status, body) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const parse = text => { try { return JSON.parse(text); } catch { return null; } };

export default async request => {
  const url = new URL(request.url);
  if (request.headers.get('origin') !== url.origin) return reply(403, { error: 'origin' });
  const text = await request.text();
  if (text.length > SYNC.maxBodyBytes) return reply(413, { error: 'size' });
  const space = url.searchParams.get('space') === SYNC.trialSpace ? SYNC.trialSpace : SYNC.space;
  const merged = await saveProgress(getStore(SYNC.blobStore), space, parse(text), Date.now());
  return merged ? reply(200, merged) : reply(400, { error: 'body' });
};
