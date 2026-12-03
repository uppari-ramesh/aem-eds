import {
  addToCart,
  formatPrice,
  getCart,
  getViewedProducts,
  parseCatalogRow,
  recordProductView,
} from '../../scripts/commerce.js';

export default function decorate(block) {
  const items = [...block.children].map(parseCatalogRow).filter(Boolean);
  const bagSkus = new Set(getCart().map((c) => c.sku));
  const viewedCats = new Set(getViewedProducts().map((v) => v.category));

  // Prioritize unseen items matching recently viewed categories; exclude items already in bag
  const filtered = items.filter((p) => !bagSkus.has(p.sku));
  const pool = (filtered.length ? filtered : items).sort((a, b) => {
    const aScore = viewedCats.has(a.category) ? 1 : 0;
    const bScore = viewedCats.has(b.category) ? 1 : 0;
    return bScore - aScore;
  });

  block.setAttribute('data-target-zone', 'recommendations');
  block.setAttribute('data-target-scope', 'indishop-recs');
  block.textContent = '';

  const shelf = document.createElement('div');
  shelf.className = 'ul-recs-grid';

  pool.slice(0, 4).forEach((p) => {
    const card = document.createElement('article');
    card.className = 'ul-rec-card';
    card.setAttribute('data-entity-id', p.sku);
    card.setAttribute('data-entity-category', p.category);
    card.setAttribute('data-entity-value', String(p.price));

    const media = document.createElement('div');
    media.className = 'ul-rec-media';
    if (p.picture) media.appendChild(p.picture.cloneNode(true));
    media.addEventListener('click', () => recordProductView(p));

    const body = document.createElement('div');
    body.className = 'ul-rec-body';

    const brand = document.createElement('div');
    brand.className = 'ul-rec-brand';
    brand.textContent = `${p.brand} · ${p.category}`;

    const title = document.createElement('h3');
    title.className = 'ul-rec-title';
    title.textContent = p.name;

    const priceRow = document.createElement('div');
    priceRow.className = 'ul-rec-price';
    priceRow.innerHTML = `<strong>${formatPrice(p.price)}</strong>`
      + `${p.discountLabel ? ` <span>${p.discountLabel}</span>` : ''}`;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ul-rec-add';
    btn.textContent = 'QUICK ADD';
    btn.addEventListener('click', () => {
      addToCart({
        sku: p.sku,
        brand: p.brand,
        name: p.name,
        category: p.category,
        price: p.price,
        mrp: p.mrp,
        size: p.sizes[0] || 'One Size',
        imgSrc: p.imgSrc,
      });
      btn.textContent = 'ADDED ✓';
      setTimeout(() => { btn.textContent = 'QUICK ADD'; }, 1200);
    });

    body.append(brand, title, priceRow, btn);
    card.append(media, body);
    shelf.appendChild(card);
  });

  block.appendChild(shelf);
}
