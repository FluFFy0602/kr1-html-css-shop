// UI features (as in the Orbita corporate portal). Loaded with defer
// after data.js and main.js on every page.
//   1) dark theme: menu button and the T key; the new theme expands in a circle from the button;
//   2) quick search: Ctrl/⌘+K or "/": pages, sections, products, commands;
//   3) hotkeys: "G", then a section letter; help on "?";
//   4) animations: blocks below the fold slide in on scroll, numbers count up;
//   5) "Back to top" button with a scroll progress ring and a reading progress bar.
// Everything motion-related is disabled under prefers-reduced-motion.
(function () {
  'use strict';

  const root = document.documentElement;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
  const THEME_KEY = 'orbita-theme';

  /* ================= 1. Dark theme ================= */
  function setTheme(theme) {
    root.setAttribute('data-theme', theme);
    try { localStorage.setItem(THEME_KEY, theme); } catch (error) { /* theme lasts until reload */ }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0a1120' : '#0A1A34');
  }

  function revealPoint(origin) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    let x = w / 2;
    let y = h / 2;
    const box = origin?.getBoundingClientRect();
    if (box && box.width && box.right > 0 && box.left < w && box.bottom > 0 && box.top < h) {
      x = box.left + box.width / 2;
      y = box.top + box.height / 2;
    }
    return { x, y, r: Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) };
  }

  let switching = false;
  function toggleTheme(origin) {
    if (switching) return;
    const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    if (reduceMotion) { setTheme(next); return; }
    switching = true;

    if (document.startViewTransition) {
      const p = revealPoint(origin || document.querySelector('[data-theme-toggle]'));
      root.style.setProperty('--reveal-x', `${p.x}px`);
      root.style.setProperty('--reveal-y', `${p.y}px`);
      root.style.setProperty('--reveal-r', `${Math.ceil(p.r)}px`);
      root.classList.add('theme-reveal');
      const done = () => { root.classList.remove('theme-reveal'); switching = false; };
      document.startViewTransition(() => setTheme(next)).finished.then(done, done);
      return;
    }

    root.classList.add('theme-switching');
    setTheme(next);
    setTimeout(() => { root.classList.remove('theme-switching'); switching = false; }, 700);
  }

  /* ================= Shared dialog helper ================= */
  function openDialog(className, build) {
    const dialog = document.createElement('dialog');
    dialog.className = `fx-dialog ${className}`;
    build(dialog);
    document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove());
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    dialog.showModal();
    return dialog;
  }

  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  /* ================= 2. Quick search ================= */
  const PAGES = [
    { title: 'Главная', icon: 'home', href: 'index.html', keys: 'главная home' },
    { title: 'Каталог', icon: 'grid', href: 'catalog.html', keys: 'товары каталог catalog' },
    { title: 'Избранное', icon: 'heart', href: 'catalog.html?favorites=1', keys: 'избранное любимые favorites' },
    { title: 'Корзина', icon: 'cart', href: 'cart.html', keys: 'корзина покупки заказ cart basket' },
    { title: 'Оформить заявку', icon: 'clipboard', href: 'order.html', keys: 'заказ заявка order' },
    { title: 'О магазине', icon: 'info', href: 'about.html', keys: 'о магазине компания гарантия about' },
    { title: 'Контакты', icon: 'phone', href: 'contacts.html', keys: 'телефон адрес почта карта пункт выдачи contacts' },
  ];
  const SECTIONS = [
    { title: 'Преимущества', sub: 'Главная', icon: 'shield', href: 'index.html#advantages' },
    { title: 'Популярные товары', sub: 'Главная', icon: 'star', href: 'index.html#popular' },
    { title: 'Частые вопросы', sub: 'Главная', icon: 'help', href: 'index.html#faq', keys: 'faq вопросы помощь' },
    { title: 'Отзывы', sub: 'Главная', icon: 'chat', href: 'index.html#reviews' },
    { title: 'Карта пункта выдачи', sub: 'Контакты', icon: 'pin', href: 'contacts.html#map', keys: 'карта адрес как добраться' },
    { title: 'Обратная связь', sub: 'Контакты', icon: 'mail', href: 'contacts.html#feedback' },
  ];

  function buildIndex() {
    const dark = root.getAttribute('data-theme') === 'dark';
    const products = (window.PRODUCTS || []).map((item) => ({
      title: item.title,
      sub: `${item.category} · ${formatPrice(calculateFinalPrice(item.price, item.discountPercent))}${item.isAvailable ? '' : ' · нет в наличии'}`,
      image: `images/products/${item.id}-480.webp`,
      keys: item.short,
      href: `product.html?id=${encodeURIComponent(item.id)}`,
    }));
    return [
      { name: 'Страницы', always: true, items: PAGES },
      { name: 'Разделы', items: SECTIONS },
      { name: 'Товары', items: products },
      { name: 'Команды', always: true, items: [
        { title: dark ? 'Включить светлую тему' : 'Включить тёмную тему', icon: dark ? 'theme-dark' : 'theme-light', hint: 'T',
          keys: 'тема оформление ночной режим theme dark light', run: () => toggleTheme() },
        { title: 'Горячие клавиши', icon: 'keyboard', hint: '?', keys: 'клавиатура shortcuts', run: showHotkeys },
      ] },
    ];
  }

  const norm = (text) => String(text).toLowerCase().replace(/ё/g, 'е');
  const words = (query) => norm(query).split(/\s+/).filter(Boolean);

  // -1 means no match; higher ranks first (a match at the start of the title ranks highest)
  function score(item, ws) {
    const hay = norm(`${item.title} ${item.sub || ''} ${item.keys || ''}`);
    if (!ws.every((w) => hay.includes(w))) return -1;
    const pos = norm(item.title).indexOf(ws[0]);
    if (pos === 0) return 2;
    return pos > 0 ? 1 : 0;
  }

  function search(groups, query) {
    const ws = words(query);
    return groups.map((group) => {
      const items = !ws.length
        ? (group.always ? group.items : [])
        : group.items
          .map((it) => ({ it, s: score(it, ws) }))
          .filter((x) => x.s >= 0)
          .sort((a, b) => b.s - a.s)
          .slice(0, 6)
          .map((x) => x.it);
      return { name: group.name, items };
    }).filter((group) => group.items.length);
  }

  // Highlight matched fragments by building nodes, not an HTML string
  function highlight(text, ws) {
    const fragment = document.createDocumentFragment();
    const lower = norm(text);
    const ranges = ws.map((w) => [lower.indexOf(w), w.length]).filter((r) => r[0] >= 0).sort((a, b) => a[0] - b[0]);
    let pos = 0;
    ranges.forEach(([start, len]) => {
      if (start < pos) return;
      fragment.append(text.slice(pos, start), node('mark', '', text.slice(start, start + len)));
      pos = start + len;
    });
    fragment.append(text.slice(pos));
    return fragment;
  }

  let palette = null;

  function openPalette() {
    if (palette) { palette.querySelector('input').focus(); return; }
    document.body.classList.remove('nav-open');
    const groups = buildIndex();
    let flat = [];
    let active = 0;

    palette = openDialog('palette', (dialog) => {
      dialog.setAttribute('aria-label', 'Быстрый поиск');
      const label = node('label', 'pal-search');
      const input = node('input');
      input.type = 'search';
      input.placeholder = 'Товары, страницы, команды…';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.setAttribute('aria-label', 'Поиск по магазину');
      input.setAttribute('role', 'combobox');
      input.setAttribute('aria-expanded', 'true');
      input.setAttribute('aria-controls', 'pal-list');
      label.append(Object.assign(node('span', 'ico ico-search'), { ariaHidden: 'true' }), input, node('kbd', '', 'Esc'));

      const list = node('ul', 'pal-list');
      list.id = 'pal-list';
      list.setAttribute('role', 'listbox');
      list.setAttribute('aria-label', 'Результаты поиска');

      const foot = node('div', 'pal-foot');
      foot.innerHTML = '<span><kbd>↑</kbd><kbd>↓</kbd> выбрать</span><span><kbd>Enter</kbd> открыть</span><span><kbd>G</kbd> + буква — переход</span>';
      dialog.append(label, list, foot);

      function setActive(index) {
        if (!flat.length) return;
        active = (index + flat.length) % flat.length;
        list.querySelectorAll('.pal-item').forEach((item) => {
          const on = Number(item.dataset.idx) === active;
          item.classList.toggle('is-active', on);
          item.setAttribute('aria-selected', String(on));
          if (on) { input.setAttribute('aria-activedescendant', item.id); item.scrollIntoView({ block: 'nearest' }); }
        });
      }

      function render() {
        const ws = words(input.value);
        flat = [];
        list.replaceChildren();
        search(groups, input.value).forEach((group) => {
          const head = node('li', 'pal-group', group.name);
          head.setAttribute('role', 'presentation');
          list.append(head);
          group.items.forEach((it) => {
            const idx = flat.push(it) - 1;
            const li = node('li', 'pal-item');
            li.id = `pal-item-${idx}`;
            li.dataset.idx = idx;
            li.setAttribute('role', 'option');
            const ico = node('span', 'pal-ico');
            if (it.image) {
              const img = node('img');
              img.src = it.image;
              img.alt = '';
              ico.append(img);
            } else {
              ico.append(Object.assign(node('span', `ico ico-${it.icon}`), { ariaHidden: 'true' }));
            }
            const text = node('span', 'pal-text');
            const title = node('span', 'pal-title');
            title.append(highlight(it.title, ws));
            text.append(title);
            if (it.sub) text.append(node('span', 'pal-sub', it.sub));
            li.append(ico, text);
            if (it.hint) li.append(node('kbd', '', it.hint));
            li.append(Object.assign(node('span', 'pal-enter ico ico-enter'), { ariaHidden: 'true' }));
            list.append(li);
          });
        });
        if (!flat.length) {
          const empty = node('li', 'pal-empty', `По запросу «${input.value}» ничего не нашлось`);
          empty.setAttribute('role', 'presentation');
          list.append(empty);
        }
        setActive(0);
      }

      function run(index) {
        const it = flat[index];
        if (!it) return;
        dialog.close();
        if (it.href) window.location.href = it.href;
        else if (it.run) it.run();
      }

      input.addEventListener('input', render);
      input.addEventListener('keydown', (event) => {
        if (event.key === 'ArrowDown') { event.preventDefault(); setActive(active + 1); }
        else if (event.key === 'ArrowUp') { event.preventDefault(); setActive(active - 1); }
        else if (event.key === 'Enter') { event.preventDefault(); run(active); }
      });
      list.addEventListener('mousemove', (event) => {
        const item = event.target.closest('.pal-item');
        if (item && Number(item.dataset.idx) !== active) setActive(Number(item.dataset.idx));
      });
      list.addEventListener('click', (event) => {
        const item = event.target.closest('.pal-item');
        if (item) run(Number(item.dataset.idx));
      });
      render();
    });
    palette.addEventListener('close', () => { palette = null; });
  }

  /* ================= 3. Hotkeys ================= */
  // Physical key codes (KeyH, etc.) also work with the Russian keyboard layout
  const GO = [
    ['KeyH', 'H', 'index.html', 'Главная'],
    ['KeyC', 'C', 'catalog.html', 'Каталог'],
    ['KeyF', 'F', 'catalog.html?favorites=1', 'Избранное'],
    ['KeyB', 'B', 'cart.html', 'Корзина'],
    ['KeyO', 'O', 'order.html', 'Оформить заявку'],
    ['KeyA', 'A', 'about.html', 'О магазине'],
    ['KeyK', 'K', 'contacts.html', 'Контакты'],
  ];

  function keysCell(list) {
    const dt = node('dt');
    list.forEach((key) => dt.append(node('kbd', '', key)));
    return dt;
  }

  function showHotkeys() {
    openDialog('hk-dialog', (dialog) => {
      dialog.setAttribute('aria-labelledby', 'hk-title');
      const head = node('div', 'hk-head');
      const title = node('h2', '', 'Горячие клавиши');
      title.id = 'hk-title';
      const close = node('button', 'order-dialog__close');
      close.type = 'button';
      close.setAttribute('aria-label', 'Закрыть');
      close.append(Object.assign(node('span', 'ico ico-close'), { ariaHidden: 'true' }));
      close.addEventListener('click', () => dialog.close());
      head.append(title, close);

      const common = node('dl', 'hk-list');
      [[[isMac ? '⌘' : 'Ctrl', 'K'], 'Быстрый поиск'], [['/'], 'Быстрый поиск'], [['T'], 'Сменить тему'],
        [['?'], 'Эта справка'], [['Esc'], 'Закрыть окно']].forEach(([keys, text]) => common.append(keysCell(keys), node('dd', '', text)));
      const go = node('dl', 'hk-list');
      GO.forEach(([, key, , text]) => go.append(keysCell(['G', key]), node('dd', '', text)));

      dialog.append(head, node('p', 'hk-title', 'Общие'), common, node('p', 'hk-title', 'Переход: нажмите G, затем букву'), go);
    });
  }

  const isTyping = (target) => !!target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

  let gPressed = 0;
  document.addEventListener('keydown', (event) => {
    if ((event.metaKey || event.ctrlKey) && !event.altKey && event.code === 'KeyK') {
      event.preventDefault();
      openPalette();
      return;
    }
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
    if (document.querySelector('dialog[open]')) return;

    if (gPressed && Date.now() - gPressed < 1500) {
      gPressed = 0;
      const target = GO.find((g) => g[0] === event.code);
      if (target) { event.preventDefault(); window.location.href = target[2]; }
      return;
    }
    if (event.key === '?' || (event.code === 'Slash' && event.shiftKey)) { event.preventDefault(); showHotkeys(); }
    else if (event.code === 'Slash') { event.preventDefault(); openPalette(); }
    else if (event.code === 'KeyG' && !event.shiftKey) { gPressed = Date.now(); }
    else if (event.code === 'KeyT' && !event.shiftKey) { toggleTheme(); }
  });

  document.addEventListener('click', (event) => {
    if (event.target.closest('[data-palette]')) { event.preventDefault(); openPalette(); }
    else if (event.target.closest('[data-theme-toggle]')) { event.preventDefault(); toggleTheme(event.target.closest('[data-theme-toggle]')); }
    else if (event.target.closest('[data-hotkeys]')) { event.preventDefault(); showHotkeys(); }
  });

  // Search button hint: ⌘K on Mac, Ctrl K elsewhere
  document.querySelectorAll('[data-mod-key]').forEach((kbd) => { kbd.textContent = isMac ? '⌘' : 'Ctrl'; });

  /* ================= 4. Scroll animations and counters ================= */
  function setupReveal() {
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        io.unobserve(el);
        el.classList.add('is-revealed');
        setTimeout(() => { el.classList.remove('reveal', 'is-revealed'); el.style.removeProperty('--d'); }, 1000);
      });
    }, { rootMargin: '0px 0px -40px 0px', threshold: 0.1 });

    // Only blocks below the fold are animated; the first screen renders immediately
    const fold = window.innerHeight;
    document.querySelectorAll('[data-reveal] > *').forEach((el, i) => {
      if (el.getBoundingClientRect().top < fold) return;
      el.style.setProperty('--d', `${(i % 4) * 80}ms`);
      el.classList.add('reveal');
      io.observe(el);
    });
  }

  // Numbers in the "Shop in numbers" block count up from zero when it scrolls into view
  function countUp() {
    if (reduceMotion || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        const el = entry.target;
        const target = Number(el.dataset.count);
        const decimals = (el.dataset.count.split('.')[1] || '').length;
        const suffix = el.dataset.suffix || '';
        const start = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - start) / 1200);
          const value = target * (1 - Math.pow(1 - t, 3));
          el.textContent = value.toFixed(decimals).replace('.', ',') + suffix;
          if (t < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    document.querySelectorAll('[data-count]').forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight) return; // no flicker on the first screen
      io.observe(el);
    });
  }

  /* ================= 5. "Back to top" button and reading progress ================= */
  function setupScroll() {
    const button = node('button', 'to-top');
    button.type = 'button';
    button.setAttribute('aria-label', 'Наверх');
    button.innerHTML = '<svg class="to-top-ring" viewBox="0 0 52 52" aria-hidden="true">' +
      '<circle class="to-top-track" cx="26" cy="26" r="24"/>' +
      '<circle class="to-top-fill" cx="26" cy="26" r="24" pathLength="100"/></svg>' +
      '<span class="ico ico-chevrons-up" aria-hidden="true"></span>';
    button.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
    const bar = node('div', 'read-progress is-hidden');
    bar.setAttribute('aria-hidden', 'true');
    document.body.append(bar, button);
    const ring = button.querySelector('.to-top-fill');

    let queued = false;
    function update() {
      queued = false;
      const y = window.scrollY;
      const max = root.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, y / max) : 0;
      button.classList.toggle('is-visible', y > 400);
      ring.style.strokeDashoffset = String(100 - progress * 100);
      bar.style.transform = `scaleX(${progress})`;
      bar.classList.toggle('is-hidden', max < 200 || y < 10);
    }
    window.addEventListener('scroll', () => {
      if (!queued) { queued = true; requestAnimationFrame(update); }
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  // A link like index.html#faq-order expands the matching question
  function openFaqFromHash() {
    const target = window.location.hash && document.getElementById(window.location.hash.slice(1));
    if (target && target.tagName === 'DETAILS') target.open = true;
  }
  window.addEventListener('hashchange', openFaqFromHash);

  openFaqFromHash();
  setupReveal();
  countUp();
  setupScroll();
})();
