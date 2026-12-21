import { T, GOVS } from './i18n.js';
import { esc, money, link, waLink, icon, layout } from './ui.js';

const name = (o, lang) => (lang === 'ar' ? o.name_ar : (o.name_en || o.name_ar));
const desc = (o, lang) => (lang === 'ar' ? o.desc_ar : (o.desc_en || o.desc_ar));

export function priceLine(p, s, lang) {
  const t = T[lang];
  const mode = s.pricing_mode;
  if (mode === 'dozen' && p.price_dozen) return `<span class="price">${money(p.price_dozen, lang)}</span> <span class="unit">/ ${t.per_dozen}</span>`;
  if (mode === 'piece' && p.price_piece) return `<span class="price">${money(p.price_piece, lang)}</span> <span class="unit">/ ${t.per_piece}</span>`;
  if (p.price_piece && p.price_dozen) return `<span class="price">${money(p.price_piece, lang)}</span> <span class="unit">/ ${t.per_piece}</span><span class="price-alt">${t.price_dozen}: ${money(p.price_dozen, lang)}</span>`;
  const v = p.price_piece || p.price_dozen;
  return `<span class="price">${money(v, lang)}</span>`;
}

export function productCard(p, s, lang) {
  const t = T[lang];
  const img = p.images[0] || '/img/brand/banner.jpg';
  return `<article class="card" data-sizes="${esc(p.sizes.join('|'))}">
  <a class="card-media" href="${link(lang, '/product/' + p.slug)}">
    <img src="${esc(img)}" alt="${esc(name(p, lang))}" loading="lazy" width="600" height="750">
    ${p.featured ? `<span class="card-flag">${lang === 'ar' ? 'الأكثر طلباً' : 'Popular'}</span>` : ''}
  </a>
  <div class="card-body">
    <h3><a href="${link(lang, '/product/' + p.slug)}">${esc(name(p, lang))}</a></h3>
    <div class="card-colors">${p.colors.slice(0, 6).map(c => `<span class="dot" style="background:${esc(c.hex)}" title="${esc(name(c, lang))}"></span>`).join('')}</div>
    <div class="card-price">${priceLine(p, s, lang)}</div>
  </div>
</article>`;
}

function trustRow(lang) {
  const t = T[lang];
  const items = [['truck', t.trust_1_t, t.trust_1_s], ['cash', t.trust_2_t, t.trust_2_s], ['tag', t.trust_3_t, t.trust_3_s], ['ruler', t.trust_4_t, t.trust_4_s]];
  return `<section class="trust"><div class="wrap trust-grid">
    ${items.map(([ic, a, b]) => `<div class="trust-item"><span class="trust-ic">${icon(ic)}</span><div><strong>${esc(a)}</strong><small>${esc(b)}</small></div></div>`).join('')}
  </div></section>`;
}

