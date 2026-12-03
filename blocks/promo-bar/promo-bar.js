import { parseKeyValueRows, toRelativePath } from '../../scripts/commerce.js';

export default function decorate(block) {
  const cfg = parseKeyValueRows(block);
  const badge = cfg.badge || 'OFFER';
  const message = cfg.message || '';
  const code = cfg['coupon code'] || '';
  const ctaUrl = toRelativePath(cfg.cta || '/offers');

  block.setAttribute('data-target-zone', 'promo-bar');
  block.setAttribute('data-target-scope', 'indishop-promo-bar');
  block.textContent = '';

  const bar = document.createElement('div');
  bar.className = 'promo-bar-inner';

  const badgeEl = document.createElement('span');
  badgeEl.className = 'promo-bar-badge';
  badgeEl.textContent = badge;

  const textEl = document.createElement('span');
  textEl.className = 'promo-bar-text';
  textEl.textContent = message;

  bar.append(badgeEl, textEl);

  if (code) {
    const codeBtn = document.createElement('button');
    codeBtn.type = 'button';
    codeBtn.className = 'promo-bar-code';
    codeBtn.textContent = `CODE: ${code}`;
    codeBtn.title = 'Click to copy coupon code';
    codeBtn.addEventListener('click', () => {
      if (navigator.clipboard) navigator.clipboard.writeText(code);
      codeBtn.textContent = `COPIED: ${code} ✓`;
      setTimeout(() => { codeBtn.textContent = `CODE: ${code}`; }, 1500);
    });
    bar.appendChild(codeBtn);
  }

  const ctaLink = document.createElement('a');
  ctaLink.className = 'promo-bar-cta';
  ctaLink.href = ctaUrl;
  ctaLink.textContent = 'Shop Deal →';
  bar.appendChild(ctaLink);

  block.appendChild(bar);
}
