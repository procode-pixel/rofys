import { T, GOVS } from './i18n.js';
import { esc, money, link, waLink, icon, layout, digits } from './ui.js';
import { name } from './pages.js';

export function cartPage({ lang, s }) {
  const t = T[lang];
  const body = `
<section class="page-head"><div class="wrap">
  <nav class="crumbs"><a href="${link(lang, '/')}">${esc(t.nav_home)}</a><span>/</span><span>${esc(t.cart_t)}</span></nav>
  <h1>${esc(t.cart_t)}</h1>
</div></section>
<section class="sec"><div class="wrap">
  <div id="cart-root" class="cart-layout" data-empty="${esc(t.cart_empty)}">
    <div class="cart-empty" id="cart-empty" hidden>
      <div class="empty-ic">${icon('cart')}</div>
      <h2>${esc(t.cart_empty)}</h2>
      <p>${esc(t.empty_cart_p)}</p>
      <a class="btn btn-primary" href="${link(lang, '/shop')}">${esc(t.shop_now)}</a>
    </div>
    <div class="cart-main" id="cart-main" hidden>
      <ul class="cart-list" id="cart-list"></ul>
      <a class="btn btn-mini" href="${link(lang, '/shop')}">${esc(t.continue)}</a>
    </div>
    <aside class="cart-sum" id="cart-sum" hidden>
      <h2>${esc(t.co_summary)}</h2>
      <dl>
        <div><dt>${esc(t.subtotal)}</dt><dd data-subtotal>—</dd></div>
        <div><dt>${esc(t.delivery_fee)}</dt><dd data-fee>—</dd></div>
        <div class="sum-total"><dt>${esc(t.total)}</dt><dd data-total>—</dd></div>
      </dl>
      <p class="min-note" data-min-note hidden></p>
      <a class="btn btn-primary btn-block" id="to-checkout" href="${link(lang, '/checkout')}">${esc(t.checkout)}</a>
      <p class="fine">${esc(t.cart_note)}</p>
    </aside>
  </div>
</div></section>`;
  return layout({ lang, s, path: '/cart', body, active: '/cart', title: `${t.cart_t} | ${s.store_name_ar}`, desc: t.cart_note, noindex: true });
}

export function checkoutPage({ lang, s }) {
  const t = T[lang];
  const body = `
<section class="page-head"><div class="wrap">
  <nav class="crumbs"><a href="${link(lang, '/')}">${esc(t.nav_home)}</a><span>/</span><a href="${link(lang, '/cart')}">${esc(t.cart_t)}</a><span>/</span><span>${esc(t.checkout)}</span></nav>
  <h1>${esc(t.checkout)}</h1>
</div></section>
<section class="sec"><div class="wrap co-layout">
  <form class="co-form" id="checkout-form" novalidate>
    <h2>${esc(t.co_t)}</h2>
    <div class="field"><label for="name">${esc(t.co_name)}</label><input id="name" name="name" autocomplete="name" required></div>
    <div class="field"><label for="phone">${esc(t.co_phone)}</label><input id="phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="01xxxxxxxxx" required><small class="hint">${esc(t.co_phone_bad)}</small></div>
    <div class="field"><label for="gov">${esc(t.co_gov)}</label>
      <select id="gov" name="gov" required>
        <option value="">—</option>
        ${GOVS.map(([en, ar]) => `<option value="${esc(en)}">${esc(lang === 'ar' ? ar : en)}</option>`).join('')}
      </select>
    </div>
    <div class="field"><label for="area">${esc(t.co_area)}</label><input id="area" name="area" autocomplete="address-level2"></div>
    <div class="field"><label for="address">${esc(t.co_address)}</label><textarea id="address" name="address" rows="3" autocomplete="street-address" required></textarea></div>
    <div class="field"><label for="notes">${esc(t.co_notes)}</label><textarea id="notes" name="notes" rows="2"></textarea></div>
    <fieldset class="pay"><legend>${esc(t.co_pay)}</legend>
      <label class="pay-opt"><input type="radio" name="pay" value="cod" checked><span><strong>${esc(t.co_cod)}</strong><small>${esc(t.co_cod_s)}</small></span></label>
    </fieldset>
    <p class="form-err" id="form-err" hidden></p>
    <button class="btn btn-primary btn-block" type="submit" id="place-order">${esc(t.co_submit)}</button>
  </form>
  <aside class="cart-sum co-sum">
    <h2>${esc(t.co_summary)}</h2>
    <ul class="sum-list" id="sum-list"></ul>
    <dl>
      <div><dt>${esc(t.subtotal)}</dt><dd data-subtotal>—</dd></div>
      <div><dt>${esc(t.delivery_fee)}</dt><dd data-fee>—</dd></div>
      <div class="sum-total"><dt>${esc(t.total)}</dt><dd data-total>—</dd></div>
    </dl>
    <p class="fine">${esc(t.cart_note)}</p>
  </aside>
</div></section>`;
  return layout({ lang, s, path: '/checkout', body, title: `${t.checkout} | ${s.store_name_ar}`, desc: t.co_cod_s, noindex: true });
}

