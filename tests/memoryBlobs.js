export function memoryBlobs() {
  const saved = new Map();
  let version = 0;
  return {
    saved,
    async getWithMetadata(key) {
      const hit = saved.get(key);
      return hit ? { data: JSON.parse(hit.json), etag: hit.etag } : null;
    },
    async setJSON(key, value, { onlyIfMatch, onlyIfNew } = {}) {
      const hit = saved.get(key);
      if ((onlyIfNew && hit) || (onlyIfMatch && hit?.etag !== onlyIfMatch)) return { modified: false };
      saved.set(key, { json: JSON.stringify(value), etag: String(++version) });
      return { modified: true };
    }
  };
}
