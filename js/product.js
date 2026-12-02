// Product page: product.html?id=<id>. Loaded after data.js and main.js.
(function () {
  'use strict';

  const id = new URLSearchParams(window.location.search).get('id');
  const item = findProduct(id);
  const page = document.getElementById('product');
  const notFound = document.getElementById('product-not-found');
  const crumb = document.getElementById('breadcrumb-product');

  if (!item) {
    crumb.textContent = 'Товар не найден';
    document.title = 'Товар не найден — Орбита Маркет';
    notFound.hidden = false;
    return;
  }

  const finalPrice = calculateFinalPrice(item.price, item.discountPercent);
  document.title = `${item.title} — Орбита Маркет`;
  document.querySelector('meta[name="description"]').setAttribute('content', `${item.title}: ${item.short}`);
  crumb.textContent = item.title;

  const media = document.getElementById('product-media');
  media.prepend(createPicture(item, {
    className: 'product-page__image',
    sizes: '(min-width: 1024px) 560px, (min-width: 768px) 50vw, 100vw',
    eager: true,
    large: true,
  }));

  document.getElementById('product-category').textContent = item.category;
  document.getElementById('product-title').textContent = item.title;
  document.getElementById('product-description').textContent = item.description;
  document.getElementById('product-rating').append(icon('star'), document.createTextNode(`${String(item.rating).replace('.', ',')} из 5`));

  const status = document.getElementById('product-status');
  status.textContent = getProductStatus(item);
  status.classList.add(item.isAvailable ? 'tag--success' : 'tag--danger');

  document.getElementById('product-price').textContent = formatPrice(finalPrice);
  if (item.discountPercent > 0) {
    const old = document.getElementById('product-old-price');
    old.textContent = `Без скидки ${formatPrice(item.price)} · выгода ${formatPrice(calculateDiscount(item.price, item.discountPercent))}`;
    old.hidden = false;
  }

  const actions = document.getElementById('product-actions');
  const orderButton = document.getElementById('product-order');
  if (item.isAvailable) {
    orderButton.dataset.product = item.id;
    const cartButton = createCartButton(item);
    cartButton.classList.add('button--lg');
    cartButton.removeAttribute('aria-label');
    actions.prepend(cartButton);
  } else {
    orderButton.disabled = true;
    orderButton.textContent = 'Нет в наличии';
  }
  actions.append(createFavoriteButton(item, true));

  const specs = document.getElementById('product-specs');
  item.specs.forEach(([name, value]) => {
    const row = document.createElement('tr');
    const nameCell = el('th', 'specs-table__name', name);
    nameCell.scope = 'row';
    row.append(nameCell, el('td', 'specs-table__value', value));
    specs.append(row);
  });

  page.hidden = false;
})();
