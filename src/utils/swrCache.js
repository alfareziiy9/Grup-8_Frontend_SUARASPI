const STORAGE_PREFIX = "suaraspi_swr_v1:";
const DEFAULT_MAX_AGE_MS = 5 * 60 * 1000;

const memoryStore = new Map();

const getStorage = () => {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
};

export const swrCache = {
  get(key, maxAgeMs = DEFAULT_MAX_AGE_MS) {
    const now = Date.now();
    const memEntry = memoryStore.get(key);
    if (memEntry) {
      if (now - memEntry.ts <= maxAgeMs) {
        return memEntry.data;
      }
      memoryStore.delete(key);
    }

    const storage = getStorage();
    if (!storage) return null;

    try {
      const raw = storage.getItem(`${STORAGE_PREFIX}${key}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed.ts !== "number") {
        storage.removeItem(`${STORAGE_PREFIX}${key}`);
        return null;
      }
      if (now - parsed.ts > maxAgeMs) {
        storage.removeItem(`${STORAGE_PREFIX}${key}`);
        return null;
      }
      memoryStore.set(key, parsed);
      return parsed.data;
    } catch {
      return null;
    }
  },

  set(key, data) {
    const entry = { data, ts: Date.now() };
    memoryStore.set(key, entry);

    const storage = getStorage();
    if (!storage) return;

    try {
      storage.setItem(`${STORAGE_PREFIX}${key}`, JSON.stringify(entry));
    } catch {
      // Ignore storage quota or private browsing restrictions
    }
  },

  invalidateByPrefix(prefix) {
    for (const key of memoryStore.keys()) {
      if (key.startsWith(prefix)) {
        memoryStore.delete(key);
      }
    }

    const storage = getStorage();
    if (!storage) return;

    try {
      const fullPrefix = `${STORAGE_PREFIX}${prefix}`;
      const keysToRemove = [];
      for (let i = 0; i < storage.length; i += 1) {
        const k = storage.key(i);
        if (k && k.startsWith(fullPrefix)) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => storage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
  },

  clear() {
    memoryStore.clear();
    const storage = getStorage();
    if (!storage) return;

    try {
      const keysToRemove = [];
      for (let i = 0; i < storage.length; i += 1) {
        const k = storage.key(i);
        if (k && k.startsWith(STORAGE_PREFIX)) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => storage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
  }
};
