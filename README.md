# روفى — Rofy online store

An Arabic-first (RTL) online store for **Rofy (روفى)**, a wholesale women's and kids' clothing office in Egypt.
Plain Node.js, no build step, no npm packages, no external services. Everything runs from one folder.

---

## Run it

```bash
cd rofys
node --no-warnings server.js          # http://localhost:3000
PORT=8080 node --no-warnings server.js # different port
```

First run creates `data/rofy.db` and seeds 2 categories + 4 sample products so the site is never empty.
Delete `data/rofy.db` to start over from a clean seed.

**Admin:** `/admin` — password `rofy2026` (change it from Settings → كلمة السر).
The password is stored hashed (scrypt) in the database; sessions are HTTP-only cookies, 7 days.

## Stack

| Piece | Choice | Why |
|---|---|---|
| Server | Node 22 `node:http` + `node:sqlite` | zero dependencies, one `node` command to run, nothing to break |
| Views | server-rendered HTML strings (`lib/pages.js`, `lib/pages2.js`, `lib/admin.js`) | fast first paint, works without JS, good for SEO/AEO |
| Styles | hand-written CSS (`public/css/style.css`, `public/css/admin.css`) | no framework bloat, brand colours straight from the logo |
| Fonts | self-hosted Cairo + Baloo Bhaijaan 2 (`public/fonts/`) | no Google Fonts request, Arabic renders correctly offline |
| Data | SQLite file `data/rofy.db` | single file backup, no database server |
| Photos | uploaded from the admin panel into `data/uploads/` | she never touches code |

```
server.js            routes, static files, admin API
lib/db.js            schema, settings, password hashing
lib/seed.js          first-run demo catalogue
lib/data.js          products, categories, orders queries
lib/i18n.js          Arabic + English strings, 27 governorates
lib/ui.js            layout, header/footer, money, WhatsApp links
lib/pages.js         home, shop, product
lib/pages2.js        cart, checkout, order, contact, 404
lib/admin.js         admin login + dashboard + product form
public/              css, js, fonts, brand images, product photos
data/                sqlite database + uploaded photos (created at runtime)
```

## What is in the store

* **Home** — brand banner first, category tiles, featured pieces, how-to-order, WhatsApp band.
* **Shop** — category chips, size filter, sort (newest / price).
* **Product** — photo gallery, colour swatches, sizes, quantity stepper, piece/dozen price switch, add to cart, "order on WhatsApp" for that one piece.
* **Cart** — lives in `localStorage`, quantity edit, free delivery over a settable amount.
* **Checkout** — cash on delivery only: name, mobile (validated `01xxxxxxxxx`), governorate (all 27), area, address, notes.
* **Order page** — code like `ROF-1001`, full summary, and a WhatsApp button that sends the whole order to the office.
* **Admin** — orders (status: جديد / مؤكد / اتشحن / اتسلم / ملغي, one-tap WhatsApp to the customer), products (add/edit/delete, photos resized in the browser before upload, colours, sizes, piece + dozen prices, show/hide), categories, settings.
* **Settings** — pricing mode (both / piece only / dozen only), minimum quantity, delivery fee, free-delivery threshold, WhatsApp / phone / socials / address, about text, site URL, admin password.

## Arabic + English

Every page exists in Arabic (`/`) and English (`/en/...`) with `hreflang` + canonical. The toggle is in the header.
Translations live in `lib/i18n.js` — one object per language, add a key to both and it is available everywhere.

## SEO / AEO

`/robots.txt` explicitly allows GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot, anthropic-ai, PerplexityBot, Google-Extended, Applebot-Extended and CCBot.
`/llms.txt` describes the store for AI assistants. `/sitemap.xml` is generated from the live catalogue.
JSON-LD on every page: `ClothingStore` + `WebSite`, `Product` + `BreadcrumbList` on product pages, `ItemList` on the shop.
All copy is real text in the HTML, never baked into images.

## Before going live (needed from Rofy)

1. **Real products**: name, price per piece and/or per dozen, sizes, colours, at least one photo each.
   The 4 seeded products are placeholders and are flagged **مراجعة السعر** in the admin until the price is confirmed.
2. **Pricing model**: piece, dozen, or both — it is a setting, not code. Same for minimum quantities.
3. **WhatsApp number and phone** for the office (Settings). Currently the developer's number as a placeholder.
4. **Site URL** in Settings (used by canonical links, sitemap and JSON-LD) once the domain exists.
5. **Hosting**: any Node host (Railway, Render, a small VPS, or `node` on a shared cPanel with Node support). The `data/` folder must be writable and persisted — it holds the database and the photos.

Nothing was purchased, registered or deployed: no domain, no hosting account, no paid service is used by this code.

---

صنع بواسطه Abdelrahman Doser — https://abdelrahman-doser.vercel.app
