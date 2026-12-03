export const CART_KEY = 'urbanloom_bag_v1';
export const ORDER_KEY = 'urbanloom_last_order_v1';

export function formatPrice(amount, symbol = '₹') {
  return `${symbol}${Number(amount || 0).toLocaleString('en-IN')}`;
}

export function getCart() {
  try {
    const raw = localStorage.getItem(CART_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function getCartCount(cart = getCart()) {
  return cart.reduce((sum, item) => sum + (item.qty || 1), 0);
}

export function updateNavBagCount(cart = getCart()) {
  const count = getCartCount(cart);
  document.querySelectorAll('header a[href$="/cart"]').forEach((link) => {
    const label = link.querySelector('.ul-bag-text');
    if (label) {
      label.textContent = `Bag (${count})`;
    } else {
      link.textContent = `Bag (${count})`;
    }
  });
}

export function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
  updateNavBagCount(cart);
  window.dispatchEvent(new CustomEvent('urbanloom:cart-updated', { detail: { cart } }));
}

export function addToCart(item) {
  const cart = getCart();
  const existing = cart.find((c) => c.sku === item.sku && c.size === item.size);
  if (existing) {
    existing.qty += item.qty || 1;
  } else {
    cart.push({ ...item, qty: item.qty || 1 });
  }
  saveCart(cart);
  return cart;
}

export function updateCartQty(sku, size, delta) {
  const cart = getCart()
    .map((item) => (item.sku === sku && item.size === size
      ? { ...item, qty: Math.max(0, (item.qty || 1) + delta) }
      : item))
    .filter((item) => item.qty > 0);
  saveCart(cart);
  return cart;
}

export function removeFromCart(sku, size) {
  const cart = getCart().filter((item) => !(item.sku === sku && item.size === size));
  saveCart(cart);
  return cart;
}

export function clearCart() {
  saveCart([]);
}

export function saveOrder(order) {
  localStorage.setItem(ORDER_KEY, JSON.stringify(order));
}

export function getLastOrder() {
  try {
    const raw = localStorage.getItem(ORDER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

export function parseKeyValueRows(block) {
  const config = {};
  [...block.children].forEach((row) => {
    const cols = [...row.children];
    if (cols.length >= 2) {
      const key = cols[0].textContent.trim().toLowerCase();
      const link = cols[1].querySelector('a');
      config[key] = link ? link.getAttribute('href') : cols[1].textContent.trim();
    }
  });
  return config;
}

export function toRelativePath(urlOrPath) {
  if (!urlOrPath) return '/';
  try {
    const parsed = new URL(urlOrPath, window.location.origin);
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch (e) {
    return urlOrPath;
  }
}

export function computeTotals(cart, freeShippingThreshold = 999) {
  const totalMrp = cart.reduce((sum, i) => sum + (i.mrp || i.price) * i.qty, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const discount = Math.max(0, totalMrp - subtotal);
  const shipping = subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : 79;
  const total = subtotal + shipping;
  return {
    totalMrp,
    subtotal,
    discount,
    shipping,
    total,
  };
}
