import { normalizeApiBaseUrl } from '../api/axios';

const BACKEND_ORIGIN = normalizeApiBaseUrl(import.meta.env.VITE_API_URL).replace(
  /\/api\/?$/,
  ''
);

export const PLACEHOLDER_IMAGE = '/tee-placeholder.svg';

/**
 * Injects Cloudinary automatic format/quality and responsive width transforms
 * (`f_auto,q_auto,c_limit,w_<width>`) when the URL points to res.cloudinary.com
 * and does not already carry transform parameters.
 */
function optimizeCloudinaryUrl(url, width) {
  if (!url.includes('res.cloudinary.com/') || !url.includes('/image/upload/')) {
    return url;
  }

  const [prefix, rest] = url.split('/image/upload/');
  if (!rest) {
    return url;
  }

  // Leave already-transformed URLs untouched (e.g., `/image/upload/f_auto,.../v123/...`)
  const firstSegment = rest.split('/')[0] || '';
  if (firstSegment.includes(',') || /^(f_|q_|w_|h_|c_)/.test(firstSegment)) {
    return url;
  }

  const transforms = width
    ? `f_auto,q_auto,c_limit,w_${Math.round(width)}`
    : 'f_auto,q_auto';

  return `${prefix}/image/upload/${transforms}/${rest}`;
}

/**
 * Resolves product/static image URLs safely across local dev and Vercel + Render:
 * - Cloudinary URLs automatically receive `f_auto,q_auto` and optional width limits.
 * - Other http(s) / data / blob URLs pass through unchanged.
 * - Relative /uploads/... paths automatically prepend the backend origin.
 * - Empty or missing values fall back to the local public SVG placeholder.
 */
export function resolveImageUrl(src, options = {}) {
  if (!src || typeof src !== 'string') {
    return PLACEHOLDER_IMAGE;
  }

  const trimmed = src.trim();
  if (!trimmed) {
    return PLACEHOLDER_IMAGE;
  }

  const width =
    typeof options === 'number'
      ? options
      : typeof options?.width === 'number'
        ? options.width
        : undefined;

  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return optimizeCloudinaryUrl(trimmed, width);
  }

  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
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
