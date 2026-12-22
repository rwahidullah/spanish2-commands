/* Maraca Arcade — shared engine: save, achievements, audio, input, pixel font, stage loop, widgets */
(function () {
  'use strict';
  const W = 400, H = 225;
  const ARC = window.ARC = window.ARC || {};
  ARC.W = W; ARC.H = H;
  ARC.games = ARC.games || {};

  /* ======================= Utilities ======================= */
  const U = ARC.U = {
    clamp: (v, a, b) => v < a ? a : v > b ? b : v,
    lerp: (a, b, t) => a + (b - a) * t,
    approach: (v, t, d) => v < t ? Math.min(v + d, t) : Math.max(v - d, t),
    rand: (a, b) => a + Math.random() * (b - a),
    randi: (a, b) => (a + Math.random() * (b - a + 1)) | 0,
    choice: arr => arr[(Math.random() * arr.length) | 0],
    chance: p => Math.random() < p,
    rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; },
    easeOut: t => 1 - Math.pow(1 - t, 3),
    easeInOut: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
    easeOutBack: t => { const c = 1.70158, c3 = c + 1; return 1 + c3 * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
    dist: (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay),
    weighted(entries) { // [[item, weight], ...]
      let total = 0; for (const e of entries) total += e[1];
      let r = Math.random() * total;
      for (const e of entries) { r -= e[1]; if (r <= 0) return e[0]; }
      return entries[entries.length - 1][0];
    },
    fmtTime(sec) { sec = Math.max(0, sec); const m = Math.floor(sec / 60), s = Math.floor(sec % 60); return m + ':' + String(s).padStart(2, '0'); },
    fmtNum: n => Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','),
    today() { const d = new Date(); return (d.getMonth() + 1) + '/' + d.getDate() + '/' + String(d.getFullYear()).slice(2); }
  };

  /* ======================= Save system ======================= */
  const SAVE_KEY = 's2cmd_arcade_v1';
  const DEFAULT_BINDS = {
    johns: {
      left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], up: ['KeyW', 'ArrowUp'], down: ['KeyS', 'ArrowDown'],
      jump: ['Space', 'KeyW'], dash: ['ShiftLeft', 'ShiftRight'], swapPrev: ['KeyQ', ''], swapNext: ['KeyE', ''],
      interact: ['KeyF', ''], medkit: ['KeyR', ''], shoot: ['KeyJ', ''], pause: ['Escape', 'KeyP']
    },
    kick: {
      laneUp: ['KeyW', 'ArrowUp'], laneDown: ['KeyS', 'ArrowDown'], jump: ['Space', ''], slide: ['KeyC', 'KeyX'],
      surge: ['ShiftLeft', 'ShiftRight'], kick: ['KeyE', 'Enter'], pause: ['Escape', 'KeyP']
    },
    hoops: {
      up: ['KeyW', ''], down: ['KeyS', ''], left: ['KeyA', ''], right: ['KeyD', ''],
      shoot: ['KeyF', 'Space'], move: ['KeyG', ''], turbo: ['ShiftLeft', ''], pause: ['Escape', 'KeyP']
    },
    ride: {
      left: ['KeyA', 'ArrowLeft'], right: ['KeyD', 'ArrowRight'], jump: ['Space', 'ArrowUp'], brake: ['KeyS', 'ArrowDown'],
      ability: ['KeyE', 'ShiftLeft'], pause: ['Escape', 'KeyP']
    },
    hoops2: {
      up: ['ArrowUp', ''], down: ['ArrowDown', ''], left: ['ArrowLeft', ''], right: ['ArrowRight', ''],
      shoot: ['Period', 'Enter'], move: ['Comma', ''], turbo: ['ShiftRight', 'Slash']
    }
  };
  const ACTION_LABELS = {
    johns: { left: 'Move left', right: 'Move right', up: 'Aim up / enter door', down: 'Crouch / drop through', jump: 'Jump', dash: 'Dash', shoot: 'Shoot (also mouse)', swapPrev: 'Previous weapon', swapNext: 'Next weapon', interact: 'Interact / pick up', medkit: 'Use medkit', pause: 'Pause' },
    kick: { laneUp: 'Lane up', laneDown: 'Lane down', jump: 'Jump', slide: 'Slide', surge: 'Surge (hold)', kick: 'Final Kick', pause: 'Pause' },
    hoops: { up: 'Move back (court)', down: 'Move forward (court)', left: 'Move left', right: 'Move right', shoot: 'Shoot (hold) / block', move: 'Crossover / steal', turbo: 'Turbo (hold)', pause: 'Pause' },
    ride: { left: 'Steer left', right: 'Steer right', jump: 'Hop', brake: 'Brake (hold)', ability: 'Use ability', pause: 'Pause' },
    hoops2: { up: 'P2 move back', down: 'P2 move forward', left: 'P2 move left', right: 'P2 move right', shoot: 'P2 shoot / block', move: 'P2 crossover / steal', turbo: 'P2 turbo (hold)' }
  };
  ARC.ACTION_LABELS = ACTION_LABELS;
  function freshSave() {
    return {
      v: 1,
      settings: { master: 0.7, soundOn: false, music: true, sfx: true, scanlines: true, reduceShake: false, autoAim: false, lastMode: '', binds: JSON.parse(JSON.stringify(DEFAULT_BINDS)) },
      stats: { runs: 0, johns: 0, timePlayed: 0, kickRuns: 0, kickMeters: 0 },
      johns: { tutorialDone: false, stateUnlocked: false, highs: { warmup: [], race: [], hill: [], state: [] }, counters: { seaSalt: 0 }, bestRoom: 0, lastDiff: 'race' },
      kick: { highs: { jv: [], varsity: [], elite: [] }, dists: { jv: [], varsity: [], elite: [] }, counters: {}, bestDist: 0, lastDiff: 'varsity' },
      hoops: { games: 0, wins: { rookie: 0, pro: 0, allstar: 0 }, losses: 0, streak: 0, bestStreak: 0, bestMargin: 0, pvp: 0, opts: { diff: 'pro', len: '3', p1: 0, p2: 2 } },
      ride: { highs: [], dists: [], peaches: 0, bestDist: 0, games: 0, owned: { skins: ['bike'], themes: ['day'], abil: ['zoom'] }, eq: { skin: 'bike', theme: 'day', abil: 'zoom' }, lv: {}, counters: {}, tutSeen: false },
      ghosts: {},
      ach: {},
      lastInitials: 'AAA'
    };
  }
  function deepMerge(base, over) {
    if (!over || typeof over !== 'object') return base;
    for (const k of Object.keys(base)) {
      if (!(k in over)) continue;
      const b = base[k], o = over[k];
      if (b && typeof b === 'object' && !Array.isArray(b) && o && typeof o === 'object' && !Array.isArray(o)) base[k] = deepMerge(b, o);
      else if (typeof o === typeof b || b === null) base[k] = o;
    }
    // keep unknown keys in open maps (achievements, ghosts)
    for (const k of Object.keys(over)) if (!(k in base)) base[k] = over[k];
    return base;
  }
  function loadSave() {
    let s = freshSave();
    try { const raw = localStorage.getItem(SAVE_KEY); if (raw) s = deepMerge(s, JSON.parse(raw)); } catch (e) {}
    // make sure every action has a binding pair
    for (const g of Object.keys(DEFAULT_BINDS)) for (const a of Object.keys(DEFAULT_BINDS[g])) {
      const b = s.settings.binds[g] && s.settings.binds[g][a];
      if (!Array.isArray(b) || b.length !== 2) { s.settings.binds[g] = s.settings.binds[g] || {}; s.settings.binds[g][a] = DEFAULT_BINDS[g][a].slice(); }
    }
    return s;
  }
  ARC.save = loadSave();
  let saveTimer = 0;
  ARC.persist = function (now) {
    clearTimeout(saveTimer);
    const write = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(ARC.save)); } catch (e) {} };
    if (now) write(); else saveTimer = setTimeout(write, 250);
  };
  ARC.resetBinds = function () { ARC.save.settings.binds = JSON.parse(JSON.stringify(DEFAULT_BINDS)); ARC.persist(); };
  ARC.resetSave = function () { ARC.save = freshSave(); ARC.persist(true); ARC.audio.applyVolumes(); };

  // Export / import save code (ghost replays are left out to keep the code short)
  function checksum(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
  ARC.exportCode = function () {
    const copy = JSON.parse(JSON.stringify(ARC.save));
    delete copy.ghosts;
    const json = JSON.stringify(copy);
    const b64 = btoa(unescape(encodeURIComponent(json)));
    return 'MARACA1.' + b64 + '.' + checksum(b64);
  };
  ARC.importCode = function (code) {
    code = (code || '').trim().replace(/\s+/g, '');
    const parts = code.split('.');
    if (parts.length !== 3 || parts[0] !== 'MARACA1') return { ok: false, msg: 'That doesn’t look like a save code.' };
    if (checksum(parts[1]) !== parts[2]) return { ok: false, msg: 'The code is incomplete. Copy the whole thing.' };
    try {
      const data = JSON.parse(decodeURIComponent(escape(atob(parts[1]))));
      const ghosts = ARC.save.ghosts;
      const s = deepMerge(freshSave(), data);
      s.ghosts = ghosts;
      ARC.save = s;
      ARC.persist(true);
      ARC.audio.applyVolumes();
      return { ok: true, msg: 'Save loaded!' };
    } catch (e) { return { ok: false, msg: 'The code couldn’t be read.' }; }
  };

  /* ======================= Achievements ======================= */
  ARC.achDefs = [];
  ARC.defineAchievements = function (game, list) { list.forEach(a => ARC.achDefs.push(Object.assign({ game }, a))); };
  ARC.hasAch = id => !!ARC.save.ach[id];
  ARC.unlock = function (id) {
    if (ARC.save.ach[id]) return false;
    const def = ARC.achDefs.find(a => a.id === id);
    if (!def) return false;
    ARC.save.ach[id] = Date.now();
    ARC.persist();
    ARC.toast(def.name, def.desc, def.game);
    ARC.audio.sfx('ach');
    return true;
  };
  ARC.toast = function (title, desc, game) {
    const host = document.getElementById('arcToasts');
    if (!host) return;
    const t = document.createElement('div');
    t.className = 'arc-toast arc-toast--' + (game || 'hub');
    t.innerHTML = '<div class="arc-toast__icon" aria-hidden="true"></div><div><p class="arc-toast__k">Achievement unlocked</p><p class="arc-toast__t"></p><p class="arc-toast__d"></p></div>';
    t.querySelector('.arc-toast__t').textContent = title;
    t.querySelector('.arc-toast__d').textContent = desc;
    host.appendChild(t);
    setTimeout(() => t.classList.add('is-out'), 3600);
    setTimeout(() => t.remove(), 4200);
  };

  /* ======================= Audio (all synthesized) ======================= */
  const audio = ARC.audio = (function () {
    let ctx = null, master, musicBus, sfxBus, noiseBuf;
    function ensure() {
      if (!ctx) {
        const C = window.AudioContext || window.webkitAudioContext;
        if (!C) return false;
        ctx = new C();
        master = ctx.createGain(); master.connect(ctx.destination);
        const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
        comp.connect(master);
        musicBus = ctx.createGain(); musicBus.connect(comp);
        sfxBus = ctx.createGain(); sfxBus.connect(comp);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        applyVolumes();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    function on() { const s = ARC.save.settings; return ctx && s.soundOn && s.master > 0; }
    function applyVolumes() {
      if (!ctx) return;
      const s = ARC.save.settings, t = ctx.currentTime;
      master.gain.setTargetAtTime(s.soundOn ? s.master * s.master : 0, t, 0.02);
      musicBus.gain.setTargetAtTime(s.music ? 0.42 : 0, t, 0.02);
      sfxBus.gain.setTargetAtTime(s.sfx ? 0.75 : 0, t, 0.02);
    }
    function tone(o, bus) {
      const t = ctx.currentTime + (o.delay || 0);
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = o.type || 'square';
      osc.frequency.setValueAtTime(o.f, t);
      if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t + (o.slide || o.dur));
      const v = o.vol == null ? 0.2 : o.vol, a = o.attack || 0.004;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + a);
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
      osc.connect(g); g.connect(bus || sfxBus);
      osc.start(t); osc.stop(t + o.dur + 0.02);
    }
    function noise(o, bus) {
      const t = ctx.currentTime + (o.delay || 0);
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter(); f.type = o.filter || 'lowpass';
      f.frequency.setValueAtTime(o.f || 2000, t);
      if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.dur);
      f.Q.value = o.q || 1;
      const g = ctx.createGain(), v = o.vol == null ? 0.2 : o.vol;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(v, t + (o.attack || 0.003));
      g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
      src.connect(f); f.connect(g); g.connect(bus || sfxBus);
      src.start(t, Math.random() * 0.5); src.stop(t + o.dur + 0.02);
    }
    const N = n => 440 * Math.pow(2, (n - 69) / 12);
    const SFX = {
      select: () => tone({ f: 660, dur: 0.05, vol: 0.12 }),
      confirm: () => { tone({ f: 523, dur: 0.07, vol: 0.14 }); tone({ f: 784, dur: 0.12, vol: 0.14, delay: 0.06 }); },
      back: () => tone({ f: 392, f2: 262, dur: 0.1, vol: 0.12 }),
      blip: () => tone({ f: 880 + Math.random() * 120, dur: 0.03, vol: 0.06 }),
      blipLow: () => tone({ f: 330 + Math.random() * 60, dur: 0.035, vol: 0.07, type: 'triangle' }),
      jump: () => tone({ f: 260, f2: 560, dur: 0.12, vol: 0.12 }),
      djump: () => tone({ f: 420, f2: 880, dur: 0.12, vol: 0.11 }),
      land: () => noise({ f: 600, dur: 0.06, vol: 0.12 }),
      dash: () => noise({ f: 3000, f2: 500, dur: 0.16, vol: 0.18, filter: 'bandpass', q: 2 }),
      'shoot-common': () => tone({ f: 900, f2: 300, dur: 0.07, vol: 0.09 }),
      'shoot-uncommon': () => tone({ f: 1100, f2: 500, dur: 0.06, vol: 0.09, type: 'sawtooth' }),
      'shoot-rare': () => { tone({ f: 1600, f2: 400, dur: 0.1, vol: 0.08, type: 'sawtooth' }); tone({ f: 2400, dur: 0.04, vol: 0.04 }); },
      'shoot-epic': () => noise({ f: 5000, f2: 2000, dur: 0.08, vol: 0.09, filter: 'highpass' }),
      'shoot-legendary': () => { tone({ f: 200, f2: 1200, dur: 0.18, vol: 0.12 }); tone({ f: 1500, dur: 0.12, vol: 0.06, type: 'triangle', delay: 0.04 }); },
      'shoot-mythic': () => { tone({ f: 330, f2: 1320, dur: 0.14, vol: 0.1, type: 'triangle' }); tone({ f: 1980, f2: 990, dur: 0.1, vol: 0.05, delay: 0.03 }); noise({ f: 7000, dur: 0.05, vol: 0.04, filter: 'highpass' }); },
      boom: () => { noise({ f: 1400, f2: 80, dur: 0.45, vol: 0.32 }); tone({ f: 110, f2: 30, dur: 0.35, vol: 0.25, type: 'sine' }); },
      bigBoom: () => { noise({ f: 2000, f2: 50, dur: 1.1, vol: 0.4 }); tone({ f: 90, f2: 20, dur: 0.9, vol: 0.32, type: 'sine' }); tone({ f: 60, f2: 25, dur: 1.2, vol: 0.2, type: 'triangle', delay: 0.12 }); },
      missile: () => noise({ f: 600, f2: 3000, dur: 0.25, vol: 0.08, filter: 'bandpass', q: 2 }),
      beam: () => { tone({ f: 140, dur: 0.5, vol: 0.12, type: 'sawtooth' }); tone({ f: 283, dur: 0.5, vol: 0.06, type: 'square' }); },
      charge: () => tone({ f: 200, f2: 1400, dur: 0.6, vol: 0.07, type: 'sawtooth' }),
      whistle: () => { tone({ f: 2600, dur: 0.12, vol: 0.07, type: 'sine' }); tone({ f: 2400, dur: 0.3, vol: 0.07, type: 'sine', delay: 0.13 }); },
      freeze: () => { tone({ f: 2400, f2: 600, dur: 0.4, vol: 0.07, type: 'triangle' }); noise({ f: 9000, dur: 0.4, vol: 0.05, filter: 'highpass' }); },
      powerup: () => [523, 784, 1046, 1568].forEach((f, i) => tone({ f, dur: 0.1, vol: 0.09, type: 'triangle', delay: i * 0.045 })),
      mythic: () => { [392, 523, 659, 784, 1046, 1318, 1568, 2093].forEach((f, i) => tone({ f, dur: 0.3, vol: 0.08, type: i % 2 ? 'triangle' : 'square', delay: i * 0.055 })); noise({ f: 9000, dur: 0.9, vol: 0.05, filter: 'highpass', delay: 0.25 }); tone({ f: 65, dur: 1.2, vol: 0.18, type: 'sine', attack: 0.05 }); },
      spring: () => tone({ f: 200, f2: 900, dur: 0.18, vol: 0.12, type: 'triangle' }),
      saw: () => noise({ f: 5000, dur: 0.08, vol: 0.04, filter: 'bandpass', q: 6 }),
      fire: () => noise({ f: 900, f2: 300, dur: 0.5, vol: 0.09 }),
      crash: () => { noise({ f: 5000, f2: 600, dur: 0.35, vol: 0.16 }); tone({ f: 1800, f2: 700, dur: 0.2, vol: 0.05, type: 'triangle' }); },
      siren: () => { tone({ f: 600, f2: 900, dur: 0.35, vol: 0.08, type: 'sawtooth' }); tone({ f: 900, f2: 600, dur: 0.35, vol: 0.08, type: 'sawtooth', delay: 0.35 }); },
      servo: () => tone({ f: 180, f2: 320, dur: 0.15, vol: 0.06, type: 'sawtooth' }),
      dribble: () => tone({ f: 140, f2: 70, dur: 0.07, vol: 0.16, type: 'sine' }),
      swish: () => noise({ f: 2500, f2: 6000, dur: 0.22, vol: 0.12, filter: 'bandpass', q: 1.5 }),
      rim: () => { tone({ f: 620, dur: 0.14, vol: 0.1, type: 'triangle' }); tone({ f: 930, dur: 0.1, vol: 0.05, type: 'triangle' }); },
      board: () => noise({ f: 500, f2: 200, dur: 0.12, vol: 0.14 }),
      buzzer: () => { tone({ f: 220, dur: 0.9, vol: 0.14, type: 'sawtooth' }); tone({ f: 233, dur: 0.9, vol: 0.1, type: 'square' }); },
      crowd: a => noise({ f: 900, f2: 1400, dur: 0.9 + (a || 0), vol: 0.08 + (a || 0) * 0.05, filter: 'bandpass', q: 0.6, attack: 0.12 }),
      squeak: () => tone({ f: 2200 + Math.random() * 600, f2: 2900, dur: 0.05, vol: 0.04, type: 'sine' }),
      swipe: () => noise({ f: 2000, f2: 800, dur: 0.1, vol: 0.1, filter: 'bandpass', q: 2 }),
      rejected: () => { noise({ f: 700, f2: 200, dur: 0.18, vol: 0.18 }); tone({ f: 300, f2: 120, dur: 0.15, vol: 0.1 }); },
      onfire: () => { noise({ f: 400, f2: 4000, dur: 0.6, vol: 0.1, filter: 'bandpass', q: 1 }); [659, 880, 1175].forEach((f, i) => tone({ f, dur: 0.14, vol: 0.08, delay: 0.1 + i * 0.06 })); },
      coinIn: () => { tone({ f: 1975, dur: 0.06, vol: 0.08, type: 'triangle' }); tone({ f: 2637, dur: 0.25, vol: 0.08, type: 'triangle', delay: 0.07 }); noise({ f: 6000, dur: 0.05, vol: 0.05, filter: 'highpass', delay: 0.02 }); },
      crtOn: () => { tone({ f: 15000, f2: 8000, dur: 0.6, vol: 0.02, type: 'sine' }); noise({ f: 300, f2: 3000, dur: 0.25, vol: 0.12 }); tone({ f: 60, dur: 0.3, vol: 0.12, type: 'sine' }); },
      neon: () => { noise({ f: 6000, dur: 0.04, vol: 0.06, filter: 'highpass' }); tone({ f: 120, dur: 0.12, vol: 0.05, type: 'sawtooth', delay: 0.02 }); },
      impact: () => { tone({ f: 80, f2: 30, dur: 0.6, vol: 0.32, type: 'sine' }); noise({ f: 3000, f2: 200, dur: 0.5, vol: 0.2 }); },
      riser: () => { tone({ f: 110, f2: 880, dur: 1.6, vol: 0.06, type: 'sawtooth', attack: 1.2 }); noise({ f: 200, f2: 8000, dur: 1.6, vol: 0.06, filter: 'bandpass', attack: 1.4 }); },
      zap: () => { tone({ f: 1800, f2: 200, dur: 0.15, vol: 0.09, type: 'sawtooth' }); noise({ f: 4000, dur: 0.12, vol: 0.08, filter: 'highpass' }); },
      spray: () => noise({ f: 6000, dur: 0.06, vol: 0.05, filter: 'highpass' }),
      block: () => tone({ f: 1400, f2: 900, dur: 0.05, vol: 0.08, type: 'triangle' }),
      hit: () => tone({ f: 220, f2: 110, dur: 0.06, vol: 0.12 }),
      crit: () => { tone({ f: 1200, f2: 600, dur: 0.08, vol: 0.1 }); tone({ f: 240, f2: 100, dur: 0.08, vol: 0.12 }); },
      poof: () => { noise({ f: 1800, f2: 300, dur: 0.25, vol: 0.2 }); tone({ f: 520, f2: 1040, dur: 0.12, vol: 0.08, delay: 0.03 }); },
      hurt: () => { tone({ f: 300, f2: 80, dur: 0.25, vol: 0.2, type: 'sawtooth' }); noise({ f: 1200, dur: 0.15, vol: 0.15 }); },
      shieldPop: () => { tone({ f: 1500, f2: 300, dur: 0.2, vol: 0.12, type: 'triangle' }); },
      pickup: () => { tone({ f: 880, dur: 0.05, vol: 0.1 }); tone({ f: 1320, dur: 0.07, vol: 0.1, delay: 0.05 }); },
      coin: () => { tone({ f: 1318, dur: 0.04, vol: 0.07 }); tone({ f: 1760, dur: 0.08, vol: 0.07, delay: 0.04 }); },
      heal: () => [523, 659, 784].forEach((f, i) => tone({ f, dur: 0.12, vol: 0.1, type: 'triangle', delay: i * 0.06 })),
      weapon: () => [392, 523, 659].forEach((f, i) => tone({ f, dur: 0.1, vol: 0.1, delay: i * 0.05 })),
      legendary: () => { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone({ f, dur: 0.25, vol: 0.09, type: i % 2 ? 'triangle' : 'square', delay: i * 0.06 })); noise({ f: 8000, dur: 0.6, vol: 0.05, filter: 'highpass', delay: 0.2 }); },
      'tele-melee': () => tone({ f: 980, dur: 0.06, vol: 0.09 }),
      'tele-ranged': () => tone({ f: 500, f2: 1200, dur: 0.22, vol: 0.06, type: 'sine' }),
      'tele-special': () => { tone({ f: 740, dur: 0.06, vol: 0.09 }); tone({ f: 740, dur: 0.06, vol: 0.09, delay: 0.1 }); },
      throw: () => noise({ f: 900, f2: 2400, dur: 0.12, vol: 0.08, filter: 'bandpass' }),
      laser: () => tone({ f: 2200, f2: 900, dur: 0.12, vol: 0.09, type: 'sawtooth' }),
      blink: () => tone({ f: 300, f2: 1600, dur: 0.14, vol: 0.08, type: 'sine' }),
      slam: () => { tone({ f: 120, f2: 30, dur: 0.4, vol: 0.3, type: 'sine' }); noise({ f: 800, f2: 100, dur: 0.4, vol: 0.25 }); },
      steam: () => noise({ f: 3000, dur: 0.5, vol: 0.06, filter: 'highpass' }),
      crumble: () => noise({ f: 700, f2: 200, dur: 0.2, vol: 0.1 }),
      door: () => { [262, 330, 392, 523].forEach((f, i) => tone({ f, dur: 0.18, vol: 0.12, delay: i * 0.08 })); },
      fanfare: () => { [523, 523, 523, 659, 784, 1046].forEach((f, i) => tone({ f, dur: i === 5 ? 0.5 : 0.1, vol: 0.12, delay: [0, .1, .2, .3, .45, .6][i] })); },
      ach: () => { [784, 988, 1175, 1568].forEach((f, i) => tone({ f, dur: 0.14, vol: 0.09, type: 'triangle', delay: i * 0.07 })); },
      chest: () => { tone({ f: 200, f2: 400, dur: 0.15, vol: 0.12 }); [659, 784, 988].forEach((f, i) => tone({ f, dur: 0.12, vol: 0.1, delay: 0.15 + i * 0.06 })); },
      buy: () => { tone({ f: 1046, dur: 0.06, vol: 0.1 }); tone({ f: 1568, dur: 0.12, vol: 0.1, delay: 0.06 }); },
      deny: () => tone({ f: 160, dur: 0.15, vol: 0.12, type: 'sawtooth' }),
      empty: () => tone({ f: 200, dur: 0.04, vol: 0.06 }),
      reload: () => { noise({ f: 2500, dur: 0.04, vol: 0.06, filter: 'bandpass' }); noise({ f: 1800, dur: 0.05, vol: 0.06, filter: 'bandpass', delay: 0.08 }); },
      combo: n => tone({ f: N(72 + Math.min(n, 12) * 2), dur: 0.08, vol: 0.06, type: 'triangle' }),
      timeSlow: () => { tone({ f: 800, f2: 100, dur: 0.6, vol: 0.12, type: 'sine' }); tone({ f: 1200, f2: 150, dur: 0.6, vol: 0.06, type: 'triangle' }); },
      gun: () => { noise({ f: 4000, f2: 300, dur: 0.35, vol: 0.4 }); tone({ f: 180, f2: 40, dur: 0.2, vol: 0.25, type: 'sine' }); },
      peach: () => { tone({ f: 988, dur: 0.04, vol: 0.06, type: 'triangle' }); tone({ f: 1480, dur: 0.07, vol: 0.06, type: 'triangle', delay: 0.035 }); },
      honk: () => { tone({ f: 330, dur: 0.18, vol: 0.07, type: 'square' }); tone({ f: 415, dur: 0.18, vol: 0.05, type: 'square' }); },
      crickets: () => { for (let i = 0; i < 6; i++) tone({ f: 4200 + (i % 2) * 300, dur: 0.03, vol: 0.03, type: 'square', delay: i * 0.07 + (i > 2 ? 0.25 : 0) }); },
      airhorn: () => { for (let i = 0; i < 3; i++) { tone({ f: 466, dur: 0.16, vol: 0.06, type: 'sawtooth', delay: i * 0.2 }); tone({ f: 587, dur: 0.16, vol: 0.05, type: 'sawtooth', delay: i * 0.2 }); } },
      bell: () => { tone({ f: 2100, dur: 0.08, vol: 0.06, type: 'triangle' }); tone({ f: 2100, dur: 0.1, vol: 0.05, type: 'triangle', delay: 0.12 }); },
      whoosh: () => noise({ f: 400, f2: 3000, dur: 0.3, vol: 0.08, filter: 'bandpass', q: 3 }),
      swell: () => { [220, 277, 330, 440].forEach((f, i) => tone({ f, dur: 1.6, vol: 0.05, type: 'sawtooth', attack: 0.8, delay: i * 0.05 })); noise({ f: 200, f2: 6000, dur: 1.4, vol: 0.06, filter: 'bandpass', attack: 1 }); },
      synthSwell: () => { [110, 165, 220].forEach(f => tone({ f, dur: 2.4, vol: 0.06, type: 'sawtooth', attack: 1.6 })); noise({ f: 300, f2: 1200, dur: 2.2, vol: 0.04, attack: 1.5 }); },
      glint: () => { tone({ f: 2093, dur: 0.15, vol: 0.06, type: 'triangle' }); tone({ f: 3136, dur: 0.2, vol: 0.04, type: 'triangle', delay: 0.05 }); },
      stumble: () => { noise({ f: 900, f2: 200, dur: 0.2, vol: 0.18 }); tone({ f: 220, f2: 90, dur: 0.18, vol: 0.12 }); },
      pass: () => { tone({ f: 659, dur: 0.05, vol: 0.08 }); tone({ f: 988, dur: 0.08, vol: 0.08, delay: 0.05 }); },
      perfect: () => { tone({ f: 1046, dur: 0.05, vol: 0.08, type: 'triangle' }); tone({ f: 1568, dur: 0.1, vol: 0.08, type: 'triangle', delay: 0.05 }); },
      bonk: () => { tone({ f: 400, f2: 60, dur: 0.6, vol: 0.18, type: 'triangle' }); },
      splash: () => noise({ f: 1500, f2: 400, dur: 0.25, vol: 0.12 }),
      gulp: () => { tone({ f: 300, f2: 500, dur: 0.08, vol: 0.1, type: 'sine' }); tone({ f: 300, f2: 520, dur: 0.08, vol: 0.1, type: 'sine', delay: 0.12 }); },
      marker: () => { [784, 1046].forEach((f, i) => tone({ f, dur: 0.15, vol: 0.1, delay: i * 0.1 })); },
      start: () => tone({ f: 440, dur: 0.18, vol: 0.12 }),
      gameover: () => { [392, 330, 262, 196].forEach((f, i) => tone({ f, dur: 0.25, vol: 0.12, type: 'triangle', delay: i * 0.18 })); }
    };
    function sfx(name, arg) { if (!on() || !ARC.save.settings.sfx) return; const f = SFX[name]; if (f) try { f(arg); } catch (e) {} }

    /* --- Music sequencer: songs are generated from chord progressions --- */
    const SCALES = { minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], major: [0, 2, 4, 5, 7, 9, 11], phryg: [0, 1, 3, 5, 7, 8, 10] };
    const SONGS = {
      hub: { bpm: 104, root: 45, scale: 'dorian', prog: [0, 3, 0, 4], bass: 'pulse', seed: 7, lead: 0.5 },
      title7: { bpm: 92, root: 40, scale: 'minor', prog: [0, 5, 6, 4], bass: 'pulse', seed: 21, lead: 0.4 },
      johns: { bpm: 140, root: 40, scale: 'minor', prog: [0, 0, 5, 6], bass: 'drive', seed: 3, lead: 0.7 },
      boss: { bpm: 152, root: 38, scale: 'phryg', prog: [0, 1, 0, 6], bass: 'drive', seed: 44, lead: 0.8 },
      shop: { bpm: 96, root: 48, scale: 'major', prog: [0, 5, 3, 4], bass: 'walk', seed: 12, lead: 0.55 },
      tutorial: { bpm: 110, root: 45, scale: 'major', prog: [0, 3, 4, 3], bass: 'pulse', seed: 5, lead: 0.5 },
      kickTitle: { bpm: 118, root: 47, scale: 'major', prog: [0, 4, 5, 3], bass: 'pulse', seed: 9, lead: 0.55 },
      kick: { bpm: 150, root: 45, scale: 'dorian', prog: [0, 6, 3, 4], bass: 'drive', seed: 31, lead: 0.65 },
      cyborg: { bpm: 164, root: 37, scale: 'phryg', prog: [0, 1, 6, 5], bass: 'drive', seed: 77, lead: 0.85 },
      hoopsTitle: { bpm: 96, root: 43, scale: 'dorian', prog: [0, 3, 5, 4], bass: 'walk', seed: 18, lead: 0.5 },
      hoops: { bpm: 124, root: 41, scale: 'dorian', prog: [0, 3, 0, 4], bass: 'pulse', seed: 61, lead: 0.6 },
      intro: { bpm: 112, root: 38, scale: 'minor', prog: [0, 5, 3, 6], bass: 'drive', seed: 90, lead: 0.55 },
      rideTitle: { bpm: 100, root: 42, scale: 'dorian', prog: [0, 5, 3, 4], bass: 'walk', seed: 140, lead: 0.5 },
      ride: { bpm: 142, root: 42, scale: 'minor', prog: [0, 5, 6, 4], bass: 'drive', seed: 233, lead: 0.6 },
      over: { bpm: 80, root: 45, scale: 'minor', prog: [0, 5, 3, 4], bass: 'pulse', seed: 2, lead: 0.3 }
    };
    const built = {};
    function build(name) {
      if (built[name]) return built[name];
      const s = SONGS[name], sc = SCALES[s.scale], r = U.rng(s.seed);
      const deg = d => { const o = Math.floor(d / 7); return sc[((d % 7) + 7) % 7] + o * 12; };
      const steps = [];
      let leadDeg = 7;
      s.prog.forEach(ch => {
        const tones = [deg(ch), deg(ch + 2), deg(ch + 4)];
        for (let i = 0; i < 16; i++) {
          const st = { bass: null, arp: null, lead: null, kick: false, snare: false, hat: false };
          if (s.bass === 'drive') st.bass = i % 2 === 0 ? (i % 4 === 2 ? tones[0] + 12 : tones[0]) : null;
          else if (s.bass === 'pulse') st.bass = i % 4 === 0 ? tones[0] : (i === 14 ? tones[2] - 12 : null);
          else st.bass = i % 4 === 0 ? [tones[0], tones[1], tones[2], tones[1]][i / 4] : null;
          st.arp = tones[[0, 1, 2, 1][i % 4]] + (i % 8 >= 4 ? 24 : 12);
          if (i % 2 === 0 && r() < s.lead) {
            if (i % 4 === 0) { const ct = [ch, ch + 2, ch + 4, ch + 7]; leadDeg = ct.reduce((b, c) => Math.abs(c - leadDeg) < Math.abs(b - leadDeg) ? c : b, ct[0]); }
            else leadDeg += r() < 0.5 ? -1 : 1;
            leadDeg = U.clamp(leadDeg, 4, 13);
            st.lead = deg(leadDeg) + 24;
            st.leadLen = r() < 0.3 ? 2 : 1;
          }
          st.kick = i % 8 === 0 || (s.bass === 'drive' && i === 10);
          st.snare = i % 8 === 4;
          st.hat = i % 2 === 0;
          steps.push(st);
        }
      });
      return (built[name] = { s, steps });
    }
    let cur = null, step = 0, nextT = 0, timer = 0, intensity = 0.5;
    function playStep(st, t, spb) {
      const s = cur.s, root = s.root;
      const mk = (o, bus) => { o.delay = Math.max(0, t - ctx.currentTime); bus === 'n' ? noise(o, musicBus) : tone(o, musicBus); };
      if (st.bass != null) mk({ f: N(root + st.bass), dur: spb * (s.bass === 'drive' ? 1.6 : 3.2), vol: 0.32, type: 'triangle' });
      if (st.kick) mk({ f: 150, f2: 40, dur: 0.14, vol: 0.4, type: 'sine', slide: 0.1 });
      if (st.hat && intensity > 0.1) mk({ f: 7000, dur: 0.03, vol: 0.05, filter: 'highpass' }, 'n');
      if (intensity > 0.85 && !st.hat) mk({ f: 9000, dur: 0.02, vol: 0.03, filter: 'highpass' }, 'n');
      if (st.snare && intensity > 0.25) mk({ f: 2200, dur: 0.12, vol: 0.14, filter: 'bandpass', q: 0.8 }, 'n');
      if (intensity > 0.35) mk({ f: N(root + st.arp), dur: spb * 0.8, vol: 0.035, type: 'square' });
      if (st.lead != null && intensity > 0.6) mk({ f: N(root + st.lead), dur: spb * 1.8 * st.leadLen, vol: 0.06, type: 'square', attack: 0.01 });
    }
    function tick() {
      if (!cur || !ctx) return;
      const spb = 60 / cur.s.bpm / 4;
      while (nextT < ctx.currentTime + 0.12) {
        if (on() && ARC.save.settings.music) playStep(cur.steps[step % cur.steps.length], nextT, spb);
        step++; nextT += spb;
      }
    }
    function music(name, inten) {
      if (inten != null) intensity = inten;
      if (!name) { cur = null; clearInterval(timer); timer = 0; return; }
      if (!ensure()) return;
      if (cur && cur.name === name) return;
      cur = build(name); cur.name = name;
      step = 0; nextT = ctx.currentTime + 0.05;
      clearInterval(timer);
      timer = setInterval(tick, 25);
    }
    function setIntensity(v) { intensity = v; }
    function suspend(yes) { if (!ctx) return; if (yes) ctx.suspend(); else ctx.resume(); }
    return { ensure, sfx, music, setIntensity, applyVolumes, suspend, get ctx() { return ctx; }, get song() { return cur && cur.name; } };
  })();

  /* ======================= Input ======================= */
  const input = ARC.input = (function () {
    const keys = new Set(), pressed = new Set();
    // On-screen touch controls feed actions straight in ('johns:jump', 'menu:confirm', ...)
    const tDown = new Set(), tPressed = new Set();
    let touchMode = false;
    let typed = [];
    const mouse = { x: W / 2, y: H / 2, down: false, pressed: false, right: false, wheel: 0, moved: false, inside: false };
    let canvas = null, active = false, capture = null;
    let pad = null, padPrev = {}, padNow = {}, padAim = { x: 0, y: 0, active: false };
    const MENU = { up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], confirm: ['Enter', 'Space', 'KeyF'], back: ['Escape', 'Backspace'] };
    const PAD = {
      johns: { jump: [0], dash: [5, 6], shoot: [7], swapPrev: [4], swapNext: [3], interact: [1], medkit: [2], pause: [9], left: [14], right: [15], up: [12], down: [13] },
      kick: { jump: [0], slide: [1], surge: [7, 5], kick: [3, 2], pause: [9], laneUp: [12], laneDown: [13] },
      hoops: { shoot: [0], move: [2, 1], turbo: [7, 5], pause: [9], up: [12], down: [13], left: [14], right: [15] },
      ride: { jump: [0, 12], ability: [2, 1, 7], brake: [6, 13], pause: [9], left: [14], right: [15] },
      menu: { up: [12], down: [13], left: [14], right: [15], confirm: [0, 9], back: [1] }
    };
    function onKey(e) {
      if (capture) { e.preventDefault(); e.stopPropagation(); const c = capture; capture = null; c(e.code); return; }
      if (!active) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!keys.has(e.code)) pressed.add(e.code);
      keys.add(e.code);
      if (e.key && e.key.length === 1) typed.push(e.key);
      if (e.code === 'Backspace') typed.push('\b');
      if (/^(Arrow|Space|Tab)/.test(e.code) || ARC.stageActive) e.preventDefault();
    }
    function onKeyUp(e) { keys.delete(e.code); }
    addEventListener('keydown', onKey, true);
    addEventListener('keyup', onKeyUp, true);
    addEventListener('blur', () => { keys.clear(); mouse.down = false; });
    function toCanvas(e) {
      if (!canvas) return;
      const r = canvas.getBoundingClientRect();
      mouse.x = (e.clientX - r.left) / r.width * W;
      mouse.y = (e.clientY - r.top) / r.height * H;
      mouse.inside = mouse.x >= 0 && mouse.x < W && mouse.y >= 0 && mouse.y < H;
    }
    function attach(c) {
      canvas = c;
      // Pointer events cover mouse, trackpad, pen and finger taps alike
      c.addEventListener('pointermove', e => { toCanvas(e); mouse.moved = true; });
      c.addEventListener('pointerdown', e => { toCanvas(e); if (e.button === 0) { mouse.down = true; mouse.pressed = true; } if (e.button === 2) mouse.right = true; if (e.pointerType !== 'mouse') e.preventDefault(); c.focus(); });
      const up = e => { if (e.button === 0 || e.type === 'pointercancel') mouse.down = false; if (e.button === 2) mouse.right = false; };
      addEventListener('pointerup', up);
      addEventListener('pointercancel', up);
      c.addEventListener('contextmenu', e => e.preventDefault());
      c.addEventListener('wheel', e => { e.preventDefault(); mouse.wheel += Math.sign(e.deltaY); }, { passive: false });
      c.addEventListener('mouseleave', () => { mouse.inside = false; });
    }
    function binds(game) { return ARC.save.settings.binds[game] || {}; }
    function padBtn(i) { return !!padNow[i]; }
    function padBtnPressed(i) { return !!padNow[i] && !padPrev[i]; }
    function down(game, action) {
      const b = binds(game)[action];
      if (b && (keys.has(b[0]) || (b[1] && keys.has(b[1])))) return true;
      if (tDown.has(game + ':' + action)) return true;
      const p = PAD[game] && PAD[game][action];
      if (p && p.some(padBtn)) return true;
      if (pad && (game === 'johns' || game === 'hoops' || game === 'ride')) {
        if (action === 'left' && pad.axes[0] < -0.4) return true;
        if (action === 'right' && pad.axes[0] > 0.4) return true;
        if (action === 'up' && pad.axes[1] < -0.6) return true;
        if (action === 'down' && pad.axes[1] > 0.6) return true;
      }
      return false;
    }
    function hit(game, action) {
      const b = binds(game)[action];
      if (b && (pressed.has(b[0]) || (b[1] && pressed.has(b[1])))) return true;
      if (tPressed.has(game + ':' + action)) return true;
      const p = PAD[game] && PAD[game][action];
      if (p && p.some(padBtnPressed)) return true;
      if (pad && game === 'kick') {
        if (action === 'laneUp' && pad.axes[1] < -0.6 && !(padPrev.ay < -0.6)) return true;
        if (action === 'laneDown' && pad.axes[1] > 0.6 && !(padPrev.ay > 0.6)) return true;
      }
      return false;
    }
    function menu(action) {
      if (MENU[action].some(c => pressed.has(c))) return true;
      if (tPressed.has('menu:' + action)) return true;
      if (PAD.menu[action].some(padBtnPressed)) return true;
      if (pad) {
        const ay = pad.axes[1], ax = pad.axes[0];
        if (action === 'up' && ay < -0.6 && !(padPrev.ay < -0.6)) return true;
        if (action === 'down' && ay > 0.6 && !(padPrev.ay > 0.6)) return true;
        if (action === 'left' && ax < -0.6 && !(padPrev.ax < -0.6)) return true;
        if (action === 'right' && ax > 0.6 && !(padPrev.ax > 0.6)) return true;
      }
      return false;
    }
    function poll() {
      pad = null;
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const p of pads) if (p && p.connected) { pad = p; break; }
      padNow = {};
      if (pad) {
        pad.buttons.forEach((b, i) => { padNow[i] = b.pressed || b.value > 0.5; });
        const ax = pad.axes[2] || 0, ay = pad.axes[3] || 0;
        padAim.active = Math.hypot(ax, ay) > 0.35;
        if (padAim.active) { padAim.x = ax; padAim.y = ay; }
      } else padAim.active = false;
    }
    function endTick() {
      pressed.clear(); typed = []; tPressed.clear();
      mouse.pressed = false; mouse.wheel = 0;
      padPrev = Object.assign({}, padNow);
      if (pad) { padPrev.ax = pad.axes[0]; padPrev.ay = pad.axes[1]; }
    }
    return {
      attach, down, hit, menu, poll, endTick, mouse, padAim,
      get pad() { return pad; },
      get typed() { return typed; },
      anyPressed: () => pressed.size > 0 || tPressed.size > 0 || mouse.pressed || Object.keys(padNow).some(k => padNow[k] && !padPrev[k]),
      keyPressed: code => pressed.has(code),
      touchMenu: a => tPressed.has('menu:' + a),
      touchPress(id) { if (!tDown.has(id)) tPressed.add(id); tDown.add(id); },
      touchRelease(id) { tDown.delete(id); },
      get touchMode() { return touchMode; },
      setTouchMode(v) { touchMode = !!v; tDown.clear(); tPressed.clear(); },
      setActive(v) { active = v; if (!v) { keys.clear(); pressed.clear(); tDown.clear(); tPressed.clear(); } },
      captureNext(cb) { capture = cb; },
      cancelCapture() { capture = null; },
      clear() { keys.clear(); pressed.clear(); tDown.clear(); tPressed.clear(); mouse.down = false; }
    };
  })();
  ARC.keyName = function (code, ascii) {
    if (!code) return ascii ? '-' : '—';
    if (ascii) return code.replace(/^Key/, '').replace(/^Digit/, '').replace('ShiftLeft', 'SHIFT').replace('ShiftRight', 'SHIFT').replace('ArrowLeft', 'LEFT').replace('ArrowRight', 'RIGHT').replace('ArrowUp', 'UP').replace('ArrowDown', 'DOWN').replace('Escape', 'ESC').replace('Space', 'SPACE').replace('Enter', 'ENTER').replace('ControlLeft', 'CTRL').replace('ControlRight', 'CTRL').toUpperCase();
    return code.replace(/^Key/, '').replace(/^Digit/, '').replace('ShiftLeft', 'L-Shift').replace('ShiftRight', 'R-Shift')
      .replace('ControlLeft', 'L-Ctrl').replace('ControlRight', 'R-Ctrl').replace('ArrowLeft', 'Left').replace('ArrowRight', 'Right')
      .replace('ArrowUp', 'Up').replace('ArrowDown', 'Down').replace('Escape', 'Esc').replace('Space', 'Space').replace('AltLeft', 'L-Alt');
  };

  /* ======================= Pixel font ======================= */
  const FONT_CHARS = ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~¡¿áéíóúñÑÁÉÍÓÚü×·';
  const font = { mask: null, index: {}, tints: {}, ready: false };
  // Tiny 3x5 font for damage numbers and dense HUD text
  const TINY = {
    '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111', '4': '101101111001001',
    '5': '111100111001111', '6': '111100111101111', '7': '111001010010010', '8': '111101111101111', '9': '111101111001111',
    '+': '000010111010000', '-': '000000111000000', 'x': '000101010101000', ':': '000010000010000', '.': '000000000000010',
    '/': '001001010100100', '?': '111001011000010', "'": '010010000000000', ',': '000000000010100', '!': '010010010000010', '%': '101001010100101', 'm': '000000111111101', 's': '000011010001110', ' ': '000000000000000',
    'A': '010101111101101', 'B': '110101110101110', 'C': '011100100100011', 'D': '110101101101110', 'E': '111100110100111',
    'F': '111100110100100', 'G': '011100101101011', 'H': '101101111101101', 'I': '111010010010111', 'J': '001001001101010',
    'K': '101101110101101', 'L': '100100100100111', 'M': '101111111101101', 'N': '111101101101101', 'O': '010101101101010',
    'P': '110101110100100', 'Q': '010101101110011', 'R': '110101110101101', 'S': '011100010001110', 'T': '111010010010010',
    'U': '101101101101111', 'V': '101101101101010', 'W': '101101111111101', 'X': '101101010101101', 'Y': '101101010010010', 'Z': '111001010100111'
  };
  const tinyCache = {};
  ARC.fontReady = (async function buildFont() {
    try {
      if (window.FontFace && document.fonts) {
        const ff = new FontFace('Press Start 2P', 'url(fonts/press-start-2p.woff2)');
        document.fonts.add(ff);
        await Promise.race([ff.load(), new Promise(r => setTimeout(r, 2500))]);
      }
    } catch (e) {}
    const n = FONT_CHARS.length, cw = 8;
    const tmp = document.createElement('canvas'); tmp.width = cw * n; tmp.height = 18;
    const x = tmp.getContext('2d');
    x.fillStyle = '#fff'; x.textBaseline = 'alphabetic';
    x.font = '8px "Press Start 2P", monospace';
    let i = 0;
    for (const chr of FONT_CHARS) { x.fillText(chr, i * cw, 11); font.index[chr] = i; i++; }
    // Threshold the anti-aliasing away so glyphs stay crisp, and find the glyph cell's vertical extent
    const img = x.getImageData(0, 0, tmp.width, tmp.height), d = img.data;
    let minY = 99, capY = 99;
    for (let p = 0; p < d.length; p += 4) {
      const a = d[p + 3] > 110 ? 255 : 0; d[p] = d[p + 1] = d[p + 2] = 255; d[p + 3] = a;
      if (a) { const y = (p / 4 / tmp.width) | 0; if (y < minY) minY = y; const gx = ((p / 4) % tmp.width) / cw | 0; if (FONT_CHARS[gx] === 'H' && y < capY) capY = y; }
    }
    x.putImageData(img, 0, 0);
    const top = Math.min(capY, minY + 1) === 99 ? 4 : Math.min(capY, minY);
    const c = document.createElement('canvas'); c.width = tmp.width; c.height = 8;
    c.getContext('2d').drawImage(tmp, 0, top, tmp.width, 8, 0, 0, tmp.width, 8);
    font.mask = c; font.ready = true;
  })();
  function tint(color) {
    if (font.tints[color]) return font.tints[color];
    const c = document.createElement('canvas'); c.width = font.mask.width; c.height = font.mask.height;
    const x = c.getContext('2d');
    x.drawImage(font.mask, 0, 0);
    x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
    return (font.tints[color] = c);
  }
  // text(ctx, str, x, y, {color, align, scale, shadow, outline})
  ARC.text = function (ctx, str, x, y, o) {
    if (!font.ready) return 0;
    o = o || {};
    str = String(str);
    const s = o.scale || 1, cw = 8 * s, w = str.length * cw;
    let sx = Math.round(o.align === 'center' ? x - w / 2 : o.align === 'right' ? x - w : x);
    const sy = Math.round(y);
    if (o.outline) {
      const t = tint(o.outline);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [1, -1], [-1, 1]]) drawStr(ctx, t, str, sx + dx * Math.max(1, s >> 1), sy + dy * Math.max(1, s >> 1), s);
    }
    if (o.shadow) drawStr(ctx, tint(o.shadow), str, sx + s, sy + s, s);
    drawStr(ctx, tint(o.color || '#fff'), str, sx, sy, s);
    return w;
  };
  function drawStr(ctx, img, str, x, y, s) {
    let i = 0;
    for (const chr of str) {
      const gi = font.index[chr] != null ? font.index[chr] : font.index['?'];
      if (chr !== ' ') ctx.drawImage(img, gi * 8, 0, 8, 8, x + i * 8 * s, y, 8 * s, 8 * s);
      i++;
    }
  }
  ARC.textWidth = (str, scale) => String(str).length * 8 * (scale || 1);
  // Wrap text into lines that fit maxChars
  ARC.wrap = function (str, maxChars) {
    const words = String(str).split(' '), lines = [];
    let line = '';
    for (const w of words) {
      if ((line + (line ? ' ' : '') + w).length > maxChars) { if (line) lines.push(line); line = w; }
      else line += (line ? ' ' : '') + w;
    }
    if (line) lines.push(line);
    return lines;
  };
  ARC.tiny = function (ctx, str, x, y, color, align, scale) {
    str = String(str).toUpperCase().replace(/[^0-9A-Z+\-x:./!%?', ]/g, ' ');
    const s = scale || 1, w = str.length * 4 * s - s;
    let sx = Math.round(align === 'center' ? x - w / 2 : align === 'right' ? x - w : x);
    const key = color + s;
    let atlas = tinyCache[key];
    if (!atlas) {
      const chars = Object.keys(TINY);
      atlas = { c: document.createElement('canvas'), idx: {} };
      atlas.c.width = chars.length * 4 * s; atlas.c.height = 5 * s;
      const ax = atlas.c.getContext('2d'); ax.fillStyle = color;
      chars.forEach((ch, i) => { atlas.idx[ch] = i; const bits = TINY[ch]; for (let p = 0; p < 15; p++) if (bits[p] === '1') ax.fillRect(i * 4 * s + (p % 3) * s, Math.floor(p / 3) * s, s, s); });
      tinyCache[key] = atlas;
    }
    for (const ch of str) {
      const k = TINY[ch] ? ch : (TINY[ch.toLowerCase()] ? ch.toLowerCase() : ' ');
      if (k !== ' ') ctx.drawImage(atlas.c, atlas.idx[k] * 4 * s, 0, 3 * s, 5 * s, sx, Math.round(y), 3 * s, 5 * s);
      sx += 4 * s;
    }
    return w;
  };

  /* ======================= Drawing widgets ======================= */
  ARC.panel = function (ctx, x, y, w, h, o) {
    o = o || {};
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    ctx.fillStyle = o.shadow || 'rgba(0,0,0,.45)'; ctx.fillRect(x + 2, y + 2, w, h);
    ctx.fillStyle = o.border || '#f2e6c9'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = o.fill || '#1a1230'; ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    if (o.inner !== false) { ctx.fillStyle = o.inner || 'rgba(255,255,255,.06)'; ctx.fillRect(x + 2, y + 2, w - 4, 1); }
  };
  // Vertical menu. items: [{label, disabled, value}] ; returns nothing — selection handled by caller
  ARC.drawMenu = function (ctx, items, sel, x, y, o) {
    o = o || {};
    const gap = o.gap || 13, t = performance.now() / 1000;
    items.forEach((it, i) => {
      const label = typeof it === 'string' ? it : it.label;
      const dis = it && it.disabled;
      const on = i === sel;
      const color = dis ? '#5d5470' : on ? (o.hi || '#ffd23f') : (o.color || '#e8e0ff');
      const off = on ? Math.round(Math.sin(t * 8) * 1) : 0;
      ARC.text(ctx, label, x + off, y + i * gap, { color, align: o.align || 'center', shadow: '#000' });
      if (on) {
        const w = ARC.textWidth(label);
        const lx = o.align === 'left' ? x - 12 : x - w / 2 - 14;
        ARC.text(ctx, '>', lx + Math.round(Math.sin(t * 8) * 2), y + i * gap, { color: o.hi || '#ffd23f' });
      }
    });
  };
  ARC.menuNav = function (sel, n, items) {
    const skip = i => items && items[i] && items[i].disabled;
    if (input.menu('up')) { do { sel = (sel - 1 + n) % n; } while (skip(sel)); audio.sfx('select'); }
    if (input.menu('down')) { do { sel = (sel + 1) % n; } while (skip(sel)); audio.sfx('select'); }
    return sel;
  };
  // Mouse hover/click on a centered vertical menu
  ARC.menuMouse = function (items, sel, x, y, gap, align) {
    const m = input.mouse;
    if (!m.moved && !m.pressed) return { sel, click: false };
    let click = false;
    items.forEach((it, i) => {
      const label = typeof it === 'string' ? it : it.label;
      const w = ARC.textWidth(label) + 16;
      const lx = align === 'left' ? x - 12 : x - w / 2;
      if (m.x >= lx && m.x <= lx + w && m.y >= y + i * gap - 3 && m.y <= y + i * gap + 10 && !(it && it.disabled)) {
        if (m.moved && sel !== i) { sel = i; audio.sfx('select'); }
        if (m.pressed) { sel = i; click = true; }
      }
    });
    m.moved = false;
    return { sel, click };
  };

  /* ---------- Arcade initials entry ---------- */
  const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  ARC.Initials = class {
    constructor() {
      const last = (ARC.save.lastInitials || 'AAA').toUpperCase();
      this.letters = [0, 1, 2].map(i => Math.max(0, ALPHA.indexOf(last[i] || 'A')));
      this.pos = 0; this.done = false; this.t = 0;
    }
    get value() { return this.letters.map(i => ALPHA[i]).join(''); }
    update(dt) {
      this.t += dt;
      if (this.done) return;
      for (const k of input.typed) {
        if (k === '\b') { this.pos = Math.max(0, this.pos - 1); audio.sfx('back'); continue; }
        const up = k.toUpperCase();
        const i = ALPHA.indexOf(up);
        if (i >= 0) { this.letters[this.pos] = i; audio.sfx('select'); if (this.pos < 2) this.pos++; else this.finish(); return; }
      }
      if (input.keyPressed('ArrowUp') || (input.pad && input.menu('up')) || input.touchMenu('up')) { this.letters[this.pos] = (this.letters[this.pos] + 1) % ALPHA.length; audio.sfx('select'); }
      if (input.keyPressed('ArrowDown') || (input.pad && input.menu('down')) || input.touchMenu('down')) { this.letters[this.pos] = (this.letters[this.pos] + ALPHA.length - 1) % ALPHA.length; audio.sfx('select'); }
      if (input.keyPressed('ArrowLeft') || (input.pad && input.menu('left')) || input.touchMenu('left')) { this.pos = Math.max(0, this.pos - 1); audio.sfx('select'); }
      if (input.keyPressed('ArrowRight') || (input.pad && input.menu('right')) || input.touchMenu('right')) { this.pos = Math.min(2, this.pos + 1); audio.sfx('select'); }
      if (input.keyPressed('Enter') || (input.pad && input.menu('confirm')) || input.touchMenu('confirm')) { if (this.pos < 2) { this.pos++; audio.sfx('select'); } else this.finish(); }
    }
    finish() { this.done = true; ARC.save.lastInitials = this.value; ARC.persist(); audio.sfx('confirm'); }
    render(ctx, cx, y) {
      for (let i = 0; i < 3; i++) {
        const x = cx - 36 + i * 28;
        const on = i === this.pos && !this.done;
        ARC.panel(ctx, x - 2, y - 4, 20, 26, { fill: on ? '#2a1d4a' : '#140e24', border: on ? '#ffd23f' : '#5d4a8a' });
        ARC.text(ctx, ALPHA[this.letters[i]], x + 2, y + 5, { color: on ? '#ffd23f' : '#fff', scale: 1, shadow: '#000' });
        if (on && Math.floor(this.t * 3) % 2 === 0) { ARC.text(ctx, '^', x + 2, y - 12, { color: '#ffd23f' }); ARC.text(ctx, 'v', x + 2, y + 23, { color: '#ffd23f' }); }
      }
    }
  };
  ARC.scores = {
    rank(list, score) { let i = 0; while (i < list.length && list[i].score >= score) i++; return i < 10 ? i : -1; },
    insert(list, entry) { const i = this.rank(list, entry.score); if (i < 0) return -1; list.splice(i, 0, entry); if (list.length > 10) list.length = 10; ARC.persist(); return i; }
  };

  /* ======================= Stage + game loop ======================= */
  ARC.stageActive = false;
  ARC.Stage = class {
    constructor(host) {
      this.host = host;
      this.canvas = document.createElement('canvas');
      this.canvas.width = W; this.canvas.height = H;
      this.canvas.className = 'arc-canvas';
      this.canvas.tabIndex = 0;
      this.ctx = this.canvas.getContext('2d', { alpha: false });
      this.ctx.imageSmoothingEnabled = false;
      host.appendChild(this.canvas);
      input.attach(this.canvas);
      this.game = null; this.raf = 0; this.last = 0; this.acc = 0; this.saveAcc = 0;
      this.onResize = () => this.resize();
      addEventListener('resize', this.onResize);
      this.onBlur = () => { if (this.game && this.game.autoPause) this.game.autoPause(); };
      this.onVis = () => { if (document.hidden) this.onBlur(); };
      addEventListener('blur', this.onBlur);
      document.addEventListener('visibilitychange', this.onVis);
      this.resize();
    }
    resize() {
      const aw = this.host.clientWidth || innerWidth;
      let ah = this.host.clientHeight || innerHeight;
      // Touch play held upright: game on top, thumb controls in the space below it
      const portrait = input.touchMode && aw < ah;
      this.host.classList.toggle('is-portrait', portrait);
      if (portrait) ah -= Math.min(ah * 0.45, 340);
      const fit = Math.min(aw / W, ah / H);
      const s = fit >= 2 && Math.floor(fit) / fit > 0.86 ? Math.floor(fit) : fit;
      this.canvas.style.width = Math.floor(W * s) + 'px';
      this.canvas.style.height = Math.floor(H * s) + 'px';
      // upright: center the game in the space above the controls
      this.canvas.style.marginTop = portrait ? Math.max(0, Math.floor((ah - H * s) / 2)) + 'px' : '';
    }
    run(game) {
      this.game = game;
      ARC.stageActive = true;
      input.setActive(true);
      input.clear();
      this.last = performance.now(); this.acc = 0;
      cancelAnimationFrame(this.raf);
      const step = 1 / 60;
      const frame = now => {
        this.raf = requestAnimationFrame(frame);
        let dt = (now - this.last) / 1000; this.last = now;
        if (dt > 0.25) dt = 0.25;
        this.acc += dt;
        let n = 0;
        while (this.acc >= step && n < 5) {
          input.poll();
          this.game.update(step);
          input.endTick();
          this.acc -= step; n++;
        }
        if (n === 5) this.acc = 0;
        this.game.render(this.ctx);
        if (!(this.game.isPaused && this.game.isPaused())) {
          ARC.save.stats.timePlayed += dt;
          this.saveAcc += dt;
          if (this.saveAcc > 15) { this.saveAcc = 0; ARC.persist(); }
        }
      };
      this.raf = requestAnimationFrame(frame);
      this.canvas.focus();
    }
    stop() {
      cancelAnimationFrame(this.raf);
      if (this.game && this.game.destroy) this.game.destroy();
      this.game = null;
      ARC.stageActive = false;
      input.setActive(false);
      audio.music(null);
      ARC.persist(true);
    }
    destroy() {
      this.stop();
      removeEventListener('resize', this.onResize);
      removeEventListener('blur', this.onBlur);
      document.removeEventListener('visibilitychange', this.onVis);
      this.canvas.remove();
    }
  };

  /* Offscreen canvas helper */
  ARC.canvas = function (w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    if (draw) draw(x, c);
    return c;
  };
})();
