// پروکسی و کش عکس‌ها (Supabase / Render) تا مرورگر مشتری مستقیم به آن‌ها وصل نشود.
const ALLOWED_HOSTS = new Set([
  'ghizwjxqhqhwucfonkca.supabase.co',
  'borodat-panel.onrender.com'
]);

export async function onRequestGet({ request, waitUntil }) {
  const raw = new URL(request.url).searchParams.get('u') || '';
  let target;
  try { target = new URL(raw); } catch (_) { return new Response('bad url', { status: 400 }); }
  if (target.protocol !== 'https:' || !ALLOWED_HOSTS.has(target.hostname)) {
    return new Response('forbidden', { status: 403 });
  }

  const cache = caches.default;
  const key = new Request(request.url);
  const hit = await cache.match(key);
  if (hit) return hit;

  let r;
  try {
    r = await fetch(target.href, { cf: { cacheTtl: 2592000, cacheEverything: true } });
  } catch (_) {
    return new Response('upstream error', { status: 502 });
  }
  const type = r.headers.get('content-type') || '';
  if (!r.ok || !type.startsWith('image/')) return new Response('upstream', { status: 502 });

  const out = new Response(r.body, {
    headers: { 'content-type': type, 'cache-control': 'public, max-age=604800' }
  });
  waitUntil(cache.put(key, out.clone()));
  return out;
}
