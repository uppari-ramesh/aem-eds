import {
  emitCommerceEvent,
  getCart,
  getCartCount,
  getLastOrder,
  getViewedProducts,
  saveOrder,
} from './commerce.js';

const ALLOY_URL = 'https://cdn1.adoberesources.net/alloy/2.26.0/alloy.min.js';
const DATASTREAM_ID = 'c753be21-2d8c-4527-bbd8-b8f308ec4ac6';
const ORG_ID = 'E4C97E7D573F0C557F000101@AdobeOrg';
const PREHIDE_ID = 'alloy-prehiding';
const PREHIDE_TIMEOUT_MS = 1500;

let initialized = false;
let listenersAttached = false;

function isConsentDeclined() {
  const consent = new URLSearchParams(window.location.search).get('consent');
  return consent !== null && ['decline', 'false', '0', 'no'].includes(consent.toLowerCase());
}

export function applyTargetPrehiding() {
  if (isConsentDeclined() || document.getElementById(PREHIDE_ID)) return;
  const style = document.createElement('style');
  style.id = PREHIDE_ID;
  style.textContent = 'main { opacity: 0 !important; transition: opacity 0.15s ease; }';
  document.head.appendChild(style);
  setTimeout(() => {
    const el = document.getElementById(PREHIDE_ID);
    if (el) el.remove();
  }, PREHIDE_TIMEOUT_MS);
}

function clearTargetPrehiding() {
  const el = document.getElementById(PREHIDE_ID);
  if (el) el.remove();
}

function ensureAlloyQueue() {
  if (window.alloy) return;
  // eslint-disable-next-line no-underscore-dangle
  window.__alloyNS = window.__alloyNS || [];
  // eslint-disable-next-line no-underscore-dangle
  window.__alloyNS.push('alloy');
  window.alloy = (...args) => new Promise((resolve, reject) => {
    window.setTimeout(() => {
      window.alloy.q.push([resolve, reject, args]);
    });
  });
  window.alloy.q = [];
}

function loadAlloyScript() {
  if (document.querySelector(`script[src="${ALLOY_URL}"]`)) return;
  const script = document.createElement('script');
  script.src = ALLOY_URL;
  script.async = true;
  script.nonce = 'aem';
  document.head.appendChild(script);
}

export function initTarget() {
  if (initialized || isConsentDeclined()) return;
  initialized = true;
  applyTargetPrehiding();
  ensureAlloyQueue();
  loadAlloyScript();

  const debugEnabled = new URLSearchParams(window.location.search).has('at_debug');
  window.alloy('configure', {
    datastreamId: DATASTREAM_ID,
    orgId: ORG_ID,
    defaultConsent: 'in',
    prehidingStyle: 'main { opacity: 0 !important; }',
    debugEnabled,
  });
}

function buildPageTargetParams() {
  const cart = getCart();
  const cartTotal = cart.reduce((sum, i) => sum + (i.price * i.qty), 0);
  const viewed = getViewedProducts();
  const params = new URLSearchParams(window.location.search);

  return {
    pagePath: window.location.pathname,
    pageTitle: document.title,
    categoryFilter: params.get('cat') || 'All',
    searchQuery: params.get('q') || '',
    cartCount: String(getCartCount(cart)),
    cartTotal: String(cartTotal),
    hasItemsInBag: String(cart.length > 0),
    viewedCategories: [...new Set(viewed.map((v) => v.category))].join(','),
  };
}

function parseJsonOffer(raw) {
  if (raw && typeof raw === 'object') return raw;
  if (typeof raw === 'string' && raw.trim().startsWith('{')) {
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  }
  return null;
}

function applyPromoJson(zone, offer) {
  const {
    badge,
    message,
    code,
    ctaText,
    ctaHref,
  } = offer;
  const badgeEl = zone.querySelector('.promo-bar-badge');
  const msgEl = zone.querySelector('.promo-bar-text');
  const codeEl = zone.querySelector('.promo-bar-code');
  const ctaEl = zone.querySelector('.promo-bar-cta');
  if (badge && badgeEl) badgeEl.textContent = badge;
  if (message && msgEl) msgEl.textContent = message;
  if (code && codeEl) {
    codeEl.dataset.code = code;
    codeEl.textContent = `CODE: ${code}`;
  }
  if (ctaText && ctaEl) ctaEl.textContent = ctaText;
  if (ctaHref && ctaEl) ctaEl.href = ctaHref;
}

