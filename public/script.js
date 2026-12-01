const $=s=>document.querySelector(s);
const BACKEND = 'https://borodat-panel.onrender.com';
const API_BASE = '';   // همان دامنه سایت (Cloudflare Function)؛ اگر در دسترس نبود مستقیم به BACKEND می‌رود
const PROXY_HOSTS = ['ghizwjxqhqhwucfonkca.supabase.co', 'borodat-panel.onrender.com'];
const directMediaUrl = value => {
  const raw = String(value || '').trim();
  if (!raw) return '';
  try {
    const url = new URL(raw, BACKEND);
    return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
  } catch (_) {
    return '';
  }
};
const backendMediaUrl = value => {
  const direct = directMediaUrl(value);
  if (!direct) return '';
  try {
    if (PROXY_HOSTS.includes(new URL(direct).hostname)) return '/img?u=' + encodeURIComponent(direct);
  } catch (_) {}
  return direct;
};
const $$=s=>document.querySelectorAll(s);

/* Independent cart open/close delegation */
document.addEventListener('click', event => {
  const overlay = document.getElementById('cartOverlay');
  if (!overlay) return;
  if (event.target.closest('.product-card')) return;   // کلیک روی محصول هرگز سبد را باز نکند

  if (event.target.closest('.add-cart')) return;

  if (event.target.closest('.cart')) {
    event.preventDefault();
    overlay.classList.add('open');
    document.body.classList.add('cart-open');
  } else if (
    event.target.closest('#closeCart') ||
    event.target === overlay
  ) {
    overlay.classList.remove('open');
    document.body.classList.remove('cart-open');
  }
});


const menu=$('#mobileMenu');
$('#menuBtn').onclick=()=>menu.classList.add('open');
$('#closeMenu').onclick=()=>menu.classList.remove('open');
$$('.mobile-menu a').forEach(a=>a.onclick=()=>menu.classList.remove('open'));

let slide = 0;
let slides = [...document.querySelectorAll('.hero-slide')];
const dots = $('#heroDots');
const heroTrack = $('#heroTrack');

function showSlide(i) {
  if (!slides.length) return;
  slide = (i + slides.length) % slides.length;
  slides.forEach((item, n) => item.classList.toggle('active', n === slide));
  [...dots.children].forEach((item, n) => item.classList.toggle('active', n === slide));
}

slides.forEach((_, i) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('aria-label', 'اسلاید ' + (i + 1));
  b.onclick = () => {
    showSlide(i);
    restartHeroTimer();
  };
  dots.appendChild(b);
});

showSlide(0);

let heroTimer;
function restartHeroTimer() {
  clearInterval(heroTimer);
  if (slides.length > 1) {
    heroTimer = setInterval(() => showSlide(slide + 1), 5000);
  }
}

restartHeroTimer();

function renderPanelSlides(items) {
  if (!Array.isArray(items) || !items.length || !heroTrack) return;

  const escSlide = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);

  const safeLink = value => {
    const raw = String(value || '#latest').trim();
    try {
      const url = new URL(raw, window.location.origin);
      return ['https:', 'http:'].includes(url.protocol) ? url.href : '#latest';
    } catch (_) {
      return '#latest';
    }
  };

  heroTrack.innerHTML = items.map((item, index) => {
    const image = backendMediaUrl(item.image_url);
    const title = escSlide(item.title || 'فروشگاه دکتر برودت');
    const description = escSlide(item.description || '');
    const buttonText = escSlide(item.button_text || 'مشاهده محصولات');
    const buttonUrl = escSlide(safeLink(item.button_url));
    return `<article class="hero-slide${index === 0 ? ' active' : ''}">
      ${image ? `<img src="${escSlide(image)}" alt="${title}" loading="eager" fetchpriority="high" decoding="async">` : ''}
      <div class="hero-copy">
        <h2>${title}</h2>
        ${description ? `<p>${description}</p>` : ''}
        <a href="${buttonUrl}" class="red-btn">${buttonText}</a>
      </div>
    </article>`;
  }).join('');

  slides = [...heroTrack.querySelectorAll('.hero-slide')];
  if (dots) {
    dots.innerHTML = '';
    slides.forEach((_, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', 'اسلاید ' + (index + 1));
      button.onclick = () => {
        showSlide(index);
        restartHeroTimer();
      };
      dots.appendChild(button);
    });
  }
  showSlide(0);
  restartHeroTimer();
}

$$('.hero-arrow').forEach(button => {
  button.addEventListener('click', () => {
    showSlide(slide + (Number(button.dataset.dir) || 1));
    restartHeroTimer();
  });
});

let swipeStartX = 0;
let swipeStartY = 0;
let isSwiping = false;

heroTrack.addEventListener('pointerdown', e => {
  swipeStartX = e.clientX;
  swipeStartY = e.clientY;
  isSwiping = true;
  heroTrack.setPointerCapture(e.pointerId);
});

heroTrack.addEventListener('pointerup', e => {
  if (!isSwiping) return;
  isSwiping = false;

  const dx = e.clientX - swipeStartX;
  const dy = e.clientY - swipeStartY;

  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
    showSlide(slide + (dx < 0 ? 1 : -1));
    restartHeroTimer();
  }
});

heroTrack.addEventListener('pointercancel', () => {
  isSwiping = false;
});

$$('[data-scroll]').forEach(b=>b.onclick=()=>{
 const el=document.getElementById(b.dataset.scroll);
 el.scrollBy({left:Number(b.dataset.dir)*el.clientWidth*.8,behavior:'smooth'});
});