export function homePage({ lang, s, cats, products, allCount }) {
  const t = T[lang];
  const wa = waLink(s, lang === 'ar' ? 'السلام عليكم، عايزة أستفسر عن المتاح عندكم' : 'Hello, I would like to ask what you have in stock');
  const body = `
<section class="hero">
  <div class="wrap hero-in">
    <div class="hero-copy">
      <span class="eyebrow">${icon('spark')} ${esc(t.hero_eyebrow)}</span>
      <h1>${esc(t.hero_h1)}</h1>
      <p class="lead">${esc(t.hero_p)}</p>
      <div class="hero-cta">
        <a class="btn btn-primary" href="${link(lang, '/shop')}">${esc(t.hero_cta)}</a>
        ${wa ? `<a class="btn btn-ghost" href="${esc(wa)}" target="_blank" rel="noopener">${icon('wa')} ${esc(t.hero_cta2)}</a>` : ''}
      </div>
    </div>
    <div class="hero-art">
      <img class="hero-banner" src="/img/brand/banner.jpg" alt="${esc(s.store_name_ar)} — ${esc(s.tagline_ar)}" width="1242" height="468">
      <div class="hero-tiles">
        <img src="/img/products/women-hoodies-6colors.jpg" alt="${esc(lang === 'ar' ? 'هوديز نسائية' : 'Women hoodies')}" width="600" height="600">
        <img src="/img/products/kids-girls-jeans-flatlay.jpg" alt="${esc(lang === 'ar' ? 'جينز بناتي' : 'Girls jeans')}" width="600" height="600">
        <img src="/img/products/kids-ecko-hoodie.jpg" alt="${esc(lang === 'ar' ? 'هودي أطفال' : 'Kids hoodie')}" width="600" height="600">
      </div>
    </div>
  </div>
</section>
${trustRow(lang)}
<section class="sec">
  <div class="wrap">
    <header class="sec-head">
      <h2>${esc(t.sections_t)}</h2>
      <p>${esc(t.sections_s)}</p>
    </header>
    <div class="cat-grid">
      ${cats.map(c => `<a class="cat-card" href="${link(lang, '/shop?cat=' + c.slug)}">
        <img src="${esc(c.image)}" alt="${esc(name(c, lang))}" loading="lazy" width="800" height="600">
        <span class="cat-body"><strong>${esc(name(c, lang))}</strong><small>${esc(lang === 'ar' ? c.intro_ar : (c.intro_en || c.intro_ar))}</small></span>
        <span class="cat-arrow">←</span>
      </a>`).join('')}
    </div>
  </div>
</section>
<section class="sec sec-cream">
  <div class="wrap">
    <header class="sec-head sec-head-row">
      <div><h2>${esc(t.products_t)}</h2><p>${esc(t.products_s)}</p></div>
      <a class="btn btn-mini" href="${link(lang, '/shop')}">${esc(t.view_all)}</a>
    </header>
    <div class="grid">${products.map(p => productCard(p, s, lang)).join('')}</div>
  </div>
</section>
<section class="sec why">
  <div class="wrap why-grid">
    <div class="why-copy">
      <h2>${esc(t.why_t)}</h2>
      <ul class="why-list">
        <li><span class="why-ic">${icon('spark')}</span><div><strong>${esc(t.why_1_t)}</strong><p>${esc(t.why_1_s)}</p></div></li>
        <li><span class="why-ic">${icon('tag')}</span><div><strong>${esc(t.why_2_t)}</strong><p>${esc(t.why_2_s)}</p></div></li>
        <li><span class="why-ic">${icon('wa')}</span><div><strong>${esc(t.why_3_t)}</strong><p>${esc(t.why_3_s)}</p></div></li>
      </ul>
    </div>
    <div class="why-art"><img src="/img/products/women-hoodies-6colors.jpg" alt="${esc(lang === 'ar' ? 'هوديز نسائية بألوان مختلفة' : 'Women hoodies in different colours')}" loading="lazy" width="1200" height="900"></div>
  </div>
</section>
<section class="sec">
  <div class="wrap">
    <header class="sec-head"><h2>${esc(t.how_t)}</h2></header>
    <ol class="steps">
      ${[t.how_1, t.how_2, t.how_3, t.how_4].map((x, i) => `<li><span class="step-n">${i + 1}</span><p>${esc(x)}</p></li>`).join('')}
    </ol>
  </div>
</section>
<section class="wa-band">
  <div class="wrap wa-in">
    <div><h2>${esc(t.wa_band_t)}</h2><p>${esc(t.wa_band_p)}</p></div>
    ${wa ? `<a class="btn btn-wa" href="${esc(wa)}" target="_blank" rel="noopener">${icon('wa')} ${esc(t.wa_cta)}</a>` : ''}
  </div>
</section>`;
  const jsonld = [{
    '@context': 'https://schema.org', '@type': 'ClothingStore',
    name: s.store_name_ar, alternateName: s.store_name_en,
    description: lang === 'ar' ? s.about_ar : s.about_en,
    url: s.site_url, image: s.site_url.replace(/\/$/, '') + '/img/brand/banner.jpg',
    logo: s.site_url.replace(/\/$/, '') + '/img/brand/logo.jpg',
    currenciesAccepted: 'EGP', paymentAccepted: 'Cash on delivery',
    areaServed: { '@type': 'Country', name: 'Egypt' },
    ...(s.phone ? { telephone: s.phone } : {}),
    sameAs: [s.facebook, s.instagram, s.telegram].filter(Boolean),
  }, {
    '@context': 'https://schema.org', '@type': 'WebSite', name: s.store_name_ar, url: s.site_url,
    inLanguage: ['ar-EG', 'en'],
  }];
  return layout({ lang, s, path: '/', body, jsonld, active: '/', title: `${s.store_name_ar} — ${lang === 'ar' ? s.tagline_ar : s.tagline_en}`, desc: lang === 'ar' ? s.about_ar : s.about_en });
}

