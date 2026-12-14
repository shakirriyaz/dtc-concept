(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // mobile menu
  const btn = $('.menu-btn'), nav = $('.nav');
  const setMenu = open => {
    nav.classList.toggle('open', open);
    document.documentElement.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', open);
    btn.textContent = open ? 'Close' : 'Menu';
  };
  btn.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); btn.focus(); } });

  // header: clear over the opening photo, solid once the page moves
  const head = $('.site-header');
  const solid = () => head.classList.toggle('solid', scrollY > 24);
  solid(); addEventListener('scroll', solid, { passive: true });

  // project filters
  const filters = $$('[data-filter]');
  filters.forEach(f => f.addEventListener('click', () => {
    filters.forEach(o => o.setAttribute('aria-pressed', o === f));
    let n = 0;
    $$('[data-type]').forEach(el => {
      el.hidden = f.dataset.filter !== 'all' && !el.dataset.type.includes(f.dataset.filter);
      if (!el.hidden && el.matches('tr')) n++;
    });
    $('#filter-status').textContent = `${n} projects shown`;
  }));

  // reveal on scroll
  const items = $$('.reveal');
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    items.forEach((el, i) => { el.style.setProperty('--d', `${(i % 4) * 90}ms`); io.observe(el); });
  } else items.forEach(el => el.classList.add('in'));

  // phone action bar hides while the full-screen home sections are in view
  const bar = $('.mbar'), heroes = $$('.hero,.story');
  if (bar && heroes.length && 'IntersectionObserver' in window) {
    const seen = new Set();
    const watch = new IntersectionObserver(es => {
      es.forEach(e => e.isIntersecting ? seen.add(e.target) : seen.delete(e.target));
      bar.classList.toggle('off', seen.size > 0);
    });
    heroes.forEach(h => watch.observe(h));
  }

  // hero video: plays clips in turn, quietly; skipped for reduced motion or data saver; can be paused
  const clip = $('.hero-video'), toggle = $('.video-toggle');
  if (clip) {
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
    let list = clip.dataset.clips.split(',');
    if (innerWidth < 700) list = list.slice(0, 1); // phones: one clip, less data
    let n = 0, wanted = true;
    const load = () => { clip.src = list[n % list.length]; clip.loop = list.length === 1; clip.play().catch(() => { toggle.hidden = true; }); };
    if (calm) { toggle.hidden = true; clip.remove(); }
    else {
      clip.addEventListener('playing', () => clip.classList.add('ready'));
      clip.addEventListener('ended', () => {
        clip.classList.remove('ready');
        setTimeout(() => { n++; load(); }, 700);
      });
      load();
      toggle.addEventListener('click', () => {
        wanted = clip.paused;
        wanted ? clip.play() : clip.pause();
        toggle.setAttribute('aria-pressed', !wanted);
        toggle.textContent = wanted ? 'Pause video' : 'Play video';
      });
      new IntersectionObserver(([e]) => { if (!e.isIntersecting) clip.pause(); else if (wanted) clip.play().catch(() => {}); }).observe(clip);
    }
  }

  $$('[data-print]').forEach(b => b.addEventListener('click', () => print()));

  // contact form: validates, then opens a prepared email
  const form = $('#quote');
  if (form) {
    const check = field => {
      const msg = $(`#${field.id}-error`);
      let text = '';
      if (field.required && !field.value.trim()) text = 'Please fill in this field.';
      else if (field.type === 'email' && field.value && !field.validity.valid) text = 'Enter an email address like name@company.com.';
      if (msg) msg.textContent = text;
      field.setAttribute('aria-invalid', !!text);
      return !text;
    };
    const fields = $$('input,select,textarea', form);
    fields.forEach(f => f.addEventListener('input', () => { if (f.getAttribute('aria-invalid') === 'true') check(f); }));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const bad = fields.filter(f => !check(f));
      if (bad.length) { bad[0].focus(); return; }
      const v = Object.fromEntries(new FormData(form));
      const body = `Name: ${v.name}\nCompany or agency: ${v.company || '-'}\nPhone: ${v.phone}\nEmail: ${v.email}\n\n${v.message}`;
      location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent('Website request: ' + v.type)}&body=${encodeURIComponent(body)}`;
      $('#form-status').textContent = 'Your email app should open with the message ready. Press send there, or call us instead.';
    });
  }
})();
