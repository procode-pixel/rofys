(() => {
  const LANG = window.__LANG__ || 'ar';
  const SHOP = window.__SHOP__ || { fee: 0, freeOver: 0, mode: 'both', minPieces: 1, minDozens: 1 };
  const KEY = 'rofy_cart';
  const money = (n) => {
    const v = Number(n || 0);
    const s = v % 1 === 0 ? v.toLocaleString('en-US') : v.toLocaleString('en-US', { minimumFractionDigits: 2 });
    return LANG === 'en' ? `EGP ${s}` : `${s} ج.م`;
  };
  const L = {
    added: LANG === 'en' ? 'Added to cart' : 'اتضاف للسلة',
    removed: LANG === 'en' ? 'Removed' : 'اتشال',
    empty: LANG === 'en' ? 'Your cart is empty' : 'السلة فاضية',
    minPieces: LANG === 'en' ? 'Minimum order: %n pieces' : 'أقل كمية للطلب: %n قطعة',
    minDozens: LANG === 'en' ? 'Minimum order: %n dozen' : 'أقل كمية للطلب: %n دستة',
    fill: LANG === 'en' ? 'Please fill in the required fields.' : 'من فضلك اكملي الحقول المطلوبة.',
    phone: LANG === 'en' ? 'The mobile number must be 11 digits and start with 01.' : 'رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 01.',
    fail: LANG === 'en' ? 'Something went wrong. Try again.' : 'حصلت مشكلة، جربي تاني.',
    sending: LANG === 'en' ? 'Sending…' : 'بنبعت…',
    piece: LANG === 'en' ? 'piece' : 'قطعة',
    dozen: LANG === 'en' ? 'dozen' : 'دستة',
  };
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };
  const write = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} paintCount(); };
  const count = () => read().reduce((a, i) => a + i.qty, 0);
  const subtotal = () => read().reduce((a, i) => a + i.price * i.qty, 0);
  const feeFor = (sub) => (SHOP.freeOver > 0 && sub >= SHOP.freeOver ? 0 : Number(SHOP.fee || 0));

  function paintCount() {
    document.querySelectorAll('[data-cart-count]').forEach(el => {
      const c = count();
      el.textContent = c;
      el.dataset.zero = c === 0 ? '1' : '0';
    });
  }
  function toast(msg) {
    let el = document.querySelector('.toast');
    if (!el) { el = document.createElement('div'); el.className = 'toast'; document.body.appendChild(el); }
    el.textContent = msg;
    requestAnimationFrame(() => el.classList.add('show'));
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2400);
  }
  const nameOf = (i) => (LANG === 'en' ? (i.name_en || i.name_ar) : i.name_ar);

  // ---------- product page ----------
  const form = document.getElementById('add-form');
  if (form) {
    let color = form.querySelector('.swatch')?.dataset || {};
    let size = form.querySelector('.size')?.dataset.size || '';
    let unit = SHOP.mode === 'dozen' ? 'dozen' : 'piece';
    const priceBox = document.querySelector('.pdp-price');
    let price = Number(priceBox?.querySelector('.ps.on')?.dataset.price || priceBox?.querySelector('.price-big')?.textContent.replace(/[^\d.]/g, '') || 0);
    const qtyInput = form.querySelector('#qty');
    const lineTotal = form.querySelector('[data-line-total]');
    const unitLabel = form.querySelector('[data-unit-label]');

    const refresh = () => {
      const q = Math.max(1, parseInt(qtyInput.value || '1', 10));
      if (lineTotal) lineTotal.textContent = money(price * q);
      if (unitLabel) unitLabel.textContent = unit === 'dozen' ? L.dozen : (LANG === 'en' ? 'pieces' : 'قطعة');
      const wa = document.getElementById('wa-order');
      if (wa) {
        const lines = LANG === 'en'
          ? [`Hello Rofy, I want to order:`, `• ${nameOf(form.dataset)} — ${color.color || ''} — size ${size} — ${q} ${unit === 'dozen' ? 'dozen' : 'piece(s)'}`, `Price: ${money(price * q)}`, location.href]
          : [`السلام عليكم، عايزة أطلب:`, `• ${form.dataset.nameAr} — ${color.color || ''} — مقاس ${size} — ${q} ${unit === 'dozen' ? 'دستة' : 'قطعة'}`, `السعر: ${money(price * q)}`, location.href];
        wa.href = `https://wa.me/${(window.__WA__ || '').startsWith('0') ? '2' + window.__WA__ : window.__WA__}?text=${encodeURIComponent(lines.join('\n'))}`;
      }
    };
    form.querySelectorAll('.swatch').forEach(b => b.addEventListener('click', () => {
      form.querySelectorAll('.swatch').forEach(x => x.classList.remove('on'));
      b.classList.add('on'); color = b.dataset;
      const lbl = form.querySelector('[data-color-label]'); if (lbl) lbl.textContent = b.dataset.color;
    }));
    form.querySelectorAll('.size').forEach(b => b.addEventListener('click', () => {
      form.querySelectorAll('.size').forEach(x => x.classList.remove('on'));
      b.classList.add('on'); size = b.dataset.size;
      const lbl = form.querySelector('[data-size-label]'); if (lbl) lbl.textContent = size;
    }));
    document.querySelectorAll('.pdp-price .ps').forEach(b => b.addEventListener('click', () => {
      document.querySelectorAll('.pdp-price .ps').forEach(x => x.classList.remove('on'));
      b.classList.add('on'); unit = b.dataset.unit; price = Number(b.dataset.price); refresh();
    }));
    form.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', () => {
      qtyInput.value = Math.max(1, Math.min(999, (parseInt(qtyInput.value || '1', 10)) + Number(b.dataset.step)));
      refresh();
    }));
    qtyInput.addEventListener('input', refresh);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const q = Math.max(1, parseInt(qtyInput.value || '1', 10));
      const cart = read();
      const sig = `${form.dataset.id}|${color.colorAr || ''}|${size}|${unit}`;
      const found = cart.find(i => i.sig === sig);
      if (found) found.qty += q;
      else cart.push({
        sig, productId: Number(form.dataset.id), slug: form.dataset.slug,
        name_ar: form.dataset.nameAr, name_en: form.dataset.nameEn,
        color_ar: color.colorAr || '', color_en: color.colorEn || '', color: color.color || '',
        size, unit, price, qty: q, img: form.dataset.img,
      });
      write(cart); toast(L.added); refresh();
    });
    form.querySelectorAll('[data-img]').forEach(b => b.addEventListener('click', () => {
      const main = document.getElementById('main-img');
      if (main) main.src = b.dataset.img;
      form.querySelectorAll('[data-img]').forEach(x => x.classList.remove('on'));
      b.classList.add('on');
    }));
    refresh();
  }

  // ---------- shop size filter ----------
  document.querySelectorAll('[data-size-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      const on = btn.classList.toggle('on');
      document.querySelectorAll('[data-size-filter]').forEach(b => { if (b !== btn) b.classList.remove('on'); });
      const want = on ? btn.dataset.sizeFilter : '';
      document.querySelectorAll('#product-grid .card').forEach(card => {
        card.style.display = !want || (card.dataset.sizes || '').split('|').includes(want) ? '' : 'none';
      });
    });
  });

  // ---------- cart page ----------
  const cartRoot = document.getElementById('cart-root');
  if (cartRoot) {
    const list = document.getElementById('cart-list');
    const empty = document.getElementById('cart-empty');
    const main = document.getElementById('cart-main');
    const sum = document.getElementById('cart-sum');
    const render = () => {
      const cart = read();
      const has = cart.length > 0;
      empty.hidden = has; main.hidden = !has; sum.hidden = !has;
      list.innerHTML = cart.map((i, idx) => `
        <li class="cart-item">
          <img src="${i.img || ''}" alt="">
          <div>
            <div class="ci-name">${nameOf(i)}</div>
            <div class="ci-meta">${[i.color, i.size ? (LANG === 'en' ? 'size ' : 'مقاس ') + i.size : ''].filter(Boolean).join(' · ')}</div>
            <div class="ci-price">${money(i.price)} / ${i.unit === 'dozen' ? L.dozen : L.piece}</div>
          </div>
          <div class="ci-actions">
            <div class="stepper">
              <button type="button" data-cart-step="-1" data-i="${idx}">−</button>
              <input type="number" value="${i.qty}" min="1" max="999" data-cart-qty data-i="${idx}">
              <button type="button" data-cart-step="1" data-i="${idx}">+</button>
            </div>
            <button class="ci-remove" type="button" data-cart-del="${idx}">${LANG === 'en' ? 'Remove' : 'شيل'}</button>
          </div>
        </li>`).join('');
      const sub = subtotal(); const fee = feeFor(sub);
      cartRoot.querySelectorAll('[data-subtotal]').forEach(e => e.textContent = money(sub));
      cartRoot.querySelectorAll('[data-fee]').forEach(e => e.textContent = fee ? money(fee) : (LANG === 'en' ? 'Free' : 'مجاني'));
      cartRoot.querySelectorAll('[data-total]').forEach(e => e.textContent = money(sub + fee));
      const note = cartRoot.querySelector('[data-min-note]');
      const pieces = cart.filter(i => i.unit !== 'dozen').reduce((a, i) => a + i.qty, 0);
      const dozens = cart.filter(i => i.unit === 'dozen').reduce((a, i) => a + i.qty, 0);
      let msg = '';
      if (SHOP.minPieces > 1 && pieces > 0 && pieces < SHOP.minPieces) msg = L.minPieces.replace('%n', SHOP.minPieces);
      else if (SHOP.minDozens > 1 && dozens > 0 && dozens < SHOP.minDozens) msg = L.minDozens.replace('%n', SHOP.minDozens);
      if (note) { note.hidden = !msg; note.textContent = msg; }
      const go = document.getElementById('to-checkout');
      if (go) { go.style.pointerEvents = msg ? 'none' : ''; go.style.opacity = msg ? '.5' : ''; }
    };
    cartRoot.addEventListener('click', (e) => {
      const step = e.target.closest('[data-cart-step]');
      const del = e.target.closest('[data-cart-del]');
      if (step) {
        const cart = read(); const i = Number(step.dataset.i);
        cart[i].qty = Math.max(1, Math.min(999, cart[i].qty + Number(step.dataset.cartStep)));
        write(cart); render();
      }
      if (del) {
        const cart = read(); cart.splice(Number(del.dataset.cartDel), 1);
        write(cart); render(); toast(L.removed);
      }
    });
    cartRoot.addEventListener('change', (e) => {
      const q = e.target.closest('[data-cart-qty]');
      if (!q) return;
      const cart = read(); const i = Number(q.dataset.i);
      cart[i].qty = Math.max(1, Math.min(999, parseInt(q.value || '1', 10)));
      write(cart); render();
    });
    render();
  }

  // ---------- checkout ----------
  const coForm = document.getElementById('checkout-form');
  if (coForm) {
    const sumList = document.getElementById('sum-list');
    const renderSum = () => {
      const cart = read();
      if (sumList) sumList.innerHTML = cart.map(i => `<li><span>${nameOf(i)}${i.color ? ' — ' + i.color : ''}${i.size ? ' — ' + i.size : ''} × ${i.qty}</span><span>${money(i.price * i.qty)}</span></li>`).join('');
      const sub = subtotal(); const fee = feeFor(sub);
      document.querySelectorAll('[data-subtotal]').forEach(e => e.textContent = money(sub));
      document.querySelectorAll('[data-fee]').forEach(e => e.textContent = fee ? money(fee) : (LANG === 'en' ? 'Free' : 'مجاني'));
      document.querySelectorAll('[data-total]').forEach(e => e.textContent = money(sub + fee));
    };
    renderSum();
    const err = document.getElementById('form-err');
    const btn = document.getElementById('place-order');
    coForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = new FormData(coForm);
      const cart = read();
      const fail = (m) => { err.hidden = false; err.textContent = m; err.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
      err.hidden = true;
      if (!cart.length) return fail(L.empty);
      const name = String(f.get('name') || '').trim();
      const phone = String(f.get('phone') || '').replace(/\D/g, '');
      const gov = String(f.get('gov') || '');
      const address = String(f.get('address') || '').trim();
      if (!name || !gov || !address) return fail(L.fill);
      if (!/^01[0-9]{9}$/.test(phone)) return fail(L.phone);
      btn.disabled = true; const label = btn.textContent; btn.textContent = L.sending;
      try {
        const r = await fetch('/api/orders', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name, phone, gov, area: f.get('area') || '', address, notes: f.get('notes') || '',
            items: cart.map(i => ({ productId: i.productId, color_ar: i.color_ar, color_en: i.color_en, size: i.size, unit: i.unit, qty: i.qty })),
          }),
        });
        const j = await r.json();
        if (!j.ok) throw new Error(j.error || L.fail);
        location.href = j.redirect;
      } catch (ex) {
        btn.disabled = false; btn.textContent = label;
        fail(ex.message || L.fail);
      }
    });
  }

  paintCount();
  window.addEventListener('storage', paintCount);
})();
