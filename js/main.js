// Shared site logic. Loaded with defer after js/data.js on every page.
//
// 1. Practice 15: product price and status functions, output to console and page.
// 2. Product cards: generated from the array (used by the home and catalog pages).
// 3. Favorites in localStorage.
// 4. Success notification.
// 5. Mobile menu and collapsible catalog filter.
// 6. Order modal dialog.
// 7. Form validation, phone mask and simulated server submission.
//
// All data is rendered via textContent / createElement, not innerHTML,
// so text from a form, localStorage or JSON can never turn into markup.

/* ================= 1. Practice 15: product object and functions ================= */
console.log('Файл main.js подключён');
console.table(product);

function formatPrice(price) {
  return `${Math.round(price).toLocaleString('ru-RU')} руб.`;
}

function calculateDiscount(price, discountPercent) {
  return price * discountPercent / 100;
}

function calculateFinalPrice(price, discountPercent) {
  const discountValue = calculateDiscount(price, discountPercent);
  return price - discountValue;
}

function getProductStatus(item) {
  if (item.isAvailable) {
    return 'В наличии';
  }

  return 'Нет в наличии';
}

function createProductSummary(item) {
  const finalPrice = calculateFinalPrice(item.price, item.discountPercent);
  const status = getProductStatus(item);

  return `${item.title} — ${formatPrice(finalPrice)}, ${status.toLowerCase()}.`;
}

const productSummary = createProductSummary(product);
console.log(formatPrice(product.price));
console.log(calculateDiscount(product.price, product.discountPercent));
console.log(calculateFinalPrice(product.price, product.discountPercent));
console.log(getProductStatus(product));
console.log(productSummary);

// Comparison and logical operators: a "good deal" is an in-stock product
// with a discount of at least 10% or a rating above 4.7
const isGoodDeal = product.isAvailable && (product.discountPercent >= 10 || product.rating > 4.7);
console.log('Выгодное предложение:', isGoodDeal);

const messageElement = document.querySelector('.js-message');
const productOutputElement = document.querySelector('.product-output');

if (messageElement) {
  messageElement.textContent = 'JavaScript подключён корректно.';
  messageElement.classList.add('is-ok');
}

if (productOutputElement) {
  // textContent renders the string as plain text. A string like <img src=x onerror=alert(1)>
  // would run a script via innerHTML, but here it is simply shown as characters.
  productOutputElement.textContent = productSummary;
}

/* ================= 2. Product cards ================= */
const BADGES = {
  hit: ['Хит', 'product-card__badge--hit'],
  new: ['Новинка', 'product-card__badge--new'],
  sale: ['Скидка', 'product-card__badge--sale'],
};

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function icon(name) {
  const node = el('span', `ico ico-${name}`);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

function findProduct(id) {
  return PRODUCTS.find((item) => item.id === id);
}

// Lazy pictures get their real sources only when they come close to the viewport.
// Native loading="lazy" starts far below the fold and would compete with the first photo.
const lazyPictures = 'IntersectionObserver' in window
  ? new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      observer.unobserve(entry.target);
      entry.target.querySelectorAll('[data-srcset]').forEach((node) => {
        node.srcset = node.dataset.srcset;
        node.removeAttribute('data-srcset');
      });
      const img = entry.target.querySelector('img[data-src]');
      if (img) {
        img.src = img.dataset.src;
        img.removeAttribute('data-src');
      }
    });
  }, { rootMargin: '100px 0px' })
  : null;

