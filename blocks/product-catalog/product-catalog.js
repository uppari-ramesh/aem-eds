import {
  addToCart,
  formatPrice,
  parseCatalogRow,
  recordProductView,
  updateNavBagCount,
} from '../../scripts/commerce.js';

function showToast(message, cartHref) {
  let toast = document.querySelector('.ul-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'ul-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = '';
  const msgSpan = document.createElement('span');
  msgSpan.textContent = message;
  const bagLink = document.createElement('a');
  bagLink.href = cartHref;
  bagLink.textContent = 'VIEW BAG →';
  toast.append(msgSpan, bagLink);

  toast.classList.add('visible');
  clearTimeout(toast.hideTimer);
  toast.hideTimer = setTimeout(() => toast.classList.remove('visible'), 3500);
}

function openQuickView(p, defaultSize, onAdd) {
  recordProductView(p);
  let modal = document.querySelector('.ul-qv-backdrop');
  if (!modal) {
    modal = document.createElement('div');
    modal.className = 'ul-qv-backdrop';
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('open');
    });
    document.body.appendChild(modal);
  }

  let selectedSize = defaultSize;
  modal.textContent = '';
  const dialog = document.createElement('div');
  dialog.className = 'ul-qv-dialog';
  dialog.innerHTML = `
    <button type="button" class="ul-qv-close" aria-label="Close">&times;</button>
    <div class="ul-qv-media"><img src="${p.imgSrc}" alt="${p.name}"></div>
    <div class="ul-qv-info">
      <div class="ul-brand">${p.brand} · ${p.category}</div>
      <h3>${p.name}</h3>
      ${p.rating ? `<div class="ul-rating">${p.rating}</div>` : ''}
      <p class="ul-desc">${p.desc}</p>
      <div class="ul-price-row">
        <span class="ul-price">${formatPrice(p.price)}</span>
        ${p.mrp > p.price ? `<span class="ul-mrp">${formatPrice(p.mrp)}</span>` : ''}
        ${p.discountLabel ? `<span class="ul-off-text">(${p.discountLabel})</span>` : ''}
      </div>
      <div class="ul-size-row"></div>
      <button type="button" class="ul-add-btn">ADD TO BAG</button>
    </div>
  `;

  const sizeRow = dialog.querySelector('.ul-size-row');
  p.sizes.forEach((sz) => {
    const pill = document.createElement('button');
    pill.type = 'button';
    pill.className = `ul-size-pill${sz === selectedSize ? ' active' : ''}`;
    pill.textContent = sz;
    pill.addEventListener('click', () => {
      selectedSize = sz;
      sizeRow.querySelectorAll('.ul-size-pill').forEach((b) => b.classList.remove('active'));
      pill.classList.add('active');
    });
    sizeRow.appendChild(pill);
  });

  dialog.querySelector('.ul-qv-close').addEventListener('click', () => {
    modal.classList.remove('open');
  });
  dialog.querySelector('.ul-add-btn').addEventListener('click', () => {
    onAdd(selectedSize);
    modal.classList.remove('open');
  });

  modal.appendChild(dialog);
  modal.classList.add('open');
}

