// پروکسی و کش لبه (Cloudflare Pages Function)
// مرورگر مشتری فقط با drborudat.ir حرف می‌زند؛ Cloudflare داده را از Render می‌گیرد،
// نگه می‌دارد و حتی وقتی Render خواب یا در دسترس نیست، آخرین نسخه سالم را می‌دهد.
const ORIGIN = 'https://borodat-panel.onrender.com';
const ALLOWED = new Set(['products', 'categories', 'latest-products', 'store-best', 'slides', 'magazine']);
const FRESH_MS = 60 * 1000;

const json = (body, status = 200, extra = {}) =>
  new Response(body, {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra }
  });

export async function onRequestGet({ request, waitUntil }) {
  const url = new URL(request.url);
  const name = url.pathname.replace(/^\/api\//, '').replace(/\/+$/, '');
  if (!ALLOWED.has(name)) return json('{"success":false}', 404);

  const target = ORIGIN + '/api/' + name + url.search;
  const cache = caches.default;
  const key = new Request('https://edge-cache.internal/api/' + name + url.search);

  const refresh = async ms => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), ms);
    try {
      const r = await fetch(target, { signal: ctl.signal, headers: { accept: 'application/json' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const body = await r.text();
      const data = JSON.parse(body);
      if (!data || data.success !== true) throw new Error('bad payload');
      await cache.put(key, new Response(body, {
        headers: {
          'content-type': 'application/json; charset=utf-8',
          'cache-control': 'public, max-age=86400',
          'x-cached-at': String(Date.now())
        }
      }));
      return body;
    } finally {
      clearTimeout(timer);
    }
  };

  const hit = await cache.match(key);
  if (hit) {
    const age = Date.now() - Number(hit.headers.get('x-cached-at') || 0);
    if (age > FRESH_MS) waitUntil(refresh(25000).catch(() => {}));
    return json(await hit.text(), 200, { 'x-edge-cache': age > FRESH_MS ? 'stale' : 'hit' });
  }

  try {
    return json(await refresh(40000), 200, { 'x-edge-cache': 'miss' });
  } catch (_) {
    return json('{"success":false,"error":"upstream"}', 502);
  }
}