// <picture> with WebP and JPEG in two sizes: the browser picks the file by card width
function createPicture(item, { className, sizes, eager = false, large = false }) {
  const base = `images/products/${item.id}`;
  const widths = large ? [800, 1200] : [480, 800];
  const deferred = !eager && lazyPictures !== null;
  const picture = document.createElement('picture');

  const source = document.createElement('source');
  source.type = 'image/webp';
  source.sizes = sizes;
  source.setAttribute(deferred ? 'data-srcset' : 'srcset', widths.map((w) => `${base}-${w}.webp ${w}w`).join(', '));

  const img = document.createElement('img');
  img.className = className;
  img.width = widths[0];
  img.height = Math.round(widths[0] * 10 / 16);
  // Detailed photo description from data.js; the demo "product of the week" object borrows it by id
  img.alt = item.alt || findProduct(item.id)?.alt || item.title;
  img.decoding = 'async';
  if (eager) {
    img.fetchPriority = 'high';
  } else {
    img.loading = 'lazy';
  }
  img.sizes = sizes;
  img.setAttribute(deferred ? 'data-srcset' : 'srcset', widths.map((w) => `${base}-${w}.jpg ${w}w`).join(', '));
  img.setAttribute(deferred ? 'data-src' : 'src', `${base}-${widths[0]}.jpg`);

  picture.append(source, img);
  if (deferred) lazyPictures.observe(picture);
  return picture;
}

const CARD_SIZES = '(min-width: 1280px) 300px, (min-width: 1024px) 360px, (min-width: 768px) calc(50vw - 40px), calc(100vw - 32px)';

function createProductCard(item, { eager = false } = {}) {
  const card = el('article', 'product-card');
  if (item.badge === 'hit') card.classList.add('product-card--featured');
  if (item.discountPercent > 0) card.classList.add('product-card--discount');
  if (!item.isAvailable) card.classList.add('product-card--unavailable');

  const media = el('div', 'product-card__media');
  media.append(createPicture(item, { className: 'product-card__image', sizes: CARD_SIZES, eager }));
  const badge = item.isAvailable ? BADGES[item.badge] : ['Нет в наличии', 'product-card__badge--out'];
  if (badge) media.append(el('span', `product-card__badge ${badge[1]}`, badge[0]));
  media.append(createFavoriteButton(item));

  const body = el('div', 'product-card__body');
  const meta = el('div', 'product-card__meta');
  meta.append(el('p', 'product-card__category', item.category));
  const rating = el('span', 'rating');
  rating.setAttribute('role', 'img');
  rating.setAttribute('aria-label', `Оценка ${item.rating} из 5`);
  rating.append(icon('star'), document.createTextNode(String(item.rating).replace('.', ',')));
  meta.append(rating);

  const title = el('h3', 'product-card__title');
  const link = el('a', '', item.title);
  link.href = `product.html?id=${encodeURIComponent(item.id)}`;
  title.append(link);

  const footer = el('div', 'product-card__footer');
  const price = el('p', 'product-card__price', formatPrice(calculateFinalPrice(item.price, item.discountPercent)));
  if (item.discountPercent > 0) {
    const old = el('s', 'product-card__old-price', formatPrice(item.price));
    old.prepend(el('span', 'visually-hidden', 'Старая цена: '));
    price.append(old);
  }
  footer.append(price);

  const actions = el('div', 'product-card__actions');
  if (item.isAvailable) {
    actions.append(createCartButton(item));
    const order = el('button', 'button button--secondary product-card__button', 'Купить в 1 клик');
    order.type = 'button';
    order.dataset.product = item.id;
    order.setAttribute('aria-label', `Купить в 1 клик: ${item.title}`);
    actions.append(order);
  } else {
    const out = el('button', 'button product-card__button', 'Нет в наличии');
    out.type = 'button';
    out.disabled = true;
    actions.append(out);
  }
  footer.append(actions);

  body.append(meta, title, el('p', 'product-card__description', item.short), footer);
  card.append(media, body);
  return card;
}

function renderCards(container, items, { eagerCount = 0 } = {}) {
  const fragment = document.createDocumentFragment();
  items.forEach((item, index) => {
    const li = el('li', 'products-grid__item');
    li.append(createProductCard(item, { eager: index < eagerCount }));
    fragment.append(li);
  });
  container.replaceChildren(fragment);
}

