const DEFAULT_API = 'https://t-shirt-store-r5ly.onrender.com/api';
const DEFAULT_STOREFRONT = 'https://tshirtstore-eight.vercel.app';
const DEFAULT_IMAGE =
  'https://res.cloudinary.com/a8jancia/image/upload/v1795856835/tshirt-store/qxoddz0npzrdptrm1sxy.webp';

function resolveApiBase(rawValue) {
  if (!rawValue || typeof rawValue !== 'string') return DEFAULT_API;
  let cleaned = rawValue.trim().replace(/^['"]|['"]$/g, '').trim();
  const md = cleaned.match(/^\[[^\]]*\]\((https?:\/\/[^)\s]+)\)$/i);
  if (md) cleaned = md[1];
  cleaned = cleaned.replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(cleaned)) return DEFAULT_API;
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export default async function handler(req, res) {
  const id = Array.isArray(req.query?.id) ? req.query.id[0] : req.query?.id;
  const apiBase = resolveApiBase(process.env.VITE_API_URL);

  let title = "RAWTHREAD — Luxury Men's Streetwear T-Shirts";
  let description =
    '240 GSM combed loopknit cotton streetwear tees. Instant WhatsApp order — chat to confirm & pay.';
  let image = DEFAULT_IMAGE;
  let url = id ? `${DEFAULT_STOREFRONT}/product/${id}` : `${DEFAULT_STOREFRONT}/`;

  if (id) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const response = await fetch(`${apiBase}/products/${encodeURIComponent(id)}`, {
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (response.ok) {
        const product = await response.json();
        if (product?.title) {
          title = `${product.title} — ₹${Number(product.price || 0).toLocaleString('en-IN')} | RAWTHREAD`;
        }
        if (product?.description) {
          description = String(product.description).slice(0, 180);
        }
        if (product?.images?.[0] && String(product.images[0]).startsWith('https://')) {
          image = product.images[0];
        }
      }
    } catch {
      // Fallback to default RAWTHREAD OG metadata on timeout/cold start
    }
  }

  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta property="og:type" content="product" />
    <meta property="og:site_name" content="RAWTHREAD" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(url)}" />
    <meta property="og:image" content="${escapeHtml(image)}" />
    <meta property="og:image:secure_url" content="${escapeHtml(image)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${escapeHtml(image)}" />
  </head>
  <body>
    <p><a href="${escapeHtml(url)}">${escapeHtml(title)}</a></p>
  </body>
</html>`;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
  res.status(200).send(html);
}
