/* رندر کاتالوگ؛ داده‌ها در data.js هستند و این فایل را لازم نیست تغییر دهید. */
(function () {
  var C = window.CATALOG_CONFIG, PARTS = window.CATALOG_PARTS;
  var main = document.getElementById('parts');
  var nav = document.getElementById('index-list');
  var count = document.getElementById('part-count');

  /* ارقام فارسی؛ اعداد چسبیده به حروف لاتین (R410A, 450VAC) دست‌نخورده می‌مانند */
  var FA = '۰۱۲۳۴۵۶۷۸۹';
  function fa(v) {
    return String(v).replace(/(?<![A-Za-z0-9])\d+(?![A-Za-z])/g, function (m) {
      return m.replace(/\d/g, function (d) { return FA[d]; });
    });
  }
  function esc(v) {
    return fa(v).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  function num(i) { return fa(String(i + 1).padStart(2, '0')); }

  var owner = C.engineer ? C.brand + ' · ' + C.engineer : C.brand;

  function wa(title) {
    var t = 'سلام، برای «' + title + '» استعلام قیمت می‌خواستم.';
    return 'https://wa.me/' + C.whatsapp + '?text=' + encodeURIComponent(t);
  }

  function list(items, cls) {
    return '<ul class="' + cls + '">' + items.map(function (t) {
      return '<li>' + esc(t) + '</li>';
    }).join('') + '</ul>';
  }

  function dl(rows) {
    return '<dl class="facts">' + rows.map(function (r) {
      return '<div><dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd></div>';
    }).join('') + '</dl>';
  }

  function table(t) {
    return '<div class="datasheet"><h4>' + esc(t.title) + '</h4><table><thead><tr>' +
      t.head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') +
      '</tr></thead><tbody>' +
      t.rows.map(function (r) {
        return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
      }).join('') + '</tbody></table>' +
      (t.foot ? '<p class="foot">' + esc(t.foot) + '</p>' : '') + '</div>';
  }

  function viewerBox(p, i) {
    var wm = '<div class="wm" aria-hidden="true"></div>' +
      '<div class="wm-corner" aria-hidden="true">' + esc(owner) + ' · ' + esc(C.site) + '</div>';
    return '<div class="viewer" data-viewer="' + p.id + '">' +
      '<div class="viewer-slot" data-slot></div>' +
      wm +
      '<div class="viewer-tools" data-tools hidden>' +
        '<button type="button" data-view="reset">نمای اولیه</button>' +
        '<button type="button" data-view="top">از بالا</button>' +
        '<button type="button" data-view="side">از کنار</button>' +
      '</div>' +
      '</div>' + (p.modelNote ? '<p class="model-note">' + esc(p.modelNote) + '</p>' : '');
  }

  function placeholder(p, v) {
    var name = v ? v.name : p.title;
    return '<div class="soon"><span>' + esc(p.en) + '</span><b>' + esc(name) + '</b>' +
      '<p>مدل سه‌بعدی این قطعه در مرحله‌ی ساخت است.</p></div>';
  }

  function section(p, i) {
    var h = '<section class="part" id="' + p.id + '" data-part="' + p.id + '">';
    h += '<header class="part-head"><span class="no">' + num(i) + '</span>' +
      '<div><h2>' + esc(p.title) + '</h2><span class="en">' + esc(p.en) + '</span></div></header>';
    h += '<div class="part-body">';
    h += '<div class="col-visual">' + viewerBox(p, i) + '</div>';
    h += '<div class="col-text">';
    h += '<p class="lead">' + esc(p.lead) + '</p>';

    if (p.variants) {
      h += '<div class="tabs" role="tablist" aria-label="انواع ' + esc(p.title) + '">';
      p.variants.forEach(function (v, k) {
        h += '<button type="button" role="tab" class="tab" data-tab="' + v.id + '" aria-selected="' +
          (k === 0) + '">' + esc(v.name) + '</button>';
      });
      h += '</div>';
      p.variants.forEach(function (v, k) {
        h += '<div class="variant" role="tabpanel" data-variant="' + v.id + '"' + (k ? ' hidden' : '') + '>' +
          '<div class="vtag">' + esc(v.tag) + '</div><p>' + esc(v.text) + '</p>' + dl(v.rows) + '</div>';
      });
      if (p.table) h += table(p.table);
    } else {
      h += '<p class="single-text">' + esc(p.text) + '</p>';
      if (p.table) h += table(p.table);
    }

    h += '<div class="twin">' +
      '<div><h3>علائم خرابی</h3>' + list(p.symptoms, 'marks') + '</div>' +
      '<div><h3>راهنمای انتخاب</h3>' + list(p.guide, 'steps') + '</div></div>';

    h += '<div class="inquiry"><h3>برای استعلام قیمت این را بگویید</h3><div class="chips">' +
      p.specs.map(function (s) { return '<span>' + esc(s) + '</span>'; }).join('') + '</div>' +
      '<div class="actions"><a class="btn primary" target="_blank" rel="noopener" href="' + wa(p.title) + '">استعلام در واتساپ</a>' +
      '<a class="btn" href="/shop.html">مشاهده‌ی فروشگاه</a></div></div>';

    h += '</div></div></section>';
    return h;
  }

  main.innerHTML = PARTS.map(section).join('');
  nav.innerHTML = PARTS.map(function (p, i) {
    return '<li><a href="#' + p.id + '" data-nav="' + p.id + '"><i>' + num(i) + '</i>' + esc(p.title) + '</a></li>';
  }).join('');
  if (count) count.textContent = fa(PARTS.length);

  /* ───── مدل سه‌بعدی ───── */
  function mount(partEl, p, variantId) {
    var slot = partEl.querySelector('[data-slot]');
    var tools = partEl.querySelector('[data-tools]');
    var variant = p.variants && p.variants.filter(function (v) { return v.id === variantId; })[0];
    var src = p.models ? p.models[variantId]
      : (p.model && (!p.variants || !p.modelFor || p.modelFor === variantId) ? p.model : null);
    var has = !!src;
    if (!has) {
      slot.innerHTML = placeholder(p, variant);
      tools.hidden = true;
      return;
    }
    var cur = slot.querySelector('model-viewer');
    if (cur && cur.getAttribute('src') === src) { tools.hidden = false; return; }
    slot.innerHTML = '';
    var mv = document.createElement('model-viewer');
    var set = {
      src: src,
      alt: 'مدل سه‌بعدی ' + p.title,
      'camera-controls': '', 'auto-rotate': '',
      'auto-rotate-delay': '1500', 'rotation-per-second': '16deg',
      'interaction-prompt': 'none', 'shadow-intensity': '1', exposure: '1.1',
      'touch-action': 'pan-y', loading: 'eager'
    };
    if (p.id === 'compressor') {
      set['field-of-view'] = '45deg';
      set['camera-orbit'] = '35deg 70deg 10m';
      set['min-camera-orbit'] = 'auto auto 2m';
      set['max-camera-orbit'] = 'auto auto 12m';
    }
    Object.keys(set).forEach(function (k) { mv.setAttribute(k, set[k]); });
    slot.innerHTML = '<div class="loading">در حال بارگذاری مدل…</div>';
    slot.appendChild(mv);
    mv.addEventListener('load', function () {
      var l = slot.querySelector('.loading'); if (l) l.remove();
      try { mv.dataset.r = mv.getCameraOrbit().radius; } catch (e) {}
      tools.hidden = false;
    });
    setTimeout(function () {
      if (slot.querySelector('.loading')) {
        slot.innerHTML = '<div class="soon"><b>مدل بارگذاری نشد</b><p>اتصال اینترنت را بررسی و صفحه را دوباره باز کنید.</p></div>';
      }
    }, 20000);
    mv.addEventListener('error', function () {
      slot.innerHTML = '<div class="soon"><b>مدل بارگذاری نشد</b><p>اتصال اینترنت را بررسی و صفحه را دوباره باز کنید.</p></div>';
    });
  }

  var partEls = {};
  PARTS.forEach(function (p) {
    var el = document.getElementById(p.id);
    partEls[p.id] = el;
    el.dataset.current = p.variants ? p.variants[0].id : '';

    /* تب‌ها */
    el.addEventListener('click', function (e) {
      var tab = e.target.closest('.tab');
      if (tab) {
        var id = tab.dataset.tab;
        el.dataset.current = id;
        el.querySelectorAll('.tab').forEach(function (t) { t.setAttribute('aria-selected', t === tab); });
        el.querySelectorAll('.variant').forEach(function (v) { v.hidden = v.dataset.variant !== id; });
        if (el.dataset.mounted) mount(el, p, id);
        return;
      }
      var btn = e.target.closest('[data-view]');
      if (btn) {
        var mv = el.querySelector('model-viewer'); if (!mv) return;
        var r = mv.dataset.r ? mv.dataset.r + 'm' : 'auto';
        var views = { reset: '35deg 70deg ', top: '0deg 10deg ', side: '90deg 90deg ' };
        mv.cameraOrbit = views[btn.dataset.view] + r;
      }
    });
  });

  /* بارگذاری مدل فقط وقتی بخش نزدیک صفحه‌ی نمایش شد */
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target, p = PARTS.filter(function (x) { return x.id === el.id; })[0];
        el.dataset.mounted = '1';
        mount(el, p, el.dataset.current);
        io.unobserve(el);
      });
    }, { rootMargin: '300px 0px' });
    PARTS.forEach(function (p) { io.observe(partEls[p.id]); });

    /* هایلایت فهرست */
    var links = {};
    nav.querySelectorAll('a').forEach(function (a) { links[a.dataset.nav] = a; });
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          Object.keys(links).forEach(function (k) { links[k].classList.remove('on'); });
          links[en.target.id].classList.add('on');
          var a = links[en.target.id];
          if (a.scrollIntoView && window.innerWidth < 900) {
            var box = nav.parentElement;
            box.scrollTo({ left: a.offsetLeft - box.clientWidth / 2 + a.clientWidth / 2, behavior: 'smooth' });
          }
        }
      });
    }, { rootMargin: '-35% 0px -60% 0px' });
    PARTS.forEach(function (p) { spy.observe(partEls[p.id]); });
  } else {
    PARTS.forEach(function (p) { partEls[p.id].dataset.mounted = '1'; mount(partEls[p.id], p, partEls[p.id].dataset.current); });
  }

  /* واترمارک: تکرار نام برند و مهندس */
  var svg = "<svg xmlns='http://www.w3.org/2000/svg' width='260' height='150'><text x='130' y='78' text-anchor='middle' " +
    "font-family='Vazirmatn,Tahoma,sans-serif' font-size='15' font-weight='700' fill='#14224d' " +
    "transform='rotate(-22 130 75)'>" + owner.replace(/&/g, '&amp;') + "</text></svg>";
  document.documentElement.style.setProperty('--wm', 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")');

  if (C.credits && C.credits.length) {
    var cr = document.getElementById('credits');
    cr.textContent = C.credits.join(' · ');
    cr.hidden = false;
  }
  document.getElementById('copy-line').textContent = '© ' + fa(C.year) + ' ' + owner + ' · ' + C.site;
})();
