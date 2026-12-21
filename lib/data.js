import { all, one, run, getSettings } from './db.js';

export async function getCats(activeOnly = true) {
  return all(`SELECT * FROM categories ${activeOnly ? 'WHERE active=1' : ''} ORDER BY sort, id`);
}
export async function getCatBySlug(slug) {
  return one('SELECT * FROM categories WHERE slug=?', [slug]);
}
export async function getProducts({ cat, featured, limit, sort = 'new' } = {}) {
  let sql = 'SELECT p.*, c.slug AS cat_slug FROM products p JOIN categories c ON c.id=p.cat_id WHERE p.active=1';
  const args = [];
  if (cat) { sql += ' AND c.slug=?'; args.push(cat); }
  if (featured) sql += ' AND p.featured=1';
  sql += sort === 'low' ? ' ORDER BY COALESCE(p.price_piece,p.price_dozen) ASC'
    : sort === 'high' ? ' ORDER BY COALESCE(p.price_piece,p.price_dozen) DESC'
    : ' ORDER BY p.featured DESC, p.id DESC';
  if (limit) { sql += ' LIMIT ?'; args.push(limit); }
  const rows = await all(sql, args);
  return Promise.all(rows.map(decorate));
}
export async function decorate(p) {
  const [colors, sizes, images] = await Promise.all([
    all('SELECT * FROM colors WHERE product_id=? ORDER BY sort,id', [p.id]),
    all('SELECT * FROM sizes WHERE product_id=? ORDER BY sort,id', [p.id]),
    all('SELECT src FROM product_images WHERE product_id=? ORDER BY sort,id', [p.id]),
  ]);
  return { ...p, colors, sizes: sizes.map((s) => s.label), images: images.map((i) => i.src) };
}
export async function getProductBySlug(slug) {
  const p = await one('SELECT * FROM products WHERE slug=? AND active=1', [slug]);
  return p ? decorate(p) : null;
}
export async function getProductById(id) {
  const p = await one('SELECT * FROM products WHERE id=?', [Number(id)]);
  return p ? decorate(p) : null;
}
export async function allProductsAdmin() {
  return all(`SELECT p.*, c.name_ar AS cat_name,
    (SELECT src FROM product_images i WHERE i.product_id=p.id ORDER BY i.sort, i.id LIMIT 1) AS thumb
    FROM products p JOIN categories c ON c.id=p.cat_id ORDER BY p.id DESC`);
}
export async function saveProduct(d) {
  const priceReview = d.price_review ? 1 : 0;
  let id = d.id ? Number(d.id) : null;
  const base = [d.slug, d.name_ar, d.name_en || '', d.desc_ar || '', d.desc_en || '', d.details_ar || '', d.details_en || '',
    Number(d.cat_id), d.price_piece ? Number(d.price_piece) : null, d.price_dozen ? Number(d.price_dozen) : null,
    Number(d.min_qty || 1), d.featured ? 1 : 0, d.active ? 1 : 0, priceReview];
  if (id) {
    await run(`UPDATE products SET slug=?,name_ar=?,name_en=?,desc_ar=?,desc_en=?,details_ar=?,details_en=?,cat_id=?,
      price_piece=?,price_dozen=?,min_qty=?,featured=?,active=?,price_review=? WHERE id=?`, [...base, id]);
  } else {
    const row = await one(`INSERT INTO products (slug,name_ar,name_en,desc_ar,desc_en,details_ar,details_en,cat_id,price_piece,price_dozen,min_qty,featured,active,price_review)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) RETURNING id`, base);
    id = Number(row.id);
  }
  await run('DELETE FROM colors WHERE product_id=?', [id]);
  await run('DELETE FROM sizes WHERE product_id=?', [id]);
  await run('DELETE FROM product_images WHERE product_id=?', [id]);
  let i = 0;
  for (const c of d.colors || []) {
    if (!c.name_ar) continue;
    await run('INSERT INTO colors (product_id,name_ar,name_en,hex,sort) VALUES (?,?,?,?,?)', [id, c.name_ar, c.name_en || '', c.hex || '#cccccc', i++]);
  }
  i = 0;
  for (const s of d.sizes || []) {
    const label = typeof s === 'string' ? s : s.label;
    if (!label) continue;
    await run('INSERT INTO sizes (product_id,label,sort) VALUES (?,?,?)', [id, String(label).trim(), i++]);
  }
  i = 0;
  for (const src of d.images || []) {
    if (src) await run('INSERT INTO product_images (product_id,src,sort) VALUES (?,?,?)', [id, src, i++]);
  }
  return id;
}
export async function deleteProduct(id) {
  await run('DELETE FROM products WHERE id=?', [Number(id)]);
}