/* ================= 3. Favorites (localStorage) ================= */
const FAVORITES_KEY = 'orbita-shop-favorites';

function getFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem(FAVORITES_KEY));
    return Array.isArray(saved) ? saved.filter((id) => typeof id === 'string') : [];
  } catch (error) {
    return [];
  }
}

function isFavorite(id) {
  return getFavorites().includes(id);
}

function toggleFavorite(id) {
  const favorites = getFavorites();
  const next = favorites.includes(id) ? favorites.filter((fav) => fav !== id) : [...favorites, id];
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  } catch (error) {
    // without storage, favorites last until the page is reloaded
  }
  updateFavoriteUI();
  document.dispatchEvent(new CustomEvent('favorites:change', { detail: { id, active: next.includes(id) } }));
  return next.includes(id);
}

function syncFavoriteButton(button) {
  const active = isFavorite(button.dataset.favorite);
  const name = button.dataset.title || '';
  button.setAttribute('aria-pressed', String(active));
  button.setAttribute('aria-label', active ? `Убрать из избранного: ${name}` : `Добавить в избранное: ${name}`);
  const text = button.querySelector('.fav-button__text');
  if (text) text.textContent = active ? 'В избранном' : 'В избранное';
}

function createFavoriteButton(item, withText = false) {
  const button = el('button', 'fav-button');
  button.type = 'button';
  button.dataset.favorite = item.id;
  button.dataset.title = item.title;
  button.append(icon('heart'));
  if (withText) {
    button.append(el('span', 'fav-button__text', 'В избранное'));
    button.removeAttribute('aria-label');
  }
  syncFavoriteButton(button);
  if (withText) button.removeAttribute('aria-label');
  return button;
}

function updateFavoriteUI() {
  const count = getFavorites().length;
  document.querySelectorAll('.fav-count').forEach((badge) => {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  });
  document.querySelectorAll('[data-favorite]').forEach((button) => {
    syncFavoriteButton(button);
    if (button.querySelector('.fav-button__text')) button.removeAttribute('aria-label');
  });
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-favorite]');
  if (!button) return;
  event.preventDefault();
  const active = toggleFavorite(button.dataset.favorite);
  button.classList.remove('is-popping');
  void button.offsetWidth; // restart the animation
  button.classList.add('is-popping');
  showToast(active ? `«${button.dataset.title}» — в избранном` : `«${button.dataset.title}» убран из избранного`);
});

/* ================= 3b. Cart (localStorage) ================= */
// The cart is an array of objects { id, qty }; prices are always taken from PRODUCTS,
// so a tampered localStorage value cannot change what the customer pays.
const CART_KEY = 'orbita-shop-cart';
const CART_MAX_QTY = 99;

function getCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY));
    if (!Array.isArray(saved)) return [];
    return saved
      .filter((entry) => entry && findProduct(entry.id) && Number.isInteger(entry.qty) && entry.qty > 0)
      .map((entry) => ({ id: entry.id, qty: Math.min(entry.qty, CART_MAX_QTY) }));
  } catch (error) {
    return [];
  }
}

function saveCart(cart) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  } catch (error) {
    // without storage, the cart lasts until the page is reloaded
  }
  updateCartUI();
  document.dispatchEvent(new CustomEvent('cart:change'));
}

function addToCart(id, qty = 1) {
  const cart = getCart();
  const entry = cart.find((line) => line.id === id);
  if (entry) {
    entry.qty = Math.min(entry.qty + qty, CART_MAX_QTY);
  } else {
    cart.push({ id, qty });
  }
  saveCart(cart);
}

function setCartQty(id, qty) {
  const cart = getCart();
  const next = qty > 0
    ? cart.map((line) => (line.id === id ? { id, qty: Math.min(qty, CART_MAX_QTY) } : line))
    : cart.filter((line) => line.id !== id);
  saveCart(next);
}