export function orderPage({ lang, s, o }) {
  const t = T[lang];
  const statusMap = { new: ['جديد', 'New'], confirmed: ['مؤكد', 'Confirmed'], shipped: ['اتشحن', 'Shipped'], done: ['اتسلم', 'Delivered'], cancelled: ['ملغي', 'Cancelled'] };
  const lines = o.items.map(i => `<li><span>${esc(lang === 'ar' ? i.name_ar : i.name_en)}${i.color_ar ? ' — ' + esc(lang === 'ar' ? i.color_ar : i.color_en) : ''}${i.size ? ' — ' + esc(i.size) : ''}</span><span>${i.qty} × ${money(i.price, lang)}</span></li>`).join('');
  const waText = (lang === 'ar' ? 'طلب جديد من الموقع\n' : 'New order from the site\n') +
    `${t.order_no}: ${o.code}\n` + o.items.map(i => `• ${i.name_ar}${i.color_ar ? ' - ' + i.color_ar : ''}${i.size ? ' - ' + i.size : ''} × ${i.qty} ${i.unit === 'dozen' ? 'دستة' : 'قطعة'}`).join('\n') +
    `\n${t.total}: ${o.total} EGP\n${o.name} — ${o.phone}\n${o.gov} ${o.area} ${o.address}`;
  const wa = waLink(s, waText);
  const body = `
<section class="sec order-sec"><div class="wrap order-wrap">
  <div class="order-hero">
    <span class="order-check">✓</span>
    <h1>${esc(t.order_t)}</h1>
    <p class="lead">${esc(t.order_p)}</p>
    <p class="order-code">${esc(t.order_no)}: <b>${esc(o.code)}</b></p>
  </div>
  <div class="order-card">
    <ul class="sum-list">${lines}</ul>
    <dl>
      <div><dt>${esc(t.subtotal)}</dt><dd>${money(o.subtotal, lang)}</dd></div>
      <div><dt>${esc(t.delivery_fee)}</dt><dd>${o.delivery_fee ? money(o.delivery_fee, lang) : esc(t.free_delivery)}</dd></div>
      <div class="sum-total"><dt>${esc(t.total)}</dt><dd>${money(o.total, lang)}</dd></div>
    </dl>
    <p class="order-meta">${esc(o.name)} · ${esc(o.phone)} · ${esc(o.gov)}${o.area ? ' · ' + esc(o.area) : ''}</p>
    <p class="order-meta">${esc(t.order_status)}: <b>${esc(lang === 'ar' ? statusMap[o.status][0] : statusMap[o.status][1])}</b></p>
    <div class="order-actions">
      ${wa ? `<a class="btn btn-wa" href="${esc(wa)}" target="_blank" rel="noopener">${icon('wa')} ${esc(t.order_wa)}</a>` : ''}
      <a class="btn btn-ghost" href="${link(lang, '/shop')}">${esc(t.order_again)}</a>
    </div>
  </div>
</div></section>
<script>try{localStorage.removeItem('rofy_cart')}catch(e){}</script>`;
  return layout({ lang, s, path: '/order/' + o.code, body, title: `${t.order_no} ${o.code} | ${s.store_name_ar}`, desc: t.order_p, noindex: true });
}

