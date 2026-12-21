/* FINAL KICK — an endless cross-country runner */
(function () {
  'use strict';
  const ARC = window.ARC, U = ARC.U, SPR = ARC.SPR;
  const W = ARC.W, H = ARC.H, input = ARC.input, audio = ARC.audio;
  const G = 'kick';
  const txt = ARC.text, tiny = ARC.tiny;
  const RED = '#ff3b4a';
  const PX = 20;            // pixels per meter
  const PLX = 112;          // player's screen x
  const LANE_GAP = 24;
  // the key (or, in touch mode, the on-screen button) for an action, as shown in prompts
  const k = a => input.touchMode && ARC.TOUCH_LABELS ? ARC.TOUCH_LABELS[G][a] : ARC.keyName(ARC.save.settings.binds[G][a][0], true);

  const DIFFS = {
    jv: { key: 'jv', name: 'JV', sub: 'Easy', base: 7.4, gap: [170, 290], rivalCut: 0.35, tele: 1.05, rivals: 2, double: 0.08, score: 0.75, desc: ['Fewer obstacles, gentle rivals.', 'Score x0.75'] },
    varsity: { key: 'varsity', name: 'VARSITY', sub: 'Normal', base: 8.4, gap: [140, 250], rivalCut: 0.6, tele: 0.85, rivals: 3, double: 0.16, score: 1, desc: ['The full race.', 'Score x1'] },
    elite: { key: 'elite', name: 'ELITE', sub: 'Hard', base: 9.4, gap: [115, 210], rivalCut: 0.9, tele: 0.66, rivals: 4, double: 0.26, score: 1.6, desc: ['Fast, crowded, aggressive.', 'Score x1.6'] }
  };
  const DIFF_ORDER = ['jv', 'varsity', 'elite'];
  const TERRAIN = {
    grass: { name: 'OPEN FIELD', c: '#5aa83a', c2: '#4e9632', edge: '#3a7a26', speck: '#7ac85a', obs: [['root', 3], ['log', 1], ['rock', 1]] },
    mud: { name: 'MUDDY HILLS', c: '#7a5232', c2: '#6a4628', edge: '#4a3018', speck: '#9a6a42', obs: [['puddle', 4], ['root', 2], ['log', 1]], speed: 0.95 },
    forest: { name: 'FOREST TRAIL', c: '#5a6a2a', c2: '#4e5e24', edge: '#2e3a14', speck: '#8a7a3a', obs: [['root', 3], ['log', 2], ['branch', 3]] },
    gravel: { name: 'GRAVEL ROAD', c: '#9a948a', c2: '#948e84', edge: '#6a645a', speck: '#c8c0b4', obs: [['rock', 3], ['root', 1]] },
    creek: { name: 'CREEK CROSSING', c: '#5aa83a', c2: '#4e9632', edge: '#3a7a26', speck: '#7ac85a', obs: [['root', 2], ['rock', 1]] }
  };
  const OBS = {
    root: { w: 18, h: 6, kind: 'jump' },
    log: { w: 22, h: 10, kind: 'jump' },
    rock: { w: 14, h: 9, kind: 'jump' },
    branch: { w: 16, h: 0, kind: 'slide' },
    puddle: { w: 30, h: 0, kind: 'puddle' }
  };
  const JAYSON_LINES = ['hydrate!', "my hair can't take this humidity", 'water! get your water!', "you're doing amazing!", 'sorry, my hair is in the way', 'grab it, grab it!', 'stay hydrated, stay frizzy'];

  ARC.defineAchievements(G, [
    { id: 'k_sub5', name: 'Sub-5 Mile', desc: 'Reach 1,600 m in under 3:00.' },
    { id: 'k_draft', name: 'Drafting Pro', desc: 'Draft behind rivals for 30 seconds in one race.' },
    { id: 'k_mud', name: 'Mud Runner', desc: 'Run 400 m of mud in the rain without slipping.' },
    { id: 'k_ghost', name: 'Beat Your Ghost', desc: 'Run farther than your personal-best ghost.' },
    { id: 'k_nobonk', name: 'Never Bonk', desc: 'Pass the 3,000 m marker without bonking.' },
    { id: 'k_water', name: 'Hydration Station', desc: 'Grab 3 waters from Jayson in one race.', secret: true },
    { id: 'k_kick3', name: 'Triple Kick', desc: 'Use the Final Kick 3 times in one race.', secret: true }
  ]);

  /* ---------- shared background art ---------- */
  let BG = null;
  function bgArt() {
    if (BG) return BG;
    const hills = (col, base, amp, seed, trees) => ARC.canvas(512, 120, x => {
      const r = U.rng(seed);
      x.fillStyle = col;
      const p1 = r() * 6, p2 = r() * 6;
      for (let i = 0; i < 512; i += 2) {
        const h = base - Math.sin(i / 512 * Math.PI * 2 * 2 + p1) * amp - Math.sin(i / 512 * Math.PI * 2 * 5 + p2) * amp * 0.35;
        x.fillRect(i, Math.round(h), 2, 120 - Math.round(h));
      }
      if (trees) for (let i = 0; i < 40; i++) {
        const tx = (r() * 512) | 0, h = 8 + ((r() * 10) | 0);
        const gy = base - Math.sin(tx / 512 * Math.PI * 4 + p1) * amp - Math.sin(tx / 512 * Math.PI * 10 + p2) * amp * 0.35;
        for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((h - j) * 0.45)); x.fillRect(tx - w, Math.round(gy - j), w * 2, 1); }
      }
    });
    BG = { far: hills('#7a5a8a', 70, 14, 7, false), mid: hills('#4a5a5a', 86, 10, 9, true) };
    return BG;
  }
  function sky(ctx, w, h, t, weather) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    if (weather === 'rain') { g.addColorStop(0, '#2a3040'); g.addColorStop(1, '#6a7484'); }
    else if (weather === 'fog') { g.addColorStop(0, '#8a8c9a'); g.addColorStop(1, '#c8c4c0'); }
    else { g.addColorStop(0, '#2a1a4a'); g.addColorStop(0.45, '#b04a6a'); g.addColorStop(0.8, '#ff9a5a'); g.addColorStop(1, '#ffd27a'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  function crowd(ctx, x0, x1, gy, t, seed) {
    const r = U.rng(seed), cols = ['#e23a3a', '#2f6fd6', '#ffd23f', '#9cf26b', '#ff6ab0', '#f0f0f0', '#8a4ad8', '#ff8a2a'], skins = ['#f2c29b', '#c39566', '#8a5a3a', '#e8b48c'];
    for (let x = x0; x < x1; x += 4) {
      const c = cols[(r() * cols.length) | 0], s = skins[(r() * skins.length) | 0], ph = r() * 6, row = r() < 0.5 ? 0 : 3;
      const b = Math.sin(t * 9 + ph) > 0.6 ? -1 : 0;
      ctx.fillStyle = c; ctx.fillRect(x, gy - 5 - row + b, 3, 4);
      ctx.fillStyle = s; ctx.fillRect(x, gy - 8 - row + b, 3, 3);
      if (Math.sin(t * 7 + ph * 2) > 0.85) { ctx.fillStyle = s; ctx.fillRect(x + (ph > 3 ? 3 : -1), gy - 10 - row + b, 1, 3); }
    }
  }

  function create(api) {
    const save = ARC.save, ks = save.kick;
    if (!ks.dists) ks.dists = { jv: [], varsity: [], elite: [] };
    if (!ks.counters) ks.counters = {};
    const S = { scene: 'title', t: 0, sel: 0, paused: false, pauseSel: 0, diffSel: Math.max(0, DIFF_ORDER.indexOf(ks.lastDiff)), launchT: -1, gunT: 2, page: 0, achScroll: 0, go: null };
    let R = null;
    const diffKey = () => DIFF_ORDER[S.diffSel];
    audio.music('kickTitle', 0.6);

    function toScene(s) { S.scene = s; S.t = 0; S.sel = 0; input.mouse.moved = false; }

    /* ======================= Course generation ======================= */
    function startRace() {
      const D = DIFFS[diffKey()];
      ks.lastDiff = D.key; ARC.persist();
      const ghost = save.ghosts['kick_' + D.key] || null;
      R = {
        D, dk: D.key, t: 0, phase: 'ready', readyT: 0, d: 0, speed: 0, lane: 1, laneY: 1, z: 0, vz: 0, slideT: 0, stumbleT: 0, inv: 0, hits: 0,
        stamina: 100, bonkT: 0, bonked: false, surge: false, kick: 0, kickT: 0, kicks: 0, score: 0, mult: 1, passes: 0, perfects: 0, draftT: 0, drafting: false,
        waters: 0, splashT: 0, slipT: 0, markers: 0, markerTimes: [], weather: 'clear', weatherT: 0, mudRain: 0, runPh: 0,
        terrain: [], hills: [], obs: [], rivals: [], parts: [], nums: [], banner: null, genX: 0, terX: 0, hillX: 0, jays: null, nextJay: U.rand(18, 26),
        ghost, gIdx: 0, rec: { d: [], l: '' }, recT: 0, ghostBeat: false, trauma: 0, hint: null, hintsShown: {}, firstRace: (ks.counters.races || 0) < 2, dnfT: 0, lastHitT: -9,
        rainDrops: [], fogA: 0, rainA: 0, sub5: false
      };
      // terrain & hills
      addTerrain('grass', 0, 260 * PX);
      R.hills.push({ x0: 0, x1: 120 * PX, e0: 0, shape: 'flat', A: 0 });
      R.hillX = 120 * PX;
      R.genX = 70 * PX;
      // two rivals at the start line beside Will
      R.rivals.push(mkRival(0, 4, 1.0), mkRival(2, -2, 0.97));
      if (D.rivals > 2) R.rivals.push(mkRival(1, 60, 0.94));
      toScene('race');
      S.paused = false;
      audio.music(null);
      ks.counters.races = (ks.counters.races || 0) + 1;
      save.stats.kickRuns++; ARC.persist();
    }
    function addTerrain(type, x0, x1) { R.terrain.push({ type, x0, x1 }); R.terX = x1; if (type === 'creek') R.obs.push({ type: 'creek', x: (x0 + x1) / 2, lane: -1, w: 44, stones: U.randi(0, 2), done: false }); }
    function terrainAt(x) { for (let i = R.terrain.length - 1; i >= 0; i--) if (R.terrain[i].x0 <= x) return R.terrain[i]; return R.terrain[0]; }
    function extendTerrain() {
      while (R.terX < R.d * PX + 1400) {
        const m = R.markers;
        const pool = [['grass', 3], ['mud', 2], ['forest', 3], ['gravel', 2]];
        if (m >= 2) pool.push(['creek', 2]);
        let type = U.weighted(pool);
        const last = R.terrain[R.terrain.length - 1].type;
        if (type === last) type = U.weighted(pool);
        const len = (type === 'creek' ? U.rand(60, 90) : U.rand(140, 260)) * PX;
        addTerrain(type, R.terX, R.terX + len);
      }
      while (R.hillX < R.d * PX + 1400) {
        const prev = R.hills[R.hills.length - 1];
        const e0 = elevEnd(prev);
        const len = U.rand(26, 60) * PX;
        let shape = U.weighted([['flat', 2], ['up', 3], ['down', 3], ['roll', 2]]);
        if (e0 > 60 && shape === 'up') shape = 'down';
        if (e0 < -60 && shape === 'down') shape = 'up';
        R.hills.push({ x0: R.hillX, x1: R.hillX + len, e0, shape, A: shape === 'flat' ? 0 : U.rand(28, 52) });
        R.hillX += len;
      }
      while (R.terrain.length > 2 && R.terrain[1].x1 < R.d * PX - 400) R.terrain.shift();
      while (R.hills.length > 2 && R.hills[1].x1 < R.d * PX - 400) R.hills.shift();
    }
    function elevEnd(h) { return h.shape === 'up' ? h.e0 + h.A : h.shape === 'down' ? h.e0 - h.A : h.e0; }
    function elev(x) {
      let h = R.hills[0];
      for (let i = R.hills.length - 1; i >= 0; i--) if (R.hills[i].x0 <= x) { h = R.hills[i]; break; }
      const t = U.clamp((x - h.x0) / (h.x1 - h.x0), 0, 1), s = t * t * (3 - 2 * t);
      if (h.shape === 'up') return h.e0 + h.A * s;
      if (h.shape === 'down') return h.e0 - h.A * s;
      if (h.shape === 'roll') return h.e0 + h.A * 0.6 * Math.sin(Math.PI * t) ** 2;
      return h.e0;
    }
    function genObstacles() {
      const D = R.D, m = R.markers;
      while (R.genX < R.d * PX + 900) {
        const ter = terrainAt(R.genX), T = TERRAIN[ter.type];
        const shrink = Math.pow(0.93, m);
        R.genX += U.rand(D.gap[0], D.gap[1]) * shrink;
        // keep the creek clear
        if (R.obs.some(o => o.type === 'creek' && Math.abs(o.x - R.genX) < 70)) continue;
        let pool = T.obs.filter(o => (o[0] !== 'branch' || m >= 1 || R.genX > 500 * PX) && (o[0] !== 'rock' || m >= 1 || ter.type === 'gravel'));
        if (!pool.length) pool = [['root', 1]];
        const type = U.weighted(pool);
        const lane = U.randi(0, 2);
        R.obs.push({ type, x: R.genX, lane, done: false });
        if (m >= 1 && Math.random() < D.double + m * 0.03) {
          let l2 = (lane + U.randi(1, 2)) % 3;
          const t2 = U.weighted(pool);
          R.obs.push({ type: t2, x: R.genX + U.rand(-6, 6), lane: l2, done: false });
        }
      }
      R.obs = R.obs.filter(o => o.x > R.d * PX - 300);
    }

    /* ======================= Rivals ======================= */
    function mkRival(lane, dxM, spdMul) {
      return { x: R.d * PX + dxM * PX, lane, laneY: lane, tLane: lane, cutT: 0, cutting: false, spdMul, sheet: U.choice(SPR.runners), z: 0, vz: 0, slideT: 0, ph: Math.random() * 8, passed: dxM < 0, bumpedT: 0, think: U.rand(2, 5), aheadAtStart: dxM >= 0 };
    }
    function spawnRival() {
      const ahead = Math.random() < 0.55;
      const lane = U.randi(0, 2);
      const r = mkRival(lane, ahead ? U.rand(22, 30) : -U.rand(8, 12), ahead ? U.rand(0.86, 0.97) : U.rand(1.06, 1.14));
      r.passed = !ahead;
      R.rivals.push(r);
    }
    function updateRivals(dt) {
      const D = R.D, base = curBase();
      const px = R.d * PX;
      for (const r of R.rivals) {
        const target = base * r.spdMul * (R.phase === 'run' ? 1 : 0);
        // rivals in front block a little
        let spd = target;
        for (const o of R.rivals) if (o !== r && o.lane === r.lane && o.x > r.x && o.x - r.x < 18) spd = Math.min(spd, base * o.spdMul);
        // never run into Will from behind
        if (r.lane === Math.round(R.laneY) && r.x < px && px - r.x < 20 && R.z < 4) { if (!r.cutting && r.cutT <= 0) startCut(r, true); spd = Math.min(spd, R.speed * 0.98); }
        r.x += spd * PX * dt;
        r.ph += spd * dt * 1.6;
        // jump / slide over obstacles in their lane
        if (r.z <= 0) for (const o of R.obs) {
          const dx = o.x - r.x;
          if (dx > 0 && dx < 30 && (o.lane === r.lane || o.type === 'creek')) {
            const def = OBS[o.type];
            if (o.type === 'creek' || (def && def.kind === 'jump')) { if (o.type !== 'creek' || o.stones !== r.lane) r.vz = 240; }
            else if (def && def.kind === 'slide') r.slideT = 0.5;
          }
        }
        if (r.z > 0 || r.vz > 0) { r.vz -= 1300 * dt; r.z = Math.max(0, r.z + r.vz * dt); if (r.z === 0) r.vz = 0; }
        if (r.slideT > 0) r.slideT -= dt;
        // lane changes ("cuts") with a red-line telegraph
        r.think -= dt;
        if (R.phase === 'run' && r.think <= 0 && !r.cutting && r.cutT <= 0) {
          r.think = U.rand(2.2, 5) / (1 + R.markers * 0.15);
          const near = Math.abs(r.x - px) < 220;
          if (near && Math.random() < D.rivalCut * (0.5 + R.markers * 0.15)) startCut(r, false);
        }
        if (r.cutT > 0) { r.cutT -= dt; if (r.cutT <= 0) { r.lane = r.tLane; r.cutting = true; r.cutAnim = 0; } }
        if (r.cutting) {
          r.cutAnim += dt;
          r.laneY = U.approach(r.laneY, r.lane, dt / 0.18);
          if (r.laneY === r.lane) r.cutting = false;
          // cut into Will
          if (Math.abs(r.x - px) < 13 && Math.abs(R.laneY - r.laneY) < 0.5 && R.z < 6) hitPlayer('cut');
        }
        // pass detection
        if (!r.passed && r.x < px - 12) {
          r.passed = true; R.passes++;
          const clean = R.t - R.lastHitT > 2;
          addPts(100, PLX, laneScreenY(r.laneY) - 30, true);
          if (clean) addKick(12);
          audio.sfx('pass');
        }
        if (r.passed && r.x > px + 12 && r.spdMul > 1) r.passed = false;
      }
      R.rivals = R.rivals.filter(r => r.x > px - 260 && r.x < px + 720);
      const want = D.rivals + Math.min(2, R.markers);
      if (R.phase === 'run' && R.rivals.length < want && Math.random() < dt * 0.6) spawnRival();
    }
    function startCut(r, avoid) {
      const opts = [r.lane - 1, r.lane + 1].filter(l => l >= 0 && l <= 2 && !R.rivals.some(o => o !== r && o.lane === l && Math.abs(o.x - r.x) < 30));
      if (!opts.length) return;
      r.tLane = U.choice(opts);
      r.cutT = avoid ? 0.5 : R.D.tele * Math.max(0.7, 1 - R.markers * 0.05);
      r.cutDur = r.cutT;
      if (!avoid && Math.abs(r.x - R.d * PX) < 200) audio.sfx('tele-melee');
    }

    /* ======================= Player ======================= */
    function curBase() { return R.D.base + 0.6 * R.markers; }
    function laneScreenY(l, sx) { return groundTop(sx == null ? PLX : sx) + 16 + l * LANE_GAP; }
    function groundTop(sx) { const wx = R.d * PX - PLX + sx; return 116 - (elev(wx) - elev(R.d * PX)) * 0.55; }
    function slopeAt(x) { return (elev(x + 20) - elev(x - 20)) / 40; }
    function hitPlayer(why) {
      if (R.inv > 0 || R.kickT > 0 || R.phase !== 'run') return;
      R.hits++; R.lastHitT = R.t;
      R.stumbleT = 0.55; R.inv = 1.3; R.speed *= 0.5; R.slideT = 0; R.z = 0; R.vz = 0;
      R.trauma = Math.min(1, R.trauma + 0.6);
      R.mudRain = 0;
      audio.sfx('stumble');
      dust(PLX, laneScreenY(R.laneY), 10, '#c8b08a');
      addNum(PLX, laneScreenY(R.laneY) - 34, why === 'cut' ? 'CUT OFF!' : 'TRIPPED!', RED);
      if (R.hits >= 3) dnf();
    }
    function dnf() { R.phase = 'dnf'; R.dnfT = 0; audio.music(null); audio.sfx('gameover'); }
    function addKick(v) { if (R.kickT > 0) return; const was = R.kick; R.kick = Math.min(100, R.kick + v); if (was < 100 && R.kick >= 100) { audio.sfx('ach'); R.banner = { text: 'KICK READY!', sub: 'PRESS ' + k('kick'), t: 0, dur: 1.6, color: '#ffd23f' }; } }
    function addPts(v, x, y, show) { const pts = Math.round(v * R.mult * R.D.score); R.score += pts; if (show) addNum(x, y, '+' + pts, '#ffd23f'); }
    function addNum(x, y, text, color) { R.nums.push({ x, y, text, color, t: 0 }); }
    function dust(x, y, n, c) { for (let i = 0; i < n; i++) R.parts.push({ x: x + U.rand(-4, 4), y: y - 1, vx: U.rand(-60, 10), vy: U.rand(-40, -10), life: 0.45, max: 0.45, c: c || '#d8ccb8', s: 2, g: 120 }); }
    function splash(x, y) { for (let i = 0; i < 14; i++) R.parts.push({ x: x + U.rand(-6, 6), y, vx: U.rand(-60, 40), vy: U.rand(-120, -40), life: 0.5, max: 0.5, c: i % 2 ? '#5ab8ff' : '#d0f0ff', s: 2, g: 420 }); }
    function showHint(id, text) { if (!R.firstRace || R.hintsShown[id]) return; R.hintsShown[id] = true; R.hint = { text, t: 0 }; }

    function updateRace(dt) {
      R.t += dt;
      if (R.banner) { R.banner.t += dt; if (R.banner.t > R.banner.dur) R.banner = null; }
      if (R.hint) { R.hint.t += dt; if (R.hint.t > 3.2) R.hint = null; }
      for (const m of [R.weatherMsg, R.unlockMsg]) if (m) m.t += dt;
      R.trauma = Math.max(0, R.trauma - dt * 1.6);
      for (const n of R.nums) { n.t += dt; n.y -= 22 * dt; }
      R.nums = R.nums.filter(n => n.t < 0.9);
      for (const p of R.parts) { p.life -= dt; p.vy += (p.g || 0) * dt; p.x += (p.vx - (p.world ? 0 : 0)) * dt; p.y += p.vy * dt; }
      R.parts = R.parts.filter(p => p.life > 0);
      if (R.parts.length > 260) R.parts.splice(0, R.parts.length - 260);
      extendTerrain();
      if (R.phase === 'ready') {
        R.readyT += dt;
        if (R.readyT > 0.2 && !R.saidMarks) { R.saidMarks = true; audio.sfx('blipLow'); }
        if (R.readyT > 1.2 && !R.saidSet) { R.saidSet = true; audio.sfx('blipLow'); }
        if (R.readyT > 2.2) { R.phase = 'run'; R.t = 0; audio.sfx('gun'); audio.music('kick', 0.4); R.gunPuff = 0.6; R.trauma = 0.3; showHint('lanes', 'LANES  [' + k('laneUp') + '] [' + k('laneDown') + ']'); }
        updateRivals(dt);
        return;
      }
      if (R.gunPuff > 0) R.gunPuff -= dt;
      if (R.phase === 'dnf') {
        R.dnfT += dt;
        R.speed = U.approach(R.speed, 0, 9 * dt);
        R.d += R.speed * dt;
        updateRivals(dt);
        if (R.dnfT > 2.6) endRace();
        return;
      }
      genObstacles();
      const D = R.D;
      const px = R.d * PX;
      // input
      if (input.hit(G, 'laneUp') && R.lane > 0) { R.lane--; audio.sfx('select'); }
      if (input.hit(G, 'laneDown') && R.lane < 2) { R.lane++; audio.sfx('select'); }
      const slip = R.weather === 'rain' && terrainAt(px).type === 'mud';
      R.laneY = U.approach(R.laneY, R.lane, dt / (slip ? 0.3 : 0.14));
      const onGround = R.z <= 0 && R.vz <= 0;
      if (input.hit(G, 'jump') && onGround && R.stumbleT <= 0) { R.vz = 250; R.slideT = 0; R.jumpFrom = nextObstacleDist(); audio.sfx('jump'); dust(PLX, laneScreenY(R.laneY), 4); }
      if (input.hit(G, 'slide') && onGround && R.stumbleT <= 0 && R.slideT <= 0) { R.slideT = 0.55; audio.sfx('dash'); dust(PLX + 6, laneScreenY(R.laneY), 5); }
      if (R.vz !== 0 || R.z > 0) { R.vz -= 1300 * dt; R.z += R.vz * dt; if (R.z <= 0) { R.z = 0; R.vz = 0; audio.sfx('land'); dust(PLX, laneScreenY(R.laneY), 4); } }
      if (R.slideT > 0) R.slideT -= dt;
      if (R.stumbleT > 0) R.stumbleT -= dt;
      if (R.inv > 0) R.inv -= dt;
      // stamina & speed
      R.surge = input.down(G, 'surge') && R.bonkT <= 0 && R.stumbleT <= 0;
      if (R.t > 4) showHint('surge', 'HOLD [' + k('surge') + '] TO SURGE');
      const sl = slopeAt(px), up = sl > 0.05, down = sl < -0.05;
      R.drafting = false;
      for (const r of R.rivals) if (Math.round(r.laneY) === R.lane && r.x - px > 12 && r.x - px < 64 && R.z < 4) R.drafting = true;
      let st = 6;
      if (R.surge) st -= 22;
      if (up) st -= 8;
      if (down) st += 8;
      if (R.drafting) { st += 14; R.draftT += dt; if (R.draftT >= 30) ARC.unlock('k_draft'); if (Math.random() < 0.3) R.parts.push({ x: PLX + U.rand(-10, 14), y: laneScreenY(R.laneY) - U.rand(6, 26), vx: -160, vy: 0, life: 0.2, max: 0.2, c: 'rgba(255,255,255,.6)', s: 1, line: 6 }); }
      if (R.kickT > 0) st = Math.max(st, 0);
      if (R.bonkT > 0) { R.bonkT -= dt; st = 0; if (R.bonkT <= 0) R.stamina = 30; }
      else {
        R.stamina = U.clamp(R.stamina + st * dt, 0, 100);
        if (R.stamina <= 0) { R.bonkT = 3; R.bonked = true; audio.sfx('bonk'); R.banner = { text: 'BONK!', sub: 'OUT OF GAS', t: 0, dur: 1.6, color: RED }; }
      }
      if (R.kickT > 0) { R.kickT -= dt; if (R.kickT <= 0) { audio.setIntensity(0.5); } }
      else if (input.hit(G, 'kick')) {
        if (R.kick >= 100) {
          R.kickT = 5; R.kick = 0; R.kicks++; R.inv = Math.max(R.inv, 0.2);
          audio.sfx('swell'); audio.setIntensity(1);
          R.banner = { text: 'FINAL KICK!', sub: 'x3 SCORE', t: 0, dur: 1.4, color: '#ffd23f' };
          R.trauma = 0.4;
          if (R.kicks >= 3) ARC.unlock('k_kick3');
        } else audio.sfx('deny');
      }
      const ter = terrainAt(px);
      if (R.splashT > 0) R.splashT -= dt;
      if (R.slipT > 0) R.slipT -= dt;
      let target = curBase() * (R.surge ? 1.35 : 1) * (R.bonkT > 0 ? 0.6 : 1) * (R.kickT > 0 ? 1.5 : 1) * (up ? 0.93 : down ? 1.05 : 1) * (TERRAIN[ter.type].speed || 1) * (R.splashT > 0 ? 0.62 : 1) * (R.slipT > 0 ? 0.7 : 1) * (R.stumbleT > 0 ? 0.45 : 1) * (R.slideT > 0 ? 0.95 : 1);
      // blocked by the rival right in front
      for (const r of R.rivals) if (Math.round(r.laneY) === R.lane && r.x - px > 0 && r.x - px < 12 && R.z < 6 && R.kickT <= 0) target = Math.min(target, curBase() * r.spdMul);
      R.speed = U.approach(R.speed, target, (target > R.speed ? 7 : 12) * dt);
      const before = R.d;
      R.d += R.speed * dt;
      R.runPh += R.speed * dt * 1.55;
      R.mult = (R.surge ? 2 : 1) * (R.kickT > 0 ? 3 : 1);
      addPts(R.d - before, 0, 0, false);
      if (R.weather === 'rain' && ter.type === 'mud') { R.mudRain += R.d - before; if (R.mudRain >= 400) ARC.unlock('k_mud'); }
      // markers
      const nm = Math.floor(R.d / 1000);
      if (nm > R.markers) markerReached(nm);
      if (!R.sub5 && R.d >= 1600) { R.sub5 = true; if (R.t < 180) ARC.unlock('k_sub5'); }
      // collisions
      collide(px);
      // ghost
      updateGhost(dt);
      // Jayson
      updateJayson(dt, px);
      updateRivals(dt);
      // weather
      R.rainA = U.approach(R.rainA, R.weather === 'rain' ? 1 : 0, dt * 0.5);
      R.fogA = U.approach(R.fogA, R.weather === 'fog' ? 1 : 0, dt * 0.4);
      if (R.rainA > 0) for (let i = 0; i < 3 * R.rainA; i++) R.rainDrops.push({ x: U.rand(0, W + 60), y: -6, life: 0.6 });
      for (const d of R.rainDrops) { d.x -= 110 * dt; d.y += 420 * dt; d.life -= dt; }
      R.rainDrops = R.rainDrops.filter(d => d.life > 0 && d.y < H);
      if (R.kickT > 0 || R.surge) { if (Math.random() < (R.kickT > 0 ? 0.9 : 0.25)) R.parts.push({ x: W + 4, y: U.rand(20, H - 10), vx: -U.rand(500, 800), vy: 0, life: 0.6, max: 0.6, c: R.kickT > 0 ? 'rgba(255,230,140,.8)' : 'rgba(255,255,255,.45)', s: 1, line: U.randi(10, 26) }); }
      audio.setIntensity(R.kickT > 0 ? 1 : Math.min(0.9, 0.35 + R.markers * 0.08 + (R.surge ? 0.2 : 0)));
    }
    function nextObstacleDist() {
      const px = R.d * PX; let best = 999;
      for (const o of R.obs) { if (o.done) continue; if (o.lane !== R.lane && o.type !== 'creek') continue; const dx = o.x - (o.type === 'creek' ? o.w / 2 : OBS[o.type].w / 2) - px; if (dx > -4 && dx < best) best = dx; }
      return best;
    }
    function collide(px) {
      const lane = Math.round(R.laneY);
      const ly = laneScreenY(R.laneY);
      for (const o of R.obs) {
        if (o.done) continue;
        if (o.type === 'creek') {
          const x0 = o.x - o.w / 2, x1 = o.x + o.w / 2;
          if (px + 4 > x0 && px - 4 < x1 && R.z < 2 && lane !== o.stones) { if (!o.wet) { o.wet = true; R.splashT = 0.9; audio.sfx('splash'); splash(PLX, ly); addNum(PLX, ly - 34, 'SPLASH!', '#9ad8ff'); } }
          if (px - 4 > x1) { o.done = true; if (!o.wet) { addPts(40, PLX, ly - 34, true); addKick(8); audio.sfx('perfect'); } }
          continue;
        }
        const def = OBS[o.type];
        const x0 = o.x - def.w / 2, x1 = o.x + def.w / 2;
        if (o.lane === lane && px + 4 > x0 && px - 4 < x1) {
          if (def.kind === 'jump' && R.z < def.h) { o.done = true; hitPlayer('trip'); continue; }
          if (def.kind === 'slide' && R.slideT <= 0) { o.done = true; hitPlayer('branch'); continue; }
          if (def.kind === 'puddle' && R.z < 2 && !o.wet) {
            o.wet = true; splash(PLX, ly);
            if (R.weather === 'rain' && R.kickT <= 0) { R.slipT = 0.8; R.mudRain = 0; addNum(PLX, ly - 34, 'SLIP!', '#c8a070'); audio.sfx('bonk'); }
            else { R.splashT = 0.3; audio.sfx('splash'); }
          }
        }
        if (px - 4 > x1) {
          o.done = true;
          if (o.lane === lane && def.kind === 'jump' && R.z > 0) {
            if (R.jumpFrom != null && R.jumpFrom < 42) { R.perfects++; addPts(50, PLX, ly - 34, true); addNum(PLX, ly - 44, 'PERFECT', '#9cf26b'); addKick(8); audio.sfx('perfect'); }
            else { addPts(10, PLX, ly - 34, true); addKick(2); }
          } else if (o.lane === lane && def.kind === 'slide') { addPts(25, PLX, ly - 34, true); addKick(4); }
        }
        if (!o.hinted && o.x - px < 170 && o.x - px > 0) {
          o.hinted = true;
          if (def.kind === 'jump') showHint('jump', 'JUMP  [' + k('jump') + ']');
          else if (def.kind === 'slide') showHint('slide', 'SLIDE UNDER BRANCHES  [' + k('slide') + ']');
        }
      }
      if (R.kick >= 100) showHint('kick', 'KICK METER FULL!  PRESS [' + k('kick') + ']');
    }
    function markerReached(nm) {
      R.markers = nm;
      R.markerTimes.push(R.t);
      audio.sfx('marker');
      let sub = 'SPEED UP';
      if (R.ghost && R.ghost.m && R.ghost.m[nm - 1] != null) {
        const delta = R.t - R.ghost.m[nm - 1];
        sub = (delta <= 0 ? '-' : '+') + Math.abs(delta).toFixed(1) + 's vs PR';
        R.split = { delta, t: 0 };
      }
      R.banner = { text: (nm * 1000).toLocaleString('en-US') + ' M', sub, t: 0, dur: 2.2, color: '#ffffff', split: R.split ? R.split.delta : null };
      if (nm === 3 && !R.bonked) ARC.unlock('k_nobonk');
      // weather rolls
      if (nm >= 1) {
        const w = U.weighted([['clear', 2], ['rain', 1.2], ['fog', 1]]);
        if (w !== R.weather) { R.weather = w; R.weatherMsg = { text: w === 'rain' ? 'RAIN: MUD GETS SLIPPERY' : w === 'fog' ? 'FOG ROLLING IN' : 'SKIES CLEARING', t: 0 }; }
      }
      const unlocks = { 1: 'NEW: LOW BRANCHES & ROCKS', 2: 'NEW: CREEK CROSSINGS', 3: 'RIVALS GET PUSHY' };
      if (unlocks[nm]) R.unlockMsg = { text: unlocks[nm], t: 0 };
    }
    function updateGhost(dt) {
      R.recT += dt;
      if (R.recT >= 0.1) {
        R.recT -= 0.1;
        if (R.rec.d.length < 7000) { R.rec.d.push(Math.round(R.d * 10) / 10); R.rec.l += String(R.lane); }
      }
      const g = R.ghost;
      if (g && !R.ghostBeat && R.d > g.dist) { R.ghostBeat = true; ARC.unlock('k_ghost'); R.banner = { text: 'GHOST BEATEN!', sub: 'NEW DISTANCE PR', t: 0, dur: 2, color: '#3df2ff' }; audio.sfx('fanfare'); }
    }
    function ghostState() {
      const g = R.ghost; if (!g) return null;
      const f = R.t / 0.1, i = Math.floor(f);
      if (i >= g.d.length - 1) return { d: g.d[g.d.length - 1], lane: +g.l[g.l.length - 1], done: true };
      const a = g.d[i], b = g.d[i + 1];
      return { d: a + (b - a) * (f - i), lane: +g.l[i] };
    }
    function updateJayson(dt, px) {
      if (!R.jays) {
        R.nextJay -= dt;
        if (R.nextJay <= 0) { R.jays = { x: px + 460, line: U.choice(JAYSON_LINES), t: 0, given: false }; R.nextJay = U.rand(25, 40); }
        return;
      }
      const j = R.jays; j.t += dt;
      if (!j.given && px > j.x - 6) {
        j.given = true;
        if (R.lane === 0 && R.z < 14) {
          R.stamina = Math.min(100, R.stamina + 45); R.waters++;
          if (R.bonkT > 0) { R.bonkT = 0; R.stamina = Math.max(R.stamina, 45); }
          audio.sfx('gulp'); addNum(PLX, laneScreenY(0) - 34, '+STAMINA', '#5ab8ff');
          for (let i = 0; i < 8; i++) R.parts.push({ x: PLX + 6, y: laneScreenY(0) - 18, vx: U.rand(-80, -20), vy: U.rand(-80, -20), life: 0.5, max: 0.5, c: '#9ad8ff', s: 1, g: 300 });
          if (R.waters >= 3) ARC.unlock('k_water');
        } else j.missed = true;
      }
      if (px > j.x + 300) R.jays = null;
      if (j && j.x - px < 260 && j.x - px > 0) showHint('water', 'GRAB WATER: TOP LANE');
    }
    function endRace() {
      const D = R.D;
      save.stats.kickMeters += Math.floor(R.d);
      // save ghost if this was the farthest run
      const old = save.ghosts['kick_' + R.dk];
      if (!old || R.d > old.dist) save.ghosts['kick_' + R.dk] = { d: R.rec.d, l: R.rec.l, m: R.markerTimes.slice(), dist: Math.floor(R.d) };
      if (R.d > (ks.bestDist || 0)) ks.bestDist = Math.floor(R.d);
      const sRank = R.score > 0 ? ARC.scores.rank(ks.highs[R.dk], R.score) : -1;
      const dRank = R.d > 10 ? ARC.scores.rank(ks.dists[R.dk], Math.floor(R.d)) : -1;
      S.go = { stage: 'summary', t: 0, sRank, dRank, initials: sRank >= 0 || dRank >= 0 ? new ARC.Initials() : null, page: 0 };
      ARC.persist(true);
      toScene('gameover');
      audio.music('over', 0.5);
    }

    /* ======================= Scenes ======================= */
    function update(dt) {
      S.t += dt;
      S.gunT -= dt;
      if (S.gunT <= 0) { S.gunT = 4.5; if (S.scene === 'title' && S.launchT < 0 && S.t > 1) audio.sfx('gun'); }
      switch (S.scene) {
        case 'title': updTitle(dt); break;
        case 'menu': updMenu(); break;
        case 'diff': updDiff(); break;
        case 'scores': updScores(); break;
        case 'achs': updAchs(); break;
        case 'race': updRace(dt); break;
        case 'gameover': updGameover(dt); break;
      }
    }
    function updTitle(dt) {
      if (S.launchT >= 0) { S.launchT += dt; if (S.launchT > 1.0) { S.launchT = -1; toScene('menu'); } return; }
      if (S.t > 0.5 && input.anyPressed()) { S.launchT = 0; S.gunT = 0.01; audio.sfx('gun'); }
    }
    function menuItems() {
      return [{ label: 'RACE', id: 'race' }, { label: 'DIFFICULTY: ' + DIFFS[diffKey()].name, id: 'diff' }, { label: 'HIGH SCORES', id: 'scores' }, { label: 'ACHIEVEMENTS', id: 'achs' }, { label: 'SETTINGS', id: 'settings' }, { label: 'BACK TO HUB', id: 'hub' }];
    }
    function updMenu() {
      const items = menuItems();
      S.sel = ARC.menuNav(S.sel, items.length);
      const mm = ARC.menuMouse(items, S.sel, W / 2, 112, 14);
      S.sel = mm.sel;
      if (input.menu('back')) { audio.sfx('back'); api.exit(); return; }
      if (items[S.sel].id === 'diff' && (input.menu('left') || input.menu('right'))) { S.diffSel = (S.diffSel + (input.menu('left') ? 2 : 1)) % 3; audio.sfx('select'); }
      if (input.menu('confirm') || mm.click) {
        audio.sfx('confirm');
        const id = items[S.sel].id;
        if (id === 'race') startRace();
        else if (id === 'diff') { toScene('diff'); S.sel = S.diffSel; }
        else if (id === 'scores') { S.page = DIFF_ORDER.indexOf(diffKey()) * 2; toScene('scores'); }
        else if (id === 'achs') { S.achScroll = 0; toScene('achs'); }
        else if (id === 'settings') api.openSettings(() => {});
        else api.exit();
      }
    }
    function updDiff() {
      const items = DIFF_ORDER.map(d => ({ label: DIFFS[d].name }));
      S.sel = ARC.menuNav(S.sel, 3);
      const mm = ARC.menuMouse(items, S.sel, W / 2, 84, 18);
      S.sel = mm.sel;
      if (input.menu('back')) { audio.sfx('back'); toScene('menu'); S.sel = 1; return; }
      if (input.menu('confirm') || mm.click) { S.diffSel = S.sel; ks.lastDiff = diffKey(); ARC.persist(); audio.sfx('confirm'); toScene('menu'); S.sel = 1; }
    }
    function updScores() {
      if (input.menu('left') || (input.mouse.pressed && input.mouse.x < W / 2)) { S.page = (S.page + 5) % 6; audio.sfx('select'); }
      else if (input.menu('right') || input.mouse.pressed) { S.page = (S.page + 1) % 6; audio.sfx('select'); }
      if (input.menu('back') || input.menu('confirm')) { audio.sfx('back'); toScene('menu'); S.sel = 2; }
    }
    function updAchs() {
      if (input.menu('back') || input.menu('confirm') || input.mouse.pressed) { audio.sfx('back'); toScene('menu'); S.sel = 3; }
    }
    function pauseItems() { return [{ label: 'RESUME', id: 'resume' }, { label: 'SETTINGS', id: 'settings' }, { label: 'RESTART RACE', id: 'restart' }, { label: 'QUIT TO TITLE', id: 'quit' }]; }
    function updRace(dt) {
      if (S.paused) {
        const items = pauseItems();
        S.pauseSel = ARC.menuNav(S.pauseSel, items.length);
        const mm = ARC.menuMouse(items, S.pauseSel, W / 2, 96, 14);
        S.pauseSel = mm.sel;
        if (input.hit(G, 'pause') || input.menu('back')) { S.paused = false; audio.sfx('back'); return; }
        if (input.menu('confirm') || mm.click) {
          const id = items[S.pauseSel].id;
          audio.sfx('confirm');
          if (id === 'resume') S.paused = false;
          else if (id === 'settings') api.openSettings(() => {});
          else if (id === 'restart') startRace();
          else { R = null; S.paused = false; toScene('menu'); audio.music('kickTitle', 0.6); }
        }
        return;
      }
      if (input.hit(G, 'pause') && R.phase !== 'dnf') { S.paused = true; S.pauseSel = 0; audio.sfx('back'); return; }
      updateRace(dt);
    }
    function updGameover(dt) {
      const go = S.go; go.t += dt;
      if (go.stage === 'summary') {
        if (go.t > 0.8 && (input.menu('confirm') || input.mouse.pressed)) { audio.sfx('confirm'); go.stage = go.initials ? 'initials' : 'table'; go.t = 0; go.page = go.sRank >= 0 || go.dRank < 0 ? 0 : 1; }
      } else if (go.stage === 'initials') {
        go.initials.update(dt);
        if (go.initials.done) {
          const e = { name: go.initials.value, date: U.today() };
          if (go.sRank >= 0) go.sIdx = ARC.scores.insert(ks.highs[R.dk], Object.assign({ score: R.score, dist: Math.floor(R.d) }, e));
          if (go.dRank >= 0) go.dIdx = ARC.scores.insert(ks.dists[R.dk], Object.assign({ score: Math.floor(R.d), pts: R.score, time: R.t }, e));
          go.stage = 'table'; go.t = 0;
        }
      } else {
        if (input.menu('left') || input.menu('right')) { go.page = 1 - go.page; audio.sfx('select'); }
        const items = ['RACE AGAIN', 'MAIN MENU'];
        S.sel = ARC.menuNav(S.sel, 2);
        const mm = ARC.menuMouse(items, S.sel, W / 2, 196, 12);
        S.sel = mm.sel;
        if (go.t > 0.4 && (input.menu('confirm') || mm.click)) { audio.sfx('confirm'); if (S.sel === 0) startRace(); else { R = null; toScene('menu'); audio.music('kickTitle', 0.6); } }
      }
    }

    /* ======================= Rendering ======================= */
    function render(ctx) {
      ctx.imageSmoothingEnabled = false;
      switch (S.scene) {
        case 'title': drawTitle(ctx, true); break;
        case 'menu': drawTitle(ctx, false); drawMenu(ctx); break;
        case 'diff': drawTitle(ctx, false, true); drawDiff(ctx); break;
        case 'scores': drawTitle(ctx, false, true); drawScores(ctx, S.page, -1); break;
        case 'achs': drawTitle(ctx, false, true); drawAchs(ctx); break;
        case 'race': drawRace(ctx); if (S.paused) drawPause(ctx); break;
        case 'gameover': drawGameover(ctx); break;
      }
    }
    function drawTitle(ctx, full, dim) {
      const t = S.t + (S.scene !== 'title' ? 10 : 0);
      sky(ctx, W, 150, t, 'clear');
      // sun on the horizon
      ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.arc(300, 128, 26, Math.PI, 0); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,176,.25)'; ctx.beginPath(); ctx.arc(300, 128, 36, Math.PI, 0); ctx.fill();
      const bg = bgArt();
      ctx.drawImage(bg.far, -((t * 3) % 512), 50); ctx.drawImage(bg.far, 512 - ((t * 3) % 512), 50);
      ctx.drawImage(bg.mid, -((t * 6) % 512), 52); ctx.drawImage(bg.mid, 512 - ((t * 6) % 512), 52);
      // field
      ctx.fillStyle = '#4e9632'; ctx.fillRect(0, 140, W, H - 140);
      for (let i = 0; i < 12; i++) { ctx.fillStyle = i % 2 ? '#5aa83a' : '#529e36'; ctx.fillRect(0, 140 + i * 8, W, 8); }
      ctx.fillStyle = '#3a7a26'; ctx.fillRect(0, 140, W, 2);
      crowd(ctx, 0, W, 140, t, 3);
      // start line + arch
      ctx.fillStyle = '#ffffff'; ctx.fillRect(250, 146, 3, 79);
      for (let y = 146; y < H; y += 6) { ctx.fillStyle = '#1d1d2c'; ctx.fillRect(253, y, 3, 3); ctx.fillRect(256, y + 3, 3, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(256, y, 3, 3); ctx.fillRect(253, y + 3, 3, 3); }
      ctx.fillStyle = '#2a2a3a'; ctx.fillRect(240, 96, 4, 52); ctx.fillRect(266, 96, 4, 52);
      ctx.fillStyle = '#ff3d7f'; ctx.fillRect(226, 88, 58, 14); ctx.fillStyle = '#ffffff'; ctx.fillRect(226, 88, 58, 1);
      txt(ctx, 'START', 255, 91, { color: '#ffffff', align: 'center' });
      // runners on the line
      const go = S.launchT >= 0 ? S.launchT : -1;
      const lineup = [[SPR.runners[0], 162], [SPR.kickWill, 184], [SPR.runners[2], 206]];
      lineup.forEach(([sh, y], i) => {
        const x = 238 + (go >= 0 ? go * go * 380 * (i === 1 ? 1.1 : 1) : 0);
        if (go >= 0) SPR.draw(ctx, sh, 'run', Math.floor(go * 16 + i), x, y, false);
        else SPR.draw(ctx, sh, 'stand', Math.floor(t * 2 + i), x, y, false);
      });
      // the starter with the gun
      SPR.draw(ctx, SPR.jayson[1], 'idle', Math.floor(t * 2), 300, 214, true);
      ctx.fillStyle = '#2a2a3a'; ctx.fillRect(290, 186, 5, 2);
      if (S.gunT > 4.1 || (go >= 0 && go < 0.4)) { ctx.fillStyle = '#ffffff'; ctx.fillRect(285, 184, 4, 4); for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(230,230,240,' + (0.7 - i * 0.1) + ')'; ctx.fillRect(282 - i * 3 + Math.sin(t * 9 + i) * 2, 180 - i * 3, 4 + i, 4 + i); } }
      // title with speed lines
      const ty = full ? 26 : 10, sc = full ? 4 : 2;
      const tw = ARC.textWidth('FINAL KICK', sc);
      for (let i = 0; i < 14; i++) {
        const ly = ty + 2 + ((i * 37) % (8 * sc)), lx = W - ((t * 520 + i * 97) % (W + 160));
        ctx.fillStyle = i % 3 ? 'rgba(255,255,255,.35)' : 'rgba(255,210,63,.6)'; ctx.fillRect(lx, ly, 30 + (i * 13) % 40, 1);
      }
      txt(ctx, 'FINAL KICK', W / 2 + 3, ty + 3, { color: '#2a0a20', align: 'center', scale: sc });
      txt(ctx, 'FINAL KICK', W / 2, ty, { color: '#ffd23f', align: 'center', scale: sc, outline: '#c2502a' });
      if (full) tiny(ctx, 'AN ENDLESS CROSS-COUNTRY RACE', W / 2, ty + 8 * sc + 8, '#fff6d8', 'center');
      if (full && S.t > 0.5 && S.launchT < 0 && Math.floor(S.t * 2.2) % 2 === 0) txt(ctx, 'PRESS START', 110, 112, { color: '#ffffff', align: 'center', outline: '#2a0a20' });
      if (dim) { ctx.fillStyle = 'rgba(10,6,20,.74)'; ctx.fillRect(0, 0, W, H); }
    }
    function drawMenu(ctx) {
      const items = menuItems();
      ARC.panel(ctx, W / 2 - 104, 102, 208, items.length * 14 + 10, { fill: 'rgba(16,8,30,.88)', border: '#ffd23f' });
      ARC.drawMenu(ctx, items, S.sel, W / 2, 108, { gap: 14 });
      const D = DIFFS[diffKey()];
      if (items[S.sel].id === 'diff') tiny(ctx, '< ' + D.desc[0] + ' ' + D.desc[1] + ' >', W / 2, H - 9, '#fff6d8', 'center');
      else if (items[S.sel].id === 'race') tiny(ctx, 'BEST: ' + U.fmtNum(ks.bestDist || 0) + ' M', W / 2, H - 9, '#fff6d8', 'center');
    }
    function drawDiff(ctx) {
      txt(ctx, 'DIFFICULTY', W / 2, 56, { color: '#ffd23f', align: 'center', shadow: '#c2502a' });
      ARC.drawMenu(ctx, DIFF_ORDER.map(d => DIFFS[d].name), S.sel, W / 2, 84, { gap: 18 });
      const D = DIFFS[DIFF_ORDER[S.sel]];
      ARC.panel(ctx, 70, 150, W - 140, 40, { fill: '#160f2a', border: '#5d4a8a' });
      txt(ctx, D.sub.toUpperCase() + ' - START ' + D.base.toFixed(1) + ' M/S', W / 2, 156, { color: '#3df2ff', align: 'center' });
      tiny(ctx, D.desc[0], W / 2, 170, '#e8e0ff', 'center'); tiny(ctx, D.desc[1], W / 2, 178, '#e8e0ff', 'center');
    }
    function drawScores(ctx, page, hi) {
      const dk = DIFF_ORDER[page >> 1], byDist = page % 2 === 1;
      txt(ctx, byDist ? 'LONGEST RACES' : 'HIGH SCORES', W / 2, 12, { color: '#ffd23f', align: 'center', shadow: '#c2502a' });
      txt(ctx, '< ' + DIFFS[dk].name + ' >', W / 2, 28, { color: '#3df2ff', align: 'center' });
      const list = byDist ? ks.dists[dk] : ks.highs[dk];
      const hc = '#8d82ad';
      tiny(ctx, '#', 46, 44, hc, 'center'); tiny(ctx, 'NAME', 70, 44, hc);
      tiny(ctx, byDist ? 'DISTANCE' : 'SCORE', 200, 44, hc, 'right'); tiny(ctx, byDist ? 'SCORE' : 'DISTANCE', 280, 44, hc, 'right'); tiny(ctx, 'DATE', 300, 44, hc);
      for (let i = 0; i < 10; i++) {
        const e = list[i], y = 54 + i * 14;
        const col = i === hi ? (Math.floor(S.t * 6) % 2 ? '#ffd23f' : '#ffffff') : i === 0 ? '#ffd23f' : '#e8e0ff';
        txt(ctx, String(i + 1).padStart(2, ' '), 38, y, { color: col });
        if (e) {
          txt(ctx, e.name, 70, y, { color: col });
          txt(ctx, byDist ? U.fmtNum(e.score) + 'M' : U.fmtNum(e.score), 200, y, { color: col, align: 'right' });
          tiny(ctx, byDist ? U.fmtNum(e.pts || 0) : U.fmtNum(e.dist || 0) + ' M', 280, y + 1, '#c8bce8', 'right');
          tiny(ctx, e.date || '', 300, y + 1, '#c8bce8');
        } else txt(ctx, '---', 70, y, { color: '#4a4060' });
      }
      if (hi < 0) tiny(ctx, '< > SWITCH TABLE    ESC BACK', W / 2, H - 9, '#8d82ad', 'center');
      else tiny(ctx, '< > SCORE / DISTANCE', W / 2, 186, '#8d82ad', 'center');
    }
    function drawAchs(ctx) {
      txt(ctx, 'ACHIEVEMENTS', W / 2, 12, { color: '#ffd23f', align: 'center', shadow: '#c2502a' });
      const list = ARC.achDefs.filter(a => a.game === G);
      list.forEach((a, i) => {
        const on = !!save.ach[a.id], hide = a.secret && !on, y = 30 + i * 26;
        ARC.panel(ctx, 30, y, W - 60, 22, { fill: on ? '#2a2040' : '#140e24', border: on ? '#ffd23f' : '#3a2d63' });
        ctx.fillStyle = on ? '#ffd23f' : '#3a2d63'; ctx.fillRect(36, y + 5, 12, 12);
        txt(ctx, on ? '*' : hide ? '?' : ' ', 38, y + 7, { color: on ? '#3a2a00' : '#8d82ad' });
        txt(ctx, hide ? '???' : a.name, 54, y + 4, { color: on ? '#ffd23f' : '#c8bce8' });
        tiny(ctx, hide ? 'SECRET ACHIEVEMENT' : a.desc, 54, y + 14, on ? '#e8e0ff' : '#8d82ad');
      });
    }

    /* ---------- the race ---------- */
    function drawRace(ctx) {
      const px = R.d * PX, camX = px - PLX;
      let sx = 0, sy = 0;
      const sh = R.trauma * R.trauma * (save.settings.reduceShake ? 1.5 : 5);
      if (sh > 0.1) { sx = U.rand(-1, 1) * sh; sy = U.rand(-1, 1) * sh; }
      ctx.save(); ctx.translate(Math.round(sx), Math.round(sy));
      const top0 = groundTop(0), topP = groundTop(PLX);
      sky(ctx, W, 160, R.t, R.weather === 'clear' && R.rainA < 0.5 && R.fogA < 0.5 ? 'clear' : R.rainA > R.fogA ? 'rain' : 'fog');
      if (R.rainA < 0.6 && R.fogA < 0.6) { ctx.fillStyle = '#fff0b0'; ctx.beginPath(); ctx.arc(320, topP - 6, 20, Math.PI, 0); ctx.fill(); }
      const bg = bgArt();
      const o1 = -((camX * 0.08) % 512 + 512) % 512, o2 = -((camX * 0.2) % 512 + 512) % 512;
      ctx.drawImage(bg.far, o1, topP - 96); ctx.drawImage(bg.far, o1 + 512, topP - 96);
      ctx.drawImage(bg.mid, o2, topP - 90); ctx.drawImage(bg.mid, o2 + 512, topP - 90);
      drawGround(ctx, camX);
      drawSideline(ctx, camX);
      // depth-sorted things: obstacles, rivals, ghost, Will, Jayson
      const things = [];
      for (const o of R.obs) {
        const s = o.x - camX; if (s < -60 || s > W + 60) continue;
        if (o.type === 'creek') continue;
        things.push({ y: laneScreenY(o.lane, s) - (o.type === 'branch' ? 0.5 : 0.2), draw: () => drawObstacle(ctx, o, s) });
      }
      for (const r of R.rivals) {
        const s = r.x - camX; if (s < -30 || s > W + 30) continue;
        things.push({ y: laneScreenY(r.laneY, s), draw: () => drawRival(ctx, r, s) });
      }
      const gs = ghostState();
      if (gs) { const s = PLX + (gs.d - R.d) * PX; if (s > -20 && s < W + 20) things.push({ y: laneScreenY(gs.lane, s) - 0.1, draw: () => drawGhost(ctx, gs, s) }); }
      things.push({ y: laneScreenY(R.laneY), draw: () => drawWill(ctx) });
      things.sort((a, b) => a.y - b.y);
      for (const th of things) th.draw();
      // particles
      for (const p of R.parts) {
        ctx.globalAlpha = Math.min(1, p.life / p.max * 1.5);
        ctx.fillStyle = p.c;
        if (p.line) ctx.fillRect(Math.round(p.x), Math.round(p.y), p.line, 1); else ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
      }
      ctx.globalAlpha = 1;
      for (const n of R.nums) { ctx.globalAlpha = U.clamp(1 - (n.t - 0.6) / 0.3, 0, 1); tiny(ctx, n.text, n.x, n.y, n.color, 'center'); }
      ctx.globalAlpha = 1;
      // weather overlays
      if (R.rainA > 0) {
        ctx.fillStyle = 'rgba(20,30,60,' + (0.22 * R.rainA) + ')'; ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(200,220,255,.55)';
        for (const d of R.rainDrops) { ctx.fillRect(Math.round(d.x), Math.round(d.y), 1, 4); ctx.fillRect(Math.round(d.x) - 1, Math.round(d.y) + 4, 1, 2); }
      }
      if (R.fogA > 0) {
        const g = ctx.createLinearGradient(170, 0, 330, 0);
        g.addColorStop(0, 'rgba(220,220,226,0)'); g.addColorStop(1, 'rgba(220,220,226,' + (0.94 * R.fogA) + ')');
        ctx.fillStyle = g; ctx.fillRect(170, 0, 160, H);
        ctx.fillStyle = 'rgba(220,220,226,' + (0.94 * R.fogA) + ')'; ctx.fillRect(330, 0, W - 330, H);
      }
      if (R.kickT > 0) { ctx.fillStyle = 'rgba(255,210,63,' + (0.08 + 0.05 * Math.sin(R.t * 12)) + ')'; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
      drawHUD(ctx);
      if (R.phase === 'ready') drawReady(ctx);
      if (R.banner) drawBanner(ctx, R.banner);
      if (R.hint && !R.banner) { const a = U.clamp(Math.min(R.hint.t / 0.2, (3.2 - R.hint.t) / 0.4), 0, 1); ctx.globalAlpha = a; const w = R.hint.text.length * 8 + 16; ARC.panel(ctx, W / 2 - w / 2, 58, w, 16, { fill: '#160f2a', border: '#ffd23f' }); txt(ctx, R.hint.text, W / 2, 62, { color: '#ffffff', align: 'center' }); ctx.globalAlpha = 1; }
      const msgs = [R.unlockMsg, R.weatherMsg].filter(m => m && m.t < 3.5);
      msgs.forEach((m, i) => { ctx.globalAlpha = U.clamp((3.5 - m.t) / 0.4, 0, 1); tiny(ctx, m.text, W / 2, 80 + i * 9, '#fff6d8', 'center'); ctx.globalAlpha = 1; });
      if (R.phase === 'dnf' && R.dnfT > 0.7) { ctx.fillStyle = 'rgba(20,0,8,' + Math.min(0.6, (R.dnfT - 0.7)) + ')'; ctx.fillRect(0, 0, W, H); txt(ctx, 'DNF', W / 2, H / 2 - 12, { color: RED, align: 'center', scale: 3, outline: '#000' }); tiny(ctx, 'DID NOT FINISH', W / 2, H / 2 + 16, '#ffd0d0', 'center'); }
    }
    function drawGround(ctx, camX) {
      for (let s = 0; s < W; s += 2) {
        const wx = camX + s, top = Math.round(groundTop(s));
        const T = TERRAIN[terrainAt(wx).type];
        ctx.fillStyle = T.edge; ctx.fillRect(s, top - 2, 2, 3);
        ctx.fillStyle = (Math.floor(wx / 40) % 2) ? T.c : T.c2; ctx.fillRect(s, top + 1, 2, H - top);
        const hsh = ((wx * 2654435761) >>> 0) % 97;
        if (hsh < 9) { ctx.fillStyle = T.speck; ctx.fillRect(s, top + 6 + (hsh * 7) % 64, 1, 1); }
        if (hsh > 90 && T === TERRAIN.grass) { ctx.fillStyle = T.edge; ctx.fillRect(s, top - 4, 1, 2); }
        // the middle lane is a worn path; chalk marks split the lanes
        ctx.fillStyle = 'rgba(0,0,0,.07)'; ctx.fillRect(s, top + 28, 2, LANE_GAP);
        if (Math.floor(wx / 8) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(s, top + 28, 2, 1); ctx.fillRect(s, top + 28 + LANE_GAP, 2, 1); }
        // course tape along the near side
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(s, top + 82, 2, H - top - 82);
        ctx.fillStyle = Math.floor(wx / 6) % 2 ? '#ff3b4a' : '#ffffff'; ctx.fillRect(s, top + 80, 2, 1);
        if (((wx % 96) + 96) % 96 < 2) { ctx.fillStyle = '#3a2a1a'; ctx.fillRect(s, top + 76, 2, 10); }
      }
      // creek water bands
      for (const o of R.obs) {
        if (o.type !== 'creek') continue;
        const s0 = Math.round(o.x - o.w / 2 - camX), s1 = Math.round(o.x + o.w / 2 - camX);
        if (s1 < 0 || s0 > W) continue;
        for (let s = Math.max(0, s0); s < Math.min(W, s1); s += 2) {
          const top = Math.round(groundTop(s));
          ctx.fillStyle = '#3a7ac8'; ctx.fillRect(s, top + 1, 2, H - top);
          if ((Math.floor((s + camX) / 6 + R.t * 6) % 5) === 0) { ctx.fillStyle = '#9ad8ff'; ctx.fillRect(s, top + 4 + ((s * 13) % 60), 2, 1); }
        }
        ctx.fillStyle = '#2a5a9a'; ctx.fillRect(Math.max(0, s0), Math.round(groundTop(Math.max(0, s0))) + 1, 2, 120); ctx.fillRect(Math.min(W, s1) - 2, Math.round(groundTop(Math.min(W, s1))) + 1, 2, 120);
        // stepping stones
        for (let i = 0; i < 3; i++) {
          const sx = s0 + 6 + i * 13, y = laneScreenY(o.stones, sx);
          ctx.fillStyle = '#2a2a32'; ctx.fillRect(sx - 1, y - 3, 10, 5);
          ctx.fillStyle = '#9a9aa8'; ctx.fillRect(sx, y - 3, 8, 3); ctx.fillStyle = '#c8c8d0'; ctx.fillRect(sx + 1, y - 3, 4, 1);
        }
      }
    }
    function drawSideline(ctx, camX) {
      // forest trunks along the top edge, crowds near markers, marker signs
      for (let s = -40; s < W + 40; s += 4) {
        const wx = camX + s;
        const T = terrainAt(wx).type;
        const top = groundTop(s);
        if (T === 'forest' && ((wx / 4) | 0) % 13 === 0) {
          ctx.fillStyle = '#3a2416'; ctx.fillRect(Math.round(s), Math.round(top - 46), 5, 46);
          ctx.fillStyle = '#2a4a1e'; ctx.fillRect(Math.round(s) - 8, Math.round(top - 60), 21, 18); ctx.fillStyle = '#3a6a26'; ctx.fillRect(Math.round(s) - 5, Math.round(top - 62), 14, 8);
        }
      }
      const mStart = Math.floor(camX / (1000 * PX)), mEnd = Math.floor((camX + W) / (1000 * PX));
      for (let m = Math.max(1, mStart); m <= mEnd + 1; m++) {
        const s = m * 1000 * PX - camX;
        if (s < -80 || s > W + 80) continue;
        const top = groundTop(Math.max(0, Math.min(W, s)));
        crowd(ctx, Math.round(s - 70), Math.round(s - 10), Math.round(top), R.t, m * 7);
        crowd(ctx, Math.round(s + 12), Math.round(s + 60), Math.round(top), R.t, m * 7 + 1);
        ctx.fillStyle = '#2a2a3a'; ctx.fillRect(Math.round(s), Math.round(top - 30), 2, 30);
        ARC.panel(ctx, s - 14, top - 40, 30, 12, { fill: '#ffffff', border: '#1d1d2c', shadow: 'rgba(0,0,0,.3)' });
        tiny(ctx, m + 'K', s + 1, top - 37, '#c2502a', 'center');
        // finish-style line across the lanes
        for (let l = 0; l < 3; l++) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(Math.round(s), Math.round(laneScreenY(l, s)) - 3, 2, 6); }
      }
      // start line at 0
      const s0 = -camX;
      if (s0 > -60 && s0 < W + 60) {
        const top = groundTop(Math.max(0, Math.min(W, s0)));
        crowd(ctx, 0, Math.max(0, Math.round(s0 + 120)), Math.round(top), R.t, 3);
        for (let y = Math.round(top + 2); y < H; y += 4) { ctx.fillStyle = (y >> 2) % 2 ? '#ffffff' : '#1d1d2c'; ctx.fillRect(Math.round(s0) + 10, y, 3, 4); }
        if (R.phase === 'ready' || R.gunPuff > 0) {
          SPR.draw(ctx, SPR.jayson[1], 'idle', 0, s0 + 50, top + 2, true);
          if (R.gunPuff > 0) for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(230,230,240,' + (R.gunPuff - i * 0.08) + ')'; ctx.fillRect(s0 + 40 - i * 3, top - 30 - i * 3, 4 + i, 4 + i); }
        }
      }
      // Jayson with the water cup
      if (R.jays) {
        const j = R.jays, s = j.x - camX;
        if (s > -30 && s < W + 30) {
          const top = groundTop(Math.max(0, Math.min(W, s)));
          const frizz = R.weather === 'rain' || R.weather === 'fog' ? 2 : 1;
          SPR.draw(ctx, SPR.jayson[frizz], j.given ? 'idle' : 'cup', Math.floor(R.t * 4), s, top + 4, true);
          // folding table with cups
          ctx.fillStyle = '#5a3a20'; ctx.fillRect(Math.round(s) + 8, Math.round(top - 8), 18, 2); ctx.fillRect(Math.round(s) + 9, Math.round(top - 6), 1, 8); ctx.fillRect(Math.round(s) + 24, Math.round(top - 6), 1, 8);
          for (let i = 0; i < 3; i++) { ctx.fillStyle = '#f0f0f0'; ctx.fillRect(Math.round(s) + 10 + i * 5, Math.round(top - 12), 3, 4); ctx.fillStyle = '#5ab8ff'; ctx.fillRect(Math.round(s) + 10 + i * 5, Math.round(top - 12), 3, 1); }
          if (!j.given && s < W - 10) {
            const w = j.line.length * 4 + 8, bx = U.clamp(s - w / 2, 2, W - w - 2), by = top - 52;
            ARC.panel(ctx, bx, by, w, 11, { fill: '#ffffff', border: '#1d1d2c', shadow: 'rgba(0,0,0,.25)' });
            ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.round(s) - 1, Math.round(by + 11), 3, 3);
            tiny(ctx, j.line.toUpperCase(), bx + w / 2, by + 3, '#1d1d2c', 'center');
          }
        }
      }
    }
    function drawObstacle(ctx, o, s) {
      const y = Math.round(laneScreenY(o.lane, s)), x = Math.round(s);
      ctx.fillStyle = 'rgba(0,0,0,.2)';
      switch (o.type) {
        case 'root':
          ctx.fillRect(x - 9, y - 1, 18, 2);
          ctx.fillStyle = '#4a2e1a'; ctx.fillRect(x - 9, y - 3, 4, 3); ctx.fillRect(x - 6, y - 5, 5, 3); ctx.fillRect(x - 1, y - 6, 4, 3); ctx.fillRect(x + 3, y - 5, 4, 3); ctx.fillRect(x + 6, y - 3, 3, 3);
          ctx.fillStyle = '#7a5232'; ctx.fillRect(x - 5, y - 5, 3, 1); ctx.fillRect(x, y - 6, 3, 1); ctx.fillRect(x + 4, y - 5, 2, 1);
          break;
        case 'log':
          ctx.fillRect(x - 11, y - 1, 22, 2);
          ctx.fillStyle = '#2a1a0e'; ctx.fillRect(x - 11, y - 10, 22, 10);
          ctx.fillStyle = '#6a4226'; ctx.fillRect(x - 10, y - 9, 20, 8);
          ctx.fillStyle = '#8a5a32'; ctx.fillRect(x - 10, y - 9, 20, 2);
          ctx.fillStyle = '#c8a070'; ctx.fillRect(x + 6, y - 9, 4, 8); ctx.fillStyle = '#8a5a32'; ctx.fillRect(x + 7, y - 7, 2, 4);
          break;
        case 'rock':
          ctx.fillRect(x - 7, y - 1, 14, 2);
          ctx.fillStyle = '#3a3a44'; ctx.fillRect(x - 7, y - 8, 14, 8); ctx.fillRect(x - 5, y - 10, 9, 2);
          ctx.fillStyle = '#8a8a96'; ctx.fillRect(x - 6, y - 8, 12, 7); ctx.fillRect(x - 4, y - 9, 7, 1);
          ctx.fillStyle = '#b8b8c4'; ctx.fillRect(x - 4, y - 8, 4, 2);
          break;
        case 'puddle': {
          const wet = R.weather === 'rain';
          ctx.fillStyle = '#4a3018'; ctx.fillRect(x - 15, y - 3, 30, 5); ctx.fillRect(x - 12, y - 4, 24, 7);
          ctx.fillStyle = wet ? '#6a7a9a' : '#5a4230'; ctx.fillRect(x - 13, y - 2, 26, 3);
          ctx.fillStyle = wet ? '#aac0e0' : '#8a6a4a'; ctx.fillRect(x - 8, y - 2, 6, 1);
          break;
        }
        case 'branch': {
          // a low branch at head height: slide under it
          const by = y - 22;
          ctx.fillRect(x - 10, y - 1, 20, 2);
          ctx.fillStyle = '#3a2416'; ctx.fillRect(x - 12, by, 24, 4); ctx.fillRect(x + 8, by - 26, 4, 28);
          ctx.fillStyle = '#5a3a22'; ctx.fillRect(x - 12, by, 24, 1);
          ctx.fillStyle = '#3a6a26'; ctx.fillRect(x - 14, by - 3, 6, 4); ctx.fillRect(x - 6, by - 4, 5, 4); ctx.fillRect(x - 16, by + 2, 5, 4);
          ctx.fillStyle = '#5a9a3a'; ctx.fillRect(x - 13, by - 3, 3, 2); ctx.fillRect(x - 5, by - 4, 3, 2);
          break;
        }
      }
    }
    function drawRival(ctx, r, s) {
      const y = laneScreenY(r.laneY, s);
      // cut telegraph: red line on the lane they're moving into
      if (r.cutT > 0) {
        const ty = laneScreenY(r.tLane, s), p = 1 - r.cutT / r.cutDur, blink = Math.floor(R.t * (10 + p * 14)) % 2;
        ctx.fillStyle = 'rgba(255,59,74,' + (0.2 + p * 0.35) + ')'; ctx.fillRect(Math.round(s - 16), Math.round(ty - 4), 48, 6);
        if (blink) { ctx.fillStyle = RED; ctx.fillRect(Math.round(s - 16), Math.round(ty - 4), 48, 1); ctx.fillRect(Math.round(s - 16), Math.round(ty + 1), 48, 1); }
        ctx.fillStyle = '#1a0006'; ctx.fillRect(Math.round(s - 5), Math.round(y - 40), 10, 11);
        ctx.fillStyle = blink ? '#ff2a3a' : '#ff6a72'; ctx.fillRect(Math.round(s - 4), Math.round(y - 39), 8, 9);
        txt(ctx, '!', Math.round(s - 4), Math.round(y - 39), { color: '#ffffff' });
        // arrow toward the target lane
        ctx.fillStyle = RED; const dir = r.tLane > r.lane ? 1 : -1; ctx.fillRect(Math.round(s + 12), Math.round(y - 14 + dir * 4), 2, 2); ctx.fillRect(Math.round(s + 11), Math.round(y - 14 + dir * 2), 4, 2);
      }
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(Math.round(s - 6), Math.round(y - 1), 12, 2);
      const anim = r.z > 0 ? 'jump' : r.slideT > 0 ? 'slide' : R.phase === 'ready' ? 'stand' : 'run';
      SPR.draw(ctx, r.sheet, anim, Math.floor(anim === 'run' ? r.ph : R.t * 2), s, y - r.z, false);
    }
    function drawGhost(ctx, gs, s) {
      ctx.globalAlpha = 0.4;
      SPR.draw(ctx, SPR.kickWill, 'run', Math.floor(R.runPh), s, laneScreenY(gs.lane, s), false, '#7ae8ff');
      ctx.globalAlpha = 1;
      tiny(ctx, 'PR', s, laneScreenY(gs.lane, s) - 32, 'rgba(122,232,255,.8)', 'center');
    }
    function drawWill(ctx) {
      const y = laneScreenY(R.laneY);
      ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.fillRect(PLX - 6 + Math.round(R.z / 6), Math.round(y - 1), 12 - Math.round(R.z / 4), 2);
      if (R.inv > 0 && R.kickT <= 0 && Math.floor(R.t * 18) % 2 === 0 && R.phase !== 'dnf') return;
      let anim = 'run', f = Math.floor(R.runPh);
      if (R.phase === 'ready') { anim = 'stand'; f = Math.floor(R.t * 2); }
      else if (R.phase === 'dnf') { anim = 'stumble'; f = R.dnfT > 0.3 ? 1 : 0; }
      else if (R.stumbleT > 0) { anim = 'stumble'; f = R.stumbleT > 0.3 ? 0 : 1; }
      else if (R.z > 0) anim = 'jump';
      else if (R.slideT > 0) anim = 'slide';
      if (R.kickT > 0) { SPR.draw(ctx, SPR.kickWill, anim, f, PLX - 3, y - R.z, false, '#ffd23f'); }
      SPR.draw(ctx, SPR.kickWill, anim, f, PLX, y - R.z, false, R.bonkT > 0 && Math.floor(R.t * 6) % 2 ? '#a8a8c8' : null);
      if (R.bonkT > 0) { for (let i = 0; i < 3; i++) { const a = R.t * 4 + i * 2.1; ctx.fillStyle = '#c8c8e8'; ctx.fillRect(Math.round(PLX + Math.cos(a) * 8), Math.round(y - 32 + Math.sin(a) * 2), 2, 2); } }
      if (R.drafting) tiny(ctx, 'DRAFT', PLX, y - 36, '#9ad8ff', 'center');
    }
    function drawReady(ctx) {
      const t = R.readyT;
      const word = t < 1.2 ? 'ON YOUR MARKS' : t < 2.2 ? 'SET' : 'GO!';
      txt(ctx, word, W / 2, 70, { color: t < 2.2 ? '#ffffff' : '#9cf26b', align: 'center', scale: 2, outline: '#000' });
    }
    function bar(ctx, x, y, w, v, col, back) { ctx.fillStyle = '#0c0816'; ctx.fillRect(x - 1, y - 1, w + 2, 6); ctx.fillStyle = back || '#2a2040'; ctx.fillRect(x, y, w, 4); ctx.fillStyle = col; ctx.fillRect(x, y, Math.round(w * U.clamp(v, 0, 1)), 4); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fillRect(x, y, Math.round(w * U.clamp(v, 0, 1)), 1); }
    function drawHUD(ctx) {
      ARC.panel(ctx, 4, 4, 112, 38, { fill: 'rgba(16,10,30,.86)', border: '#3a2d63' });
      // shoes = hits left
      for (let i = 0; i < 3; i++) {
        const x = 10 + i * 12, ok = i < 3 - R.hits;
        ctx.fillStyle = ok ? '#ff6a2a' : '#3a2d4a'; ctx.fillRect(x, 10, 8, 4); ctx.fillRect(x, 8, 4, 2);
        ctx.fillStyle = ok ? '#ffffff' : '#2a2040'; ctx.fillRect(x, 14, 9, 1);
      }
      tiny(ctx, R.bonkT > 0 ? 'BONK!' : R.surge ? 'SURGE' : '', 48, 9, R.bonkT > 0 ? RED : '#9cf26b');
      tiny(ctx, 'STAMINA', 10, 19, '#8d82ad');
      const sv = R.stamina / 100;
      bar(ctx, 44, 19, 66, R.bonkT > 0 ? 0 : sv, sv > 0.5 ? '#9cf26b' : sv > 0.25 ? '#ffd23f' : RED);
      tiny(ctx, 'KICK', 10, 29, '#8d82ad');
      const full = R.kick >= 100;
      bar(ctx, 44, 29, 66, R.kickT > 0 ? R.kickT / 5 : R.kick / 100, full || R.kickT > 0 ? (Math.floor(R.t * 8) % 2 ? '#ffd23f' : '#ffffff') : '#ffa83a');
      if (full && R.kickT <= 0) tiny(ctx, 'PRESS ' + k('kick'), 77, 35, '#ffd23f', 'center');
      // distance, score, time
      ARC.panel(ctx, W - 106, 2, 104, R.mult > 1 ? 46 : 36, { fill: 'rgba(16,10,30,.8)', border: '#3a2d63' });
      txt(ctx, U.fmtNum(R.d) + ' M', W - 6, 6, { color: '#ffffff', align: 'right', shadow: '#000' });
      txt(ctx, U.fmtNum(R.score), W - 6, 17, { color: '#ffd23f', align: 'right', shadow: '#000' });
      tiny(ctx, U.fmtTime(R.t) + '  ' + (R.speed * 3.6).toFixed(1) + ' KM/H', W - 6, 28, '#e8e0ff', 'right');
      if (R.mult > 1) txt(ctx, 'x' + R.mult, W - 6, 36, { color: R.mult >= 3 ? '#ff3d7f' : '#9cf26b', align: 'right', outline: '#000' });
      const gs = ghostState();
      if (gs && !R.ghostBeat) { const d = R.d - gs.d; tiny(ctx, 'VS PR ' + (d >= 0 ? '+' : '-') + Math.abs(d).toFixed(0) + ' M', W / 2, 6, d >= 0 ? '#9cf26b' : '#ff8a8a', 'center'); }
      const lbl = TERRAIN[terrainAt(R.d * PX).type].name + (R.weather !== 'clear' ? ' - ' + R.weather.toUpperCase() : '');
      ctx.fillStyle = 'rgba(16,10,30,.6)'; ctx.fillRect(W / 2 - lbl.length * 2 - 4, 12, lbl.length * 4 + 8, 9);
      tiny(ctx, lbl, W / 2, 14, '#e8e0ff', 'center');
    }
    function drawBanner(ctx, b) {
      const inA = U.clamp(b.t / 0.25, 0, 1), a = Math.min(inA, U.clamp((b.dur - b.t) / 0.3, 0, 1));
      const y = 52 + (1 - U.easeOutBack(inA)) * -24;
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(10,4,20,.65)'; ctx.fillRect(0, y - 6, W, 34);
      ctx.fillStyle = b.color || '#ffd23f'; ctx.fillRect(0, y - 6, W, 1); ctx.fillRect(0, y + 27, W, 1);
      txt(ctx, b.text, W / 2, y, { color: b.color || '#ffffff', align: 'center', scale: 2, outline: '#000' });
      if (b.sub) tiny(ctx, b.sub, W / 2, y + 19, b.split == null ? '#e8e0ff' : b.split <= 0 ? '#9cf26b' : '#ff8a8a', 'center');
      ctx.globalAlpha = 1;
    }
    function drawPause(ctx) {
      ctx.fillStyle = 'rgba(6,3,14,.72)'; ctx.fillRect(0, 0, W, H);
      txt(ctx, 'PAUSED', W / 2, 62, { color: '#ffd23f', align: 'center', scale: 2, outline: '#2a0a20' });
      const items = pauseItems();
      ARC.panel(ctx, W / 2 - 80, 88, 160, items.length * 14 + 10, { fill: '#160f2a', border: '#ffd23f' });
      ARC.drawMenu(ctx, items, S.pauseSel, W / 2, 94, { gap: 14 });
      tiny(ctx, DIFFS[R.dk].name + '  ' + U.fmtNum(R.d) + ' M  SCORE ' + U.fmtNum(R.score), W / 2, H - 14, '#8d82ad', 'center');
    }
    function drawGameover(ctx) {
      const go = S.go;
      sky(ctx, W, H, 0, 'clear');
      ctx.fillStyle = 'rgba(10,6,20,.78)'; ctx.fillRect(0, 0, W, H);
      if (go.stage === 'summary') {
        txt(ctx, 'RACE RESULTS', W / 2, 10, { color: '#ffd23f', align: 'center', scale: 2, outline: '#2a0a20' });
        txt(ctx, DIFFS[R.dk].name, W / 2, 30, { color: '#3df2ff', align: 'center' });
        const g = R.ghost;
        const rows = [['DISTANCE', U.fmtNum(R.d) + ' M'], ['SCORE', U.fmtNum(R.score)], ['TIME', U.fmtTime(R.t)], ['AVG SPEED', (R.d / Math.max(1, R.t) * 3.6).toFixed(1) + ' KM/H'], ['RIVALS PASSED', String(R.passes)], ['PERFECT JUMPS', String(R.perfects)], ['FINAL KICKS', String(R.kicks)], ['WATERS', String(R.waters)], ['DRAFTING', R.draftT.toFixed(0) + 'S'], ['VS PR', g ? ((R.d >= g.dist ? '+' : '-') + U.fmtNum(Math.abs(R.d - g.dist)) + ' M') : 'FIRST RACE']];
        rows.forEach((r, i) => {
          if (go.t < 0.15 + i * 0.08) return;
          const col = i % 2, y = 48 + (i >> 1) * 13, x0 = col ? 208 : 20, x1 = col ? 380 : 192;
          txt(ctx, r[0], x0, y, { color: '#8d82ad' });
          if (r[1].length > 9) tiny(ctx, r[1], x1, y + 1, '#ffffff', 'right'); else txt(ctx, r[1], x1, y, { color: '#ffffff', align: 'right' });
        });
        ctx.fillStyle = '#3a2d63'; ctx.fillRect(200, 46, 1, 62);
        SPR.draw(ctx, SPR.kickWill, go.sRank >= 0 || go.dRank >= 0 ? 'victory' : 'stand', Math.floor(S.t * 2), W / 2 - 40, 170, false);
        SPR.draw(ctx, SPR.jayson[2], 'cup', Math.floor(S.t * 3), W / 2 + 10, 170, true);
        tiny(ctx, '"GOOD RACE. HYDRATE."', W / 2 + 10, 136, '#9ad8ff', 'center');
        if ((go.sRank >= 0 || go.dRank >= 0) && Math.floor(S.t * 4) % 2) txt(ctx, go.sRank >= 0 ? 'NEW HIGH SCORE!' : 'NEW DISTANCE RECORD!', W / 2, 184, { color: '#ff3d7f', align: 'center', outline: '#000' });
        if (go.t > 0.8) tiny(ctx, 'PRESS ENTER', W / 2, H - 9, Math.floor(S.t * 2) % 2 ? '#ffffff' : '#8d82ad', 'center');
      } else if (go.stage === 'initials') {
        txt(ctx, go.sRank >= 0 ? 'NEW HIGH SCORE!' : 'NEW DISTANCE RECORD!', W / 2, 40, { color: '#ffd23f', align: 'center', scale: 2, outline: '#c2502a' });
        txt(ctx, U.fmtNum(R.score) + '  /  ' + U.fmtNum(R.d) + ' M', W / 2, 70, { color: '#ffffff', align: 'center' });
        txt(ctx, 'ENTER YOUR INITIALS', W / 2, 96, { color: '#3df2ff', align: 'center' });
        go.initials.render(ctx, W / 2, 124);
        tiny(ctx, 'TYPE LETTERS OR USE ARROWS   ENTER TO CONFIRM', W / 2, 176, '#8d82ad', 'center');
      } else {
        const page = DIFF_ORDER.indexOf(R.dk) * 2 + go.page;
        drawScores(ctx, page, go.page === 0 ? (go.sIdx != null ? go.sIdx : -1) : (go.dIdx != null ? go.dIdx : -1));
        ARC.drawMenu(ctx, ['RACE AGAIN', 'MAIN MENU'], S.sel, W / 2, 196, { gap: 12 });
      }
    }

    return {
      update, render,
      autoPause() { if (S.scene === 'race' && !S.paused) { S.paused = true; S.pauseSel = 0; } },
      isPaused() { return S.paused || S.scene !== 'race'; },
      destroy() { audio.music(null); }
    };
  }

  /* ======================= Hub cabinet art ======================= */
  function marquee(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a1a4a'); g.addColorStop(0.6, '#c84a5a'); g.addColorStop(1, '#ffb05a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 9; i++) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect((i * 37) % w, 4 + (i * 11) % 28, 14 + (i * 7) % 18, 1); }
    ARC.text(ctx, 'FINAL', w / 2, 4, { color: '#ffd23f', align: 'center', outline: '#2a0a20' });
    ARC.text(ctx, 'KICK', w / 2, 19, { color: '#ffffff', align: 'center', outline: '#c2502a' });
  }
  function attract(ctx, t) {
    sky(ctx, 160, 60, t, 'clear');
    const bg = bgArt();
    ctx.drawImage(bg.far, -((t * 10) % 512), -24); ctx.drawImage(bg.mid, -((t * 24) % 512), -22);
    ctx.fillStyle = '#4e9632'; ctx.fillRect(0, 52, 160, 38);
    for (let x = 0; x < 160; x += 2) { const wx = x + t * 160; ctx.fillStyle = Math.floor(wx / 40) % 2 ? '#5aa83a' : '#4e9632'; ctx.fillRect(x, 54, 2, 36); if (Math.floor(wx / 8) % 2 === 0) { ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.fillRect(x, 70, 2, 1); } }
    ctx.fillStyle = '#3a7a26'; ctx.fillRect(0, 52, 160, 2);
    // a log rolls by; Will hops it
    const lx = 160 - ((t * 160) % 260);
    ctx.fillStyle = '#6a4226'; ctx.fillRect(lx, 74, 18, 7); ctx.fillStyle = '#c8a070'; ctx.fillRect(lx + 14, 74, 4, 7);
    const dx = lx - 46, z = dx > -10 && dx < 26 ? Math.sin((dx + 10) / 36 * Math.PI) * 14 : 0;
    SPR.draw(ctx, SPR.runners[1], 'run', Math.floor(t * 14) + 3, 24 + Math.sin(t * 0.7) * 6, 66, false);
    SPR.draw(ctx, SPR.kickWill, z > 0 ? 'jump' : 'run', Math.floor(t * 14), 50, 81 - z, false);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(160 - ((t * 400 + i * 53) % 190), 10 + i * 11, 16, 1); }
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, 160, 12);
    ARC.tiny(ctx, U.fmtNum(Math.floor(t * 8.4) % 5000) + ' M', 4, 4, '#ffffff');
    ARC.tiny(ctx, 'KICK', 140, 4, '#ffd23f', 'right'); ctx.fillStyle = '#ffd23f'; ctx.fillRect(142, 5, Math.floor((t * 6) % 16), 3);
    if (Math.floor(t * 2) % 2) ARC.tiny(ctx, 'PRESS START', 80, 30, '#ffffff', 'center');
  }
  function pb() {
    const ks = ARC.save.kick;
    const all = Object.values(ks.highs).flat();
    if (!all.length && !ks.bestDist) return 'NO RACES YET';
    const best = all.reduce((m, e) => Math.max(m, e.score), 0);
    return 'BEST <b>' + U.fmtNum(best) + '</b> · <b>' + U.fmtNum(ks.bestDist || 0) + ' M</b>';
  }
  ARC.games.kick = { id: 'kick', title: 'FINAL KICK', color: '#ffd23f', tagline: 'Endless cross-country. Draft, surge, and save your kick.', marquee, attract, pb, create };
})();
