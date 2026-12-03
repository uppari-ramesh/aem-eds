import {
  clearCart,
  computeTotals,
  emitCommerceEvent,
  formatPrice,
  getCart,
  parseKeyValueRows,
  saveOrder,
  toRelativePath,
  updateNavBagCount,
} from '../../scripts/commerce.js';

export default function decorate(block) {
  const cfg = parseKeyValueRows(block);
  const symbol = cfg['currency symbol'] || '₹';
  const codDesc = cfg['cod description']
    || 'Pay in cash or doorstep UPI when your package arrives.';
  const submitLabel = cfg['submit button label'] || 'Submit & Place COD Order';
  const confirmUrl = toRelativePath(cfg['confirmation url'] || '/order-confirmation');
  const backUrl = toRelativePath(cfg['back to bag url'] || '/cart');

  const cart = getCart();
  updateNavBagCount(cart);
  block.setAttribute('data-target-zone', 'checkout-cod');
  block.textContent = '';

  if (!cart.length) {
    const empty = document.createElement('div');
    empty.className = 'ul-checkout-empty';
    empty.innerHTML = `
      <h2>Your bag is empty</h2>
      <p>Add items to your shopping bag before proceeding to checkout.</p>
      <a class="ul-primary-link" href="${backUrl}">Return to Shopping Bag</a>
    `;
    block.appendChild(empty);
    return;
  }

  const totals = computeTotals(cart);
  emitCommerceEvent('indishop:begin-checkout', {
    total: totals.total,
    itemCount: cart.reduce((s, i) => s + i.qty, 0),
  });
  const itemCount = cart.reduce((s, i) => s + i.qty, 0);
  const itemsMarkup = cart.map((i) => (
    `<li><span>${i.brand} ${i.name} (${i.size}) &times; ${i.qty}</span>`
    + `<strong>${formatPrice(i.price * i.qty, symbol)}</strong></li>`
  )).join('');

  const form = document.createElement('form');
  form.className = 'ul-checkout-layout';
  form.innerHTML = `
    <div class="ul-checkout-left">
      <section class="ul-checkout-card">
        <h3>1. Delivery Address</h3>
        <div class="ul-form-grid">
          <label>Full Name *
            <input name="fullName" required placeholder="e.g. Ramesh Uppari">
          </label>
          <label>Mobile Number *
            <input
              name="phone"
              type="tel"
              pattern="[0-9]{10}"
              required
              placeholder="10-digit mobile"
            >
          </label>
          <label>PIN Code *
            <input name="pincode" pattern="[0-9]{6}" required placeholder="6-digit PIN code">
          </label>
          <label>City *
            <input name="city" required placeholder="Bengaluru">
          </label>
          <label class="ul-span-2">Address (House No, Building, Street) *
            <input name="street" required placeholder="Flat 402, Indiranagar 100ft Road">
          </label>
          <label>State *
            <input name="state" required placeholder="Karnataka">
          </label>
        </div>
      </section>

      <section class="ul-checkout-card">
        <h3>2. Payment Option</h3>
        <label class="ul-cod-option">
          <input type="radio" name="paymentMethod" value="COD" checked required>
          <div>
            <strong>Cash on Delivery (COD)</strong>
            <p>${codDesc}</p>
          </div>
        </label>
      </section>
    </div>

    <aside class="ul-checkout-summary">
      <h3>ORDER SUMMARY (${itemCount} Items)</h3>
      <ul class="ul-mini-items">${itemsMarkup}</ul>
      <hr>
      <div class="ul-summary-line">
        <span>Total MRP</span>
        <span>${formatPrice(totals.totalMrp, symbol)}</span>
      </div>
      <div class="ul-summary-line ul-green">
        <span>Discount</span>
        <span>&minus;${formatPrice(totals.discount, symbol)}</span>
      </div>
      <div class="ul-summary-line">
        <span>Shipping</span>
        <span>${totals.shipping === 0 ? 'FREE' : formatPrice(totals.shipping, symbol)}</span>
      </div>
      <div class="ul-summary-total">
        <span>Payable on Delivery (COD)</span>
        <span>${formatPrice(totals.total, symbol)}</span>
      </div>
      <button type="submit" class="ul-submit-cod-btn">${submitLabel}</button>
    </aside>
  `;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const order = {
      orderId: `UL-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`,
      placedAt: new Date().toISOString(),
      paymentMethod: 'Cash on Delivery (COD)',
      address: data,
      items: cart,
      totals,
    };
    saveOrder(order);
    emitCommerceEvent('indishop:purchase', {
      orderId: order.orderId,
      total: totals.total,
      paymentMethod: order.paymentMethod,
      items: cart.map((i) => ({ id: i.sku, price: i.price, qty: i.qty })),
    });
    clearCart();
    window.location.href = confirmUrl;
  });

  block.appendChild(form);
}