export function contactPage({ lang, s }) {
  const t = T[lang];
  const wa = waLink(s, lang === 'ar' ? 'السلام عليكم، عايزة أستفسر عن المتاح عندكم' : 'Hello, I would like to ask what you have in stock');
  const rows = [
    wa ? ['wa', 'WhatsApp', wa, lang === 'ar' ? 'أسرع طريقة للرد' : 'Fastest reply'] : null,
    s.telegram ? ['tag', 'Telegram', s.telegram, lang === 'ar' ? 'قناة المكتب' : 'Office channel'] : null,
    s.facebook ? ['tag', 'Facebook', s.facebook, lang === 'ar' ? 'صفحة روفى' : 'Rofy page'] : null,
    s.phone ? ['cash', s.phone, 'tel:' + digits(s.phone), lang === 'ar' ? 'اتصال مباشر' : 'Call us'] : null,
  ].filter(Boolean);
  const body = `
<section class="page-head"><div class="wrap"><h1>${esc(t.contact_t)}</h1><p class="lead">${esc(lang === 'ar' ? 'اسألي عن أي مقاس أو لون، وبنرد على طول.' : 'Ask about any size or colour and we will answer.')}</p></div></section>
<section class="sec"><div class="wrap contact-grid">
  <div class="contact-list">
    ${rows.map(([ic, label, href, note]) => `<a class="contact-row" href="${esc(href)}" ${href.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}><span class="contact-ic">${icon(ic)}</span><span><strong>${esc(label)}</strong><small>${esc(note)}</small></span></a>`).join('')}
  </div>
  <div class="contact-card">
    <h2>${esc(lang === 'ar' ? 'عنوان المكتب' : 'Office address')}</h2>
    <p>${esc(s.address || (lang === 'ar' ? 'العنوان بيتحدد مع كل طلب.' : 'Address is confirmed with each order.'))}</p>
    <h2>${esc(lang === 'ar' ? 'مواعيد الشغل' : 'Working hours')}</h2>
    <p>${esc(lang === 'ar' ? 'من السبت للخميس، 11 الصبح لـ 8 بالليل.' : 'Saturday to Thursday, 11am to 8pm.')}</p>
    <p class="fine">${esc(t.cart_note)}</p>
  </div>
</div></section>`;
  return layout({ lang, s, path: '/contact', body, active: '/contact', title: `${t.contact_t} | ${s.store_name_ar}`, desc: lang === 'ar' ? 'تواصلي مع مكتب روفى على واتساب أو تليجرام أو فيسبوك.' : 'Contact Rofy on WhatsApp, Telegram or Facebook.' });
}

export function notFoundPage({ lang, s }) {
  const t = T[lang];
  const body = `<section class="sec"><div class="wrap empty">
    <h1>${esc(lang === 'ar' ? 'الصفحة مش موجودة' : 'Page not found')}</h1>
    <p>${esc(lang === 'ar' ? 'يمكن اللينك قديم أو المنتج اتشال.' : 'The link may be old, or the product was removed.')}</p>
    <a class="btn btn-primary" href="${link(lang, '/shop')}">${esc(t.shop_now)}</a>
  </div></section>`;
  return layout({ lang, s, path: '/404', body, title: '404 | ' + s.store_name_ar, desc: '', noindex: true });
}
