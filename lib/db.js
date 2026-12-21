import pg from 'pg';
import crypto from 'node:crypto';

const connectionString = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
if (!connectionString) console.warn('[db] DATABASE_URL is not set — database calls will fail.');

const needsSsl = !/(localhost|127\.0\.0\.1|host=\/|host=%2F)/.test(connectionString);
export const pool = new pg.Pool({
  connectionString,
  ssl: needsSsl ? { rejectUnauthorized: false } : false,
  max: Number(process.env.PGPOOL || 3),
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000,
});

// SQL in this project is written with ? placeholders; convert to $1..$n for Postgres.
function conv(sql) {
  let i = 0;
  return sql.replace(/\?/g, () => '$' + (++i));
}
export async function all(sql, args = []) {
  const r = await pool.query(conv(sql), args);
  return r.rows;
}
export async function one(sql, args = []) {
  const r = await pool.query(conv(sql), args);
  return r.rows[0] || null;
}
export async function run(sql, args = []) {
  return pool.query(conv(sql), args);
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY, slug TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL, name_en TEXT NOT NULL DEFAULT '',
  intro_ar TEXT NOT NULL DEFAULT '', intro_en TEXT NOT NULL DEFAULT '',
  image TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY, slug TEXT UNIQUE NOT NULL,
  name_ar TEXT NOT NULL, name_en TEXT NOT NULL DEFAULT '',
  desc_ar TEXT NOT NULL DEFAULT '', desc_en TEXT NOT NULL DEFAULT '',
  details_ar TEXT NOT NULL DEFAULT '', details_en TEXT NOT NULL DEFAULT '',
  cat_id INTEGER NOT NULL REFERENCES categories(id),
  price_piece NUMERIC(10,2), price_dozen NUMERIC(10,2),
  min_qty INTEGER NOT NULL DEFAULT 1,
  featured INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1,
  price_review INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS colors (
  id SERIAL PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name_ar TEXT NOT NULL, name_en TEXT NOT NULL DEFAULT '', hex TEXT NOT NULL DEFAULT '#cccccc',
  image TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS sizes (
  id SERIAL PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  label TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS product_images (
  id SERIAL PRIMARY KEY, product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  src TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY, code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL, phone TEXT NOT NULL, gov TEXT NOT NULL, area TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL, notes TEXT NOT NULL DEFAULT '',
  items TEXT NOT NULL, subtotal NUMERIC(10,2) NOT NULL, delivery_fee NUMERIC(10,2) NOT NULL, total NUMERIC(10,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'new', created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, created_at TIMESTAMPTZ NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS media (
  name TEXT PRIMARY KEY, mime TEXT NOT NULL, data BYTEA NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
`;

const DEFAULT_SETTINGS = {
  store_name_ar: 'روفى', store_name_en: 'Rofy',
  tagline_ar: 'ستوكات ملابس النساء والأطفال',
  tagline_en: "Women's and kids' clothing stock",
  pricing_mode: 'both',
  min_pieces: '1', min_dozens: '1',
  delivery_fee: '65', free_delivery_over: '3000',
  delivery_note_ar: 'الشحن لكل محافظات مصر، والدفع عند الاستلام.',
  delivery_note_en: 'Delivery to all Egyptian governorates, cash on delivery.',
  whatsapp: '', telegram: '', facebook: '', instagram: '', phone: '', address: '',
  about_ar: 'مكتب روفى لستوكات ملابس النساء والأطفال. بنشتري بالكميات وبنبيع للبيوت والمحلات بسعر الجملة، والقطعة الواحدة كمان متاحة لو عايزة تجربي الأول.',
  about_en: "Rofy is a stock office for women's and kids' clothing. We buy in bulk and sell to homes and shops at wholesale prices. Single pieces are available too if you want to try us first.",
  site_url: '',
  admin_password: '',
  created: new Date().toISOString(),
};

let ready = null;
export function initDb() {
  if (!ready) {
    ready = (async () => {
      await pool.query(SCHEMA);
      for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) {
        await run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO NOTHING', [k, String(v)]);
      }
      const pw = await one("SELECT value FROM settings WHERE key='admin_password'");
      if (!pw || !pw.value) {
        await setSetting('admin_password', hashPassword(process.env.ADMIN_PASSWORD || 'rofy2026'));
      }
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}

export async function getSettings() {
  const rows = await all('SELECT key, value FROM settings');
  const out = {};
  for (const r of rows) out[r.key] = r.value;
  return out;
}
export async function setSetting(key, value) {
  await run('INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value', [key, String(value ?? '')]);
}

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const h = crypto.scryptSync(pw, salt, 32).toString('hex');
  return `${salt}:${h}`;
}
export async function checkPassword(pw) {
  const row = await one("SELECT value FROM settings WHERE key='admin_password'");
  const stored = row?.value || '';
  if (!stored) return false;
  const [salt, h] = stored.split(':');
  const test = crypto.scryptSync(pw, salt, 32);
  const want = Buffer.from(h, 'hex');
  return test.length === want.length && crypto.timingSafeEqual(test, want);
}
