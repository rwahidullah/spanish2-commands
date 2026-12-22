/* BUZZER BEATER — a 1-on-1 street-court basketball game (1 player vs CPU, or 2 players on one keyboard) */
(function () {
  'use strict';
  const ARC = window.ARC, U = ARC.U;
  const W = ARC.W, H = ARC.H, input = ARC.input, audio = ARC.audio;
  const txt = ARC.text, tiny = ARC.tiny;

  /* ---------- court geometry (x along the court, d = depth 0 far .. 1 near, h = height) ---------- */
  const FL = 122, FD = 86;            // floor: screen y of the far edge and depth span
  const DS = 170;                     // real pixels per unit of depth (the floor is drawn squashed)
  const XMIN = 22, XMAX = 362;
  const HX = 350, HD = 0.5, RIM_H = 60, BOARD_X = 362;
  const R3 = 150;                     // three-point distance
  const CHECK_X = HX - 192;
  const GRAV = 430, PGRAV = 270;
  const fy = d => FL + d * FD;
  const rd = (ax, ad, bx, bd) => Math.hypot(ax - bx, (ad - bd) * DS);
  const hoopDist = (x, d) => rd(x, d, HX, HD);

  // Original ballers drawn from the arcade's own cast. Stats are 1-5.
  const ROSTER = [
    { id: 'will', name: 'WILL', num: 2, spd: 4, sht: 3, dnk: 3, def: 3, skin: '#f2c29b', skinS: '#d49a72', hair: '#6b3f1f', hairS: '#4a2a14', style: 'short', jersey: '#2f6fd6', trim: '#ffffff', shorts: '#1f4c9c', shoe: '#ff6a2a', blurb: 'The all-rounder.' },
    { id: 'jayson', name: 'JAYSON', num: 11, spd: 3, sht: 5, dnk: 1, def: 2, skin: '#c39566', skinS: '#9f7448', hair: '#3a2618', hairS: '#24170e', style: 'frizzy', jersey: '#8d9097', trim: '#ffd23f', shorts: '#2c3a5a', shoe: '#ececec', blurb: 'Pure shooter. Never dunks.' },
    { id: 'big', name: 'BIG JOHN', num: 50, spd: 1, sht: 1, dnk: 5, def: 5, big: true, skin: '#e8b48c', skinS: '#c48d66', hair: '#4a2e1c', hairS: '#2f1c10', style: 'john', jersey: '#8a1f2a', trim: '#ffd23f', shorts: '#3a0f16', shoe: '#ffd23f', blurb: 'Slow. Owns the paint.' },
    { id: 'jogger', name: 'JOGGER JOHN', num: 7, spd: 5, sht: 2, dnk: 4, def: 2, skin: '#e8b48c', skinS: '#c48d66', hair: '#4a2e1c', hairS: '#2f1c10', style: 'band', band: '#e03a3a', jersey: '#3dbb5a', trim: '#ffffff', shorts: '#2a8a40', shoe: '#ffffff', blurb: 'Blazing first step.' },
    { id: 'sniper', name: 'SNIPER JOHN', num: 33, spd: 2, sht: 5, dnk: 1, def: 3, skin: '#e8b48c', skinS: '#c48d66', hair: '#4a2e1c', hairS: '#2f1c10', style: 'visor', visor: '#ff4a4a', jersey: '#6a4aa0', trim: '#ff4a4a', shorts: '#2c2440', shoe: '#1a1a1a', blurb: 'Deep range, slow feet.' },
    { id: 'lineback', name: 'LINEBACKER JOHN', num: 99, spd: 3, sht: 1, dnk: 4, def: 5, big: true, skin: '#e8b48c', skinS: '#c48d66', hair: '#4a2e1c', hairS: '#2f1c10', style: 'john', jersey: '#a01a26', trim: '#ffffff', shorts: '#e8e8f0', shoe: '#1a1a1a', blurb: 'A wall on defense.' }
  ];
  const DIFFS = {
    rookie: { key: 'rookie', name: 'ROOKIE', spd: 0.88, sd: 0.13, react: 0.34, steal: 0.3, whiff: 0.5, protect: 1.2, contest: 0.4, think: 1.1 },
    pro: { key: 'pro', name: 'PRO', spd: 0.98, sd: 0.075, react: 0.2, steal: 0.55, whiff: 0.25, protect: 2.6, contest: 0.7, think: 0.8 },
    allstar: { key: 'allstar', name: 'ALL-STAR', spd: 1.05, sd: 0.04, react: 0.1, steal: 0.85, whiff: 0.08, protect: 4.5, contest: 0.92, think: 0.55 }
  };
  const DIFF_ORDER = ['rookie', 'pro', 'allstar'];
  const LENGTHS = { '2': { name: '2:00 GAME', time: 120 }, '3': { name: '3:00 GAME', time: 180 }, '15': { name: 'FIRST TO 15', to: 15 } };
  const LEN_ORDER = ['2', '3', '15'];
  const POWERS = {
    fire: { name: 'FIREBALL', color: '#ff6a2a', desc: 'Your next 3 shots are BLAZING' },
    shoes: { name: 'ROCKET SHOES', color: '#3df2ff', desc: 'Endless turbo for 8s' },
    double: { name: 'DOUBLE UP', color: '#ffd23f', desc: 'Next bucket counts double' },
    freeze: { name: 'ICE PACK', color: '#9ad8ff', desc: 'Freezes your rival' },
    giant: { name: 'GROWTH SPURT', color: '#9cf26b', desc: 'Huge for 9s: block and steal more' }
  };
  const SHOT_CLOCK = 14;

  ARC.defineAchievements('hoops', [
    { id: 'h_win', name: 'Street Legend', desc: 'Beat the CPU in Buzzer Beater.' },
    { id: 'h_allstar', name: 'All-Star Slayer', desc: 'Beat the ALL-STAR CPU.' },
    { id: 'h_dunk5', name: 'Rim Wrecker', desc: 'Throw down 5 dunks in one game.' },
    { id: 'h_three5', name: 'Splash Zone', desc: 'Hit 5 threes in one game.' },
    { id: 'h_block3', name: 'Not In My House', desc: 'Block 3 shots in one game.' },
    { id: 'h_ankles', name: 'Ankle Breaker', desc: 'Drop a defender with a crossover.' },
    { id: 'h_blaze', name: 'Blazing', desc: 'Hit 3 shots in a row to catch fire.' },
    { id: 'h_2p', name: 'Couch Rivals', desc: 'Finish a 2-player game.' },
    { id: 'h_tut', name: 'Film Session', desc: 'Finish the Buzzer Beater tutorial.' },
    { id: 'h_buzzer', name: 'At The Horn', desc: 'Win with a shot released before the buzzer.', secret: true },
    { id: 'h_shutout', name: 'Lockdown', desc: 'Win a timed game without giving up a point.', secret: true }
  ]);

  /* ---------- art: the court and the city behind it, drawn once ---------- */
  let ART = null;
  function art() {
    if (ART) return ART;
    const bg = ARC.canvas(W, H, x => {
      const g = x.createLinearGradient(0, 0, 0, 110); g.addColorStop(0, '#0a0620'); g.addColorStop(0.6, '#2a1250'); g.addColorStop(1, '#6a2a6a');
      x.fillStyle = g; x.fillRect(0, 0, W, 120);
      const r = U.rng(41);
      for (let i = 0; i < 50; i++) { x.fillStyle = r() < 0.3 ? '#ffffff' : '#8d82ad'; x.fillRect((r() * W) | 0, (r() * 50) | 0, 1, 1); }
      x.fillStyle = '#ffe9b0'; x.beginPath(); x.arc(60, 26, 9, 0, 7); x.fill(); x.fillStyle = '#2a1250'; x.beginPath(); x.arc(64, 23, 8, 0, 7); x.fill();
      // skyline
      for (let layer = 0; layer < 2; layer++) {
        let bx = -10; const base = layer ? 96 : 84;
        while (bx < W) {
          const bw = 18 + ((r() * 30) | 0), bh = 20 + ((r() * (layer ? 30 : 46)) | 0);
          x.fillStyle = layer ? '#160a30' : '#22124a'; x.fillRect(bx, base - bh, bw, bh + 30);
          for (let wy = base - bh + 4; wy < base - 2; wy += 5) for (let wx = bx + 3; wx < bx + bw - 3; wx += 4) if (r() < 0.35) { x.fillStyle = r() < 0.7 ? '#ffd27a' : '#7ad8ff'; x.fillRect(wx, wy, 2, 2); }
          bx += bw + 2;
        }
      }
      // bleachers
      x.fillStyle = '#2a1e3e'; x.fillRect(0, 84, W, 34);
      for (let row = 0; row < 4; row++) { x.fillStyle = row % 2 ? '#3a2d5a' : '#33284e'; x.fillRect(0, 86 + row * 8, W, 7); x.fillStyle = '#1a1230'; x.fillRect(0, 93 + row * 8, W, 1); }
      // fence posts
      x.fillStyle = '#4a4060'; for (let i = 0; i < W; i += 50) x.fillRect(i, 70, 2, 52);
      x.fillRect(0, 70, W, 1);
    });
    const crowdPal = ['#ffd23f', '#3df2ff', '#ff6ab0', '#9cf26b', '#ff8a2a', '#e8e0ff', '#ff3b4a', '#b48cff'];
    const r2 = U.rng(77), crowd = [];
    for (let row = 0; row < 4; row++) for (let i = 0; i < 64; i++) if (r2() < 0.72) crowd.push({ x: i * 6.3 + r2() * 3, y: 88 + row * 8, c: crowdPal[(r2() * crowdPal.length) | 0], s: ['#f2c29b', '#c39566', '#8a5a3a', '#e8b48c'][(r2() * 4) | 0], ph: r2() * 6 });
    const court = ARC.canvas(W, H, x => {
      // apron and floor
      x.fillStyle = '#1a3a5a'; x.fillRect(0, FL - 4, W, H - FL + 4);
      x.fillStyle = '#2a5a8a'; x.fillRect(0, FL, W, FD);
      const r = U.rng(9);
      for (let i = 0; i < 500; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.05)'; x.fillRect((r() * W) | 0, FL + ((r() * FD) | 0), 1, 1); }
      // the key (painted lane)
      const kx = HX - 96;
      x.fillStyle = '#c84a3a'; x.fillRect(kx, fy(0.33), HX - kx + 12, fy(0.67) - fy(0.33));
      x.fillStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i < 6; i++) x.fillRect(kx + 4 + i * 16, fy(0.33), 8, fy(0.67) - fy(0.33));
      // lines
      x.fillStyle = '#e8e0ff';
      const line = (pts) => { for (let i = 0; i < pts.length - 1; i++) { const [ax, ay] = pts[i], [bx, by] = pts[i + 1]; const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); for (let k = 0; k <= n; k++) x.fillRect(Math.round(ax + (bx - ax) * k / n), Math.round(ay + (by - ay) * k / n), 1, 1); } };
      // three-point arc
      const arc = []; for (let d = 0; d <= 1.0001; d += 0.02) { const dd = (d - HD) * DS; arc.push([HX - Math.sqrt(R3 * R3 - dd * dd), fy(d)]); }
      line(arc);
      // lane edges and free-throw circle
      line([[kx, fy(0.33)], [XMAX + 10, fy(0.33)]]); line([[kx, fy(0.67)], [XMAX + 10, fy(0.67)]]); line([[kx, fy(0.33)], [kx, fy(0.67)]]);
      const ft = []; for (let a = 0; a <= 6.3; a += 0.1) ft.push([kx + Math.cos(a) * 22, fy(0.5) + Math.sin(a) * 22 * FD / DS]); line(ft);
      // half-court line and centre circle at the left edge
      line([[XMIN - 2, fy(0)], [XMIN - 2, fy(1)]]);
      const cc = []; for (let a = -1.6; a <= 1.6; a += 0.1) cc.push([XMIN - 2 + Math.cos(a) * 26, fy(0.5) + Math.sin(a) * 26 * FD / DS]); line(cc);
      // edges
      line([[0, fy(0)], [W, fy(0)]]); line([[0, fy(1)], [W, fy(1)]]);
      // court logo
      x.globalAlpha = 0.18; ARC.text(x, 'BB', 92, fy(0.5) - 4, { color: '#ffd23f', align: 'center', scale: 1 }); x.globalAlpha = 1;
    });
    ART = { bg, court, crowd };
    return ART;
  }

  /* ---------- drawing a baller from rectangles ---------- */
  function drawBaller(ctx, p, t) {
    const ch = p.ch, f = p.facing, sx = Math.round(p.x), base = Math.round(fy(p.d) - p.h);
    const sc = (ch.big ? 1.15 : 1) * (p.buffs.giant > 0 ? 1.35 : 1);
    ctx.save();
    ctx.translate(sx, base); ctx.scale(sc, sc);
    if (p.blink > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = 0.5;
    const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(f > 0 ? x : -x - w, y, w, h); };
    const st = p.state;
    if (st === 'fall') {
      // lying on the floor after a crossover
      R(-10, -4, 8, 4, ch.jersey); R(-2, -4, 6, 3, ch.shorts); R(4, -3, 6, 2, ch.skin); R(10, -3, 2, 2, ch.shoe); R(-16, -5, 6, 5, ch.skin); R(-16, -6, 6, 2, ch.hair);
      ctx.restore(); return;
    }
    const air = p.h > 1;
    const run = st === 'run' || st === 'cross';
    const ph = Math.floor(p.runPh) % 4;
    const lo = air ? [1, -2] : run ? [[-2, 2], [0, 0], [2, -2], [0, 0]][ph] : [0, 0];
    const bob = !air && run && ph % 2 ? -1 : 0;
    // legs + shoes
    const legY = -10 + bob;
    if (air) { R(-3, legY, 2, 6, ch.skin); R(1, legY - 1, 2, 5, ch.skin); R(-4, legY + 6, 4, 2, ch.shoe); R(1, legY + 4, 4, 2, ch.shoe); }
    else {
      R(-3 + lo[0], legY, 2, 8, ch.skinS); R(1 + lo[1], legY, 2, 8, ch.skin);
      R(-4 + lo[0], -2, 4, 2, ch.shoe); R(1 + lo[1], -2, 4, 2, ch.shoe);
    }
    // shorts and jersey
    R(-4, legY - 5, 8, 6, ch.shorts); R(-4, legY - 5, 8, 1, ch.trim);
    const ty = legY - 15;
    R(-4, ty, 8, 10, ch.jersey); R(-4, ty, 1, 10, ch.trim); R(3, ty, 1, 10, ch.trim);
    R(-1, ty + 3, 2, 3, ch.trim);
    // arms by pose
    const arm = (x, y, w, h) => R(x, y, w, h, ch.skin);
    if (st === 'shoot' || st === 'block' || st === 'celebrate') {
      const up = st === 'celebrate' ? (Math.floor(t * 6) % 2 ? -2 : 0) : 0;
      arm(-4, ty - 9 + up, 2, 10); arm(2, ty - 9 - up, 2, 10);
    } else if (st === 'dunk') {
      arm(2, ty - 12, 2, 13); arm(-4, ty - 2, 2, 8);
    } else if (st === 'reach') {
      arm(3, ty + 2, 9, 2); arm(-5, ty + 1, 2, 7);
    } else if (p.hasBall) {
      arm(4, ty + 1, 2, 9); arm(-5, ty + 1, 2, 7);
    } else {
      // defensive stance: arms out
      arm(4, ty, 3, 2); arm(6, ty - 3, 2, 4); arm(-6, ty + 1, 2, 7);
    }
    // head
    const hy = ty - 8;
    R(-3, hy, 6, 7, ch.skin); R(-3, hy + 5, 6, 2, ch.skinS);
    R(1, hy + 3, 1, 1, '#1a1010');
    if (ch.style === 'frizzy') { R(-6, hy - 4, 11, 6, ch.hair); R(-5, hy - 5, 8, 2, ch.hair); R(-6, hy + 2, 3, 3, ch.hair); R(-4, hy - 3, 3, 1, ch.hairS); }
    else if (ch.style === 'short') { R(-3, hy - 1, 6, 2, ch.hair); R(-4, hy, 2, 3, ch.hair); }
    else { R(-3, hy - 1, 6, 2, ch.hair); R(-3, hy, 1, 3, ch.hair); }
    if (ch.style === 'band') R(-3, hy + 1, 6, 1, ch.band);
    if (ch.style === 'visor') R(0, hy + 2, 4, 2, ch.visor);
    ctx.globalAlpha = 1;
    if (p.buffs.freeze > 0) { ctx.fillStyle = 'rgba(154,216,255,.55)'; ctx.fillRect(-8, hy - 3, 16, -hy + 3); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-6, hy - 1, 2, 10); }
    ctx.restore();
  }
  function drawBall(ctx, x, y, t, fire) {
    x = Math.round(x); y = Math.round(y);
    if (fire) for (let i = 0; i < 3; i++) { ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff6a2a'; ctx.fillRect(x - 2 + ((t * 30 + i * 3) % 4) - 1, y - 5 - i * 2, 2, 2); }
    ctx.fillStyle = '#2a1008'; ctx.fillRect(x - 3, y - 2, 6, 4); ctx.fillRect(x - 2, y - 3, 4, 6);
    ctx.fillStyle = fire ? '#ff8a2a' : '#e8742a'; ctx.fillRect(x - 2, y - 2, 4, 4);
    ctx.fillStyle = '#2a1008'; ctx.fillRect(x, y - 2, 1, 4); ctx.fillRect(x - 2, y, 4, 1);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(x - 2, y - 2, 1, 1);
  }

  function create(api) {
    const save = ARC.save;
    if (!save.hoops) save.hoops = {};
    const hs = save.hoops;
    hs.wins = Object.assign({ rookie: 0, pro: 0, allstar: 0 }, hs.wins || {});
    hs.losses = hs.losses || 0; hs.games = hs.games || 0; hs.streak = hs.streak || 0; hs.bestStreak = hs.bestStreak || 0; hs.bestMargin = hs.bestMargin || 0; hs.pvp = hs.pvp || 0;
    hs.opts = Object.assign({ diff: 'pro', len: '3', p1: 0, p2: 2 }, hs.opts || {});
    const S = { scene: 'title', t: 0, sel: 0, paused: false, pauseSel: 0, launchT: -1, two: false, pick: 0, picks: [hs.opts.p1, hs.opts.p2], go: null, howPage: 0 };
    let G = null;
    audio.music('hoopsTitle', 0.6);
    const toScene = s => { S.scene = s; S.t = 0; S.sel = 0; input.mouse.moved = false; };
    const keyOf = (g, a) => input.touchMode && ARC.TOUCH_LABELS && ARC.TOUCH_LABELS.hoops ? ARC.TOUCH_LABELS.hoops[a] : ARC.keyName(ARC.save.settings.binds[g][a][0], true);

    /* ======================= Game setup ======================= */
    function mkPlayer(i, chIdx, human) {
      const ch = ROSTER[chIdx];
      return {
        i, ch, human, x: i ? 230 : 150, d: 0.5, h: 0, vh: 0, vx: 0, vd: 0, facing: 1, state: 'idle', st: 0, runPh: 0, hasBall: false, cleared: true,
        turbo: 100, turboOn: false, meter: 0, shootCd: 0, stealCd: 0, crossCd: 0, lag: 0, blink: 0, onFire: 0, streak: 0, score: 0, label: null,
        buffs: { shoes: 0, giant: 0, freeze: 0, double: 0 },
        stats: { fga: 0, fgm: 0, tpa: 0, tpm: 0, dunks: 0, blocks: 0, steals: 0, ankles: 0, reb: 0 },
        prevShoot: false, ai: human ? null : { plan: 'drive', planT: 0, tx: 0, td: 0.5, react: 0, release: 0.86, holdT: 0, wantDunk: false, seenShot: false, jumpT: -1, crossT: 0 },
        ctl: { mx: 0, my: 0, shoot: false, shootHit: false, shootUp: false, move: false, turbo: false }
      };
    }
    function startGame(tut) {
      const D = DIFFS[tut ? 'rookie' : hs.opts.diff], L = tut ? { name: 'TUTORIAL', to: 999 } : LENGTHS[hs.opts.len];
      if (!tut) { hs.opts.p1 = S.picks[0]; hs.opts.p2 = S.picks[1]; ARC.persist(); }
      const pk = tut ? [0, 3] : S.picks, two = tut ? false : S.two;
      G = {
        two, tut: null, D, L, clock: L.time || 0, shotClock: SHOT_CLOCK, phase: 'check', phaseT: 0, poss: Math.random() < 0.5 ? 0 : 1, first: true, ot: false,
        p: [mkPlayer(0, pk[0], true), mkPlayer(1, pk[1], two)],
        ball: { x: 0, d: 0.5, h: 0, vx: 0, vd: 0, vh: 0, owner: null, state: 'held', shot: null, last: null, dribPh: 0, netT: 0 },
        winShotHorn: -1, pending: null, powers: [], puT: U.rand(14, 20), parts: [], nums: [], banner: null, trauma: 0, hype: 0.2, netT: 0, t: 0, buzzerShot: false, lastShotBeforeHorn: false, winner: -1, flash: 0, allowed: [0, 0]
      };
      toScene('game'); S.paused = false;
      audio.music('hoops', 0.5);
      if (tut) { G.tut = { i: 0, t: 0, flag: null, done: 0, crossed: false, idle: 0 }; tutSetup(0); return; }
      setupCheck();
      hs.games++; ARC.persist();
    }

    /* ======================= Tutorial ======================= */
    const mvKeys = () => input.touchMode ? 'THE THUMB PAD' : ARC.keyName(ARC.save.settings.binds.hoops.up[0], true) + ARC.keyName(ARC.save.settings.binds.hoops.left[0], true) + ARC.keyName(ARC.save.settings.binds.hoops.down[0], true) + ARC.keyName(ARC.save.settings.binds.hoops.right[0], true);
    const TUT = [
      { id: 'move', title: 'MOVE', bot: 'away', spot: [170, 0.5], ring: [270, 0.2], text: () => ['USE ' + mvKeys() + ' TO MOVE.', 'DRIBBLE INTO THE GLOWING RING.'] },
      { id: 'turbo', title: 'TURBO', bot: 'away', spot: [280, 0.2], ring: [80, 0.85], text: () => ['HOLD ' + keyOf('hoops', 'turbo') + ' WHILE MOVING TO SPRINT.', 'TURBO INTO THE RING. IT REFILLS WHEN YOU STOP.'] },
      { id: 'shoot', title: 'JUMP SHOT', bot: 'away', spot: [HX - 95, 0.5], text: () => ['HOLD ' + keyOf('hoops', 'shoot') + ' TO RISE. A METER FILLS.', 'LET GO IN THE GREEN FOR A PERFECT RELEASE.'] },
      { id: 'three', title: 'THREE POINTER', bot: 'away', spot: [HX - 172, 0.42], text: () => ['SHOTS FROM BEHIND THE ARC ARE WORTH 3.', 'MAKE A THREE. PERFECT + OPEN ALWAYS GOES IN.'] },
      { id: 'dunk', title: 'DUNK', bot: 'away', spot: [HX - 130, 0.6], text: () => ['HOLD ' + keyOf('hoops', 'turbo') + ' AND DRIVE AT THE RIM.', 'TAP ' + keyOf('hoops', 'shoot') + ' WHEN YOU ARE RIGHT UNDER IT.'] },
      { id: 'cross', title: 'CROSSOVER', bot: 'guard', spot: [HX - 175, 0.5], text: () => ['WAIT FOR THE DEFENDER TO LUNGE, THEN', 'PRESS ' + keyOf('hoops', 'move') + ' TO CROSS OVER. GET PAST HIM.'] },
      { id: 'steal', title: 'STEAL', bot: 'dribble', text: () => ['STAND ON THE SIDE THE BALL IS ON.', 'PRESS ' + keyOf('hoops', 'move') + ' WHEN THE BALL FLASHES LOW. NO SPAMMING.'] },
      { id: 'block', title: 'BLOCK', bot: 'shooter', text: () => ['STAY BETWEEN THE SHOOTER AND THE RIM.', 'PRESS ' + keyOf('hoops', 'shoot') + ' TO JUMP JUST AS HE RISES.'] },
      { id: 'clear', title: 'CLEAR IT', bot: 'away', spot: [HX - 40, 0.5], uncleared: true, text: () => ['AFTER A STEAL, MISS OR BLOCK YOU MUST', 'TAKE IT PAST THE 3-POINT LINE. THEN SCORE.'] }
    ];
    function tutSetup(i) {
      const T = G.tut, st = TUT[i], [p, o] = G.p, b = G.ball;
      T.i = i; T.t = 0; T.flag = null; T.done = 0; T.crossed = false; T.idle = 0; T.usedTurbo = false; T.made = null;
      G.ring = st.ring ? { x: st.ring[0], d: st.ring[1] } : null;
      G.phase = 'live'; G.phaseT = 0; G.shotClock = SHOT_CLOCK; G.parts = [];
      for (const q of G.p) { q.h = 0; q.vh = 0; q.vx = 0; q.vd = 0; q.state = 'idle'; q.lag = 0; q.stealCd = 0; q.shootCd = 0.3; q.crossCd = 0; q.turbo = 100; q.ankleSafe = 0; q.tutAway = false; q.label = null; q.meter = 0; }
      o.ai.mode = st.bot; o.ai.t = 0; o.ai.lunge = 0;
      if (st.bot === 'away') { o.x = XMIN + 4; o.d = 0.97; o.tutAway = true; }
      if (st.bot === 'dribble' || st.bot === 'shooter') {
        o.x = st.bot === 'dribble' ? HX - 150 : HX - 115; o.d = 0.5; o.facing = 1; giveBall(o, true);
        p.x = st.bot === 'dribble' ? o.x - 46 : o.x + 22; p.d = st.bot === 'dribble' ? 0.3 : 0.5;
      } else {
        p.x = st.spot[0]; p.d = st.spot[1]; p.facing = 1; giveBall(p, !st.uncleared);
        if (st.bot === 'guard') { o.x = p.x + 26; o.d = p.d; o.facing = -1; }
      }
      b.side = 1;
      G.banner = { text: st.title, sub: 'DRILL ' + (i + 1) + ' OF ' + TUT.length, t: 0, dur: 1.2, color: '#3df2ff' };
    }
    // put things back after a miss, a make or a lost ball, without leaving the drill
    function tutRearm() { const keep = G.tut.i; const T = G.tut; const f = T.flag; tutSetup(keep); T.flag = f === 'perfect' ? f : null; G.banner = null; }
    function tutUpdate(dt) {
      const T = G.tut, st = TUT[T.i], [p, o] = G.p, b = G.ball;
      T.t += dt;
      G.shotClock = SHOT_CLOCK;
      if (p.turboOn) T.usedTurbo = true;
      if (T.done > 0) {
        T.done += dt;
        if (T.done > 1.3) {
          if (T.i + 1 < TUT.length) tutSetup(T.i + 1);
          else { hs.tutDone = true; ARC.unlock('h_tut'); ARC.persist(); G = null; audio.sfx('fanfare'); S.tutJustDone = true; if (S.after) { S.two = S.after === '2p'; S.after = null; S.pick = 0; toScene('pick'); } else toScene('menu'); audio.music('hoopsTitle', 0.6); }
        }
        return;
      }
      let ok = false;
      if (st.id === 'move') ok = rd(p.x, p.d, G.ring.x, G.ring.d) < 11;
      else if (st.id === 'turbo') { ok = rd(p.x, p.d, G.ring.x, G.ring.d) < 11 && T.usedTurbo; if (!ok && rd(p.x, p.d, G.ring.x, G.ring.d) < 11 && T.t > 0.5 && !T.warned) { T.warned = true; say(p, 'USE TURBO!', '#ff8a8a'); } }
      else if (st.id === 'shoot') ok = T.flag === 'perfect';
      else if (st.id === 'three') ok = T.made && T.made.pts === 3;
      else if (st.id === 'dunk') ok = T.made && T.made.kind === 'dunk';
      else if (st.id === 'cross') ok = T.crossed && p.hasBall && p.x > o.x + 14;
      else if (st.id === 'steal') ok = T.flag === 'steal';
      else if (st.id === 'block') ok = T.flag === 'block';
      else if (st.id === 'clear') ok = !!T.made;
      if (ok) { T.done = 0.001; audio.sfx('ach'); bannerOn(T.i + 1 === TUT.length ? 'YOU ARE READY!' : 'NICE!', T.i + 1 === TUT.length ? 'TIME TO HOOP' : 'NEXT DRILL', '#9cf26b', 1.2); return; }
      // the ball got away from the drill: reset it
      const wantOwner = st.bot === 'dribble' || st.bot === 'shooter' ? o : p;
      if (b.owner !== wantOwner || G.phase === 'score') T.idle += dt; else T.idle = 0;
      if (T.idle > (G.phase === 'score' ? 1.0 : 1.5) || (st.id === 'cross' && p.x > HX - 40)) tutRearm();
    }
    function tutBot(p, dt) {
      const c = p.ctl, A = p.ai, o = G.p[0], b = G.ball;
      A.t += dt;
      const was = c.shoot; let shoot = false;
      c.mx = 0; c.my = 0; c.move = false; c.turbo = false;
      const goTo = (x, d) => { const dx = x - p.x, dd = (d - p.d) * DS; if (Math.abs(dx) > 3) c.mx = Math.sign(dx) * 0.7; if (Math.abs(dd) > 3) c.my = Math.sign(dd) * 0.7; };
      if (A.mode === 'guard' && b.owner === o) {
        // a slow defender who lunges to one side every so often
        A.lunge -= dt;
        if (A.lunge <= -1.2) { A.lunge = 0.45; A.ldir = Math.random() < 0.5 ? -1 : 1; say(p, 'LUNGE', '#ffd23f'); }
        if (A.lunge > 0) { c.my = A.ldir; p.vd = A.ldir * 0.75; }
        else goTo(o.x + 22, o.d);
      } else if (A.mode === 'dribble' && b.owner === p) {
        // sways side to side and switches hands
        goTo(HX - 150, 0.5 + Math.sin(A.t * 0.9) * 0.18);
        if (Math.floor(A.t / 2.4) !== Math.floor((A.t - dt) / 2.4)) { b.side = -(b.side || 1); }
      } else if (A.mode === 'shooter' && b.owner === p) {
        if (p.state === 'shoot') shoot = p.meter < 0.86;
        else if (A.t > 1.6 && p.h === 0) { shoot = true; A.t = 0; }
      }
      c.shoot = shoot; c.shootHit = shoot && !was; c.shootUp = !shoot && was; p.prevShoot = shoot;
    }
    function setupCheck() {
      const off = G.p[G.poss], def = G.p[1 - G.poss];
      off.x = CHECK_X; off.d = 0.5; off.h = 0; off.vh = 0; off.state = 'idle'; off.facing = 1;
      def.x = CHECK_X + 30; def.d = 0.5; def.h = 0; def.vh = 0; def.state = 'idle'; def.facing = -1;
      for (const p of G.p) { p.hasBall = false; p.cleared = true; p.meter = 0; p.vx = 0; p.vd = 0; if (p.ai) { p.ai.planT = 0; p.ai.jumpT = -1; } }
      giveBall(off, true);
      G.phase = 'check'; G.phaseT = 0; G.shotClock = SHOT_CLOCK;
      G.banner = { text: G.first ? 'GAME ON' : 'CHECK BALL', sub: (G.two ? 'P' + (G.poss + 1) : G.poss ? 'CPU' : 'YOUR') + (G.two || G.poss ? ' BALL' : ' BALL'), t: 0, dur: 1.1, color: G.poss ? '#ff6ab0' : '#3df2ff' };
      G.first = false;
    }
    function giveBall(p, cleared) {
      const b = G.ball;
      for (const q of G.p) q.hasBall = false;
      p.hasBall = true; p.cleared = cleared; b.owner = p; b.state = 'held'; b.shot = null; b.last = p;
      if (G.poss !== p.i) G.shotClock = SHOT_CLOCK;
      G.poss = p.i;
    }

    /* ======================= Controls ======================= */
    function readHuman(p) {
      const groups = G.two ? [p.i ? 'hoops2' : 'hoops'] : ['hoops', 'hoops2'];
      const any = a => groups.some(g => input.down(g, a));
      const anyHit = a => groups.some(g => input.hit(g, a));
      const c = p.ctl;
      c.mx = (any('right') ? 1 : 0) - (any('left') ? 1 : 0);
      c.my = (any('down') ? 1 : 0) - (any('up') ? 1 : 0);
      const sh = any('shoot');
      c.shootHit = anyHit('shoot') || (sh && !p.prevShoot);
      c.shootUp = !sh && p.prevShoot;
      c.shoot = sh; p.prevShoot = sh;
      c.move = anyHit('move');
      c.turbo = any('turbo');
    }
    function setBot(p, dt) {
      const c = p.ctl, A = p.ai, D = G.D, o = G.p[1 - p.i], b = G.ball;
      const was = c.shoot;
      c.mx = 0; c.my = 0; c.move = false; c.turbo = false; c.shootHit = false; c.shootUp = false;
      A.planT -= dt; A.react -= dt;
      const goTo = (x, d, tol) => { const dx = x - p.x, dd = (d - p.d) * DS; if (Math.abs(dx) > (tol || 4)) c.mx = Math.sign(dx); if (Math.abs(dd) > (tol || 4)) c.my = Math.sign(dd); return Math.hypot(dx, dd) < (tol || 4) + 2; };
      let shoot = false;
      if (G.phase !== 'live') { c.shoot = false; p.prevShoot = false; return; }
      if (p.hasBall) {
        const dist = hoopDist(p.x, p.d), od = rd(p.x, p.d, o.x, o.d);
        if (p.state === 'shoot') {
          // release at the target point on the meter
          shoot = p.meter < A.release;
        } else if (!p.cleared) {
          goTo(HX - R3 - 24, U.clamp(p.d, 0.2, 0.8), 6); c.turbo = p.turbo > 40 && p.x > HX - R3;
        } else {
          if (A.planT <= 0) {
            A.planT = D.think * U.rand(0.7, 1.3);
            const r = Math.random(), sh = p.ch.sht, dk = p.ch.dnk;
            A.plan = r < 0.2 + dk * 0.05 ? 'drive' : r < 0.62 + sh * 0.02 ? 'mid' : 'three';
            const ang = U.rand(-1.1, 1.1);
            const rr = A.plan === 'drive' ? 16 : A.plan === 'mid' ? U.rand(70, 120) : R3 + U.rand(6, 26);
            A.tx = HX - Math.cos(ang) * rr; A.td = U.clamp(HD + Math.sin(ang) * rr / DS, 0.06, 0.94);
            A.release = 0.86 + gauss() * D.sd;
          }
          // grab a power-up if it's close
          const pu = G.powers.find(q => rd(q.x, q.d, p.x, p.d) < 70);
          const there = pu ? goTo(pu.x, pu.d, 3) : goTo(A.tx, A.td, 6);
          const open = od > 26 || o.buffs.freeze > 0 || o.state === 'fall';
          const inPath = o.x > p.x - 4 && Math.abs((o.d - p.d) * DS) < 14 && od < 28;
          const ballToward = Math.sign(o.d - p.d || 1) === (G.ball.side || 1);
          if (p.crossCd <= 0 && od < 24 && ((inPath && Math.random() < dt * 1.6) || (ballToward && Math.random() < dt * D.protect) || (o.lag > 0 && Math.random() < dt * 6))) c.move = true;
          if (A.plan === 'drive') {
            c.turbo = p.turbo > 25 && (inPath || dist < 70);
            const dunkR = 20 + p.ch.dnk * 4;
            if (dist < dunkR && p.ch.dnk >= 2 && p.state !== 'dunk') { c.turbo = true; shoot = true; }
            else if (dist < 34) shoot = true;
          } else if ((there && open) || (there && A.planT < 0.2)) shoot = true;
          if (G.shotClock < 2.2) shoot = true;
          if (!there && dist < R3 + 30 && open && Math.random() < dt * 0.4 && A.plan !== 'drive') shoot = true;
        }
      } else if (b.owner === o) {
        // defend: stay between the ball handler and the rim
        if (A.react <= 0) { A.react = D.react; const k = 18 / Math.max(18, hoopDist(o.x, o.d)); A.tx = o.x + (HX - o.x) * k; A.td = o.d + (HD - o.d) * k; }
        goTo(A.tx, A.td, 3);
        const od = rd(p.x, p.d, o.x, o.d);
        c.turbo = od > 50 && p.turbo > 20;
        if ((o.state === 'shoot' || o.state === 'dunk') && od < 36) {
          if (!A.seenShot) { A.seenShot = true; A.jumpT = Math.random() < D.contest ? D.react * U.rand(0.6, 1.2) : -1; }
        } else A.seenShot = false;
        if (A.jumpT >= 0) { A.jumpT -= dt; if (A.jumpT < 0) { shoot = true; A.jumpT = -1; } }
        if (p.stealCd <= 0 && p.lag <= 0) { if (stealable(p, o) && Math.random() < dt * D.steal * 4) c.move = true; else if (od < 16 && Math.random() < dt * D.whiff) c.move = true; }
      } else {
        // loose ball or a shot in the air: chase where it will come down
        const tx = b.state === 'shot' ? HX - 24 : b.x + b.vx * 0.3, td = b.state === 'shot' ? HD : b.d + b.vd * 0.3;
        goTo(U.clamp(tx, XMIN, XMAX), U.clamp(td, 0, 1), 3);
        c.turbo = p.turbo > 30;
        const bd = rd(p.x, p.d, b.x, b.d);
        if (b.state === 'loose' && bd < 14 && b.h > 24 && b.h < 50 && p.h === 0) shoot = true;
        const pu = G.powers.find(q => rd(q.x, q.d, p.x, p.d) < 50);
        if (pu && b.state !== 'loose') goTo(pu.x, pu.d, 3);
      }
      c.shoot = shoot; c.shootHit = shoot && !was; c.shootUp = !shoot && was;
      p.prevShoot = shoot;
      if (c.mx || c.my) { c.mx *= D.spd; c.my *= D.spd; }
    }
    function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) / 0.5; }

    /* ======================= Simulation ======================= */
    function update(dt) {
      S.t += dt;
      switch (S.scene) {
        case 'title': updTitle(dt); break;
        case 'menu': updMenu(); break;
        case 'pick': updPick(); break;
        case 'how': if (input.menu('back') || input.menu('confirm') || input.mouse.pressed) { audio.sfx('back'); toScene('menu'); S.sel = 5; } break;
        case 'achs': if (input.menu('back') || input.menu('confirm') || input.mouse.pressed) { audio.sfx('back'); toScene('menu'); S.sel = 6; } break;
        case 'game': updGame(dt); break;
        case 'over': updOver(dt); break;
      }
    }
    function updTitle(dt) {
      if (S.launchT >= 0) { S.launchT += dt; if (S.launchT > 0.8) { S.launchT = -1; toScene('menu'); } return; }
      if (S.t > 0.5 && input.anyPressed()) { S.launchT = 0; audio.sfx('swish'); audio.sfx('crowd', 0.4); }
    }
    function menuItems() {
      return [
        { label: hs.tutDone ? 'TUTORIAL' : 'TUTORIAL (START HERE)', id: 'tut' },
        { label: '1 PLAYER VS CPU', id: '1p' },
        { label: '2 PLAYERS', id: '2p', disabled: input.touchMode },
        { label: 'CPU: ' + DIFFS[hs.opts.diff].name, id: 'diff' },
        { label: 'LENGTH: ' + LENGTHS[hs.opts.len].name, id: 'len' },
        { label: 'HOW TO PLAY', id: 'how' },
        { label: 'ACHIEVEMENTS', id: 'achs' },
        { label: 'SETTINGS', id: 'settings' },
        { label: 'BACK TO HUB', id: 'hub' }
      ];
    }
    function cycle(id, dir) {
      if (id === 'diff') hs.opts.diff = DIFF_ORDER[(DIFF_ORDER.indexOf(hs.opts.diff) + dir + 3) % 3];
      if (id === 'len') hs.opts.len = LEN_ORDER[(LEN_ORDER.indexOf(hs.opts.len) + dir + 3) % 3];
      ARC.persist(); audio.sfx('select');
    }
    function updMenu() {
      const items = menuItems();
      S.sel = ARC.menuNav(S.sel, items.length, items);
      const mm = ARC.menuMouse(items, S.sel, W / 2, 84, 13);
      S.sel = mm.sel;
      if (input.menu('back')) { audio.sfx('back'); api.exit(); return; }
      const id = items[S.sel].id;
      if ((id === 'diff' || id === 'len') && (input.menu('left') || input.menu('right'))) cycle(id, input.menu('left') ? -1 : 1);
      if ((input.menu('confirm') || mm.click) && !items[S.sel].disabled) {
        audio.sfx('confirm');
        if (id === 'tut') { S.after = null; startGame(true); }
        else if ((id === '1p' || id === '2p') && !hs.tutDone) { S.after = id; startGame(true); }
        else if (id === '1p' || id === '2p') { S.two = id === '2p'; S.pick = 0; toScene('pick'); }
        else if (id === 'diff' || id === 'len') cycle(id, 1);
        else if (id === 'how') toScene('how');
        else if (id === 'achs') toScene('achs');
        else if (id === 'settings') api.openSettings(() => {});
        else api.exit();
      }
    }
    function updPick() {
      const n = ROSTER.length, who = S.pick;
      const grp = who === 0 ? 'hoops' : 'hoops2';
      const L = input.menu('left') || (S.two && input.hit(grp, 'left')), Rt = input.menu('right') || (S.two && input.hit(grp, 'right'));
      if (L) { S.picks[who] = (S.picks[who] + n - 1) % n; audio.sfx('select'); }
      if (Rt) { S.picks[who] = (S.picks[who] + 1) % n; audio.sfx('select'); }
      if (input.mouse.pressed) {
        const i = Math.floor((input.mouse.x - 20) / 60);
        if (input.mouse.y > 40 && input.mouse.y < 140 && i >= 0 && i < n) { if (S.picks[who] === i) confirmPick(); else { S.picks[who] = i; audio.sfx('select'); } return; }
      }
      if (input.menu('back')) { audio.sfx('back'); if (who === 1 && S.two) S.pick = 0; else toScene('menu'); return; }
      if (input.menu('confirm') || (S.two && input.hit(grp, 'shoot'))) confirmPick();
    }
    function confirmPick() {
      audio.sfx('confirm');
      if (S.pick === 0 && S.two) { S.pick = 1; return; }
      if (!S.two) { let c; do { c = U.randi(0, ROSTER.length - 1); } while (c === S.picks[0]); S.picks[1] = c; }
      startGame();
    }
    function pauseItems() { return [{ label: 'RESUME', id: 'resume' }, { label: 'SETTINGS', id: 'settings' }, { label: 'RESTART', id: 'restart' }, { label: 'QUIT TO MENU', id: 'quit' }]; }
    function updGame(dt) {
      if (S.paused) {
        const items = pauseItems();
        S.pauseSel = ARC.menuNav(S.pauseSel, items.length);
        const mm = ARC.menuMouse(items, S.pauseSel, W / 2, 96, 14);
        S.pauseSel = mm.sel;
        if (input.hit('hoops', 'pause') || input.menu('back')) { S.paused = false; audio.sfx('back'); return; }
        if (input.menu('confirm') || mm.click) {
          const id = items[S.pauseSel].id; audio.sfx('confirm');
          if (id === 'resume') S.paused = false;
          else if (id === 'settings') api.openSettings(() => {});
          else if (id === 'restart') { if (G.tut) tutSetup(G.tut.i); else startGame(); S.paused = false; }
          else { G = null; S.paused = false; toScene('menu'); audio.music('hoopsTitle', 0.6); }
        }
        return;
      }
      if (input.hit('hoops', 'pause')) { S.paused = true; S.pauseSel = 0; audio.sfx('back'); return; }
      step(dt);
    }

    function step(dt) {
      G.t += dt; G.phaseT += dt;
      G.trauma = Math.max(0, G.trauma - dt * 1.6);
      G.flash = Math.max(0, G.flash - dt * 3);
      G.hype = U.approach(G.hype, 0.2, dt * 0.15);
      if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }
      for (const p of G.p) { if (p.human) readHuman(p); else if (G.tut) tutBot(p, dt); else setBot(p, dt); }
      if (G.tut) { tutUpdate(dt); if (!G) return; }
      if (G.phase === 'check') {
        for (const p of G.p) { updPlayer(p, dt, true); }
        holdBall(dt);
        if (G.phaseT > 1.1) { G.phase = 'live'; G.phaseT = 0; audio.sfx('whistle'); }
      } else if (G.phase === 'live') {
        if (!G.L.to && !G.ot) {
          const before = G.clock;
          G.clock = Math.max(0, G.clock - dt);
          if (before > 0 && G.clock <= 0) horn();
        }
        if (G.ball.state === 'held') {
          G.shotClock -= dt;
          if (G.shotClock <= 0) { audio.sfx('buzzer'); bannerOn('SHOT CLOCK!', 'TURNOVER', '#ff3b4a'); turnover(); return; }
        }
        for (const p of G.p) updPlayer(p, dt, false);
        separate();
        updBall(dt);
        if (!G.tut) updPowers(dt); else if (G.pending) { const f = G.pending; G.pending = null; f(); }
      } else if (G.phase === 'score') {
        for (const p of G.p) { updPlayer(p, dt, true); }
        updBall(dt);
        if (G.tut) { /* the tutorial resets the drill itself */ }
        else if (G.phaseT > 1.4) {
          if (gameDecided()) return endGame();
          G.poss = 1 - G.scorer; setupCheck();
          if (!G.L.to && !G.ot && G.clock <= 0) { G.ot = true; bannerOn('TIED UP!', 'NEXT BUCKET WINS', '#ffd23f', 1.4); }
        }
      } else if (G.phase === 'over') {
        for (const p of G.p) updPlayer(p, dt, true);
        updBall(dt);
        if (G.phaseT > 2.6) toOver();
      }
      updParts(dt);
    }
    function horn() {
      audio.sfx('buzzer');
      G.flash = 1;
      if (G.ball.state === 'shot') { G.buzzerShot = true; bannerOn('THE HORN!', 'SHOT IS UP...', '#ffd23f'); return; }
      afterHorn();
    }
    function afterHorn() {
      const [a, b] = G.p;
      if (a.score === b.score) { G.ot = true; bannerOn('TIED UP!', 'NEXT BUCKET WINS', '#ffd23f'); return; }
      endGame();
    }
    function gameDecided() {
      const [a, b] = G.p;
      if (G.L.to) return Math.max(a.score, b.score) >= G.L.to;
      if (G.ot) return a.score !== b.score;
      return G.clock <= 0 && a.score !== b.score;
    }
    function endGame() {
      const [a, b] = G.p;
      G.winner = a.score > b.score ? 0 : 1;
      G.phase = 'over'; G.phaseT = 0;
      for (const p of G.p) { p.state = p.i === G.winner ? 'celebrate' : 'idle'; p.st = 0; p.hasBall = false; }
      G.ball.owner = null; if (G.ball.state === 'held') { G.ball.state = 'loose'; G.ball.vh = 120; G.ball.vx = U.rand(-40, 40); }
      audio.music(null); audio.sfx('crowd', 1); audio.sfx('ach');
      bannerOn(G.two ? 'P' + (G.winner + 1) + ' WINS!' : G.winner === 0 ? 'YOU WIN!' : 'CPU WINS', a.score + ' - ' + b.score, G.winner === 0 ? '#3df2ff' : '#ff6ab0', 2.4);
      recordResult();
    }
    function recordResult() {
      const [a, b] = G.p, won = G.winner === 0;
      if (G.two) { hs.pvp++; ARC.unlock('h_2p'); }
      else {
        if (won) { hs.wins[G.D.key]++; hs.streak++; hs.bestStreak = Math.max(hs.bestStreak, hs.streak); hs.bestMargin = Math.max(hs.bestMargin, a.score - b.score); ARC.unlock('h_win'); if (G.D.key === 'allstar') ARC.unlock('h_allstar'); if (!G.L.to && b.score === 0) ARC.unlock('h_shutout'); }
        else { hs.losses++; hs.streak = 0; }
      }
      const w = G.p[G.winner];
      if (G.winShotHorn === G.winner && G.p[G.winner].human) ARC.unlock('h_buzzer');
      for (const p of G.p) if (p.human) {
        if (p.stats.dunks >= 5) ARC.unlock('h_dunk5');
        if (p.stats.tpm >= 5) ARC.unlock('h_three5');
        if (p.stats.blocks >= 3) ARC.unlock('h_block3');
      }
      void w;
      ARC.persist();
    }
    function toOver() { toScene('over'); S.go = { t: 0 }; audio.music('hoopsTitle', 0.5); }
    function turnover() {
      const o = G.p[1 - G.poss];
      G.ball.state = 'held'; giveBall(o, false); G.shotClock = SHOT_CLOCK;
    }
    function bannerOn(text, sub, color, dur) { G.banner = { text, sub, t: 0, dur: dur || 1.3, color }; }
    function say(p, text, color) { p.label = { text, color, t: 0 }; }

    function updPlayer(p, dt, frozenPhase) {
      const c = p.ctl, o = G.p[1 - p.i];
      p.st += dt; p.blink = Math.max(0, p.blink - dt);
      p.shootCd -= dt; p.stealCd -= dt; p.crossCd -= dt; p.lag -= dt;
      p.ankleSafe = (p.ankleSafe || 0) - dt;
      for (const k in p.buffs) p.buffs[k] = Math.max(0, p.buffs[k] - (k === 'double' ? 0 : dt));
      if (p.label) { p.label.t += dt; if (p.label.t > 0.9) p.label = null; }
      // vertical motion
      if (p.h > 0 || p.vh > 0) {
        p.vh -= PGRAV * dt; p.h += p.vh * dt;
        if (p.h <= 0) { p.h = 0; p.vh = 0; if (p.blockJump) { p.blockJump = false; p.lag = Math.max(p.lag, 0.18); } if (p.state === 'shoot' && p.hasBall) releaseShot(p); if (p.state === 'shoot' || p.state === 'block' || p.state === 'dunk') { p.state = 'idle'; p.st = 0; } audio.sfx('squeak'); }
      }
      if (p.state === 'shoot') {
        p.meter += dt / (G.tut && p.human ? 0.75 : 0.6);
        if (c.shootUp || p.meter >= 1.2) releaseShot(p);
      }
      if (p.state === 'dunk') return updDunk(p, dt);
      if (frozenPhase) {
        if (G.phase === 'over') { if (p.state === 'celebrate' && p.h === 0 && p.st > 0.5) { p.vh = 80; p.st = 0; } }
        p.vx = 0; p.vd = 0;
        return;
      }
      if (p.buffs.freeze > 0) { p.vx = 0; p.vd = 0; return; }
      if (p.state === 'fall') { if (p.st > 0.9) { p.state = 'idle'; p.st = 0; } return; }
      // turbo
      p.turboOn = c.turbo && (p.turbo > 0 || p.buffs.shoes > 0) && (c.mx || c.my);
      if (p.turboOn) { if (!p.buffs.shoes) p.turbo = Math.max(0, p.turbo - 24 * dt); } else p.turbo = Math.min(100, p.turbo + 14 * dt);
      // run
      const base = (76 + p.ch.spd * 6) * (p.hasBall ? 0.96 : 1.03) * (p.lag > 0 ? 0.45 : 1) * (p.buffs.shoes > 0 ? 1.15 : 1);
      const spd = base * (p.turboOn ? 1.42 : 1);
      let mx = c.mx, my = c.my;
      if (mx && my) { mx *= 0.75; my *= 0.75; }
      const air = p.h > 0;
      if (p.state === 'cross') {
        if (p.st > 0.28) { p.state = 'run'; p.st = 0; }
      } else {
        // eased acceleration: quick but never twitchy, and a short glide when you let go
        const k = 1 - Math.exp(-dt * (air ? 2 : (mx || my) ? 11 : 9));
        p.vx += (mx * spd - p.vx) * k;
        p.vd += (my * spd / DS - p.vd) * k;
      }
      p.x = U.clamp(p.x + p.vx * dt, XMIN, XMAX - 6);
      p.d = U.clamp(p.d + p.vd * dt, 0.02, 0.98);
      if (p.state === 'reach' && p.st > 0.25) { p.state = 'idle'; p.st = 0; }
      const moving = Math.abs(p.vx) > 8 || Math.abs(p.vd) > 0.05;
      if (!air && p.state !== 'reach' && p.state !== 'cross') p.state = moving ? 'run' : 'idle';
      if (moving) p.runPh += dt * (spd / 10);
      if (p.hasBall) { if (c.mx && Math.sign(c.mx) !== p.facing) { p.faceT = (p.faceT || 0) + dt; if (p.faceT > 0.08) { p.facing = Math.sign(c.mx); p.faceT = 0; } } else p.faceT = 0; }
      else if (G.ball.owner) p.facing = G.ball.owner.x >= p.x ? 1 : -1;
      else p.facing = G.ball.x >= p.x ? 1 : -1;
      if (p.turboOn && Math.random() < dt * 10) G.parts.push({ x: p.x - p.facing * 4, d: p.d, h: 2, vx: -p.facing * 20, vh: 20, life: 0.3, max: 0.3, c: p.buffs.shoes > 0 ? '#3df2ff' : '#e8e0ff', s: 1 });
      // actions
      if (c.move) {
        if (p.hasBall && !air && p.crossCd <= 0) crossover(p, o);
        else if (!p.hasBall && p.stealCd <= 0) trySteal(p, o);
      }
      if (c.shootHit) p.shootBuf = 0.15;
      p.shootBuf = (p.shootBuf || 0) - dt;
      if (p.shootBuf > 0 && p.shootCd <= 0 && !air && p.state !== 'reach') {
        p.shootBuf = 0;
        if (p.hasBall) startShot(p, o);
        else { p.vh = 104 + (p.buffs.giant > 0 ? 18 : 0) + p.ch.def * 3; p.h = 0.01; p.state = 'block'; p.st = 0; p.shootCd = 0.6; p.blockJump = true; }
      }
      if (p.hasBall && !p.cleared && hoopDist(p.x, p.d) > R3 + 3) { p.cleared = true; say(p, 'CLEARED', '#9cf26b'); }
      // power-ups
      for (const q of G.powers) if (!q.taken && rd(p.x, p.d, q.x, q.d) < 13) takePower(p, q);
    }
    // The ball sits on one side of the dribbler. A crossover moves it to the other side.
    function ballSpot(p) { const b = G.ball; return { x: p.x + p.facing * 5, d: p.d + (b.side || 1) * 0.045 }; }
    function handSpot(p, toward) { const dx = toward.x - p.x, dd = (toward.d - p.d) * DS, L = Math.hypot(dx, dd) || 1, r = Math.min(L, 11 + (p.buffs.giant > 0 ? 6 : 0)); return { x: p.x + dx / L * r, d: p.d + dd / L * r / DS }; }
    function exposed(h) { const b = G.ball; return b.owner === h && b.state === 'held' && h.state !== 'cross' && h.state !== 'shoot' && h.state !== 'dunk' && b.h < 6.5; }
    function stealable(def, h) { if (!exposed(h)) return false; const bs = ballSpot(h), hs = handSpot(def, bs); return rd(hs.x, hs.d, bs.x, bs.d) < 7 + (def.ch.def - 3) + (def.buffs.giant > 0 ? 5 : 0); }
    function crossover(p, o) {
      p.state = 'cross'; p.st = 0; p.crossCd = 0.85;
      const b = G.ball;
      const away = p.d >= o.d ? 1 : -1;
      const dir = p.ctl.my || away;
      b.side = dir;
      p.vd = dir * 1.15; p.vx = (p.ctl.mx || p.facing) * 60;
      audio.sfx('dribble'); audio.sfx('squeak');
      const od = rd(p.x, p.d, o.x, o.d);
      // Ankles only fall when the defender has committed the wrong way: lunging, reaching or recovering.
      const wrongWay = Math.sign(o.vd) === -dir && Math.abs(o.vd * DS) > 75;
      const committed = o.state === 'reach' || o.lag > 0 || wrongWay;
      if (od < 22 && o.h === 0 && o.state !== 'fall' && committed && (o.ankleSafe || 0) <= 0) {
        o.state = 'fall'; o.st = 0; o.vx = 0; o.vd = 0; o.ankleSafe = 7;
        p.stats.ankles++; say(p, 'ANKLES!', '#ffd23f'); bannerOn('ANKLES!', p.ch.name + ' SHOOK ' + o.ch.name, '#ffd23f', 1);
        audio.sfx('crowd', 0.6); G.hype = 1; G.trauma = 0.3;
        if (p.human) ARC.unlock('h_ankles');
        if (G.tut) G.tut.flag = 'ankles';
      } else if (od < 30) say(p, 'SHAKE', '#e8e0ff');
      if (G.tut) G.tut.crossed = true;
    }
    function trySteal(p, o) {
      p.state = 'reach'; p.st = 0; p.stealCd = 0.9; audio.sfx('swipe');
      const b = G.ball;
      if (b.owner === o && stealable(p, o)) {
        giveBall(p, false); p.stats.steals++;
        say(p, 'STOLEN!', '#9cf26b'); audio.sfx('crowd', 0.4); G.hype = 0.8;
        o.lag = 0.5; if (G.tut) G.tut.flag = 'steal'; return;
      }
      if (b.state === 'loose' && rd(p.x, p.d, b.x, b.d) < 18 && b.h < 30) { giveBall(p, !!(b.shotBy && b.shotBy.i === p.i)); b.shotBy = null; return; }
      // a whiff costs you: you're off balance for a moment
      p.lag = 0.45;
      if (b.owner === o && rd(p.x, p.d, o.x, o.d) < 30) say(p, 'REACHED', '#ff8a8a');
    }
    function startShot(p, o) {
      if (!p.cleared) { say(p, 'CLEAR IT!', '#ff3b4a'); audio.sfx('error'); p.shootCd = 0.3; return; }
      const dist = hoopDist(p.x, p.d);
      const dunkR = 20 + p.ch.dnk * 4 + (p.buffs.giant > 0 ? 10 : 0);
      const fast = p.turboOn || Math.abs(p.vx) > 90;
      if (dist < dunkR && p.ch.dnk >= 2 && (fast || p.ctl.turbo)) {
        p.state = 'dunk'; p.st = 0; p.dk = { x0: p.x, d0: p.d, slam: false }; p.facing = 1;
        audio.sfx('squeak'); G.hype = Math.max(G.hype, 0.7);
        return;
      }
      p.state = 'shoot'; p.st = 0; p.meter = 0; p.vh = 92; p.h = 0.01; p.vx *= 0.3; p.vd *= 0.3;
      p.facing = 1;
    }
    function shotChance(p, timing) {
      const o = G.p[1 - p.i], dist = hoopDist(p.x, p.d);
      let base = dist < 40 ? 0.72 : dist < R3 ? 0.58 - (dist - 40) / 110 * 0.12 : Math.max(0.08, 0.42 - (dist - R3) / 110 * 0.22);
      base += (p.ch.sht - 3) * (dist < 40 ? 0.02 : 0.045);
      if (timing === 'perfect') base = 0.55 + base * 0.52; else if (timing === 'bad') base *= 0.42;
      const od = rd(p.x, p.d, o.x, o.d);
      if (od < 32 && o.buffs.freeze <= 0 && o.state !== 'fall') { const f = 1 - od / 32; base *= 1 - (o.h > 4 ? 0.45 : 0.2) * f * (o.buffs.giant > 0 ? 1.3 : 1) * (1 + (o.ch.def - 3) * 0.08); }
      if (p.onFire > 0) base += 0.16;
      return U.clamp(base, 0.03, 0.97);
    }
    function greenW(p) { return 0.06 + (p.ch.sht - 3) * 0.012 + (p.onFire > 0 ? 0.07 : 0); }
    function releaseShot(p) {
      if (p.state !== 'shoot' && !(p.h === 0 && p.hasBall && p.meter > 0)) return;
      if (!p.hasBall) { p.state = p.h > 0 ? 'shoot' : 'idle'; return; }
      const o = G.p[1 - p.i], q = p.meter, w = greenW(p), off = Math.abs(q - 0.86);
      const timing = off <= w ? 'perfect' : off <= w + 0.13 ? 'good' : 'bad';
      if (G.tut && p.i === 0 && timing === 'perfect') G.tut.flag = 'perfect';
      say(p, timing === 'perfect' ? 'PERFECT' : timing === 'good' ? 'GOOD' : q < 0.86 ? 'EARLY' : 'LATE', timing === 'perfect' ? '#9cf26b' : timing === 'good' ? '#ffd23f' : '#ff8a8a');
      p.meter = 0; p.shootCd = 0.4; p.state = p.h > 0 ? 'shoot' : 'idle';
      const dist = hoopDist(p.x, p.d), pts = dist > R3 ? 3 : 2;
      p.stats.fga++; if (pts === 3) p.stats.tpa++;
      // block?
      const od = rd(p.x, p.d, o.x, o.d);
      if (canBlock(o, p, p.h + 34)) return blocked(p, o);
      // A perfect release with nobody in your face always drops. Everything else is a percentage.
      const open = od > 30 || o.buffs.freeze > 0 || o.state === 'fall' || (o.h === 0 && od > 18 && o.x < p.x);
      const make = (timing === 'perfect' && open && dist <= R3 + 40) || Math.random() < shotChance(p, timing);
      launch(p, make, pts, timing);
    }
    function launch(p, make, pts, timing) {
      const b = G.ball;
      for (const q of G.p) q.hasBall = false;
      b.owner = null; b.state = 'shot'; b.last = p; b.shotBy = p;
      const sx = p.x + 4, sd = p.d, sh = p.h + 34;
      const dist = hoopDist(p.x, p.d);
      const airball = !make && timing === 'bad' && Math.random() < 0.35;
      const tx = airball ? HX - 16 : HX, td = HD + (airball ? U.rand(-0.1, 0.1) : 0), th = RIM_H + 2;
      const T = 0.6 + dist / 420;
      b.shot = { p, make, pts, timing, airball, sx, sd, sh, T, t: 0, tx, td, th, vx: (tx - sx) / T, vd: (td - sd) / T, vh: (th - sh + 0.5 * GRAV * T * T) / T, beforeHorn: G.clock > 0 || G.L.to || G.ot };
      b.x = sx; b.d = sd; b.h = sh;
      G.shotClock = SHOT_CLOCK;
    }
    function reachTop(o) { return o.h + 44 * (o.ch.big ? 1.15 : 1) * (o.buffs.giant > 0 ? 1.35 : 1); }
    function canBlock(o, p, ballH) {
      if (o.buffs.freeze > 0 || o.state === 'fall' || o.h < 5) return false;
      const od = rd(p.x, p.d, o.x, o.d);
      return o.vh > -45 && od < 15 + (o.buffs.giant > 0 ? 8 : 0) + (o.ch.def - 3) && o.x > p.x - 4 && reachTop(o) >= ballH - 2;
    }
    function blocked(p, o) {
      const b = G.ball;
      for (const q of G.p) q.hasBall = false;
      b.owner = null; b.state = 'loose'; b.last = o; b.shotBy = p;
      b.x = p.x + 4; b.d = p.d; b.h = p.h + 32;
      b.vx = -U.rand(80, 150); b.vd = U.rand(-0.6, 0.6); b.vh = U.rand(40, 120);
      if (G.tut && o.i === 0) G.tut.flag = 'block';
      o.stats.blocks++; say(o, 'BLOCKED!', '#ff6ab0'); bannerOn('REJECTED!', o.ch.name.split(' ')[0] + ' SAYS NO', '#ff6ab0', 1);
      audio.sfx('rejected'); audio.sfx('crowd', 0.7); G.trauma = 0.5; G.hype = 1;
    }
    function updDunk(p, dt) {
      const k = p.dk, T = 0.42;
      if (!k.slam) {
        const f = Math.min(1, p.st / T);
        p.x = U.lerp(k.x0, HX - 8, f); p.d = U.lerp(k.d0, HD, f); p.h = Math.sin(f * Math.PI / 2) * (RIM_H - 40);
        if (f >= 1) {
          k.slam = true; p.st = 0;
          const o = G.p[1 - p.i];
          p.stats.fga++;
          const odd = rd(o.x, o.d, p.x, p.d), near = o.buffs.freeze <= 0 && o.state !== 'fall' && odd < 24;
          if (near && o.h > 5 && odd < 22 && reachTop(o) >= RIM_H - 4 + (p.ch.dnk - 3) * 2) { p.state = 'block'; p.vh = 0; return blocked(p, o); }
          const make = !near || Math.random() < 0.8 + (p.ch.dnk - 3) * 0.05 + (p.onFire > 0 ? 0.1 : 0);
          const b = G.ball; for (const q of G.p) q.hasBall = false;
          b.owner = null; b.last = p; b.shotBy = p;
          if (make) {
            b.state = 'net'; b.x = HX; b.d = HD; b.h = RIM_H; b.vh = -140; b.vx = 0; b.vd = 0; b.netT = 0;
            G.netT = 0.5; G.trauma = 0.9; audio.sfx('board'); audio.sfx('impact');
            p.stats.dunks++;
            score(p, 2, true, 'dunk');
          } else {
            b.state = 'loose'; b.x = HX - 2; b.d = HD; b.h = RIM_H + 4; b.vx = -U.rand(60, 120); b.vd = U.rand(-0.5, 0.5); b.vh = U.rand(90, 160);
            audio.sfx('rim'); say(p, 'RIMMED OUT', '#ff8a8a');
          }
        }
      } else {
        // hang on the rim, then drop
        if (p.st > 0.25) { p.vh = -20; p.state = 'idle'; p.h = Math.max(p.h, 0.01); }
      }
    }
    function holdBall(dt) {
      const b = G.ball, p = b.owner;
      if (!p) return;
      if (p.state === 'shoot' || p.state === 'dunk' || p.state === 'block') { b.x = p.x + p.facing * 2; b.d = p.d; b.h = p.h + (p.state === 'dunk' ? 42 : 33); return; }
      const prev = b.dribPh;
      b.dribPh += dt * (p.turboOn ? 11 : 8);
      if (Math.floor(b.dribPh / Math.PI) !== Math.floor(prev / Math.PI)) audio.sfx('dribble');
      const bs = ballSpot(p); b.x = U.lerp(b.x, bs.x, 0.5); b.d = U.lerp(b.d, bs.d, 0.5); b.h = 2 + Math.abs(Math.cos(b.dribPh)) * 13;
    }
    function updBall(dt) {
      const b = G.ball;
      if (b.state === 'held') return holdBall(dt);
      if (b.state === 'shot') {
        const s = b.shot; s.t += dt;
        b.x = s.sx + s.vx * s.t; b.d = s.sd + s.vd * s.t; b.h = s.sh + s.vh * s.t - 0.5 * GRAV * s.t * s.t;
        if (s.t >= s.T) resolveShot(s);
        return;
      }
      if (b.state === 'net') {
        b.netT += dt; b.vh -= GRAV * dt; b.h += b.vh * dt;
        if (b.h <= 0) { b.h = 0; b.vh = 0; b.state = 'dead'; audio.sfx('dribble'); }
        return;
      }
      if (b.state === 'dead') return;
      // loose ball
      b.vh -= GRAV * dt;
      b.x += b.vx * dt; b.d += b.vd * dt; b.h += b.vh * dt;
      if (b.h <= 0) { b.h = 0; if (b.vh < -40) { b.vh = -b.vh * 0.62; audio.sfx('dribble'); } else b.vh = 0; b.vx *= 0.8; b.vd *= 0.8; }
      if (b.h === 0) { b.vx = U.approach(b.vx, 0, 60 * dt); b.vd = U.approach(b.vd, 0, 0.4 * dt); }
      if (b.x < XMIN - 10) { b.x = XMIN - 10; b.vx = Math.abs(b.vx) * 0.6; }
      if (b.x > BOARD_X - 2) { b.x = BOARD_X - 2; b.vx = -Math.abs(b.vx) * 0.6; if (b.h > RIM_H - 6) audio.sfx('board'); }
      if (b.d < 0) { b.d = 0; b.vd = Math.abs(b.vd) * 0.6; }
      if (b.d > 1) { b.d = 1; b.vd = -Math.abs(b.vd) * 0.6; }
      // grab it
      let best = null, bd = 1e9;
      for (const p of G.p) {
        if (p.buffs.freeze > 0 || p.state === 'fall' || p.tutAway) continue;
        const reach = 26 + p.h + (p.buffs.giant > 0 ? 14 : 0) + (p.ch.big ? 4 : 0);
        const dd = rd(p.x, p.d, b.x, b.d);
        if (dd < 12 + (p.buffs.giant > 0 ? 6 : 0) && b.h < reach && dd < bd) { bd = dd; best = p; }
      }
      if (best) {
        const off = b.shotBy && b.shotBy.i === best.i;
        giveBall(best, off);
        if (b.shotBy) { best.stats.reb++; say(best, off ? 'OFF. BOARD' : 'REBOUND', '#e8e0ff'); }
        b.shotBy = null;
      }
    }
    function resolveShot(s) {
      const b = G.ball, p = s.p;
      if (s.make) {
        b.state = 'net'; b.x = HX; b.d = HD; b.h = RIM_H; b.vh = -90; b.vx = 0; b.vd = 0; b.netT = 0;
        G.netT = 0.5;
        const clean = s.timing === 'perfect';
        audio.sfx(clean ? 'swish' : 'rim'); if (!clean) audio.sfx('swish');
        if (s.pts === 3) p.stats.tpm++;
        score(p, s.pts, s.beforeHorn, clean ? 'swish' : 'make');
      } else if (s.airball) {
        b.state = 'loose'; b.vx = s.vx * 0.6; b.vd = s.vd; b.vh = -60;
        say(p, 'AIRBALL', '#ff8a8a'); audio.sfx('crowd', 0.2);
        p.streak = 0; if (p.onFire > 0) { p.onFire--; }
      } else {
        b.state = 'loose';
        const back = Math.random() < 0.4;
        if (back) { audio.sfx('board'); b.vx = -U.rand(30, 90); b.vh = U.rand(40, 100); }
        else { audio.sfx('rim'); b.vx = -U.rand(50, 130); b.vh = U.rand(80, 170); }
        b.vd = U.rand(-0.55, 0.55); b.x = HX - 6; b.h = RIM_H + 2;
        p.streak = 0; if (p.onFire > 0) p.onFire--;
      }
      if (G.buzzerShot) { G.buzzerShot = false; if (s.make && s.beforeHorn) G.winShotHorn = p.i; if (!s.make) setTimeout0(afterHorn); }
    }
    // after-horn misses end the game on the next tick so the ball keeps moving
    function setTimeout0(fn) { G.pending = fn; }
    function score(p, pts, counts, kind) {
      const o = G.p[1 - p.i];
      if (!counts) { say(p, 'NO GOOD - HORN', '#ff8a8a'); if (G.clock <= 0) G.pending = afterHorn; return; }
      let v = pts;
      if (p.buffs.double > 0) { v *= 2; p.buffs.double = 0; }
      p.score += v; p.stats.fgm++;
      G.allowed[o.i] += v;
      p.streak++; o.streak = 0; if (o.onFire > 0) { o.onFire = 0; }
      if (p.onFire > 0) p.onFire--;
      if (p.streak === 3 && p.onFire <= 0) { p.onFire = 4; bannerOn('BLAZING!', p.ch.name + ' IS RED HOT', '#ff6a2a', 1.4); audio.sfx('onfire'); if (p.human) ARC.unlock('h_blaze'); }
      else if (kind === 'dunk') bannerOn('SLAM!', '+' + v, '#ff3b4a', 1.1);
      else if (G.buzzerShot || (G.clock <= 0 && !G.L.to && !G.ot)) bannerOn('BUZZER BEATER!', '+' + v, '#ffd23f', 1.6);
      else if (pts === 3) bannerOn(kind === 'swish' ? 'SPLASH!' : 'FROM DEEP!', '+' + v, '#3df2ff', 1.1);
      else if (kind === 'swish') say(p, 'NOTHING BUT NET', '#9cf26b');
      G.nums.push({ x: HX, y: fy(HD) - RIM_H - 6, text: '+' + v, color: v > 3 ? '#ffd23f' : '#ffffff', t: 0 });
      audio.sfx('crowd', v >= 3 ? 1 : 0.5); G.hype = 1;
      for (let i = 0; i < 14; i++) G.parts.push({ x: HX + U.rand(-6, 6), d: HD, h: RIM_H - 4, vx: U.rand(-50, 50), vh: U.rand(20, 110), life: 0.7, max: 0.7, c: ['#ffd23f', '#ffffff', p.ch.jersey][i % 3], s: 1, g: 300 });
      G.phase = 'score'; G.phaseT = 0; G.scorer = p.i;
      if (G.tut && p.i === 0) G.tut.made = { pts, kind };
      p.state = p.h > 0 ? p.state : 'celebrate'; p.st = 0;
    }
    function separate() {
      const [a, b] = G.p;
      const dx = b.x - a.x, dd = (b.d - a.d) * DS, dist = Math.hypot(dx, dd), min = 11 + (a.ch.big || b.ch.big ? 3 : 0);
      if (dist < min && dist > 0.01 && a.state !== 'dunk' && b.state !== 'dunk') {
        const push = (min - dist) / 2, nx = dx / dist, nd = dd / dist;
        const wa = a.hasBall ? 1.4 : 0.6, wb = b.hasBall ? 1.4 : 0.6;
        a.x -= nx * push * wa; a.d -= nd * push * wa / DS; b.x += nx * push * wb; b.d += nd * push * wb / DS;
        for (const p of G.p) { p.x = U.clamp(p.x, XMIN, XMAX - 6); p.d = U.clamp(p.d, 0.02, 0.98); }
      }
    }
    function updPowers(dt) {
      G.puT -= dt;
      if (G.puT <= 0 && G.powers.length < 1) {
        G.puT = U.rand(16, 26);
        const kind = U.choice(Object.keys(POWERS));
        let x, d; do { x = U.rand(XMIN + 20, HX - 40); d = U.rand(0.1, 0.9); } while (G.p.some(p => rd(p.x, p.d, x, d) < 40));
        G.powers.push({ kind, x, d, t: 0, life: 11 });
        audio.sfx('powerup');
      }
      for (const q of G.powers) q.t += dt;
      G.powers = G.powers.filter(q => !q.taken && q.t < q.life);
      if (G.pending) { const f = G.pending; G.pending = null; f(); }
    }
    function takePower(p, q) {
      q.taken = true;
      const P = POWERS[q.kind], o = G.p[1 - p.i];
      if (q.kind === 'fire') { p.onFire = 3; audio.sfx('onfire'); }
      else if (q.kind === 'shoes') p.buffs.shoes = 8;
      else if (q.kind === 'double') p.buffs.double = 1;
      else if (q.kind === 'freeze') { o.buffs.freeze = 2.2; o.vx = 0; o.vd = 0; audio.sfx('freeze'); }
      else if (q.kind === 'giant') p.buffs.giant = 9;
      audio.sfx('powerup');
      say(p, P.name, P.color);
      bannerOn(P.name, P.desc.toUpperCase(), P.color, 1);
    }
    function updParts(dt) {
      for (const q of G.parts) { q.life -= dt; q.x += q.vx * dt; q.vh -= (q.g || 120) * dt; q.h = Math.max(0, q.h + q.vh * dt); }
      G.parts = G.parts.filter(q => q.life > 0);
      for (const n of G.nums) n.t += dt;
      G.nums = G.nums.filter(n => n.t < 1);
      G.netT = Math.max(0, G.netT - dt);
    }
    function updOver(dt) {
      const go = S.go; go.t += dt;
      const items = ['REMATCH', 'NEW PLAYERS', 'MAIN MENU'];
      S.sel = ARC.menuNav(S.sel, items.length);
      const mm = ARC.menuMouse(items, S.sel, W / 2, 182, 12);
      S.sel = mm.sel;
      if (go.t > 0.6 && (input.menu('confirm') || mm.click)) {
        audio.sfx('confirm');
        if (S.sel === 0) startGame();
        else if (S.sel === 1) { S.pick = 0; toScene('pick'); }
        else { G = null; toScene('menu'); }
      }
      if (input.menu('back')) { audio.sfx('back'); G = null; toScene('menu'); }
    }

    /* ======================= Rendering ======================= */
    function render(ctx) {
      ctx.imageSmoothingEnabled = false;
      switch (S.scene) {
        case 'title': drawTitle(ctx); break;
        case 'menu': drawBackdrop(ctx, true); drawMenu(ctx); break;
        case 'pick': drawBackdrop(ctx, true); drawPick(ctx); break;
        case 'how': drawBackdrop(ctx, true); drawHow(ctx); break;
        case 'achs': drawBackdrop(ctx, true); drawAchs(ctx); break;
        case 'game': drawGame(ctx); if (S.paused) drawPause(ctx); break;
        case 'over': drawBackdrop(ctx, true); drawOver(ctx); break;
      }
    }
    function drawCrowd(ctx, t, hype) {
      const A = art();
      for (const c of A.crowd) {
        const j = Math.max(0, Math.sin(t * (6 + hype * 6) + c.ph)) * (1 + hype * 3);
        ctx.fillStyle = c.c; ctx.fillRect(Math.round(c.x), Math.round(c.y - j + 3), 4, 4);
        ctx.fillStyle = c.s; ctx.fillRect(Math.round(c.x) + 1, Math.round(c.y - j), 2, 3);
        if (hype > 0.7 && Math.sin(c.ph * 7) > 0.6) { ctx.fillStyle = c.s; ctx.fillRect(Math.round(c.x) - 1, Math.round(c.y - j - 2), 1, 3); ctx.fillRect(Math.round(c.x) + 4, Math.round(c.y - j - 2), 1, 3); }
      }
      // chain-link fence over the crowd
      ctx.fillStyle = 'rgba(160,150,190,.16)';
      for (let x = 0; x < W; x += 4) ctx.fillRect(x, 70, 1, 52);
      for (let y = 72; y < 122; y += 4) ctx.fillRect(0, y, W, 1);
      // light poles
      for (const lx of [30, 370]) {
        ctx.fillStyle = '#3a3050'; ctx.fillRect(lx, 20, 2, 100);
        ctx.fillStyle = '#ffe9b0'; ctx.fillRect(lx - 6, 18, 14, 4);
        ctx.fillStyle = 'rgba(255,233,176,.06)'; ctx.beginPath(); ctx.moveTo(lx - 6, 22); ctx.lineTo(lx + 8, 22); ctx.lineTo(lx + 60, 210); ctx.lineTo(lx - 60, 210); ctx.fill();
      }
    }
    function drawBackdrop(ctx, dim) {
      const A = art();
      ctx.drawImage(A.bg, 0, 0); drawCrowd(ctx, S.t, 0.3); ctx.drawImage(A.court, 0, 0); drawHoopBack(ctx); drawHoopFront(ctx, 0);
      if (dim) { ctx.fillStyle = 'rgba(8,4,20,.72)'; ctx.fillRect(0, 0, W, H); }
    }
    function drawHoopBack(ctx) {
      const by = fy(HD), ry = by - RIM_H;
      // pole, padding and arm
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(BOARD_X + 8, by - 2, 22, 4);
      ctx.fillStyle = '#1a1430'; ctx.fillRect(BOARD_X + 15, by - 96, 8, 95);
      ctx.fillStyle = '#5a5470'; ctx.fillRect(BOARD_X + 16, by - 96, 6, 95);
      ctx.fillStyle = '#2f6fd6'; ctx.fillRect(BOARD_X + 15, by - 40, 8, 38); ctx.fillStyle = '#1f4c9c'; ctx.fillRect(BOARD_X + 21, by - 40, 2, 38);
      ctx.fillStyle = '#5a5470'; ctx.fillRect(BOARD_X + 4, ry - 22, 13, 4);
      // backboard: a glass board seen at an angle
      const top = ry - 34, bh = 44;
      ctx.fillStyle = '#0c0816';
      ctx.beginPath(); ctx.moveTo(BOARD_X - 4, top + 3); ctx.lineTo(BOARD_X + 6, top - 3); ctx.lineTo(BOARD_X + 6, top + bh - 3); ctx.lineTo(BOARD_X - 4, top + bh + 3); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(220,235,255,.9)';
      ctx.beginPath(); ctx.moveTo(BOARD_X - 3, top + 3); ctx.lineTo(BOARD_X + 5, top - 2); ctx.lineTo(BOARD_X + 5, top + bh - 3); ctx.lineTo(BOARD_X - 3, top + bh + 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ff3b4a'; ctx.fillRect(BOARD_X - 1, top + 22, 1, 12); ctx.fillRect(BOARD_X + 3, top + 20, 1, 12); ctx.fillRect(BOARD_X - 1, top + 22, 4, 1);
      ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(BOARD_X - 2, top + 5, 1, 10);
      // back half of the rim
      ctx.fillStyle = '#0c0816'; ctx.fillRect(HX - 10, ry - 3, 20, 3);
      ctx.fillStyle = '#c8501e'; ctx.fillRect(HX - 9, ry - 2, 18, 1);
      ctx.fillStyle = '#a03a10'; ctx.fillRect(HX + 9, ry - 2, BOARD_X - HX - 10, 2);
    }
    function drawHoopFront(ctx, sway) {
      const ry = fy(HD) - RIM_H;
      // net
      const s = Math.sin(S.t * 30) * sway * 2;
      ctx.fillStyle = 'rgba(245,245,255,.9)';
      for (let i = 0; i < 7; i++) { const x0 = HX - 9 + i * 3; for (let k = 0; k < 13; k++) { const pull = (HX - x0) * k / 30; ctx.fillRect(Math.round(x0 + pull + s * k / 12), ry + 1 + k, 1, 1); } }
      for (let k = 3; k < 13; k += 3) { const w = 18 - k * 0.8; ctx.fillRect(Math.round(HX - w / 2 + s * k / 12), ry + 1 + k, Math.round(w), 1); }
      // front of the rim
      ctx.fillStyle = '#0c0816'; ctx.fillRect(HX - 11, ry - 1, 22, 4);
      ctx.fillStyle = '#ff6a2a'; ctx.fillRect(HX - 10, ry, 20, 2);
      ctx.fillStyle = '#ffb05a'; ctx.fillRect(HX - 8, ry, 12, 1);
    }
    function drawGame(ctx) {
      const A = art();
      const sh = G.trauma * G.trauma * (ARC.save.settings.reduceShake ? 1 : 4);
      ctx.save();
      if (sh > 0.1) ctx.translate(Math.round(U.rand(-sh, sh)), Math.round(U.rand(-sh, sh)));
      ctx.drawImage(A.bg, 0, 0); drawCrowd(ctx, G.t, G.hype); ctx.drawImage(A.court, 0, 0);
      // power-ups on the floor
      for (const q of G.powers) {
        const P = POWERS[q.kind], x = Math.round(q.x), y = Math.round(fy(q.d)), bob = Math.sin(q.t * 5) * 2;
        if (q.life - q.t < 3 && Math.floor(q.t * 8) % 2) continue;
        ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x - 4, y - 1, 8, 2);
        ctx.fillStyle = P.color; ctx.fillRect(x - 4, y - 14 + bob, 8, 8); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 2, y - 12 + bob, 2, 2);
        ctx.strokeStyle = P.color; ctx.globalAlpha = 0.5 + Math.sin(q.t * 8) * 0.3; ctx.strokeRect(x - 6.5, y - 16.5 + bob, 13, 12); ctx.globalAlpha = 1;
      }
      if (G.ring) {
        const x = Math.round(G.ring.x), y = Math.round(fy(G.ring.d)), pul = 1 + Math.sin(G.t * 6) * 0.15;
        ctx.strokeStyle = '#ffd23f'; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.ellipse(x, y, 12 * pul, 12 * pul * FD / DS, 0, 0, 7); ctx.stroke();
        ctx.globalAlpha = 0.25; ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(x, y, 10, 10 * FD / DS, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 1, y - 22 + Math.sin(G.t * 5) * 2, 3, 6); ctx.fillRect(x - 3, y - 17 + Math.sin(G.t * 5) * 2, 7, 2);
      }
      // shadows
      const b = G.ball;
      ctx.fillStyle = 'rgba(0,0,0,.32)';
      for (const p of G.p) { const w = (p.ch.big ? 14 : 12) * (p.buffs.giant > 0 ? 1.35 : 1) * Math.max(0.5, 1 - p.h / 120); ctx.fillRect(Math.round(p.x - w / 2), Math.round(fy(p.d)) - 1, Math.round(w), 3); }
      ctx.fillRect(Math.round(b.x) - 2, Math.round(fy(b.d)) - 1, 5, 2);
      // depth-sorted scene
      const list = [];
      for (const p of G.p) list.push({ d: p.d, f: () => { drawBaller(ctx, p, G.t); } });
      list.push({ d: HD - 0.001, f: () => drawHoopBack(ctx) });
      list.push({ d: HD + 0.002, f: () => drawHoopFront(ctx, G.netT) });
      const nearRim = (b.state === 'net' && b.h > RIM_H - 14) || (b.state === 'shot' && b.shot.t > b.shot.T - 0.06);
      const ballD = b.owner ? b.owner.d + 0.0005 : nearRim ? HD + 0.001 : b.d;
      list.push({ d: ballD, f: () => { const fire = (b.owner && b.owner.onFire > 0) || (b.shot && b.shot.p.onFire > 0 && b.state === 'shot'); drawBall(ctx, b.x, fy(b.d) - b.h - 3, G.t, fire); } });
      list.sort((a, c) => a.d - c.d);
      for (const e of list) e.f();
      // particles
      for (const q of G.parts) { ctx.globalAlpha = Math.min(1, q.life / q.max * 2); ctx.fillStyle = q.c; ctx.fillRect(Math.round(q.x), Math.round(fy(q.d) - q.h), q.s + 1, q.s + 1); }
      ctx.globalAlpha = 1;
      // a human defender sees the ball flash when it is low enough to steal
      for (const d of G.p) {
        const h = G.p[1 - d.i];
        if (!d.human || b.owner !== h || !exposed(h) || rd(d.x, d.d, h.x, h.d) > 34) continue;
        const ok = stealable(d, h), x = Math.round(b.x), y = Math.round(fy(b.d) - b.h - 3);
        ctx.strokeStyle = ok ? '#9cf26b' : 'rgba(255,255,255,.6)'; ctx.strokeRect(x - 4.5, y - 4.5, 9, 9);
      }
      // labels over players
      for (const p of G.p) drawTags(ctx, p);
      for (const n of G.nums) { ctx.globalAlpha = Math.min(1, (1 - n.t) * 3); txt(ctx, n.text, n.x, n.y - n.t * 16, { color: n.color, align: 'center', outline: '#000' }); }
      ctx.globalAlpha = 1;
      ctx.restore();
      if (G.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + G.flash * 0.35 + ')'; ctx.fillRect(0, 0, W, H); }
      drawHUD(ctx);
      if (G.banner) drawBanner(ctx, G.banner);
    }
    function drawTags(ctx, p) {
      const sc = (p.ch.big ? 1.15 : 1) * (p.buffs.giant > 0 ? 1.35 : 1);
      const top = Math.round(fy(p.d) - p.h - 44 * sc);
      const col = p.i ? '#ff6ab0' : '#3df2ff';
      const tag = G.two ? 'P' + (p.i + 1) : p.i ? 'CPU' : 'YOU';
      tiny(ctx, tag, Math.round(p.x), top - 6, col, 'center');
      ctx.fillStyle = col; ctx.fillRect(Math.round(p.x) - 1, top, 3, 1); ctx.fillRect(Math.round(p.x), top + 1, 1, 1);
      if (p.onFire > 0) { for (let i = 0; i < 3; i++) { ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff6a2a'; ctx.fillRect(Math.round(p.x) - 4 + i * 3, top - 12 - ((G.t * 20 + i * 5) % 4), 2, 3); } }
      if (p.hasBall && !p.cleared && G.phase === 'live') {
        const blink = Math.floor(G.t * 4) % 2;
        tiny(ctx, 'CLEAR IT', Math.round(p.x), top - 13, blink ? '#ff3b4a' : '#ffffff', 'center');
        ctx.fillStyle = '#ff3b4a'; ctx.fillRect(Math.round(p.x) - 18, top - 10, 5, 1); ctx.fillRect(Math.round(p.x) - 17, top - 11, 1, 3);
      }
      if (p.state === 'shoot' && p.hasBall) {
        // shot meter
        const mx = Math.round(p.x) + 10, my = top + 2, mh = 22, gw = greenW(p);
        ctx.fillStyle = '#0c0816'; ctx.fillRect(mx - 1, my - 1, 5, mh + 2);
        ctx.fillStyle = '#2a2040'; ctx.fillRect(mx, my, 3, mh);
        ctx.fillStyle = '#9cf26b'; const gy0 = my + mh - Math.round((0.86 + gw) / 1.2 * mh), gy1 = my + mh - Math.round((0.86 - gw) / 1.2 * mh); ctx.fillRect(mx, gy0, 3, Math.max(1, gy1 - gy0));
        const fh = Math.round(Math.min(1.2, p.meter) / 1.2 * mh);
        ctx.fillStyle = p.meter > 0.86 + gw ? '#ff3b4a' : '#ffd23f'; ctx.fillRect(mx, my + mh - fh, 3, 1); ctx.fillRect(mx + 1, my + mh - fh, 1, fh);
      }
      if (p.label) { const a = Math.min(1, (0.9 - p.label.t) * 4); ctx.globalAlpha = a; tiny(ctx, p.label.text, Math.round(p.x), top - 20 - p.label.t * 8, p.label.color, 'center'); ctx.globalAlpha = 1; }
    }
    function bar(ctx, x, y, w, v, col) { ctx.fillStyle = '#0c0816'; ctx.fillRect(x - 1, y - 1, w + 2, 5); ctx.fillStyle = '#2a2040'; ctx.fillRect(x, y, w, 3); ctx.fillStyle = col; ctx.fillRect(x, y, Math.round(w * U.clamp(v, 0, 1)), 3); }
    function drawTutHUD(ctx) {
      const T = G.tut, st = TUT[T.i], lines = st.text();
      ARC.panel(ctx, 20, 2, W - 40, 40, { fill: 'rgba(10,6,24,.94)', border: T.done > 0 ? '#9cf26b' : '#3df2ff' });
      tiny(ctx, 'TUTORIAL  ' + (T.i + 1) + '/' + TUT.length, 28, 7, '#8d82ad');
      txt(ctx, st.title, W - 28, 5, { color: T.done > 0 ? '#9cf26b' : '#ffd23f', align: 'right', shadow: '#000' });
      tiny(ctx, lines[0], W / 2, 20, '#ffffff', 'center'); tiny(ctx, lines[1], W / 2, 30, '#e8e0ff', 'center');
      for (let i = 0; i < TUT.length; i++) { ctx.fillStyle = i < T.i || (i === T.i && T.done > 0) ? '#9cf26b' : i === T.i ? '#ffd23f' : '#2a2040'; ctx.fillRect(W / 2 - TUT.length * 5 + i * 10, 46, 8, 2); }
      const p = G.p[0];
      if (st.id === 'turbo' || st.id === 'dunk') { bar(ctx, 30, H - 12, 60, p.turbo / 100, p.turbo > 30 ? '#ffd23f' : '#ff8a2a'); tiny(ctx, 'TURBO', 60, H - 7, '#8d82ad', 'center'); }
      tiny(ctx, 'ESC: PAUSE / RESTART DRILL', W - 8, H - 8, '#5d5470', 'right');
    }
    function drawHUD(ctx) {
      if (G.tut) return drawTutHUD(ctx);
      const [a, b] = G.p;
      ARC.panel(ctx, W / 2 - 104, 2, 208, 30, { fill: 'rgba(10,6,24,.92)', border: '#3a2d63' });
      const side = (p, x, al) => {
        const col = p.i ? '#ff6ab0' : '#3df2ff';
        tiny(ctx, (G.two ? 'P' + (p.i + 1) : p.i ? 'CPU' : 'YOU') + ' ' + p.ch.name, x, 6, col, al);
        txt(ctx, String(p.score), al === 'left' ? x : x, 14, { color: '#ffffff', align: al, scale: 1, shadow: '#000' });
        const bx = al === 'left' ? x + 22 : x - 22 - 40;
        bar(ctx, bx, 16, 40, p.buffs.shoes > 0 ? 1 : p.turbo / 100, p.buffs.shoes > 0 ? '#3df2ff' : p.turbo > 30 ? '#ffd23f' : '#ff8a2a');
        tiny(ctx, 'TURBO', bx + 20, 21, '#8d82ad', 'center');
        const icons = [];
        if (p.onFire > 0) icons.push(['#ff6a2a', 'F']);
        for (const k of ['shoes', 'giant', 'double']) if (p.buffs[k] > 0) icons.push([POWERS[k].color, k === 'shoes' ? 'S' : k === 'giant' ? 'G' : '2X']);
        if (p.buffs.freeze > 0) icons.push(['#9ad8ff', 'ICE']);
        icons.forEach((ic, i) => tiny(ctx, ic[1], al === 'left' ? bx + 44 + i * 10 : bx - 4 - i * 10, 16, ic[0], al === 'left' ? 'left' : 'right'));
      };
      side(a, W / 2 - 100, 'left'); side(b, W / 2 + 100, 'right');
      // clock
      const clock = G.L.to ? 'TO ' + G.L.to : G.ot ? 'NEXT' : U.fmtTime(Math.ceil(G.clock));
      txt(ctx, clock, W / 2, 6, { color: G.clock < 10 && !G.L.to && !G.ot && Math.floor(G.t * 4) % 2 ? '#ff3b4a' : '#ffd23f', align: 'center', shadow: '#000' });
      const sc = Math.ceil(G.shotClock);
      ctx.fillStyle = '#1a0a0a'; ctx.fillRect(W / 2 - 8, 17, 16, 11);
      txt(ctx, String(Math.max(0, sc)), W / 2, 19, { color: sc <= 4 ? '#ff3b4a' : '#ff8a2a', align: 'center' });
      if (G.ot) tiny(ctx, 'SUDDEN DEATH', W / 2, 34, '#ffd23f', 'center');
      if (G.phase === 'live' && G.t < 30 && !G.two) {
        const h = input.touchMode ? 'HOLD SHOOT, LET GO IN THE GREEN   TURBO + SHOOT AT THE RIM = DUNK' : 'HOLD ' + keyOf('hoops', 'shoot') + ' TO SHOOT  ' + keyOf('hoops', 'move') + ' CROSS/STEAL  ' + keyOf('hoops', 'turbo') + ' TURBO';
        ctx.globalAlpha = Math.min(1, (30 - G.t) / 3); tiny(ctx, h, W / 2, H - 8, '#8d82ad', 'center'); ctx.globalAlpha = 1;
      }
    }
    function drawBanner(ctx, b) {
      const inA = U.clamp(b.t / 0.2, 0, 1), a = Math.min(inA, U.clamp((b.dur - b.t) / 0.25, 0, 1));
      const y = 46 + (1 - U.easeOutBack(inA)) * -20;
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(10,4,20,.6)'; ctx.fillRect(0, y - 5, W, 30);
      ctx.fillStyle = b.color; ctx.fillRect(0, y - 5, W, 1); ctx.fillRect(0, y + 24, W, 1);
      txt(ctx, b.text, W / 2, y - 1, { color: b.color, align: 'center', scale: 2, outline: '#000' });
      if (b.sub) tiny(ctx, b.sub, W / 2, y + 17, '#e8e0ff', 'center');
      ctx.globalAlpha = 1;
    }
    function drawLogo(ctx, y, s) {
      txt(ctx, 'BUZZER', W / 2, y, { color: '#ffd23f', align: 'center', scale: s, outline: '#8a2a0a' });
      txt(ctx, 'BEATER', W / 2, y + 9 * s + 2, { color: '#ff6a2a', align: 'center', scale: s, outline: '#2a0a20' });
    }
    function drawTitle(ctx) {
      const A = art(), t = S.t;
      ctx.drawImage(A.bg, 0, 0); drawCrowd(ctx, t, 0.6 + Math.sin(t) * 0.3); ctx.drawImage(A.court, 0, 0); drawHoopBack(ctx);
      // a ball loops from the left into the hoop
      const cyc = (t % 2.4) / 1.6;
      if (cyc <= 1) { const x = U.lerp(60, HX, cyc), h = 20 + Math.sin(cyc * Math.PI) * 90 + (RIM_H - 20) * cyc; drawBall(ctx, x, fy(HD) - h - 3, t, false); }
      drawHoopFront(ctx, cyc > 1 && cyc < 1.3 ? 1 : 0);
      ctx.fillStyle = 'rgba(8,4,20,.45)'; ctx.fillRect(0, 0, W, H);
      const s = S.launchT >= 0 ? 3 + S.launchT * 2 : 3;
      drawLogo(ctx, 34 - (s - 3) * 8, s);
      tiny(ctx, 'ONE-ON-ONE STREET BALL', W / 2, 100, '#e8e0ff', 'center');
      if (Math.floor(t * 2) % 2 && S.launchT < 0) txt(ctx, input.touchMode ? 'TAP TO START' : 'PRESS ANY KEY', W / 2, 160, { color: '#ffffff', align: 'center', shadow: '#000' });
      tiny(ctx, 'WINS ' + (hs.wins.rookie + hs.wins.pro + hs.wins.allstar) + '   STREAK ' + hs.streak + '   BEST ' + hs.bestStreak, W / 2, H - 10, '#8d82ad', 'center');
    }
    function drawMenu(ctx) {
      drawLogo(ctx, 18, 2);
      ARC.drawMenu(ctx, menuItems(), S.sel, W / 2, 84, { gap: 13 });
      const id = menuItems()[S.sel].id;
      const hint = (id === '1p' || id === '2p') && !hs.tutDone ? 'THE TUTORIAL COMES FIRST. IT TAKES 3 MINUTES' : id === '2p' && input.touchMode ? '2 PLAYERS NEEDS A KEYBOARD' : id === 'diff' || id === 'len' ? 'LEFT/RIGHT TO CHANGE' : id === '2p' ? 'P1 USES WASD  P2 USES THE ARROWS' : '';
      if (hint) tiny(ctx, hint, W / 2, H - 10, '#8d82ad', 'center');
    }
    function drawPick(ctx) {
      const who = S.pick, col = who ? '#ff6ab0' : '#3df2ff';
      txt(ctx, S.two ? 'P' + (who + 1) + ' PICK YOUR BALLER' : 'PICK YOUR BALLER', W / 2, 12, { color: col, align: 'center', outline: '#000' });
      ROSTER.forEach((ch, i) => {
        const x = 20 + i * 60, sel = S.picks[who] === i, taken = S.two && who === 1 && S.picks[0] === i;
        ARC.panel(ctx, x, 30, 56, 104, { fill: sel ? 'rgba(40,30,80,.95)' : 'rgba(16,10,30,.85)', border: sel ? col : '#3a2d63' });
        const fake = { ch, facing: 1, x: x + 28, d: 0, h: 0, state: sel ? 'celebrate' : 'idle', runPh: 0, hasBall: false, blink: 0, buffs: { giant: 0, freeze: 0 } };
        ctx.save(); ctx.translate(0, 98 - fy(0)); drawBaller(ctx, fake, S.t); ctx.restore();
        tiny(ctx, ch.name.split(' ')[0], x + 28, 104, sel ? '#ffffff' : '#8d82ad', 'center');
        if (ch.name.includes(' ')) tiny(ctx, ch.name.split(' ')[1], x + 28, 111, sel ? '#ffffff' : '#8d82ad', 'center');
        if (taken) tiny(ctx, 'P1', x + 50, 34, '#3df2ff', 'right');
        tiny(ctx, '#' + ch.num, x + 4, 34, '#5d5470');
      });
      const ch = ROSTER[S.picks[who]];
      ARC.panel(ctx, 60, 140, 280, 64, { fill: 'rgba(16,10,30,.92)', border: col });
      txt(ctx, ch.name, 70, 146, { color: '#ffffff' });
      tiny(ctx, ch.blurb.toUpperCase(), 70, 158, '#8d82ad');
      [['SPEED', ch.spd], ['SHOOTING', ch.sht], ['DUNKING', ch.dnk], ['DEFENSE', ch.def]].forEach(([n, v], i) => {
        const yy = 168 + i * 8; tiny(ctx, n, 70, yy, '#e8e0ff');
        for (let k = 0; k < 5; k++) { ctx.fillStyle = k < v ? col : '#2a2040'; ctx.fillRect(130 + k * 10, yy, 8, 4); }
      });
      if (!S.two) tiny(ctx, 'VS CPU: ' + DIFFS[hs.opts.diff].name + '   ' + LENGTHS[hs.opts.len].name, 330, 170, '#ffd23f', 'right');
      tiny(ctx, 'ARROWS CHOOSE   ' + (S.two && who === 1 ? keyOf('hoops2', 'shoot') : 'ENTER') + ' CONFIRM   ESC BACK', W / 2, H - 10, '#8d82ad', 'center');
    }
    function drawHow(ctx) {
      txt(ctx, 'HOW TO PLAY', W / 2, 10, { color: '#ffd23f', align: 'center', outline: '#000' });
      const L = [
        ['MOVE', input.touchMode ? 'THUMB PAD' : 'WASD  (P2: ARROWS)'],
        ['SHOOT', 'HOLD ' + keyOf('hoops', 'shoot') + ', LET GO IN THE GREEN'],
        ['DUNK', 'TURBO + SHOOT NEAR THE RIM'],
        ['CROSSOVER', keyOf('hoops', 'move') + ' WITH BALL. DROPS A LUNGING DEFENDER'],
        ['STEAL', keyOf('hoops', 'move') + ' WHEN THE BALL FLASHES LOW. WHIFFS COST YOU'],
        ['BLOCK', keyOf('hoops', 'shoot') + ' TO JUMP AS THEY RISE. GET IN THEIR FACE'],
        ['TURBO', 'HOLD ' + keyOf('hoops', 'turbo') + '. DRAINS FAST']
      ];
      L.forEach(([a, b], i) => { tiny(ctx, a, 40, 30 + i * 12, '#3df2ff'); tiny(ctx, b, 110, 30 + i * 12, '#e8e0ff'); });
      if (!input.touchMode) tiny(ctx, 'P2 KEYS: ARROWS MOVE  ' + keyOf('hoops2', 'shoot') + ' SHOOT  ' + keyOf('hoops2', 'move') + ' CROSS/STEAL  ' + keyOf('hoops2', 'turbo') + ' TURBO', W / 2, 118, '#ff6ab0', 'center');
      const R2 = ['PERFECT RELEASE + WIDE OPEN = ALWAYS MONEY. CLEAR IT AFTER MISSES.', 'MAKE 3 IN A ROW AND YOU ARE BLAZING: BIGGER GREEN WINDOW.', 'GRAB POWER-UPS ON THE FLOOR: FIREBALL, ROCKET SHOES,', 'DOUBLE UP, ICE PACK AND GROWTH SPURT.', 'SHOT CLOCK IS 14 SECONDS. A TIE GOES TO SUDDEN DEATH.'];
      R2.forEach((s, i) => tiny(ctx, s, W / 2, 134 + i * 10, '#8d82ad', 'center'));
      tiny(ctx, 'PRESS ANY KEY', W / 2, H - 10, '#ffffff', 'center');
    }
    function drawAchs(ctx) {
      txt(ctx, 'ACHIEVEMENTS', W / 2, 8, { color: '#ffd23f', align: 'center', outline: '#000' });
      const list = ARC.achDefs.filter(a => a.game === 'hoops');
      list.forEach((a, i) => {
        const got = ARC.hasAch(a.id), y = 26 + i * 18;
        ctx.fillStyle = got ? '#ffd23f' : '#2a2040'; ctx.fillRect(30, y, 8, 8);
        txt(ctx, got || !a.secret ? a.name : '???', 46, y - 1, { color: got ? '#ffffff' : '#8d82ad' });
        tiny(ctx, got || !a.secret ? a.desc.toUpperCase() : 'SECRET', 46, y + 9, '#5d5470');
      });
    }
    function drawPause(ctx) {
      ctx.fillStyle = 'rgba(6,3,14,.72)'; ctx.fillRect(0, 0, W, H);
      txt(ctx, 'TIMEOUT', W / 2, 62, { color: '#ffd23f', align: 'center', scale: 2, outline: '#2a0a20' });
      const items = pauseItems();
      ARC.panel(ctx, W / 2 - 80, 88, 160, items.length * 14 + 10, { fill: '#160f2a', border: '#ffd23f' });
      ARC.drawMenu(ctx, items, S.pauseSel, W / 2, 96, { gap: 14 });
    }
    function drawOver(ctx) {
      const [a, b] = G.p, wcol = G.winner ? '#ff6ab0' : '#3df2ff';
      txt(ctx, G.two ? 'P' + (G.winner + 1) + ' WINS' : G.winner === 0 ? 'YOU WIN' : 'CPU WINS', W / 2, 8, { color: wcol, align: 'center', scale: 2, outline: '#000' });
      txt(ctx, a.score + ' - ' + b.score, W / 2, 28, { color: '#ffffff', align: 'center' });
      const rows = [['FG', p => p.stats.fgm + '/' + p.stats.fga], ['3PT', p => p.stats.tpm + '/' + p.stats.tpa], ['DUNKS', p => p.stats.dunks], ['STEALS', p => p.stats.steals], ['BLOCKS', p => p.stats.blocks], ['REBOUNDS', p => p.stats.reb], ['ANKLES', p => p.stats.ankles]];
      tiny(ctx, a.ch.name, 130, 44, '#3df2ff', 'center'); tiny(ctx, b.ch.name, 270, 44, '#ff6ab0', 'center');
      rows.forEach(([n, f], i) => { const y = 54 + i * 10; tiny(ctx, n, W / 2, y, '#8d82ad', 'center'); tiny(ctx, String(f(a)), 130, y, '#ffffff', 'center'); tiny(ctx, String(f(b)), 270, y, '#ffffff', 'center'); });
      const w = G.p[G.winner];
      const fake = { ch: w.ch, facing: 1, x: W / 2, d: 0, h: Math.abs(Math.sin(S.t * 5)) * 6, state: 'celebrate', runPh: 0, hasBall: false, blink: 0, buffs: { giant: 0, freeze: 0 } };
      ctx.save(); ctx.translate(0, 168 - fy(0)); drawBaller(ctx, fake, S.t); ctx.restore();
      if (!G.two) tiny(ctx, 'RECORD VS ' + G.D.name + ': ' + hs.wins[G.D.key] + ' WINS   STREAK ' + hs.streak, W / 2, 132, '#ffd23f', 'center');
      ARC.drawMenu(ctx, ['REMATCH', 'NEW PLAYERS', 'MAIN MENU'], S.sel, W / 2, 182, { gap: 12 });
    }

    return {
      update, render,
      autoPause() { if (S.scene === 'game' && !S.paused && G && G.phase !== 'over') { S.paused = true; S.pauseSel = 0; } },
      isPaused() { return S.paused || S.scene !== 'game'; },
      destroy() { audio.music(null); },
      _debug: { get G() { return G; }, S, startGame, stealable: (d, h) => stealable(d, h), hoopDist: (x, d) => hoopDist(x, d) }
    };
  }

  /* ======================= Hub cabinet art ======================= */
  function marquee(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1a0a3a'); g.addColorStop(1, '#ff6a2a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    drawBall(ctx, 12, 18, 0, true); drawBall(ctx, w - 12, 18, 0, false);
    ARC.text(ctx, 'BUZZER', w / 2, 4, { color: '#ffd23f', align: 'center', outline: '#2a0a20' });
    ARC.text(ctx, 'BEATER', w / 2, 19, { color: '#ffffff', align: 'center', outline: '#8a2a0a' });
  }
  function attract(ctx, t) {
    const A = art();
    ctx.save(); ctx.scale(0.62, 0.62); ctx.translate(-138, -62);
    ctx.drawImage(A.bg, 0, 0); ctx.drawImage(A.court, 0, 0);
    const p = { ch: ROSTER[Math.floor(t / 5) % ROSTER.length], facing: 1, x: 250 + Math.sin(t) * 34, d: 0.55, h: 0, state: 'run', runPh: t * 8, hasBall: true, blink: 0, buffs: { giant: 0, freeze: 0 } };
    const cyc = (t % 3) / 3;
    if (cyc > 0.6) { p.state = 'shoot'; p.h = Math.sin((cyc - 0.6) / 0.4 * Math.PI) * 24; p.hasBall = false; }
    drawBaller(ctx, p, t);
    const by = fy(HD) - RIM_H;
    ctx.fillStyle = '#e8e8f0'; ctx.fillRect(BOARD_X, by - 28, 4, 36); ctx.fillStyle = '#ff6a2a'; ctx.fillRect(HX - 7, by, 14, 2);
    if (cyc > 0.6) { const f = (cyc - 0.6) / 0.4, x = U.lerp(p.x, HX, f), y = U.lerp(fy(0.55) - 40, by, f) - Math.sin(f * Math.PI) * 60; drawBall(ctx, x, y, t, false); }
    else drawBall(ctx, p.x + 7, fy(0.55) - 3 - Math.abs(Math.cos(t * 9)) * 13, t, false);
    ctx.restore();
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, 160, 11);
    ARC.tiny(ctx, 'YOU 21', 4, 3, '#3df2ff'); ARC.tiny(ctx, 'CPU 19', 156, 3, '#ff6ab0', 'right');
    ARC.tiny(ctx, '0:0' + (9 - Math.floor(t) % 10), 80, 3, '#ffd23f', 'center');
    if (Math.floor(t * 2) % 2) ARC.tiny(ctx, 'PRESS START', 80, 30, '#ffffff', 'center');
  }
  function pb() {
    const hs = ARC.save.hoops;
    if (!hs || !hs.games) return 'NO GAMES YET';
    const w = (hs.wins ? hs.wins.rookie + hs.wins.pro + hs.wins.allstar : 0);
    return 'WINS <b>' + w + '</b> · BEST STREAK <b>' + (hs.bestStreak || 0) + '</b>';
  }
  ARC.games.hoops = { id: 'hoops', title: 'BUZZER BEATER', color: '#ff6a2a', tagline: 'One-on-one street ball. Shoot, dunk, steal, and catch fire.', marquee, attract, pb, create };
})();
