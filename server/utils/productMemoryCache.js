const CACHE_TTL_MS = 30 * 1000;

let cachedProducts = null;
let cachedAt = 0;

export function getProductsMemoryCache() {
  if (!cachedProducts) return null;
  if (Date.now() - cachedAt >= CACHE_TTL_MS) {
    cachedProducts = null;
    cachedAt = 0;
    return null;
  }
  return cachedProducts;
}

export function setProductsMemoryCache(products) {
  cachedProducts = Array.isArray(products) ? products : [];
  cachedAt = Date.now();
}

export function invalidateProductsMemoryCache() {
  cachedProducts = null;
  cachedAt = 0;
}
