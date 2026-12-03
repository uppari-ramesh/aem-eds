export const CART_KEY = 'urbanloom_bag_v1';
export const ORDER_KEY = 'urbanloom_last_order_v1';
export const VIEWED_KEY = 'indishop_viewed_v1';

export function formatPrice(amount, symbol = '₹') {
  return `${symbol}${Number(amount || 0).toLocaleString('en-IN')}`;
}

export function emitCommerceEvent(eventName, detail = {}) {
  window.adobeDataLayer = window.adobeDataLayer || [];
  window.adobeDataLayer.push({ event: eventName, ...detail });
  window.dispatchEvent(new CustomEvent(eventName, { detail }));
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
  emitCommerceEvent('indishop:add-to-cart', {
    entity: {
      id: item.sku,
      name: item.name,
      categoryId: item.category || 'All',
      value: item.price,
    },
    cartCount: getCartCount(cart),
  });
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

export function getViewedProducts() {
  try {
    const raw = localStorage.getItem(VIEWED_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

export function recordProductView(product) {
  const entry = {
    sku: product.sku,
    category: product.category,
    name: product.name,
    price: product.price,
  };
  const next = [entry, ...getViewedProducts().filter((v) => v.sku !== product.sku)].slice(0, 8);
  localStorage.setItem(VIEWED_KEY, JSON.stringify(next));
  emitCommerceEvent('indishop:product-view', {
    entity: {
      id: product.sku,
      name: product.name,
      categoryId: product.category,
      value: product.price,
      thumbnailUrl: product.imgSrc || '',
    },
  });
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

function parsePriceValue(text) {
  const cleaned = text.replace(/[^\d]/g, '');
  return cleaned ? Number(cleaned) : 0;
}

export function parseCatalogRow(row) {
  const cols = [...row.children];
  if (cols.length < 4) return null;

  const picture = cols[0].querySelector('picture') || cols[0].querySelector('img');
  const imgEl = cols[0].querySelector('img');
  const imgSrc = imgEl ? imgEl.getAttribute('src') : '';

  const infoParas = [...cols[1].querySelectorAll('p')];
  const titlePara = infoParas[0] ? infoParas[0].textContent.trim() : 'IndiShop Item';
  const [brandPart, ...nameParts] = titlePara.split('—');
  const brand = nameParts.length ? brandPart.trim() : 'IndiShop';
  const name = nameParts.length ? nameParts.join('—').trim() : brandPart.trim();

  const metaText = infoParas[1] ? infoParas[1].textContent.trim() : '';
  const skuMatch = metaText.match(/SKU:\s*([A-Za-z0-9-]+)/i);
  const catMatch = metaText.match(/Category:\s*([A-Za-z &]+?)(?:\s*·|$)/i);
  const ratingMatch = metaText.match(/Rating:\s*([^·]+?)(?:\s*·|$)/i);
  const tagMatch = metaText.match(/Tag:\s*([^·]+?)(?:\s*·|$)/i);

  const sku = skuMatch ? skuMatch[1].trim() : `IS-${Math.random().toString(36).slice(2, 7)}`;
  const category = catMatch ? catMatch[1].trim() : 'All';
  const rating = ratingMatch ? ratingMatch[1].trim() : '';
  const tag = tagMatch ? tagMatch[1].trim() : '';
  const desc = infoParas[2] ? infoParas[2].textContent.trim() : '';

  const priceParas = [...cols[2].querySelectorAll('p')];
  const priceText = priceParas[0] ? priceParas[0].textContent : '';
  const priceNumbers = priceText.match(/₹\s*[\d,]+/g) || [];
  const price = parsePriceValue(priceNumbers[0] || priceText);
  const mrp = priceNumbers[1] ? parsePriceValue(priceNumbers[1]) : price;
  const discountMatch = priceText.match(/(\d+%\s*OFF)/i);
  const discountLabel = discountMatch ? discountMatch[1].toUpperCase() : '';

  const rawSizes = priceParas[1] ? priceParas[1].textContent : 'Sizes: One Size';
  const sizesText = rawSizes.replace(/^Sizes:\s*/i, '');
  const sizes = sizesText.split(',').map((s) => s.trim()).filter(Boolean);

  const actionLink = cols[3].querySelector('a');
  const cartHref = toRelativePath(actionLink ? actionLink.getAttribute('href') : '/cart');

  return {
    picture,
    imgSrc,
    brand,
    name,
    sku,
    category,
    rating,
    tag,
    desc,
    price,
    mrp,
    discountLabel,
    sizes,
    cartHref,
  };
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
