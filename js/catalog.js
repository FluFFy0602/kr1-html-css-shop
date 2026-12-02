// Catalog: loads products from data/products.json via fetch, filters,
// sorting, "favorites only" and simple pagination.
// Loaded with defer after data.js and main.js (uses renderCards and getFavorites from them).
//
// Pattern: data → state → render → events → state update → re-render.
(function () {
  'use strict';

  const PAGE_SIZE = 6;
  const grid = document.getElementById('catalog-grid');
  const form = document.getElementById('filters-form');
  const sortSelect = document.getElementById('catalog-sort');
  const countText = document.getElementById('catalog-count');
  const pagination = document.getElementById('catalog-pagination');
  const searchInput = document.getElementById('catalog-search');
  const params = new URLSearchParams(window.location.search);

  const state = {
    products: [],
    query: (params.get('q') || '').trim(),
    categories: [],
    priceFrom: null,
    priceTo: null,
    onlyFavorites: params.get('favorites') === '1',
    sort: 'popular',
    page: 1,
  };

  // fetch doesn't work over file:// — fall back to the same array from js/data.js
  async function loadProducts() {
    try {
      const response = await fetch('data/products.json');
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return await response.json();
    } catch (error) {
      console.warn('Не удалось загрузить data/products.json, используется js/data.js:', error.message);
      return PRODUCTS;
    }
  }

  const SORTERS = {
    popular: (a, b) => b.rating - a.rating,
    'price-asc': (a, b) => calculateFinalPrice(a.price, a.discountPercent) - calculateFinalPrice(b.price, b.discountPercent),
    'price-desc': (a, b) => calculateFinalPrice(b.price, b.discountPercent) - calculateFinalPrice(a.price, a.discountPercent),
    title: (a, b) => a.title.localeCompare(b.title, 'ru'),
  };

  // Case-insensitive search that also treats "ё" as "е"
  function normalize(text) {
    return text.toLowerCase().replace(/ё/g, 'е');
  }

  function matchesQuery(item) {
    if (!state.query) return true;
    const haystack = normalize(`${item.title} ${item.category} ${item.short}`);
    return normalize(state.query).split(/\s+/).every((word) => haystack.includes(word));
  }

  function filtered() {
    const favorites = getFavorites();
    return state.products
      .filter(matchesQuery)
      .filter((item) => !state.categories.length || state.categories.includes(item.category))
      .filter((item) => {
        const price = calculateFinalPrice(item.price, item.discountPercent);
        return (state.priceFrom === null || price >= state.priceFrom) && (state.priceTo === null || price <= state.priceTo);
      })
      .filter((item) => !state.onlyFavorites || favorites.includes(item.id))
      .sort((a, b) => (b.isAvailable - a.isAvailable) || SORTERS[state.sort](a, b));
  }

  function plural(n, one, few, many) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
  }

  function renderPagination(pages) {
    pagination.replaceChildren();
    if (pages <= 1) return;

    const add = (label, page, { current = false, disabled = false, aria } = {}) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pagination__button';
      button.textContent = label;
      button.disabled = disabled;
      if (aria) button.setAttribute('aria-label', aria);
      if (current) button.setAttribute('aria-current', 'page');
      button.addEventListener('click', () => {
        state.page = page;
        render();
        document.getElementById('catalog-title').scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      pagination.append(button);
    };

    add('‹', state.page - 1, { disabled: state.page === 1, aria: 'Предыдущая страница' });
    for (let page = 1; page <= pages; page += 1) {
      add(String(page), page, { current: page === state.page, aria: `Страница ${page}` });
    }
    add('›', state.page + 1, { disabled: state.page === pages, aria: 'Следующая страница' });
  }

  function render() {
    const items = filtered();
    const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    state.page = Math.min(state.page, pages);
    const pageItems = items.slice((state.page - 1) * PAGE_SIZE, state.page * PAGE_SIZE);

    countText.textContent = `Найдено: ${items.length} ${plural(items.length, 'товар', 'товара', 'товаров')}` +
      (pages > 1 ? ` · страница ${state.page} из ${pages}` : '');

    if (!items.length) {
      const empty = document.createElement('li');
      empty.className = 'empty-state card';
      const title = document.createElement('p');
      if (state.query) {
        title.textContent = `По запросу «${state.query}» ничего не нашлось. Проверьте написание или сбросьте фильтры.`;
      } else if (state.onlyFavorites) {
        title.textContent = 'В избранном пока пусто. Нажмите на сердечко в карточке товара.';
      } else {
        title.textContent = 'Под выбранные фильтры ничего не подошло. Попробуйте изменить условия.';
      }
      empty.append(title);
      grid.replaceChildren(empty);
    } else {
      renderCards(grid, pageItems, { eagerCount: state.page === 1 ? 1 : 0 });
    }
    renderPagination(pages);
  }

  function readForm() {
    const data = new FormData(form);
    state.categories = data.getAll('category');
    const from = data.get('price-from');
    const to = data.get('price-to');
    state.priceFrom = from === '' ? null : Number(from);
    state.priceTo = to === '' ? null : Number(to);
    state.onlyFavorites = data.get('favorites') === '1';
    state.page = 1;
    render();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    readForm();
  });
  form.addEventListener('change', readForm);
  form.addEventListener('reset', () => setTimeout(readForm, 0));
  // Search runs on every keystroke; the query is kept in the address (?q=) so the result can be shared
  searchInput.value = state.query;
  searchInput.addEventListener('input', () => {
    state.query = searchInput.value.trim();
    state.page = 1;
    const url = new URL(window.location.href);
    if (state.query) url.searchParams.set('q', state.query); else url.searchParams.delete('q');
    history.replaceState(null, '', url);
    render();
  });

  sortSelect.addEventListener('change', () => {
    state.sort = sortSelect.value;
    state.page = 1;
    render();
  });

  // In "favorites only" mode, unchecking the heart removes the product from the list right away
  document.addEventListener('favorites:change', () => { if (state.onlyFavorites) render(); });

  form.elements.favorites.checked = state.onlyFavorites;
  if (state.onlyFavorites) document.getElementById('catalog-title').textContent = 'Избранное';

  // First paint uses the bundled array (js/data.js) so the first cards appear
  // without waiting for the network; the catalog then switches to the JSON data.
  state.products = PRODUCTS;
  render();

  // Re-render only when the JSON differs, so the painted cards are not replaced needlessly
  loadProducts().then((products) => {
    if (JSON.stringify(products) === JSON.stringify(state.products)) return;
    state.products = products;
    render();
  });
})();