export async function saveCategory(d) {
  if (d.id) {
    await run('UPDATE categories SET slug=?,name_ar=?,name_en=?,intro_ar=?,intro_en=?,image=?,sort=?,active=? WHERE id=?',
      [d.slug, d.name_ar, d.name_en || '', d.intro_ar || '', d.intro_en || '', d.image || '', Number(d.sort || 0), d.active ? 1 : 0, Number(d.id)]);
    return Number(d.id);
  }
  const row = await one('INSERT INTO categories (slug,name_ar,name_en,intro_ar,intro_en,image,sort,active) VALUES (?,?,?,?,?,?,?,?) RETURNING id',
    [d.slug, d.name_ar, d.name_en || '', d.intro_ar || '', d.intro_en || '', d.image || '', Number(d.sort || 0), d.active ? 1 : 0]);
  return Number(row.id);
}
export async function deleteCategory(id) {
  const used = await one('SELECT COUNT(*) c FROM products WHERE cat_id=?', [Number(id)]);
  if (Number(used.c)) return { ok: false, error: 'القسم فيه منتجات، انقليها الأول.' };
  await run('DELETE FROM categories WHERE id=?', [Number(id)]);
  return { ok: true };
}

// ---------- orders ----------
export async function createOrder({ name, phone, gov, area, address, notes, items }) {
  const s = await getSettings();
  const lines = [];
  let subtotal = 0;
  for (const it of items) {
    const p = await one('SELECT * FROM products WHERE id=? AND active=1', [Number(it.productId)]);
    if (!p) continue;
    const unit = it.unit === 'dozen' && p.price_dozen ? 'dozen' : 'piece';
    const price = Number(unit === 'dozen' ? p.price_dozen : (p.price_piece || p.price_dozen));
    if (!price) continue;
    const qty = Math.max(1, Math.min(999, parseInt(it.qty, 10) || 1));
    const line = { productId: p.id, slug: p.slug, name_ar: p.name_ar, name_en: p.name_en, color_ar: it.color_ar || '', color_en: it.color_en || '', size: it.size || '', unit, qty, price, total: price * qty };
    lines.push(line);
    subtotal += line.total;
  }
  if (!lines.length) return { ok: false, error: 'السلة فاضية.' };
  const freeOver = Number(s.free_delivery_over || 0);
  const fee = freeOver > 0 && subtotal >= freeOver ? 0 : Number(s.delivery_fee || 0);
  const total = subtotal + fee;
  const n = Number((await one('SELECT COUNT(*) c FROM orders')).c) + 1;
  const code = 'ROF-' + String(1000 + n);
  await run(`INSERT INTO orders (code,name,phone,gov,area,address,notes,items,subtotal,delivery_fee,total,status)
    VALUES (?,?,?,?,?,?,?,?,?,?,?, 'new')`,
    [code, name, phone, gov, area || '', address, notes || '', JSON.stringify(lines), subtotal, fee, total]);
  return { ok: true, code, total, subtotal, fee, items: lines };
}
export async function getOrder(code) {
  const o = await one('SELECT * FROM orders WHERE code=?', [code]);
  if (!o) return null;
  return { ...o, items: JSON.parse(o.items) };
}
export async function listOrders(status) {
  const rows = status && status !== 'all'
    ? await all('SELECT * FROM orders WHERE status=? ORDER BY id DESC', [status])
    : await all('SELECT * FROM orders ORDER BY id DESC');
  return rows.map((o) => ({ ...o, items: JSON.parse(o.items) }));
}
export async function setOrderStatus(code, status) {
  const allowed = ['new', 'confirmed', 'shipped', 'done', 'cancelled'];
  if (!allowed.includes(status)) return false;
  await run('UPDATE orders SET status=? WHERE code=?', [status, code]);
  return true;
}
export async function orderStats() {
  const r = await one("SELECT COUNT(*) c, COALESCE(SUM(total),0) t FROM orders WHERE status!='cancelled'");
  const n = await one("SELECT COUNT(*) c FROM orders WHERE status='new'");
  return { count: Number(r.c), revenue: Number(r.t), newOrders: Number(n.c) };
}