$$('.product-track,.blog-track').forEach(el=>{
 let down=false,startX=0,scroll=0;
 el.addEventListener('pointerdown',e=>{
  down=true;
  startX=e.clientX;
  scroll=el.scrollLeft;
 });
 el.addEventListener('pointerup',()=>down=false);
 el.addEventListener('pointercancel',()=>down=false);
 el.addEventListener('pointermove',e=>{
  if(!down)return;
  el.scrollLeft=scroll-(e.clientX-startX);
 });
});

/* Persistent shopping cart */
const CART_KEY = 'drBorudatCart';
let cart = [];
try {
  const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
  if (Array.isArray(saved)) cart = saved.filter(x =>
    x && typeof x.name === 'string' &&
    Number.isFinite(Number(x.price)) &&
    Number.isInteger(Number(x.qty)) &&
    Number(x.price) > 0 && Number(x.qty) > 0
  ).map(x => ({name:x.name, price:Number(x.price), qty:Number(x.qty)}));
} catch (_) { cart = []; }

const normalizeDigits = value => String(value)
  .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
  .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

const readPrice = value => Math.round((Number(normalizeDigits(value).replace(/[^\d]/g, '')) || 0) / 10);
const formatMoney = value => Math.round(value * 10).toLocaleString('fa-IR') + ' ریال';

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  $('#cartCount').textContent = count.toLocaleString('fa-IR');
  $('#cartCount').hidden = count === 0;
  const bn = document.getElementById('bnCount');
  if (bn) { bn.textContent = count.toLocaleString('fa-IR'); bn.hidden = count === 0; }

  $('#cartItems').innerHTML = cart.map((item, index) => `
    <article class="cart-row">
      <div>
        <h3>${item.name}</h3>
        <div class="cart-price">${formatMoney(item.price)} برای هر عدد</div>
        <div class="cart-line-total">${formatMoney(item.price * item.qty)}</div>
      </div>
      <div class="cart-controls">
        <button type="button" data-cart-action="plus" data-index="${index}">+</button>
        <b>${item.qty.toLocaleString('fa-IR')}</b>
        <button type="button" data-cart-action="minus" data-index="${index}">−</button>
        <button type="button" class="cart-remove" data-cart-action="remove" data-index="${index}" aria-label="حذف">×</button>
      </div>
    </article>
  `).join('');

  $('#cartEmpty').classList.toggle('show', cart.length === 0);
  $('#cartFooter').style.display = cart.length ? 'block' : 'none';
  $('#cartTotal').textContent = formatMoney(
    cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  );
}

function openCart() {
  $('#cartOverlay').classList.add('open');
  document.body.classList.add('cart-open');
}

function closeCart() {
  $('#cartOverlay').classList.remove('open');
  document.body.classList.remove('cart-open');
}

