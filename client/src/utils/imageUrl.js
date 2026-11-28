import { normalizeApiBaseUrl } from '../api/axios';

const BACKEND_ORIGIN = normalizeApiBaseUrl(import.meta.env.VITE_API_URL).replace(
  /\/api\/?$/,
  ''
);

export const PLACEHOLDER_IMAGE = '/tee-placeholder.svg';

/**
 * Resolves product/static image URLs safely across local dev and Vercel + Render:
 * - Full http(s) / data / blob URLs (such as Cloudinary secure_url) pass through unchanged.
 * - Relative /uploads/... paths automatically prepend the backend origin.
 * - Empty or missing values fall back to the local public SVG placeholder.
 */
export function resolveImageUrl(src) {
  if (!src || typeof src !== 'string') {
    return PLACEHOLDER_IMAGE;
  }

  const trimmed = src.trim();
  if (!trimmed) {
    return PLACEHOLDER_IMAGE;
  }

  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }

  if (trimmed.startsWith('/uploads/')) {
    return `${BACKEND_ORIGIN}${trimmed}`;
  }

  if (trimmed.startsWith('uploads/')) {
    return `${BACKEND_ORIGIN}/${trimmed}`;
  }

  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  return `${BACKEND_ORIGIN}/${trimmed}`;
}
