(function () {
  const CART_KEY = 'aurelle_demo_cart_v2';
  const ORDER_KEY = 'aurelle_demo_last_order_v2';
  const THEME_KEY = 'aurelle-theme';

  const data = window.STORE_DATA || { brand: {}, collections: [], products: [] };
  const products = data.products || [];

  const SB = 'M38 22L16 36L24 54L34 49V104H86V49L96 54L104 36L82 22L70 32L60 26L50 32Z';
  const JB = 'M34 12H86L92 92H74L61 48H59L46 92H28Z';

  function escapeHTML(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function ensureSvgDefs() {
    if (document.getElementById('aurelle-svg-defs')) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.id = 'aurelle-svg-defs';
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    svg.innerHTML = '<defs><linearGradient id="sh" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>';
    document.body.prepend(svg);
  }

  function garmentPaths(k, c) {
    const safeColor = /^#[0-9a-fA-F]{3,8}$/.test(c || '') ? c : '#efe6d2';
    if (k === 's') {
      return (
        `<path d="${SB}" fill="${safeColor}" stroke="rgba(0,0,0,.2)" stroke-linejoin="round"/>` +
        '<path d="M38 22L52 36L60 56V30L50 32ZM82 22L68 36L60 56V30L70 32Z" fill="rgba(0,0,0,.1)"/>' +
        '<path d="M60 56V104" stroke="rgba(0,0,0,.22)"/>' +
        '<g fill="rgba(0,0,0,.28)"><circle cx="60" cy="68" r="1.3"/><circle cx="60" cy="80" r="1.3"/><circle cx="60" cy="92" r="1.3"/></g>' +
        `<path d="${SB}" fill="url(#sh)"/>`
      );
    }
    return (
      `<path d="${JB}" fill="${safeColor}" stroke="rgba(0,0,0,.2)" stroke-linejoin="round"/>` +
      '<path d="M34 12H86V22H34Z" fill="rgba(0,0,0,.14)"/>' +
      '<path d="M28 88H46V97H27ZM74 88H92V97H73Z" fill="rgba(0,0,0,.2)"/>' +
      '<path d="M54 22V36M66 22V36" stroke="rgba(0,0,0,.4)" stroke-width="1.4"/>' +
      `<path d="${JB}" fill="url(#sh)"/>`
    );
  }

  function renderProductArt(productOrId) {
    const p = typeof productOrId === 'string' ? getProductById(productOrId) : (productOrId || {});
    const k = p.kind === 'j' ? 'j' : 's';
    const c = p.color || '#efe6d2';
    return `<svg class="pa" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="108" rx="34" ry="3.5" fill="rgba(0,0,0,.14)"/>${garmentPaths(k, c)}</svg>`;
  }

  function initTheme() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') {
        document.documentElement.setAttribute('data-theme', saved);
      }
    } catch {}
  }
  initTheme();

  function currentTheme() {
    const R = document.documentElement;
    const mq = window.matchMedia && window.matchMedia('(prefers-color-scheme:dark)');
    return R.getAttribute('data-theme') || (mq && mq.matches ? 'dark' : 'light');
  }

  function formatMoney(amount) {
    const n = Math.round(Number(amount) || 0);
    return '₦' + n.toLocaleString('en-NG');
  }

  function getProductById(id) {
    return products.find((p) => p.id === id) || products[0];
  }

  function getCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
    updateCartUI();
  }

  function addToCart(productId, size, qty = 1, openDrawer = true) {
    const product = getProductById(productId);
    if (!product) return;
    const chosenSize = size || (product.sizes && product.sizes[0]) || 'M';
    const cart = getCart();
    const existing = cart.find((item) => item.id === product.id && item.size === chosenSize);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({
        id: product.id,
        title: product.title,
        price: product.price,
        size: chosenSize,
        qty: qty
      });
    }
    saveCart(cart);
    showToast(`Added ${product.title} (${chosenSize})`);
    if (openDrawer) openCartDrawer();
  }

  function updateCartQty(index, delta) {
    const cart = getCart();
    if (!cart[index]) return;
    cart[index].qty += delta;
    if (cart[index].qty <= 0) {
      cart.splice(index, 1);
    }
    saveCart(cart);
  }

  function getCartTotals(cart = getCart()) {
    const count = cart.reduce((sum, item) => sum + item.qty, 0);
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    return { count, subtotal };
  }

  function showToast(message) {
    let toast = document.getElementById('store-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'store-toast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('show'), 2200);
  }

  function renderHeader(activeCollection = '') {
    ensureSvgDefs();
    const host = document.getElementById('site-header');
    if (!host) return;
    const { count } = getCartTotals();
    const themeLabel = currentTheme() === 'dark' ? 'Light mode' : 'Dark mode';

    host.innerHTML = `
      <header class="site-header">
        <nav aria-label="Primary">
          <button type="button" class="mobile-menu-btn" id="open-mobile-menu">Menu</button>
          <a href="shop.html?collection=all" class="${activeCollection === 'all' ? 'active' : ''}">New arrivals</a>
          <a href="shop.html?collection=s" class="${activeCollection === 's' ? 'active' : ''}">Shirts</a>
          <a href="shop.html?collection=j" class="${activeCollection === 'j' ? 'active' : ''}">Joggers</a>
        </nav>
        <a class="logo d" href="index.html">AURELLE</a>
        <nav aria-label="Utilities">
          <button type="button" id="th" aria-label="Switch between light and dark theme">${themeLabel}</button>
          <button type="button" id="bb">Bag (<span id="ct">${count}</span>)</button>
        </nav>
      </header>
      <div class="ov" id="ov"></div>
      <aside class="mobile-drawer" id="mobile-drawer" aria-label="Mobile navigation">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span class="d" style="font-size:24px;">Menu</span>
          <button type="button" id="close-mobile-menu" class="lb" style="background:none;border:0;">Close</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:16px;font-size:16px;" class="d">
          <a href="index.html">Home</a>
          <a href="shop.html?collection=all">New arrivals</a>
          <a href="shop.html?collection=s">Shirts</a>
          <a href="shop.html?collection=j">Joggers</a>
          <a href="checkout.html">Checkout</a>
        </div>
      </aside>
      <aside class="bag-drawer" id="dr" aria-label="Shopping bag">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
          <span class="d" style="font-size:26px;">Your bag</span>
          <button type="button" id="cl" class="lb" style="background:none;border:0;">Close</button>
        </div>
        <div id="its" style="flex:1;overflow:auto;"></div>
        <div style="display:flex;justify-content:space-between;padding:18px 0;" class="d">
          <span>Total</span>
          <span id="tt">₦0</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <a class="btn full" href="checkout.html" id="proceed-checkout-btn">Proceed to Checkout</a>
          <a class="btn outline full" id="wa" target="_blank" rel="noopener" href="#">Order on WhatsApp</a>
        </div>
      </aside>
    `;

    document.getElementById('bb').addEventListener('click', openCartDrawer);
    document.getElementById('cl').addEventListener('click', closeDrawers);
    document.getElementById('ov').addEventListener('click', closeDrawers);
    document.getElementById('open-mobile-menu').addEventListener('click', openMobileMenu);
    document.getElementById('close-mobile-menu').addEventListener('click', closeDrawers);

    const thBtn = document.getElementById('th');
    thBtn.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      try { localStorage.setItem(THEME_KEY, next); } catch {}
      thBtn.textContent = next === 'dark' ? 'Light mode' : 'Dark mode';
    });

    updateCartUI();
  }

  function renderFooter() {
    const host = document.getElementById('site-footer');
    if (!host) return;
    host.innerHTML = `
      <footer class="site-footer" id="nl">
        <div class="fg">
          <div class="nl">
            <span class="lb">Let us keep you in good company</span>
            <h3 class="d">The best things come quietly.</h3>
            <form id="footer-nl-form">
              <input type="email" placeholder="Your email address" aria-label="Email address" required>
              <button type="submit">Subscribe &rarr;</button>
            </form>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              <li><a href="shop.html?collection=s">Shirts</a></li>
              <li><a href="shop.html?collection=j">Joggers</a></li>
              <li><a href="shop.html?collection=all">New arrivals</a></li>
            </ul>
          </div>
          <div>
            <h4>Client care</h4>
            <ul>
              <li><a href="checkout.html">Checkout</a></li>
              <li><a href="mailto:${escapeHTML(data.brand.email || 'concierge@aurelle.example')}">Contact us</a></li>
              <li><a href="shop.html?collection=all">Delivery &amp; returns</a></li>
              <li><a href="shop.html?collection=all">Private client</a></li>
            </ul>
          </div>
          <div>
            <h4>Follow along</h4>
            <ul>
              <li><a href="#nl">Instagram</a></li>
              <li><a href="#nl">WhatsApp</a></li>
              <li><a href="#nl">TikTok</a></li>
            </ul>
          </div>
        </div>
        <div class="fb">
          <span>&copy; 2026 Aurelle. A kind of quiet luxury.</span>
          <span>Privacy &middot; Terms &middot; Accessibility</span>
          <span>Nigeria (&#8358;)</span>
        </div>
        <div class="wm d" aria-hidden="true">Aurelle</div>
      </footer>
    `;

    const nlForm = document.getElementById('footer-nl-form');
    nlForm.addEventListener('submit', function (e) {
      e.preventDefault();
      this.innerHTML = '<span class="d" style="padding:10px 0;">Thank you. Welcome to good company.</span>';
    });
  }

  function openCartDrawer() {
    document.getElementById('ov')?.classList.add('on');
    document.getElementById('dr')?.classList.add('on');
  }

  function openMobileMenu() {
    document.getElementById('ov')?.classList.add('on');
    document.getElementById('mobile-drawer')?.classList.add('on');
  }

  function closeDrawers() {
    document.getElementById('ov')?.classList.remove('on');
    document.getElementById('dr')?.classList.remove('on');
    document.getElementById('mobile-drawer')?.classList.remove('on');
  }

  function updateCartUI() {
    const cart = getCart();
    const { count, subtotal } = getCartTotals(cart);
    const ct = document.getElementById('ct');
    const tt = document.getElementById('tt');
    const its = document.getElementById('its');
    const wa = document.getElementById('wa');
    if (ct) ct.textContent = count;
    if (tt) tt.textContent = formatMoney(subtotal);
    if (!its) return;

    if (cart.length === 0) {
      its.innerHTML = '<p style="color:var(--mute);padding:24px 0;">Your bag is empty.</p>';
    } else {
      its.innerHTML = cart.map((item, idx) => `
        <div class="it">
          <a href="product.html?id=${encodeURIComponent(item.id)}" class="it-thumb">
            ${renderProductArt(item.id)}
          </a>
          <div style="flex:1;min-width:0;">
            <a href="product.html?id=${encodeURIComponent(item.id)}" style="display:block;">${escapeHTML(item.title)}</a>
            <small style="color:var(--mute);">${escapeHTML(formatMoney(item.price))} &middot; ${escapeHTML(item.size)} &middot; qty ${item.qty}</small>
          </div>
          <div class="it-qty">
            <button type="button" data-qty-idx="${idx}" data-delta="-1" aria-label="Remove one">&minus;</button>
            <button type="button" data-qty-idx="${idx}" data-delta="1" aria-label="Add one">+</button>
          </div>
        </div>
      `).join('');

      its.querySelectorAll('[data-qty-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          updateCartQty(Number(btn.dataset.qtyIdx), Number(btn.dataset.delta));
        });
      });
    }

    if (wa) {
      const msgLines = cart.map((item) => `- ${item.title} (${item.size}) x${item.qty} (${formatMoney(item.price * item.qty)})`);
      const text = `Hello Aurelle, I would like to order:\n${msgLines.join('\n')}\nTotal: ${formatMoney(subtotal)}`;
      wa.href = `https://wa.me/${encodeURIComponent(data.brand.whatsapp || '2348000000000')}?text=${encodeURIComponent(text)}`;
    }
  }

  function createProductCardHTML(product) {
    const defaultSize = (product.sizes && product.sizes[0]) || 'M';
    return `
      <div class="card rv" data-k="${escapeHTML(product.kind)}">
        <div class="tile">
          <span class="tg">${escapeHTML(product.tag || '')}</span>
          <a href="product.html?id=${encodeURIComponent(product.id)}" class="tile-link">
            ${renderProductArt(product)}
          </a>
          <button type="button" class="ad" data-quick-id="${escapeHTML(product.id)}" data-quick-size="${escapeHTML(defaultSize)}">Add to bag</button>
        </div>
        <a href="product.html?id=${encodeURIComponent(product.id)}">
          <div class="nm">
            <span>${escapeHTML(product.title)}</span>
            <span>${escapeHTML(formatMoney(product.price))}</span>
          </div>
          <small>${escapeHTML(product.subtitle || '')}</small>
        </a>
      </div>
    `;
  }

  function bindQuickAdd(container) {
    container.querySelectorAll('[data-quick-id]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        addToCart(btn.dataset.quickId, btn.dataset.quickSize, 1, true);
      });
    });
  }

  function observeReveals(root = document) {
    const cards = root.querySelectorAll('.rv');
    if (!('IntersectionObserver' in window)) {
      cards.forEach((c) => c.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    cards.forEach((c) => io.observe(c));
  }

  window.StoreApp = {
    data,
    products,
    escapeHTML,
    garmentPaths,
    formatMoney,
    getProductById,
    renderProductArt,
    getCart,
    saveCart,
    addToCart,
    updateCartQty,
    getCartTotals,
    renderHeader,
    renderFooter,
    createProductCardHTML,
    bindQuickAdd,
    observeReveals,
    showToast,
    openCartDrawer,
    ORDER_KEY
  };
})();