export function shopPage({ lang, s, cats, products, cat, sort }) {
  const t = T[lang];
  const sizes = [...new Set(products.flatMap(p => p.sizes))];
  const body = `
<section class="page-head"><div class="wrap">
  <nav class="crumbs" aria-label="breadcrumb"><a href="${link(lang, '/')}">${esc(t.nav_home)}</a><span>/</span><span>${esc(cat ? name(cat, lang) : t.shop_t)}</span></nav>
  <h1>${esc(cat ? name(cat, lang) : t.shop_t)}</h1>
  <p class="lead">${esc(cat ? (lang === 'ar' ? cat.intro_ar : (cat.intro_en || cat.intro_ar)) : t.sections_s)}</p>
</div></section>
<section class="sec">
  <div class="wrap">
    <div class="filters">
      <div class="filter-row">
        <a class="chip ${!cat ? 'on' : ''}" href="${link(lang, '/shop')}">${esc(t.shop_all)}</a>
        ${cats.map(c => `<a class="chip ${cat && cat.slug === c.slug ? 'on' : ''}" href="${link(lang, '/shop?cat=' + c.slug)}">${esc(name(c, lang))}</a>`).join('')}
      </div>
      ${cat ? `<div class="filter-row"><span class="filter-label">${esc(t.filter_size)}</span>${sizes.map(sz => `<button class="chip chip-size" data-size-filter="${esc(sz)}">${esc(sz)}</button>`).join('')}</div>` : ''}
      <div class="filter-row sort-row">
        <label for="sort">${esc(t.sort)}</label>
        <select id="sort" onchange="location.href=this.value">
          ${[['new', t.sort_new], ['low', t.sort_low], ['high', t.sort_high]].map(([v, l]) =>
            `<option value="${link(lang, '/shop') + '?' + new URLSearchParams({ ...(cat ? { cat: cat.slug } : {}), sort: v })}" ${sort === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="grid" id="product-grid">
      ${products.length ? products.map(p => productCard(p, s, lang)).join('') : `<p class="empty">${esc(t.no_products)}</p>`}
    </div>
  </div>
</section>`;
  const jsonld = [{
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: t.nav_home, item: s.site_url + link(lang, '/') },
      { '@type': 'ListItem', position: 2, name: cat ? name(cat, lang) : t.shop_t, item: s.site_url + link(lang, '/shop' + (cat ? '?cat=' + cat.slug : '')) },
    ],
  }, {
    '@context': 'https://schema.org', '@type': 'ItemList', name: cat ? name(cat, lang) : t.shop_t,
    itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: s.site_url + link(lang, '/product/' + p.slug), name: name(p, lang) })),
  }];
  return layout({ lang, s, path: '/shop', body, jsonld, active: '/shop', title: `${cat ? name(cat, lang) : t.shop_t} | ${s.store_name_ar}`, desc: cat ? (lang === 'ar' ? cat.intro_ar : cat.intro_en) : t.sections_s });
}

export function productPage({ lang, s, p }) {
  const t = T[lang];
  const img0 = p.images[0] || '/img/brand/banner.jpg';
  const mode = s.pricing_mode;
  const unitPrice = mode === 'dozen' ? (p.price_dozen || p.price_piece) : (p.price_piece || p.price_dozen);
  const unit = mode === 'dozen' ? 'dozen' : 'piece';
  const details = (lang === 'ar' ? p.details_ar : (p.details_en || p.details_ar)).split('\n').filter(Boolean);
  const body = `
<section class="pdp">
  <div class="wrap">
    <nav class="crumbs" aria-label="breadcrumb"><a href="${link(lang, '/')}">${esc(t.nav_home)}</a><span>/</span><a href="${link(lang, '/shop')}">${esc(t.shop_t)}</a><span>/</span><span>${esc(name(p, lang))}</span></nav>
    <div class="pdp-grid">
      <div class="pdp-media">
        <div class="pdp-main"><img id="main-img" src="${esc(img0)}" alt="${esc(name(p, lang))}" width="900" height="1125"></div>
        ${p.images.length > 1 ? `<div class="pdp-thumbs">${p.images.map((src, i) => `<button class="thumb ${i === 0 ? 'on' : ''}" data-img="${esc(src)}"><img src="${esc(src)}" alt="" loading="lazy" width="120" height="150"></button>`).join('')}</div>` : ''}
      </div>
      <div class="pdp-buy">
        <h1>${esc(name(p, lang))}</h1>
        <p class="pdp-desc">${esc(desc(p, lang))}</p>
        <div class="pdp-price">
          ${mode === 'both' && p.price_piece && p.price_dozen
            ? `<div class="price-switch">
                 <button class="ps on" data-unit="piece" data-price="${p.price_piece}">${esc(t.price_piece)} <b>${money(p.price_piece, lang)}</b></button>
                 <button class="ps" data-unit="dozen" data-price="${p.price_dozen}">${esc(t.price_dozen)} <b>${money(p.price_dozen, lang)}</b></button>
               </div>`
            : `<div class="price-big">${money(unitPrice, lang)} <span>${unit === 'dozen' ? t.per_dozen : t.per_piece}</span></div>`}
        </div>
        <form class="pdp-form" id="add-form" data-id="${p.id}" data-slug="${p.slug}" data-name-ar="${esc(p.name_ar)}" data-name-en="${esc(p.name_en)}" data-img="${esc(img0)}">
          <fieldset class="opt">
            <legend>${esc(t.choose_color)}: <b data-color-label>${esc(name(p.colors[0], lang))}</b></legend>
            <div class="swatches">${p.colors.map((c, i) => `<button type="button" class="swatch ${i === 0 ? 'on' : ''}" data-color="${esc(name(c, lang))}" data-color-ar="${esc(c.name_ar)}" data-color-en="${esc(c.name_en || c.name_ar)}" style="--c:${esc(c.hex)}" aria-label="${esc(name(c, lang))}"><span></span></button>`).join('')}</div>
          </fieldset>
          <fieldset class="opt">
            <legend>${esc(t.choose_size)}: <b data-size-label>${esc(p.sizes[0] || '')}</b></legend>
            <div class="sizes">${p.sizes.map((sz, i) => `<button type="button" class="size ${i === 0 ? 'on' : ''}" data-size="${esc(sz)}">${esc(sz)}</button>`).join('')}</div>
          </fieldset>
          <div class="qty-row">
            <label for="qty">${esc(t.qty)}</label>
            <div class="stepper"><button type="button" data-step="-1" aria-label="-">−</button><input id="qty" name="qty" type="number" value="1" min="1" max="999" inputmode="numeric"><button type="button" data-step="1" aria-label="+">+</button></div>
            <span class="qty-unit" data-unit-label>${unit === 'dozen' ? t.dozen : t.pieces}</span>
          </div>
          <p class="pdp-total">${lang === 'ar' ? 'الإجمالي' : 'Total'}: <b data-line-total>${money(unitPrice, lang)}</b></p>
          <button class="btn btn-primary btn-block" type="submit">${esc(t.add_cart)}</button>
          ${s.whatsapp ? `<a class="btn btn-wa btn-block" id="wa-order" href="#" target="_blank" rel="noopener">${icon('wa')} ${esc(t.order_wa)}</a>` : ''}
          <p class="pdp-note">${icon('truck')} ${esc(lang === 'ar' ? s.delivery_note_ar : s.delivery_note_en)}</p>
        </form>
        <details class="acc"><summary>${esc(t.details)}</summary><ul>${details.map(d => `<li>${esc(d)}</li>`).join('')}</ul></details>
        <details class="acc"><summary>${esc(t.delivery)}</summary><p>${esc(lang === 'ar' ? s.delivery_note_ar : s.delivery_note_en)}</p></details>
      </div>
    </div>
  </div>
</section>`;
  const jsonld = [{
    '@context': 'https://schema.org', '@type': 'Product',
    name: name(p, lang), description: desc(p, lang), image: (p.images.length ? p.images : ['/img/brand/banner.jpg']).map(i => s.site_url.replace(/\/$/, '') + i),
    sku: p.slug, brand: { '@type': 'Brand', name: s.store_name_ar },
    offers: {
      '@type': 'Offer', price: unitPrice, priceCurrency: 'EGP',
      availability: 'https://schema.org/InStock', url: s.site_url + link(lang, '/product/' + p.slug),
      seller: { '@type': 'Organization', name: s.store_name_ar },
    },
  }, {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: t.nav_home, item: s.site_url + link(lang, '/') },
      { '@type': 'ListItem', position: 2, name: t.shop_t, item: s.site_url + link(lang, '/shop') },
      { '@type': 'ListItem', position: 3, name: name(p, lang), item: s.site_url + link(lang, '/product/' + p.slug) },
    ],
  }];
  return layout({ lang, s, path: '/product/' + p.slug, body, jsonld, active: '/shop', title: `${name(p, lang)} | ${s.store_name_ar}`, desc: desc(p, lang).slice(0, 155) });
}

export { name, desc };
