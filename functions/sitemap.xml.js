const ORIGIN = 'https://borodat-panel.onrender.com';
const SITE = 'https://drborudat.ir';

const STATIC_PAGES = [
  '/',
  '/about.html',
  '/terms.html',
  '/shipping.html',
  '/returns.html',
  '/privacy.html',
  '/track.html'
];

function xmlEscape(value) {
  return String(value).replace(/[<>&"']/g, char => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    '"': '&quot;',
    "'": '&apos;'
  })[char]);
}

export async function onRequestGet() {
  const urls = new Set(STATIC_PAGES.map(path => SITE + path));

  try {
    const response = await fetch(ORIGIN + '/api/products', {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(20000)
    });

    if (response.ok) {
      const data = await response.json();

      if (data.success === true && Array.isArray(data.products)) {
        for (const product of data.products) {
          if (product && product.id) {
            urls.add(
              SITE + '/product.html?id=' + encodeURIComponent(product.id)
            );
          }
        }
      }
    }
  } catch (_) {
    // در صورت قطع بودن API، صفحات ثابت همچنان نمایش داده می‌شوند.
  }

  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${Array.from(urls).map(url => `  <url><loc>${xmlEscape(url)}</loc></url>`).join('\n')}
</urlset>`;

  return new Response(body, {
    status: 200,
    headers: {
      'content-type': 'application/xml; charset=utf-8',
      'cache-control': 'public, max-age=300'
    }
  });
}