function applyScopeProposition(prop) {
  const { scope, items } = prop;
  if (!items || !items.length) return false;
  const zone = document.querySelector(`[data-target-scope="${scope}"]`);
  if (!zone) return false;
  const first = items[0];
  const rawContent = first?.data?.content ?? first?.data;
  const jsonOffer = parseJsonOffer(rawContent);

  if (jsonOffer && scope === 'indishop-promo-bar') {
    applyPromoJson(zone, jsonOffer);
    return true;
  }
  if (typeof rawContent === 'string' && rawContent.trim()) {
    zone.innerHTML = rawContent;
    return true;
  }
  return false;
}

function sendDisplayNotification(displayedProps) {
  if (!displayedProps.length || !window.alloy) return;
  window.alloy('sendEvent', {
    xdm: {
      eventType: 'decisioning.propositionDisplay',
      _experience: {
        decisioning: {
          propositions: displayedProps.map((p) => ({
            id: p.id,
            scope: p.scope,
            scopeDetails: p.scopeDetails,
          })),
        },
      },
    },
  });
}

function attachCommerceTargetEvents() {
  if (listenersAttached) return;
  listenersAttached = true;

  window.addEventListener('indishop:product-view', (e) => {
    const entity = e.detail?.entity;
    if (!entity || !window.alloy) return;
    window.alloy('sendEvent', {
      xdm: { eventType: 'commerce.productViews' },
      data: {
        __adobe: {
          target: {
            entity,
          },
        },
      },
    });
  });

  window.addEventListener('indishop:add-to-cart', (e) => {
    if (!window.alloy) return;
    window.alloy('sendEvent', {
      decisionScopes: ['indishop-add-to-cart'],
      xdm: { eventType: 'commerce.productListAdds' },
      data: {
        __adobe: {
          target: {
            entity: e.detail?.entity || {},
            cartCount: String(e.detail?.cartCount || 0),
          },
        },
      },
    });
  });

  window.addEventListener('indishop:begin-checkout', (e) => {
    if (!window.alloy) return;
    window.alloy('sendEvent', {
      decisionScopes: ['indishop-checkout'],
      xdm: { eventType: 'commerce.checkouts' },
      data: {
        __adobe: {
          target: {
            cartTotal: String(e.detail?.total || 0),
            itemCount: String(e.detail?.itemCount || 0),
          },
        },
      },
    });
  });

  window.addEventListener('indishop:purchase', (e) => {
    if (!window.alloy) return;
    const detail = e.detail || {};
    const items = detail.items || [];
    window.alloy('sendEvent', {
      decisionScopes: ['orderConfirmPage'],
      xdm: {
        eventType: 'commerce.purchases',
        commerce: {
          order: {
            id: detail.orderId || '',
            priceTotal: Number(detail.total || 0),
            currencyCode: 'INR',
          },
          purchases: { value: 1 },
        },
        productListItems: items.map((i) => ({
          SKU: i.sku || i.id,
          name: i.name || '',
          priceTotal: Number(i.price || 0) * Number(i.qty || 1),
          quantity: Number(i.qty || 1),
        })),
      },
      data: {
        __adobe: {
          target: {
            orderId: detail.orderId || '',
            orderTotal: String(detail.total || 0),
            productPurchasedId: items.map((i) => i.sku || i.id).join(','),
            paymentMethod: detail.paymentMethod || 'COD',
          },
        },
      },
    });
  });
}

function trackPendingOrderOnConfirmation() {
  if (!window.location.pathname.includes('/order-confirmation')) return;
  const order = getLastOrder();
  if (!order || order.tracked) return;
  order.tracked = true;
  saveOrder(order);
  emitCommerceEvent('indishop:purchase', {
    orderId: order.orderId,
    total: order.totals?.total || 0,
    paymentMethod: order.paymentMethod || 'Cash on Delivery (COD)',
    items: order.items || [],
  });
}

export async function renderTargetDecisions() {
  if (isConsentDeclined()) {
    clearTargetPrehiding();
    return;
  }
  initTarget();
  attachCommerceTargetEvents();

  try {
    const result = await window.alloy('sendEvent', {
      renderDecisions: true,
      decisionScopes: ['indishop-promo-bar', 'indishop-recs'],
      xdm: { eventType: 'web.webpagedetails.pageViews' },
      data: {
        __adobe: {
          target: buildPageTargetParams(),
        },
      },
    });

    const propositions = result?.propositions || [];
    const displayed = [];
    propositions.forEach((prop) => {
      if (['indishop-promo-bar', 'indishop-recs'].includes(prop.scope)) {
        if (applyScopeProposition(prop)) displayed.push(prop);
      }
    });
    sendDisplayNotification(displayed);
    trackPendingOrderOnConfirmation();
    window.dispatchEvent(new CustomEvent('indishop:target-rendered', { detail: { propositions } }));
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('Adobe Target delivery skipped:', err);
  } finally {
    clearTargetPrehiding();
  }
}
