/* Spanish 2 commands guide — loader, hero, navigation, reveals, pronoun demo */
(function () {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* ---------- Loader ---------- */
  const loader = $('#loader');
  const title = $('#loaderTitle');
  let loaderDone = false;
  function finishLoader() {
    if (loaderDone) return;
    loaderDone = true;
    loader.classList.add('is-done');
    document.body.classList.remove('is-loading');
    try { sessionStorage.setItem('s2cmd_seenLoader', '1'); } catch (e) {}
    startHero();
    setTimeout(() => loader.remove(), 700);
  }
  (function initLoader() {
    // Split the title into characters that resolve one by one
    const text = title.textContent;
    title.textContent = '';
    let i = 0;
    for (const ch of text) {
      const s = document.createElement('span');
      s.className = 'ch';
      s.textContent = ch === ' ' ? '\u00a0' : ch;
      s.style.animationDelay = (0.15 + i * 0.028) + 's';
      title.appendChild(s);
      i++;
    }
    let seen = false;
    try { seen = sessionStorage.getItem('s2cmd_seenLoader') === '1'; } catch (e) {}
    loader.addEventListener('click', finishLoader);
    window.addEventListener('keydown', function k(e) { if (!loaderDone && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) finishLoader(); }, { once: true });
    if (reduce || seen) { setTimeout(finishLoader, reduce ? 50 : 350); }
    else setTimeout(finishLoader, 2200);
  })();

  /* ---------- Progress bar + topbar ---------- */
  const bar = $('#progressBar');
  const topbar = $('#topbar');
  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const h = document.documentElement.scrollHeight - innerHeight;
      const p = h > 0 ? Math.min(1, scrollY / h) : 0;
      bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
      topbar.classList.toggle('is-scrolled', scrollY > 8);
      ticking = false;
    });
  }
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------- TOC: active section + mobile toggle ---------- */
  const tocLinks = $$('.toc a');
  const sections = tocLinks.map(a => $(a.getAttribute('href')));
  const tocObserver = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) {
        const id = '#' + en.target.id;
        tocLinks.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === id));
      }
    });
  }, { rootMargin: '-35% 0px -60% 0px' });
  sections.forEach(s => s && tocObserver.observe(s));

  const toc = $('#toc'), tocBtn = $('#tocToggle');
  tocBtn.addEventListener('click', () => {
    const open = !toc.classList.contains('is-open');
    toc.classList.toggle('is-open', open);
    tocBtn.setAttribute('aria-expanded', String(open));
  });
  tocLinks.forEach(a => a.addEventListener('click', () => { toc.classList.remove('is-open'); tocBtn.setAttribute('aria-expanded', 'false'); }));
  document.addEventListener('click', e => {
    if (toc.classList.contains('is-open') && !toc.contains(e.target) && e.target !== tocBtn) { toc.classList.remove('is-open'); tocBtn.setAttribute('aria-expanded', 'false'); }
  });

  /* ---------- Scroll reveals (staggered per group) ---------- */
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const el = en.target;
      const sibs = $$('.reveal:not(.is-in)', el.parentElement).filter(s => s.getBoundingClientRect().top < innerHeight);
      const idx = Math.max(0, sibs.indexOf(el));
      el.style.transitionDelay = Math.min(idx * 70, 280) + 'ms';
      el.classList.add('is-in');
      revealObserver.unobserve(el);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
  $$('.reveal').forEach(el => revealObserver.observe(el));

  /* ---------- Hero: floating command words ---------- */
  const WORDS = ['¡Habla!', '¡Ven!', '¡Siéntese!', '¡No corras!', '¡Di la verdad!', '¡Escuchen!', '¡Haz la tarea!', '¡No toques!', '¡Pon la mesa!', '¡Levántense!', '¡Sal!', '¡Repita!', '¡No vayas!', '¡Sé bueno!', '¡Cómpralo!', '¡Dímelo!', '¡Tenga cuidado!', '¡Corre!'];
  const field = $('#heroField');
  let floaters = [], mouse = { x: -9999, y: -9999 }, heroVisible = true, heroRAF = 0, heroStarted = false;
  function buildFloaters() {
    field.innerHTML = '';
    floaters = [];
    const w = field.clientWidth, h = field.clientHeight;
    const count = innerWidth < 720 ? 9 : WORDS.length;
    for (let i = 0; i < count; i++) {
      const el = document.createElement('span');
      el.className = 'float-word' + (i % 5 === 0 ? ' is-accent' : '') + (i % 7 === 3 ? ' is-big' : '');
      el.textContent = WORDS[i];
      field.appendChild(el);
      // Spread around, favoring the right side so the title stays readable
      const bx = (0.25 + Math.random() * 0.72) * w;
      const by = (0.06 + ((i * 0.618) % 1) * 0.88) * h;
      floaters.push({ el, bx, by, x: bx, y: by, ox: 0, oy: 0, vx: 0, vy: 0, ph: Math.random() * 6.28, sp: 0.00012 + Math.random() * 0.00018, amp: 10 + Math.random() * 22 });
    }
  }
  function heroTick(t) {
    heroRAF = requestAnimationFrame(heroTick);
    if (!heroVisible) return;
    const rect = field.getBoundingClientRect();
    const mx = mouse.x - rect.left, my = mouse.y - rect.top;
    for (const f of floaters) {
      const tx = f.bx + Math.sin(t * f.sp + f.ph) * f.amp * 1.6;
      const ty = f.by + Math.cos(t * f.sp * 1.3 + f.ph) * f.amp;
      // Gentle repulsion from the cursor
      const dx = tx + f.ox - mx, dy = ty + f.oy - my;
      const d2 = dx * dx + dy * dy;
      if (d2 < 22000) {
        const d = Math.sqrt(d2) || 1, force = (1 - d / 148) * 1.6;
        f.vx += (dx / d) * force; f.vy += (dy / d) * force;
      }
      f.vx += -f.ox * 0.02; f.vy += -f.oy * 0.02;
      f.vx *= 0.88; f.vy *= 0.88;
      f.ox += f.vx; f.oy += f.vy;
      f.el.style.transform = 'translate3d(' + (tx + f.ox).toFixed(1) + 'px,' + (ty + f.oy).toFixed(1) + 'px,0)';
    }
  }
  function startHero() {
    if (heroStarted) return;
    heroStarted = true;
    buildFloaters();
    if (reduce) {
      floaters.forEach(f => { f.el.style.transform = 'translate3d(' + f.bx + 'px,' + f.by + 'px,0)'; });
    } else {
      heroRAF = requestAnimationFrame(heroTick);
      addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; }, { passive: true });
    }
    new IntersectionObserver(en => { heroVisible = en[0].isIntersecting; }).observe($('#hero'));
    startKinetic();
  }
  let resizeT;
  addEventListener('resize', () => { clearTimeout(resizeT); resizeT = setTimeout(() => { if (heroStarted) { buildFloaters(); if (reduce) floaters.forEach(f => { f.el.style.transform = 'translate3d(' + f.bx + 'px,' + f.by + 'px,0)'; }); } }, 200); });

  /* ---------- Hero: kinetic verb cycle ---------- */
  const CYCLE = [
    ['hablar', [['habla', 'tú · affirmative'], ['no hables', 'tú · negative'], ['hable', 'usted · affirmative'], ['no hablen', 'ustedes · negative']]],
    ['venir', [['ven', 'tú · irregular'], ['no vengas', 'tú · negative'], ['venga', 'usted · affirmative'], ['vengan', 'ustedes · affirmative']]],
    ['sentarse', [['siéntate', 'tú · with pronoun'], ['no te sientes', 'tú · negative'], ['siéntese', 'usted · affirmative'], ['siéntense', 'ustedes · affirmative']]],
    ['decir', [['di', 'tú · irregular'], ['dímelo', 'tú · two pronouns'], ['no me lo digas', 'tú · negative'], ['dígamelo', 'usted · two pronouns']]]
  ];
  function startKinetic() {
    const inf = $('#kinInf'), tag = $('#kinTag');
    let form = $('#kinForm');
    let vi = 0, fi = 0;
    if (reduce) return;
    setInterval(() => {
      if (!heroVisible || document.hidden) return;
      fi++;
      if (fi >= CYCLE[vi][1].length) { fi = 0; vi = (vi + 1) % CYCLE.length; inf.textContent = CYCLE[vi][0]; }
      const [txt, label] = CYCLE[vi][1][fi];
      const old = form;
      old.classList.remove('in'); old.classList.add('out');
      const nf = document.createElement('span');
      nf.className = 'kinetic__form in';
      nf.textContent = txt;
      old.parentNode.appendChild(nf);
      form = nf;
      tag.textContent = label;
      setTimeout(() => old.remove(), 400);
    }, 1900);
  }

  /* ---------- Flip cards ---------- */
  $$('#flipGrid .flip').forEach(b => b.addEventListener('click', () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true')));

  /* ---------- Pronoun demo ---------- */
  // syl: syllables of the bare command, s: index of stressed syllable, acc: that syllable with a written accent
  const VERBS = [
    { id: 'compra', label: 'compra (tú, comprar)', syl: ['com', 'pra'], s: 0, acc: 'cóm', neg: 'compres', en: 'Buy', prep: 'for', person: 'tú' },
    { id: 'di', label: 'di (tú, decir)', syl: ['di'], s: 0, acc: 'dí', neg: 'digas', en: 'Tell', prep: 'to', person: 'tú', bare: true },
    { id: 'da', label: 'da (tú, dar)', syl: ['da'], s: 0, acc: 'dá', neg: 'des', en: 'Give', prep: 'to', person: 'tú', bare: true },
    { id: 'pon', label: 'pon (tú, poner)', syl: ['pon'], s: 0, acc: 'pón', neg: 'pongas', en: 'Put', prep: 'on', person: 'tú' },
    { id: 'escribe', label: 'escribe (tú, escribir)', syl: ['es', 'cri', 'be'], s: 1, acc: 'crí', neg: 'escribas', en: 'Write', prep: 'to', person: 'tú', bare: true },
    { id: 'explica', label: 'explica (tú, explicar)', syl: ['ex', 'pli', 'ca'], s: 1, acc: 'plí', neg: 'expliques', en: 'Explain', prep: 'to', person: 'tú' },
    { id: 'compre', label: 'compre (usted, comprar)', syl: ['com', 'pre'], s: 0, acc: 'cóm', neg: 'compre', en: 'Buy', prep: 'for', person: 'usted' },
    { id: 'traigan', label: 'traigan (ustedes, traer)', syl: ['trai', 'gan'], s: 0, acc: 'trái', neg: 'traigan', en: 'Bring', prep: 'to', person: 'ustedes', bare: true }
  ];
  const IO = [{ v: '', en: '' }, { v: 'me', en: 'me' }, { v: 'le', en: 'him/her' }, { v: 'nos', en: 'us' }, { v: 'les', en: 'them' }];
  const DO = [{ v: '', en: '' }, { v: 'lo', en: 'it' }, { v: 'la', en: 'it (fem.)' }, { v: 'los', en: 'them' }, { v: 'las', en: 'them (fem.)' }];
  const demo = { verb: VERBS[0], io: 1, dobj: 1, neg: false };
  const vSel = $('#demoVerb');
  VERBS.forEach((v, i) => { const o = document.createElement('option'); o.value = i; o.textContent = v.label; vSel.appendChild(o); });
  vSel.addEventListener('change', () => { demo.verb = VERBS[+vSel.value]; renderDemo(true); });
  function pills(container, list, key) {
    list.forEach((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.v || 'none';
      b.setAttribute('aria-pressed', String(demo[key] === i));
      b.addEventListener('click', () => {
        demo[key] = i;
        $$('button', container).forEach((x, j) => x.setAttribute('aria-pressed', String(j === i)));
        renderDemo(true);
      });
      container.appendChild(b);
    });
  }
  pills($('#demoIO'), IO, 'io');
  pills($('#demoDO'), DO, 'dobj');
  $$('#pronounDemo .seg button').forEach(b => b.addEventListener('click', () => {
    demo.neg = b.dataset.polarity === 'neg';
    $$('#pronounDemo .seg button').forEach(x => x.setAttribute('aria-checked', String(x === b)));
    renderDemo(true);
  }));
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function renderDemo() {
    const v = demo.verb;
    let io = IO[demo.io].v;
    const dobj = DO[demo.dobj].v;
    let seNote = '';
    if (dobj && (io === 'le' || io === 'les')) { io = 'se'; seNote = ' <em>Le/les</em> becomes <em>se</em> before lo/la/los/las.'; }
    const prons = [io, dobj].filter(Boolean);
    const word = $('#demoWord'), syll = $('#demoSyll'), why = $('#demoWhy'), gloss = $('#demoGloss');
    // English gloss
    const ioEn = IO[demo.io].en, doEn = DO[demo.dobj].en;
    let en = v.en;
    if (doEn) en += ' ' + doEn.replace(' (fem.)', '');
    if (ioEn) en += (doEn || !v.bare ? ' ' + v.prep + ' ' : ' ') + ioEn;
    if (!doEn && !ioEn) en += '!';
    gloss.textContent = (demo.neg ? 'Don’t ' + en.charAt(0).toLowerCase() + en.slice(1) : en).replace(/!$/, '') + (v.person === 'tú' ? '' : '  (' + v.person + ')');

    if (demo.neg) {
      word.innerHTML = 'No ' + prons.map(p => '<span class="pr">' + p + '</span> ').join('') + esc(v.neg);
      syll.innerHTML = '';
      why.innerHTML = prons.length
        ? 'Negative command: the pronouns move in front of the verb as separate words. No accent needed.' + seNote
        : 'Negative command: no + subjunctive. Pick a pronoun to see where it goes.';
      return;
    }
    const sylls = v.syl.slice().concat(prons);
    const fromEnd = sylls.length - v.s;
    const needs = fromEnd >= 3;
    const parts = v.syl.map((sy, i) => i === v.s && needs ? accentHTML(sy, v.acc) : esc(sy));
    word.innerHTML = '¡' + capFirst(parts.join('')) + prons.map(p => '<span class="pr">' + p + '</span>').join('') + '!';
    syll.innerHTML = sylls.map((sy, i) => '<span' + (i === v.s ? ' class="st"' : '') + '>' + esc(i === v.s && needs ? v.acc : sy) + '</span>').join('');
    if (!prons.length) why.innerHTML = 'The stress falls on <b>' + v.syl[v.s] + '</b>. Add a pronoun and count syllables from the end.';
    else if (needs) why.innerHTML = 'The stress is now <b>' + ordinal(fromEnd) + ' from the end</b>, so it needs a written accent to stay put.' + seNote;
    else why.innerHTML = 'The stress is only <b>' + ordinal(fromEnd) + ' from the end</b>, so no written accent is needed.' + seNote;
  }
  function accentHTML(plain, acc) {
    // Highlight just the accented letter so it can animate in
    let out = '';
    for (let i = 0; i < acc.length; i++) out += acc[i] !== plain[i] ? '<span class="acc">' + acc[i] + '</span>' : esc(acc[i]);
    return out;
  }
  function capFirst(html) {
    if (html.startsWith('<span class="acc">')) return html.replace(/(<span class="acc">)(.)/, (m, a, c) => a + c.toUpperCase());
    return html.charAt(0).toUpperCase() + html.slice(1);
  }
  function ordinal(n) { return ['', 'last', '2nd', '3rd', '4th', '5th'][n] || n + 'th'; }
  renderDemo();

  /* Service worker for offline use */
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    addEventListener('load', () => { try { navigator.serviceWorker.register('sw.js').catch(() => {}); } catch (e) {} });
  }
})();
