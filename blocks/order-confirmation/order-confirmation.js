import {
  formatPrice,
  getLastOrder,
  parseKeyValueRows,
  toRelativePath,
  updateNavBagCount,
} from '../../scripts/commerce.js';

export default function decorate(block) {
  const cfg = parseKeyValueRows(block);
  const symbol = cfg['currency symbol'] || '₹';
  const heading = cfg.heading || 'Order Placed Successfully!';
  const subheading = cfg.subheading || 'Thank you for shopping with UrbanLoom.';
  const eta = cfg['delivery estimate'] || 'Estimated delivery in 3–5 business days';
  const continueUrl = toRelativePath(cfg['continue shopping url'] || '/products');

  updateNavBagCount();
  const order = getLastOrder();
  block.textContent = '';

  if (!order) {
    const empty = document.createElement('div');
    empty.className = 'ul-confirm-card';
    empty.innerHTML = `
      <h2>No recent order found</h2>
      <p>Start shopping to place a Cash on Delivery order.</p>
      <a class="ul-primary-link" href="${continueUrl}">Browse Products</a>
    `;
    block.appendChild(empty);
    return;
  }

  const addr = order.address || {};
  const itemsMarkup = (order.items || []).map((i) => (
    `<li><span>${i.brand} ${i.name} (${i.size}) &times; ${i.qty}</span>`
    + `<strong>${formatPrice(i.price * i.qty, symbol)}</strong></li>`
  )).join('');

  const card = document.createElement('div');
  card.className = 'ul-confirm-card';
  card.innerHTML = `
    <div class="ul-confirm-badge">&#10003; CONFIRMED</div>
    <h2>${heading}</h2>
    <p>${subheading}</p>
    <div class="ul-confirm-meta">
      <div><span>Order ID</span><strong>${order.orderId}</strong></div>
      <div><span>Payment Mode</span><strong>${order.paymentMethod}</strong></div>
      <div>
        <span>Payable on Delivery</span>
        <strong>${formatPrice(order.totals?.total, symbol)}</strong>
      </div>
      <div><span>Delivery ETA</span><strong>${eta}</strong></div>
    </div>
    <div class="ul-confirm-address">
      <strong>Delivering To:</strong>
      <p>
        ${addr.fullName || ''} (${addr.phone || ''})<br>
        ${addr.street || ''}, ${addr.city || ''}, ${addr.state || ''} - ${addr.pincode || ''}
      </p>
    </div>
    <ul class="ul-confirm-items">${itemsMarkup}</ul>
    <a class="ul-primary-link" href="${continueUrl}">CONTINUE SHOPPING</a>
  `;
  block.appendChild(card);
}
