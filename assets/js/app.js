/* Fabrilife — storefront app logic */
(function () {
  'use strict';

  var PRODUCTS = window.FL_PRODUCTS || [];
  var TAX = window.FL_TAXONOMY || {};
  var STORE_KEY = 'fl_store_v1';

  /* ---------------- helpers ---------------- */
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  function money(n) {
    n = Number(n) || 0;
    return '৳' + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }
  function plain(n) { return (Number(n) || 0).toFixed(0); }

  function getStore() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; }
    catch (e) { return {}; }
  }
  function saveStore(s) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) {}
  }
  function cart() { var s = getStore(); return s.cart || []; }
  function wishlist() { var s = getStore(); return s.wishlist || []; }
  function setCart(c) { var s = getStore(); s.cart = c; saveStore(s); paintCounts(); }
  function setWishlist(w) { var s = getStore(); s.wishlist = w; saveStore(s); paintCounts(); }

  function paintCounts() {
    var c = cart().reduce(function (a, x) { return a + x.qty; }, 0);
    var w = wishlist().length;
    $$('[data-cart-count]').forEach(function (el) {
      el.textContent = c;
      el.classList.toggle('show', c > 0);
      if (!el.closest('.mobile-bottom-nav')) el.style.display = c ? '' : 'none';
    });
    $$('[data-wish-count]').forEach(function (el) {
      el.textContent = w;
      el.classList.toggle('show', w > 0);
      if (!el.closest('.mobile-head')) el.style.display = w ? '' : 'none';
    });
    $$('[data-wish-text]').forEach(function (el) { el.textContent = 'Wishlist' + (w ? ' (' + w + ')' : ''); });
  }

  function toast(msg) {
    var t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._t);
    t._t = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }

  function bySlug(slug) {
    for (var i = 0; i < PRODUCTS.length; i++) if (PRODUCTS[i].slug === slug) return PRODUCTS[i];
    return null;
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function imgPath(url) {
    if (!url) return 'assets/img/products/placeholder.svg';
    var f = url.split('/').pop();
    if (url.indexOf('/products/') === 0) return 'assets/img/products/' + f;
    if (url.indexOf('/image-gallery/') === 0) return 'assets/img/gallery/' + f;
    return url;
  }
  function pick(p, i) { return imgPath((p.imgs && p.imgs[i]) || p.img); }

  /* ---------------- product card ---------------- */
  function productCard(p, opts) {
    opts = opts || {};
    var old = p.was ? '<del>' + money(p.was) + '</del>' : '';
    var badges = '';
    if (p.disc) badges += '<span class="badge-discount">' + esc(p.disc) + '</span>';
    if (opts.showFree !== false && p.free) badges += '<span class="badge-free">Free Delivery</span>';
    var inWish = wishlist().indexOf(p.slug) > -1;
    var href = 'product.html?slug=' + encodeURIComponent(p.slug);
    return '' +
      '<div class="product-card' + (opts.simple ? ' simple' : '') + '" data-slug="' + esc(p.slug) + '">' +
        '<a class="tile-link" href="' + href + '">' +
          '<div class="thumb">' +
            '<img src="' + pick(p, 0) + '" alt="' + esc(p.name) + '" loading="lazy">' +
            badges +
            '<span class="price-chip">' + money(p.price) + ' ' + old + '</span>' +
          '</div>' +
        '</a>' +
        '<button class="wish-btn' + (inWish ? ' on' : '') + '" data-wish="' + esc(p.slug) + '" title="Add to wishlist">&#9829;</button>' +
        '<div class="pname">' + esc(p.name) + '</div>' +
        '<div class="pprice">' + money(p.price) + ' ' + old + '</div>' +
      '</div>';
  }

  function viewMoreTile(href, label) {
    return '<a class="view-more" href="' + href + '" style="min-height:180px">' + (label || 'View More') + '</a>';
  }

  document.addEventListener('click', function (e) {
    var w = e.target.closest ? e.target.closest('[data-wish]') : null;
    if (w) {
      e.preventDefault();
      var slug = w.getAttribute('data-wish');
      var list = wishlist();
      var i = list.indexOf(slug);
      if (i > -1) { list.splice(i, 1); w.classList.remove('on'); toast('Removed from wishlist'); }
      else { list.push(slug); w.classList.add('on'); toast('Added to wishlist'); }
      setWishlist(list);
    }
  });

  /* ---------------- generic UI ---------------- */
  function initAccordions() {
    $$('.acc-head').forEach(function (h) {
      h.addEventListener('click', function () {
        h.parentElement.classList.toggle('open');
      });
    });
    $$('.filter-head').forEach(function (h) {
      h.addEventListener('click', function () { h.parentElement.classList.toggle('open'); });
    });
  }
  function initReveal() {
    var els = $$('.reveal');
    if (!('IntersectionObserver' in window) || !els.length) {
      els.forEach(function (el) { el.classList.add('in'); }); return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -60px 0px' });
    els.forEach(function (el) { io.observe(el); });
  }
  function initNewsletter() {
    $$('[data-newsletter]').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = f.querySelector('input');
        if (!input.value || !/.+@.+\..+/.test(input.value)) { toast('Please enter a valid email'); return; }
        input.value = '';
        toast('Thanks for subscribing!');
      });
    });
  }
  function initTabs() {
    $$('.tabs').forEach(function (t) {
      $$('button', t).forEach(function (b) {
        b.addEventListener('click', function () {
          $$('button', t).forEach(function (x) { x.classList.remove('active'); });
          b.classList.add('active');
          var id = b.getAttribute('data-tab');
          $$('[data-tab-panel]').forEach(function (p) {
            p.classList.toggle('hidden', p.getAttribute('data-tab-panel') !== id);
          });
        });
      });
    });
  }
  function initMobileNav() {
    var btn = $('#navToggle');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var open = document.body.classList.toggle('nav-open');
      if (open) window.scrollTo(0, 0);
    });
    $$('.main-nav .nav-item > a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (!document.body.classList.contains('nav-open')) return;
        if (window.innerWidth > 980) return;
        var item = a.parentElement;
        if (!item.querySelector('.mega')) return;
        e.preventDefault();
        var wasOpen = item.classList.contains('open');
        $$('.main-nav .nav-item').forEach(function (x) { x.classList.remove('open'); });
        if (!wasOpen) item.classList.add('open');
      });
    });
  }

  /* ---------------- HOME ---------------- */
  function renderHome() {
    var wrap = $('#homeContent');
    if (!wrap) return;
    var byBucket = function (b, n) {
      return PRODUCTS.filter(function (p) { return p.buckets.indexOf(b) > -1; }).slice(0, n || 8);
    };
    var grid = function (list, extra) {
      var h = '<div class="grid-6">';
      list.forEach(function (p) { h += productCard(p, { simple: true }); });
      if (extra) h += extra;
      h += '</div>';
      return h;
    };

    var html = '';

    /* NEW ARRIVAL */
    html += '<section class="section"><div class="container">';
    html += '<div class="section-head reveal"><h2>New Arrival</h2></div>';
    html += '<div class="reveal" style="margin-top:18px">' + grid(byBucket('New Arrival', 11), viewMoreTile('shop.html?cat=New%20Arrival')) + '</div>';
    html += '</div></section>';

    /* About */
    html += '<section class="about reveal"><div class="container"><div class="about-inner" style="display:grid;grid-template-columns:1.25fr 1fr;gap:40px;align-items:center">';
    html += '<div><h2>Fabrilife <span class="chev">&#8250;</span></h2>';
    html += '<h3>Because comfort and confidence go hand in hand.</h3>';
    html += '<p>We focus on carefully selecting the best clothing that is comfortable, looks great, and makes you confident. Apart from the fabric, design and fit, we go through strict quality control parameters to give you what you truly deserve. The power of a good outfit is how it can influence your perception of yourself.</p>';
    html += '<p style="margin-bottom:18px"><a class="btn" href="about-us.html">About Us</a></p></div>';
    html += '<div><img src="assets/img/about.png" alt="Fabrilife fabrics"></div>';
    html += '</div></div></section>';

    /* Showcases */
    var showcases = [
      { bucket: 'Men', type: 'Polo T-shirt', label: 'Designer Polo', href: 'shop.html?cat=Men&type=Polo%20T-shirt' },
      { bucket: 'Women', type: 'Kurti', label: 'Kurti, Tunic & Tops', href: 'shop.html?cat=Women&type=Kurti' },
      { bucket: 'Men', type: 'Panjabi', label: 'Panjabi', href: 'shop.html?cat=Men&type=Panjabi' },
      { bucket: 'Winterwear', type: 'Hoodie', label: 'Winter Hoodies', href: 'shop.html?cat=Winterwear&type=Hoodie' },
      { bucket: 'Kids', type: 'Hoodie', label: 'Little Ones', href: 'shop.html?cat=Kids&type=Hoodie' },
      { bucket: 'Women', type: 'Half Sleeve T-shirt', label: "Women's Designer T-shirts", href: 'shop.html?cat=Women&type=Half%20Sleeve%20T-shirt' },
      { bucket: 'Sports', type: 'Jersey', label: 'Football Jerseys', href: 'shop.html?cat=Sports&type=Jersey' }
    ];
    showcases.forEach(function (s) {
      var list = PRODUCTS.filter(function (p) {
        return p.buckets.indexOf(s.bucket) > -1 && p.type === s.type;
      }).slice(0, 7);
      if (list.length < 3) {
        list = PRODUCTS.filter(function (p) { return p.buckets.indexOf(s.bucket) > -1; }).slice(0, 7);
      }
      if (!list.length) return;
      html += '<section class="showcase"><div class="container"><div class="showcase-inner" style="display:grid;grid-template-columns:1fr 1.9fr;gap:16px">';
      html += '<a class="showcase-banner" href="' + s.href + '"><img src="' + pick(list[0], 0) + '" alt="' + esc(s.label) + '"><span class="tl-label">' + esc(s.label) + '</span></a>';
      html += '<div class="showcase-grid">';
      list.slice(0, 7).forEach(function (p) { html += productCard(p, { simple: true }); });
      html += viewMoreTile(s.href);
      html += '</div></div></div></section>';
    });

    /* Socks teal banner */
    var socks = PRODUCTS.filter(function (p) { return p.type === 'Socks'; }).slice(0, 7);
    if (socks.length) {
      html += '<section class="section"><div class="container">';
      html += '<div class="section-head teal reveal"><h2>Premium Antibacterial Socks</h2><div class="sub"><a href="shop.html?type=Socks">Visit Store &rsaquo;</a></div></div>';
      html += '<div class="reveal" style="margin-top:18px">' + grid(socks, viewMoreTile('shop.html?type=Socks')) + '</div>';
      html += '</div></section>';
    }

    /* Bulk order */
    html += '<section class="bulk"><div class="container"><div class="bulk-inner">';
    html += '<div><h2>Bulk Order / Wholesale</h2><p>We provide plain t-shirts and apparel for all your custom branding needs from the top brands worldwide at unbeatable wholesale prices. With no minimum orders, everyone can enjoy the benefits of buying bulk t-shirts without ordering bulk quantities.</p><a class="btn teal" href="corporate.html">Work with us</a></div>';
    html += '<div><img src="assets/img/bulk.jpg" alt="Bulk order" style="border-radius:4px"></div>';
    html += '</div></div></section>';

    /* Clients */
    var clients = '';
    for (var i = 1; i <= 54; i++) clients += '<img src="assets/img/clients/' + i + '.jpg" alt="client ' + i + '" loading="lazy">';
    html += '<section class="clients"><div class="container"><h3>Work with us Today</h3>';
    html += '<p>We are the official merchandising partner of <img src="assets/img/clients/gp.png" alt="Grameenphone" style="height:26px;display:inline-block;vertical-align:middle"> and are proud to work with over a thousand brands and organizations that we call friends.</p>';
    html += '<div class="client-grid">' + clients + '</div></div></section>';

    /* Affiliate */
    html += '<section class="affiliate"><div class="container" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:18px">';
    html += '<div><h3>Earn Money — Join Fabrisquad</h3><p>An Affiliate Program by Fabrilife</p></div>';
    html += '<a class="btn" href="become-an-affiliate.html">Join Now</a></div></section>';

    wrap.innerHTML = html;
  }

  /* ---------------- SHOP ---------------- */
  var shopState = { cat: '', type: '', q: '', sort: 'featured', page: 1, per: 24 };

  function filteredProducts() {
    var list = PRODUCTS.slice();
    if (shopState.cat) {
      list = list.filter(function (p) { return p.buckets.indexOf(shopState.cat) > -1; });
    }
    if (shopState.type) {
      list = list.filter(function (p) { return p.type === shopState.type; });
    }
    if (shopState.q) {
      var q = shopState.q.toLowerCase();
      list = list.filter(function (p) {
        return p.name.toLowerCase().indexOf(q) > -1 || p.type.toLowerCase().indexOf(q) > -1;
      });
    }
    var s = shopState.sort;
    list.sort(function (a, b) {
      if (s === 'price-asc') return a.price - b.price;
      if (s === 'price-desc') return b.price - a.price;
      if (s === 'name') return a.name.localeCompare(b.name);
      if (s === 'discount') {
        var da = a.was ? (a.was - a.price) / a.was : 0;
        var db = b.was ? (b.was - b.price) / b.was : 0;
        return db - da;
      }
      return (b.buckets.indexOf('New Arrival') > -1) - (a.buckets.indexOf('New Arrival') > -1);
    });
    return list;
  }

  function buildFilters() {
    var cats = TAX.cats || [];
    var types = TAX.types || [];
    var fh = '';
    fh += '<div class="filter-block open"><button class="filter-head">Category <i>&#9662;</i></button><div class="filter-body">';
    fh += '<label><input type="radio" name="cat" value="" ' + (!shopState.cat ? 'checked' : '') + '> All Categories</label>';
    cats.forEach(function (c) {
      fh += '<label><input type="radio" name="cat" value="' + esc(c) + '" ' + (shopState.cat === c ? 'checked' : '') + '> ' + esc(c) + '</label>';
    });
    fh += '</div></div>';
    fh += '<div class="filter-block open"><button class="filter-head">Product Type <i>&#9662;</i></button><div class="filter-body">';
    fh += '<label><input type="radio" name="type" value="" ' + (!shopState.type ? 'checked' : '') + '> All Types</label>';
    types.forEach(function (t) {
      fh += '<label><input type="radio" name="type" value="' + esc(t) + '" ' + (shopState.type === t ? 'checked' : '') + '> ' + esc(t) + '</label>';
    });
    fh += '</div></div>';
    fh += '<div class="filter-block"><button class="filter-head">Price <i>&#9662;</i></button><div class="filter-body">' +
      '<label><input type="checkbox"> Under ৳500</label><label><input type="checkbox"> ৳500 - ৳1,500</label><label><input type="checkbox"> ৳1,500 - ৳3,000</label><label><input type="checkbox"> Above ৳3,000</label></div></div>';
    fh += '<div class="filter-block"><button class="filter-head">Availability <i>&#9662;</i></button><div class="filter-body">' +
      '<label><input type="checkbox"> In Stock</label><label><input type="checkbox"> Free Delivery</label></div></div>';
    return fh;
  }

  function renderShop() {
    var root = $('#shopRoot');
    if (!root) return;
    var q = new URLSearchParams(location.search);
    shopState.cat = q.get('cat') || '';
    shopState.type = q.get('type') || '';
    shopState.q = q.get('q') || '';
    shopState.sort = q.get('sort') || 'featured';
    shopState.page = parseInt(q.get('page') || '1', 10);

    var title = shopState.cat || (shopState.type ? shopState.type : 'All Products');
    $('#shopTitle').textContent = title;
    $('#shopCount').textContent = '';
    $('#shopSearch').value = shopState.q;

    /* filters */
    var fh = buildFilters();
    $('#shopFilters').innerHTML = fh;

    var list = filteredProducts();
    $('#shopCount').textContent = list.length + ' product' + (list.length === 1 ? '' : 's');

    var start = (shopState.page - 1) * shopState.per;
    var pageItems = list.slice(start, start + shopState.per);
    var gh = '';
    if (!pageItems.length) {
      gh = '<div class="empty"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.5-3.5"></path></svg><p>No products matched your search.</p><a class="btn" href="shop.html">Browse all products</a></div>';
    } else {
      gh = '<div class="grid-5">';
      pageItems.forEach(function (p) { gh += productCard(p); });
      gh += '</div>';
    }
    $('#shopGrid').innerHTML = gh;

    /* pagination */
    var pages = Math.ceil(list.length / shopState.per);
    if (pages > 1) {
      var ph = '<div class="pager">';
      ph += '<button data-page="' + (shopState.page - 1) + '" ' + (shopState.page === 1 ? 'disabled' : '') + '>&lsaquo;</button>';
      for (var i = 1; i <= pages; i++) {
        if (i > 1 && Math.abs(i - shopState.page) > 2 && i !== pages) {
          if (i === 3 || i === pages - 1) { ph += '<button disabled>...</button>'; }
          continue;
        }
        ph += '<button data-page="' + i + '" class="' + (i === shopState.page ? 'active' : '') + '">' + i + '</button>';
      }
      ph += '<button data-page="' + (shopState.page + 1) + '" ' + (shopState.page === pages ? 'disabled' : '') + '>&rsaquo;</button>';
      ph += '</div>';
      $('#shopPager').innerHTML = ph;
    } else { $('#shopPager').innerHTML = ''; }
  }

  function shopSync() {
    var p = new URLSearchParams();
    if (shopState.cat) p.set('cat', shopState.cat);
    if (shopState.type) p.set('type', shopState.type);
    if (shopState.q) p.set('q', shopState.q);
    if (shopState.sort !== 'featured') p.set('sort', shopState.sort);
    if (shopState.page > 1) p.set('page', shopState.page);
    history.replaceState(null, '', 'shop.html?' + p.toString());
    renderShop();
  }

  function initShop() {
    var root = $('#shopRoot');
    if (!root) return;
    renderShop();
    document.addEventListener('change', function (e) {
      if (e.target.name === 'cat') { shopState.cat = e.target.value; shopState.page = 1; shopSync(); }
      if (e.target.name === 'type') { shopState.type = e.target.value; shopState.page = 1; shopSync(); }
    });
    var toggle = $('#filterToggle');
    if (toggle) {
      toggle.addEventListener('click', function () {
        var body = $('#sheetBody');
        if (!body) return;
        body.innerHTML = '<div class="sheet-label">Filters</div><div class="sheet-filters">' + buildFilters() + '</div>' +
          '<button class="btn" id="filterApply" style="width:100%;margin-top:14px">Apply filters</button>';
        $('#sheetTitle').textContent = 'Filters';
        $('#catSheet').classList.add('show');
        $('#catSheet').setAttribute('aria-hidden', 'false');
        $('#sheetBackdrop').classList.add('show');
        document.body.style.overflow = 'hidden';
        var apply = $('#filterApply');
        if (apply) apply.addEventListener('click', closeSheet);
      });
    }
    var sort = $('#shopSort');
    if (sort) {
      sort.value = shopState.sort;
      sort.addEventListener('change', function () { shopState.sort = sort.value; shopState.page = 1; shopSync(); });
    }
    var s = $('#shopSearch');
    if (s) s.addEventListener('keydown', function (e) { if (e.key === 'Enter') { shopState.q = s.value; shopState.page = 1; shopSync(); } });
    $('#shopPager').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-page]');
      if (!b || b.disabled) return;
      shopState.page = parseInt(b.getAttribute('data-page'), 10);
      shopSync();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------------- PRODUCT ---------------- */
  function initProduct() {
    var root = $('#pdpRoot');
    if (!root) return;
    var q = new URLSearchParams(location.search);
    var p = bySlug(q.get('slug') || '');
    if (!p) {
      $('#pdpRoot').innerHTML = '<div class="container empty"><p>Product not found.</p><a class="btn" href="shop.html">Continue shopping</a></div>';
      return;
    }
    document.title = p.name + ' | Fabrilife';
    var old = p.was ? '<span class="was">' + money(p.was) + '</span>' : '';
    var disc = p.disc ? '<span class="off">' + esc(p.disc) + '</span>' : '';
    var sizes = ['S', 'M', 'L', 'XL', 'XXL'];
    var colors = [
      { n: 'Black', c: '#1b1b1b' }, { n: 'White', c: '#f4f4f4' }, { n: 'Navy', c: '#1f2b50' },
      { n: 'Olive', c: '#5b6b3f' }, { n: 'Maroon', c: '#6b1f2b' }, { n: 'Grey', c: '#9aa0a6' }
    ];

    var html = '<div class="container">';
    html += '<div class="pdp">';

    html += '<div class="pdp-gallery"><div class="thumbs">';
    (p.imgs && p.imgs.length ? p.imgs : [p.img]).slice(0, 3).forEach(function (im, i) {
      html += '<button data-thumb="' + i + '" class="' + (i === 0 ? 'active' : '') + '"><img src="' + imgPath(im) + '" alt=""></button>';
    });
    html += '</div><div class="main-img"><img id="mainImg" src="' + pick(p, 0) + '" alt="' + esc(p.name) + '"></div></div>';

    html += '<div class="pdp-info">';
    html += '<h1>' + esc(p.name) + '</h1>';
    html += '<div class="pdp-price"><span class="now">' + money(p.price) + '</span>' + old + disc + '</div>';
    html += '<div class="pdp-meta">Product Code: ' + esc(p.slug.split('-')[0]) + ' &nbsp;|&nbsp; Category: ' + esc(p.buckets[0]) + ' &nbsp;|&nbsp; ' + esc(p.type) + '</div>';

    html += '<div class="opt-label">Colour</div><div class="swatches">';
    colors.forEach(function (c, i) {
      html += '<button class="swatch' + (i === 0 ? ' active' : '') + '" data-color="' + c.n + '" title="' + c.n + '" style="background:' + c.c + '"></button>';
    });
    html += '</div>';

    html += '<div class="opt-label">Select Size</div><div class="sizes">';
    sizes.forEach(function (s, i) {
      html += '<button class="size' + (i === 1 ? ' active' : '') + (i === 0 ? ' out' : '') + '" data-size="' + s + '">' + s + '</button>';
    });
    html += '</div>';

    html += '<div class="buy-row"><div class="qty"><button data-q="-1">&#8722;</button><input id="pdpQty" value="1" inputmode="numeric"><button data-q="1">+</button></div>';
    html += '<button class="btn" id="addCart">Add to Bag</button></div>';
    html += '<div class="wishline"><button id="addWish">&#9829; <span>Add to wishlist</span></button><button id="shareBtn">&#8599; <span>Share</span></button></div>';

    html += '<div class="delivery-box"><b>Delivery</b>Free delivery on orders over ৳1,500 &mdash; Cash on delivery available nationwide.<br>Delivery in 2&ndash;4 working days.</div>';

    html += '<div class="acc">';
    html += '<div class="acc-item open"><button class="acc-head">Product Details <span>&#9662;</span></button><div class="acc-body"><p>' + esc(p.name) + ' &mdash; a premium quality piece from Fabrilife, made with carefully selected fabric, refined fit and strict quality control. Designed for everyday comfort that lasts.</p><table class="spec-table"><tr><td>Brand</td><td>Fabrilife</td></tr><tr><td>Type</td><td>' + esc(p.type) + '</td></tr><tr><td>Collection</td><td>' + esc(p.buckets.join(', ')) + '</td></tr><tr><td>Country of origin</td><td>Bangladesh</td></tr></table></div></div>';
    html += '<div class="acc-item"><button class="acc-head">Size &amp; Fit <span>&#9662;</span></button><div class="acc-body"><p>Model height 5\'9". Our fits are regular. If you are between sizes we recommend choosing the larger size for a relaxed fit.</p></div></div>';
    html += '<div class="acc-item"><button class="acc-head">Care Instructions <span>&#9662;</span></button><div class="acc-body"><p>Machine wash cold with like colours. Do not bleach. Tumble dry low. Warm iron on reverse. Wash separately for the first two washes.</p></div></div>';
    html += '<div class="acc-item"><button class="acc-head">Delivery &amp; Returns <span>&#9662;</span></button><div class="acc-body"><p>Free delivery inside Dhaka on orders above ৳1,500. 7-day easy exchange on unwashed items with original tags. Cash on delivery available nationwide.</p></div></div>';
    html += '</div>';
    html += '</div></div>';

    /* related */
    var rel = PRODUCTS.filter(function (x) {
      return x.slug !== p.slug && x.type === p.type && x.buckets.indexOf(p.buckets[0]) > -1;
    }).slice(0, 5);
    if (rel.length < 5) {
      rel = rel.concat(PRODUCTS.filter(function (x) { return x.slug !== p.slug && rel.indexOf(x) === -1; }).slice(0, 5 - rel.length));
    }
    html += '</div>';
    html += '<section class="section"><div class="section-head"><h2>You May Also Like</h2></div><div class="container"><div class="grid-5" style="margin-top:18px">';
    rel.forEach(function (x) { html += productCard(x); });
    html += '</div></div></section>';

    root.innerHTML = html;

    /* interactions */
    $$('[data-thumb]').forEach(function (b) {
      b.addEventListener('click', function () {
        $$('[data-thumb]').forEach(function (x) { x.classList.remove('active'); });
        b.classList.add('active');
        $('#mainImg').src = imgPath((p.imgs || [])[parseInt(b.getAttribute('data-thumb'), 10)] || p.img);
      });
    });
    $$('.swatch').forEach(function (s) {
      s.addEventListener('click', function () {
        $$('.swatch').forEach(function (x) { x.classList.remove('active'); });
        s.classList.add('active');
      });
    });
    $$('.size').forEach(function (s) {
      s.addEventListener('click', function () {
        if (s.classList.contains('out')) { toast('This size is out of stock'); return; }
        $$('.size').forEach(function (x) { x.classList.remove('active'); });
        s.classList.add('active');
      });
    });
    $$('[data-q]').forEach(function (b) {
      b.addEventListener('click', function () {
        var inp = $('#pdpQty');
        var v = parseInt(inp.value, 10) || 1;
        v = Math.max(1, v + parseInt(b.getAttribute('data-q'), 10));
        inp.value = v;
      });
    });
    $('#addCart').addEventListener('click', function () {
      var size = $('.size.active');
      var qty = parseInt($('#pdpQty').value, 10) || 1;
      var color = $('.swatch.active');
      addToCart(p, qty, size ? size.textContent.trim() : 'M', color ? color.getAttribute('data-color') : 'Black');
    });
    $('#addWish').addEventListener('click', function () {
      var list = wishlist();
      var i = list.indexOf(p.slug);
      if (i > -1) { list.splice(i, 1); toast('Removed from wishlist'); }
      else { list.push(p.slug); toast('Added to wishlist'); }
      setWishlist(list);
    });
    $('#shareBtn').addEventListener('click', function () {
      if (navigator.share) { navigator.share({ title: p.name, url: location.href }); }
      else { toast('Link copied: ' + location.href); }
    });
  }

  function addToCart(p, qty, size, color) {
    var list = cart();
    var key = p.slug + '|' + size + '|' + color;
    var found = null;
    list.forEach(function (x) { if (x.key === key) found = x; });
    if (found) found.qty += qty;
    else list.push({ key: key, slug: p.slug, qty: qty, size: size, color: color });
    setCart(list);
    toast('Added to bag — ' + p.name);
  }

  /* ---------------- CART ---------------- */
  function renderCart() {
    var root = $('#cartRoot');
    if (!root) return;
    var list = cart();
    if (!list.length) {
      root.innerHTML = '<div class="container empty"><svg viewBox="0 0 24 24"><circle cx="9" cy="21" r="1"></circle><circle cx="20" cy="21" r="1"></circle><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path></svg><h3>Your bag is empty</h3><p>Add your favourite pieces and they will show up here.</p><a class="btn" href="shop.html">Start shopping</a></div>';
      return;
    }
    var subtotal = 0, count = 0;
    var rows = '';
    list.forEach(function (it) {
      var p = bySlug(it.slug); if (!p) return;
      subtotal += p.price * it.qty; count += it.qty;
      rows += '<tr><td><img src="' + pick(p, 0) + '" alt=""></td>' +
        '<td><div class="pname" style="margin:0 0 4px">' + esc(p.name) + '</div>' +
        '<div style="font-size:12px;color:#8a9099">Size: ' + esc(it.size) + ' &nbsp;|&nbsp; Colour: ' + esc(it.color) + '</div></td>' +
        '<td>' + money(p.price) + '</td>' +
        '<td><div class="qty" style="height:38px"><button data-cart-delta="-1" data-key="' + esc(it.key) + '">&#8722;</button><input value="' + it.qty + '" data-cart-qty="' + esc(it.key) + '"><button data-cart-delta="1" data-key="' + esc(it.key) + '">+</button></div></td>' +
        '<td><strong>' + money(p.price * it.qty) + '</strong></td>' +
        '<td><button class="rm" data-cart-remove="' + esc(it.key) + '">Remove</button></td></tr>';
    });
    var delivery = subtotal >= 1500 ? 0 : 60;
    root.innerHTML = '<div class="container"><div class="cart-layout"><div>' +
      '<table class="cart-table"><thead><tr><th></th><th>Product</th><th>Price</th><th>Qty</th><th>Total</th><th></th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p style="margin-top:16px"><a href="shop.html" style="text-decoration:underline">&#8592; Continue shopping</a></p>' +
      '</div><aside class="summary"><h3>Order Summary</h3>' +
      '<div class="sum-row"><span>Subtotal (' + count + ' item' + (count === 1 ? '' : 's') + ')</span><span>' + money(subtotal) + '</span></div>' +
      '<div class="sum-row"><span>Delivery</span><span>' + (delivery ? money(delivery) : 'Free') + '</span></div>' +
      '<div class="sum-row total"><span>Total</span><span>' + money(subtotal + delivery) + '</span></div>' +
      '<input type="text" placeholder="Coupon code" id="coupon" style="width:100%;padding:10px 12px;border:1px solid #e6e8eb;border-radius:3px;margin-top:12px">' +
      '<button class="btn" id="checkoutBtn">Proceed to Checkout</button>' +
      '<p style="font-size:12px;color:#8a9099;text-align:center;margin:12px 0 0">Cash on delivery &amp; bKash accepted</p>' +
      '</aside></div></div>';

    $$('[data-cart-delta]').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-key');
        var l = cart();
        l.forEach(function (x) {
          if (x.key === key) { x.qty = Math.max(1, x.qty + parseInt(b.getAttribute('data-cart-delta'), 10)); }
        });
        setCart(l); renderCart();
      });
    });
    $$('[data-cart-qty]').forEach(function (inp) {
      inp.addEventListener('change', function () {
        var key = inp.getAttribute('data-cart-qty');
        var l = cart();
        l.forEach(function (x) { if (x.key === key) x.qty = Math.max(1, parseInt(inp.value, 10) || 1); });
        setCart(l); renderCart();
      });
    });
    $$('[data-cart-remove]').forEach(function (b) {
      b.addEventListener('click', function () {
        var key = b.getAttribute('data-cart-remove');
        var l = cart().filter(function (x) { return x.key !== key; });
        setCart(l); renderCart(); toast('Item removed');
      });
    });
    $('#checkoutBtn').addEventListener('click', function () {
      toast('This is a demo storefront — checkout is disabled.');
    });
  }

  /* ---------------- WISHLIST ---------------- */
  function renderWishlist() {
    var root = $('#wishRoot');
    if (!root) return;
    var list = wishlist();
    if (!list.length) {
      root.innerHTML = '<div class="container empty"><svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z"></path></svg><h3>Your wishlist is empty</h3><p>Save products you love and come back to them any time.</p><a class="btn" href="shop.html">Browse products</a></div>';
      return;
    }
    var h = '<div class="container"><h1 style="font-family:\'Fjalla One\',Impact,sans-serif;text-transform:uppercase;font-size:28px">My Wishlist</h1><div class="grid-5" style="margin-top:20px">';
    list.forEach(function (slug) {
      var p = bySlug(slug); if (p) h += productCard(p);
    });
    h += '</div></div>';
    root.innerHTML = h;
  }

  /* ---------------- ACCOUNT / TRACK ---------------- */
  function initForms() {
    $$('[data-validate]').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var ok = true;
        $$('.field', f).forEach(function (fd) {
          var input = fd.querySelector('input,select,textarea');
          if (!input) return;
          var v = (input.value || '').trim();
          var bad = false;
          if (input.hasAttribute('required') && !v) bad = true;
          if (input.type === 'email' && v && !/.+@.+\..+/.test(v)) bad = true;
          if (input.type === 'password' && v && v.length < 6) bad = true;
          fd.classList.toggle('err', bad);
          if (bad) ok = false;
        });
        if (!ok) { toast('Please fix the highlighted fields'); return; }
        toast(f.getAttribute('data-validate') || 'Submitted successfully');
        f.reset();
      });
    });
    $$('[data-accordion-q]').forEach(function (b) {
      b.addEventListener('click', function () {
        var item = b.parentElement;
        var ans = item.querySelector('.faq-a');
        var open = item.classList.toggle('open');
        if (ans) ans.style.display = open ? 'block' : 'none';
      });
    });
    var track = $('#trackForm');
    if (track) {
      track.addEventListener('submit', function (e) {
        e.preventDefault();
        var id = track.querySelector('input').value.trim();
        if (!id) { toast('Enter an order ID'); return; }
        toast('Order ' + id + ' is out for delivery');
      });
    }
  }


  /* ---------------- category sheet ---------------- */
  var CHEV = '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M9 6l6 6-6 6"/></svg>';
  var BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 12H5M11 18l-6-6 6-6"></path></svg>';
  var GRID = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="3" width="7" height="7" rx="1"></rect><rect x="14" y="3" width="7" height="7" rx="1"></rect><rect x="3" y="14" width="7" height="7" rx="1"></rect><rect x="14" y="14" width="7" height="7" rx="1"></rect></svg>';

  function sheetMain() {
    var body = $('#sheetBody');
    if (!body) return;
    var cats = window.FL_CATEGORIES || [];
    var h = '<div class="sheet-label">All Categories</div>';
    cats.forEach(function (c) {
      h += '<button class="cat-row" data-sub="' + esc(c.key) + '">' +
        '<span class="cat-icon ' + c.icon + '">' + c.svg + '</span>' +
        '<span class="cat-info"><span class="cat-name">' + esc(c.title) + '</span>' +
        '<span class="cat-sub">' + esc(c.sub) + '</span></span>' + CHEV + '</button>';
    });
    h += '<a class="cat-row all-row" href="shop.html">' +
      '<span class="cat-icon all">' + GRID + '</span>' +
      '<span class="cat-info"><span class="cat-name">View All Products</span>' +
      '<span class="cat-sub">Browse entire catalog</span></span>' +
      '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>';
    body.innerHTML = h;
    $('#sheetTitle').textContent = 'Shop by Category';
  }

  function sheetSubs(key) {
    var body = $('#sheetBody');
    var cats = window.FL_CATEGORIES || [];
    var c = null;
    cats.forEach(function (x) { if (x.key === key) c = x; });
    if (!c) return;
    var h = '<button class="sheet-back" data-back="main">' + BACK + ' ' + esc(c.title) + '</button>';
    h += '<div class="subcat-grid">';
    (c.subs || []).forEach(function (sub) {
      var name = sub[0], type = sub[1];
      var href = type ? 'shop.html?cat=' + encodeURIComponent(c.key) + '&type=' + encodeURIComponent(type)
                      : 'shop.html?cat=' + encodeURIComponent(c.key);
      var inner = type
        ? '<span class="subcat-initial">' + esc(name.charAt(0)) + '</span>' + esc(name)
        : '<span class="subcat-initial" style="background:transparent">' + GRID + '</span>' + esc(name);
      h += '<a class="subcat-card' + (type ? '' : ' view-all-sub') + '" href="' + href + '">' + inner + '</a>';
    });
    h += '</div>';
    body.innerHTML = h;
    $('#sheetTitle').textContent = c.title;
  }

  function openSheet() {
    sheetMain();
    $('#catSheet').classList.add('show');
    $('#catSheet').setAttribute('aria-hidden', 'false');
    $('#sheetBackdrop').classList.add('show');
    document.body.style.overflow = 'hidden';
  }
  function closeSheet() {
    var sh = $('#catSheet');
    if (!sh) return;
    sh.classList.remove('show');
    sh.setAttribute('aria-hidden', 'true');
    $('#sheetBackdrop').classList.remove('show');
    document.body.style.overflow = '';
  }

  function initSheet() {
    var open = $('#sheetOpen');
    if (open) open.addEventListener('click', openSheet);
    $$('[data-sheet-open]').forEach(function (el) {
      el.addEventListener('click', function (e) { e.preventDefault(); openSheet(); });
    });
    var close = $('#sheetClose');
    if (close) close.addEventListener('click', closeSheet);
    var bd = $('#sheetBackdrop');
    if (bd) bd.addEventListener('click', closeSheet);
    var body = $('#sheetBody');
    if (body) {
      body.addEventListener('click', function (e) {
        var row = e.target.closest('[data-sub]');
        if (row) { sheetSubs(row.getAttribute('data-sub')); return; }
        if (e.target.closest('[data-back]')) { sheetMain(); }
      });
    }
  }

  /* ---------------- account panels ---------------- */
  function initAccount() {
    var root = $('#accountRoot');
    if (!root) return;
    root.addEventListener('click', function (e) {
      var g = e.target.closest('[data-goto]');
      if (!g) return;
      e.preventDefault();
      var target = g.getAttribute('data-goto');
      $$('[data-panel]', root).forEach(function (p) {
        p.classList.toggle('hidden', p.getAttribute('data-panel') !== target);
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* ---------------- boot ---------------- */
  document.addEventListener('DOMContentLoaded', function () {
    var page = document.body.getAttribute('data-page');
    paintCounts();
    initAccordions();
    initNewsletter();
    initTabs();
    initMobileNav();
    initForms();
    initSheet();
    initAccount();
    if (page === 'home') renderHome();
    if (page === 'shop') initShop();
    if (page === 'product') initProduct();
    if (page === 'cart') renderCart();
    if (page === 'wishlist') renderWishlist();
    initReveal();
  });
})();