function clearCart() {
  saveCart([]);
}

function getCartCount(cart = getCart()) {
  return cart.reduce((sum, line) => sum + line.qty, 0);
}

function getCartTotals(cart = getCart()) {
  return cart.reduce((totals, line) => {
    const item = findProduct(line.id);
    const full = item.price * line.qty;
    const final = calculateFinalPrice(item.price, item.discountPercent) * line.qty;
    return { full: totals.full + full, total: totals.total + final, saving: totals.saving + full - final };
  }, { full: 0, total: 0, saving: 0 });
}

function createCartButton(item, withText = true) {
  const button = el('button', 'button button--primary product-card__button');
  button.type = 'button';
  button.dataset.cartAdd = item.id;
  button.append(icon('cart'));
  if (withText) button.append(document.createTextNode('В корзину'));
  button.setAttribute('aria-label', `В корзину: ${item.title}`);
  return button;
}

function updateCartUI() {
  const count = getCartCount();
  document.querySelectorAll('.cart-count').forEach((badge) => {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  });
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-cart-add]');
  if (!button) return;
  const item = findProduct(button.dataset.cartAdd);
  if (!item || !item.isAvailable) return;
  addToCart(item.id);
  button.classList.remove('is-popping');
  void button.offsetWidth; // restart the animation
  button.classList.add('is-popping');
  showToast(`«${item.title}» в корзине · всего товаров: ${getCartCount()}`);
});

/* ================= 4. Success notification ================= */
const toast = document.getElementById('success-message');
let toastTimer = 0;

function showToast(text) {
  if (!toast) return;
  toast.querySelector('.success-message__text').textContent = text;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 4000);
}

/* ================= 5. Mobile menu and catalog filter ================= */
const navToggle = document.querySelector('[data-nav-toggle]');
const navClose = document.querySelector('[data-nav-close]');
const navOverlay = document.querySelector('.nav-overlay');

function setNav(open) {
  document.body.classList.toggle('nav-open', open);
  navToggle?.setAttribute('aria-expanded', String(open));
  if (open) {
    navClose?.focus();
  } else if (document.activeElement?.closest('.site-nav')) {
    navToggle?.focus();
  }
}

navToggle?.addEventListener('click', () => setNav(true));
navClose?.addEventListener('click', () => setNav(false));
navOverlay?.addEventListener('click', () => setNav(false));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && document.body.classList.contains('nav-open')) setNav(false);
});
document.querySelectorAll('.site-nav a').forEach((link) => link.addEventListener('click', () => setNav(false)));

const filtersToggle = document.querySelector('.catalog-filters__toggle');
const filtersBody = document.getElementById('filters-body');
if (filtersToggle && filtersBody) {
  filtersBody.hidden = true;
  filtersToggle.addEventListener('click', () => {
    const open = filtersToggle.getAttribute('aria-expanded') !== 'true';
    filtersToggle.setAttribute('aria-expanded', String(open));
    filtersBody.hidden = !open;
  });
}

/* ================= 6. Order modal dialog ================= */
const orderDialog = document.getElementById('order-dialog');
const dialogProduct = document.getElementById('order-dialog-product');
const selectedProductInput = document.getElementById('selected-product');

document.addEventListener('click', (event) => {
  const button = event.target.closest('[data-product]');
  if (!button || !orderDialog) return;
  const item = findProduct(button.dataset.product);
  if (!item) return;

  selectedProductInput.value = item.id;
  dialogProduct.textContent = `${item.title} — ${formatPrice(calculateFinalPrice(item.price, item.discountPercent))}`;
  dialogProduct.hidden = false;
  orderDialog.showModal();
  document.body.classList.add('dialog-open');
});

orderDialog?.addEventListener('close', () => document.body.classList.remove('dialog-open'));
orderDialog?.querySelectorAll('[data-close-dialog]').forEach((button) => {
  button.addEventListener('click', () => orderDialog.close());
});

