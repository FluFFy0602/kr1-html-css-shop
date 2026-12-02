// Order page: product list grouped by category and a card for the selected product.
// order.html?product=<id> preselects a product. Loaded after data.js and main.js.
(function () {
  'use strict';

  const select = document.getElementById('order-product');
  const summaryTitle = document.getElementById('order-summary-title');
  const summaryPrice = document.getElementById('order-summary-price');
  const summaryText = document.getElementById('order-summary-text');
  const summaryMedia = document.getElementById('order-summary-media');

  CATEGORIES.forEach((category) => {
    const group = document.createElement('optgroup');
    group.label = category;
    PRODUCTS.filter((item) => item.category === category).forEach((item) => {
      const option = document.createElement('option');
      const price = formatPrice(calculateFinalPrice(item.price, item.discountPercent));
      option.value = item.id;
      option.textContent = `${item.title} — ${price}`;
      option.disabled = !item.isAvailable;
      if (!item.isAvailable) option.textContent += ' (нет в наличии)';
      // Extras for the custom dropdown (js/select.js)
      option.dataset.label = item.title;
      option.dataset.meta = item.isAvailable ? price : 'нет в наличии';
      option.dataset.image = `images/products/${item.id}-480.webp`;
      group.append(option);
    });
    select.append(group);
  });

  function showSummary() {
    const item = findProduct(select.value);
    summaryMedia.replaceChildren();
    if (!item) {
      summaryTitle.textContent = 'Товар не выбран';
      summaryPrice.textContent = '';
      summaryText.textContent = 'Выберите товар в форме — здесь появятся его фото и цена.';
      summaryMedia.hidden = true;
      return;
    }
    summaryTitle.textContent = item.title;
    summaryPrice.textContent = formatPrice(calculateFinalPrice(item.price, item.discountPercent));
    summaryText.textContent = createProductSummary(item);
    summaryMedia.append(createPicture(item, { className: 'order-summary__image', sizes: '300px' }));
    summaryMedia.hidden = false;
  }

  const preset = findProduct(new URLSearchParams(window.location.search).get('product'));
  if (preset && preset.isAvailable) select.value = preset.id;

  select.addEventListener('change', showSummary);
  document.getElementById('order-form').addEventListener('reset', () => setTimeout(showSummary, 0));
  showSummary();
})();
