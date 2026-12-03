import {
  computeTotals,
  formatPrice,
  getCart,
  parseKeyValueRows,
  removeFromCart,
  toRelativePath,
  updateCartQty,
  updateNavBagCount,
} from '../../scripts/commerce.js';

export default function decorate(block) {
  const cfg = parseKeyValueRows(block);
  const symbol = cfg['currency symbol'] || '₹';
  const threshold = Number(cfg['free shipping threshold'] || 999);
  const checkoutUrl = toRelativePath(cfg['checkout url'] || '/checkout');
  const shopUrl = toRelativePath(cfg['continue shopping url'] || '/products');
  const checkoutCta = cfg['checkout cta'] || 'PLACE ORDER';
  const emptyTitle = cfg['empty bag title'] || 'Hey, it feels so light!';
  const emptyMsg = cfg['empty bag message'] || 'There is nothing in your bag.';

  function render() {
    const cart = getCart();
    updateNavBagCount(cart);
    block.textContent = '';

    if (!cart.length) {
      const emptyBox = document.createElement('div');
      emptyBox.className = 'ul-empty-bag';
      emptyBox.innerHTML = `
        <h2>${emptyTitle}</h2>
        <p>${emptyMsg}</p>
        <a class="ul-primary-link" href="${shopUrl}">ADD ITEMS FROM CATALOG</a>
      `;
      block.appendChild(emptyBox);
      return;
    }

    const totals = computeTotals(cart, threshold);
    const wrapper = document.createElement('div');
    wrapper.className = 'ul-cart-layout';

    const itemsCol = document.createElement('div');
    itemsCol.className = 'ul-cart-items';

    cart.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'ul-cart-item';
      const mrpHtml = item.mrp > item.price
        ? `<span class="ul-mrp">${formatPrice(item.mrp * item.qty, symbol)}</span>`
        : '';

      card.innerHTML = `
        <img class="ul-cart-thumb" src="${item.imgSrc || ''}" alt="${item.name}">
        <div class="ul-cart-details">
          <div class="ul-brand">${item.brand}</div>
          <div class="ul-cart-name">${item.name}</div>
          <div class="ul-cart-meta">Size: <strong>${item.size}</strong> · SKU: ${item.sku}</div>
          <div class="ul-qty-controls">
            <button type="button" class="ul-qty-dec" aria-label="Decrease quantity">&minus;</button>
            <span class="ul-qty-val">${item.qty}</span>
            <button type="button" class="ul-qty-inc" aria-label="Increase quantity">+</button>
            <button type="button" class="ul-remove-btn">REMOVE</button>
          </div>
        </div>
        <div class="ul-cart-price">
          <strong>${formatPrice(item.price * item.qty, symbol)}</strong>
          ${mrpHtml}
        </div>
      `;

      card.querySelector('.ul-qty-dec').addEventListener('click', () => {
        updateCartQty(item.sku, item.size, -1);
        render();
      });
      card.querySelector('.ul-qty-inc').addEventListener('click', () => {
        updateCartQty(item.sku, item.size, 1);
        render();
      });
      card.querySelector('.ul-remove-btn').addEventListener('click', () => {
        removeFromCart(item.sku, item.size);
        render();
      });

      itemsCol.appendChild(card);
    });

    const itemCount = cart.reduce((s, i) => s + i.qty, 0);
    const shippingLabel = totals.shipping === 0
      ? '<span class="ul-green">FREE</span>'
      : formatPrice(totals.shipping, symbol);

    const summaryCol = document.createElement('aside');
    summaryCol.className = 'ul-cart-summary';
    summaryCol.innerHTML = `
      <h3>PRICE DETAILS (${itemCount} Items)</h3>
      <div class="ul-summary-line">
        <span>Total MRP</span>
        <span>${formatPrice(totals.totalMrp, symbol)}</span>
      </div>
      <div class="ul-summary-line ul-green">
        <span>Discount on MRP</span>
        <span>&minus;${formatPrice(totals.discount, symbol)}</span>
      </div>
      <div class="ul-summary-line">
        <span>Convenience Fee</span>
        <span class="ul-green">FREE</span>
      </div>
      <div class="ul-summary-line">
        <span>Delivery Fee</span>
        <span>${shippingLabel}</span>
      </div>
      <hr>
      <div class="ul-summary-total">
        <span>Total Amount</span>
        <span>${formatPrice(totals.total, symbol)}</span>
      </div>
      <a class="ul-place-order-btn" href="${checkoutUrl}">${checkoutCta}</a>
    `;

    wrapper.append(itemsCol, summaryCol);
    block.appendChild(wrapper);
  }

  render();
}