let toastTimer;
function showToast(text) {
  let t = document.getElementById('toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'toast';
    t.className = 'toast';
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
  }
  t.innerHTML = '<span></span><button type="button">مشاهده سبد</button>';
  t.firstChild.textContent = text;
  t.lastChild.onclick = () => { t.classList.remove('show'); openCart(); };
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

$$('.add-cart').forEach(button => {
  button.addEventListener('click', event => {
    event.preventDefault();
    event.stopImmediatePropagation();

    const card = button.closest('.product-card');
    if (!card) return;

    const name = card.querySelector('h3')?.textContent.trim();
    const price = readPrice(card.querySelector('.price')?.textContent || '');

    if (!name || !price) {
      alert('نام یا قیمت این محصول مشخص نیست.');
      return;
    }

    const existing = cart.find(item => item.name === name && item.price === price);
    if (existing) existing.qty += 1;
    else cart.push({name, price, qty:1});

    saveCart();
    renderCart();
    showToast(name + ' به سبد خرید اضافه شد');
  });
});

$('#cartItems').addEventListener('click', event => {
  const button = event.target.closest('[data-cart-action]');
  if (!button) return;

  const index = Number(button.dataset.index);
  const item = cart[index];
  if (!item) return;

  if (button.dataset.cartAction === 'plus') item.qty += 1;
  if (button.dataset.cartAction === 'minus') item.qty -= 1;
  if (button.dataset.cartAction === 'remove' || item.qty <= 0) {
    cart.splice(index, 1);
  }

  saveCart();
  renderCart();
});

$('.cart').addEventListener('click', openCart);

$$('.bottom-nav a').forEach(link => {
  if (link.textContent.includes('علاقه‌مندی')) {
    link.addEventListener('click', event => { event.preventDefault(); openFavs(); });
  }
  if (link.textContent.includes('سبد خرید')) {
    link.addEventListener('click', event => {
      event.preventDefault();
      openCart();
    });
  }
});

$('#closeCart').addEventListener('click', closeCart);
$('#cartOverlay').addEventListener('click', event => {
  if (event.target === $('#cartOverlay')) closeCart();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeCart();
});

const checkoutOverlay = $('#checkoutOverlay');
const checkoutForm = $('#checkoutForm');

function closeCheckout() {
  checkoutOverlay.classList.remove('open');
  document.body.classList.remove('checkout-open');
}

function showCheckout() {
  if (!cart.length) return;
  closeCart();
  $('#checkoutItems').innerHTML = cart.map(item =>
    `<div class="checkout-item"><span>${item.name} × ${item.qty.toLocaleString('fa-IR')}</span><strong>${formatMoney(item.price * item.qty)}</strong></div>`
  ).join('');
  $('#checkoutTotal').textContent = formatMoney(
    cart.reduce((sum, item) => sum + item.price * item.qty, 0)
  );
  checkoutOverlay.classList.add('open');
  document.body.classList.add('checkout-open');
}

$('#checkoutBtn').addEventListener('click', showCheckout);
$('#closeCheckout').addEventListener('click', closeCheckout);
checkoutOverlay.addEventListener('click', event => {
  if (event.target === checkoutOverlay) closeCheckout();
});

checkoutForm.addEventListener('submit', event => {
  event.preventDefault();

  const data = new FormData(checkoutForm);
  const fullName = String(data.get('fullName') || '').trim();
  const mobile = normalizeDigits(data.get('mobile') || '').replace(/\s/g, '');
  const province = String(data.get('province') || '').trim();
  const city = String(data.get('city') || '').trim();
  const address = String(data.get('address') || '').trim();
  const postalCode = normalizeDigits(data.get('postalCode') || '').replace(/\s/g, '');
  const notes = String(data.get('notes') || '').trim();

  if (!/^09\d{9}$/.test(mobile)) {
    alert('شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.');
    return;
  }
  if (!/^\d{10}$/.test(postalCode)) {
    alert('کد پستی باید دقیقاً ۱۰ رقم باشد.');
    return;
  }
  if (!cart.length) {
    alert('سبد خرید خالی است.');
    closeCheckout();
    return;
  }

  const total = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const itemLines = cart.map((item, index) =>
    `${index + 1}. ${item.name} | تعداد: ${item.qty} | مبلغ: ${formatMoney(item.price * item.qty)}`
    );

    const orderCode = 'DB-' + Date.now();

    const message = [
      '❄️ فروشگاه دکتر برودت',
      '━━━━━━━━━━━━━━━━━━',
      `🧾 سفارش جدید | ${orderCode}`,
      '━━━━━━━━━━━━━━━━━━',
      '',
      '👤 مشخصات خریدار',
      `نام: ${fullName}`,
      `موبایل: ${mobile}`,
      `استان: ${province}`,
      `شهر: ${city}`,
      `آدرس: ${address}`,
      `کد پستی: ${postalCode}`,
      '',
      '🛒 اقلام سفارش',
      ...itemLines,
      '',
      '━━━━━━━━━━━━━━━━━━',
      `💰 مبلغ نهایی: ${formatMoney(total)}`,
      `📝 توضیحات: ${notes || 'ندارد'}`,
      '━━━━━━━━━━━━━━━━━━',
      `کد پیگیری: ${orderCode}`
    ].join('\n');



  const whatsappUrl = 'https://wa.me/989197701790?text=' + encodeURIComponent(message);
  const whatsappWindow = window.open(whatsappUrl, '_blank');
  if (!whatsappWindow) window.location.href = whatsappUrl;
});

renderCart();

/* علاقه‌مندی‌ها (ذخیره در خود گوشی) */
const FAV_KEY = 'drBorudatFav';
let favs = [];
try {
  const saved = JSON.parse(localStorage.getItem(FAV_KEY) || '[]');
  if (Array.isArray(saved)) favs = saved.filter(x => x && x.id && typeof x.name === 'string');
} catch (_) { favs = []; }
const saveFavs = () => { try { localStorage.setItem(FAV_KEY, JSON.stringify(favs)); } catch (_) {} };

function favFromCard(card) {
  const img = card.querySelector('.product-image img');
  return {
    id: card.dataset.productId || '',
    name: card.dataset.productName || '',
    price: Number(card.dataset.productPrice) || 0,
    image: img ? img.getAttribute('src') : ''
  };
}

function syncHearts() {
  document.querySelectorAll('.product-card[data-product-id]').forEach(card => {
    const btn = card.querySelector('.favorite');
    if (!btn) return;
    const on = favs.some(f => f.id === card.dataset.productId);
    btn.classList.toggle('selected', on);
    btn.innerHTML = on ? '<i class="fa-solid fa-heart"></i>' : '<i class="fa-regular fa-heart"></i>';
  });
}

function renderFavs() {
  const box = document.getElementById('favItems');
  if (!box) return;
  box.innerHTML = favs.map((f, i) => `
    <article class="cart-row fav-row">
      <div class="fav-main">
        ${f.image ? '<img src="" alt="" data-i="' + i + '">' : ''}
        <div>
          <h3></h3>
          <div class="cart-price">${f.price ? formatMoney(f.price) : 'تماس بگیرید'}</div>
        </div>
      </div>
      <div class="cart-controls">
        <button type="button" class="fav-add" data-fav-action="add" data-index="${i}" aria-label="افزودن به سبد"><i class="fa-solid fa-cart-shopping"></i></button>
        <button type="button" class="cart-remove" data-fav-action="remove" data-index="${i}" aria-label="حذف">×</button>
      </div>
    </article>`).join('');
  box.querySelectorAll('.fav-row').forEach((row, i) => {
    row.querySelector('h3').textContent = favs[i].name;
    const im = row.querySelector('img');
    if (im) { im.src = favs[i].image; im.alt = favs[i].name; }
  });
  document.getElementById('favEmpty')?.classList.toggle('show', favs.length === 0);
}

function openFavs() { document.getElementById('favOverlay')?.classList.add('open'); document.body.classList.add('cart-open'); renderFavs(); }
function closeFavs() { document.getElementById('favOverlay')?.classList.remove('open'); document.body.classList.remove('cart-open'); }

document.addEventListener('click', event => {
  const btn = event.target.closest('.favorite');
  if (btn) {
    const card = btn.closest('.product-card');
    if (!card || !card.dataset.productId) return;
    const item = favFromCard(card);
    const i = favs.findIndex(f => f.id === item.id);
    if (i >= 0) favs.splice(i, 1); else favs.push(item);
    saveFavs(); syncHearts(); renderFavs();
    return;
  }
  const act = event.target.closest('[data-fav-action]');
  if (act) {
    const f = favs[Number(act.dataset.index)];
    if (!f) return;
    if (act.dataset.favAction === 'remove') {
      favs.splice(Number(act.dataset.index), 1);
      saveFavs(); syncHearts(); renderFavs();
    } else if (f.price > 0) {
      const ex = cart.find(c => c.name === f.name && c.price === f.price);
      if (ex) ex.qty += 1; else cart.push({ name: f.name, price: f.price, qty: 1 });
      saveCart(); renderCart(); showToast(f.name + ' به سبد خرید اضافه شد');
    }
    return;
  }
  if (event.target.closest('#closeFav') || event.target === document.getElementById('favOverlay')) closeFavs();
});
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeFavs(); });

