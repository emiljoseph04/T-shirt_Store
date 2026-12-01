import api from '../api/axios';

const LIST_CACHE_KEY = 'rawthread_products_cache';
const DETAIL_CACHE_PREFIX = 'rawthread:products:detail:v1:';
const FRESH_TTL_MS = 60 * 1000;
const STALE_TTL_MS = 30 * 60 * 1000;

const memoryCache = new Map();
const inflightRequests = new Map();

function getStorage(key) {
  return key === LIST_CACHE_KEY ? localStorage : sessionStorage;
}

function readStoredEntry(key) {
  const mem = memoryCache.get(key);
  if (mem && Date.now() - mem.ts < STALE_TTL_MS) {
    return mem;
  }

  try {
    const store = getStorage(key);
    const raw = store.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed.ts !== 'number' || !('data' in parsed)) {
      return null;
    }
    if (Date.now() - parsed.ts >= STALE_TTL_MS) {
      store.removeItem(key);
      return null;
    }
    memoryCache.set(key, parsed);
    return parsed;
  } catch {
    return null;
  }
}

function writeStoredEntry(key, data) {
  const entry = { ts: Date.now(), data };
  memoryCache.set(key, entry);
  try {
    getStorage(key).setItem(key, JSON.stringify(entry));
  } catch {
    // Ignore storage quota / private mode restrictions
  }
  return entry;
}

async function fetchWithRetry(requestFn, retries = 1) {
  try {
    return await requestFn();
  } catch (err) {
    const status = err?.response?.status;
    // Do not retry 4xx client errors (e.g. 404 product not found)
    if (retries > 0 && (!status || status >= 500)) {
      await new Promise((resolve) => setTimeout(resolve, 900));
      return fetchWithRetry(requestFn, retries - 1);
    }
    throw err;
  }
}

function dedupedFetch(key, requestFn) {
  if (inflightRequests.has(key)) {
    return inflightRequests.get(key);
  }

  const promise = fetchWithRetry(requestFn)
    .then((data) => {
      writeStoredEntry(key, data);
      return data;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, promise);
  return promise;
}

/**
 * Returns immediately cached product list from localStorage (`rawthread_products_cache`).
 */
export function getCachedProducts() {
  const entry = readStoredEntry(LIST_CACHE_KEY);
  return Array.isArray(entry?.data) ? entry.data : null;
}

/**
 * Fetches `/products` with Stale-While-Revalidate + deduped cold-start retry.
 */
export async function fetchProductsCached({ force = false } = {}) {
  if (!force) {
    const entry = readStoredEntry(LIST_CACHE_KEY);
    if (entry && Array.isArray(entry.data) && Date.now() - entry.ts < FRESH_TTL_MS) {
      return entry.data;
    }
  }

  const res = await dedupedFetch(LIST_CACHE_KEY, async () => {
    const response = await api.get('/products');
    const items = Array.isArray(response.data) ? response.data : [];
    items.forEach((item) => {
      if (item?._id) {
        writeStoredEntry(`${DETAIL_CACHE_PREFIX}${item._id}`, item);
      }
    });
    return items;
  });

  return res;
}

/**
 * Looks up a cached single product either in detail cache or inside cached product list.
 */
export function getCachedProductById(id) {
  if (!id) return null;
  const detail = readStoredEntry(`${DETAIL_CACHE_PREFIX}${id}`);
  if (detail?.data) {
    return detail.data;
  }
  const list = getCachedProducts();
  return list?.find((item) => item?._id === id) || null;
}

/**
 * Fetches `/products/:id` with Stale-While-Revalidate + deduped retry.
 */
export async function fetchProductByIdCached(id, { force = false } = {}) {
  const key = `${DETAIL_CACHE_PREFIX}${id}`;
  if (!force) {
    const entry = readStoredEntry(key);
    if (entry?.data && Date.now() - entry.ts < FRESH_TTL_MS) {
      return entry.data;
    }
  }

  return dedupedFetch(key, async () => {
    const response = await api.get(`/products/${id}`);
    return response.data;
  });
}

export function invalidateProductCache() {
  for (const key of Array.from(memoryCache.keys())) {
    if (key === LIST_CACHE_KEY || key.startsWith(DETAIL_CACHE_PREFIX)) {
      memoryCache.delete(key);
    }
  }
  try {
    localStorage.removeItem(LIST_CACHE_KEY);
    for (let i = sessionStorage.length - 1; i >= 0; i -= 1) {
      const key = sessionStorage.key(i);
      if (key && key.startsWith(DETAIL_CACHE_PREFIX)) {
        sessionStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage access errors
  }
}
