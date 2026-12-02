// Cart page: lines from localStorage (getCart in main.js), quantity steppers,
// totals via reduce and a short checkout form with simulated submission.
// Loaded with defer after data.js and main.js.
(function () {
  'use strict';

  const layout = document.getElementById('cart-layout');
  const emptyState = document.getElementById('cart-empty');
  const list = document.getElementById('cart-list');
  const lead = document.getElementById('cart-lead');
  const itemsInput = document.getElementById('cart-items');
  const form = document.getElementById('cart-form');

  function plural(n, one, few, many) {
    const mod10 = n % 10;
    const mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
  }

  function iconButton(name, label, onClick) {
    const button = el('button', 'cart-line__icon-button');
    button.type = 'button';
    button.setAttribute('aria-label', label);
    button.append(icon(name));
    button.addEventListener('click', onClick);
    return button;
  }

  function createLine(line) {
    const item = findProduct(line.id);
    const unitPrice = calculateFinalPrice(item.price, item.discountPercent);
    const li = el('li', 'cart-line');

    const media = el('a', 'cart-line__media');
    media.href = `product.html?id=${encodeURIComponent(item.id)}`;
    media.tabIndex = -1;
    media.setAttribute('aria-hidden', 'true');
    media.append(createPicture(item, { className: 'cart-line__image', sizes: '96px', eager: true }));

    const info = el('div', 'cart-line__info');
    const title = el('a', 'cart-line__title', item.title);
    title.href = media.href;
    info.append(el('p', 'cart-line__category', item.category), title,
      el('p', 'cart-line__unit', `${formatPrice(unitPrice)} за шт.`));

    const qty = el('div', 'cart-line__qty');
    const inputId = `qty-${item.id}`;
    const label = el('label', 'visually-hidden', `Количество: ${item.title}`);
    label.htmlFor = inputId;
    const input = el('input', 'cart-line__input');
    input.id = inputId;
    input.type = 'number';
    input.inputMode = 'numeric';
    input.min = '1';
    input.max = String(CART_MAX_QTY);
    input.value = String(line.qty);
    input.addEventListener('change', () => {
      const value = Math.round(Number(input.value));
      setCartQty(item.id, Number.isFinite(value) && value > 0 ? value : 1);
    });
    const minus = iconButton('minus', `Уменьшить количество: ${item.title}`, () => setCartQty(item.id, line.qty - 1));
    const plus = iconButton('plus', `Увеличить количество: ${item.title}`, () => setCartQty(item.id, line.qty + 1));
    plus.disabled = line.qty >= CART_MAX_QTY;
    qty.append(label, minus, input, plus);

    const sum = el('p', 'cart-line__sum', formatPrice(unitPrice * line.qty));
    const remove = iconButton('trash', `Удалить из корзины: ${item.title}`, () => {
      setCartQty(item.id, 0);
      showToast(`«${item.title}» удалён из корзины`);
    });
    remove.classList.add('cart-line__remove');

    li.append(media, info, qty, sum, remove);
    return li;
  }

  function render() {
    const cart = getCart();
    const count = getCartCount(cart);
    const totals = getCartTotals(cart);
    const isEmpty = cart.length === 0;

    // Keep focus on the same control after re-render (e.g. while pressing "+" repeatedly)
    const focusedLabel = document.activeElement?.closest('.cart-line') ? document.activeElement.getAttribute('aria-label') : null;

    layout.hidden = isEmpty;
    emptyState.hidden = !isEmpty;
    lead.textContent = isEmpty
      ? 'Корзина пуста.'
      : `${count} ${plural(count, 'товар', 'товара', 'товаров')} на сумму ${formatPrice(totals.total)}`;

    list.replaceChildren(...cart.map(createLine));
    document.getElementById('cart-count').textContent = String(count);
    document.getElementById('cart-full').textContent = formatPrice(totals.full);
    document.getElementById('cart-saving').textContent = totals.saving > 0 ? `−${formatPrice(totals.saving)}` : '0 руб.';
    document.getElementById('cart-total').textContent = formatPrice(totals.total);
    itemsInput.value = JSON.stringify(cart);

    if (focusedLabel) {
      const target = Array.from(list.querySelectorAll('[aria-label]')).find((node) => node.getAttribute('aria-label') === focusedLabel);
      (target && !target.disabled ? target : list.querySelector('.cart-line__input') || document.getElementById('main')).focus();
    }
  }

  document.getElementById('cart-clear').addEventListener('click', () => {
    clearCart();
    showToast('Корзина очищена');
  });

  // After the simulated submission the order is "placed": the cart is emptied
  form.addEventListener('form:sent', (event) => {
    console.log('Заказ из корзины:', JSON.parse(event.detail.items), getCartTotals());
    clearCart();
  });

  document.addEventListener('cart:change', render);
  // Another tab changed the cart
  window.addEventListener('storage', (event) => {
    if (event.key === CART_KEY) {
      updateCartUI();
      render();
    }
  });

  render();
})();