// A click on the dimmed backdrop targets the <dialog> itself: check that the pointer is outside its box.
// Clicks on native <select> options also report outside coordinates, so those are ignored.
orderDialog?.addEventListener('click', (event) => {
  if (event.target !== orderDialog) return;
  const box = orderDialog.getBoundingClientRect();
  const isOutside = event.clientX < box.left || event.clientX > box.right ||
    event.clientY < box.top || event.clientY > box.bottom;
  if (isOutside) orderDialog.close();
});

/* ================= 7. Forms: validation, phone mask, simulated submission ================= */
const ERROR_TEXTS = {
  valueMissing: 'Заполните это поле.',
  typeMismatch: 'Введите e-mail в формате name@example.ru.',
  patternMismatch: 'Введите телефон в формате +7 (900) 000-00-00.',
  tooShort: 'Слишком коротко: нужно хотя бы 2 символа.',
  rangeUnderflow: 'Выберите дату не раньше сегодняшней.',
};

function fieldError(field) {
  if (field.type === 'checkbox' && field.validity.valueMissing) return 'Нужно согласие на обработку данных.';
  if (field.validity.customError) return field.validationMessage;
  const key = Object.keys(ERROR_TEXTS).find((name) => field.validity[name]);
  return key ? ERROR_TEXTS[key] : 'Проверьте значение поля.';
}

// The error message is shown below the field and linked to it via aria-describedby
function showFieldError(field) {
  const errorId = `${field.id}-error`;
  let error = document.getElementById(errorId);
  if (!error) {
    error = el('p', 'order-form__error');
    error.id = errorId;
    error.hidden = true;
    field.closest('.order-form__field').append(error);
    field.setAttribute('aria-describedby', `${field.getAttribute('aria-describedby') || ''} ${errorId}`.trim());
  }

  if (field.checkValidity()) {
    field.removeAttribute('aria-invalid');
    error.hidden = true;
    return true;
  }

  field.setAttribute('aria-invalid', 'true');
  error.textContent = fieldError(field);
  error.hidden = false;
  return false;
}

function validateForm(form) {
  const fields = Array.from(form.elements).filter((field) => field.willValidate && field.id && !field.dataset.field);
  const results = fields.map((field) => showFieldError(field));
  const firstInvalid = fields[results.indexOf(false)];
  firstInvalid?.focus();
  return !firstInvalid;
}

// Simulated POST request: the "server" responds after 0.9 s. Later this becomes fetch(url, { method: 'POST' })
function sendForm(data) {
  console.log('Отправка формы (имитация):', data);
  return new Promise((resolve) => {
    setTimeout(() => resolve({ ok: true, id: Date.now() }), 900);
  });
}

document.querySelectorAll('form[data-validate]').forEach((form) => {
  const dateInput = form.querySelector('input[type="date"]');
  if (dateInput) dateInput.min = new Date().toISOString().slice(0, 10);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!validateForm(form)) return;

    const submit = form.querySelector('[type="submit"]');
    submit.classList.add('is-loading');
    submit.disabled = true;

    const data = Object.fromEntries(new FormData(form));
    const response = await sendForm(data);

    submit.classList.remove('is-loading');
    submit.disabled = false;
    if (response.ok) {
      form.dispatchEvent(new CustomEvent('form:sent', { detail: data }));
      form.reset();
      orderDialog?.close();
      showToast(form.dataset.success || 'Форма успешно отправлена!');
    }
  });

  // The error disappears as soon as the value becomes valid
  // (custom controls such as the date picker point to their native field via data-field)
  ['input', 'change'].forEach((type) => form.addEventListener(type, (event) => {
    const field = event.target.dataset.field ? document.getElementById(event.target.dataset.field) : event.target;
    if (field?.getAttribute('aria-invalid') === 'true') showFieldError(field);
  }));
});

