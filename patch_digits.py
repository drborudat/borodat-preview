import sys
path = sys.argv[1]
s = open(path, encoding="utf-8").read()
reps = [
("""  const toman = value => {
    const n = Number(String(value ?? '').replace(/,/g, ''));""",
"""  const latinDigits = value => String(value ?? '')
    .replace(/[\\u06F0-\\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[\\u0660-\\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\\u066C\\u060C,]/g, '');

  const toman = value => {
    const n = Number(latinDigits(value));"""),
("const stock = Number(product.stock) || 0;",
 "const stock = Number(latinDigits(product.stock)) || 0;"),
("items.filter(p => Number(p.stock) > 0);",
 "items.filter(p => Number(latinDigits(p.stock)) > 0);"),
("items.filter(p => Number(p.stock) <= 0);",
 "items.filter(p => !(Number(latinDigits(p.stock)) > 0));"),
("""  async function getApi(path) {
    const response = await fetch(API_BASE + path, { cache: 'no-store' });
    if (!response.ok) throw new Error(path + ': HTTP ' + response.status);
    const data = await response.json();
    if (!data || data.success !== true) throw new Error(path + ': پاسخ نامعتبر');
    return data;
  }""",
"""  async function getApi(path) {
    const cacheKey = 'drbApi:' + path;
    let lastError;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const response = await fetch(API_BASE + path, { cache: 'no-store' });
        if (!response.ok) throw new Error(path + ': HTTP ' + response.status);
        const data = await response.json();
        if (!data || data.success !== true) throw new Error(path + ': پاسخ نامعتبر');
        try { localStorage.setItem(cacheKey, JSON.stringify(data)); } catch (_) {}
        return data;
      } catch (error) {
        lastError = error;
        if (attempt < 2) await new Promise(resolve => setTimeout(resolve, 2500 * (attempt + 1)));
      }
    }
    try {
      const saved = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (saved && saved.success === true) return saved;
    } catch (_) {}
    throw lastError;
  }"""),
]
for old, new in reps:
    if s.count(old) != 1:
        print("ERROR: block not found exactly once:", old[:50].replace("\n"," "))
        sys.exit(1)
for old, new in reps:
    s = s.replace(old, new)
open(path, "w", encoding="utf-8").write(s)
print("OK: digits patch applied")