$$('.tabs button').forEach(b=>b.onclick=()=>{
 $$('.tabs button').forEach(x=>x.classList.remove('active'));
 b.classList.add('active');
});


$('#backTop').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});

/* DR BORUDAT - PANEL CONNECTED HOMEPAGE */
(() => {
  const featuredTrack = document.getElementById('featuredTrack');
  const latestTrack = document.getElementById('latestTrack');
  const bestTrack = document.getElementById('bestTrack');
  const categoryGrid = document.querySelector('.category-grid');
  const categoryFilter = document.getElementById('categoryFilter');
  const stockFilter = document.getElementById('stockFilter');
  const brandFilter = document.getElementById('brandFilter');
  const blogTrack = document.getElementById('blogTrack');

  if (!featuredTrack || !latestTrack || !bestTrack) return;

  let homepageProducts = [];
  let latestProducts = null;
  let panelCategories = null;
  let bestSections = {};
  let bestMode = 'bestseller';
  let activeCategory = '';

  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[ch]);

  const latinDigits = value => String(value ?? '')
    .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0))
    .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u066C\u060C,]/g, '');

  const toman = value => {
    const n = Number(latinDigits(value));
    return Number.isFinite(n) && n > 0 ? n : 0;
  };

  const faDigits = s => String(s).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  const rialText = value =>
    faDigits(String(Math.round(toman(value) * 10)).replace(/\B(?=(\d{3})+(?!\d))/g, '٬')) +
    ' <span class="unit">ریال</span>';

  const cleanText = value =>
    String(value ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

  async function fetchJson(url, ms) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), ms);
    try {
      const response = await fetch(url, { cache: 'no-store', signal: ctl.signal });
      if (!response.ok) {
        const err = new Error(url + ': HTTP ' + response.status);
        err.status = response.status;
        throw err;
      }
      const data = await response.json();
      if (!data || data.success !== true) throw new Error(url + ': پاسخ نامعتبر');
      return data;
    } finally {
      clearTimeout(timer);
    }
  }

  async function getApi(path) {
    const cacheKey = 'drbApi:' + path;
    let lastError;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        // اول از همین دامنه (پایدار)
        const data = await fetchJson(API_BASE + path, 45000);
        try { localStorage.setItem(cacheKey, JSON.stringify(data)); } catch (_) {}
        return data;
      } catch (error) {
        lastError = error;
        // اگر همین دامنه جواب خطای سرور داد (۵xx) یعنی مشکل از سرور اصلی است؛ وصل‌شدن مستقیم کمکی نمی‌کند
        if (error.status >= 500) break;
        // اگر فانکشن در دسترس نبود (۴۰۴ یا قطعی)، یک بار مستقیم امتحان کن
        try {
          const data = await fetchJson(BACKEND + path, 12000);
          try { localStorage.setItem(cacheKey, JSON.stringify(data)); } catch (_) {}
          return data;
        } catch (error2) {
          lastError = error2;
        }
      }
      if (attempt < 1) await new Promise(resolve => setTimeout(resolve, 1500));
    }
    try {
      const saved = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (saved && saved.success === true) return saved;
    } catch (_) {}
    throw lastError;
  }

  function productCard(product) {
    const name = esc(product.name);
    const image = backendMediaUrl(product.image);
    const imageDirect = directMediaUrl(product.image);
    const price = toman(product.price);
    const stock = Number(latinDigits(product.stock)) || 0;
    const discount = Number(product.discount_percent) || 0;

    return `
      <article class="product-card"
        data-product-id="${esc(product.id)}"
        data-product-name="${name}"
        data-product-price="${price}"
        data-product-category="${esc(product.category)}"
        data-product-stock="${stock}">
        <div class="product-image">
          ${image
            ? `<img src="${esc(image)}" data-direct="${esc(imageDirect)}" alt="${name}" loading="lazy"
                 onerror="if(!this.dataset.retry&&this.dataset.direct&&this.src.indexOf('/img?u=')>-1){this.dataset.retry='1';this.src=this.dataset.direct;return;}this.remove();this.parentElement.classList.add('image-unavailable');this.parentElement.textContent='تصویر محصول در دسترس نیست';">`
            : `<div class="image-unavailable">تصویر محصول ثبت نشده است</div>`}
        </div>
        ${discount > 0
          ? `<span class="discount">${discount.toLocaleString('fa-IR')}٪ تخفیف</span>`
          : (product.is_special ? '<span class="discount">ویژه</span>' : '')}
        <div class="product-actions">
          <button type="button" class="add-cart" aria-label="افزودن به سبد خرید">
            <i class="fa-solid fa-cart-shopping"></i>
          </button>
          <button type="button" class="favorite" aria-label="افزودن به علاقه‌مندی">
            <i class="fa-regular fa-heart"></i>
          </button>
        </div>
        <h3>${name}</h3>
        <p class="price">${price ? rialText(price) : 'تماس بگیرید'}</p>
        ${stock > 0
          ? '<small class="product-stock in">موجود</small>'
          : '<small class="product-stock out">ناموجود</small>'}
      </article>`;
  }

  function renderTrack(track, products, emptyMessage) {
    if (!track) return;
    if (!Array.isArray(products) || !products.length) {
      track.innerHTML = `<p class="homepage-empty">${esc(emptyMessage)}</p>`;
      return;
    }
    track.innerHTML = products.map(productCard).join('');
    syncHearts();
  }

  function renderLatest() {
    const category = activeCategory || categoryFilter?.value || '';
    const stock = stockFilter?.value || '';
    const brand = brandFilter?.value || '';
    let items = [...(latestProducts || homepageProducts)];

    if (brand) items = items.filter(p => String(p.brand || '') === brand);
    if (category) items = items.filter(p => String(p.category || '') === category);
    if (stock === 'yes') items = items.filter(p => Number(latinDigits(p.stock)) > 0);
    if (stock === 'no') items = items.filter(p => !(Number(latinDigits(p.stock)) > 0));

    renderTrack(latestTrack, items, 'محصولی با این مشخصات پیدا نشد.');
    const chip = document.getElementById('activeFilter');
    if (chip) {
      chip.hidden = !activeCategory;
      chip.innerHTML = activeCategory
        ? `<span>دسته‌بندی: ${esc(activeCategory)}</span><button type="button" data-clear-category>نمایش همه ✕</button>`
        : '';
    }
  }

  function renderBest() {
    const section = bestSections[bestMode];
    const messages = {
      bestseller: 'به‌زودی پرفروش‌ترین‌ها اینجا نمایش داده می‌شوند.',
      discounted: 'فعلاً محصول تخفیف‌داری نداریم.',
      newest: 'به‌زودی محصولات جدید اضافه می‌شوند.'
    };

    if (!section || section.active !== true) {
      renderTrack(bestTrack, [], 'این بخش در حال حاضر از پنل غیرفعال است.');
      return;
    }

    renderTrack(bestTrack, section.products || [], messages[bestMode] || messages.newest);
  }

  function renderCategories() {
    let categories = Array.isArray(panelCategories) ? panelCategories : [];

    if (!categories.length) {
      categories = [...new Set(
        homepageProducts.map(p => String(p.category || '').trim()).filter(Boolean)
      )].map(name => ({ name, image_url: '' }));
    }

    if (categoryFilter) {
      const selected = categoryFilter.value;
      categoryFilter.innerHTML =
        '<option value="">همه دسته‌بندی‌ها</option>' +
        categories.map(item =>
          `<option value="${esc(item.name)}">${esc(item.name)}</option>`
        ).join('');
      if (categories.some(item => item.name === selected)) {
        categoryFilter.value = selected;
      }
    }

    if (categoryGrid) {
      categoryGrid.innerHTML = categories.length
        ? categories.map(item => {
            const name = String(item.name || '');
            const image = backendMediaUrl(item.image_url);
            return `<a href="#latest" class="category-banner" data-home-category="${esc(name)}">
              ${image ? `<img src="${esc(image)}" alt="${esc(name)}" loading="lazy">` : ''}
              <div>
                <small>محصولات دکتر برودت</small>
                <h3>${esc(name)}</h3>
                <span>مشاهده محصولات</span>
              </div>
            </a>`;
          }).join('')
        : '<p class="homepage-empty">هنوز دسته‌بندی فعالی در پنل ثبت نشده است.</p>';
    }
  }

  function renderBrands() {
    if (!brandFilter) return;
    const brands = [...new Set(
      homepageProducts.map(p => String(p.brand || '').trim()).filter(Boolean)
    )];
    const selected = brandFilter.value;
    brandFilter.hidden = brands.length === 0;   // تا وقتی برندی ثبت نشده، لیست برند نمایش داده نمی‌شود
    brandFilter.innerHTML = '<option value="">همه برندها</option>' +
      brands.map(b => `<option value="${esc(b)}">${esc(b)}</option>`).join('');
    if (brands.includes(selected)) brandFilter.value = selected;
  }

  function renderMagazine(posts) {
    if (!blogTrack) return;
    const magSection = document.getElementById('magazine');
    if (magSection) magSection.hidden = !(Array.isArray(posts) && posts.length);
    if (!Array.isArray(posts) || !posts.length) return;

    blogTrack.innerHTML = posts.map(post => {
      const title = esc(post.title || 'مطلب مجله');
      const excerpt = esc(cleanText(post.excerpt || post.content).slice(0, 240));
      const content = esc(cleanText(post.content));
      const image = backendMediaUrl(post.image_url);
      let date = '';
      if (post.created_at) {
        const parsed = new Date(post.created_at);
        if (!Number.isNaN(parsed.getTime())) {
          date = parsed.toLocaleDateString('fa-IR', { year: 'numeric', month: 'long', day: 'numeric' });
        }
      }

      return `<article class="blog-card">
        ${image ? `<img src="${esc(image)}" alt="${title}" loading="lazy">` : ''}
        ${date ? `<span class="date">${esc(date)}</span>` : ''}
        <label>مجله دکتر برودت</label>
        <h3>${title}</h3>
        <div class="blog-meta"><span>دکتر برودت</span></div>
        <p>${excerpt}</p>
        ${content && content !== cleanText(post.excerpt)
          ? `<details class="magazine-more"><summary>ادامه مطلب</summary><p>${content}</p></details>`
          : ''}
      </article>`;
    }).join('');
  }

  function updateBestTabs() {
    const tabValues = {
      popular: 'bestseller',
      bestseller: 'bestseller',
      discounted: 'discounted',
      newest: 'newest'
    };

    document.querySelectorAll('.tabs button').forEach(tab => {
      const key = tabValues[tab.dataset.tab] || tab.dataset.tab;
      tab.classList.toggle('active', key === bestMode);
    });
  }

  const HOME_PATHS = [
    '/api/products',
    '/api/categories',
    '/api/latest-products',
    '/api/store-best',
    '/api/slides',
    '/api/magazine'
  ];
  const HOME_TRACKS = [featuredTrack, latestTrack, bestTrack];

  function applyHomepage(results) {
    const productsData = results[0].value;
    homepageProducts = productsData.products.filter(p =>
      p && p.id != null && String(p.name || '').trim()
    );

    renderTrack(
      featuredTrack,
      homepageProducts.filter(p =>
        p.is_special === true || p.is_special === 1 || p.is_special === 'true'
      ),
      'به‌زودی محصولات ویژه اینجا قرار می‌گیرند.'
    );

    if (results[1].status === 'fulfilled' &&
        Array.isArray(results[1].value.categories)) {
      panelCategories = results[1].value.categories;
    }

    if (results[2].status === 'fulfilled' &&
        Array.isArray(results[2].value.products)) {
      latestProducts = results[2].value.products;
    }

    if (results[3].status === 'fulfilled' &&
        results[3].value.sections) {
      bestSections = results[3].value.sections;
    } else {
      console.warn('Store-best API is not available yet:', results[3].reason);
    }

    if (results[4].status === 'fulfilled' &&
        Array.isArray(results[4].value.slides)) {
      renderPanelSlides(results[4].value.slides);
    }

    if (results[5].status === 'fulfilled' &&
        Array.isArray(results[5].value.posts)) {
      renderMagazine(results[5].value.posts);
    } else {
      console.warn('Magazine API is not available yet:', results[5].reason);
    }

    renderCategories();
    renderBrands();
    renderLatest();
    updateBestTabs();
    renderBest();
  }

  const readHomeCache = path => {
    try {
      const saved = JSON.parse(localStorage.getItem('drbApi:' + path) || 'null');
      return saved && saved.success === true ? saved : null;
    } catch (_) { return null; }
  };
  const homeSignature = list =>
    JSON.stringify(list.map(x => x.status === 'fulfilled' ? x.value : null));
  let homeRetries = 0;

  async function loadHomepage() {
    // ۱) اگر قبلاً داده ذخیره شده، همان لحظه نشان بده
    const cachedResults = HOME_PATHS.map(path => {
      const saved = readHomeCache(path);
      return saved ? { status: 'fulfilled', value: saved } : { status: 'rejected' };
    });
    const hasCache = cachedResults[0].status === 'fulfilled' &&
      Array.isArray(cachedResults[0].value.products);

    if (hasCache) applyHomepage(cachedResults);
    else HOME_TRACKS.forEach(track => {
      track.innerHTML = '<p class="homepage-empty">در حال بارگذاری...</p>';
    });

    // ۲) نسخه تازه را بگیر؛ محصولات به‌محض رسیدن نشان داده شوند، بقیه هر کدام که رسید اضافه شود
    const live = HOME_PATHS.map(() => ({ status: 'pending' }));
    let drawn = false, timer = null;
    const redraw = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (live[0].status !== 'fulfilled') return;
        const merged = live.map((x, i) => x.status === 'fulfilled' ? x : cachedResults[i]);
        if (drawn || !hasCache || homeSignature(merged) !== homeSignature(cachedResults)) {
          applyHomepage(merged);
          drawn = true;
        }
      }, 60);
    };

    await Promise.all(HOME_PATHS.map((path, i) =>
      getApi(path).then(
        value => { live[i] = { status: 'fulfilled', value }; redraw(); },
        reason => { live[i] = { status: 'rejected', reason }; }
      )
    ));

    const ok = live[0].status === 'fulfilled' && Array.isArray(live[0].value.products);
    if (ok || hasCache) return;

    console.error('Homepage products API:', live[0].reason);
    HOME_TRACKS.forEach(track => {
      track.innerHTML = '<p class="homepage-empty">محصولات الان بارگذاری نشد. <button type="button" class="retry-btn" onclick="location.reload()">تلاش دوباره</button></p>';
    });
    if (homeRetries++ < 4) setTimeout(loadHomepage, 8000);
  }

  document.addEventListener('click', event => {
    const addButton = event.target.closest('.add-cart');
    if (addButton) {
      const card = addButton.closest('.product-card');
      if (!card) return;

      event.preventDefault();
      event.stopPropagation();

      const name = card.dataset.productName || '';
      const price = toman(card.dataset.productPrice);

      if (!name || !price) {
        alert('قیمت این محصول در پنل ثبت نشده است.');
        return;
      }

      const existing = cart.find(item =>
        item.name === name && item.price === price
      );

      if (existing) existing.qty += 1;
      else cart.push({ name, price, qty: 1 });

      saveCart();
      renderCart();
      showToast(name + ' به سبد خرید اضافه شد');
      return;
    }

    const categoryLink = event.target.closest('[data-home-category]');
    if (categoryLink) {
      const category = categoryLink.dataset.homeCategory;
      activeCategory = category;
      if (categoryFilter) categoryFilter.value = category;
      renderLatest();
    }
  });

  document.addEventListener('click', event => {
    const tab = event.target.closest('.tabs button');
    if (!tab) return;

    const map = {
      popular: 'bestseller',
      bestseller: 'bestseller',
      discounted: 'discounted',
      newest: 'newest'
    };

    bestMode = map[tab.dataset.tab] || 'bestseller';
    updateBestTabs();
    renderBest();
  });

  document.addEventListener('click', event => {
    if (event.target.closest('[data-clear-category]')) {
      activeCategory = '';
      renderLatest();
    }
  });

  // ----- search -----
  const searchOverlay = document.getElementById('searchOverlay');
  const searchInput = document.getElementById('searchInput');
  const searchResults = document.getElementById('searchResults');
  const normFa = v => latinDigits(String(v ?? '')).toLowerCase()
    .replace(/[يى]/g, 'ی').replace(/ك/g, 'ک').replace(/[\u200c\s]+/g, ' ').trim();

  function allProducts() {
    const map = new Map();
    const add = list => (list || []).forEach(p => {
      if (p && p.id != null && String(p.name || '').trim() && !map.has(String(p.id))) map.set(String(p.id), p);
    });
    add(homepageProducts);
    add(latestProducts);
    Object.values(bestSections || {}).forEach(sec => add(sec && sec.products));
    return [...map.values()];
  }

  function runSearch() {
    const q = normFa(searchInput.value);
    if (!q) {
      searchResults.innerHTML = '<p class="homepage-empty">نام محصول یا دسته‌بندی را بنویسید.</p>';
      return;
    }
    const words = q.split(' ');
    const found = allProducts().filter(p => {
      const hay = normFa([p.name, p.category, p.brand].join(' '));
      return words.every(w => hay.includes(w));
    });
    searchResults.innerHTML = found.length
      ? `<div class="search-grid">${found.map(productCard).join('')}</div>`
      : '<p class="homepage-empty">محصولی با این نام پیدا نشد. می‌توانید از «تماس با ما» سؤال کنید.</p>';
    syncHearts();
  }

  function openSearch() {
    if (!searchOverlay) return;
    searchOverlay.hidden = false;
    document.body.classList.add('search-open');
    runSearch();
    setTimeout(() => searchInput.focus(), 50);
  }
  function closeSearch() {
    if (!searchOverlay) return;
    searchOverlay.hidden = true;
    document.body.classList.remove('search-open');
  }
  document.getElementById('searchBtn')?.addEventListener('click', openSearch);
  document.getElementById('closeSearch')?.addEventListener('click', closeSearch);
  searchOverlay?.addEventListener('click', e => { if (e.target === searchOverlay) closeSearch(); });
  searchInput?.addEventListener('input', runSearch);
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSearch(); });

  categoryFilter?.addEventListener('change', renderLatest);
  stockFilter?.addEventListener('change', renderLatest);
  brandFilter?.addEventListener('change', renderLatest);

  document.getElementById('filterBtn')?.addEventListener('click', event => {
    event.preventDefault();
    renderLatest();
    document.getElementById('latest')?.scrollIntoView({ behavior: 'smooth' });
  });

  loadHomepage();
})();

