(() => {
  const toast = (msg, bad) => {
    let el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = msg;
    el.style.background = bad ? '#B3261E' : '';
    requestAnimationFrame(() => el.classList.add('show'));
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2600);
  };
  const post = async (url, body) => {
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    return r.json();
  };
  const resize = (file, max = 1200) => new Promise((res, rej) => {
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale); c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.86));
    };
    img.onerror = rej; img.src = url;
  });
  const upload = async (file) => {
    const dataUrl = await resize(file);
    const j = await post('/api/admin/upload', { dataUrl });
    if (!j.ok) throw new Error(j.error || 'upload failed');
    return j.src;
  };

  // ---------- order status ----------
  document.querySelectorAll('[data-status-select]').forEach(sel => {
    sel.addEventListener('change', async () => {
      const code = sel.closest('.order-row').dataset.code;
      const j = await post('/api/admin/order-status', { code, status: sel.value });
      if (j.ok) { toast('اتحدثت الحالة'); sel.closest('.order-row').querySelector('.o-status').textContent = sel.options[sel.selectedIndex].text; }
      else toast('مش اتحفظت', true);
    });
  });

  // ---------- delete product ----------
  document.querySelectorAll('[data-del-product]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('متأكدة من حذف المنتج؟')) return;
    const j = await post('/api/admin/delete-product', { id: b.dataset.delProduct });
    if (j.ok) { b.closest('tr').remove(); toast('اتحذف'); } else toast('مش اتحذف', true);
  }));

  // ---------- product form ----------
  const pf = document.getElementById('product-form');
  if (pf) {
    const grid = document.getElementById('img-grid');
    const input = document.getElementById('img-input');
    input?.addEventListener('change', async () => {
      for (const f of input.files) {
        try {
          const src = await upload(f);
          const div = document.createElement('div');
          div.className = 'img-item'; div.dataset.src = src;
          div.innerHTML = `<img src="${src}" alt=""><button type="button" data-remove-img>×</button>`;
          grid.insertBefore(div, grid.querySelector('.img-add'));
        } catch (e) { toast('الصورة مش اترفعت', true); }
      }
      input.value = '';
    });
    grid?.addEventListener('click', (e) => {
      if (e.target.closest('[data-remove-img]')) e.target.closest('.img-item').remove();
    });

    const colorsWrap = document.getElementById('colors-wrap');
    document.getElementById('add-color')?.addEventListener('click', () => {
      const tpl = document.getElementById('color-row');
      colorsWrap.appendChild(tpl.content.cloneNode(true));
    });
    colorsWrap?.addEventListener('click', (e) => {
      if (e.target.closest('[data-del-color]')) e.target.closest('.color-row').remove();
    });

    pf.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(pf);
      const colors = [...pf.querySelectorAll('.color-row')].map(r => ({
        hex: r.querySelector('.color-hex').value, name_ar: r.querySelector('.c-ar').value.trim(), name_en: r.querySelector('.c-en').value.trim(),
      })).filter(c => c.name_ar);
      const images = [...pf.querySelectorAll('.img-item')].map(d => d.dataset.src);
      const body = {
        id: pf.dataset.id || null,
        name_ar: f.get('name_ar'), name_en: f.get('name_en'), slug: f.get('slug'),
        cat_id: f.get('cat_id'), desc_ar: f.get('desc_ar'), details_ar: f.get('details_ar'),
        price_piece: f.get('price_piece'), price_dozen: f.get('price_dozen'), min_qty: f.get('min_qty'),
        price_review: f.get('price_review') === '1',
        featured: f.get('featured') === 'on', active: f.get('active') === 'on',
        sizes: String(f.get('sizes') || '').split(',').map(s => s.trim()).filter(Boolean),
        colors, images,
      };
      const btn = pf.querySelector('button[type=submit]');
      btn.disabled = true;
      const j = await post('/api/admin/product', body);
      btn.disabled = false;
      if (j.ok) { toast('اتحفظ ✓'); setTimeout(() => location.href = '/admin/products', 700); }
      else toast(j.error || 'مش اتحفظ', true);
    });
  }

  // ---------- categories ----------
  document.querySelectorAll('[data-cat-form]').forEach(form => {
    const file = form.querySelector('[data-cat-image]');
    file?.addEventListener('change', async () => {
      try {
        const src = await upload(file.files[0]);
        form.dataset.image = src;
        form.querySelector('.img-pick img').src = src;
      } catch { toast('الصورة مش اترفعت', true); }
    });
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(form);
      const body = {
        id: form.dataset.id || null, name_ar: f.get('name_ar'), name_en: f.get('name_en'), slug: f.get('slug'),
        intro_ar: f.get('intro_ar'), sort: f.get('sort'), active: f.get('active') !== '0',
        image: form.dataset.image || form.querySelector('.img-pick img')?.getAttribute('src') || '',
      };
      const j = await post('/api/admin/category', body);
      if (j.ok) { toast('اتحفظ ✓'); if (!form.dataset.id) location.reload(); }
      else toast(j.error || 'مش اتحفظ', true);
    });
    form.querySelector('[data-del-cat]')?.addEventListener('click', async () => {
      if (!confirm('حذف القسم؟')) return;
      const j = await post('/api/admin/delete-category', { id: form.dataset.id });
      if (j.ok) form.remove(); else toast(j.error || 'مش اتحذف', true);
    });
  });

  // ---------- settings ----------
  const sf = document.getElementById('settings-form');
  sf?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(sf);
    const body = Object.fromEntries([...f.entries()].filter(([k, v]) => v !== '' || k === 'whatsapp'));
    const j = await post('/api/admin/settings', body);
    const saved = sf.querySelector('[data-saved]');
    if (j.ok) { saved.hidden = false; setTimeout(() => saved.hidden = true, 2500); toast('اتحفظ ✓'); }
    else toast(j.error || 'مش اتحفظ', true);
  });
})();