export default function decorate(block) {
  const products = [...block.children].map(parseCatalogRow).filter(Boolean);
  const categories = ['All', ...new Set(products.map((p) => p.category))];
  const params = new URLSearchParams(window.location.search);
  const urlCat = params.get('cat') || 'All';
  let searchQ = (params.get('q') || '').trim();
  let activeCategory = categories.find(
    (c) => c.toLowerCase() === urlCat.toLowerCase(),
  ) || 'All';

  block.setAttribute('data-target-zone', 'product-catalog');
  block.textContent = '';

  const filterBar = document.createElement('div');
  filterBar.className = 'ul-filter-bar';

  const grid = document.createElement('div');
  grid.className = 'ul-product-grid';

  function renderProducts() {
    grid.textContent = '';
    const byCat = activeCategory === 'All'
      ? products
      : products.filter((p) => p.category.toLowerCase() === activeCategory.toLowerCase());
    const filtered = !searchQ
      ? byCat
      : byCat.filter((p) => `${p.brand} ${p.name} ${p.category} ${p.desc}`
        .toLowerCase().includes(searchQ.toLowerCase()));

    filtered.forEach((p) => {
      let selectedSize = p.sizes[0] || 'One Size';

      const card = document.createElement('article');
      card.className = 'ul-product-card';
      card.setAttribute('data-entity-id', p.sku);
      card.setAttribute('data-entity-category', p.category);
      card.setAttribute('data-entity-value', String(p.price));

      const media = document.createElement('div');
      media.className = 'ul-product-media';
      if (p.picture) media.appendChild(p.picture.cloneNode(true));
      if (p.discountLabel) {
        const badge = document.createElement('span');
        badge.className = 'ul-discount-badge';
        badge.textContent = p.discountLabel;
        media.appendChild(badge);
      }
      if (p.tag) {
        const tagEl = document.createElement('span');
        tagEl.className = 'ul-tag-badge';
        tagEl.textContent = p.tag;
        media.appendChild(tagEl);
      }

      const body = document.createElement('div');
      body.className = 'ul-product-body';

      const brandEl = document.createElement('div');
      brandEl.className = 'ul-brand';
      brandEl.textContent = p.brand;

      const titleEl = document.createElement('h3');
      titleEl.className = 'ul-title';
      titleEl.textContent = p.name;

      const descEl = document.createElement('p');
      descEl.className = 'ul-desc';
      descEl.textContent = p.desc;

      const priceRow = document.createElement('div');
      priceRow.className = 'ul-price-row';
      const priceEl = document.createElement('span');
      priceEl.className = 'ul-price';
      priceEl.textContent = formatPrice(p.price);
      priceRow.appendChild(priceEl);

      if (p.mrp > p.price) {
        const mrpEl = document.createElement('span');
        mrpEl.className = 'ul-mrp';
        mrpEl.textContent = formatPrice(p.mrp);
        priceRow.appendChild(mrpEl);
      }

      if (p.discountLabel) {
        const offEl = document.createElement('span');
        offEl.className = 'ul-off-text';
        offEl.textContent = `(${p.discountLabel})`;
        priceRow.appendChild(offEl);
      }

      const sizeRow = document.createElement('div');
      sizeRow.className = 'ul-size-row';
      p.sizes.forEach((sz, idx) => {
        const pill = document.createElement('button');
        pill.type = 'button';
        pill.className = `ul-size-pill${idx === 0 ? ' active' : ''}`;
        pill.textContent = sz;
        pill.addEventListener('click', () => {
          selectedSize = sz;
          sizeRow.querySelectorAll('.ul-size-pill').forEach((b) => b.classList.remove('active'));
          pill.classList.add('active');
        });
        sizeRow.appendChild(pill);
      });

      const handleAdd = (sz) => {
        addToCart({
          sku: p.sku,
          brand: p.brand,
          name: p.name,
          category: p.category,
          price: p.price,
          mrp: p.mrp,
          size: sz,
          imgSrc: p.imgSrc,
        });
        showToast(`${p.brand} ${p.name} (${sz}) added to bag`, p.cartHref);
      };

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'ul-add-btn';
      addBtn.textContent = 'ADD TO BAG';
      addBtn.addEventListener('click', () => {
        handleAdd(selectedSize);
        addBtn.textContent = 'ADDED TO BAG ✓';
        setTimeout(() => { addBtn.textContent = 'ADD TO BAG'; }, 1200);
      });

      media.addEventListener('click', () => openQuickView(p, selectedSize, handleAdd));
      titleEl.addEventListener('click', () => openQuickView(p, selectedSize, handleAdd));

      body.append(brandEl, titleEl);
      if (p.rating) {
        const ratingEl = document.createElement('div');
        ratingEl.className = 'ul-rating';
        ratingEl.textContent = p.rating;
        body.appendChild(ratingEl);
      }
      body.append(descEl, priceRow, sizeRow, addBtn);
      card.append(media, body);
      grid.appendChild(card);
    });
  }

  categories.forEach((cat) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = `ul-filter-chip${cat === activeCategory ? ' active' : ''}`;
    chip.textContent = cat;
    chip.addEventListener('click', () => {
      activeCategory = cat;
      filterBar.querySelectorAll('.ul-filter-chip').forEach((c) => c.classList.remove('active'));
      chip.classList.add('active');
      renderProducts();
    });
    filterBar.appendChild(chip);
  });

  if (searchQ) {
    const clearChip = document.createElement('button');
    clearChip.type = 'button';
    clearChip.className = 'ul-filter-chip active';
    clearChip.textContent = `Search: "${searchQ}" ×`;
    clearChip.addEventListener('click', () => {
      searchQ = '';
      clearChip.remove();
      renderProducts();
    });
    filterBar.appendChild(clearChip);
  }

  block.append(filterBar, grid);
  renderProducts();
  updateNavBagCount();
}