(() => {
  const bt = document.getElementById('backTop');
  if (!bt) return;
  const sync = () => bt.classList.toggle('show', window.scrollY > 400);
  window.addEventListener('scroll', sync, { passive: true });
  sync();
})();

/* مخفی‌کردن فلش‌های کناری وقتی چیزی برای اسکرول نیست */
(() => {
  const sync = () => $$('.section-arrows').forEach(box => {
    const btn = box.querySelector('[data-scroll]');
    const track = btn && document.getElementById(btn.dataset.scroll);
    if (track) box.classList.toggle('no-scroll', track.scrollWidth <= track.clientWidth + 6);
  });
  $$('.product-track,.blog-track').forEach(t => new MutationObserver(sync).observe(t, { childList: true }));
  window.addEventListener('resize', sync);
  window.addEventListener('load', sync);
  sync(); setTimeout(sync, 800); setTimeout(sync, 2500);
})();


// ===== AC outdoor unit: opens by itself, tap a part =====
(function () {
  const st = document.getElementById('acStage');
  const info = document.getElementById('explorerInfo');
  if (!st || !info) return;
  const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pieces = Array.from(st.querySelectorAll('.ac-piece'));
  const T = {
    lid: { name: 'درپوش بالایی', cat: 'قطعات کولر گازی', text: 'بالای واحد بیرونی را می‌پوشاند و قطعات داخلی را از باران و گرد و غبار محافظت می‌کند.' },
    side: { name: 'پنل کناری', cat: 'قطعات کولر گازی', text: 'کنار واحد را می‌پوشاند و شیرهای سرویس و برد الکترونیکی را محافظت می‌کند.' }
  };
  // rectangles in % of the stage: x0,x1,y0,y1
  const R = [
    { n: 'فن (پروانه)', c: 'قطعات کولر گازی', t: 'هوا را از روی کندانسور عبور می‌دهد تا گرمای گاز مبرد به بیرون منتقل شود.', r: [20, 49, 36, 82] , e: 1 },
    { n: 'کندانسور', c: 'قطعات کولر گازی', t: 'مبدل حرارتی با لوله‌های مسی و پره‌های آلومینیومی که گاز داغ را خنک می‌کند و به مایع تبدیل می‌کند.', r: [19, 51, 33, 87] },
    { n: 'برد الکترونیکی', c: 'قطعات الکترونیکی', t: 'مغز کنترل کولر؛ فرمان کمپرسور و فن را بر اساس دمای تنظیم‌شده مدیریت می‌کند.', r: [61.7, 76.7, 33, 45.6] },
    { n: 'خازن', c: 'قطعات الکترونیکی', t: 'به راه‌اندازی و کار پایدار موتور کمپرسور و فن کمک می‌کند.', r: [70.7, 75.6, 46, 57.6] },
    { n: 'کمپرسور', c: 'قطعات کولر گازی', t: 'قلب کولر گازی؛ گاز مبرد را فشرده می‌کند و آن را در مدار به گردش درمی‌آورد.', r: [55.8, 65.3, 50, 84] },
    { n: 'آکومولاتور', c: 'قطعات کولر گازی', t: 'مایع مبرد را از گاز جدا می‌کند تا فقط گاز وارد کمپرسور شود و به آن آسیب نرسد.', r: [65.3, 72, 64.8, 78.4] },
    { n: 'لوله‌های مسی', c: 'گاز مبرد', t: 'مسیر گردش گاز مبرد بین کمپرسور، کندانسور و واحد داخلی را می‌سازند.', r: [72, 79, 58, 85] },
    { n: 'شیرهای سرویس', c: 'گاز مبرد', t: 'محل اتصال لوله‌های واحد داخلی به واحد بیرونی و دسترسی برای شارژ گاز.', r: [80.3, 85, 67, 82] },
    { n: 'شاسی و پایه', c: 'قطعات کولر گازی', t: 'تمام قطعات روی این پایه محکم می‌شوند و واحد با آن روی دیوار یا زمین نصب می‌شود.', r: [18, 81, 91, 100] }
  ];
  const first = info.innerHTML;
  let open = false, timer = null, hold = false, vis = false, canv = null;
  const set = o => { open = o; st.classList.toggle('open', o); };
  function loop() {
    clearTimeout(timer);
    if (hold || !vis) return;
    timer = setTimeout(() => { set(!open); loop(); }, open ? 8000 : 2600);
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => {
      vis = es[0].isIntersecting;
      if (vis && !hold && !open) timer = setTimeout(() => { set(true); loop(); }, 900);
      else if (vis) loop(); else clearTimeout(timer);
    }, { threshold: 0.4 }).observe(st);
  } else { vis = true; set(true); }
  function prep() {
    if (canv) return Promise.resolve();
    return Promise.all(pieces.map(img => new Promise(res => {
      const go = () => { const c = document.createElement('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; c.getContext('2d').drawImage(img, 0, 0); res(c); };
      img.complete && img.naturalWidth ? go() : img.addEventListener('load', go, { once: true });
    }))).then(cs => { canv = cs; });
  }
  function show(p) {
    info.innerHTML = `<b>${esc(p.name)}</b><p>${esc(p.text)}</p>` +
      `<a href="#latest" class="explorer-link" data-home-category="${esc(p.cat)}">مشاهده محصولات «${esc(p.cat)}»</a>`;
  }
  st.addEventListener('click', e => {
    const b = st.getBoundingClientRect();
    const px = e.clientX, py = e.clientY;
    const X = (px - b.left) / b.width * 100, Y = (py - b.top) / b.height * 100;
    hold = true; clearTimeout(timer);
    prep().then(() => {
      for (let i = pieces.length - 1; i >= 0; i--) {
        const r = pieces[i].getBoundingClientRect();
        const c = canv[i];
        const cx = Math.floor((px - r.left) / r.width * c.width), cy = Math.floor((py - r.top) / r.height * c.height);
        if (cx < 0 || cy < 0 || cx >= c.width || cy >= c.height) continue;
        const d = c.getContext('2d').getImageData(Math.max(0, cx - 3), Math.max(0, cy - 3), 7, 7).data;
        let ok = false; for (let k = 3; k < d.length; k += 4) if (d[k] > 60) { ok = true; break; }
        if (ok) { show(T[pieces[i].dataset.k] ? { ...T[pieces[i].dataset.k] } : {}); return afterTap(); }
      }
      if (!open) { set(true); return afterTap(true); }
      let best = null, area = 1e9;
      R.forEach(p => {
        const [x0, x1, y0, y1] = p.r;
        if (X >= x0 && X <= x1 && Y >= y0 && Y <= y1) {
          const a = (x1 - x0) * (y1 - y0);
          if (a < area) { area = a; best = p; }
        }
      });
      if (best) { show({ name: best.n, cat: best.c, text: best.t }); return afterTap(); }
      info.innerHTML = first; set(false); afterTap();
    });
  });
  function afterTap(keepOpen) {
    clearTimeout(timer);
    timer = setTimeout(() => { hold = false; loop(); }, 14000);
  }
})();
