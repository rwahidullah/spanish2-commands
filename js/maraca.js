/* The maraca easter egg: 5 quick shakes pixel-dissolve the guide into the arcade */
(function () {
  'use strict';
  const btn = document.getElementById('maraca');
  const canvas = document.getElementById('dissolve');
  const root = document.getElementById('arcadeRoot');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SCRIPTS = ['js/arcade/core.js', 'js/arcade/sprites.js', 'js/arcade/hub.js', 'js/arcade/intro.js', 'js/arcade/touch.js', 'js/arcade/johns-world.js', 'js/arcade/johns.js', 'js/arcade/kick.js', 'js/arcade/hoops.js', 'js/arcade/ride.js'];
  let count = 0, last = 0, busy = false, loaded = null, savedScroll = 0, resetT = 0;

  btn.addEventListener('click', () => {
    if (busy) return;
    const now = performance.now();
    if (now - last > 2000) count = 0;
    last = now;
    count++;
    shake(count);
    clearTimeout(resetT);
    resetT = setTimeout(() => { count = 0; btn.classList.remove('is-charged'); }, 2000);
    if (count >= 5) { count = 0; openArcade(); }
  });

  function shake(n) {
    btn.style.setProperty('--shake-amp', (5 + n * 6) + 'deg');
    btn.style.setProperty('--shake-dur', (0.32 + n * 0.06) + 's');
    btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
    btn.classList.toggle('is-charged', n >= 2);
    if (n >= 3 && !reduce) {
      for (let i = 0; i < n * 2; i++) {
        const p = document.createElement('span');
        p.className = 'maraca__burst';
        const a = Math.random() * Math.PI * 2, d = 14 + Math.random() * (8 + n * 5);
        p.style.setProperty('--dx', Math.cos(a) * d + 'px');
        p.style.setProperty('--dy', Math.sin(a) * d + 'px');
        p.style.background = ['#C2502A', '#E0A12B', '#1D1B18'][i % 3];
        btn.appendChild(p);
        setTimeout(() => p.remove(), 650);
      }
    }
  }

  function loadScripts() {
    if (loaded) return loaded;
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = 'css/arcade.css';
    const cssReady = new Promise(r => { link.onload = r; link.onerror = r; });
    document.head.appendChild(link);
    loaded = SCRIPTS.reduce((p, src) => p.then(() => new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = () => rej(new Error('Could not load ' + src));
      document.body.appendChild(s);
    })), cssReady).then(() => window.ARC.fontReady);
    return loaded;
  }

  /* ---------- Pixel dissolve ---------- */
  function dissolve(mode, palette, ms) {
    return new Promise(resolve => {
      const cell = innerWidth < 700 ? 10 : 14;
      const cols = Math.ceil(innerWidth / cell), rows = Math.ceil(innerHeight / cell);
      canvas.width = cols; canvas.height = rows;
      canvas.classList.add('is-on');
      const ctx = canvas.getContext('2d');
      const n = cols * rows, order = new Uint32Array(n);
      for (let i = 0; i < n; i++) order[i] = i;
      // Shuffle, but bias toward a sweep from the bottom-right corner (where the maraca is)
      const key = new Float32Array(n);
      for (let i = 0; i < n; i++) { const x = i % cols, y = (i / cols) | 0; key[i] = Math.random() * 0.75 + (1 - (x / cols * 0.5 + y / rows * 0.5)) * 0.6; }
      const arr = Array.from(order).sort((a, b) => key[a] - key[b]);
      if (mode === 'out') { ctx.fillStyle = palette[0]; ctx.fillRect(0, 0, cols, rows); }
      else ctx.clearRect(0, 0, cols, rows);
      let done = 0;
      const t0 = performance.now();
      function frame(now) {
        const p = Math.min(1, (now - t0) / ms);
        const target = Math.floor(n * (mode === 'in' ? p * p * (3 - 2 * p) : p));
        for (; done < target; done++) {
          const i = arr[done], x = i % cols, y = (i / cols) | 0;
          if (mode === 'in') { ctx.fillStyle = Math.random() < 0.08 ? palette[1 + ((Math.random() * (palette.length - 1)) | 0)] : palette[0]; ctx.fillRect(x, y, 1, 1); }
          else ctx.clearRect(x, y, 1, 1);
        }
        if (mode === 'in' && p > 0.5) {
          // settle the sparkle cells back to the base color
          ctx.globalAlpha = 0.12; ctx.fillStyle = palette[0];
          for (let k = 0; k < done; k += 7) { const i = arr[k]; ctx.fillRect(i % cols, (i / cols) | 0, 1, 1); }
          ctx.globalAlpha = 1;
        }
        if (p < 1) requestAnimationFrame(frame);
        else {
          if (mode === 'in') { ctx.fillStyle = palette[0]; ctx.fillRect(0, 0, cols, rows); }
          else canvas.classList.remove('is-on');
          resolve();
        }
      }
      requestAnimationFrame(frame);
    });
  }

  async function openArcade() {
    busy = true;
    btn.classList.remove('is-charged');
    savedScroll = scrollY;
    const ready = loadScripts();
    try {
      await dissolve('in', ['#0d0a1a', '#ff3d7f', '#3df2ff', '#ffd23f', '#2a1d4a'], reduce ? 120 : 700);
      await ready;
      document.body.classList.add('arcade-open');
      root.hidden = false;
      window.ARC.hub.open(root, closeArcade);
      await dissolve('out', ['#0d0a1a'], reduce ? 100 : 600);
    } catch (e) {
      console.error(e);
      canvas.classList.remove('is-on');
      document.body.classList.remove('arcade-open');
      root.hidden = true;
    }
    busy = false;
  }

  async function closeArcade() {
    if (busy) return;
    busy = true;
    await dissolve('in', ['#F5F0E6', '#C2502A', '#E0A12B'], reduce ? 100 : 550);
    window.ARC.hub.hide();
    root.hidden = true;
    document.body.classList.remove('arcade-open');
    const prevBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    scrollTo(0, savedScroll);
    document.documentElement.style.scrollBehavior = prevBehavior;
    await dissolve('out', ['#F5F0E6'], reduce ? 100 : 550);
    btn.focus({ preventScroll: true });
    busy = false;
  }
})();
