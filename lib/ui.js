import { T } from './i18n.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const money = (n, lang) => {
  const v = Number(n || 0);
  const num = v % 1 === 0 ? v.toLocaleString('en-US') : v.toLocaleString('en-US', { minimumFractionDigits: 2 });
  return lang === 'en' ? `EGP ${num}` : `${num} ج.م`;
};
export const link = (lang, p) => (lang === 'en' ? (p === '/' ? '/en' : '/en' + p) : (p === '/' ? '/' : p));
export const digits = (phone) => String(phone || '').replace(/[^\d]/g, '');
export function waLink(s, text) {
  const n = digits(s.whatsapp);
  if (!n) return '';
  return `https://wa.me/${n.startsWith('0') ? '2' + n : n}?text=${encodeURIComponent(text || '')}`;
}

const ICONS = {
  cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6h15l-1.7 8.4a2 2 0 0 1-2 1.6H9.3a2 2 0 0 1-2-1.6L5.4 4.9A1.5 1.5 0 0 0 4 3.7H2.5"/><circle cx="9.5" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2c-5.5 0-9.96 4.46-9.96 9.96 0 1.76.46 3.48 1.34 5L2 22l5.16-1.35a9.9 9.9 0 0 0 4.88 1.27h.01c5.5 0 9.96-4.46 9.96-9.96S17.54 2 12.04 2Zm5.8 14.1c-.24.68-1.4 1.3-1.94 1.34-.5.05-1.13.07-1.82-.12-.42-.11-.96-.29-1.65-.59-2.9-1.25-4.8-4.17-4.94-4.37-.15-.2-1.19-1.58-1.19-3 0-1.44.75-2.14 1.02-2.44.26-.3.57-.37.76-.37l.55.01c.17 0 .41-.07.63.48.24.57.8 1.98.87 2.12.07.15.12.32.02.51-.1.2-.15.32-.3.5l-.44.5c-.15.15-.3.32-.13.62.17.3.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.35 1.44.3.15.47.13.65-.07.17-.2.75-.87.95-1.17.2-.3.4-.25.67-.15.27.1 1.7.8 1.99.95.3.15.49.22.56.34.07.12.07.7-.17 1.38Z"/></svg>',
  truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2 7.5h11v9H2z"/><path d="M13 11h4l3 3.2V16h-7z"/><circle cx="6" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg>',
  cash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6 9.5v5M18 9.5v5"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l1.6 6.1L20 10l-6.4 1.9L12 18l-1.6-6.1L4 10l6.4-1.9z"/></svg>',
  tag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0l-7.2-7.2A2 2 0 0 1 3 12V4.5A1.5 1.5 0 0 1 4.5 3H12a2 2 0 0 1 1.4.6l7.2 7.2a2 2 0 0 1 0 2.6Z"/><circle cx="7.8" cy="7.8" r="1.2" fill="currentColor" stroke="none"/></svg>',
  ruler: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m3 16 13-13 5 5-13 13z"/><path d="M8 6.5 9.5 8M11 9l1.5 1.5M6 8.5 7.5 10M13.5 6.5 15 8"/></svg>',
};
export const icon = (n) => ICONS[n] || '';

export function layout({ lang, s, title, desc, path = '/', body, jsonld = [], active = '', noindex = false }) {
  const t = T[lang];
  const canonical = s.site_url.replace(/\/$/, '') + link(lang, path);
  const alt = s.site_url.replace(/\/$/, '') + (lang === 'en' ? (path === '/' ? '/' : path) : (path === '/' ? '/en' : '/en' + path));
  const wa = waLink(s, lang === 'ar' ? 'السلام عليكم، عايزة أستفسر عن منتجات روفى' : 'Hello, I would like to ask about Rofy products');
  const nav = [
    ['/', t.nav_home], ['/shop', t.nav_shop], ['/shop?cat=women', t.nav_women], ['/shop?cat=kids', t.nav_kids], ['/contact', t.nav_contact],
  ];
  return `<!doctype html>
<html lang="${t.htmlLang}" dir="${t.dir}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="alternate" hreflang="ar" href="${esc(s.site_url.replace(/\/$/, '') + path)}">
<link rel="alternate" hreflang="en" href="${esc(s.site_url.replace(/\/$/, '') + (path === '/' ? '/en' : '/en' + path))}">
<link rel="alternate" hreflang="x-default" href="${esc(s.site_url.replace(/\/$/, '') + path)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(s.store_name_ar)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:locale" content="${lang === 'ar' ? 'ar_EG' : 'en_EG'}">
<meta property="og:image" content="${esc(s.site_url.replace(/\/$/, '') + '/img/brand/banner.jpg')}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#FF7082">
${noindex ? '<meta name="robots" content="noindex,follow">' : ''}
<link rel="icon" href="/img/icon-192.png" sizes="192x192">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="preload" href="/fonts/cairo-ar.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/style.css?v=1">
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j)}</script>`).join('\n')}
</head>
<body data-lang="${lang}">
<a class="skip" href="#main">${lang === 'ar' ? 'روحي للمحتوى' : 'Skip to content'}</a>
<div class="topbar">
  <div class="wrap topbar-in">
    <span class="topbar-item">${icon('truck')} ${lang === 'ar' ? 'توصيل لكل محافظات مصر' : 'Delivery across Egypt'}</span>
    <span class="topbar-item">${icon('cash')} ${lang === 'ar' ? 'الدفع عند الاستلام' : 'Cash on delivery'}</span>
    ${wa ? `<a class="topbar-item topbar-wa" href="${esc(wa)}" target="_blank" rel="noopener">${icon('wa')} ${lang === 'ar' ? 'واتساب المكتب' : 'Office WhatsApp'}</a>` : ''}
  </div>
