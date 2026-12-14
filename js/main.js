/* Compositing Engine — site behaviour (no dependencies) */
{
  document.documentElement.classList.remove('no-js');

  // Opened from your computer (file://)? Turn clean links like /about into about.html so the menu works offline.
  if (location.protocol === 'file:') {
    const base = location.href.replace(/[^/]*([?#].*)?$/, '');
    document.querySelectorAll('a[href^="/"]').forEach(a => {
      const [path, hash = ''] = a.getAttribute('href').split('#');
      const file = path === '/' ? 'index.html' : path.slice(1).replace(/\/$/, '') + '.html';
      a.href = base + file + (hash ? '#' + hash : '');
    });
  }

  // Header: burger + border on scroll + back-to-top
  const header = document.querySelector('.header');
  const burger = document.querySelector('.burger');
  const toTop = document.querySelector('.to-top');
  burger?.addEventListener('click', () => {
    const open = header.classList.toggle('open');
    burger.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') header?.classList.remove('open'); });
  const onScroll = () => {
    header?.classList.toggle('scrolled', scrollY > 10);
    toTop?.classList.toggle('show', scrollY > 600);
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  toTop?.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));

  // Services dropdown: tap/click toggle, close on outside click or Escape
  const dds = document.querySelectorAll('.has-dd');
  dds.forEach(li => {
    const btn = li.querySelector('.dd-toggle');
    btn?.addEventListener('click', e => {
      e.stopPropagation();
      const open = li.classList.toggle('open');
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  document.addEventListener('click', e => dds.forEach(li => { if (!li.contains(e.target)) { li.classList.remove('open'); li.querySelector('.dd-toggle')?.setAttribute('aria-expanded', 'false'); } }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') dds.forEach(li => li.classList.remove('open')); });

  // Reveal on scroll
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('in'); revealObs.unobserve(en.target); }
    }), { threshold: 0.1 });
    revealEls.forEach(el => revealObs.observe(el));
  } else revealEls.forEach(el => el.classList.add('in'));

  // Endless bands: duplicate once
  document.querySelectorAll('.strip__track,.marquee__track').forEach(t => { t.innerHTML += t.innerHTML; });

  // FAQ: one open at a time
  document.querySelectorAll('.faq').forEach(f => {
    const items = f.querySelectorAll('details');
    items.forEach(d => d.addEventListener('toggle', () => { if (d.open) items.forEach(o => { if (o !== d) o.open = false; }); }));
  });

  // Horizontal sliders (team, testimonials)
  const slider = (track, prev, next, dotsBox) => {
    if (!track) return;
    const items = [...track.children];
    const step = () => items[0].getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0);
    const idx = () => Math.round(track.scrollLeft / step());
    const max = () => Math.max(0, Math.round((track.scrollWidth - track.clientWidth) / step()));
    const go = i => { const m = max(); const n = i < 0 ? m : i > m ? 0 : i; track.scrollTo({ left: n * step(), behavior: 'smooth' }); };
    prev?.addEventListener('click', () => go(idx() - 1));
    next?.addEventListener('click', () => go(idx() + 1));
    track.tabIndex = 0;
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(idx() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(idx() - 1); }
    });
    if (dotsBox) {
      dotsBox.innerHTML = items.map((_, i) => `<button aria-label="Show item ${i + 1}"></button>`).join('');
      const dots = [...dotsBox.children];
      dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
      const mark = () => dots.forEach((d, i) => d.classList.toggle('on', i === idx()));
      track.addEventListener('scroll', () => requestAnimationFrame(mark)); mark();
    }
  };
  document.querySelectorAll('[data-slider]').forEach(root => slider(
    root.querySelector('.team, .q-slider'), root.querySelector('[data-prev]'), root.querySelector('[data-next]'), root.querySelector('.dots')));

  // Portfolio filter
  const bar = document.querySelector('.filters');
  if (bar) {
    const works = document.querySelectorAll('.work');
    bar.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      bar.querySelectorAll('button').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
      works.forEach(w => w.classList.toggle('hide', b.dataset.filter !== 'all' && !w.dataset.cat.split(' ').includes(b.dataset.filter)));
    });
  }

  // Forms: validate, then open the visitor's email app with the message ready
  const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
  document.querySelectorAll('form[data-mail]').forEach(form => {
    const status = form.querySelector('.form-status');
    const to = form.dataset.mail;
    form.addEventListener('submit', e => {
      e.preventDefault();
      let ok = true;
      form.querySelectorAll('[required]').forEach(input => {
        const field = input.closest('.field') || input.parentElement;
        const msg = field.querySelector('.msg');
        const err = !input.value.trim() ? 'Please fill this in.' : (input.type === 'email' && !emailOk(input.value) ? 'Please enter a valid email.' : '');
        field.classList.toggle('err', !!err);
        if (msg) msg.textContent = err;
        if (err) ok = false;
      });
      if (!ok) { form.querySelector('.err input, .err textarea')?.focus(); return; }
      const d = new FormData(form);
      const subject = form.dataset.subject || 'New project enquiry';
      const body = [...d.entries()].map(([k, v]) => `${k[0].toUpperCase() + k.slice(1)}: ${v}`).join('\n');
      const href = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      status.textContent = '';
      const span = document.createElement('span');
      span.textContent = `Your email app should open with this ready to send. If it doesn't, write to ${to}. `;
      const a = document.createElement('a'); a.href = href; a.textContent = 'Open email again →'; a.style.fontWeight = '700'; a.style.color = '#E86734';
      status.append(span, a); status.classList.add('show');
      location.href = href;
    });
    form.querySelectorAll('input,textarea').forEach(i => i.addEventListener('input', () => (i.closest('.field') || i.parentElement).classList.remove('err')));
  });

  // Missing photo → keep the tinted box instead of a broken icon
  document.querySelectorAll('.photo img, .member img, .feature__img img, .story__pic img').forEach(im => {
    const bad = () => { im.style.visibility = 'hidden'; };
    if (im.complete && !im.naturalWidth && im.getAttribute('src')) bad(); else im.addEventListener('error', bad);
  });

  document.querySelectorAll('[data-year]').forEach(el => { el.textContent = new Date().getFullYear(); });
}
