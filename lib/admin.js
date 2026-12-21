import { esc, money, waLink, digits } from './ui.js';
import * as D from './data.js';

const TABS = [
  ['orders', 'الطلبات'], ['products', 'المنتجات'], ['categories', 'الأقسام'], ['settings', 'الإعدادات'],
];

function shell({ tab, title, body, s, extraHead = '' }) {
  return `<!doctype html><html lang="ar" dir="rtl"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>${esc(title)} — لوحة روفى</title>
<link rel="icon" href="/img/icon-192.png">
<link rel="stylesheet" href="/css/style.css?v=1">
<link rel="stylesheet" href="/css/admin.css?v=1">
${extraHead}
</head><body class="admin-body">
<header class="admin-head">
  <div class="admin-head-in">
    <a class="admin-brand" href="/admin"><img src="/img/brand/logo.jpg" alt="" width="40" height="40"><span>لوحة روفى</span></a>
    <nav class="admin-tabs">${TABS.map(([k, l]) => `<a href="/admin${k === 'orders' ? '' : '/' + k}" class="${tab === k ? 'on' : ''}">${l}</a>`).join('')}</nav>
    <div class="admin-head-actions"><a href="/" target="_blank">الموقع ↗</a><a href="/admin/logout">خروج</a></div>
  </div>
</header>
<main class="admin-main">${body}</main>
<script src="/js/admin.js?v=1" defer></script>
</body></html>`;
}

export function adminLoginPage({ error }) {
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>دخول اللوحة — روفى</title>
<link rel="stylesheet" href="/css/style.css?v=1"><link rel="stylesheet" href="/css/admin.css?v=1"></head>
<body class="admin-body login-body">
<form class="login-card" method="post" action="/admin/login">
  <img src="/img/brand/logo.jpg" alt="روفى" width="72" height="72">
  <h1>لوحة روفى</h1>
  <p>اكتبي كلمة السر عشان تدخلي.</p>
  ${error ? `<p class="login-err">${esc(error)}</p>` : ''}
  <label for="password">كلمة السر</label>
  <input id="password" name="password" type="password" required autofocus>
  <button class="btn btn-primary btn-block" type="submit">دخول</button>
</form></body></html>`;
}

const statusMap = { new: 'جديد', confirmed: 'مؤكد', shipped: 'اتشحن', done: 'اتسلم', cancelled: 'ملغي' };
const fmtDate = (iso) => { const d = new Date(iso); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`; };

