export const PRESET_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];

/**
 * Normalizes product variants from either `product.variants` array
 * or `product.sizes` map (`{ M: 10, L: 5 }`) while hiding unconfigured sizes.
 */
export function getProductVariants(product) {
  if (!product) return [];

  if (Array.isArray(product.variants) && product.variants.length > 0) {
    return product.variants
      .filter((v) => v && String(v.size || '').trim())
      .map((v) => ({
        size: String(v.size).trim().toUpperCase(),
        stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
      }));
  }

  if (product.sizes && typeof product.sizes === 'object' && !Array.isArray(product.sizes)) {
    return Object.entries(product.sizes)
      .filter(([size]) => String(size || '').trim())
      .map(([size, stock]) => ({
        size: String(size).trim().toUpperCase(),
        stock: Math.max(0, Math.floor(Number(stock) || 0)),
      }));
  }

  return [];
}
