import { all, one, run } from './db.js';

const cats = [
  { slug: 'women', name_ar: 'نساء', name_en: 'Women', intro_ar: 'هوديز وقطع أساسية بأسعار الجملة، من مقاس S لـ XXL.', intro_en: 'Hoodies and basics at wholesale prices, S to XXL.', image: '/img/products/women-hoodies-6colors.jpg', sort: 1 },
  { slug: 'kids', name_ar: 'أطفال', name_en: 'Kids', intro_ar: 'جينز وهوديز لأولاد وبنات من 4 سنين لـ 16.', intro_en: 'Jeans and hoodies for boys and girls, ages 4 to 16.', image: '/img/products/kids-girls-jeans-flatlay.jpg', sort: 2 },
];

const products = [
  {
    slug: 'girls-jeans-colins', cat: 'kids', name_ar: 'جينز بناتي كولينز', name_en: "Colin's girls jeans",
    desc_ar: 'جينز بناتي من كولينز بقصة مستقيمة مريحة، خامة قطن سميكة شوية ومش بتبهت مع الغسيل. الأربع ألوان متاحة والمقاسات من 6-8 لـ 16 سنة.',
    desc_en: "Colin's girls jeans, straight relaxed fit, mid-weight cotton that holds its colour. Four washes, sizes 6-8 up to 16.",
    details_ar: 'قطن مع نسبة استرتش بسيطة\nقصة مستقيمة\nجيوب أمامية وخلفية\nغسيل 30 درجة',
    details_en: 'Cotton with a little stretch\nStraight fit\nFront and back pockets\nMachine wash 30°',
    price_piece: 320, price_dozen: 3300,
    images: ['/img/products/kids-girls-jeans-flatlay.jpg', '/img/products/kids-girls-jeans-sizes.jpg'],
    colors: [['أسود', 'Black', '#232323'], ['أزرق غامق', 'Dark denim', '#2A4A6B'], ['أزرق فاتح', 'Light denim', '#7FA8CC'], ['رمادي', 'Grey', '#9AA0A6']],
    sizes: ['6-8', '10-12', '14', '16'], featured: 1,
  },
  {
    slug: 'boys-jeans-colins', cat: 'kids', name_ar: 'جينز أولاد كولينز', name_en: "Colin's boys jeans",
    desc_ar: 'جينز أولاد من كولينز بثلاث درجات، بيتحرك مع الطفل ومش بيتقطع من الركبة بسرعة. من 6-8 لـ 16 سنة.',
    desc_en: "Colin's boys jeans in three washes, made to move and to survive the knees. Sizes 6-8 to 16.",
    details_ar: 'قطن ثقيل\nقصة ضيقة شوية من تحت\nسحاب معدني\nغسيل 30 درجة',
    details_en: 'Heavy cotton\nSlightly tapered leg\nMetal zip\nMachine wash 30°',
    price_piece: 340, price_dozen: 3500,
    images: ['/img/products/kids-boys-jeans-models.jpg', '/img/products/colins-jeans-trio.jpg', '/img/products/colins-jeans-box.jpg'],
    colors: [['أزرق', 'Mid blue', '#3C5F8A'], ['رمادي محروق', 'Acid grey', '#8C9099'], ['كحلي غامق', 'Dark navy', '#1E2A44']],
    sizes: ['6-8', '10-12', '14', '16'], featured: 1,
  },
  {
    slug: 'kids-zip-hoodie-ecko', cat: 'kids', name_ar: 'هودي أطفال إيكو زيب', name_en: 'Ecko kids zip hoodie',
    desc_ar: 'هودي بسحاب من إيكو يونليد، كحلي بخط أصفر على الكم، قطن مبطن دافي للشتا. من 4 لـ 12 سنة.',
    desc_en: 'Ecko Unltd zip hoodie, navy with a yellow sleeve stripe, brushed cotton for winter. Ages 4 to 12.',
    details_ar: 'قطن مبطن من الداخل\nسحاب كامل\nكابوشة\nغسيل 30 درجة',
    details_en: 'Brushed cotton inside\nFull zip\nHood\nMachine wash 30°',
    price_piece: 380, price_dozen: 3900,
    images: ['/img/products/kids-ecko-hoodie.jpg'],
    colors: [['كحلي وأصفر', 'Navy / yellow', '#22345C']],
    sizes: ['4', '6', '8', '10', '12'], featured: 0,
  },
  {
    slug: 'women-plain-hoodie', cat: 'women', name_ar: 'هودي نسائي قطن', name_en: "Women's cotton hoodie",
    desc_ar: 'هودي نسائي قطن مبطن بقصة واسعة شوية، بيتلبس تحت الجاكيت وفي البيت. ستة ألوان من S لـ XXL.',
    desc_en: "Women's brushed cotton hoodie, slightly oversized, layers under a coat. Six colours, S to XXL.",
    details_ar: 'قطن مبطن\nقصة أوفرسايز خفيفة\nجيب أمامي\nغسيل 30 درجة',
    details_en: 'Brushed cotton\nSlightly oversized\nFront pocket\nMachine wash 30°',
    price_piece: 300, price_dozen: 2880,
    images: ['/img/products/women-hoodies-6colors.jpg', '/img/products/hoodie-detail.jpg'],
    colors: [['أزرق سماوي', 'Sky blue', '#A8C3DC'], ['زيتي', 'Olive', '#5C6B45'], ['أخضر', 'Green', '#3E5B3C'], ['أسود', 'Black', '#1C1C1E'], ['رمادي', 'Heather grey', '#C9C7C2'], ['نبيتي', 'Burgundy', '#6E2230']],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'], featured: 1,
  },
];

export async function seedIfEmpty() {
  const c = await one('SELECT COUNT(*) c FROM products');
  if (Number(c.c) > 0) return false;
  for (const cat of cats) {
    await run('INSERT INTO categories (slug,name_ar,name_en,intro_ar,intro_en,image,sort) VALUES (?,?,?,?,?,?,?) ON CONFLICT (slug) DO NOTHING',
      [cat.slug, cat.name_ar, cat.name_en, cat.intro_ar, cat.intro_en, cat.image, cat.sort]);
  }
  const rows = await all('SELECT id, slug FROM categories');
  const catId = Object.fromEntries(rows.map((r) => [r.slug, r.id]));
  for (const p of products) {
    const row = await one(`INSERT INTO products (slug,name_ar,name_en,desc_ar,desc_en,details_ar,details_en,cat_id,price_piece,price_dozen,featured,price_review)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1) RETURNING id`,
      [p.slug, p.name_ar, p.name_en, p.desc_ar, p.desc_en, p.details_ar, p.details_en, catId[p.cat], p.price_piece, p.price_dozen, p.featured]);
    const id = Number(row.id);
    for (let i = 0; i < p.images.length; i++) await run('INSERT INTO product_images (product_id,src,sort) VALUES (?,?,?)', [id, p.images[i], i]);
    for (let i = 0; i < p.colors.length; i++) await run('INSERT INTO colors (product_id,name_ar,name_en,hex,sort) VALUES (?,?,?,?,?)', [id, p.colors[i][0], p.colors[i][1], p.colors[i][2], i]);
    for (let i = 0; i < p.sizes.length; i++) await run('INSERT INTO sizes (product_id,label,sort) VALUES (?,?,?)', [id, p.sizes[i], i]);
  }
  return true;
}