async function ordersTab(s, status = 'all') {
  const orders = await D.listOrders(status);
  const st = await D.orderStats();
  return `
<div class="admin-top">
  <div class="kpis">
    <div class="kpi"><span>طلبات جديدة</span><strong>${st.newOrders}</strong></div>
    <div class="kpi"><span>إجمالي الطلبات</span><strong>${st.count}</strong></div>
    <div class="kpi"><span>قيمة الطلبات</span><strong>${money(st.revenue, 'ar')}</strong></div>
  </div>
  <div class="admin-note">${s.whatsapp ? '' : '⚠️ رقم الواتساب مش متسجل — ضيفيه من الإعدادات عشان زرار الواتساب يشتغل.'}</div>
</div>
<div class="filters admin-filters">
  <a class="chip ${status === 'all' ? 'on' : ''}" href="/admin">الكل</a>
  ${Object.entries(statusMap).map(([k, l]) => `<a class="chip ${status === k ? 'on' : ''}" href="/admin?status=${k}">${l}</a>`).join('')}
</div>
${orders.length ? `<div class="order-list">${orders.map(o => `
  <details class="order-row" data-code="${esc(o.code)}">
    <summary>
      <span class="o-code">${esc(o.code)}</span>
      <span class="o-name">${esc(o.name)}</span>
      <span class="o-phone"><a href="tel:${esc(digits(o.phone))}">${esc(o.phone)}</a></span>
      <span class="o-gov">${esc(o.gov)}</span>
      <span class="o-total">${money(o.total, 'ar')}</span>
      <span class="o-status st-${esc(o.status)}">${statusMap[o.status]}</span>
      <span class="o-date">${esc(fmtDate(o.created_at))}</span>
    </summary>
    <div class="order-detail">
      <ul class="sum-list">${o.items.map(i => `<li><span>${esc(i.name_ar)}${i.color_ar ? ' — ' + esc(i.color_ar) : ''}${i.size ? ' — ' + esc(i.size) : ''}</span><span>${i.qty} × ${money(i.price, 'ar')} (${i.unit === 'dozen' ? 'دستة' : 'قطعة'})</span></li>`).join('')}</ul>
      <p><b>العنوان:</b> ${esc(o.address)}${o.area ? ' — ' + esc(o.area) : ''} — ${esc(o.gov)}</p>
      ${o.notes ? `<p><b>ملاحظات:</b> ${esc(o.notes)}</p>` : ''}
      <p><b>الشحن:</b> ${o.delivery_fee ? money(o.delivery_fee, 'ar') : 'مجاني'} · <b>الإجمالي:</b> ${money(o.total, 'ar')}</p>
      <div class="order-actions">
        <label>الحالة
          <select data-status-select>${Object.entries(statusMap).map(([k, l]) => `<option value="${k}" ${o.status === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        </label>
        ${s.whatsapp ? `<a class="btn btn-wa btn-mini" target="_blank" rel="noopener" href="${esc(waLink(s, `أهلاً ${o.name}، بخصوص طلبك ${o.code} من روفى`))}">واتساب العميل</a>` : ''}
      </div>
    </div>
  </details>`).join('')}</div>` : `<p class="empty">مفيش طلبات في الحالة دي لسه.</p>`}`;
}

async function productsTab() {
  const prods = await D.allProductsAdmin();
  return `
<div class="admin-top row">
  <h1>المنتجات (${prods.length})</h1>
  <a class="btn btn-primary" href="/admin/products/new">+ منتج جديد</a>
</div>
<table class="admin-table">
  <thead><tr><th>الصورة</th><th>الاسم</th><th>القسم</th><th>سعر القطعة</th><th>سعر الدستة</th><th>السعر</th><th>الحالة</th><th></th></tr></thead>
  <tbody>
  ${prods.map(p => {
    const img = p.thumb || '';
    return `<tr>
      <td>${img ? `<img class="thumb-img" src="${esc(img)}" alt="">` : '—'}</td>
      <td><a href="/product/${esc(p.slug)}" target="_blank">${esc(p.name_ar)}</a></td>
      <td>${esc(p.cat_name)}</td>
      <td>${p.price_piece ? money(p.price_piece, 'ar') : '—'}</td>
      <td>${p.price_dozen ? money(p.price_dozen, 'ar') : '—'}</td>
      <td>${p.price_review ? '<span class="badge warn">مراجعة السعر</span>' : '<span class="badge ok">متأكد</span>'}</td>
      <td>${p.active ? '<span class="badge ok">ظاهر</span>' : '<span class="badge">مخفي</span>'}</td>
      <td class="row-actions"><a class="btn btn-mini" href="/admin/products/${p.id}">تعديل</a><button class="btn btn-mini danger" data-del-product="${p.id}">حذف</button></td>
    </tr>`;
  }).join('')}
  </tbody>
</table>`;
}

async function categoriesTab() {
  const cats = await D.getCats(false);
  return `
<div class="admin-top row"><h1>الأقسام</h1></div>
<div class="cat-admin-grid">
${cats.map(c => `<form class="admin-card cat-form" data-cat-form data-id="${c.id}">
  <div class="field"><label>الاسم بالعربي</label><input name="name_ar" value="${esc(c.name_ar)}" required></div>
  <div class="field"><label>الاسم بالإنجليزي</label><input name="name_en" value="${esc(c.name_en)}"></div>
  <div class="field"><label>اللينك (slug)</label><input name="slug" value="${esc(c.slug)}"></div>
  <div class="field"><label>وصف قصير</label><input name="intro_ar" value="${esc(c.intro_ar)}"></div>
  <div class="field"><label>صورة القسم</label>
    <div class="img-pick"><img src="${esc(c.image)}" alt=""><input type="file" accept="image/*" data-cat-image></div>
  </div>
  <div class="field-row"><div class="field"><label>الترتيب</label><input name="sort" type="number" value="${c.sort}"></div>
  <div class="field"><label>ظاهر؟</label><select name="active"><option value="1" ${c.active ? 'selected' : ''}>ظاهر</option><option value="0" ${c.active ? '' : 'selected'}>مخفي</option></select></div></div>
  <div class="form-row"><button class="btn btn-primary" type="submit">حفظ</button><button class="btn btn-mini danger" type="button" data-del-cat="${c.id}">حذف</button></div>
</form>`).join('')}
<form class="admin-card cat-form" data-cat-form data-id="">
  <h2>قسم جديد</h2>
  <div class="field"><label>الاسم بالعربي</label><input name="name_ar" required></div>
  <div class="field"><label>الاسم بالإنجليزي</label><input name="name_en"></div>
  <div class="field"><label>اللينك (slug)</label><input name="slug" placeholder="مثال: shoes"></div>
  <div class="field"><label>وصف قصير</label><input name="intro_ar"></div>
  <div class="field"><label>صورة القسم</label><div class="img-pick"><img src="/img/brand/banner.jpg" alt=""><input type="file" accept="image/*" data-cat-image></div></div>
  <div class="field-row"><div class="field"><label>الترتيب</label><input name="sort" type="number" value="9"></div></div>
  <div class="form-row"><button class="btn btn-primary" type="submit">إضافة</button></div>
</form>
</div>`;
}

function settingsTab(s) {
  const fields = [
    ['store_name_ar', 'اسم المتجر (عربي)'], ['store_name_en', 'اسم المتجر (إنجليزي)'],
    ['tagline_ar', 'الوصف تحت اللوجو (عربي)'], ['tagline_en', 'الوصف تحت اللوجو (إنجليزي)'],
    ['whatsapp', 'رقم واتساب (مثال: 201012345678)'], ['phone', 'رقم تليفون للعرض'],
    ['telegram', 'لينك تليجرام'], ['facebook', 'لينك فيسبوك'], ['instagram', 'لينك انستجرام'],
    ['delivery_fee', 'سعر الشحن (ج.م)'], ['free_delivery_over', 'شحن مجاني فوق (ج.م)'],
    ['site_url', 'لينك الموقع (للسيو والـsitemap)'],
  ];
  return `
<div class="admin-top"><h1>الإعدادات</h1></div>
<form class="admin-card" id="settings-form">
  <h2>طريقة البيع</h2>
  <p class="fine">ده اللي بيحدد شكل الأسعار والسلة في الموقع كله.</p>
  <div class="field"><label>البيع</label>
    <select name="pricing_mode">
      <option value="both" ${s.pricing_mode === 'both' ? 'selected' : ''}>قطعة ودستة (العميل يختار)</option>
      <option value="piece" ${s.pricing_mode === 'piece' ? 'selected' : ''}>بالقطعة بس</option>
      <option value="dozen" ${s.pricing_mode === 'dozen' ? 'selected' : ''}>بالدستة بس (جملة)</option>
    </select>
  </div>
  <div class="field-row">
    <div class="field"><label>أقل عدد قطع في الطلب</label><input name="min_pieces" type="number" value="${esc(s.min_pieces)}"></div>
    <div class="field"><label>أقل عدد دستات في الطلب</label><input name="min_dozens" type="number" value="${esc(s.min_dozens)}"></div>
  </div>
  <h2>بيانات المتجر</h2>
  <div class="fields-2">${fields.map(([k, l]) => `<div class="field"><label>${esc(l)}</label><input name="${k}" value="${esc(s[k] || '')}"></div>`).join('')}</div>
  <div class="field"><label>نبذة المتجر (عربي)</label><textarea name="about_ar" rows="3">${esc(s.about_ar)}</textarea></div>
  <div class="field"><label>نبذة المتجر (إنجليزي)</label><textarea name="about_en" rows="3">${esc(s.about_en)}</textarea></div>
  <div class="field"><label>ملاحظة الشحن (عربي)</label><input name="delivery_note_ar" value="${esc(s.delivery_note_ar)}"></div>
  <div class="field"><label>ملاحظة الشحن (إنجليزي)</label><input name="delivery_note_en" value="${esc(s.delivery_note_en)}"></div>
  <h2>كلمة السر</h2>
  <div class="field"><label>كلمة سر جديدة (اتركيها فاضية لو مش هتتغير)</label><input name="new_password" type="password" autocomplete="new-password"></div>
  <div class="form-row"><button class="btn btn-primary" type="submit">حفظ الإعدادات</button><span class="saved" data-saved hidden>اتحفظ ✓</span></div>
</form>`;
}

export async function adminPage({ tab, s, status }) {
  const map = { orders: await ordersTab(s, status), products: await productsTab(), categories: await categoriesTab(), settings: settingsTab(s) };
  const titles = { orders: 'الطلبات', products: 'المنتجات', categories: 'الأقسام', settings: 'الإعدادات' };
  return shell({ tab, title: titles[tab], s, body: map[tab] });
}

export async function adminProductForm({ s, product }) {
  const p = product || { name_ar: '', name_en: '', slug: '', desc_ar: '', desc_en: '', details_ar: '', details_en: '', price_piece: '', price_dozen: '', min_qty: 1, featured: 0, active: 1, price_review: 1, colors: [], sizes: [], images: [], cat_id: '' };
  const cats = await D.getCats(false);
  const body = `
<div class="admin-top row">
  <h1>${product ? 'تعديل منتج' : 'منتج جديد'}</h1>
  <a class="btn btn-mini" href="/admin/products">رجوع</a>
</div>
<form class="admin-card product-form" id="product-form" data-id="${product ? product.id : ''}">
  <div class="fields-2">
    <div class="field"><label>الاسم بالعربي *</label><input name="name_ar" value="${esc(p.name_ar)}" required></div>
    <div class="field"><label>الاسم بالإنجليزي</label><input name="name_en" value="${esc(p.name_en)}"></div>
  </div>
  <div class="fields-2">
    <div class="field"><label>القسم *</label><select name="cat_id" required><option value="">اختاري</option>${cats.map(c => `<option value="${c.id}" ${Number(p.cat_id) === c.id ? 'selected' : ''}>${esc(c.name_ar)}</option>`).join('')}</select></div>
    <div class="field"><label>اللينك (slug)</label><input name="slug" value="${esc(p.slug)}" placeholder="girls-jeans-colins"></div>
  </div>
  <div class="field"><label>وصف قصير</label><textarea name="desc_ar" rows="3">${esc(p.desc_ar)}</textarea></div>
  <div class="field"><label>تفاصيل (كل سطر نقطة)</label><textarea name="details_ar" rows="3">${esc(p.details_ar)}</textarea></div>
  <div class="fields-2">
    <div class="field"><label>سعر القطعة (ج.م)</label><input name="price_piece" type="number" step="0.5" value="${p.price_piece ?? ''}"></div>
    <div class="field"><label>سعر الدستة (ج.م)</label><input name="price_dozen" type="number" step="0.5" value="${p.price_dozen ?? ''}"></div>
  </div>
  <div class="fields-2">
    <div class="field"><label>أقل كمية</label><input name="min_qty" type="number" value="${p.min_qty || 1}"></div>
    <div class="field"><label>السعر متأكد؟</label><select name="price_review"><option value="1" ${p.price_review ? 'selected' : ''}>لأ، محتاج مراجعة</option><option value="0" ${p.price_review ? '' : 'selected'}>أيوه، نهائي</option></select></div>
  </div>
  <div class="field-row">
    <label class="check"><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''}> يظهر في الأكثر طلباً</label>
    <label class="check"><input type="checkbox" name="active" ${p.active ? 'checked' : ''}> ظاهر في الموقع</label>
  </div>
  <h2>الصور</h2>
  <div class="img-grid" id="img-grid">
    ${(p.images || []).map(src => `<div class="img-item" data-src="${esc(src)}"><img src="${esc(src)}" alt=""><button type="button" data-remove-img>×</button></div>`).join('')}
    <label class="img-add"><input type="file" accept="image/*" multiple id="img-input"><span>+ صورة</span></label>
  </div>
  <h2>الألوان</h2>
  <div id="colors-wrap">${(p.colors || []).map(c => colorRow(c)).join('')}</div>
  <button class="btn btn-mini" type="button" id="add-color">+ لون</button>
  <h2>المقاسات</h2>
  <div class="field"><label>اكتبي المقاسات بينهم فاصلة</label><input name="sizes" value="${esc((p.sizes || []).join(', '))}" placeholder="6-8, 10-12, 14, 16"></div>
  <div class="form-row"><button class="btn btn-primary" type="submit">${product ? 'حفظ التعديلات' : 'إضافة المنتج'}</button><span class="saved" data-saved hidden>اتحفظ ✓</span></div>
</form>
<template id="color-row">${colorRow({})}</template>`;
  return shell({ tab: 'products', title: product ? 'تعديل منتج' : 'منتج جديد', s, body });
}

function colorRow(c = {}) {
  return `<div class="color-row">
  <input class="color-hex" type="color" value="${esc(c.hex || '#cccccc')}" aria-label="اللون">
  <input class="c-ar" placeholder="اسم اللون بالعربي" value="${esc(c.name_ar || '')}">
  <input class="c-en" placeholder="Colour name in English" value="${esc(c.name_en || '')}">
  <button type="button" class="btn btn-mini danger" data-del-color>×</button>
</div>`;
}
