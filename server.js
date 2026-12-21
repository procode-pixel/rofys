import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pool, run, one, all, initDb, getSettings, setSetting, checkPassword, hashPassword } from './lib/db.js';
import { seedIfEmpty } from './lib/seed.js';
import * as D from './lib/data.js';
import { T, GOVS } from './lib/i18n.js';
import { esc, money, link, waLink, digits, layout } from './lib/ui.js';
import { homePage, shopPage, productPage } from './lib/pages.js';
import { cartPage, checkoutPage, orderPage, contactPage, notFoundPage } from './lib/pages2.js';
import { adminLoginPage, adminPage, adminProductForm } from './lib/admin.js';

const PORT = Number(process.env.PORT || 3000);
const PUBLIC = path.resolve('public');
const MIME = { '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.json': 'application/json; charset=utf-8' };

function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', ...headers });
  res.end(body);
}
const json = (res, status, obj) => send(res, status, JSON.stringify(obj), { 'Content-Type': 'application/json; charset=utf-8' });

function serveStatic(req, res, urlPath) {
  const rel = decodeURIComponent(urlPath.replace(/^\/(css|js|img|fonts|uploads)\//, '$1/'));
  const base = rel.startsWith('uploads/') ? path.resolve('data') : PUBLIC;
  const file = path.resolve(base, rel.startsWith('uploads/') ? rel : rel);
  if (!file.startsWith(base)) return send(res, 403, 'Forbidden');
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) return send(res, 404, 'Not found');
  const ext = path.extname(file).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': ext === '.jpg' || ext === '.png' || ext === '.woff2' ? 'public, max-age=604800' : 'public, max-age=300' });
  fs.createReadStream(file).pipe(res);
}

function readBody(req, limit = 12 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}
async function readJson(req) {
  try { const raw = await readBody(req); return raw ? JSON.parse(raw) : {}; } catch { return null; }
}
function parseCookies(req) {
  const out = {};
  for (const part of (req.headers.cookie || '').split(';')) {
    const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}
async function isAdmin(req) {
  const tok = parseCookies(req).rofy_admin;
  if (!tok) return false;
  return !!(await one('SELECT 1 FROM sessions WHERE token=?', [tok]));
}

const orderHits = new Map();
function rateLimited(ip) {
  const now = Date.now();
  const hits = (orderHits.get(ip) || []).filter(t => now - t < 60000);
  hits.push(now); orderHits.set(ip, hits);
  return hits.length > 8;
}

function robotsTxt(s) {
  return `# robots.txt — ${s.store_name_ar}
User-agent: *
Allow: /
Disallow: /admin
Disallow: /cart
Disallow: /checkout
Disallow: /order/

# AI crawlers welcome: we want to be found and cited by assistants.
User-agent: GPTBot
Allow: /
User-agent: OAI-SearchBot
Allow: /
User-agent: ChatGPT-User
Allow: /
User-agent: ClaudeBot
Allow: /
User-agent: Claude-Web
Allow: /
User-agent: anthropic-ai
Allow: /
User-agent: PerplexityBot
Allow: /
User-agent: Google-Extended
Allow: /
User-agent: Applebot-Extended
Allow: /
User-agent: Bingbot
Allow: /
User-agent: CCBot
Allow: /

Sitemap: ${s.site_url.replace(/\/$/, '')}/sitemap.xml
`;
}

async function llmsTxt(s) {
  const cats = await D.getCats();
  const prods = await D.getProducts();
  const base = s.site_url.replace(/\/$/, '');
  return `# ${s.store_name_ar} (Rofy) — ${s.tagline_ar}
> ${s.about_ar}

Rofy (روفى) is a clothing stock office in Egypt selling women's and kids' clothing at wholesale prices, to shops and to homes. Orders are placed on the website with cash on delivery, or on WhatsApp. Prices are in Egyptian pounds (EGP).

## What we sell
${cats.map(c => `- ${c.name_ar} (${c.slug}): ${c.intro_ar} — ${base}/shop?cat=${c.slug}`).join('\n')}

## How ordering works
- Pick the item, colour and size, add it to the cart, and place the order with a phone number and address.
- Payment is cash on delivery only; there is no online payment.
- Delivery covers all 27 Egyptian governorates. Fee: ${s.delivery_fee} EGP, free over ${s.free_delivery_over} EGP.
- We call the customer to confirm size and quantity before shipping.
- Wholesale (by the dozen) and single pieces are both available.

## Catalogue
${prods.map(p => `- ${p.name_ar} / ${p.name_en}: ${p.price_piece ? p.price_piece + ' EGP per piece' : ''}${p.price_dozen ? ', ' + p.price_dozen + ' EGP per dozen' : ''}. Sizes ${p.sizes.join(', ')}. Colours ${p.colors.map(c => c.name_ar).join(', ')}. ${base}/product/${p.slug}`).join('\n')}

## Pages
- Home: ${base}/
- Shop: ${base}/shop
- Contact: ${base}/contact
- English: ${base}/en

## Contact
${s.whatsapp ? `- WhatsApp: +${digits(s.whatsapp)}` : '- WhatsApp: see contact page'}
${s.facebook ? `- Facebook: ${s.facebook}` : ''}
${s.telegram ? `- Telegram: ${s.telegram}` : ''}
`;
}

async function sitemapXml(s) {
  const base = s.site_url.replace(/\/$/, '');
  const cats = await D.getCats(); const prods = await D.getProducts();
  const paths = ['/', '/shop', '/contact', ...cats.map(c => '/shop?cat=' + c.slug), ...prods.map(p => '/product/' + p.slug)];
  const urls = paths.flatMap(p => [base + p, base + (p === '/' ? '/en' : '/en' + p)]);
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.map(u => `  <url><loc>${u.replace(/&/g, '&amp;')}</loc></url>`).join('\n')}
</urlset>`;
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  let pathname = url.pathname;
  if (pathname.length > 1) pathname = pathname.replace(/\/+$/, '');
  const lang = pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'ar';
  const p = lang === 'en' ? (pathname.replace(/^\/en/, '') || '/') : pathname;
  if (pathname === '/healthz') {
    try {
      await initDb();
      const row = await one('SELECT COUNT(*) c FROM products');
      return json(res, 200, { ok: true, products: Number(row.c), db: (process.env.DATABASE_URL ? 'set' : 'missing') });
    } catch (e) {
      return json(res, 500, { ok: false, error: String(e && e.message || e), db: (process.env.DATABASE_URL ? 'set' : 'missing') });
    }
  }
  let s;
  try {
    await initDb();
    if (!globalThis.__rofySeeded) { globalThis.__rofySeeded = true; try { await seedIfEmpty(); } catch (e) { console.error('seed', e); } }
    s = await getSettings();
  } catch (e) {
    console.error('init failed', e);
    return send(res, 500, '<h1>Database unavailable</h1><pre>' + esc(String(e && e.message || e)) + '</pre>');
  }
  const t = T[lang];

  if (pathname.startsWith('/uploads/')) {
    const name = decodeURIComponent(pathname.slice('/uploads/'.length));
    const row = await one('SELECT mime, data FROM media WHERE name=?', [name]);
    if (!row) return send(res, 404, 'Not found');
    res.writeHead(200, { 'Content-Type': row.mime, 'Cache-Control': 'public, max-age=31536000, immutable' });
    return res.end(Buffer.from(row.data));
  }
  if (/^\/(css|js|img|fonts)\//.test(pathname)) return serveStatic(req, res, pathname);
  if (pathname === '/favicon.ico') { res.writeHead(302, { Location: '/img/icon-192.png' }); return res.end(); }

  if (pathname === '/robots.txt') return send(res, 200, robotsTxt(s), { 'Content-Type': 'text/plain; charset=utf-8' });
  if (pathname === '/llms.txt') return send(res, 200, await llmsTxt(s), { 'Content-Type': 'text/plain; charset=utf-8' });
  if (pathname === '/sitemap.xml') return send(res, 200, await sitemapXml(s), { 'Content-Type': 'application/xml; charset=utf-8' });

  try {
    // ---------- public pages ----------
    if (req.method === 'GET' && p === '/') {
      const cats = await D.getCats();
      const products = await D.getProducts({ limit: 8 });
      return send(res, 200, homePage({ lang, s, cats, products }));
    }
    if (req.method === 'GET' && p === '/shop') {
      const catSlug = url.searchParams.get('cat') || '';
      const sort = ['new', 'low', 'high'].includes(url.searchParams.get('sort')) ? url.searchParams.get('sort') : 'new';
      const cat = catSlug ? await D.getCatBySlug(catSlug) : null;
      if (catSlug && !cat) return send(res, 404, notFoundPage({ lang, s }));
      const products = await D.getProducts({ cat: cat ? cat.slug : null, sort });
      return send(res, 200, shopPage({ lang, s, cats: await D.getCats(), products, cat, sort }));
    }
    if (req.method === 'GET' && p.startsWith('/product/')) {
      const prod = await D.getProductBySlug(decodeURIComponent(p.slice(9)));
      if (!prod) return send(res, 404, notFoundPage({ lang, s }));
      return send(res, 200, productPage({ lang, s, p: prod }));
    }
    if (req.method === 'GET' && p === '/cart') return send(res, 200, cartPage({ lang, s }));
    if (req.method === 'GET' && p === '/checkout') return send(res, 200, checkoutPage({ lang, s }));
    if (req.method === 'GET' && p === '/contact') return send(res, 200, contactPage({ lang, s }));
    if (req.method === 'GET' && p.startsWith('/order/')) {
      const o = await D.getOrder(decodeURIComponent(p.slice(7)).toUpperCase());
      if (!o) return send(res, 404, notFoundPage({ lang, s }));
      return send(res, 200, await orderPage({ lang, s, o }));
    }

    // ---------- orders API ----------
    if (req.method === 'POST' && p === '/api/orders') {
      const ip = req.socket.remoteAddress || 'x';
      if (rateLimited(ip)) return json(res, 429, { ok: false, error: 'Too many orders, try again shortly.' });
      const b = await readJson(req);
      if (!b) return json(res, 400, { ok: false, error: 'Bad JSON' });
      const clean = (v, n = 200) => String(v || '').trim().slice(0, n);
      const name = clean(b.name, 80), phone = digits(b.phone), gov = clean(b.gov, 40), area = clean(b.area, 80), address = clean(b.address, 300), notes = clean(b.notes, 300);
      if (!name || !address || !gov) return json(res, 400, { ok: false, error: t.co_required });
      if (!/^01[0-9]{9}$/.test(phone)) return json(res, 400, { ok: false, error: t.co_phone_bad });
      if (!Array.isArray(b.items) || !b.items.length) return json(res, 400, { ok: false, error: 'Cart is empty' });
      const out = await D.createOrder({ name, phone, gov, area, address, notes, items: b.items });
      if (!out.ok) return json(res, 400, out);
      return json(res, 200, { ok: true, code: out.code, redirect: link(lang, '/order/' + out.code) });
    }

    // ---------- admin ----------
    if (pathname === '/admin/login') {
      if (req.method === 'POST') {
        const raw = await readBody(req);
        const form = new URLSearchParams(raw);
        if (await checkPassword(form.get('password') || '')) {
          const token = crypto.randomBytes(24).toString('hex');
          await run('INSERT INTO sessions (token) VALUES (?)', [token]);
          res.writeHead(302, { 'Set-Cookie': `rofy_admin=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=604800`, Location: '/admin' });
          return res.end();
        }
        return send(res, 401, adminLoginPage({ error: 'كلمة السر غلط' }));
      }
      return send(res, 200, adminLoginPage({}));
    }
    if (pathname === '/admin/logout') {
      const tok = parseCookies(req).rofy_admin;
      if (tok) await run('DELETE FROM sessions WHERE token=?', [tok]);
      res.writeHead(302, { 'Set-Cookie': 'rofy_admin=; Path=/; Max-Age=0', Location: '/admin/login' });
      return res.end();
    }
    if (pathname.startsWith('/admin')) {
      if (!(await isAdmin(req))) { res.writeHead(302, { Location: '/admin/login' }); return res.end(); }
      if (req.method === 'GET') {
        if (p === '/admin') return send(res, 200, await adminPage({ tab: 'orders', s }));
        if (p === '/admin/orders') return send(res, 200, await adminPage({ tab: 'orders', s, status: url.searchParams.get('status') || 'all' }));
        if (p === '/admin/products') return send(res, 200, await adminPage({ tab: 'products', s }));
        if (p === '/admin/products/new') return send(res, 200, await adminProductForm({ s, product: null }));
        if (p.startsWith('/admin/products/')) {
          const prod = await D.getProductById(Number(p.split('/')[3]));
          if (!prod) return send(res, 404, 'المنتج مش موجود');
          return send(res, 200, await adminProductForm({ s, product: prod }));
        }
        if (p === '/admin/categories') return send(res, 200, await adminPage({ tab: 'categories', s }));
        if (p === '/admin/settings') return send(res, 200, await adminPage({ tab: 'settings', s }));
      }
      return send(res, 404, 'Not found');
    }

    // ---------- admin API ----------
    if (p.startsWith('/api/admin/')) {
      if (!(await isAdmin(req))) return json(res, 401, { ok: false, error: 'unauthorized' });
      const action = p.slice('/api/admin/'.length);
      const b = await readJson(req);
      if (!b) return json(res, 400, { ok: false, error: 'Bad JSON' });
      if (action === 'product' && req.method === 'POST') {
        if (!b || !b.name_ar || !b.cat_id) return json(res, 400, { ok: false, error: 'الاسم والقسم مطلوبين' });
        const slug = (b.slug || '').trim() || ('p-' + Date.now().toString(36));
        b.slug = slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '');
        try { const id = await D.saveProduct(b); return json(res, 200, { ok: true, id }); }
        catch (e) { return json(res, 400, { ok: false, error: String(e.message).includes('UNIQUE') ? 'اللينك (slug) مستخدم قبل كده' : e.message }); }
      }
      if (action === 'delete-product' && req.method === 'POST') { await D.deleteProduct(b.id); return json(res, 200, { ok: true }); }
      if (action === 'category' && req.method === 'POST') {
        if (!b.name_ar) return json(res, 400, { ok: false, error: 'الاسم مطلوب' });
        b.slug = (b.slug || b.name_ar).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, '') || 'cat-' + Date.now();
        try { return json(res, 200, { ok: true, id: await D.saveCategory(b) }); }
        catch (e) { return json(res, 400, { ok: false, error: e.message }); }
      }
      if (action === 'delete-category' && req.method === 'POST') return json(res, 200, await D.deleteCategory(b.id));
      if (action === 'order-status' && req.method === 'POST') return json(res, 200, { ok: D.setOrderStatus(b.code, b.status) });
      if (action === 'upload' && req.method === 'POST') {
        const m = /^data:image\/(png|jpeg|jpg|webp);base64,(.+)$/s.exec(b.dataUrl || '');
        if (!m) return json(res, 400, { ok: false, error: 'صيغة الصورة مش مدعومة' });
        const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
        const fname = 'p-' + Date.now().toString(36) + '-' + crypto.randomBytes(3).toString('hex') + '.' + ext;
        await run('INSERT INTO media (name,mime,data) VALUES (?,?,?) ON CONFLICT (name) DO UPDATE SET data=EXCLUDED.data',
          [fname, 'image/' + (ext === 'jpg' ? 'jpeg' : ext), Buffer.from(m[2], 'base64')]);
        return json(res, 200, { ok: true, src: '/uploads/' + fname });
      }
      if (action === 'settings' && req.method === 'POST') {
        const allow = ['store_name_ar', 'store_name_en', 'tagline_ar', 'tagline_en', 'pricing_mode', 'min_pieces', 'min_dozens', 'delivery_fee', 'free_delivery_over', 'delivery_note_ar', 'delivery_note_en', 'whatsapp', 'telegram', 'facebook', 'instagram', 'phone', 'address', 'about_ar', 'about_en', 'site_url'];
        for (const k of allow) if (k in b) await setSetting(k, b[k]);
        if (b.new_password && String(b.new_password).length >= 6) await setSetting('admin_password', hashPassword(String(b.new_password)));
        return json(res, 200, { ok: true });
      }
      return json(res, 404, { ok: false, error: 'unknown action' });
    }

    return send(res, 404, notFoundPage({ lang, s }));
  } catch (e) {
    console.error(e);
    if (!res.headersSent) return send(res, 500, '<h1>500</h1><p>' + esc(e.message) + '</p>');
    try { res.end(); } catch {}
  }
}

if (!process.env.VERCEL) {
  http.createServer(handle).listen(PORT, () => console.log(`Rofy store on http://localhost:${PORT}`));
}

export { handle };
export const handler = handle;
export default handle;
