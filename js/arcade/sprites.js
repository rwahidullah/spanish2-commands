/* Maraca Arcade — sprite factory. Characters are posed skeletons rasterized into pixel sheets at load. */
(function () {
  'use strict';
  const ARC = window.ARC, U = ARC.U;
  const SPR = ARC.SPR = {};
  const OUTLINE = '#140c1c';

  /* ---------- raster helpers ---------- */
  function px(c, x, y, col, s) { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), s || 1, s || 1); }
  function line(c, x0, y0, x1, y1, col, th) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, o = Math.floor((th - 1) / 2);
    c.fillStyle = col;
    for (let i = 0; i < 200; i++) {
      c.fillRect(x0 - o, y0 - o, th, th);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function map(c, rows, pal, x, y, s) {
    s = s || 1;
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const ch = r[i]; if (ch !== '.' && pal[ch]) px(c, x + i * s, y + j * s, pal[ch], s); } });
  }
  // 1px dark outline around everything opaque on a canvas region
  function outline(c, w, h, col) {
    const img = c.getImageData(0, 0, w, h), d = img.data, out = c.createImageData(w, h), o = out.data;
    const [r, g, b] = hex(col || OUTLINE);
    const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (d[i + 3] > 0) { o[i] = d[i]; o[i + 1] = d[i + 1]; o[i + 2] = d[i + 2]; o[i + 3] = 255; }
      else if (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)) { o[i] = r; o[i + 1] = g; o[i + 2] = b; o[i + 3] = 255; }
    }
    c.putImageData(out, 0, 0);
  }
  function hex(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  SPR.hex = hex;
  function shadeOf(col, f) { const [r, g, b] = hex(col); const k = v => Math.max(0, Math.min(255, Math.round(v * f))); return '#' + [k(r), k(g), k(b)].map(v => v.toString(16).padStart(2, '0')).join(''); }
  SPR.shade = shadeOf;
  function flipCanvas(src) { return ARC.canvas(src.width, src.height, x => { x.translate(src.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); }); }
  function solid(src, col) { return ARC.canvas(src.width, src.height, x => { x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, src.width, src.height); }); }
  SPR.solid = solid;

  /* ---------- heads (facing right) ---------- */
  const HEADS = {
    will: ['..Hhhh..', '.Hhhhhhh', 'Hhhhhhhh', 'Hhhsshhs', 'Hhsswess', '.Hssssss', '..Sssms.', '...SSs..'],
    john: ['..Hhhhh.', '.Hhhhhhh', 'Hhhhhhhh', 'Hhssskks', 'HSssswes', '.Sssssss', '.SSskkks', '..SSsss.'],
    jayson: ['.f.ff.ff..', 'fffFffffff', 'fFfffgffFf', 'ffffffffff', 'fFffsskksf', 'ffFsssweSs', '.fSsssssS.', '..fSssmsS.', '...SSss...'],
    mini: ['.Hhhh.', 'Hhhhhh', 'Hsskks', 'Ssswes', '.Skkks', '..SSs.']
  };

  /* ---------- character looks ---------- */
  const LOOKS = {
    will: { head: 'will', hair: '#6b3f1f', hairS: '#4a2a14', skin: '#f2c29b', skinS: '#d49a72', eye: '#3d8fe0', top: '#2f6fd6', topS: '#1f4c9c', stripe: '#ffffff', bottom: '#1d1d2c', bottomS: '#121220', shoe: '#ff6a2a', sole: '#ffffff', sleeve: 'none', legs: 'shorts', torsoW: 4, torso: 6, legU: 5, legL: 5, armU: 4, armL: 4, watch: true, fw: 24, fh: 28 },
    jayson: { head: 'jayson', hair: '#3a2618', hairS: '#24170e', hairH: '#5a3e2a', skin: '#c39566', skinS: '#9f7448', eye: '#3a2414', top: '#8d9097', topS: '#6a6d74', bottom: '#2c3a5a', bottomS: '#1f2942', shoe: '#ececec', sole: '#b8b8b8', sleeve: 'long', legs: 'pants', torsoW: 5, torso: 6, legU: 5, legL: 5, armU: 4, armL: 4, headDX: -1, headDY: -1, fw: 26, fh: 30 },
    john: { head: 'john', hair: '#4a2e1c', hairS: '#2f1c10', skin: '#e8b48c', skinS: '#c48d66', eye: '#2a1a10', brow: '#2f1c10', sleeve: 'long', legs: 'pants', torsoW: 6, torso: 6, legU: 5, legL: 5, armU: 4, armL: 4, fw: 24, fh: 28 }
  };
  const JOHN_OUTFITS = {
    regular: { top: '#8f8f9b', topS: '#6c6c78', bottom: '#3a3a4c', bottomS: '#28283a', shoe: '#e0e0e0', sole: '#9a9a9a' },
    jogger: { top: '#3dbb5a', topS: '#2a8a40', bottom: '#2a8a40', bottomS: '#1d6a30', shoe: '#ffffff', sole: '#cccccc', band: '#e03a3a', stripe: '#ffffff' },
    lobber: { top: '#f2c230', topS: '#c79a1e', bottom: '#5a4a3a', bottomS: '#3e3226', shoe: '#7a4a2a', sole: '#4a2a1a' },
    shield: { top: '#3f6ad8', topS: '#2c4ca0', bottom: '#2a2a3a', bottomS: '#1c1c28', shoe: '#222222', sole: '#555555' },
    sniper: { top: '#6a4aa0', topS: '#4a3478', bottom: '#2c2440', bottomS: '#1e182e', shoe: '#1a1a1a', sole: '#444444', visor: '#ff4a4a' },
    splitter: { top: '#ff6ab0', topS: '#3de0d0', bottom: '#3a2a4a', bottomS: '#281c34', shoe: '#ffffff', sole: '#bbbbbb', split: true },
    teleport: { top: '#4a2a7a', topS: '#2f1a50', bottom: '#2f1a50', bottomS: '#1f1036', shoe: '#b48cff', sole: '#6a4aa0', hood: true },
    golden: { top: '#ffd23f', topS: '#c79a1e', bottom: '#e0ac20', bottomS: '#a87a10', shoe: '#fff3b0', sole: '#c79a1e', skin: '#ffe58a', skinS: '#d8b040', hair: '#c79a1e', hairS: '#8a6a10' },
    mini: { top: '#d84a4a', topS: '#a03030', bottom: '#3a3a4c', bottomS: '#28283a', shoe: '#e0e0e0', sole: '#9a9a9a' },
    big: { top: '#8a1f2a', topS: '#5e141c', bottom: '#3a0f16', bottomS: '#26090e', shoe: '#ffd23f', sole: '#a87a10', band: '#ffd23f', stripe: '#ffd23f' },
    sprinkler: { top: '#2a9ad8', topS: '#1a6aa0', bottom: '#1a4a7a', bottomS: '#123660', shoe: '#ffffff', sole: '#9ad8ff', band: '#5ad8ff' },
    coach: { top: '#e8e8f0', topS: '#b8b8c8', bottom: '#2a3a7a', bottomS: '#1c2858', shoe: '#ffffff', sole: '#aaaaaa', band: '#e03a3a', stripe: '#2a3a7a' },
    bomber: { top: '#5a6a2a', topS: '#3e4a1c', bottom: '#2e2e1e', bottomS: '#1e1e12', shoe: '#3a2a1a', sole: '#1a1008', band: '#ff8a2a' },
    hurdler: { top: '#ff8a2a', topS: '#c85a10', bottom: '#ff8a2a', bottomS: '#c85a10', shoe: '#ffffff', sole: '#ffd23f', stripe: '#ffffff', sleeve: 'none', legs: 'shorts' },
    jetpack: { top: '#c8c8d8', topS: '#8a8a9a', bottom: '#3a3a4c', bottomS: '#28283a', shoe: '#5a5a6a', sole: '#3a3a4a', visor: '#3df2ff' },
    linebacker: { top: '#a01a26', topS: '#6a0e16', bottom: '#e8e8f0', bottomS: '#b8b8c8', shoe: '#1a1a1a', sole: '#ffffff', stripe: '#ffffff', torsoW: 8, torso: 7, legU: 6, legL: 5, armU: 5, armL: 4, armT: 3, fw: 28, fh: 30 },
    phantom: { top: '#2a2a3a', topS: '#1a1a26', bottom: '#1a1a26', bottomS: '#101018', shoe: '#3a3a4a', sole: '#1a1a26', hood: true, skin: '#c8c8e0', skinS: '#9a9ab8' },
    laser: { top: '#1a1a2a', topS: '#101018', bottom: '#2a2a3a', bottomS: '#1a1a26', shoe: '#ff3d4a', sole: '#7a1a22', visor: '#ff3d4a' },
    hydra: { top: '#ff6ab0', topS: '#3de0d0', bottom: '#3a2a4a', bottomS: '#281c34', shoe: '#ffffff', sole: '#bbbbbb', split: true, band: '#3de0d0' },
    rocket: { top: '#c8c8d8', topS: '#8a8a9a', bottom: '#3a3a4c', bottomS: '#28283a', shoe: '#ff6a2a', sole: '#ffd23f', visor: '#ff8a2a', stripe: '#ff3d4a' }
  };

  /* ---------- the skeleton renderer ---------- */
  function humanoid(c, cx, footY, L, P) {
    const s = L.scale || 1;
    const legU = L.legU * s, legL = L.legL * s, torso = L.torso * s, armU = L.armU * s, armL = L.armL * s;
    const tw = Math.max(1, Math.round(L.torsoW * s)), lt = Math.max(2, Math.round(2 * s)), at = Math.max(1, Math.round((L.armT || 2) * s));
    const hip = { x: cx + (P.hipDX || 0) * s, y: footY - legU - legL + (P.bob || 0) * s };
    const sh = { x: hip.x + (P.lean || 0) * s, y: hip.y - torso };
    const legPts = i => {
      const th = P.th[i], kn = P.kn[i];
      const k = { x: hip.x + Math.sin(th) * legU, y: hip.y + Math.cos(th) * legU };
      const f = { x: k.x + Math.sin(th - kn) * legL, y: k.y + Math.cos(th - kn) * legL };
      return [k, f];
    };
    const drawLeg = (i, back) => {
      const [k, f] = legPts(i);
      const pants = back ? L.bottomS : L.bottom, skin = back ? L.skinS : L.skin;
      if (L.legs === 'shorts') {
        const mx = hip.x + (k.x - hip.x) * 0.55, my = hip.y + (k.y - hip.y) * 0.55;
        line(c, hip.x, hip.y, k.x, k.y, skin, lt);
        line(c, hip.x, hip.y, mx, my, pants, lt + (s > 1 ? 1 : 0));
        line(c, k.x, k.y, f.x, f.y, skin, lt);
        px(c, f.x - Math.floor(lt / 2), f.y - 1 * s, '#ffffff', Math.max(1, s));
      } else {
        line(c, hip.x, hip.y, k.x, k.y, pants, lt);
        line(c, k.x, k.y, f.x, f.y, pants, lt);
      }
      // shoe, pointing along the facing direction
      const shoe = back ? shadeOf(L.shoe, 0.8) : L.shoe;
      c.fillStyle = shoe; c.fillRect(Math.round(f.x - 1 * s), Math.round(f.y), Math.round(4 * s), Math.max(1, Math.round(1.5 * s)));
      c.fillStyle = L.sole; c.fillRect(Math.round(f.x - 1 * s), Math.round(f.y + Math.max(1, Math.round(1.5 * s))), Math.round(4 * s), Math.max(1, Math.round(0.5 * s)) || 1);
    };
    const drawArm = (i, back) => {
      if (!back && P.noFront) return;
      const ua = P.ua[i], el = P.el[i];
      const s0 = { x: sh.x, y: sh.y + 1 * s };
      const e = { x: s0.x + Math.sin(ua) * armU, y: s0.y + Math.cos(ua) * armU };
      const hnd = { x: e.x + Math.sin(ua + el) * armL, y: e.y + Math.cos(ua + el) * armL };
      const sleeve = back ? L.topS : L.top, skin = back ? L.skinS : L.skin;
      if (L.sleeve === 'none') { line(c, s0.x, s0.y, e.x, e.y, skin, at); line(c, e.x, e.y, hnd.x, hnd.y, skin, at); }
      else if (L.sleeve === 'short') { line(c, s0.x, s0.y, e.x, e.y, sleeve, at); line(c, e.x, e.y, hnd.x, hnd.y, skin, at); }
      else { line(c, s0.x, s0.y, e.x, e.y, sleeve, at); line(c, e.x, e.y, hnd.x, hnd.y, sleeve, at); }
      px(c, hnd.x - Math.floor(at / 2), hnd.y - Math.floor(at / 2), skin, at);
      if (!back && L.watch) px(c, e.x + (hnd.x - e.x) * 0.7, e.y + (hnd.y - e.y) * 0.7, '#3df2ff');
      if (!back && P.item) drawItem(c, P.item, hnd.x, hnd.y, s);
    };
    // back limbs
    drawArm(1, true);
    drawLeg(1, true);
    // torso
    const topCol = L.top;
    for (let i = 0; i <= torso; i++) {
      const t = i / torso, x = hip.x + (sh.x - hip.x) * t, y = hip.y - torso * t;
      const x0 = Math.round(x - tw / 2);
      c.fillStyle = L.split ? (i % 2 ? L.top : L.topS) : topCol; c.fillRect(x0, Math.round(y), tw, 1);
      if (!L.split) { c.fillStyle = L.topS; c.fillRect(x0, Math.round(y), Math.max(1, Math.round(s)), 1); }
    }
    if (L.split) { c.fillStyle = L.topS; c.fillRect(Math.round(hip.x), Math.round(sh.y), Math.ceil(tw / 2), Math.round(torso)); }
    if (L.stripe) { c.fillStyle = L.stripe; const y = Math.round(sh.y + 2 * s); c.fillRect(Math.round(sh.x - tw / 2 + (hip.x - sh.x) * 0.3), y, tw, Math.max(1, Math.round(s))); }
    // belt line
    c.fillStyle = L.bottom; c.fillRect(Math.round(hip.x - tw / 2), Math.round(hip.y - 1 * s), tw, Math.max(1, Math.round(s)));
    drawLeg(0, false);
    // head
    const hm = HEADS[L.head];
    const hw = hm[0].length, hh = hm.length;
    const hx = Math.round(sh.x - (hw * s) / 2 + (L.headDX || 0) * s + (P.headDX || 0) * s), hy = Math.round(sh.y - hh * s + (L.headDY || 0) * s);
    const pal = { h: L.hair, H: L.hairS, s: L.skin, S: L.skinS, e: L.eye, w: '#ffffff', m: '#b0475a', k: L.brow || L.hairS, f: L.hair, F: L.hairS, g: L.hairH || L.hair };
    if (L.frizz) frizz(c, hm, pal, hx, hy, s, L.frizz);
    map(c, hm, pal, hx, hy, s);
    if (L.band) { c.fillStyle = L.band; c.fillRect(hx, hy + 2 * s, hw * s, Math.max(1, Math.round(s))); }
    if (L.visor) { c.fillStyle = L.visor; c.fillRect(hx + 3 * s, hy + 3 * s, 5 * s, Math.max(1, Math.round(s))); c.fillStyle = '#ffb0b0'; c.fillRect(hx + 6 * s, hy + 3 * s, s, s); }
    if (L.hood) { c.fillStyle = L.topS; c.fillRect(hx - s, hy - s, (hw - 1) * s, s); c.fillRect(hx - s, hy, 2 * s, 5 * s); }
    drawArm(0, false);
  }
  // Puffs of extra hair around a head map (Jayson after the sea salt spray)
  function frizz(c, hm, pal, x, y, s, level) {
    const r = U.rng(77 + level);
    const hair = [];
    hm.forEach((row, j) => { for (let i = 0; i < row.length; i++) if ('fFhHg'.includes(row[i]) ) hair.push([i, j]); });
    const n = level * 14;
    for (let k = 0; k < n; k++) {
      const [i, j] = hair[(r() * hair.length) | 0];
      if (j > 5) continue;
      const dx = Math.round((r() - 0.65) * 2 * level), dy = -Math.round(r() * 1.6 * level);
      px(c, x + (i + dx) * s, y + (j + dy) * s, r() < 0.3 ? pal.F : pal.f, s);
    }
  }
  function drawItem(c, item, x, y, s) {
    if (item === 'cup') { px(c, x - 1, y - 3, '#ffffff'); c.fillStyle = '#f4f4f4'; c.fillRect(Math.round(x - 1), Math.round(y - 3), 3, 4); c.fillStyle = '#5ab8ff'; c.fillRect(Math.round(x - 1), Math.round(y - 3), 3, 1); }
    if (item === 'bottle') { c.fillStyle = '#4aa8ff'; c.fillRect(Math.round(x - 1), Math.round(y - 4), 3, 5); c.fillStyle = '#ffffff'; c.fillRect(Math.round(x), Math.round(y - 6), 1, 2); c.fillRect(Math.round(x + 1), Math.round(y - 6), 1, 1); }
    if (item === 'balloon') { c.fillStyle = '#5ab8ff'; c.fillRect(Math.round(x - 1), Math.round(y - 3), 3, 3); c.fillStyle = '#bfe6ff'; c.fillRect(Math.round(x - 1), Math.round(y - 3), 1, 1); }
  }

  /* ---------- poses ---------- */
  const TAU = Math.PI * 2;
  const P = {
    idle: f => ({ bob: [0, -1, -1, 0][f % 4], th: [0.1, -0.08], kn: [0.12, 0.1], ua: [0.2 + (f % 4 > 1 ? 0.06 : 0), -0.15], el: [0.6, 0.5], lean: 0 }),
    stand: f => ({ bob: 0, th: [0.06, -0.06], kn: [0, 0], ua: [0.12, -0.1], el: [0.2 + (f % 2) * 0.1, 0.2], lean: 0 }),
    run: (f, n, amp) => { amp = amp || 1; const a = TAU * f / n; return { bob: -Math.round(Math.abs(Math.sin(a)) * 1.4), lean: 1, th: [0.85 * amp * Math.sin(a), 0.85 * amp * Math.sin(a + Math.PI)], kn: [0.25 + 1.35 * amp * Math.max(0, Math.cos(a)), 0.25 + 1.35 * amp * Math.max(0, Math.cos(a + Math.PI))], ua: [-0.95 * amp * Math.sin(a), -0.95 * amp * Math.sin(a + Math.PI)], el: [1.5, 1.5] }; },
    walk: (f, n) => { const a = TAU * f / n; return { bob: -Math.round(Math.abs(Math.sin(a))), lean: 0, th: [0.45 * Math.sin(a), 0.45 * Math.sin(a + Math.PI)], kn: [0.1 + 0.5 * Math.max(0, Math.cos(a)), 0.1 + 0.5 * Math.max(0, Math.cos(a + Math.PI))], ua: [-0.45 * Math.sin(a), -0.45 * Math.sin(a + Math.PI)], el: [0.35, 0.35] }; },
    jump: () => ({ bob: -1, lean: 1, th: [1.0, -0.35], kn: [1.7, 0.7], ua: [2.5, 2.1], el: [0.3, 0.4] }),
    djump: () => ({ bob: -3, lean: 0, th: [1.5, 1.25], kn: [2.5, 2.3], ua: [1.1, 0.8], el: [1.8, 1.8] }),
    fall: () => ({ bob: 0, lean: 0, th: [0.35, -0.25], kn: [0.45, 0.3], ua: [1.9, -1.7], el: [0.2, -0.2] }),
    dash: () => ({ bob: 1, lean: 3, th: [0.95, -1.05], kn: [0.7, 0.35], ua: [1.3, -1.5], el: [0.3, 0.2] }),
    slide: () => ({ bob: 7, lean: -4, hipDX: -1, th: [1.55, 1.3], kn: [0.05, 0.5], ua: [-1.4, -0.6], el: [0.5, 0.4], headDX: -1 }),
    stumble: f => ({ bob: 1, lean: 4, th: [-0.45, 0.7], kn: [0.2, 1.1], ua: [2.3 + f * 0.4, 1.7 - f * 0.3], el: [0.5, 0.5] }),
    hurt: () => ({ bob: 0, lean: -2, th: [0.3, -0.35], kn: [0.3, 0.3], ua: [1.3, -1.1], el: [0.6, 0.4] }),
    victory: f => ({ bob: f ? -2 : 0, lean: 0, th: [0.08, -0.08], kn: [f ? 0.4 : 0, f ? 0.4 : 0], ua: [3.0, 0.25], el: [0.25 + f * 0.2, 0.4] }),
    windup: () => ({ bob: 1, lean: -1, th: [0.35, -0.35], kn: [0.4, 0.2], ua: [-1.3, 0.6], el: [1.7, 0.6] }),
    punch: () => ({ bob: 0, lean: 2, th: [0.55, -0.55], kn: [0.3, 0.1], ua: [1.6, -0.8], el: [0.0, 0.6] }),
    throw: () => ({ bob: 0, lean: -1, th: [0.3, -0.3], kn: [0.2, 0.2], ua: [2.7, 0.3], el: [-0.9, 0.4], item: 'balloon' }),
    aim: () => ({ bob: 0, lean: 0, th: [0.25, -0.25], kn: [0.1, 0.1], ua: [1.57, 1.35], el: [0, 0.25] }),
    spray: f => ({ bob: 0, lean: 0, th: [0.06, -0.06], kn: [0, 0], ua: [2.75, -0.1], el: [1.15 + f * 0.15, 0.2], item: 'bottle' }),
    cup: f => ({ bob: f ? -1 : 0, lean: 0, th: [0.06, -0.06], kn: [0, 0], ua: [1.35 + f * 0.25, -0.1], el: [0.35, 0.2], item: 'cup' })
  };

  /* ---------- sheet builder ---------- */
  function sheet(look, anims) {
    const fw = look.fw, fh = look.fh;
    let total = 0;
    for (const a of anims) total += a[1];
    const can = ARC.canvas(fw * total, fh);
    const ctx = can.getContext('2d');
    const frames = {};
    let i = 0;
    for (const [name, n, poseFn, extra] of anims) {
      frames[name] = [];
      for (let f = 0; f < n; f++) {
        const pose = Object.assign(poseFn(f, n), extra || {});
        ctx.save(); ctx.beginPath(); ctx.rect(i * fw, 0, fw, fh); ctx.clip();
        humanoid(ctx, i * fw + Math.floor(fw / 2) - 1, fh - 3, look, pose);
        ctx.restore();
        frames[name].push(i);
        i++;
      }
    }
    outline(ctx, can.width, can.height);
    return { img: can, flip: flipCanvas(can), white: solid(can, '#ffffff'), whiteFlip: null, frames, fw, fh, footY: fh - 1 };
  }
  // draw a sheet frame with its feet at (x, y)
  SPR.draw = function (ctx, sh, anim, f, x, y, flip, mode) {
    const list = sh.frames[anim] || sh.frames.idle || sh.frames.stand;
    const idx = list[((f % list.length) + list.length) % list.length];
    const n = sh.img.width / sh.fw;
    let img = sh.img, sx = idx * sh.fw;
    if (mode === 'white') { if (flip && !sh.whiteFlip) sh.whiteFlip = flipCanvas(sh.white); img = flip ? sh.whiteFlip : sh.white; }
    else if (mode && mode !== 'white') { sh.tints = sh.tints || {}; const k = mode + (flip ? 'f' : ''); if (!sh.tints[k]) sh.tints[k] = solid(flip ? sh.flip : sh.img, mode); img = sh.tints[k]; }
    else if (flip) img = sh.flip;
    if (flip) sx = (n - 1 - idx) * sh.fw;
    ctx.drawImage(img, sx, 0, sh.fw, sh.fh, Math.round(x - sh.fw / 2), Math.round(y - sh.footY), sh.fw, sh.fh);
  };

  /* ---------- build everything ---------- */
  function look(base, over) { return Object.assign({}, LOOKS[base], over || {}); }
  const WILL_ANIMS = noFront => [
    ['idle', 4, P.idle], ['run', 8, (f, n) => P.run(f, n)], ['jump', 1, P.jump], ['djump', 1, P.djump], ['fall', 1, P.fall], ['dash', 1, P.dash], ['hurt', 1, P.hurt]
  ].map(a => noFront ? [a[0], a[1], a[2], { noFront: true }] : a);
  SPR.will = sheet(look('will'), WILL_ANIMS(false).concat([['slide', 1, P.slide], ['stumble', 2, P.stumble], ['victory', 2, P.victory], ['stand', 2, P.stand]]));
  SPR.willArmed = sheet(look('will'), WILL_ANIMS(true));
  SPR.jayson = {};
  [0, 1, 2].forEach(fz => {
    SPR.jayson[fz] = sheet(look('jayson', { frizz: fz }), [['idle', 2, P.stand], ['walk', 4, P.walk], ['spray', 2, P.spray], ['cup', 2, P.cup]]);
  });
  SPR.johns = {};
  const JOHN_ANIMS = [['idle', 2, P.stand], ['walk', 4, P.walk], ['run', 6, (f, n) => P.run(f, n, 0.9)], ['windup', 1, P.windup], ['punch', 1, P.punch], ['throw', 1, P.throw], ['aim', 1, P.aim], ['hurt', 1, P.hurt], ['jump', 1, P.jump]];
  for (const k of ['regular', 'jogger', 'lobber', 'shield', 'sniper', 'splitter', 'teleport', 'golden', 'sprinkler', 'coach', 'bomber', 'hurdler', 'jetpack', 'linebacker', 'phantom', 'laser']) {
    SPR.johns[k] = sheet(look('john', JOHN_OUTFITS[k]), JOHN_ANIMS);
  }
  SPR.johns.mini = sheet(look('john', Object.assign({}, JOHN_OUTFITS.mini, { head: 'mini', torsoW: 4, torso: 4, legU: 3, legL: 3, armU: 3, armL: 2, fw: 16, fh: 20 })), JOHN_ANIMS);
  SPR.johns.hydrakid = sheet(look('john', Object.assign({}, JOHN_OUTFITS.hydra, { head: 'mini', torsoW: 4, torso: 4, legU: 3, legL: 3, armU: 3, armL: 2, scale: 2, armT: 1, fw: 32, fh: 36 })), JOHN_ANIMS);
  const BIG_ANIMS = JOHN_ANIMS.concat([['slam', 1, () => ({ bob: 2, lean: 1, th: [0.6, -0.6], kn: [0.9, 0.9], ua: [2.9, 2.7], el: [0.2, 0.2] })]]);
  SPR.johns.hydra = sheet(look('john', Object.assign({}, JOHN_OUTFITS.hydra, { scale: 2, armT: 2, fw: 48, fh: 56 })), BIG_ANIMS);
  SPR.johns.rocket = sheet(look('john', Object.assign({}, JOHN_OUTFITS.rocket, { scale: 2, armT: 2, fw: 48, fh: 56 })), BIG_ANIMS);
  SPR.johns.big = sheet(look('john', Object.assign({}, JOHN_OUTFITS.big, { scale: 2, armT: 2, fw: 48, fh: 56 })), JOHN_ANIMS.concat([['slam', 1, () => ({ bob: 2, lean: 1, th: [0.6, -0.6], kn: [0.9, 0.9], ua: [2.9, 2.7], el: [0.2, 0.2] })]]));

  /* ---------- Final Kick rivals: other cross-country teams ---------- */
  const RUN_ANIMS = [['run', 8, (f, n) => P.run(f, n)], ['jump', 1, P.jump], ['slide', 1, P.slide], ['stumble', 2, P.stumble], ['stand', 2, P.stand]];
  SPR.kickWill = sheet(look('will'), RUN_ANIMS.concat([['victory', 2, P.victory], ['idle', 4, P.idle]]));
  SPR.runners = [
    { top: '#e23a3a', topS: '#a82424', stripe: '#ffd23f', bottom: '#1d1d2c', hair: '#1a1410', hairS: '#0e0a08', skin: '#8a5a3a', skinS: '#6a4228', shoe: '#ffffff' },
    { top: '#2fae5a', topS: '#1f7a3e', stripe: '#ffffff', bottom: '#f0f0f0', bottomS: '#c8c8c8', hair: '#e8c060', hairS: '#b8903a', skin: '#f2c8a8', skinS: '#d8a888', shoe: '#2f6fd6' },
    { top: '#ffd23f', topS: '#c79a1e', stripe: '#1d1d2c', bottom: '#1d1d2c', hair: '#3a2418', hairS: '#24160e', skin: '#d8a070', skinS: '#b07c50', shoe: '#e23a3a' },
    { top: '#8a4ad8', topS: '#6232a0', stripe: '#ffffff', bottom: '#2a2040', hair: '#a8402a', hairS: '#7a2a1a', skin: '#f4d0b8', skinS: '#d8ac90', shoe: '#9cf26b' },
    { head: 'john', top: '#f0f0f0', topS: '#c8c8d0', stripe: '#e23a3a', bottom: '#e23a3a', bottomS: '#a82424', brow: '#2f1c10', watch: false, shoe: '#1d1d2c' }
  ].map(o => sheet(look('will', Object.assign({ watch: false }, o)), RUN_ANIMS));

  /* ---------- portraits (procedural, 32x32) ---------- */
  function portrait(o) {
    const S = 32, c = ARC.canvas(S, S), x = c.getContext('2d');
    const r = U.rng(o.seed || 1);
    const P2 = (i, j, col) => { x.fillStyle = col; x.fillRect(i, j, 1, 1); };
    const cx = 16, fy = 16;
    // shoulders / shirt
    for (let j = 24; j < S; j++) for (let i = 0; i < S; i++) {
      const half = 7 + (j - 24) * 1.6;
      if (Math.abs(i - cx + 0.5) < half) P2(i, j, i > cx + half * 0.5 || i < cx - half * 0.75 ? o.topS : o.top);
    }
    if (o.collar) for (let i = 13; i < 19; i++) P2(i, 24, o.topS);
    // neck
    for (let j = 21; j < 26; j++) for (let i = 13; i < 19; i++) P2(i, j, i > 16 ? o.skinS : o.skin);
    // hair blob (behind)
    if (o.frizzy) {
      for (let k = 0; k < 46; k++) {
        const a = Math.PI * (1.05 + r() * 0.9) - Math.PI * 0.05, rr = 9.5 + r() * 3.2;
        const hx = cx + Math.cos(a) * rr * 1.05, hy = fy - 1 + Math.sin(a) * rr * 0.95, rad = 2.5 + r() * 2.6;
        for (let j = Math.floor(hy - rad); j <= hy + rad; j++) for (let i = Math.floor(hx - rad); i <= hx + rad; i++) {
          if (i < 0 || j < 0 || i >= S || j >= S) continue;
          if ((i - hx) ** 2 + (j - hy) ** 2 <= rad * rad) P2(i, j, r() < 0.12 ? o.hairH : r() < 0.25 ? o.hairS : o.hair);
        }
      }
      // side volume down to the jaw
      for (let j = 10; j < 22; j++) for (let i = 4; i < 28; i++) { const d = Math.abs(i - cx + 0.5); if (d > 7 && d < 11.5 - (j - 10) * 0.25 && r() < 0.92) P2(i, j, r() < 0.2 ? o.hairS : o.hair); }
    } else {
      for (let j = 4; j < 17; j++) for (let i = 7; i < 26; i++) { const dx = (i - cx + 0.5) / 9, dy = (j - fy + 2) / 10; if (dx * dx + dy * dy < 1) P2(i, j, r() < 0.15 ? o.hairS : o.hair); }
    }
    // face
    for (let j = 8; j < 25; j++) for (let i = 0; i < S; i++) {
      const dx = (i - cx + 0.5) / 6.8, dy = (j - fy) / 8.2;
      const taper = j > fy + 2 ? 1 + (j - fy - 2) * (o.taper || 0.06) : 1;
      if (dx * dx * taper * taper + dy * dy < 1) P2(i, j, dx > 0.55 ? o.skinS : o.skin);
    }
    // ears
    P2(9, 16, o.skinS); P2(9, 17, o.skinS); P2(22, 16, o.skinS); P2(22, 17, o.skinS);
    // bangs
    for (let i = 10; i < 23; i++) { const top = 9 + Math.round(Math.abs(Math.sin(i * 1.7)) * (o.frizzy ? 2.4 : 2)); for (let j = 7; j < top; j++) P2(i, j, r() < 0.2 ? o.hairS : o.hair); }
    // brows, eyes, nose, mouth
    for (const ex of [12, 18]) { P2(ex, 13, o.brow); P2(ex + 1, 13, o.brow); P2(ex + 2, 13, o.brow); P2(ex, 15, '#ffffff'); P2(ex + 1, 15, o.eye); P2(ex + 2, 15, '#ffffff'); P2(ex + 1, 16, shadeOf(o.skin, 0.88)); }
    P2(16, 17, o.skinS); P2(16, 18, o.skinS); P2(17, 19, o.skinS); P2(15, 19, shadeOf(o.skin, 0.9));
    for (let i = 14; i < 19; i++) P2(i, 21, '#8a3a3a');
    P2(13, 20, '#8a3a3a'); P2(19, 20, '#8a3a3a');
    if (o.smile) for (let i = 15; i < 18; i++) P2(i, 22, '#c86a6a');
    outline(x, S, S);
    return c;
  }
  SPR.portraitJayson = portrait({ frizzy: true, seed: 11, hair: '#3a2618', hairS: '#24170e', hairH: '#6a4a32', skin: '#c39566', skinS: '#9f7448', eye: '#3a2414', brow: '#24170e', top: '#8d9097', topS: '#6a6d74', smile: true, collar: true });
  SPR.portraitJaysonPuff = portrait({ frizzy: true, seed: 12, hair: '#3a2618', hairS: '#24170e', hairH: '#6a4a32', skin: '#c39566', skinS: '#9f7448', eye: '#3a2414', brow: '#24170e', top: '#8d9097', topS: '#6a6d74', smile: true, collar: true });
  // the "puff" portrait gets an extra-large halo of hair
  (function () {
    const big = ARC.canvas(32, 32), x = big.getContext('2d'), r = U.rng(99);
    for (let k = 0; k < 70; k++) {
      const a = Math.PI * (1.0 + r() * 1.0), rr = 12 + r() * 3.5, hx = 16 + Math.cos(a) * rr, hy = 14 + Math.sin(a) * rr * 0.9, rad = 1.5 + r() * 2.2;
      for (let j = Math.floor(hy - rad); j <= hy + rad; j++) for (let i = Math.floor(hx - rad); i <= hx + rad; i++) if (i >= 0 && j >= 0 && i < 32 && j < 32 && (i - hx) ** 2 + (j - hy) ** 2 <= rad * rad) { x.fillStyle = r() < 0.25 ? '#24170e' : '#3a2618'; x.fillRect(i, j, 1, 1); }
    }
    outline(x, 32, 32);
    x.drawImage(SPR.portraitJaysonPuff, 0, 0);
    SPR.portraitJaysonPuff = big;
  })();
  SPR.portraitWill = portrait({ frizzy: false, seed: 5, hair: '#6b3f1f', hairS: '#4a2a14', skin: '#f2c29b', skinS: '#d49a72', eye: '#3d8fe0', brow: '#4a2a14', top: '#2f6fd6', topS: '#1f4c9c', taper: 0.16, smile: false });

  /* ---------- weapon icons (facing right) ---------- */
  const WP = {
    pea: { rows: ['..........', 'aaaaaaab..', 'cAAAAAAAbd', 'cccA......', '..cc......'], pal: { a: '#7ed957', A: '#4aa838', b: '#2a6a20', c: '#3a3a4a', d: '#b6ff8a' } },
    band: { rows: ['a.....a...', 'aa...aa...', '.aBBBa....', '..aaa.....', '..aa......'], pal: { a: '#a8743a', B: '#ff5a8a' } },
    dart: { rows: ['..aaaaaa..', 'bbbbbbbbbc', 'b.aa......', '..aa......', '..a.......'], pal: { a: '#ff8a1a', b: '#2a7ad8', c: '#ffdd44' } },
    frisbee: { rows: ['...aaaa...', '..abbbba..', 'ccccccccc.', 'cc.c......', '...c......'], pal: { a: '#ff4ad8', b: '#ffb0f0', c: '#4a4a5a' } },
    ricochet: { rows: ['..aaaaa...', 'aabbbbbbcc', 'aaaaaaa...', '.aa.......', '.a........'], pal: { a: '#2a5ad8', b: '#7ad8ff', c: '#ffffff' } },
    boomer: { rows: ['aa........', '.aa.......', '..aaa.....', '.aa.bbb...', 'aa..b.....'], pal: { a: '#ff8a1a', b: '#5a5a6a' } },
    spray: { rows: ['..cc......', '.bbbbbc...', 'aaaaaaaacc', 'aAAAAAa...', '.aa.......'], pal: { a: '#3a9aff', A: '#9ad8ff', b: '#ffffff', c: '#e0e0e0' } },
    baton: { rows: ['.....c....', 'aaaabbbbc.', 'aaaabbbb.c', '.....c....', '..........'], pal: { a: '#e03a3a', b: '#ffd23f', c: '#ffffaa' } },
    kick: { rows: ['..aa......', '..aaa.....', '..aaaaaa..', 'bbbbbbbbbc', '.c.c.c.c..'], pal: { a: '#ffd23f', b: '#c79a1e', c: '#ffffff' } },
    watch: { rows: ['...bb.....', '..aaaa....', '.aawwaa...', '.awwkwa...', '..aaaa....'], pal: { a: '#ffd23f', b: '#c79a1e', w: '#fff8e0', k: '#3a2a1a' } }
  };
  // New weapons share a handful of silhouettes, each with its own colors
  const SIL = {
    pistol: ['..........', 'aaaaaaab..', 'cAAAAAAAbd', 'cccA......', '..cc......'],
    smg: ['...b......', 'aaaaaaaaab', 'aAAAAAAAa.', '.cc.cc....', '.cc.......'],
    shotgun: ['..........', 'aaaaaaaaaa', 'bbbbbbbbbb', 'cccc......', 'cc........'],
    launcher: ['.aaaaaaa..', 'aAAAAAAAAb', 'aAAAAAAAAb', '.aaccaaa..', '...cc.....'],
    rifle: ['..........', 'aaaaaaaaab', '.cAAAAA...', '.cc.......', 'cc........'],
    orb: ['..aaa.....', '.aAAAa....', '.aAbAa....', '.aAAAa....', '..aaa.....'],
    blade: ['..a.a.a...', '.aAAAAAa..', 'aAAbbAAAa.', '.aAAAAAa..', '..a.a.a...'],
    cannon: ['aaa.......', 'aAAaaaaaab', 'aAAAAAAAAb', 'aAAaaaaaab', 'aaa.......'],
    staff: ['.......aa.', '......aAAa', 'bbbbbbbAAa', '.......aa.', '..........'],
    tank: ['.bb.......', 'bbbbaaaaab', 'bbbbAAAAAb', '.cc.......', '.cc.......'],
    paddle: ['.aaa......', 'aAAAa.....', 'aAAAabbbbb', '.aaa......', '..........'],
    plane: ['a.........', 'aaa.......', 'aAAAaa....', 'aaaAAAaaab', '...aaa....'],
    mine: ['..........', '..aaaa....', '.aAbbAa...', 'aaaaaaaa..', 'c......c..'],
    spear: ['..........', '.........b', 'aaaaaaaaAb', '.........b', '..........'],
    star: ['....a.....', '...aAa....', 'aaaAbAaaa.', '..aAAAa...', '.aa...aa..'],
    maraca: ['..aa......', '.aAAa.....', '.aAbabbbbb', '.aAAa.....', '..aa......']
  };
  const NW = {
    whistle: ['pistol', '#c8d0e8', '#ffffff', '#3a7aff', '#2a2a3a'], chalk: ['rifle', '#e8e8e0', '#ffffff', '#c8c8c0', '#5a4a3a'],
    pingpong: ['paddle', '#e03a3a', '#ff8a8a', '#8a5a32', '#3a2a1a'], shuttle: ['staff', '#f4f0d8', '#ffffff', '#8a6a40', '#3a2a1a'],
    clicker: ['pistol', '#3a7aff', '#8ac0ff', '#ffffff', '#1a2a5a'], stapler: ['smg', '#7a7a8a', '#b8b8c8', '#e03a3a', '#2a2a3a'],
    scatter: ['shotgun', '#ff8a3a', '#ffc08a', '#5a3a2a', '#3a2a1a'], balloon: ['orb', '#3a8ad8', '#8ad0ff', '#ffffff', '#1a3a6a'],
    homework: ['plane', '#e8e8f0', '#ffffff', '#3a7aff', '#8a8a9a'], tennis: ['launcher', '#a8d020', '#d8ff3a', '#ffffff', '#3a4a1a'],
    hurdlemine: ['mine', '#5a5a6a', '#9a9aa8', '#ff3d4a', '#2a2a3a'], cleat: ['launcher', '#d85a1a', '#ff9a5a', '#ffffff', '#3a2a1a'],
    javelin: ['spear', '#c8a870', '#f0d8a0', '#e8e8f0', '#5a4a3a'], pepper: ['tank', '#e03a2a', '#ff8a5a', '#3a8a3a', '#2a2a2a'],
    orbiter: ['orb', '#3a9a3a', '#9cf26b', '#ffffff', '#1a4a1a'], pointer: ['rifle', '#3a3a4a', '#6a6a7a', '#ff3d4a', '#1a1a2a'],
    discus: ['blade', '#8a8a9a', '#d8d8e8', '#ffd23f', '#3a3a4a'], confetti: ['launcher', '#c83ab8', '#ff8ae8', '#ffd23f', '#3a1a3a'],
    icebath: ['smg', '#3a9ac8', '#9ae8ff', '#ffffff', '#1a3a5a'], tesla: ['staff', '#2a8aa8', '#7af2ff', '#ffffff', '#1a2a3a'],
    hornet: ['smg', '#d8a810', '#ffd23f', '#2a2a2a', '#3a2a0a'], megaphone: ['cannon', '#d8c020', '#ffe95a', '#e03a3a', '#3a3a1a'],
    kickball: ['orb', '#d83a3a', '#ff8a8a', '#ffffff', '#5a1a1a'], dodgeball: ['orb', '#6a3ab8', '#b48cff', '#1a0a2a', '#2a1a4a'],
    thunder: ['staff', '#d8b810', '#ffe95a', '#ffffff', '#3a3a1a'], star: ['star', '#d8c040', '#fff6a0', '#ffffff', '#5a4a1a'],
    trophy: ['cannon', '#c89a1e', '#ffd23f', '#fff3b0', '#5a3a0a'], maraca: ['maraca', '#d83ab0', '#ff8ae0', '#ffd23f', '#3a1a2a'],
    solar: ['rifle', '#e8701a', '#ffb05a', '#fff3b0', '#5a2a0a'], anchor: ['staff', '#2ab8d8', '#3df2ff', '#ffffff', '#0a3a4a'],
    hairspray: ['tank', '#c8d8e8', '#ffffff', '#ff3d7f', '#5a6a7a']
  };
  for (const k of Object.keys(NW)) { const [sil, a, A, b, c] = NW[k]; WP[k] = { rows: SIL[sil], pal: { a, A, b, c, d: A } }; }
  SPR.weapons = {};
  for (const k of Object.keys(WP)) {
    const c = ARC.canvas(12, 7, x => map(x, WP[k].rows, WP[k].pal, 1, 1));
    outline(c.getContext('2d'), 12, 7);
    SPR.weapons[k] = c;
    SPR.weapons[k + '_flip'] = flipCanvas(c);
  }

  /* ---------- small helpers for games ---------- */
  SPR.helpers = { px, line, map, outline, flipCanvas, shadeOf };
  // Front arm for the armed Will (drawn at runtime pointing at the aim)
  SPR.drawAimArm = function (ctx, x, y, ang, flip, weaponKey, recoil) {
    const L = LOOKS.will;
    const sx = Math.round(x), sy = Math.round(y);
    const dx = Math.cos(ang), dy = Math.sin(ang);
    const len = 6 - (recoil || 0);
    const hx = sx + dx * len, hy = sy + dy * len;
    line(ctx, sx, sy, hx, hy, OUTLINE, 4);
    line(ctx, sx, sy, hx, hy, L.skin, 2);
    px(ctx, sx + dx * 3, sy + dy * 3, '#3df2ff');
    const w = SPR.weapons[weaponKey];
    if (w) {
      ctx.save();
      ctx.translate(Math.round(hx), Math.round(hy));
      const a = Math.round(ang / (Math.PI / 8)) * (Math.PI / 8);
      ctx.rotate(flip ? a - Math.PI : a);
      ctx.drawImage(flip ? SPR.weapons[weaponKey + '_flip'] : w, flip ? -10 : -2, -3);
      ctx.restore();
    }
  };
})();