// Phone mask: "7" becomes "+7", then parentheses, a space and hyphens are inserted automatically.
// Separators go only between digits, otherwise Backspace would get stuck on the mask.
function formatRuPhone(raw) {
  if (/[^\d\s()+\-.]/.test(raw)) return raw;

  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';

  const hasCountryCode = digits[0] === '7' || digits[0] === '8';
  const national = hasCountryCode ? digits.slice(1) : digits;
  if (national.length > 10) return raw;
  if (!national.length) return '+7';

  let result = `+7 (${national.slice(0, 3)}`;
  if (national.length > 3) result += `) ${national.slice(3, 6)}`;
  if (national.length > 6) result += `-${national.slice(6, 8)}`;
  if (national.length > 8) result += `-${national.slice(8, 10)}`;
  return result;
}

// Keep the caret after the same digit as before formatting
function caretAfterDigits(formatted, digitsBefore) {
  if (digitsBefore <= 0) return formatted.search(/\d/) + 1 || formatted.length;
  let seen = 0;
  for (let i = 0; i < formatted.length; i += 1) {
    if (/\d/.test(formatted[i])) {
      seen += 1;
      if (seen === digitsBefore) return i + 1;
    }
  }
  return formatted.length;
}

document.querySelectorAll('input[type="tel"]').forEach((phoneInput) => {
  phoneInput.addEventListener('input', () => {
    const typed = phoneInput.value;
    const caret = phoneInput.selectionStart ?? typed.length;
    const digitsBefore = typed.slice(0, caret).replace(/\D/g, '').length;
    const formatted = formatRuPhone(typed);
    if (formatted === typed) return;

    phoneInput.value = formatted;
    const position = caret >= typed.length ? formatted.length : caretAfterDigits(formatted, digitsBefore);
    phoneInput.setSelectionRange(position, position);
  });
});

/* ================= Startup ================= */
// Popular products on the home page: bestsellers from the array
const popularGrid = document.querySelector('[data-popular]');
if (popularGrid) {
  renderCards(popularGrid, PRODUCTS.filter((item) => item.badge === 'hit' && item.isAvailable).slice(0, 3));
}

// "Product of the week" on the home page: the practice 15 product object processed by the functions above
const deal = document.getElementById('deal');
if (deal) {
  const finalPrice = calculateFinalPrice(product.price, product.discountPercent);
  document.getElementById('deal-media').prepend(createPicture(product, {
    className: 'deal__image',
    sizes: '(min-width: 1024px) 440px, (min-width: 768px) 40vw, calc(100vw - 64px)',
    large: true,
  }));
  document.getElementById('deal-category').textContent = product.category;
  document.getElementById('deal-title').textContent = product.title;
  document.getElementById('deal-price').textContent = formatPrice(finalPrice);
  if (product.discountPercent > 0) {
    const oldPrice = document.getElementById('deal-old-price');
    oldPrice.textContent = formatPrice(product.price);
    oldPrice.prepend(el('span', 'visually-hidden', 'Старая цена: '));
    document.getElementById('deal-discount').textContent =
      `−${product.discountPercent} % · выгода ${formatPrice(calculateDiscount(product.price, product.discountPercent))}`;
  }

  const status = document.getElementById('deal-status');
  status.textContent = getProductStatus(product);
  status.classList.add(product.isAvailable ? 'tag--success' : 'tag--danger');
  document.getElementById('deal-rating').append(`Рейтинг ${String(product.rating).replace('.', ',')} из 5`);
  document.getElementById('deal-good').hidden = !isGoodDeal;

  const dealLink = document.getElementById('deal-link');
  dealLink.href = `product.html?id=${encodeURIComponent(product.id)}`;
  const dealCart = document.getElementById('deal-cart');
  if (product.isAvailable) {
    dealCart.dataset.cartAdd = product.id;
  } else {
    dealCart.disabled = true;
  }
}

updateFavoriteUI();
updateCartUI();
