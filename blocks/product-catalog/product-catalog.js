import {
  addToCart,
  formatPrice,
  toRelativePath,
  updateNavBagCount,
} from '../../scripts/commerce.js';

function parsePriceValue(text) {
  const cleaned = text.replace(/[^\d]/g, '');
  return cleaned ? Number(cleaned) : 0;
}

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

function parseProductRow(row) {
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
  const catMatch = metaText.match(/Category:\s*([A-Za-z &]+)/i);
  const sku = skuMatch ? skuMatch[1].trim() : `UL-${Math.random().toString(36).slice(2, 7)}`;
  const category = catMatch ? catMatch[1].trim() : 'All';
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
    desc,
    price,
    mrp,
    discountLabel,
    sizes,
    cartHref,
  };
}

export default function decorate(block) {
  const products = [...block.children].map(parseProductRow).filter(Boolean);
  const categories = ['All', ...new Set(products.map((p) => p.category))];
  const params = new URLSearchParams(window.location.search);
  const urlCat = params.get('cat') || 'All';
  let searchQ = (params.get('q') || '').trim();
  let activeCategory = categories.find(
    (c) => c.toLowerCase() === urlCat.toLowerCase(),
  ) || 'All';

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

      const media = document.createElement('div');
      media.className = 'ul-product-media';
      if (p.picture) media.appendChild(p.picture.cloneNode(true));
      if (p.discountLabel) {
        const badge = document.createElement('span');
        badge.className = 'ul-discount-badge';
        badge.textContent = p.discountLabel;
        media.appendChild(badge);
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

      const addBtn = document.createElement('button');
      addBtn.type = 'button';
      addBtn.className = 'ul-add-btn';
      addBtn.textContent = 'ADD TO BAG';
      addBtn.addEventListener('click', () => {
        addToCart({
          sku: p.sku,
          brand: p.brand,
          name: p.name,
          price: p.price,
          mrp: p.mrp,
          size: selectedSize,
          imgSrc: p.imgSrc,
        });
        addBtn.textContent = 'ADDED TO BAG ✓';
        setTimeout(() => { addBtn.textContent = 'ADD TO BAG'; }, 1200);
        showToast(`${p.brand} ${p.name} (${selectedSize}) added to bag`, p.cartHref);
      });

      body.append(brandEl, titleEl, descEl, priceRow, sizeRow, addBtn);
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