</div>
<header class="site-head">
  <div class="wrap head-in">
    <a class="brand" href="${link(lang, '/')}" aria-label="${esc(s.store_name_ar)} — ${esc(lang === 'ar' ? s.tagline_ar : s.tagline_en)}">
      <img class="brand-logo" src="/img/brand/logo-chip.png" alt="${esc(s.store_name_ar)}" width="86" height="46">
      <span class="brand-text"><small>${esc(lang === 'ar' ? s.tagline_ar : s.tagline_en)}</small></span>
    </a>
    <nav class="nav" aria-label="${lang === 'ar' ? 'التنقل' : 'Navigation'}">
      ${nav.map(([href, label]) => `<a href="${link(lang, href)}" class="${active === href ? 'is-active' : ''}">${esc(label)}</a>`).join('')}
    </nav>
    <div class="head-actions">
      <a class="lang-switch" href="${alt.replace(s.site_url.replace(/\/$/, ''), '')}" hreflang="${lang === 'ar' ? 'en' : 'ar'}">${lang === 'ar' ? 'EN' : 'عربي'}</a>
      <a class="cart-btn" href="${link(lang, '/cart')}" aria-label="${t.cart}">${icon('cart')}<span class="cart-count" data-cart-count>0</span></a>
    </div>
  </div>
</header>
<main id="main">${body}</main>
<footer class="site-foot">
  <div class="wrap foot-grid">
    <div class="foot-brand">
      <img class="foot-logo" src="/img/brand/logo-chip.png" alt="${esc(s.store_name_ar)}" width="92" height="49">
      <p>${esc(lang === 'ar' ? s.about_ar : s.about_en)}</p>
    </div>
    <div>
      <h3>${t.footer_links}</h3>
      <ul>${nav.map(([href, label]) => `<li><a href="${link(lang, href)}">${esc(label)}</a></li>`).join('')}</ul>
    </div>
    <div>
      <h3>${t.footer_contact}</h3>
      <ul>
        ${wa ? `<li><a href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a></li>` : ''}
        ${s.telegram ? `<li><a href="${esc(s.telegram)}" target="_blank" rel="noopener">Telegram</a></li>` : ''}
        ${s.facebook ? `<li><a href="${esc(s.facebook)}" target="_blank" rel="noopener">Facebook</a></li>` : ''}
        ${s.instagram ? `<li><a href="${esc(s.instagram)}" target="_blank" rel="noopener">Instagram</a></li>` : ''}
        ${s.phone ? `<li><a href="tel:${esc(digits(s.phone))}">${esc(s.phone)}</a></li>` : ''}
      </ul>
    </div>
  </div>
  <div class="wrap foot-bottom">
    <span>© ${new Date().getFullYear()} ${esc(s.store_name_ar)} — ${t.footer_rights}</span>
    <a class="credit" href="https://abdelrahman-doser.vercel.app" target="_blank" rel="noopener">${esc(t.made_by)}</a>
  </div>
</footer>
<script>window.__LANG__=${JSON.stringify(lang)};window.__WA__=${JSON.stringify(digits(s.whatsapp))};window.__SHOP__=${JSON.stringify({ fee: Number(s.delivery_fee) || 0, freeOver: Number(s.free_delivery_over) || 0, mode: s.pricing_mode, minPieces: Number(s.min_pieces) || 1, minDozens: Number(s.min_dozens) || 1 })};</script>
<script src="/js/site.js?v=1" defer></script>
</body>
</html>`;
}
