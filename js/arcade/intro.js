/* Maraca Arcade — the cinematic intro: CRT power-on, a coin drop, a synthwave horizon,
   neon lettering, a trailer cut of every cabinet, then the logo slam. Any key, click or tap skips. */
(function () {
  'use strict';
  const ARC = window.ARC, U = ARC.U;
  const W = ARC.W, H = ARC.H, audio = ARC.audio, txt = ARC.text, tiny = ARC.tiny;
  const DUR = 9.8;
  const PINK = '#ff3d7f', CYAN = '#3df2ff', GOLD = '#ffd23f';

  ARC.playIntro = function (host, done) {
    const box = document.createElement('div');
    box.className = 'arc__intro';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Maraca Arcade intro. Press any key to skip.');
    box.innerHTML = '<canvas width="' + W + '" height="' + H + '"></canvas><button class="arc-btn arc__skip" type="button">Skip &rsaquo;</button>';
    host.appendChild(box);
    const cv = box.querySelector('canvas'), ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const skipBtn = box.querySelector('.arc__skip');
    let t0 = performance.now(), raf = 0, over = false, last = -1;
    const cues = {};
    const cue = (id, at, fn) => { if (!cues[id] && T >= at) { cues[id] = true; fn(); } };
    let T = 0;

    // static, stars and the trailer cards are prepared once
    const noise = ARC.canvas(W / 2, H / 2, () => {});
    const nctx = noise.getContext('2d'), nimg = nctx.createImageData(W / 2, H / 2);
    const rnd = U.rng(5);
    const stars = Array.from({ length: 90 }, () => ({ x: rnd() * W, y: rnd() * 110, s: rnd() < 0.15 ? 2 : 1, ph: rnd() * 6 }));
    const games = ['johns', 'kick', 'hoops', 'ride'].map(id => ARC.games[id]).filter(Boolean);
    const cards = games.map(g => {
      const m = ARC.canvas(128, 36, x => { x.imageSmoothingEnabled = false; g.marquee(x, 128, 36); });
      const s = ARC.canvas(160, 90, () => {});
      return { g, m, s };
    });
    const CARD = 2.7 / Math.max(1, cards.length);
    const shards = Array.from({ length: 40 }, () => ({ a: rnd() * 6.28, v: 60 + rnd() * 220, c: [PINK, CYAN, GOLD, '#ffffff'][(rnd() * 4) | 0] }));

    function finish() {
      if (over) return;
      over = true;
      cancelAnimationFrame(raf);
      removeEventListener('keydown', onKey, true);
      box.classList.add('is-out');
      setTimeout(() => { box.remove(); done && done(); }, 380);
    }
    function onKey(e) { e.preventDefault(); e.stopPropagation(); finish(); }
    addEventListener('keydown', onKey, true);
    box.addEventListener('pointerdown', e => { e.preventDefault(); finish(); });
    skipBtn.addEventListener('click', finish);

    if (ARC.save.settings.soundOn) { audio.ensure(); audio.music('intro', 1); }

    function frame(now) {
      raf = requestAnimationFrame(frame);
      T = (now - t0) / 1000;
      if (T >= DUR) { finish(); return; }
      // sound cues
      cue('crt', 0.05, () => audio.sfx('crtOn'));
      cue('coin', 1.55, () => audio.sfx('coinIn'));
      cue('riser', 2.2, () => audio.sfx('riser'));
      for (let i = 0; i < 6; i++) cue('n' + i, 3.0 + i * 0.13, () => audio.sfx('neon'));
      cue('slam', 4.1, () => audio.sfx('impact'));
      for (let i = 0; i < cards.length; i++) cue('c' + i, 5.0 + i * CARD, () => audio.sfx('swipe'));
      cue('final', 7.7, () => { audio.sfx('bigBoom'); audio.sfx('confirm'); });
      draw(T);
      last = T;
    }

    function drawNoise(a) {
      const d = nimg.data;
      for (let i = 0; i < d.length; i += 4) { const v = (Math.random() * 255) | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
      nctx.putImageData(nimg, 0, 0);
      ctx.globalAlpha = a; ctx.drawImage(noise, 0, 0, W, H); ctx.globalAlpha = 1;
    }
    function sky(t, rise) {
      const g = ctx.createLinearGradient(0, 0, 0, 130);
      g.addColorStop(0, '#05020f'); g.addColorStop(0.55, '#2a0a4a'); g.addColorStop(1, '#8a1a5a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, 130);
      for (const s of stars) { const tw = 0.5 + Math.sin(t * 3 + s.ph) * 0.5; ctx.globalAlpha = 0.4 + tw * 0.6; ctx.fillStyle = '#ffffff'; ctx.fillRect(s.x, s.y, s.s, s.s); }
      ctx.globalAlpha = 1;
      // striped sun rising behind the horizon
      const cy = 128 - rise * 46, r = 44;
      for (let y = -r; y < r; y++) {
        const yy = cy + y; if (yy > 128) break;
        const band = y > 0 && (Math.floor((y + t * 6) / 4) % 2 === 0) && y > 6;
        if (band) continue;
        const w = Math.sqrt(r * r - y * y);
        const f = (y + r) / (2 * r);
        ctx.fillStyle = f < 0.4 ? '#ffd23f' : f < 0.7 ? '#ff8a3a' : '#ff3d7f';
        ctx.fillRect(Math.round(W / 2 - w), Math.round(yy), Math.round(w * 2), 1);
      }
      // mountains
      ctx.fillStyle = '#1a0630';
      for (let x = 0; x < W; x += 2) { const h = 10 + Math.abs(Math.sin(x * 0.03) * 14) + Math.abs(Math.sin(x * 0.011 + 1) * 10); ctx.fillRect(x, 128 - h, 2, h); }
    }
    function grid(t, speed) {
      ctx.fillStyle = '#0a0418'; ctx.fillRect(0, 128, W, H - 128);
      const hy = 128;
      ctx.fillStyle = PINK;
      // horizontal lines rushing toward the viewer
      for (let i = 0; i < 14; i++) {
        const z = ((i + (t * speed) % 1) / 14);
        const y = hy + Math.pow(z, 2.2) * (H - hy);
        ctx.globalAlpha = 0.25 + z * 0.75; ctx.fillRect(0, Math.round(y), W, 1);
      }
      // converging lines
      for (let i = -12; i <= 12; i++) {
        const x0 = W / 2 + i * 8, x1 = W / 2 + i * 70;
        ctx.globalAlpha = 0.5;
        for (let k = 0; k <= 24; k++) { const f = k / 24; ctx.fillRect(Math.round(x0 + (x1 - x0) * f), Math.round(hy + (H - hy) * f), 1, 1 + (f > 0.5 ? 1 : 0)); }
      }
      ctx.globalAlpha = 1;
      const g = ctx.createLinearGradient(0, hy - 6, 0, hy + 20); g.addColorStop(0, 'rgba(255,61,127,0)'); g.addColorStop(0.3, 'rgba(255,61,127,.45)'); g.addColorStop(1, 'rgba(255,61,127,0)');
      ctx.fillStyle = g; ctx.fillRect(0, hy - 6, W, 26);
    }
    function neon(str, x, y, scale, color, lit) {
      // lit: how many letters are on (fractional flicker)
      const w = ARC.textWidth(str) * scale, x0 = x - w / 2;
      let cx = x0;
      for (let i = 0; i < str.length; i++) {
        const ch = str[i], cw = ARC.textWidth(ch) * scale;
        const on = lit > i + 1 || (lit > i && Math.random() < 0.6);
        if (on) {
          for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { ctx.globalAlpha = 0.35; txt(ctx, ch, cx + dx * 2, y + dy * 2, { color, scale }); }
          ctx.globalAlpha = 1; txt(ctx, ch, cx, y, { color: '#ffffff', scale, outline: color });
        } else { ctx.globalAlpha = 0.25; txt(ctx, ch, cx, y, { color: '#3a1a3a', scale }); ctx.globalAlpha = 1; }
        cx += cw;
      }
    }
    function maraca(x, y, ang, s) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(s, s);
      ctx.fillStyle = '#6a3a1a'; ctx.fillRect(-1, 4, 3, 12);
      ctx.fillStyle = '#c2502a'; ctx.beginPath(); ctx.ellipse(0, -2, 7, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#e0a12b'; ctx.fillRect(-7, -3, 14, 2); ctx.fillStyle = '#1d1b18'; ctx.fillRect(-7, 1, 14, 1);
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(-4, -8, 2, 3);
      ctx.restore();
    }

    function draw(t) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
      // camera shake after the slam
      const shake = t > 4.1 && t < 4.6 ? (4.6 - t) * 10 : t > 7.7 && t < 8.1 ? (8.1 - t) * 12 : 0;
      if (shake > 0 && !ARC.save.settings.reduceShake) ctx.setTransform(1, 0, 0, 1, Math.round(U.rand(-shake, shake)), Math.round(U.rand(-shake, shake)));

      if (t < 1.0) {
        // CRT power-on: a dot, a line, then the picture opens up
        const f = t / 1.0;
        if (f < 0.25) { const r = f / 0.25; ctx.fillStyle = '#ffffff'; ctx.fillRect(W / 2 - 1, H / 2 - 1, 2 + r * 4, 2); }
        else if (f < 0.6) { const r = (f - 0.25) / 0.35; const w = W * U.easeOutBack(Math.min(1, r)); ctx.fillStyle = '#ffffff'; ctx.fillRect(W / 2 - w / 2, H / 2 - 1, w, 2); ctx.fillStyle = 'rgba(160,220,255,.5)'; ctx.fillRect(W / 2 - w / 2, H / 2 - 3, w, 6); }
        else { const r = (f - 0.6) / 0.4, h = H * r; drawNoise(0.9); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H / 2 - h / 2); ctx.fillRect(0, H / 2 + h / 2, W, H); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 1 - r; ctx.fillRect(0, H / 2 - h / 2, W, h); ctx.globalAlpha = 1; }
      } else if (t < 2.3) {
        // static clears; a coin spins down into the slot
        const f = (t - 1.0) / 1.3;
        ctx.fillStyle = '#05020f'; ctx.fillRect(0, 0, W, H);
        drawNoise(Math.max(0, 0.7 - f * 1.4));
        const sx = W / 2, sy = 140;
        ctx.fillStyle = '#1a1230'; ctx.fillRect(sx - 30, sy - 18, 60, 40);
        ctx.fillStyle = '#3a2d63'; ctx.fillRect(sx - 30, sy - 18, 60, 2);
        const glow = t > 1.55 ? 1 : 0.4 + Math.sin(t * 12) * 0.2;
        ctx.fillStyle = 'rgba(255,61,127,' + (0.3 * glow) + ')'; ctx.fillRect(sx - 14, sy - 8, 28, 18);
        ctx.fillStyle = '#05020f'; ctx.fillRect(sx - 2, sy - 6, 4, 14);
        ctx.fillStyle = PINK; ctx.fillRect(sx - 3, sy - 7, 1, 16); ctx.fillRect(sx + 2, sy - 7, 1, 16);
        tiny(ctx, 'INSERT COIN', sx, sy + 26, GOLD, 'center');
        const cf = Math.min(1, (t - 1.0) / 0.55);
        if (cf < 1) {
          const cy = U.lerp(-10, sy, cf * cf), spin = Math.abs(Math.cos(t * 18));
          ctx.fillStyle = '#8a6a10'; ctx.fillRect(Math.round(sx - 6 * spin - 1), Math.round(cy - 7), Math.round(12 * spin + 2), 14);
          ctx.fillStyle = GOLD; ctx.fillRect(Math.round(sx - 6 * spin), Math.round(cy - 6), Math.round(12 * spin), 12);
          ctx.fillStyle = '#fff3b0'; ctx.fillRect(Math.round(sx - 3 * spin), Math.round(cy - 4), Math.max(1, Math.round(2 * spin)), 3);
        } else {
          for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28, r = (t - 1.55) * 120; ctx.fillStyle = i % 2 ? GOLD : '#ffffff'; ctx.fillRect(Math.round(sx + Math.cos(a) * r), Math.round(sy - 6 + Math.sin(a) * r * 0.5), 2, 2); }
          if (Math.floor(t * 8) % 2) txt(ctx, 'CREDIT 01', W / 2, 60, { color: GOLD, align: 'center', scale: 2, outline: '#2a0a20' });
        }
      } else {
        // the synthwave horizon
        const rise = U.clamp((t - 2.3) / 1.6, 0, 1);
        sky(t, U.easeOutBack(rise) * 1);
        grid(t, t > 4.1 ? 3.2 : 1.4 + rise);
        if (t < 2.6) { ctx.fillStyle = 'rgba(255,255,255,' + (2.6 - t) * 3 + ')'; ctx.fillRect(0, 0, W, H); }

        if (t >= 3.0 && t < 5.0) {
          // neon MARACA, then ARCADE slams in
          const lit = (t - 3.0) / 0.13;
          neon('MARACA', W / 2, 52, 4, PINK, lit);
          if (t >= 4.1) {
            const f = Math.min(1, (t - 4.1) / 0.18), s = U.lerp(9, 3, f);
            ctx.globalAlpha = f;
            txt(ctx, 'ARCADE', W / 2, 96 - (s - 3) * 6, { color: CYAN, align: 'center', scale: Math.round(s), outline: '#05020f' });
            ctx.globalAlpha = 1;
            if (t < 4.3) { ctx.fillStyle = 'rgba(255,255,255,' + (4.3 - t) * 4 + ')'; ctx.fillRect(0, 0, W, H); }
            for (const sh of shards) { const r = (t - 4.1) * sh.v; ctx.fillStyle = sh.c; ctx.globalAlpha = Math.max(0, 1 - (t - 4.1) * 1.2); ctx.fillRect(Math.round(W / 2 + Math.cos(sh.a) * r), Math.round(104 + Math.sin(sh.a) * r * 0.6), 2, 2); }
            ctx.globalAlpha = 1;
          }
        } else if (t >= 5.0 && t < 7.7) {
          // trailer cut: every cabinet flashes past
          const i = Math.min(cards.length - 1, Math.floor((t - 5.0) / CARD)), lt = (t - 5.0) - i * CARD;
          const c = cards[i];
          if (c) {
            const sctx = c.s.getContext('2d'); sctx.imageSmoothingEnabled = false; c.g.attract(sctx, t * 1.3 + i * 4, true);
            const slide = lt < 0.12 ? (1 - U.clamp(lt / 0.12, 0, 1)) * W : lt > CARD - 0.1 ? -(lt - (CARD - 0.1)) / 0.1 * W : 0;
            ctx.fillStyle = 'rgba(5,2,15,.55)'; ctx.fillRect(0, 22, W, 182);
            for (let k = 0; k < 8; k++) { ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(((t * 900 + k * 97) % (W + 60)) - 60, 30 + k * 22, 40, 1); }
            ctx.save(); ctx.translate(Math.round(slide), 0);
            const ax = W / 2 - 120, ay = 64;
            ctx.fillStyle = c.g.color; ctx.fillRect(ax - 3, ay - 3, 246, 144 - 3);
            ctx.fillStyle = '#05020f'; ctx.fillRect(ax - 1, ay - 1, 242, 137);
            ctx.drawImage(c.s, ax, ay, 240, 135);
            ctx.drawImage(c.m, W / 2 - 96, 24, 192, 54);
            ctx.restore();
            tiny(ctx, (i + 1) + ' / ' + cards.length, W - 8, H - 10, '#8d82ad', 'right');
            if (lt < 0.05) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(0, 0, W, H); }
          }
          // letterbox bars
          ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, 22); ctx.fillRect(0, H - 22, W, 22);
          tiny(ctx, 'NOW PLAYING', 10, 8, PINK);
        } else if (t >= 7.7) {
          // final logo with the maraca
          const f = U.clamp((t - 7.7) / 0.25, 0, 1);
          if (t < 7.95) { ctx.fillStyle = 'rgba(255,255,255,' + (1 - f) + ')'; ctx.fillRect(0, 0, W, H); }
          neon('MARACA', W / 2, 40, 4, PINK, 99);
          txt(ctx, 'ARCADE', W / 2, 82, { color: CYAN, align: 'center', scale: 3, outline: '#05020f' });
          const sh = Math.sin(t * 30) * Math.max(0, 1 - (t - 7.8) * 1.5) * 0.6;
          maraca(W / 2 - 112, 66, -0.5 + sh, 2); maraca(W / 2 + 112, 66, 0.5 - sh, 2);
          if (Math.floor(t * 3) % 2) txt(ctx, 'PRESS START', W / 2, 150, { color: '#ffffff', align: 'center', shadow: '#000' });
          tiny(ctx, cards.length + ' CABINETS   1 SECRET   0 QUARTERS NEEDED', W / 2, 170, GOLD, 'center');
          if (t > DUR - 0.5) { ctx.fillStyle = 'rgba(5,2,15,' + (t - (DUR - 0.5)) * 2 + ')'; ctx.fillRect(0, 0, W, H); }
        }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      // scanlines over everything
      ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 0; y < H; y += 2) ctx.fillRect(0, y, W, 1);
      // vignette
      const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)');
      ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
      if (t > 1.2 && t < DUR - 0.6) tiny(ctx, 'ANY KEY TO SKIP', W - 6, 4, 'rgba(232,224,255,.45)', 'right');
    }
    raf = requestAnimationFrame(frame);
    return { skip: finish };
  };
})();
