/* 7 JOHNS, 1 WILL — a side-view action platformer-shooter */
(function () {
  'use strict';
  const ARC = window.ARC, U = ARC.U, SPR = ARC.SPR, JW = ARC.JW, TS = JW.TS, T = JW.TILE;
  const W = ARC.W, H = ARC.H, input = ARC.input, audio = ARC.audio;
  const G = 'johns';
  // Shown on the cinematic loading screen. Put your own name here.
  const CREDIT = 'a Will & Jayson production';
  const RED = '#ff3b4a', REDA = 'rgba(255,59,74,';
  const txt = ARC.text, tiny = ARC.tiny;
  // the key (or, in touch mode, the on-screen button) for an action, as shown in prompts
  const k = a => input.touchMode && ARC.TOUCH_LABELS ? ARC.TOUCH_LABELS[G][a] : ARC.keyName(ARC.save.settings.binds[G][a][0], true);

  /* small pixel icons */
  const ICON = {
    heart: ARC.canvas(9, 8, x => SPR.helpers.map(x, ['.rr.rr...', 'rRRrRRr..', 'rRWRRRr..', 'rRRRRRr..', '.rRRRr...', '..rRr....', '...r.....'], { r: '#3a0a12', R: '#ff3b5a', W: '#ffd0d8' }, 0, 0)),
    heartE: ARC.canvas(9, 8, x => SPR.helpers.map(x, ['.rr.rr...', 'r..r..r..', 'r.....r..', 'r.....r..', '.r...r...', '..r.r....', '...r.....'], { r: '#6a4a5a' }, 0, 0)),
    med: ARC.canvas(9, 8, x => SPR.helpers.map(x, ['.wwwwwww.', 'wwwRwwww.', 'wwRRRwww.', 'wwwRwwww.', 'wwwwwwww.', '.kkkkkk..'], { w: '#f4f4f4', R: '#ff3b4a', k: '#8a8a9a' }, 0, 1)),
    token: ARC.canvas(7, 7, x => SPR.helpers.map(x, ['.ggggg.', 'gGGyGGg', 'gGyGyGg', 'gGyyyGg', 'gGyGyGg', 'gGGGGGg', '.ggggg.'], { g: '#7a5a10', G: '#ffd23f', y: '#fff3b0' }, 0, 0)),
    shield: ARC.canvas(9, 9, x => SPR.helpers.map(x, ['..ccccc..', '.c.....c.', 'c..w....c', 'c.......c', 'c.......c', 'c.......c', '.c.....c.', '..ccccc..'], { c: '#5ad8ff', w: '#ffffff' }, 0, 0)),
    johnHead: ARC.canvas(8, 8, x => SPR.helpers.map(x, ['.hhhhh..', 'hhhhhhh.', 'hssssss.', 'hswsws..', 'ssssss..', 'skkkks..', '.ssss...'], { h: '#4a2e1c', s: '#e8b48c', w: '#ffffff', k: '#2f1c10' }, 0, 0)),
    johnHeadX: ARC.canvas(8, 8, x => SPR.helpers.map(x, ['.hhhhh..', 'hhhhhhh.', 'hssssss.', 'hswsws..', 'ssssss..', 'skkkks..', '.ssss...'], { h: '#3a3048', s: '#5a5068', w: '#7a7088', k: '#3a3048' }, 0, 0)),
    puff: ARC.canvas(14, 7, x => SPR.helpers.map(x, ['..f.ff.f.ff...', '.ffffFffffff..', 'fffFfffffFfff.', 'ffffffffffffff', '.fFffffffFfff.'], { f: '#5a3a26', F: '#3a2418' }, 0, 0))
  };

  function create(api) {
    const save = ARC.save, js = save.johns;
    const S = { scene: 'intro', t: 0, sel: 0, paused: false, pauseSel: 0, embers: [], titleT: 0, logoLand: false, glintT: 0, scoresDiff: js.lastDiff, achScroll: 0, diffSel: JW.DIFF_ORDER.indexOf(js.lastDiff), go: null, fade: 0, fadeTo: null, cursorHidden: null };
    let R = null, Wd = null, dlg = null;
    if (S.diffSel < 0) S.diffSel = 1;
    const diffKey = () => JW.DIFF_ORDER[S.diffSel];
    for (let i = 0; i < 40; i++) S.embers.push(newEmber(true));
    function newEmber(any) { return { x: Math.random() * W, y: any ? Math.random() * H : H + 4, vy: -(8 + Math.random() * 22), vx: (Math.random() - 0.5) * 6, life: 4 + Math.random() * 5, c: Math.random() < 0.6 ? '#ff7a2a' : '#ffd23f', s: Math.random() < 0.2 ? 2 : 1 }; }

    /* ======================= Scene flow ======================= */
    function toScene(s) { S.scene = s; S.t = 0; S.sel = 0; input.mouse.moved = false; }
    function startRun(dk, tutorial) {
      const D = JW.DIFFS[dk];
      js.lastDiff = dk; ARC.persist();
      R = { diff: D, dk, room: 0, score: 0, tokens: 0, kills: {}, killsTotal: 0, shots: 0, bestCombo: 0, legendaries: 0, roomTimes: [], noHitStreak: 0, skills: {}, secondUsed: 0, time: 0, wkills: {}, shopIndex: 0, tutorial: !!tutorial, killTimes: [], regenCount: 0,
        shopEntries: [], powersUsed: {}, healKills: 0, sprayKills: 0, midasTok: 0, phoenixRoom: -99, skillCount: 0 };
      Wd = null;
      if (tutorial) { loadTutorial(); }
      else { save.stats.runs++; ARC.persist(); nextRoom(); }
      toScene('play');
      S.paused = false;
    }
    // The quiet ramp: deeper rooms make Johns a bit faster and tougher, wild John types show up more,
    // medkits drop less, and enemy shots fly a little quicker. None of it is shown to the player.
    function ramp() {
      const n = R && R.room ? R.room : 1;
      return { spd: 1 + Math.min(0.35, n * 0.0065), hp: 1 + (n - 1) * 0.05 + Math.max(0, n - 25) * 0.03, med: Math.max(0.3, 1 - n * 0.012), vol: Math.min(n, 80) * 0.03, shot: 1 + Math.min(0.3, n * 0.005), elite: Math.min(0.6, n * 0.018 * (R ? R.diff.elite : 1)) };
    }
    const sk = k => (R && R.skills[k]) || 0;
    const medMax = () => 3 + sk('medbag');
    const rarCol = r => r === 5 ? 'hsl(' + ((S.t * 220) % 360 | 0) + ',100%,68%)' : JW.RARITY[r].color;
    function quitToTitle() { R = null; Wd = null; dlg = null; S.paused = false; toScene('menu'); audio.music('title7', 0.6); }

    /* ======================= Player ======================= */
    function newPlayer(room, keep) {
      const D = R.diff;
      const p = keep || {
        hp: D.hits + 0, maxHp: D.hits, medkits: 0, shield: false, weapons: [mkWeapon('pea'), null], cur: 0,
        dashMax: 1, watchCharge: 0
      };
      Object.assign(p, {
        x: room.start.x - 4, y: room.start.y - 20, w: 8, h: 20, vx: 0, vy: 0, onGround: false, facing: 1, coyote: 0, buf: 0, jumps: 1,
        dashT: 0, dashCd: 0, dashN: p.dashMax, dashDir: 1, inv: 1.0, speedT: 0, magnetT: 0, highT: 0, shootCd: 0, recoil: 0,
        ang: 0, aimSrc: 'face', mouseSeen: 0, anim: 'idle', animT: 0, djT: 0, hurtT: 0, lastSafe: { x: room.start.x - 4, y: room.start.y - 20 }, safeT: 0,
        dropT: 0, mover: null, conv: 0, groundTile: -1, moved: 0, jumped: false, djumped: false, dashed: false, swapped: false, aimTotal: 0, lastAng: 0, dead: false,
        burstN: 0, burstT: 0, spin: 0, droneCd: 0, batonA: 0, aegisT: p.aegisT || 0
      });
      p.buffs = p.buffs || {};
      if (sk('bubble')) p.shield = true;
      return p;
    }
    function mkWeapon(key) { const d = JW.WEAPONS[key]; return { key, ammo: magOf(d), reloadT: 0 }; }
    function magOf(d) { return d.mag === Infinity ? Infinity : Math.round(d.mag * (1 + 0.2 * sk('pockets'))); }

    /* ======================= Rooms ======================= */
    function freshWorld(room) {
      JW.prerender(room);
      const w = {
        room, johns: [], pb: [], eb: [], pickups: [], parts: [], nums: [], fx: [], chests: [], queue: [], spawnT: 1.0, spawned: 0, defeated: 0,
        cam: { x: 0, y: Math.max(0, room.h - H) }, trauma: 0, hitstop: 0, slowT: 0, roomT: 0, roomHit: false, roomShots: 0, banner: null, card: null,
        phase: 'fight', fadeIn: 1, splits: {}, groups: {}, nextId: 1, convTiles: [], crumbTiles: [], boss: null, pedestals: [], jayson: null, dummy: null, prompt: null, drones: []
      };
      for (let i = 0; i < room.tiles.length; i++) {
        const t = room.tiles[i];
        if (t === T.CONVL || t === T.CONVR) w.convTiles.push(i);
        if (t === T.CRUMB) w.crumbTiles.push(i);
      }
      return w;
    }
    function nextRoom() {
      R.room++;
      const n = R.room, D = R.diff;
      const boss = n % D.boss === 0 || n % 30 === 0;
      const bossType = boss ? JW.bossFor(n, D.boss) : null;
      const room = bossType === 'cyborg' ? JW.buildFixed('cyborg', n) : JW.buildRoom(n, D, boss);
      const keep = Wd && Wd.player;
      Wd = freshWorld(room);
      Wd.player = newPlayer(room, keep);
      if (keep) Wd.player.inv = 1.2;
      // spawn schedule: always exactly 7 Johns. Wilder types get more likely the deeper you go.
      const rp = ramp();
      const pool = JW.JOHN_UNLOCK.filter(e => n >= e[1]).map(e => [e[0], 1 + (JW.JOHNS[e[0]].vol - 1) * rp.vol]);
      let gold = n >= 2 && Math.random() < 0.06;
      for (let i = 0; i < 7; i++) {
        let type;
        if (boss && i === 0) type = bossType;
        else if (gold && i === 3 + U.randi(0, 3)) { type = 'golden'; gold = false; }
        else type = U.weighted(pool);
        const base = Math.max(0.6, 3.2 - n * 0.08) * (bossType === 'cyborg' ? 2.2 : 1);
        Wd.queue.push({ type, delay: i < 2 ? 0.35 : U.rand(base * 0.4, base) });
      }
      if (boss) Wd.queue[0].delay = 0.2;
      Wd.spawnT = boss ? 1.2 : 1.0;
      Wd.bossType = bossType;
      if (bossType !== 'cyborg' && (Math.random() < 0.45 + 0.08 * sk('scout') || room.chestSpots.length)) {
        const spot = room.chestSpots[0] || pickSpawn(room, Wd.player, 200);
        if (spot) Wd.chests.push({ x: spot.x - 7, y: spot.y - 11, w: 14, h: 11, open: false });
      }
      Wd.banner = { text: boss ? JW.BOSS_NAMES[bossType] : 'ROOM ' + n, sub: boss ? (bossType === 'cyborg' ? 'BLOW OFF EVERY PART' : 'BOSS ROOM') : room.area.name, t: 0, dur: bossType === 'cyborg' ? 3 : 2.2, big: boss, color: bossType === 'cyborg' ? RED : null };
      audio.music(bossType === 'cyborg' ? 'cyborg' : boss ? 'boss' : 'johns', 0.3);
      if (bossType === 'cyborg') audio.sfx('siren');
      if (n === 20 && R.dk === 'hill' && !js.stateUnlocked) { js.stateUnlocked = true; ARC.persist(); ARC.toast('STATE FINALS UNLOCKED', 'A new difficulty is waiting in the menu.', 'johns'); }
      if (n >= 30) ARC.unlock('j_iron');
      if (n >= 50) ARC.unlock('j_room50');
      if (n >= 100) ARC.unlock('j_room100');
      if (n > js.bestRoom) { js.bestRoom = n; ARC.persist(); }
      snapCam();
    }
    // Prices follow the MEAN of the tokens Will carried into every shop this run (this visit included).
    // Hoards grow through a run, so the token counts skew high and the mean sits above the median:
    // pricing from the mean keeps the shop from getting cheap, and stockpiling raises future prices.
    function shopMean() { const e = R.shopEntries; return e.length ? e.reduce((a, b) => a + b, 0) / e.length : 0; }
    function priceFor(rar) { const q = JW.SKILL_RARITY[rar]; return Math.max(q.floor, Math.round(shopMean() * U.rand(q.pct[0], q.pct[1]))); }
    function stockSkill(ped, avoid) { ped.skill = JW.rollSkill(avoid); ped.rar = JW.SKILLS[ped.skill].r; ped.cost = priceFor(ped.rar); ped.sold = false; }
    function loadShop() {
      R.shopEntries.push(R.tokens);
      const room = JW.buildFixed('shop', R.room);
      const keep = Wd.player;
      Wd = freshWorld(room);
      Wd.player = newPlayer(room, keep);
      Wd.phase = 'shop';
      Wd.jayson = { x: 7 * TS, y: room.h - 2 * TS, frizz: 1, anim: 'idle', t: 0 };
      const fy = room.h - 2 * TS, taken = new Set();
      for (let i = 0; i < 3; i++) { const ped = { kind: 'skill', x: (11 + i * 3) * TS, y: fy }; stockSkill(ped, taken); taken.add(ped.skill); Wd.pedestals.push(ped); }
      const mean = shopMean();
      Wd.pedestals.push({ kind: 'med', x: 20 * TS, y: fy, stock: R.diff.shopMed, bought: 0, base: Math.max(10, Math.round(mean * 0.18)) });
      Wd.pedestals.push({ kind: 'reroll', x: 22.5 * TS, y: fy, n: 0, base: Math.max(5, Math.round(mean * 0.1)) });
      Wd.shopBuys = 0;
      const line = JW.SHOP_LINES[R.shopIndex % JW.SHOP_LINES.length];
      startDialog([{ text: line[0] }, { text: line[1] }, { text: R.shopIndex === 0 ? 'Skills stack forever. The shinier the color, the rarer it is.' : 'PR tokens buy skills. Your score stays safe.' }]);
      audio.music('shop', 0.7);
      snapCam();
    }
    function pickSpawn(room, p, minD) {
      const c = room.spawns.filter(s => { const d = Math.hypot(s.x - (p.x + 4), s.y - (p.y + 20)); return d > minD && d < 460; });
      const list = c.length ? c : room.spawns;
      return list.length ? U.choice(list) : null;
    }

    /* ======================= Tutorial ======================= */
    function loadTutorial() {
      const room = JW.buildFixed('tutorial', 0);
      room.door.open = false;
      Wd = freshWorld(room);
      Wd.phase = 'tutorial';
      Wd.player = newPlayer(room);
      Wd.player.weapons = [mkWeapon('pea'), mkWeapon('dart')];
      Wd.jayson = { x: 9 * TS, y: room.h - 2 * TS, frizz: 0, anim: 'idle', t: 0 };
      R.tut = { step: 0, t: 0 };
      audio.music('tutorial', 0.6);
      snapCam();
      tutStep();
    }
    const TUT = [
      { say: [{ text: "Hi, I'm Jayson." }, { text: 'One sec, sorry.' }, { text: '*sprays hair with sea salt spray.*', act: 'spray', italic: true }, { text: 'sorry, my hair is always hella frizzy.' }, { text: "Okay! Welcome to training. Let's make sure your legs still work." }] },
      { task: 'move', prompt: () => 'MOVE  [' + k('left') + '] [' + k('right') + ']', done: p => p.moved > 60 },
      { task: 'jump', prompt: () => 'JUMP  [' + k('jump') + ']', done: p => p.jumped },
      { task: 'djump', prompt: () => 'DOUBLE JUMP  [' + k('jump') + '] again in the air', done: p => p.djumped },
      { task: 'dash', prompt: () => 'DASH  [' + k('dash') + ']  invincible mid-dash', done: p => p.dashed },
      { say: [{ text: 'Nice. Now aim. Your mouse aims, and Will turns to face it.' }, { text: 'On a trackpad? Turn on auto-aim in Settings. It locks onto the nearest John.' }] },
      { task: 'aim', prompt: () => 'AIM  move the mouse around', done: p => p.aimTotal > 2.2 || ARC.save.settings.autoAim || input.padAim.active },
      { say: [{ text: 'See that cardboard John? Light him up.' }], after: () => spawnDummy() },
      { task: 'shoot', prompt: () => input.touchMode ? 'SHOOT  hold [' + k('shoot') + ']  it aims for you' : 'SHOOT  [CLICK] or [' + k('shoot') + ']', done: () => Wd.dummy && Wd.dummy.dead },
      { say: [{ text: 'I packed you a second blaster. Swap between them.' }] },
      { task: 'swap', prompt: () => input.touchMode ? 'SWAP WEAPON  [' + k('swapNext') + ']' : 'SWAP WEAPON  [' + k('swapPrev') + '] [' + k('swapNext') + '] or scroll', done: p => p.swapped },
      { say: [{ text: 'Johns drop loot. Some of it you pick up yourself. Grab that launcher.' }], after: () => { Wd.pickups.push(mkPickup('weapon', Wd.player.x + 70, Wd.player.y, { weapon: 'band' })); } },
      { task: 'pickup', prompt: () => 'PICK UP  [' + k('interact') + ']  stand on the item', done: p => p.picked },
      { say: [{ text: 'Oof, you scraped your knee on that dash. Here, take a medkit.' }], after: () => { const p = Wd.player; p.hp = Math.max(1, p.maxHp - 1); p.medkits = 1; addNum(p.x + 4, p.y - 6, '-1', RED); } },
      { task: 'medkit', prompt: () => 'USE MEDKIT  [' + k('medkit') + ']', done: p => p.healed },
      { say: () => [{ text: 'Every room spawns 7 Johns. Take them all out to open the exit.' }, { text: 'You can take ' + R.diff.hits + " hits. Watch for the red lines, because that's where the hits land." }, { text: "Here's a practice John. He only pretends to attack." }], after: () => spawnDemo() },
      { task: 'demo', prompt: () => 'WATCH:  !  MELEE    +  RANGED    !!  SPECIAL', done: () => Wd.demoDone },
      { say: [{ text: '"!" means a melee hit. The crosshair means a shot. "!!" is a special.' }, { text: 'The red zone is the exact hitbox. Step out of it and you are safe.' }, { text: 'Telegraphs get shorter on harder difficulties, but they never go away.' }, { text: "That's it! Go get 'em, Will." }] },
      { end: true }
    ];
    function tutStep() {
      const st = TUT[R.tut.step];
      if (!st) return;
      if (st.say) startDialog(typeof st.say === 'function' ? st.say() : st.say, () => { if (st.after) st.after(); R.tut.step++; tutStep(); });
      else if (st.task) { Wd.prompt = { text: st.prompt(), done: false, t: 0, step: R.tut.step }; }
      else if (st.end) finishTutorial();
    }
    function tutUpdate(dt) {
      const st = TUT[R.tut.step];
      if (!st || !st.task || dlg) return;
      Wd.prompt.text = st.prompt();
      if (Wd.prompt.done) { Wd.prompt.t += dt; if (Wd.prompt.t > 0.7) { Wd.prompt = null; R.tut.step++; tutStep(); } return; }
      if (st.done(Wd.player)) { Wd.prompt.done = true; audio.sfx('confirm'); burst(Wd.player.x + 4, Wd.player.y, '#9cf26b', 12); }
    }
    function finishTutorial() {
      const first = !js.tutorialDone;
      js.tutorialDone = true; ARC.persist();
      ARC.unlock('j_tutorial');
      if (R.tutorialReplay) { quitToTitle(); return; }
      if (first || R.tutorial) { const dk = R.dk; startRun(dk, false); }
    }
    function spawnDummy() {
      const p = Wd.player, x = U.clamp(p.x + (p.facing > 0 ? 130 : -130), 40, Wd.room.w - 60);
      Wd.dummy = { x, y: Wd.room.h - 2 * TS - 20, w: 10, h: 20, hp: 4, flash: 0, dead: false };
      puff(x + 5, Wd.dummy.y + 10, '#c8a070', 10);
    }
    function spawnDemo() {
      const j = mkJohn('regular', Wd.player.x + 90 > Wd.room.w - 40 ? Wd.player.x - 90 : Wd.player.x + 90, Wd.room.h - 2 * TS);
      j.demo = true; j.state = 'move'; j.demoCycle = 0;
      Wd.johns.push(j);
    }

    /* ======================= Dialogue ======================= */
    function startDialog(lines, onEnd) { dlg = { lines, i: 0, shown: 0, onEnd, blip: 0 }; runLineAct(); }
    function runLineAct() {
      const l = dlg.lines[dlg.i];
      if (l && l.act === 'spray' && Wd.jayson) { Wd.jayson.anim = 'spray'; Wd.jayson.t = 0; Wd.jayson.spraying = 1.6; audio.sfx('spray'); }
    }
    function dlgUpdate(dt) {
      const l = dlg.lines[dlg.i];
      const len = l.text.length;
      if (dlg.shown < len) {
        const before = Math.floor(dlg.shown);
        dlg.shown = Math.min(len, dlg.shown + dt * 42);
        if (Math.floor(dlg.shown) !== before && Math.floor(dlg.shown) % 2 === 0 && l.text[Math.floor(dlg.shown)] !== ' ') audio.sfx('blipLow');
      }
      const adv = input.hit(G, 'jump') || input.hit(G, 'interact') || input.keyPressed('Enter') || input.mouse.pressed || (input.pad && input.menu('confirm'));
      if (adv) {
        if (dlg.shown < len) dlg.shown = len;
        else {
          dlg.i++; dlg.shown = 0;
          if (dlg.i >= dlg.lines.length) { const cb = dlg.onEnd; dlg = null; if (cb) cb(); return; }
          runLineAct();
        }
      }
    }
    function dlgRender(ctx) {
      const l = dlg.lines[dlg.i];
      const x = 8, y = 36, w = W - 16, h = 56;
      ARC.panel(ctx, x, y, w, h, { fill: '#160f2a', border: '#f2e6c9' });
      ARC.panel(ctx, x + 6, y + 6, 36, 36, { fill: '#2a1d4a', border: '#8d82ad', shadow: 'rgba(0,0,0,0)' });
      const puff = Wd && Wd.jayson && Wd.jayson.frizz >= 2;
      ctx.drawImage(puff ? SPR.portraitJaysonPuff : SPR.portraitJayson, x + 8, y + 8);
      ARC.panel(ctx, x + 6, y - 8, 52, 11, { fill: '#ff3d7f', border: '#ff3d7f', shadow: 'rgba(0,0,0,.4)' });
      txt(ctx, 'JAYSON', x + 8, y - 6, { color: '#fff' });
      const shown = l.text.slice(0, Math.floor(dlg.shown));
      const lines = ARC.wrap(l.text, 40);
      let used = 0;
      lines.forEach((ln, i) => {
        const part = shown.slice(used, used + ln.length);
        used += ln.length + 1;
        txt(ctx, part, x + 48, y + 9 + i * 12, { color: l.italic ? '#9ad8ff' : '#f2ecff', shadow: '#000' });
      });
      if (dlg.shown >= l.text.length && Math.floor(S.t * 3) % 2 === 0) txt(ctx, 'v', x + w - 14, y + h - 12, { color: '#ffd23f' });
    }

    /* ======================= Johns ======================= */
    function mkJohn(type, x, footY, opts) {
      const d = JW.JOHNS[type];
      const n = R ? Math.max(1, R.room) : 1;
      const rp = R && !R.tutorial ? ramp() : { hp: 1, spd: 1, elite: 0 };
      const elite = !(opts && opts.minion) && !d.boss && type !== 'golden' && type !== 'mini' && type !== 'cpart' && R && !R.tutorial && Math.random() < rp.elite;
      const hpMul = rp.hp * (elite ? 1.7 : 1) * (d.boss && n > 30 ? 1 + (n - 30) * 0.02 : 1);
      const j = {
        id: Wd.nextId++, type, d, x: x - d.w / 2, y: footY - d.h, w: d.w, h: d.h, vx: 0, vy: 0, hp: d.hp * hpMul, maxHp: d.hp * hpMul, facing: -1,
        state: 'spawn', t: 0, atkCd: U.rand(0.6, 1.4), elite, flash: 0, frizzT: 0, onGround: false, anim: 'idle', animT: 0, life: 0, mover: null, dropT: 0, tele: null, hitPlayer: false,
        spdM: rp.spd, fly: !!d.fly, frozenT: 0, burnT: 0, buffT: 0, revealT: 0
      };
      if (opts) Object.assign(j, opts);
      if (d.boss) { j.state = 'spawn'; j.phase = 1; j.atkSeq = 0; }
      return j;
    }
    function spawnFromQueue() {
      const q = Wd.queue.shift();
      if (q.type === 'cyborg') { spawnCyborg(); Wd.spawned++; return; }
      const isBoss = JW.JOHNS[q.type].boss;
      const spot = isBoss ? { x: Wd.room.w * 0.62, y: q.type === 'rocket' ? Wd.room.h - 7 * TS : Wd.room.h - 2 * TS } : pickSpawn(Wd.room, Wd.player, 130);
      if (!spot) return;
      const j = mkJohn(q.type, spot.x, spot.y);
      Wd.johns.push(j);
      Wd.spawned++;
      if (isBoss) { Wd.boss = j; Wd.trauma = 0.8; audio.sfx('slam'); }
      if (q.type === 'golden') { Wd.banner = { text: 'GOLDEN JOHN!', sub: "DON'T LET HIM ESCAPE", t: 0, dur: 1.8, color: '#ffd23f' }; audio.sfx('legendary'); }
    }
    function aliveCount() { let n = 0; for (const j of Wd.johns) if (!j.dead && !j.minion && !j.demo) n++; return n; }
    const hittable = j => !j.dead && j.state !== 'spawn' && !j.nohit && !j.demo;
    function teleDur(kind) {
      const base = kind === 'melee' ? 0.62 : kind === 'ranged' ? 0.82 : 0.95;
      const n = R.room || 1;
      return Math.max(0.3, base * R.diff.tele * Math.max(0.6, 1 - n * 0.013));
    }
    function startTele(j, kind, setup) {
      j.state = 'tele'; j.t = 0;
      j.tele = Object.assign({ kind, dur: teleDur(kind) * (j.d.boss && j.phase === 3 ? 0.85 : 1) }, setup || {});
      audio.sfx(kind === 'melee' ? 'tele-melee' : kind === 'ranged' ? 'tele-ranged' : 'tele-special');
    }
    function frontZone(j, len, hgt) {
      const hh = hgt || j.h - 2;
      return j.facing > 0 ? { x: j.x + j.w - 2, y: j.y + j.h - hh, w: len, h: hh } : { x: j.x - len + 2, y: j.y + j.h - hh, w: len, h: hh };
    }
    function los(x1, y1, x2, y2) {
      const steps = Math.ceil(Math.hypot(x2 - x1, y2 - y1) / 6);
      for (let i = 1; i < steps; i++) { const t = i / steps; if (solidPx(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t)) return false; }
      return true;
    }
    function rayEnd(x, y, ang, max) {
      const dx = Math.cos(ang), dy = Math.sin(ang);
      for (let d = 0; d < max; d += 4) if (solidPx(x + dx * d, y + dy * d)) return { x: x + dx * d, y: y + dy * d };
      return { x: x + dx * max, y: y + dy * max };
    }
    function updateJohn(j, dt) {
      const p = Wd.player;
      if (j.type === 'cpart') return;
      if (j.type === 'cyborg') return cyborgUpdate(j, dt);
      const sf = (Wd.slowT > 0 ? 0.32 : 1) * (j.frizzT > 0 ? 0.55 : 1) * R.diff.speed * (sk('timelord') ? 0.85 : 1) * (j.buffT > 0 ? 1.25 : 1);
      const dtj = dt * sf;
      j.t += dtj; j.life += dt; j.animT += dtj;
      if (j.flash > 0) j.flash -= dt;
      if (j.frizzT > 0) j.frizzT -= dt;
      if (j.buffT > 0) j.buffT -= dt;
      if (j.revealT > 0) j.revealT -= dt;
      if (j.burnT > 0 && j.state !== 'spawn') {
        j.burnT -= dt; j.hp -= j.burnDps * dt;
        if (Math.random() < 0.35) Wd.parts.push({ kind: 'sq', x: j.x + U.rand(0, j.w), y: j.y + U.rand(0, j.h), vx: 0, vy: -40, life: 0.35, max: 0.35, c: Math.random() < 0.5 ? '#ff8a2a' : '#ffd23f', s: 1 });
        if (j.hp <= 0) { killJohn(j, j.burnKey); return; }
      }
      if (j.frozenT > 0) { j.frozenT -= dt; j.vx = 0; if (j.fly) j.vy = 0; return; }
      const pcx = p.x + 4, pfy = p.y + p.h, jcx = j.x + j.w / 2, jfy = j.y + j.h;
      const dx = pcx - jcx, dy = pfy - jfy, dist = Math.abs(dx);
      if (j.state === 'spawn') { if (j.t > (j.d.boss ? 1.4 : 0.8)) { j.state = 'move'; j.t = 0; if (!j.d.boss) puff(jcx, jfy - 10, '#b48cff', 8); } return; }
      if (j.demo) return updateDemo(j, dt, dx);
      j.atkCd -= dtj * (j.buffT > 0 ? 1.4 : 1);
      const ai = j.d.atk;
      if (ai === 'rocket') return rocketUpdate(j, dt, dtj, dx, dy);
      if (ai === 'fly' && j.state === 'move') return jetUpdate(j, dt, dx, dy);
      let want = 0;
      if (j.state === 'move') {
        if (ai !== 'flee' && ai !== 'blink') j.facing = dx >= 0 ? 1 : -1;
        if (ai === 'lunge' || ai === 'bash') { if (dist > j.d.range * 0.7 || Math.abs(dy) > 20) want = Math.sign(dx); }
        else if (ai === 'charge' || ai === 'tackle' || ai === 'leap') want = dist > 40 || Math.abs(dy) > 20 ? Math.sign(dx) : 0;
        else if (j.d.keep) { if (dist < j.d.keep - 30) want = -Math.sign(dx); else if (dist > j.d.keep + 70) want = Math.sign(dx); }
        else if (ai === 'flee') { want = dist < 220 ? -Math.sign(dx) : (Math.sin(j.life * 1.3) > 0 ? 1 : -1); j.facing = want || j.facing; if (j.life > 12) { escapeGolden(j); return; } }
        else if (ai === 'boss') want = dist > 60 ? Math.sign(dx) : 0;
        // vertical intent
        if (j.onGround && ai !== 'blink') {
          if (dy < -36 && dist < 110 && Math.random() < 0.025) { j.vy = j.type === 'big' ? -300 : -345; }
          else if (dy > 40 && isOneWayUnder(j) && Math.random() < 0.03) { j.dropT = 0.25; j.y += 2; }
        }
        // ledge check
        if (want && j.onGround && !groundAhead(j, want) && !(dy > 30 && Math.sign(dx) === want)) want = 0;
        const spd = j.d.spd * (j.elite ? 1.15 : 1) * j.spdM * (j.buffT > 0 ? 1.3 : 1) * ((ai === 'charge' || ai === 'tackle') && dist < 160 ? 0.7 : 1);
        j.vx = U.approach(j.vx, want * spd, 600 * dt);
        if (want) j.facing = ai === 'flee' ? want : j.facing;
        j.anim = want ? (j.d.spd > 80 ? 'run' : 'walk') : 'idle';
        if (j.hitWall && want && j.onGround) j.vy = -320;
        // attack decisions
        if (j.atkCd <= 0) {
          const losOK = () => los(jcx, j.y + 6, pcx, p.y + 8);
          if ((ai === 'lunge' || ai === 'bash') && dist < j.d.range && Math.abs(dy) < 20) startTele(j, 'melee', { zone: frontZone(j, ai === 'bash' ? 30 : (j.type === 'mini' ? 26 : 36)) });
          else if (ai === 'charge' && dist < j.d.range && Math.abs(dy) < 16 && j.onGround) startTele(j, 'melee', { zone: frontZone(j, 132, 18), charge: true });
          else if (ai === 'lob' && dist < 240 && Math.abs(dy) < 120) startTele(j, 'ranged', lobSetup(j, pcx, pfy));
          else if (ai === 'snipe' && dist < 320 && losOK()) startTele(j, 'ranged', { line: true, ang: Math.atan2(p.y + 10 - (j.y + 5), dx), lock: false });
          else if (ai === 'blink' && dist < 280) startBlink(j);
          else if (ai === 'boss') bossPick(j, dx);
          else if (ai === 'tackle' && dist < j.d.range && Math.abs(dy) < 16 && j.onGround) startTele(j, 'melee', { zone: frontZone(j, 176, 22), charge: true });
          else if (ai === 'leap' && dist < j.d.range && dist > 30 && j.onGround && dy > -60) { const lx = U.clamp(pcx, 24, Wd.room.w - 24); startTele(j, 'melee', { zone: { x: lx - 18, y: pfy - 24, w: 36, h: 24 }, leapX: lx }); }
          else if (ai === 'radial' && dist < 210 && Math.abs(dy) < 120) startTele(j, 'special', { ring: 26 });
          else if (ai === 'whistle' && dist < 300) startTele(j, 'special', { ring: 60, whistle: true });
          else if (ai === 'bomb' && dist < 260 && Math.abs(dy) < 120) startTele(j, 'ranged', Object.assign(lobSetup(j, pcx, pfy), { bomb: true }));
          else if (ai === 'beam' && dist < 290 && losOK()) startTele(j, 'ranged', { line: true, beam: true, ang: Math.atan2(p.y + 10 - (j.y + 5), dx), lock: false, dur: teleDur('ranged') * 1.5 });
        }
      } else if (j.state === 'tele') {
        j.vx = U.approach(j.vx, 0, 900 * dt);
        j.anim = j.d.atk === 'lob' || j.d.atk === 'bomb' ? 'throw' : j.d.atk === 'snipe' || j.d.atk === 'beam' || j.d.atk === 'fly' ? 'aim' : 'windup';
        if (j.fly) { j.vy = U.approach(j.vy, 0, 600 * dt); }
        if (j.tele.line && !j.tele.lock) {
          j.tele.ang = Math.atan2(p.y + 10 - (j.y + 5), pcx - jcx);
          j.facing = Math.cos(j.tele.ang) >= 0 ? 1 : -1;
          if (j.t > j.tele.dur * 0.62) { j.tele.lock = true; audio.sfx('tele-melee'); }
        }
        if (j.t >= j.tele.dur) doAttack(j);
      } else if (j.state === 'attack') {
        updateAttack(j, dt, dtj);
      } else if (j.state === 'recover') {
        j.vx = U.approach(j.vx, 0, 700 * dt);
        if (j.fly) j.vy = U.approach(j.vy, 0, 600 * dt);
        j.anim = 'idle';
        if (j.t > (j.d.boss ? (j.stunned ? 1.2 : 0.7) : j.stunned ? 0.9 : 0.55)) { j.state = 'move'; j.t = 0; j.stunned = false; j.atkCd = U.rand(0.9, 2.1) * Math.max(0.55, 1 - R.room * 0.015) / (j.elite ? 1.3 : 1) * (j.d.atk === 'whistle' || j.d.atk === 'beam' ? 1.6 : 1); }
      }
    }
    function lobSetup(j, tx, ty) {
      const sx = j.x + j.w / 2, sy = j.y + 2, T = 0.85, g = 520;
      const vx = (tx - sx) / T, vy = (ty - 6 - sy - 0.5 * g * T * T) / T;
      const pts = [];
      for (let i = 1; i <= 16; i++) { const t = T * i / 16 * 1.05; pts.push({ x: sx + vx * t, y: sy + vy * t + 0.5 * g * t * t }); }
      return { arc: pts, lob: { sx, sy, vx, vy, g }, land: { x: tx, y: ty } };
    }
    function startBlink(j) {
      const p = Wd.player;
      const side = p.facing > 0 ? -1 : 1;
      let tx = p.x + 4 + side * U.rand(34, 56);
      tx = U.clamp(tx, 24, Wd.room.w - 24);
      // find ground under target
      let ty = p.y + p.h;
      for (let yy = p.y; yy < Wd.room.h; yy += 4) { if (solidPx(tx, yy + 1) || oneWayPx(tx, yy + 1)) { ty = Math.floor((yy + 1) / TS) * TS; break; } }
      const face = (p.x + 4) >= tx ? 1 : -1;
      const ghost = { x: tx - j.w / 2, y: ty - j.h, w: j.w, h: j.h, facing: face };
      const zone = face > 0 ? { x: ghost.x + j.w - 2, y: ghost.y + 2, w: 36, h: j.h - 2 } : { x: ghost.x - 34, y: ghost.y + 2, w: 36, h: j.h - 2 };
      startTele(j, 'special', { ghost, zone });
    }
    function doAttack(j) {
      const tl = j.tele;
      j.state = 'attack'; j.t = 0;
      const a = j.d.atk;
      if (a === 'lunge' || a === 'bash') { j.vx = j.facing * (a === 'bash' ? 170 : 230); j.anim = 'punch'; tl.active = true; audio.sfx('dash'); }
      else if (a === 'charge') { j.vx = j.facing * 330; j.chargeStart = j.x; j.anim = 'run'; tl.active = true; audio.sfx('dash'); }
      else if (a === 'lob') { const l = tl.lob; Wd.eb.push({ kind: 'balloon', x: l.sx, y: l.sy, vx: l.vx, vy: l.vy, g: l.g, r: 3, life: 3 }); j.anim = 'throw'; audio.sfx('throw'); j.tele = null; }
      else if (a === 'snipe') {
        const sx = j.x + j.w / 2 + Math.cos(tl.ang) * 8, sy = j.y + 5 + Math.sin(tl.ang) * 8;
        Wd.eb.push({ kind: 'bullet', x: sx, y: sy, vx: Math.cos(tl.ang) * 560, vy: Math.sin(tl.ang) * 560, r: 2, life: 1.2 });
        flash(sx, sy, '#ff8a8a'); audio.sfx('laser'); j.tele = null;
      }
      else if (a === 'blink') {
        puff(j.x + j.w / 2, j.y + 10, '#b48cff', 10);
        j.x = tl.ghost.x; j.y = tl.ghost.y; j.vx = 0; j.vy = 0; j.facing = tl.ghost.facing;
        puff(j.x + j.w / 2, j.y + 10, '#b48cff', 10);
        tl.active = true; j.vx = j.facing * 200; j.anim = 'punch'; audio.sfx('blink');
      }
      else if (a === 'boss') bossAttack(j);
      else if (a === 'tackle') { j.vx = j.facing * 300; j.chargeStart = j.x; j.anim = 'run'; tl.active = true; audio.sfx('dash'); }
      else if (a === 'leap') { const T2 = 0.62; j.vy = -330; j.vx = (tl.leapX - (j.x + j.w / 2)) / T2; j.facing = Math.sign(j.vx) || j.facing; j.anim = 'jump'; tl.active = true; j.leapAir = true; audio.sfx('jump'); }
      else if (a === 'radial') {
        const n = j.elite ? 12 : 8, off = Math.random() * 6.28, sp = 120 * ramp().shot;
        for (let i = 0; i < n; i++) { const an = off + i * 6.283 / n; Wd.eb.push({ kind: 'bullet', x: j.x + j.w / 2, y: j.y + 6, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, r: 2, life: 2.2, color: '#5ad8ff' }); }
        audio.sfx('splash'); j.anim = 'throw'; j.tele = null;
      }
      else if (a === 'whistle') {
        audio.sfx('whistle'); ring(j.x + j.w / 2, j.y + 4, '#ffd23f');
        for (const o of Wd.johns) if (!o.dead && o !== j && !o.d.boss && Math.hypot(o.x - j.x, o.y - j.y) < 140) { o.buffT = 5; sparks(o.x + o.w / 2, o.y, '#ffd23f', 4); }
        const p = Wd.player, an = Math.atan2(p.y + 10 - (j.y + 6), p.x + 4 - (j.x + j.w / 2)), sp = 250 * ramp().shot;
        Wd.eb.push({ kind: 'bullet', x: j.x + j.w / 2, y: j.y + 6, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, r: 3, life: 1.6, color: '#e8d8b0', clip: true });
        j.anim = 'throw'; j.tele = null;
      }
      else if (a === 'bomb') { const l = tl.lob; Wd.eb.push({ kind: 'bomb', x: l.sx, y: l.sy, vx: l.vx, vy: l.vy, g: l.g, r: 3, life: 4, fuse: 0.55, landed: false, rad: 26 }); j.anim = 'throw'; audio.sfx('throw'); j.tele = null; }
      else if (a === 'beam') {
        const sx = j.x + j.w / 2 + Math.cos(tl.ang) * 6, sy = j.y + 5 + Math.sin(tl.ang) * 6;
        const e = rayEnd(sx, sy, tl.ang, 300);
        Wd.eb.push({ kind: 'beam', x: sx, y: sy, x2: e.x, y2: e.y, life: 0.34, max: 0.34, w: 2 });
        audio.sfx('beam'); j.tele = null; j.anim = 'aim';
      }
      else if (a === 'fly') {
        const sp = 260 * ramp().shot;
        for (const an of tl.angs) Wd.eb.push({ kind: 'bullet', x: j.x + j.w / 2, y: j.y + 8, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, r: 2, life: 1.6 });
        audio.sfx('laser'); j.tele = null; j.anim = 'aim';
      }
    }
    function updateAttack(j, dt, dtj) {
      const a = j.d.atk, tl = j.tele;
      // The red zone is only the warning. What hurts is the John himself (plus a short fist reach)
      // as he moves through that zone, so a hit always lines up with the body you can see.
      if (tl && tl.active && tl.zone) { const sb = strikeBox(j); if (sb && overlapHurt(sb)) hurtPlayer(j.d.boss ? 'boss' : 'john', j); }
      if (a === 'lunge' || a === 'bash') { j.vx = U.approach(j.vx, 0, 900 * dt); if (j.t > 0.22) endAttack(j); }
      else if (a === 'charge') { if (Math.abs(j.x - j.chargeStart) > 120 || j.hitWall || j.t > 0.6 || (!groundAhead(j, j.facing) && j.onGround)) { j.vx = 0; endAttack(j); } }
      else if (a === 'lob' || a === 'snipe') { if (j.t > 0.25) endAttack(j); }
      else if (a === 'blink') { j.vx = U.approach(j.vx, 0, 900 * dt); if (j.t > 0.2) endAttack(j); }
      else if (a === 'boss') bossUpdate(j, dt);
      else if (a === 'tackle') { if (Math.abs(j.x - j.chargeStart) > 170 || j.t > 0.8 || (!groundAhead(j, j.facing) && j.onGround)) { j.vx = 0; endAttack(j); } else if (j.hitWall) { j.vx = 0; j.stunned = true; audio.sfx('slam'); dust(j.x + j.w / 2, j.y + j.h, 8); Wd.trauma = Math.min(1, Wd.trauma + 0.25); endAttack(j); } }
      else if (a === 'leap') { if (j.leapAir && j.onGround && j.t > 0.12) { j.leapAir = false; j.vx = 0; dust(j.x + j.w / 2, j.y + j.h, 10); audio.sfx('land'); Wd.trauma = Math.min(1, Wd.trauma + 0.2); for (const s2 of [-1, 1]) Wd.eb.push({ kind: 'wave', x: j.x + j.w / 2 + s2 * 8, y: j.y + j.h - 5, vx: s2 * 170, vy: 0, w: 8, h: 10, life: 0.45 }); } if (!j.leapAir && j.t > 0.3) endAttack(j); if (j.t > 2) endAttack(j); }
      else if (j.t > 0.25) endAttack(j);
    }
    const STRIKE_REACH = { lunge: 10, bash: 14, blink: 14, charge: 4, boss: 4, tackle: 5, leap: 4, rocket: 4 };
    function strikeBox(j) {
      const r = STRIKE_REACH[j.d.atk] || 6, z = j.tele.zone;
      const b = j.facing > 0 ? { x: j.x, y: j.y, w: j.w + r, h: j.h } : { x: j.x - r, y: j.y, w: j.w + r, h: j.h };
      const x = Math.max(b.x, z.x), y = Math.max(b.y, z.y), x2 = Math.min(b.x + b.w, z.x + z.w), y2 = Math.min(b.y + b.h, z.y + z.h);
      return x2 > x && y2 > y ? { x, y, w: x2 - x, h: y2 - y } : null;
    }
    function endAttack(j) { j.state = 'recover'; j.t = 0; j.tele = null; }
    function updateDemo(j, dt, dx) {
      // the tutorial John: telegraphs everything, hurts nobody
      j.facing = dx >= 0 ? 1 : -1;
      j.vx = 0;
      if (j.state === 'move' && j.t > 0.8) {
        const c = j.demoCycle % 3;
        if (c === 0) startTele(j, 'melee', { zone: frontZone(j, 36) });
        else if (c === 1) startTele(j, 'ranged', { line: true, ang: Math.atan2(Wd.player.y + 10 - (j.y + 5), dx), lock: true });
        else startTele(j, 'special', { zone: frontZone(j, 44, 26) });
        j.tele.dur = 1.3;
      } else if (j.state === 'tele') {
        j.anim = j.tele.line ? 'aim' : 'windup';
        if (j.t >= j.tele.dur) { j.state = 'recover'; j.t = 0; j.anim = 'punch'; j.tele = null; j.demoCycle++; flash(j.x + j.w / 2 + j.facing * 10, j.y + 8, '#ffffff'); audio.sfx('whoosh'); if (j.demoCycle >= 4) Wd.demoDone = true; }
      } else if (j.state === 'recover' && j.t > 0.6) { j.state = 'move'; j.t = 0; }
    }
    function escapeGolden(j) {
      j.dead = true; j.escaped = true;
      sparkle(j.x + 4, j.y + 10, '#ffd23f', 20);
      Wd.queue.push({ type: 'regular', delay: 0.5 });
      Wd.banner = { text: 'HE GOT AWAY', sub: 'GOLDEN JOHN ESCAPED', t: 0, dur: 1.6, color: '#ffd23f' };
    }

    /* ---------- Big John ---------- */
    function bossPick(j, dx) {
      const ratio = j.hp / j.maxHp;
      j.phase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
      const seq = j.type === 'hydra' ? (j.phase === 1 ? ['spit', 'charge'] : ['spit', 'slam', 'charge', 'summon']) : j.phase === 1 ? ['slam', 'charge'] : ['slam', 'charge', 'summon'];
      const move = seq[j.atkSeq++ % seq.length];
      j.facing = dx >= 0 ? 1 : -1;
      const fy = j.y + j.h;
      if (move === 'slam') startTele(j, 'special', { move, zones: [{ x: j.x - 210, y: fy - 14, w: 210, h: 14 }, { x: j.x + j.w, y: fy - 14, w: 210, h: 14 }] });
      else if (move === 'charge') { const len = j.facing > 0 ? Wd.room.w - 16 - (j.x + j.w) : j.x - 16; startTele(j, 'melee', { move, zone: frontZone(j, Math.max(40, len), 30) }); }
      else if (move === 'spit') {
        const p = Wd.player, n = j.phase === 3 ? 7 : 5, fan = [];
        for (let i = 0; i < n; i++) fan.push(lobSetup(j, U.clamp(p.x + 4 + (i - (n - 1) / 2) * 34, 20, Wd.room.w - 20), p.y + p.h));
        startTele(j, 'ranged', { move, fan });
      }
      else {
        const spots = [pickSpawn(Wd.room, Wd.player, 60), pickSpawn(Wd.room, Wd.player, 60)].filter(Boolean);
        startTele(j, 'special', { move, circles: spots });
      }
    }
    function bossAttack(j) {
      const tl = j.tele;
      if (tl.move === 'slam') { j.vy = -360; j.anim = 'slam'; j.slamAir = true; j.slams = j.phase === 3 ? 2 : 1; }
      else if (tl.move === 'charge') { j.vx = j.facing * 320; j.anim = 'run'; tl.active = true; audio.sfx('dash'); }
      else if (tl.move === 'spit') { for (const f of tl.fan) { const l = f.lob; Wd.eb.push({ kind: 'balloon', x: l.sx, y: l.sy, vx: l.vx, vy: l.vy, g: l.g, r: 3, life: 3, color: '#ff6ab0' }); } audio.sfx('throw'); j.tele = null; j.anim = 'throw'; }
      else { for (const s of tl.circles) { const m = mkJohn('mini', s.x, s.y, { minion: true }); m.state = 'spawn'; Wd.johns.push(m); } audio.sfx('blink'); j.tele = null; j.anim = 'throw'; }
    }
    /* ---------- Jetpack John: hovers, fires 3-shot spreads ---------- */
    function jetUpdate(j, dt, dx, dy) {
      const p = Wd.player;
      j.hoverSide = j.hoverSide || (Math.random() < 0.5 ? -1 : 1);
      if (Math.random() < 0.004) j.hoverSide *= -1;
      const tx = U.clamp(p.x + 4 + j.hoverSide * 100, 24, Wd.room.w - 24), ty = U.clamp(p.y - 50 + Math.sin(j.life * 2) * 12, 30, Wd.room.h - 60);
      const sp = j.d.spd * j.spdM * (j.buffT > 0 ? 1.3 : 1);
      j.vx = U.approach(j.vx, U.clamp((tx - (j.x + j.w / 2)) * 2, -sp, sp), 300 * dt);
      j.vy = U.approach(j.vy, U.clamp((ty - j.y) * 2, -sp, sp), 300 * dt);
      j.facing = dx >= 0 ? 1 : -1;
      j.anim = 'jump';
      if (Math.random() < 0.6) Wd.parts.push({ kind: 'smoke', x: j.x + j.w / 2 - j.facing * 3, y: j.y + j.h - 4, vx: U.rand(-10, 10), vy: U.rand(40, 90), life: 0.3, max: 0.3, c: Math.random() < 0.5 ? '#ff8a2a' : '#ffd23f', s: 2 });
      if (j.atkCd <= 0 && Math.hypot(dx, dy) < 300 && los(j.x + j.w / 2, j.y + 8, p.x + 4, p.y + 8)) {
        const a0 = Math.atan2(p.y + 10 - (j.y + 8), dx), spr = j.elite ? 0.26 : 0.2;
        startTele(j, 'ranged', { angs: [a0 - spr, a0, a0 + spr] });
      }
    }
    /* ---------- Rocket John: a flying boss with homing missiles, dives and bomb runs ---------- */
    function rocketUpdate(j, dt, dtj, dx, dy) {
      const p = Wd.player, room = Wd.room;
      const ratio = j.hp / j.maxHp;
      j.phase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
      const jcx = j.x + j.w / 2, jcy = j.y + j.h / 2;
      if (Math.random() < 0.8) Wd.parts.push({ kind: 'smoke', x: jcx - j.facing * 6 + U.rand(-3, 3), y: j.y + j.h - 6, vx: U.rand(-15, 15), vy: U.rand(60, 130), life: 0.35, max: 0.35, c: Math.random() < 0.5 ? '#ff8a2a' : '#ffd23f', s: 3 });
      if (j.state === 'move') {
        const tx = U.clamp(p.x + 4 + Math.sin(j.life * 0.7) * 120, 40, room.w - 40), ty = U.clamp(p.y - 90, 40, room.h - 130);
        const sp = j.d.spd * (j.phase === 3 ? 1.25 : 1);
        j.vx = U.approach(j.vx, U.clamp((tx - jcx) * 1.5, -sp, sp), 260 * dt);
        j.vy = U.approach(j.vy, U.clamp((ty - j.y) * 1.5, -sp, sp), 260 * dt);
        j.facing = dx >= 0 ? 1 : -1; j.anim = 'jump';
        if (j.atkCd <= 0) {
          const seq = j.phase === 1 ? ['missiles', 'dive'] : ['missiles', 'carpet', 'dive'];
          const move = seq[j.atkSeq++ % seq.length];
          if (move === 'missiles') startTele(j, 'special', { move, circles: [{ x: p.x + 4, y: p.y + p.h }] });
          else if (move === 'dive') startTele(j, 'melee', { move, target: { x: p.x + 4, y: p.y + p.h - 10 } });
          else { const fan = []; for (let i = -2; i <= 2; i++) fan.push(lobSetup(j, U.clamp(p.x + 4 + i * 40, 20, room.w - 20), room.h - 2 * TS)); startTele(j, 'special', { move, fan, bombs: true }); }
        }
      } else if (j.state === 'tele') {
        j.vx = U.approach(j.vx, 0, 400 * dt); j.vy = U.approach(j.vy, 0, 400 * dt); j.anim = 'windup';
        if (j.tele.target && j.t < j.tele.dur * 0.6) { j.tele.target.x = p.x + 4; j.tele.target.y = p.y + p.h - 10; }
        if (j.t >= j.tele.dur) {
          const tl = j.tele; j.state = 'attack'; j.t = 0;
          if (tl.move === 'missiles') { const n = j.phase === 3 ? 5 : 3; for (let i = 0; i < n; i++) { const an = -Math.PI / 2 + (i - (n - 1) / 2) * 0.5; Wd.eb.push({ kind: 'missile', x: jcx, y: jcy, vx: Math.cos(an) * 140, vy: Math.sin(an) * 140, ang: an, spd: 140 * ramp().shot, turn: 2.3, life: 4.5, hp: 1.2, r: 3 }); } audio.sfx('missile'); j.tele = null; }
          else if (tl.move === 'dive') { const a2 = Math.atan2(tl.target.y - jcy, tl.target.x - jcx); j.vx = Math.cos(a2) * 380; j.vy = Math.sin(a2) * 380; tl.active = true; tl.zone = { x: 0, y: 0, w: room.w, h: room.h }; audio.sfx('dash'); j.anim = 'punch'; }
          else { for (const f of tl.fan) { const l = f.lob; Wd.eb.push({ kind: 'bomb', x: l.sx, y: l.sy, vx: l.vx, vy: l.vy, g: l.g, r: 3, life: 4, fuse: 0, landed: false, rad: 24 }); } audio.sfx('throw'); j.tele = null; }
        }
      } else if (j.state === 'attack') {
        const tl = j.tele;
        if (tl && tl.active) { const sb = strikeBox(j); if (sb && overlapHurt(sb)) hurtPlayer('boss', j); }
        if (tl && tl.move === 'dive') { if (j.t > 0.9 || j.hitWall || j.onGround || Math.hypot(tl.target.x - jcx, tl.target.y - jcy) < 12) { j.vx *= 0.2; j.vy = -60; if (j.onGround) { Wd.trauma = Math.min(1, Wd.trauma + 0.4); dust(jcx, j.y + j.h, 12); audio.sfx('slam'); j.stunned = true; } endAttack(j); } }
        else if (j.t > 0.3) endAttack(j);
      } else if (j.state === 'recover') {
        j.vx = U.approach(j.vx, 0, 300 * dt); j.vy = U.approach(j.vy, -40, 300 * dt);
        if (j.t > (j.stunned ? 1.1 : 0.6)) { j.state = 'move'; j.t = 0; j.stunned = false; j.atkCd = U.rand(0.8, 1.6) * (j.phase === 3 ? 0.7 : 1); }
      }
    }

    /* ---------- Cyborg John: every 30th room. Every part has its own health and explodes. ---------- */
    const CY_PARTS = {
      legs: { dx: -40, dy: -64, w: 80, h: 64, hp: 46, name: 'LEGS' },
      core: { dx: -20, dy: -132, w: 40, h: 40, hp: 60, name: 'CORE' },
      head: { dx: -22, dy: -186, w: 44, h: 36, hp: 40, name: 'HEAD' },
      cannon: { dx: -100, dy: -130, w: 56, h: 24, hp: 34, name: 'ARM CANNON' },
      pod: { dx: 28, dy: -176, w: 42, h: 30, hp: 34, name: 'MISSILE POD' }
    };
    function spawnCyborg() {
      const room = Wd.room, fy = room.h - 2 * TS;
      const n = R.room, m = (1 + Math.max(0, n / 30 - 1) * 0.7) * ramp().hp / (1 + (n - 1) * 0.05) * (1 + (n - 1) * 0.02);
      const c = mkJohn('cyborg', room.w - 9 * TS, fy);
      c.nohit = true; c.static = true; c.state = 'spawn'; c.t = 0; c.parts = {}; c.cx = room.w - 9 * TS; c.fy = fy; c.rise = 0; c.busy = 0; c.lost = 0;
      c.x = c.cx - 100; c.y = fy - 186; c.w = 170; c.h = 186;
      Wd.johns.push(c);
      for (const k of Object.keys(CY_PARTS)) {
        const P = CY_PARTS[k];
        const part = mkJohn('cpart', c.cx + P.dx + P.w / 2, fy + P.dy + P.h, { minion: true, static: true, part: k, ctrl: c });
        part.w = P.w; part.h = P.h; part.hp = part.maxHp = Math.round(P.hp * m); part.state = 'spawn'; part.cd = 1.5 + Math.random() * 2;
        c.parts[k] = part; Wd.johns.push(part);
      }
      Wd.boss = c; Wd.trauma = 1; audio.sfx('bigBoom');
    }
    function cyArmored(c) { return !c.parts.cannon.dead || !c.parts.pod.dead; }
    function cyAlive(c) { return Object.values(c.parts).filter(q => !q.dead); }
    function cyborgUpdate(c, dt) {
      const p = Wd.player, room = Wd.room;
      c.t += dt; c.life += dt;
      const sf = (Wd.slowT > 0 ? 0.32 : 1) * (sk('timelord') ? 0.85 : 1) * R.diff.speed;
      if (c.state === 'spawn') {
        c.rise = Math.min(1, c.t / 2.2);
        if (Math.random() < 0.5) dust(c.cx + U.rand(-60, 60), c.fy, 2);
        Wd.trauma = Math.max(Wd.trauma, 0.3);
        if (c.t > 2.2) { c.state = 'move'; c.t = 0; for (const q of Object.values(c.parts)) { q.state = 'move'; } audio.sfx('servo'); }
      }
      if (c.state === 'dying') {
        if (Math.random() < 0.3) { const x = c.cx + U.rand(-80, 60), y = c.fy - U.rand(10, 180); smoke(x, y, 1); audio.sfx('boom'); Wd.trauma = Math.min(1, Wd.trauma + 0.2); }
        if (c.t > 2.4) cyborgDie(c);
        return;
      }
      // sway and keep the parts attached
      const bob = c.state === 'spawn' ? (1 - c.rise) * 200 : Math.round(Math.sin(c.life * 1.6) * 2);
      c.bob = bob;
      const sway = c.state === 'spawn' ? 0 : Math.sin(c.life * 0.35) * 18;
      c.cxNow = c.cx + sway;
      for (const k of Object.keys(c.parts)) { const q = c.parts[k], P = CY_PARTS[k]; q.x = c.cxNow + P.dx; q.y = c.fy + P.dy + (k === 'legs' ? 0 : bob); if (q.flash > 0) q.flash -= dt; }
      c.x = c.cxNow - 100; c.y = c.fy - 186 + bob;
      c.hull = { x: c.cxNow - 50, y: c.fy - 150 + bob, w: 100, h: 90 };
      // the giant works as a wall: Will can't walk through him
      const wall = c.cxNow - 52;
      if (p.x + p.w > wall && p.y + p.h > c.fy - 150) { p.x = wall - p.w; if (p.vx > 0) p.vx = 0; }
      if (c.state !== 'move') return;
      const alive = cyAlive(c);
      const rage = 1 + 0.28 * c.lost;
      for (const q of alive) {
        if (q.atk) { cyPartAttack(c, q, dt * sf); continue; }
        q.cd -= dt * sf * rage;
        if (q.cd <= 0 && c.busy < (c.lost >= 3 ? 3 : 2)) cyStart(c, q);
      }
    }
    function cyStart(c, q) {
      const p = Wd.player;
      c.busy++;
      const dur = { head: 1.15, cannon: 0.85, pod: 0.95, core: 1.0, legs: 0.9 }[q.part] * Math.max(0.65, R.diff.tele) * (1 - c.lost * 0.06);
      q.atk = { t: 0, dur, phase: 'tele', ang: Math.atan2(p.y + 10 - (q.y + q.h / 2), p.x + 4 - (q.x + q.w / 2)), n: 0 };
      audio.sfx(q.part === 'head' ? 'charge' : q.part === 'legs' ? 'tele-special' : 'tele-ranged');
    }
    function cyEye(q) { return { x: q.x + 10, y: q.y + 15 }; }
    function cyMuzzle(q) { return { x: q.x + 2, y: q.y + 12 }; }
    function cyPartAttack(c, q, dt) {
      const p = Wd.player, A = q.atk, pcx = p.x + 4, pcy = p.y + 10;
      A.t += dt;
      const shot = ramp().shot;
      if (A.phase === 'tele') {
        if (q.part === 'head') { const e = cyEye(q); if (A.t < A.dur * 0.7) A.ang = Math.atan2(pcy - e.y, pcx - e.x); }
        if (q.part === 'cannon') { const e = cyMuzzle(q); A.ang = Math.atan2(pcy - e.y, pcx - e.x); }
        if (A.t >= A.dur) {
          A.phase = 'fire'; A.t = 0;
          if (q.part === 'head') { audio.sfx('beam'); A.beamT = 0; }
          if (q.part === 'pod') { const n = 3 + Math.min(2, c.lost); for (let i = 0; i < n; i++) { const an = -Math.PI / 2 - 0.4 + i * 0.8 / Math.max(1, n - 1); Wd.eb.push({ kind: 'missile', x: q.x + q.w / 2, y: q.y + 4, vx: Math.cos(an) * 150, vy: Math.sin(an) * 150, ang: an, spd: 150 * shot, turn: 2.1, life: 5, hp: 1.5, r: 3 }); } audio.sfx('missile'); }
          if (q.part === 'core') { const n = 16 + c.lost * 2, gap = Math.atan2(pcy - (q.y + 20), pcx - (q.x + 20)) + U.rand(-0.6, 0.6); for (let i = 0; i < n; i++) { const an = gap + 0.35 + i * (6.283 - 0.7) / n; Wd.eb.push({ kind: 'bullet', x: q.x + 20, y: q.y + 20, vx: Math.cos(an) * 120 * shot, vy: Math.sin(an) * 120 * shot, r: 3, life: 3.2, color: '#ff3df2' }); } audio.sfx('zap'); }
          if (q.part === 'legs') { cyStomp(c, q); }
        }
        return;
      }
      // firing
      if (q.part === 'head') {
        const e = cyEye(q);
        const target = Math.atan2(pcy - e.y, pcx - e.x);
        let da = target - A.ang; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283;
        A.ang += U.clamp(da, -0.55 * dt, 0.55 * dt);
        const end = rayEnd(e.x, e.y, A.ang, 700);
        A.end = end;
        if (segHurt(e.x, e.y, end.x, end.y, 4)) hurtPlayer('beam');
        if (Math.random() < 0.6) sparks(end.x, end.y, '#ff6a72', 2);
        if (A.t > 0.75) cyDone(c, q);
      } else if (q.part === 'cannon') {
        if (A.t > A.n * 0.13 && A.n < 3 + Math.min(2, c.lost)) {
          const e = cyMuzzle(q), an = Math.atan2(pcy - e.y, pcx - e.x) + U.rand(-0.06, 0.06);
          Wd.eb.push({ kind: 'bullet', x: e.x, y: e.y, vx: Math.cos(an) * 300 * shot, vy: Math.sin(an) * 300 * shot, r: 3, life: 2, color: '#ff8a2a', shell: true });
          flash(e.x, e.y, '#ff8a2a'); audio.sfx('gun'); A.n++;
        }
        if (A.t > 0.8) cyDone(c, q);
      } else if (q.part === 'legs') {
        if (c.lost >= 2 && !A.second && A.t > 0.45) { A.second = true; cyStomp(c, q); }
        if (A.t > 0.7) cyDone(c, q);
      } else if (A.t > 0.4) cyDone(c, q);
    }
    function cyStomp(c, q) {
      Wd.trauma = Math.min(1, Wd.trauma + 0.6); audio.sfx('slam'); dust(c.cxNow - 30, c.fy, 18);
      Wd.eb.push({ kind: 'wave', x: c.cxNow - 56, y: c.fy - 8, vx: -230 * ramp().shot, vy: 0, w: 12, h: 16, life: 3 });
    }
    function cyDone(c, q) { q.atk = null; c.busy = Math.max(0, c.busy - 1); q.cd = U.rand(1.6, 3.2); }
    function segHurt(x1, y1, x2, y2, th) { const L = Math.hypot(x2 - x1, y2 - y1), n = Math.max(1, Math.ceil(L / 4)); for (let i = 0; i <= n; i++) { const t = i / n; if (circleHurt(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, th)) return true; } return false; }
    function cyPartDown(q) {
      const c = q.ctrl;
      if (q.atk) { q.atk = null; c.busy = Math.max(0, c.busy - 1); }
      c.lost++;
      const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
      smoke(cx, cy, 2); audio.sfx('bigBoom'); Wd.trauma = 1; Wd.hitstop = Math.max(Wd.hitstop, 0.12);
      for (let i = 0; i < 26; i++) Wd.parts.push({ kind: 'sq', x: cx, y: cy, vx: U.rand(-200, 200), vy: U.rand(-260, 40), life: U.rand(0.6, 1.2), max: 1.2, c: U.choice(['#5a5a6a', '#8a8a9a', '#ff3d4a', '#ffd23f']), s: U.randi(2, 4), g: 600 });
      addScore(2000, cx, q.y, true);
      Wd.banner = { text: CY_PARTS[q.part].name + ' DOWN!', sub: cyAlive(c).length ? cyAlive(c).length + ' PARTS LEFT' : 'HE IS GOING TO BLOW', t: 0, dur: 1.4, color: '#ff8a2a' };
      for (let i = 0; i < 6; i++) Wd.pickups.push(mkPickup(i < 3 ? 'orb' : 'token', cx, cy));
      if (!cyAlive(c).length) { c.state = 'dying'; c.t = 0; audio.sfx('siren'); }
    }
    function cyborgDie(c) {
      c.dead = true;
      const cx = c.cxNow || c.cx, cy = c.fy - 90;
      for (let i = 0; i < 4; i++) smoke(cx + U.rand(-50, 50), cy + U.rand(-60, 60), 3);
      audio.sfx('bigBoom'); Wd.trauma = 1; Wd.hitstop = 0.4; Wd.redFlash = 0.3;
      ARC.unlock('j_cyborg'); ARC.unlock('j_bigjohn');
      Wd.boss = null;
      Wd.banner = { text: 'CYBORG JOHN SCRAPPED!', sub: '+25000', t: 0, dur: 2.6, color: '#ffd23f' };
      Wd.pickups.push(mkPickup('weapon', cx - 20, cy, { weapon: U.choice(JW.BY_RARITY[5]) }));
      Wd.pickups.push(mkPickup('weapon', cx + 20, cy, { weapon: JW.rollWeapon(R.room, 40) }));
      Wd.pickups.push(mkPickup('medkit', cx, cy));
      audio.music('johns', 0.4);
      countDefeat('cyborg', cx, cy - 40, null, c);
    }
    function bossUpdate(j, dt) {
      if (j.slamAir) {
        if (j.onGround && j.t > 0.15) {
          j.slams--;
          shockwave(j);
          if (j.slams > 0) { j.vy = -300; j.t = 0; } else { j.slamAir = false; endAttack(j); }
        }
        return;
      }
      if (j.tele && j.tele.move === 'charge') {
        if (j.hitWall || j.t > 2.5) { j.vx = 0; j.stunned = true; Wd.trauma = Math.min(1, Wd.trauma + 0.5); audio.sfx('slam'); dust(j.x + j.w / 2, j.y + j.h, 14); endAttack(j); }
        return;
      }
      if (j.t > 0.4) endAttack(j);
    }
    function shockwave(j) {
      const fy = j.y + j.h;
      Wd.trauma = Math.min(1, Wd.trauma + 0.6);
      audio.sfx('slam');
      dust(j.x + j.w / 2, fy, 20);
      for (const s of [-1, 1]) Wd.eb.push({ kind: 'wave', x: j.x + j.w / 2 + s * 14, y: fy - 7, vx: s * 210, vy: 0, w: 10, h: 14, life: 1.1 });
    }

    /* ---------- Damage to Johns ---------- */
    function damageJohn(j, dmg, src) {
      if (j.dead || j.state === 'spawn' || j.nohit) return false;
      if (j.demo) return false;
      if (j.type === 'cpart' && j.ctrl.state !== 'move') return false;
      // Shield John blocks shots that hit his front
      if (j.type === 'shield' && src.dir && src.type !== 'chain' && src.type !== 'wave' && Math.sign(src.dir) === -j.facing && j.state !== 'attack') {
        sparks(src.x, src.y, '#ffffff', 4); audio.sfx('block'); addNum(j.x + j.w / 2, j.y - 4, 'BLOCK', '#c8c8d8'); return 'block';
      }
      const p = Wd.player;
      let m = 1 + 0.1 * sk('carbo');
      if (sk('negsplit')) m *= 1 + 0.025 * R.room * sk('negsplit');
      if (p.buffs.rage > 0) m *= 1.6;
      if (sk('frenzy') && p.hp * 2 <= p.maxHp) m *= 1 + 0.4 * sk('frenzy');
      let crit = Math.random() < Math.min(0.6, 0.08 * sk('crit'));
      if (crit) m *= 2;
      if (j.stunned) m *= 1.5;
      let note = null;
      if (j.d.cloak && j.revealT <= 0 && j.state === 'move') { m *= 0.5; }
      if (j.d.cloak) j.revealT = 1.2;
      if (j.type === 'cpart' && j.part === 'core' && cyArmored(j.ctrl)) { m *= 0.35; note = 'ARMORED'; }
      const amt = dmg * m;
      j.hp -= amt;
      j.flash = 0.08;
      if (!j.d.heavy) j.vx += (src.dir || 0) * (30 + (src.knock || 0));
      if (src.slow) { const was = j.frizzT > 0; j.frizzT = 2.2; if (!was) checkFrizz(); }
      if (src.freeze && !j.d.boss && !j.d.heavy) { if (j.frozenT <= 0) sparkle(j.x + j.w / 2, j.y + j.h / 2, '#9ae8ff', 6); j.frozenT = Math.max(j.frozenT, src.freeze); }
      else if (src.freeze) j.frizzT = 2;
      if (src.burn) { j.burnT = src.burn; j.burnDps = 0.7 + 0.15 * R.room / 10; j.burnKey = src.wkey; }
      if (note && Math.random() < 0.3) addNum(j.x + j.w / 2, j.y - 10, note, '#9a9aa8');
      addNum(j.x + j.w / 2 + U.rand(-3, 3), j.y - 2, (amt < 1 ? amt.toFixed(1) : Math.round(amt)) + (crit ? '!' : ''), crit ? '#ffd23f' : '#ffffff');
      audio.sfx(crit ? 'crit' : 'hit');
      if (j.type === 'teleport' && j.state === 'move' && Math.random() < 0.3 && j.hp > 0) startBlink(j);
      if (j.hp <= 0) killJohn(j, src.wkey);
      return true;
    }
    // area damage, used by rockets, grenades, mines, Pop Goes John and the Air Horn
    function explode(x, y, r, dmg, color, wkey, opts) {
      opts = opts || {};
      audio.sfx(r > 40 ? 'bigBoom' : 'boom');
      Wd.fx.push({ kind: 'ring', x, y, r: r * 0.3, t: 0.3, c: color || '#ffd23f' });
      Wd.fx.push({ kind: 'blast', x, y, r, t: 0.22, max: 0.22, c: color || '#ffd23f' });
      for (let i = 0; i < 10 + r / 3; i++) { const a = Math.random() * 6.28, sp = U.rand(30, 160); Wd.parts.push({ kind: i % 3 ? 'sq' : 'smoke', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: U.rand(0.3, 0.6), max: 0.6, c: i % 2 ? (color || '#ffd23f') : '#ff8a2a', s: i % 3 ? 2 : 4, g: 300, drag: 0.92 }); }
      Wd.trauma = Math.min(1, Wd.trauma + Math.min(0.5, r / 120));
      for (const j of Wd.johns) {
        if (!hittable(j) || j === opts.skip) continue;
        const cx = U.clamp(x, j.x, j.x + j.w), cy = U.clamp(y, j.y, j.y + j.h);
        if ((cx - x) ** 2 + (cy - y) ** 2 < r * r) damageJohn(j, dmg, { wkey, dir: Math.sign(j.x + j.w / 2 - x) || 1, type: 'wave', knock: 60, slow: opts.slow, burn: opts.burn });
      }
      if (Wd.dummy && !Wd.dummy.dead && Math.hypot(Wd.dummy.x + 5 - x, Wd.dummy.y + 10 - y) < r + 6) hitDummy(dmg);
    }
    function checkFrizz() { let n = 0; for (const j of Wd.johns) if (!j.dead && j.frizzT > 0) n++; if (n >= 5) ARC.unlock('j_frizz'); }
    function killJohn(j, wkey) {
      j.dead = true;
      const cx = j.x + j.w / 2, cy = j.y + j.h / 2;
      if (j.type === 'cpart') { cyPartDown(j); return; }
      const big = j.d.boss;
      smoke(cx, cy, big ? 3 : 1);
      Wd.hitstop = Math.max(Wd.hitstop, big ? 0.35 : 0.055);
      Wd.trauma = Math.min(1, Wd.trauma + (big ? 0.9 : 0.18));
      audio.sfx('poof');
      if (Wd.phase === 'tutorial') return;
      onKillEffects(j, wkey);
      if (j.minion) { drops(j, 0, [0, 0]); return; }
      if (j.type === 'hydra') {
        Wd.groups[j.id] = 2; Wd.boss = null;
        for (const s2 of [-1, 1]) { const m = mkJohn('hydrakid', cx + s2 * 12, j.y + j.h, { group: j.id }); m.state = 'move'; m.vy = -260; m.vx = s2 * 120; Wd.johns.push(m); }
        Wd.banner = { text: 'HE SPLIT!', sub: 'CUT DOWN EVERY SPROUT', t: 0, dur: 1.6, color: '#ff6ab0' };
        addScore(2000, cx, j.y, true);
        return;
      }
      if (j.group) {
        Wd.groups[j.group]--;
        addScore(j.type === 'hydrakid' ? 500 : 100, cx, j.y);
        drops(j, 0, [1, 2]);
        if (j.type === 'hydrakid') for (const s2 of [-1, 1]) { Wd.groups[j.group]++; const m = mkJohn('mini', cx + s2 * 6, j.y + j.h, { group: j.group }); m.state = 'move'; m.vy = -200; m.vx = s2 * 90; Wd.johns.push(m); }
        if (Wd.groups[j.group] > 0) return;
        ARC.unlock('j_hydra'); ARC.unlock('j_bigjohn');
        Wd.banner = { text: 'HYDRA JOHN DOWN!', sub: '+5000', t: 0, dur: 2, color: '#ffd23f' };
        for (let i = 0; i < 3; i++) Wd.pickups.push(mkPickup('weapon', cx + (i - 1) * 20, j.y, { weapon: JW.rollWeapon(R.room, 12 + i * 8) }));
        audio.music('johns', 0.4);
        countDefeat('hydra', cx, j.y, wkey, j);
        return;
      }
      if (j.type === 'splitter') {
        Wd.splits[j.id] = 2;
        for (const s of [-1, 1]) { const m = mkJohn('mini', cx + s * 8, j.y + j.h, { parent: j.id }); m.state = 'move'; m.vy = -200; m.vx = s * 90; m.elite = j.elite; Wd.johns.push(m); }
        addScore(100, cx, j.y);
        return;
      }
      if (j.type === 'mini' && j.parent) {
        Wd.splits[j.parent]--;
        addScore(100, cx, j.y);
        drops(j, 0, [0, 1]);
        if (Wd.splits[j.parent] > 0) return;
        countDefeat('splitter', cx, j.y, wkey, j);
        return;
      }
      countDefeat(j.type, cx, j.y, wkey, j);
      if (j.type === 'golden') { ARC.unlock('j_golden'); Wd.pickups.push(mkPickup('weapon', cx, j.y, { weapon: JW.rollWeapon(R.room, 25) })); sparkle(cx, cy, '#ffd23f', 30); }
      if (big) {
        ARC.unlock('j_bigjohn'); if (j.type === 'rocket') ARC.unlock('j_rocket');
        Wd.boss = null; Wd.banner = { text: JW.BOSS_NAMES[j.type] + ' DOWN!', sub: '+' + JW.JOHNS[j.type].pts, t: 0, dur: 2, color: '#ffd23f' };
        for (let i = 0; i < 3; i++) Wd.pickups.push(mkPickup('weapon', cx + (i - 1) * 20, j.y, { weapon: JW.rollWeapon(R.room, 10 + i * 8) }));
        audio.music('johns', 0.4);
      }
    }
    // skills and mythics that trigger on every defeated John
    function onKillEffects(j, wkey) {
      const p = Wd.player, cx = j.x + j.w / 2, cy = j.y + j.h / 2;
      if (sk('explode') && !j.d.boss) explode(cx, cy, 30, 2 * sk('explode'), '#ff8a2a', wkey, { skip: j });
      R.healKills++;
      if (sk('vamp') && R.healKills % Math.max(8, Math.round(25 / (1 + 0.5 * (sk('vamp') - 1)))) === 0) healPlayer(1, 'RECOVERY');
      if (sk('lifesteal') && Math.random() < 0.04 * sk('lifesteal')) healPlayer(1, 'MIRACLE');
      if (wkey === 'hairspray') { R.sprayKills++; if (R.sprayKills % 50 === 0) { p.maxHp++; healPlayer(1, '+1 MAX HIT'); } }
    }
    function healPlayer(n, label) {
      const p = Wd.player;
      if (p.hp >= p.maxHp) return;
      p.hp = Math.min(p.maxHp, p.hp + n); audio.sfx('heal'); sparkle(p.x + 4, p.y + 8, '#9cf26b', 14); addNum(p.x + 4, p.y - 8, label || '+1', '#9cf26b');
    }
    function countDefeat(type, x, y, wkey, j) {
      Wd.defeated++;
      R.killsTotal++;
      R.kills[type] = (R.kills[type] || 0) + 1;
      save.stats.johns++;
      if (wkey) R.wkills[wkey] = (R.wkills[wkey] || 0) + 1;
      if (wkey === 'spray') { js.counters.seaSalt = (js.counters.seaSalt || 0) + 1; if (js.counters.seaSalt >= 50) ARC.unlock('j_seasalt'); }
      // combo
      const p = Wd.player;
      if (p.comboT > 0) p.combo++; else p.combo = 1;
      p.comboT = 2;
      if (p.combo > R.bestCombo) R.bestCombo = p.combo;
      if (p.combo >= 8) ARC.unlock('j_combo');
      if (p.combo > 1) audio.sfx('combo', p.combo);
      const pts = type === 'splitter' ? 100 : JW.JOHNS[type].pts;
      if (sk('high')) p.highT = 1.5 + 0.7 * sk('high');
      addScore(pts * (j && j.elite ? 1.5 : 1) * p.combo, x, y, true);
      R.killTimes.push(R.time);
      while (R.killTimes.length > 7) R.killTimes.shift();
      if (R.killTimes.length === 7 && R.time - R.killTimes[0] <= 7) ARC.unlock('j_7in7');
      drops(j, type === 'golden' ? 12 : JW.JOHNS[type].boss ? 20 : 3, JW.JOHNS[type].tok, j && j.elite);
      if (Wd.defeated >= 7) openDoor();
    }
    function addScore(pts, x, y, show) {
      const v = Math.round(pts * R.diff.score);
      R.score += v;
      if (show) addNum(x, y - 10, '+' + v, '#ffd23f', true);
    }
    function drops(j, orbs, tok, elite) {
      const x = j.x + j.w / 2, y = j.y + j.h / 2;
      for (let i = 0; i < orbs; i++) Wd.pickups.push(mkPickup('orb', x, y));
      let nt = U.randi(tok[0], tok[1]) + (elite ? 2 : 0) + 2 * sk('midas');
      if (Math.random() < 0.15 * sk('luck')) nt++;
      if (sk('goldrush')) nt = Math.round(nt * (1 + 0.5 * sk('goldrush')));
      for (let i = 0; i < Math.min(nt, 40); i++) Wd.pickups.push(mkPickup('token', x, y));
      const D = R.diff;
      if (Math.random() < 0.055 * D.medkit * ramp().med) Wd.pickups.push(mkPickup('medkit', x, y));
      if (Math.random() < 0.02) Wd.pickups.push(mkPickup(U.choice(['shield', 'shoes', 'magnet']), x, y));
      if (R.room >= 2 && Math.random() < 0.03 * (1 + 0.3 * sk('scout')) * (elite ? 2 : 1)) Wd.pickups.push(mkPickup('power', x, y, { power: U.weighted([['rage', 14], ['haste', 14], ['multi', 12], ['infinite', 12], ['buddy', 9], ['ghost', 7], ['freeze', 6], ['nuke', 5]]) }));
      if (Math.random() < (elite ? 0.18 : 0.05)) Wd.pickups.push(mkPickup('weapon', x, y, { weapon: JW.rollWeapon(R.room, elite ? 8 : 0) }));
    }
    function openDoor() {
      const d = Wd.room.door;
      if (d.open) return;
      d.open = true; d.t = 0;
      Wd.phase = 'cleared';
      audio.sfx('fanfare');
      Wd.banner = { text: 'EXIT OPEN!', sub: 'ALL 7 JOHNS DOWN', t: 0, dur: 2, color: '#9cf26b' };
      for (let i = 0; i < 10; i++) Wd.pickups.push(mkPickup(i < 6 ? 'orb' : 'token', d.x + 10, d.y + 4));
      sparkle(d.x + 10, d.y + 15, '#9cf26b', 26);
      // kill leftover boss minions
      for (const j of Wd.johns) if (!j.dead && j.minion) { j.dead = true; smoke(j.x + 3, j.y + 7, 1); }
      Wd.clearT = Wd.roomT;
    }

    /* ======================= Pickups ======================= */
    function mkPickup(kind, x, y, extra) {
      return Object.assign({ kind, x, y, vx: U.rand(-60, 60), vy: U.rand(-200, -110), t: 0, w: kind === 'weapon' ? 12 : 6, h: kind === 'weapon' ? 7 : 6, life: kind === 'power' ? 14 : 0 }, extra || {});
    }
    function updatePickups(dt) {
      const p = Wd.player, pcx = p.x + 4, pcy = p.y + 10;
      const reach = 14 + 16 * sk('range');
      for (const it of Wd.pickups) {
        it.t += dt;
        if (it.life && it.t > it.life) { it.gone = true; continue; }
        const attract = it.kind !== 'weapon' && it.kind !== 'power' && it.t > 0.35 && (p.magnetT > 0 || Wd.phase === 'cleared' || Math.hypot(it.x - pcx, it.y - pcy) < reach + 10);
        if (attract) {
          const a = Math.atan2(pcy - it.y, pcx - it.x), sp = p.magnetT > 0 || Wd.phase === 'cleared' ? 320 : 220;
          it.vx = U.approach(it.vx, Math.cos(a) * sp, 1400 * dt); it.vy = U.approach(it.vy, Math.sin(a) * sp, 1400 * dt);
          it.x += it.vx * dt; it.y += it.vy * dt;
        } else {
          it.vy = Math.min(it.vy + 700 * dt, 300);
          it.x += it.vx * dt;
          if (solidPx(it.x, it.y)) { it.x -= it.vx * dt; it.vx *= -0.5; }
          it.y += it.vy * dt;
          if (it.vy > 0 && (solidPx(it.x, it.y + 3) || oneWayPx(it.x, it.y + 3))) { it.y = Math.floor((it.y + 3) / TS) * TS - 3; it.vy = Math.abs(it.vy) > 60 ? -it.vy * 0.35 : 0; it.vx *= 0.7; }
          if (it.y > Wd.room.h) { it.y = p.y; it.x = pcx; it.vy = -100; }
        }
        if (it.kind === 'weapon') continue;
        if (it.t > 0.25 && Math.abs(it.x - pcx) < 9 && Math.abs(it.y - pcy) < 13) collect(it);
      }
      Wd.pickups = Wd.pickups.filter(i => !i.gone);
    }
    function collect(it) {
      const p = Wd.player;
      switch (it.kind) {
        case 'orb': addScore(25, it.x, it.y); audio.sfx('coin'); break;
        case 'token': R.tokens++; audio.sfx('coin'); if (sk('midas')) { R.midasTok++; if (R.midasTok % Math.max(40, Math.round(120 / sk('midas'))) === 0) healPlayer(1, 'MIDAS'); } break;
        case 'power': applyPower(it.power, it.x, it.y); break;
        case 'medkit': if (p.medkits >= medMax()) return; p.medkits++; addNum(it.x, it.y - 6, 'MEDKIT', '#ff6a7a'); audio.sfx('pickup'); checkHoarder(); break;
        case 'shield': p.shield = true; addNum(it.x, it.y - 6, 'SHIELD', '#5ad8ff'); audio.sfx('pickup'); break;
        case 'shoes': p.speedT = 8; addNum(it.x, it.y - 6, 'SPEED', '#ff8a2a'); audio.sfx('pickup'); break;
        case 'magnet': p.magnetT = 10; addNum(it.x, it.y - 6, 'MAGNET', '#ff4ad8'); audio.sfx('pickup'); break;
      }
      it.gone = true;
      sparks(it.x, it.y, '#ffffff', 3);
    }
    function applyPower(k, x, y) {
      const p = Wd.player, P = JW.POWERUPS[k];
      audio.sfx('powerup'); sparkle(x, y, P.color, 18);
      Wd.banner = { text: P.name, sub: P.desc, t: 0, dur: 1.2, color: P.color };
      R.powersUsed[k] = 1;
      if (Object.keys(R.powersUsed).length >= 5) ARC.unlock('j_powers');
      if (k === 'freeze') { audio.sfx('freeze'); for (const j of Wd.johns) if (hittable(j)) { if (j.d.boss || j.d.heavy) j.frizzT = 3.5; else j.frozenT = 3.5; } Wd.fx.push({ kind: 'ring', x: p.x + 4, y: p.y + 10, r: 0, t: 0.6, c: '#9ae8ff' }); return; }
      if (k === 'nuke') { audio.sfx('bigBoom'); Wd.redFlash = 0.15; Wd.trauma = 1; for (const j of Wd.johns) if (hittable(j) && onScreen(j.x, j.y, 20)) damageJohn(j, 6 * (1 + R.room * 0.03), { dir: Math.sign(j.x - p.x) || 1, type: 'wave', knock: 120 }); return; }
      if (k === 'buddy') Wd.drones.push({ t: P.dur, a: Math.random() * 6, cd: 0, buddy: true });
      p.buffs[k] = P.dur;
    }
    function checkHoarder() {
      const p = Wd.player;
      const epic = p.weapons.filter(w => w && JW.WEAPONS[w.key].r >= 3).length;
      if (p.medkits >= 3 && epic >= 2) ARC.unlock('j_hoarder');
    }
    function interact() {
      const p = Wd.player, pcx = p.x + 4, pfy = p.y + p.h;
      // weapons on the ground
      let best = null, bd = 18;
      for (const it of Wd.pickups) if (it.kind === 'weapon') { const d = Math.hypot(it.x - pcx, it.y - (pfy - 6)); if (d < bd) { bd = d; best = it; } }
      if (best) { takeWeapon(best); return true; }
      for (const c of Wd.chests) if (!c.open && Math.abs(c.x + 7 - pcx) < 16 && Math.abs(c.y + 6 - (pfy - 6)) < 16) { openChest(c); return true; }
      for (const ped of Wd.pedestals) if (Math.abs(ped.x + 8 - pcx) < 14 && Math.abs(ped.y - pfy) < 14) { buy(ped); return true; }
      return false;
    }
    function takeWeapon(it) {
      const p = Wd.player;
      const nw = mkWeapon(it.weapon);
      if (!p.weapons[1]) { p.weapons[1] = nw; p.cur = 1; }
      else {
        const old = p.weapons[p.cur];
        p.weapons[p.cur] = nw;
        if (old && old.key !== 'pea') Wd.pickups.push(mkPickup('weapon', p.x + 4, p.y + 4, { weapon: old.key, vy: -150 }));
      }
      it.gone = true;
      p.picked = true;
      const def = JW.WEAPONS[it.weapon];
      Wd.card = { key: it.weapon, t: 0 };
      if (def.r === 5) { audio.sfx('mythic'); R.legendaries++; ARC.unlock('j_mythic'); ARC.unlock('j_legend'); sparkle(p.x + 4, p.y + 4, '#ff4fd8', 40); Wd.trauma = 0.5; }
      else if (def.r === 4) { audio.sfx('legendary'); R.legendaries++; ARC.unlock('j_legend'); sparkle(p.x + 4, p.y + 4, '#ffd23f', 24); }
      else audio.sfx('weapon');
      checkHoarder();
      Wd.pickups = Wd.pickups.filter(i => !i.gone);
    }
    function openChest(c) {
      c.open = true;
      audio.sfx('chest');
      sparkle(c.x + 7, c.y, '#ffd23f', 16);
      Wd.pickups.push(mkPickup('weapon', c.x + 7, c.y - 2, { weapon: JW.rollWeapon(R.room, 6), vy: -220, vx: 0 }));
      for (let i = 0; i < 5; i++) Wd.pickups.push(mkPickup(i < 3 ? 'orb' : 'token', c.x + 7, c.y));
      if (Math.random() < 0.3 * R.diff.medkit * ramp().med) Wd.pickups.push(mkPickup('medkit', c.x + 7, c.y));
      if (Math.random() < 0.25 * (1 + 0.3 * sk('scout'))) Wd.pickups.push(mkPickup('power', c.x + 7, c.y, { power: U.choice(Object.keys(JW.POWERUPS)) }));
    }

    /* ---------- Shop ---------- */
    const medCost = ped => ped.base + ped.bought * Math.max(3, Math.round(ped.base * 0.5));
    const rerollCost = ped => ped.base + ped.n * Math.max(2, Math.round(ped.base * 0.6));
    function buy(ped) {
      const p = Wd.player;
      if (ped.kind === 'skill') {
        if (ped.sold) return;
        const c = ped.cost;
        if (R.tokens < c) { audio.sfx('deny'); addNum(ped.x + 8, ped.y - 30, 'NEED ' + c, RED); return; }
        R.tokens -= c; ped.sold = true;
        applySkill(ped.skill);
        audio.sfx(ped.rar >= 5 ? 'mythic' : ped.rar >= 4 ? 'legendary' : 'buy'); sparkle(ped.x + 8, ped.y - 20, JW.SKILL_RARITY[ped.rar].color, 16 + ped.rar * 6);
        if (ped.rar >= 5) { ARC.unlock('j_mythskill'); Wd.trauma = 0.5; }
        Wd.card = { skill: ped.skill, t: 0 };
        Wd.shopBuys++;
        if (Wd.shopBuys >= 3) ARC.unlock('j_shopper');
      } else if (ped.kind === 'med') {
        const c = medCost(ped);
        if (ped.stock <= 0) { audio.sfx('deny'); return; }
        if (p.medkits >= medMax()) { audio.sfx('deny'); addNum(ped.x + 8, ped.y - 30, 'FULL', RED); return; }
        if (R.tokens < c) { audio.sfx('deny'); addNum(ped.x + 8, ped.y - 30, 'NEED ' + c, RED); return; }
        R.tokens -= c; ped.stock--; ped.bought++; p.medkits++; audio.sfx('buy'); checkHoarder();
      } else if (ped.kind === 'reroll') {
        const c = rerollCost(ped);
        if (R.tokens < c) { audio.sfx('deny'); addNum(ped.x + 8, ped.y - 30, 'NEED ' + c, RED); return; }
        R.tokens -= c; ped.n++;
        const taken = new Set();
        for (const q of Wd.pedestals) if (q.kind === 'skill' && !q.sold) { stockSkill(q, taken); taken.add(q.skill); }
        audio.sfx('whoosh');
        startDialog([{ text: U.choice(['Fresh stock! Fresh like my hair after a shower. Briefly.', 'Rerolled. Unlike my hair, which only rolls one way: up.', 'New stuff! Try not to drip sweat on it.']) }]);
      }
    }
    function applySkill(s) {
      const p = Wd.player;
      R.skills[s] = (R.skills[s] || 0) + 1;
      R.skillCount++;
      if (R.skillCount >= 20) ARC.unlock('j_stack');
      if (s === 'maxhp') { p.maxHp++; p.hp++; }
      if (s === 'endure') { p.maxHp += 2; p.hp = p.maxHp; }
      if (s === 'dash2') { p.dashMax = Math.min(5, p.dashMax + 1); p.dashN = p.dashMax; }
      if (s === 'pockets') for (const w of p.weapons) if (w) w.ammo = magOf(JW.WEAPONS[w.key]);
      if (s === 'bubble') p.shield = true;
      if (s === 'aegis') p.aegisT = 0;
    }

    /* ======================= Player update ======================= */
    function hurtPlayer(src, john) {
      const p = Wd.player;
      if (p.dead || Wd.phase === 'tutorial' || p.inv > 0 || p.dashT > 0 || p.buffs.ghost > 0) return;
      if (john && sk('thorns') && !john.dead) { damageJohn(john, 3 * sk('thorns'), { dir: Math.sign(john.x - p.x) || 1, type: 'wave', knock: 140 }); sparks(p.x + 4, p.y + 8, '#c8c8d8', 6); }
      if (sk('aegis') && p.aegisT <= 0) { p.aegisT = Math.max(5, 12 - 2 * (sk('aegis') - 1)); p.inv = 0.8; audio.sfx('shieldPop'); sparkle(p.x + 4, p.y + 10, '#ff4fd8', 20); addNum(p.x + 4, p.y - 6, 'HALO', '#ff4fd8'); return; }
      if (p.shield) { p.shield = false; p.inv = 0.7; audio.sfx('shieldPop'); sparkle(p.x + 4, p.y + 10, '#5ad8ff', 14); return; }
      p.hp--;
      if (sk('clock')) Wd.slowT = Math.max(Wd.slowT, Math.min(6, 1.5 * sk('clock')));
      p.inv = 1.1 + 0.3 * sk('iframes');
      p.hurtT = 0.3;
      p.vy = -170; p.vx = -p.facing * 120;
      p.combo = 0; p.comboT = 0;
      Wd.roomHit = true; R.noHitStreak = 0;
      Wd.trauma = Math.min(1, Wd.trauma + 0.55);
      Wd.hitstop = 0.08;
      Wd.redFlash = 0.25;
      audio.sfx('hurt');
      addNum(p.x + 4, p.y - 4, '-1', RED);
      if (p.hp <= 0) {
        if (sk('phoenix') && R.room - R.phoenixRoom >= 8) {
          R.phoenixRoom = R.room; p.hp = p.maxHp; p.inv = 2.5;
          Wd.banner = { text: 'PHOENIX STRIDE!', sub: 'BACK FROM THE ASHES', t: 0, dur: 2, color: '#ff8a2a' }; audio.sfx('mythic');
          explode(p.x + 4, p.y + 10, 160, 10 + R.room * 0.3, '#ff8a2a', null, { burn: 3 });
          return;
        }
        if (sk('second') > R.secondUsed) { R.secondUsed++; p.hp = 2; p.inv = 2; Wd.banner = { text: 'SECOND WIND!', sub: '', t: 0, dur: 1.6, color: '#9cf26b' }; audio.sfx('heal'); sparkle(p.x + 4, p.y + 10, '#9cf26b', 30); return; }
        die();
      }
    }
    function die() {
      const p = Wd.player;
      p.dead = true; p.deadT = 0;
      Wd.phase = 'dead';
      audio.music(null);
      audio.sfx('gameover');
      Wd.hitstop = 0.25;
    }
    function updatePlayer(dt) {
      const p = Wd.player, room = Wd.room;
      if (p.dead) { p.deadT += dt; p.vy = Math.min(p.vy + 900 * dt, 400); p.y += p.vy * dt; if (p.deadT > 2.2) endRun(); return; }
      const frozen = !!dlg || Wd.phase === 'exiting';
      const L = !frozen && input.down(G, 'left'), Rt = !frozen && input.down(G, 'right');
      const jumpP = !frozen && input.hit(G, 'jump'), jumpH = input.down(G, 'jump');
      const downH = !frozen && input.down(G, 'down');
      const mv = (Rt ? 1 : 0) - (L ? 1 : 0);
      const spdMul = (p.speedT > 0 ? 1.35 : 1) * (p.highT > 0 ? 1.25 : 1) * (1 + 0.06 * Math.min(8, sk('swift')));
      // timers
      for (const key of ['inv', 'speedT', 'magnetT', 'highT', 'shootCd', 'dashCd', 'dropT', 'hurtT', 'djT', 'comboT', 'aegisT']) if (p[key] > 0) p[key] -= dt;
      for (const key in p.buffs) if (p.buffs[key] > 0) p.buffs[key] -= dt;
      if (p.buffs.ghost > 0 && Math.random() < 0.5) Wd.parts.push({ kind: 'sq', x: p.x + U.rand(-2, 10), y: p.y + U.rand(0, 20), vx: 0, vy: -30, life: 0.4, max: 0.4, c: U.choice(['#fff6a0', '#ff4fd8', '#3df2ff']), s: 1 });
      updateCompanions(p, dt);
      if (p.comboT <= 0) p.combo = 0;
      p.recoil = Math.max(0, p.recoil - dt * 20);
      if (p.buf > 0) p.buf -= dt;
      if (p.coyote > 0) p.coyote -= dt;
      if (jumpP) p.buf = 0.12;
      // dash
      if (!frozen && input.hit(G, 'dash') && p.dashN > 0 && p.dashCd <= 0 && p.dashT <= 0) {
        p.dashT = 0.15; p.dashDir = mv || p.facing; p.dashN--; p.dashCd = 0.12; p.dashed = true;
        audio.sfx('dash'); p.vy = 0;
      }
      if (p.dashT > 0) {
        p.dashT -= dt;
        p.vx = p.dashDir * 300; p.vy = 0;
        if (Math.random() < 0.8) Wd.parts.push({ kind: 'ghost', x: p.x, y: p.y, life: 0.18, max: 0.18, facing: p.facing, anim: 'dash' });
        if (p.dashT <= 0) p.vx = p.dashDir * 130;
      } else {
        const onIce = p.onGround && p.groundTile >= 0 && room.tiles[p.groundTile] === T.ICE;
        const accel = onIce ? 260 : p.onGround ? 1500 : 1000;
        p.vx = U.approach(p.vx, mv * 112 * spdMul, accel * dt);
        let g = 980;
        if (p.vy < 0 && !jumpH) g = 2300;
        p.vy = Math.min(p.vy + g * dt, 430);
      }
      if (p.onGround) { p.coyote = 0.1; p.jumps = 1; if (p.dashCd <= 0 && p.dashT <= 0) p.dashN = p.dashMax; }
      if (p.buf > 0 && !frozen) {
        const tileUnder = tileAtFeet(p);
        if (downH && p.onGround && tileUnder === T.ONE) { p.dropT = 0.22; p.y += 3; p.buf = 0; p.onGround = false; }
        else if (p.coyote > 0) { p.vy = -318; p.coyote = 0; p.buf = 0; p.jumped = true; audio.sfx('jump'); dust(p.x + 4, p.y + p.h, 4); p.onGround = false; }
        else if (p.jumps > 0 && p.dashT <= 0) { p.vy = -290; p.jumps = 0; p.buf = 0; p.djT = 0.35; p.djumped = true; audio.sfx('djump'); ring(p.x + 4, p.y + p.h, '#ffffff'); }
      }
      if (p.onGround && p.conv) p.x += p.conv * 60 * dt;
      const wasGround = p.onGround, fallV = p.vy;
      const ox = p.x;
      moveEntity(p, dt, true);
      p.moved += Math.abs(p.x - ox);
      if (!wasGround && p.onGround && fallV > 220) { dust(p.x + 4, p.y + p.h, 5); audio.sfx('land'); }
      // spring pads
      if (p.onGround && p.groundTile >= 0 && room.tiles[p.groundTile] === T.SPRING) { p.vy = -500; p.onGround = false; p.jumps = 1; audio.sfx('spring'); dust(p.x + 4, p.y + p.h, 4); ring(p.x + 4, p.y + p.h, '#ff3d7f'); }
      // crumbling blocks under feet
      if (p.onGround && p.groundTile >= 0 && room.tiles[p.groundTile] === T.CRUMB) { const cr = room.crumbs[p.groundTile]; if (cr && cr.state === 'idle') { cr.state = 'shake'; cr.t = 0; audio.sfx('crumble'); } }
      // safe spot for pit respawns
      if (p.onGround && !p.mover && p.groundTile >= 0 && room.tiles[p.groundTile] === T.SOLID && !touchingHazard(p)) { p.safeT += dt; if (p.safeT > 0.25) { p.lastSafe.x = p.x; p.lastSafe.y = p.y; } } else p.safeT = 0;
      if (p.y > room.h + 8) {
        hurtPlayerPit();
      }
      // spikes
      if (touchingSpike(p)) hurtPlayer('spike');
      // aim
      updateAim(p, mv);
      // weapons
      if (!frozen) updateWeapons(p, dt);
      // swap / interact / medkit
      if (!frozen) {
        if ((input.hit(G, 'swapPrev') || input.hit(G, 'swapNext') || input.mouse.wheel) && p.weapons[1]) { p.cur = 1 - p.cur; p.swapped = true; audio.sfx('select'); p.shootCd = Math.max(p.shootCd, 0.12); Wd.card = { key: p.weapons[p.cur].key, t: 1.6 }; }
        if (input.hit(G, 'interact')) interact();
        if (input.hit(G, 'medkit')) {
          if (p.medkits > 0 && p.hp < p.maxHp) { p.medkits--; p.hp++; p.healed = true; audio.sfx('heal'); sparkle(p.x + 4, p.y + 8, '#ff6a7a', 14); addNum(p.x + 4, p.y - 6, '+1', '#9cf26b'); }
          else audio.sfx('deny');
        }
      }
      // watch charge
      if (p.weapons.some(w => w && w.key === 'watch')) p.watchCharge = Math.min(JW.WEAPONS.watch.cd, p.watchCharge + dt);
      // door
      const d = room.door;
      if (d.open && Wd.phase !== 'exiting' && Wd.phase !== 'dead' && overlap(p, d) && (Wd.phase === 'cleared' || Wd.phase === 'shop')) exitRoom();
      // animation
      p.animT += dt;
      if (p.hurtT > 0) p.anim = 'hurt';
      else if (p.dashT > 0) p.anim = 'dash';
      else if (!p.onGround) p.anim = p.djT > 0 ? 'djump' : p.vy < 0 ? 'jump' : 'fall';
      else if (Math.abs(p.vx) > 20) p.anim = 'run';
      else p.anim = 'idle';
    }
    function hurtPlayerPit() {
      const p = Wd.player;
      const inv = p.inv; p.inv = 0; const dash = p.dashT; p.dashT = 0;
      if (Wd.phase === 'tutorial') p.inv = inv; else hurtPlayer('pit');
      if (p.dead) return;
      p.dashT = dash > 0 ? 0 : 0;
      p.x = p.lastSafe.x; p.y = p.lastSafe.y - 2; p.vx = 0; p.vy = 0; p.inv = Math.max(p.inv, 1);
      sparkle(p.x + 4, p.y + 10, '#ffffff', 10);
      snapCam();
    }
    function updateAim(p, mv) {
      const m = input.mouse;
      const sx = p.x + 4, sy = p.y + 5;
      if (m.moved) { p.mouseSeen = 2.5; m.moved = false; }
      if (p.mouseSeen > 0) p.mouseSeen -= 1 / 60;
      let ang = null;
      if (input.padAim.active) { ang = Math.atan2(input.padAim.y, input.padAim.x); p.aimSrc = 'pad'; }
      else if (ARC.save.settings.autoAim || input.touchMode) {
        let best = null, bd = 300;
        for (const j of Wd.johns) { if (!hittable(j)) continue; const jx = j.x + j.w / 2, jy = j.y + j.h * (j.type === 'cpart' ? 0.5 : 0.4); const d = Math.hypot(jx - sx, jy - sy) - (j.type === 'cpart' ? (j.part === 'core' && cyArmored(j.ctrl) ? -60 : 160) : 0); if (d < bd && los(sx, sy, jx, jy)) { bd = d; best = { x: jx, y: jy }; } }
        if (!best && Wd.dummy && !Wd.dummy.dead) best = { x: Wd.dummy.x + 5, y: Wd.dummy.y + 8 };
        if (best) { ang = Math.atan2(best.y - sy, best.x - sx); p.aimSrc = 'auto'; }
      }
      if (ang === null && (p.mouseSeen > 0 || m.down) && m.inside) {
        const wx = m.x + Wd.cam.x, wy = m.y + Wd.cam.y;
        ang = Math.atan2(wy - sy, wx - sx); p.aimSrc = 'mouse';
      }
      if (ang === null) {
        if (mv) p.facing = mv;
        const up = input.down(G, 'up'), dn = input.down(G, 'down') && !p.onGround;
        ang = up ? (mv ? (p.facing > 0 ? -Math.PI / 4 : -3 * Math.PI / 4) : -Math.PI / 2) : dn ? Math.PI / 2 * 0.6 * p.facing + (p.facing > 0 ? 0 : Math.PI) : (p.facing > 0 ? 0 : Math.PI);
        p.aimSrc = 'face';
      } else p.facing = Math.cos(ang) >= 0 ? 1 : -1;
      let da = Math.abs(ang - p.lastAng); if (da > Math.PI) da = 2 * Math.PI - da;
      if (p.aimSrc !== 'face') p.aimTotal += da;
      p.lastAng = ang;
      p.ang = ang;
    }
    function rateMul(p) { return Math.pow(0.92, Math.min(10, sk('rate'))) / (p.buffs.haste > 0 ? 1.6 : 1) / (sk('frenzy') && p.hp * 2 <= p.maxHp ? 1 + 0.4 * sk('frenzy') : 1); }
    const reloadOf = def => def.reload * Math.pow(0.88, Math.min(8, sk('reload')));
    function updateWeapons(p, dt) {
      const w = p.weapons[p.cur];
      if (!w) return;
      const def = JW.WEAPONS[w.key];
      if (w.reloadT > 0) { if (p.buffs.infinite > 0) { w.reloadT = 0; w.ammo = magOf(def); } else { w.reloadT -= dt; if (w.reloadT <= 0) { w.ammo = magOf(def); audio.sfx('reload'); } return; } }
      const firing = input.mouse.down || input.down(G, 'shoot');
      if (def.spin) p.spin = firing ? Math.min(1, p.spin + dt * 0.8) : Math.max(0, p.spin - dt * 1.5);
      // pen clicker style bursts finish even if the trigger is let go
      if (p.burstN > 0) { p.burstT -= dt; if (p.burstT <= 0) { p.burstN--; p.burstT = 0.06; fire(p, w, def); } return; }
      if (firing && p.shootCd <= 0 && p.dashT <= 0) {
        if (w.ammo <= 0) { startReload(w, def); return; }
        fire(p, w, def);
        if (def.burst) { p.burstN = def.burst - 1; p.burstT = 0.06; }
        p.shootCd = def.rate * rateMul(p) * (def.spin ? 1 - 0.6 * p.spin : 1);
        if (w.ammo !== Infinity && !(p.buffs.infinite > 0)) { w.ammo--; if (w.ammo <= 0) startReload(w, def); }
      }
    }
    function startReload(w, def) { if (w.reloadT > 0) return; w.reloadT = reloadOf(def); audio.sfx('empty'); }
    function fire(p, w, def) {
      const ang = p.ang;
      const ox = p.x + 4 + Math.cos(ang) * 11, oy = p.y + 5 + Math.sin(ang) * 11;
      R.shots++; Wd.roomShots++;
      p.recoil = 2;
      audio.sfx(def.type === 'spray' ? 'spray' : def.type === 'chain' ? 'zap' : JW.RARITY[def.r].sfx);
      Wd.fx.push({ kind: 'muzzle', x: ox, y: oy, t: 0.05, c: def.color });
      if (def.special === 'timeslow' && p.watchCharge >= def.cd) {
        p.watchCharge = 0; Wd.slowT = 4; audio.sfx('timeSlow');
        Wd.fx.push({ kind: 'ring', x: p.x + 4, y: p.y + 10, r: 0, t: 0.5, c: '#ffd23f' });
        for (const j of Wd.johns) if (!j.dead && Math.hypot(j.x - p.x, j.y - p.y) < 95) damageJohn(j, 3, { wkey: 'watch', dir: Math.sign(j.x - p.x) });
      }
      p.shotN = (p.shotN || 0) + 1;
      if (sk('storm') && p.shotN % Math.max(3, 7 - sk('storm')) === 0) {
        for (let i = 0; i < 8; i++) { const a = ang + i * 0.785; Wd.pb.push(mkShot({ type: 'bullet', dmg: 1 + 0.4 * sk('storm'), spd: 300, life: 0.6, size: 2, color: '#ff4fd8' }, w.key, ox, oy, a)); }
      }
      if (def.special === 'rhythm' && p.shotN % 4 === 0) { audio.sfx('blip'); for (let i = 0; i < 10; i++) { const a = i * 0.628; Wd.pb.push(mkShot(Object.assign({}, def, { type: 'homing', home: 3, dmg: def.dmg * 0.8 }), w.key, p.x + 4, p.y + 8, a)); } }
      if (def.type === 'chain') { fireChain(p, def, ox, oy, ang); return; }
      if (def.type === 'rail') { fireRail(p, def, w.key, ox, oy, ang); return; }
      const extra = sk('twin') + (p.buffs.multi > 0 ? 2 : 0);
      const n = (def.count || 1) + (def.ring ? extra * 2 : extra);
      for (let i = 0; i < n; i++) {
        let a;
        if (def.ring) a = ang + i * 6.283 / n;
        else if (i >= (def.count || 1)) { const k2 = i - (def.count || 1); a = ang + (k2 % 2 ? -1 : 1) * 0.16 * (1 + (k2 >> 1)); }
        else a = ang + (Math.random() - 0.5) * 2 * (def.spread || 0);
        if (def.type === 'orbit') a = ang + i * 6.283 / n;
        Wd.pb.push(mkShot(def, w.key, ox, oy, a));
      }
    }
    function mkShot(def, wkey, ox, oy, a) {
      const vel = 1 + 0.12 * Math.min(8, sk('velocity'));
      const spd = (def.spd || 0) * vel * (def.type === 'spray' || def.type === 'flame' ? U.rand(0.7, 1.15) : 1);
      const bulletish = def.type === 'bullet' || def.type === 'bounce' || def.type === 'homing';
      const b = { type: def.type, x: ox, y: oy, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, life: def.life, max: def.life, dmg: def.dmg, pierce: (def.pierce || 0) + (bulletish ? sk('pierce') : 0), bounces: (def.bounces || 0) + (bulletish ? sk('bounce') : 0), size: def.size || 2, color: def.color, hit: new Set(), wkey, slow: def.slow, beam: def.beam, ang: a, spin: 0,
        grav: def.grav, home: def.home, split: def.split, explode: def.explode, edmg: def.edmg, cluster: def.cluster, burn: def.burn, freeze: def.freeze, knock: def.knock, spear: def.spear, t: 0 };
      if (def.type === 'grenade' || def.type === 'mine') { b.vy -= 90; b.grav = 520; }
      if (def.type === 'orbit') { b.orbA = a; b.orbR = 4; }
      return b;
    }
    function fireRail(p, def, wkey, ox, oy, ang) {
      const e = rayEnd(ox, oy, ang, def.range);
      Wd.fx.push({ kind: 'rail', x: ox, y: oy, x2: e.x, y2: e.y, t: 0.18, max: 0.18, c: def.color });
      const hitList = [];
      for (const j of Wd.johns) {
        if (!hittable(j)) continue;
        // closest point on the beam to the John's box
        const L = Math.hypot(e.x - ox, e.y - oy) || 1;
        for (let d = 0; d <= L; d += 4) { const x = ox + (e.x - ox) * d / L, y = oy + (e.y - oy) * d / L; if (rectHit(j, x, y, 3)) { hitList.push(j); break; } }
      }
      for (const j of hitList) damageJohn(j, def.dmg, { wkey, dir: Math.cos(ang) >= 0 ? 1 : -1, type: 'rail', burn: def.burn });
      if (Wd.dummy && !Wd.dummy.dead) { const L = Math.hypot(e.x - ox, e.y - oy) || 1; for (let d = 0; d <= L; d += 4) if (rectHit(Wd.dummy, ox + (e.x - ox) * d / L, oy + (e.y - oy) * d / L, 3)) { hitDummy(def.dmg); break; } }
      if (def.chains) for (const j of hitList.slice(0, 2)) { const from = { x: j.x + j.w / 2, y: j.y + j.h / 2 }; let nb = null, nd = 110; for (const o of Wd.johns) { if (!hittable(o) || hitList.includes(o)) continue; const d = Math.hypot(o.x - j.x, o.y - j.y); if (d < nd) { nd = d; nb = o; } } if (nb) { zap(from, { x: nb.x + nb.w / 2, y: nb.y + nb.h / 2 }, def.color); damageJohn(nb, def.dmg * 0.7, { wkey, type: 'chain' }); } }
      if (def.special === 'flare') for (let i = 0; i < 6; i++) { const t2 = Math.random(); Wd.parts.push({ kind: 'sq', x: ox + (e.x - ox) * t2, y: oy + (e.y - oy) * t2, vx: U.rand(-20, 20), vy: U.rand(-60, -10), life: 0.5, max: 0.5, c: '#ffd23f', s: 2 }); }
      sparks(e.x, e.y, def.color, 5);
    }
    // drones (Wingman skill, Buddy power-up, The Anchor Leg) and orbiting batons
    function updateCompanions(p, dt) {
      const want = sk('drone') + (p.weapons.some(w => w && JW.WEAPONS[w.key].special === 'drones') ? 2 : 0);
      const fixed = Wd.drones.filter(d => !d.buddy);
      while (fixed.length < want) { const d = { t: Infinity, a: Math.random() * 6, cd: 0 }; Wd.drones.push(d); fixed.push(d); }
      while (fixed.length > want) { const d = fixed.pop(); Wd.drones.splice(Wd.drones.indexOf(d), 1); }
      Wd.drones = Wd.drones.filter(d => (d.t -= dt) > 0);
      Wd.drones.forEach((d, i) => {
        d.a += dt * 2.2;
        const r = 18 + (i % 2) * 6;
        d.x = p.x + 4 + Math.cos(d.a + i * 2.1) * r; d.y = p.y + 4 + Math.sin(d.a + i * 2.1) * r * 0.5 - 6;
        d.cd -= dt;
        if (d.cd <= 0 && Wd.phase !== 'shop' && Wd.phase !== 'exiting') {
          let best = null, bd = 220;
          for (const j of Wd.johns) { if (!hittable(j)) continue; const dd = Math.hypot(j.x + j.w / 2 - d.x, j.y + j.h / 2 - d.y); if (dd < bd && los(d.x, d.y, j.x + j.w / 2, j.y + j.h / 2)) { bd = dd; best = j; } }
          if (best) { const a = Math.atan2(best.y + best.h / 2 - d.y, best.x + best.w / 2 - d.x); Wd.pb.push(mkShot({ type: 'bullet', dmg: 0.9 + R.room * 0.02, spd: 360, life: 0.8, size: 2, color: '#b48cff' }, 'drone', d.x, d.y, a)); d.cd = 0.45; }
        }
      });
      const nb = sk('batons');
      p.batonA += dt * 3.4;
      for (let i = 0; i < nb; i++) {
        const a = p.batonA + i * 6.283 / nb, bx = p.x + 4 + Math.cos(a) * 26, by = p.y + 10 + Math.sin(a) * 26;
        for (const j of Wd.johns) if (hittable(j) && rectHit(j, bx, by, 4) && !(j.batonT > 0)) { j.batonT = 0.4; damageJohn(j, 1.6 + R.room * 0.03, { wkey: 'baton', dir: Math.sign(j.x - p.x) || 1, type: 'wave' }); }
      }
      for (const j of Wd.johns) if (j.batonT > 0) j.batonT -= dt;
    }
    function fireChain(p, def, ox, oy, ang) {
      const hit = [];
      let from = { x: ox, y: oy };
      let best = null, bd = def.range;
      for (const j of Wd.johns) {
        if (!hittable(j)) continue;
        const jx = j.x + j.w / 2, jy = j.y + j.h / 2, d = Math.hypot(jx - ox, jy - oy);
        let da = Math.abs(Math.atan2(jy - oy, jx - ox) - ang); if (da > Math.PI) da = 2 * Math.PI - da;
        if (d < bd && da < 0.6 && los(ox, oy, jx, jy)) { bd = d; best = j; }
      }
      if (!best && Wd.dummy && !Wd.dummy.dead) { const d = Wd.dummy; if (Math.hypot(d.x - ox, d.y - oy) < def.range) { zap(from, { x: d.x + 5, y: d.y + 8 }, def.color); hitDummy(def.dmg); return; } }
      if (!best) { const e = rayEnd(ox, oy, ang, 70); zap(from, e, def.color); return; }
      let cur = best;
      for (let i = 0; i <= def.chains && cur; i++) {
        const to = { x: cur.x + cur.w / 2, y: cur.y + cur.h / 2 };
        zap(from, to, def.color);
        hit.push(cur);
        damageJohn(cur, def.dmg * (i === 0 ? 1 : 0.8), { wkey: def === JW.WEAPONS.tesla ? 'tesla' : 'baton', type: 'chain', dir: Math.sign(to.x - from.x) });
        from = to;
        let nb = null, nd = 95;
        for (const j of Wd.johns) { if (!hittable(j) || hit.includes(j)) continue; const d = Math.hypot(j.x + j.w / 2 - to.x, j.y + j.h / 2 - to.y); if (d < nd) { nd = d; nb = j; } }
        cur = nb;
      }
    }
    function zap(a, b, c) {
      const pts = [a];
      const n = Math.max(3, Math.floor(Math.hypot(b.x - a.x, b.y - a.y) / 10));
      for (let i = 1; i < n; i++) pts.push({ x: a.x + (b.x - a.x) * i / n + U.rand(-4, 4), y: a.y + (b.y - a.y) * i / n + U.rand(-4, 4) });
      pts.push(b);
      Wd.fx.push({ kind: 'zap', pts, t: 0.12, c });
    }
    function hitDummy(dmg) {
      const d = Wd.dummy;
      d.hp -= dmg; d.flash = 0.08;
      addNum(d.x + 5, d.y - 2, Math.round(dmg * 10) / 10, '#fff');
      audio.sfx('hit');
      if (d.hp <= 0 && !d.dead) { d.dead = true; smoke(d.x + 5, d.y + 10, 1); audio.sfx('poof'); }
    }

    /* ======================= Projectiles ======================= */
    function updateBullets(dt) {
      const p = Wd.player;
      for (const b of Wd.pb) {
        b.life -= dt; b.t += dt;
        if (b.type === 'rocket') { if (b.life <= 0) { rocketBoom(b); continue; } if (Math.random() < 0.7) Wd.parts.push({ kind: 'smoke', x: b.x, y: b.y, vx: -b.vx * 0.1, vy: -b.vy * 0.1, life: 0.25, max: 0.25, c: '#c8c8d0', s: 2 }); }
        if (b.grav) b.vy += b.grav * dt;
        if (b.home) {
          let best = null, bd = 220;
          for (const j of Wd.johns) { if (!hittable(j) || b.hit.has(j.id)) continue; const d = Math.hypot(j.x + j.w / 2 - b.x, j.y + j.h / 2 - b.y); if (d < bd) { bd = d; best = j; } }
          if (best) { const want = Math.atan2(best.y + best.h / 2 - b.y, best.x + best.w / 2 - b.x), cur = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy); let da = want - cur; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283; const na = cur + U.clamp(da, -b.home * dt, b.home * dt); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
        }
        if (b.split && b.t >= b.split.t && !b.didSplit) {
          b.didSplit = true; b.life = 0;
          const a0 = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy);
          for (let i = 0; i < b.split.n; i++) { const a = a0 + (i - (b.split.n - 1) / 2) * b.split.arc / Math.max(1, b.split.n - 1); const c = Object.assign({}, b, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, split: null, hit: new Set(b.hit), life: b.max * 0.7, t: 0, dmg: b.dmg * 0.75 }); Wd.pb.push(c); }
          continue;
        }
        if (b.type === 'orbit') {
          const p2 = Wd.player; b.orbA += dt * 5; b.orbR = Math.min(30, b.orbR + dt * 90);
          b.x = p2.x + 4 + Math.cos(b.orbA) * b.orbR; b.y = p2.y + 10 + Math.sin(b.orbA) * b.orbR;
          if (Math.floor(b.t / 0.35) !== Math.floor((b.t - dt) / 0.35)) b.hit.clear();
          hitJohnsWith(b); continue;
        }
        if (b.type === 'saw' && Math.floor(b.t / 0.3) !== Math.floor((b.t - dt) / 0.3)) b.hit.clear();
        if (b.type === 'hole') {
          b.vx *= 0.985; b.vy *= 0.985; b.spin += dt * 8;
          for (const j of Wd.johns) { if (!hittable(j) || j.d.heavy) continue; const dx = b.x - (j.x + j.w / 2), dy = b.y - (j.y + j.h / 2), d = Math.hypot(dx, dy); if (d < 80 && d > 2) { j.x += dx / d * 70 * dt; if (j.fly) j.y += dy / d * 50 * dt; } if (d < 22 && Math.floor(b.t / 0.25) !== Math.floor((b.t - dt) / 0.25)) damageJohn(j, b.dmg * 0.5, { wkey: b.wkey, type: 'wave' }); }
          if (Math.random() < 0.5) Wd.parts.push({ kind: 'sq', x: b.x + U.rand(-30, 30), y: b.y + U.rand(-30, 30), vx: 0, vy: 0, life: 0.3, max: 0.3, c: '#b48cff', s: 1, pull: b });
          if (b.life <= 0) explode(b.x, b.y, b.explode, b.edmg, '#b48cff', b.wkey);
          b.x += b.vx * dt; b.y += b.vy * dt; continue;
        }
        if (b.type === 'mine') {
          if (b.stuck) { b.vx = 0; b.vy = 0; if (b.t > 0.4) for (const j of Wd.johns) if (hittable(j) && rectHit(j, b.x, b.y, b.explode * 0.55)) { b.life = 0; break; } if (b.life <= 0) explode(b.x, b.y, b.explode, b.edmg, '#ff3d4a', b.wkey); continue; }
          const nx2 = b.x + b.vx * dt, ny2 = b.y + b.vy * dt;
          if (solidPx(nx2, ny2) || (b.vy > 0 && oneWayPx(nx2, ny2))) { b.stuck = true; b.life = Math.max(b.life, 6); continue; }
          b.x = nx2; b.y = ny2; continue;
        }
        if (b.type === 'grenade') {
          const nx2 = b.x + b.vx * dt, ny2 = b.y + b.vy * dt;
          if (solidPx(nx2, ny2)) { if (solidPx(nx2, b.y)) b.vx = -b.vx * 0.5; else { b.vy = -b.vy * 0.45; b.vx *= 0.7; } }
          else { b.x = nx2; b.y = ny2; }
          let boom = b.life <= 0;
          for (const j of Wd.johns) if (hittable(j) && rectHit(j, b.x, b.y, b.size)) { boom = true; break; }
          if (Wd.dummy && !Wd.dummy.dead && rectHit(Wd.dummy, b.x, b.y, b.size)) boom = true;
          if (boom) { b.life = 0; explode(b.x, b.y, b.explode, b.edmg, b.color, b.wkey, { slow: b.slow }); }
          continue;
        }
        if (b.type === 'boomer') {
          b.spin += dt * 20;
          if (b.life < b.max * 0.55) { const a = Math.atan2(p.y + 10 - b.y, p.x + 4 - b.x); b.vx = U.approach(b.vx, Math.cos(a) * 340, 1400 * dt); b.vy = U.approach(b.vy, Math.sin(a) * 340, 1400 * dt); if (Math.hypot(p.x + 4 - b.x, p.y + 10 - b.y) < 10) b.life = 0; }
        }
        if (b.type === 'spray' || b.type === 'flame') { b.vx *= 0.94; b.vy *= 0.94; }
        if (b.type === 'bounce' && b.color === '#ff4ad8') b.spin += dt * 25;
        const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt;
        if (b.type !== 'boomer' && b.type !== 'wave' && solidPx(nx, ny)) {
          if (b.type === 'rocket') { b.life = 0; rocketBoom(b); continue; }
          if (b.bounces > 0) {
            if (solidPx(nx, b.y)) b.vx = -b.vx; else b.vy = -b.vy;
            b.bounces--; sparks(b.x, b.y, b.color, 2);
            continue;
          }
          b.life = 0; sparks(b.x, b.y, b.color, 3); continue;
        }
        if (b.type === 'wave' && solidPx(nx, ny)) { b.life = Math.min(b.life, 0.05); }
        b.x = nx; b.y = ny;
        const r = b.type === 'wave' ? 10 : b.size + 1;
        // tutorial dummy
        if (Wd.dummy && !Wd.dummy.dead && rectHit(Wd.dummy, b.x, b.y, r) && !b.hit.has('d')) { b.hit.add('d'); hitDummy(b.dmg); if (b.pierce <= 0) b.life = 0; else b.pierce--; }
        hitJohnsWith(b);
      }
      Wd.pb = Wd.pb.filter(b => b.life > 0);
      // enemy projectiles
      const sf = (Wd.slowT > 0 ? 0.32 : 1) * (sk('timelord') ? 0.85 : 1);
      for (const e of Wd.eb) {
        const d = dt * sf;
        e.life -= d;
        if (e.kind === 'balloon') {
          e.vy += e.g * d;
          e.x += e.vx * d; e.y += e.vy * d;
          if (solidPx(e.x, e.y + 2) || oneWayPx(e.x, e.y + 2) && e.vy > 0 || e.y > Wd.room.h) { splash(e); e.life = 0; continue; }
          if (circleHurt(e.x, e.y, 4)) { hurtPlayer('balloon'); splash(e); e.life = 0; }
        } else if (e.kind === 'bullet') {
          e.x += e.vx * d; e.y += e.vy * d;
          if (solidPx(e.x, e.y)) { sparks(e.x, e.y, e.color || '#ff8a8a', 3); e.life = 0; continue; }
          if (circleHurt(e.x, e.y, e.r || 2)) { hurtPlayer('bullet'); e.life = 0; }
        } else if (e.kind === 'bomb') {
          if (!e.landed) {
            e.vy += e.g * d; e.x += e.vx * d; e.y += e.vy * d;
            if (solidPx(e.x, e.y + 3) || (oneWayPx(e.x, e.y + 3) && e.vy > 0)) { e.landed = true; e.y = Math.floor((e.y + 3) / TS) * TS - 3; e.vx = 0; e.vy = 0; e.ft = 0; audio.sfx('land'); }
            if (solidPx(e.x + Math.sign(e.vx) * 3, e.y)) e.vx = 0;
            if (e.y > Wd.room.h) e.life = 0;
          } else {
            e.ft += d;
            if (e.ft >= e.fuse) {
              e.life = 0; audio.sfx('boom'); Wd.trauma = Math.min(1, Wd.trauma + 0.25);
              Wd.fx.push({ kind: 'blast', x: e.x, y: e.y, r: e.rad, t: 0.22, max: 0.22, c: '#ff8a2a' });
              for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, sp = U.rand(40, 140); Wd.parts.push({ kind: i % 2 ? 'sq' : 'smoke', x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, life: 0.5, max: 0.5, c: i % 2 ? '#ffd23f' : '#5a5a6a', s: 3, g: 300, drag: 0.9 }); }
              if (circleHurt(e.x, e.y - 4, e.rad)) hurtPlayer('bomb');
            }
          }
        } else if (e.kind === 'beam') {
          if (e.max - e.life < 0.16 && segHurt(e.x, e.y, e.x2, e.y2, e.w)) hurtPlayer('beam');
        } else if (e.kind === 'missile') {
          const p2 = Wd.player, want = Math.atan2(p2.y + 10 - e.y, p2.x + 4 - e.x);
          let da = want - e.ang; while (da > Math.PI) da -= 6.283; while (da < -Math.PI) da += 6.283;
          e.ang += U.clamp(da, -e.turn * d, e.turn * d);
          e.spd = Math.min(e.spd + 40 * d, 230);
          e.vx = Math.cos(e.ang) * e.spd; e.vy = Math.sin(e.ang) * e.spd;
          e.x += e.vx * d; e.y += e.vy * d;
          if (Math.random() < 0.6) Wd.parts.push({ kind: 'smoke', x: e.x - e.vx * 0.02, y: e.y - e.vy * 0.02, vx: 0, vy: 0, life: 0.3, max: 0.3, c: '#c8c8d0', s: 2 });
          if (solidPx(e.x, e.y) || e.life <= 0) { e.life = 0; puff(e.x, e.y, '#ff8a2a', 6); audio.sfx('boom'); if (circleHurt(e.x, e.y, 12)) hurtPlayer('missile'); continue; }
          if (circleHurt(e.x, e.y, 3)) { hurtPlayer('missile'); e.life = 0; puff(e.x, e.y, '#ff8a2a', 6); }
        } else if (e.kind === 'wave') {
          e.x += e.vx * d;
          if (solidPx(e.x + Math.sign(e.vx) * 5, e.y)) e.life = 0;
          if (overlapHurt({ x: e.x - e.w / 2, y: e.y - e.h / 2, w: e.w, h: e.h })) hurtPlayer('wave');
          if (Math.random() < 0.5) Wd.parts.push({ kind: 'sq', x: e.x + U.rand(-4, 4), y: e.y + 6, vx: 0, vy: -U.rand(20, 60), life: 0.3, max: 0.3, c: '#c8a070', s: 2, g: 200 });
        }
      }
      Wd.eb = Wd.eb.filter(e => e.life > 0);
    }
    function hitJohnsWith(b) {
      const r = b.type === 'wave' ? 10 : b.type === 'orbit' ? 5 : b.size + 1;
      for (const j of Wd.johns) {
        if (j.dead || b.hit.has(j.id) || j.state === 'spawn' || b.life <= 0) continue;
        if (j.nohit) { if (j.hull && b.type !== 'wave' && b.type !== 'orbit' && rectHit(j.hull, b.x, b.y, 1) && !Object.values(j.parts).some(q => !q.dead && rectHit(q, b.x, b.y, r))) { sparks(b.x, b.y, '#c8c8d8', 2); if (b.type === 'rocket') rocketBoom(b); else { let nq = null, nd = 1e9; for (const q of Object.values(j.parts)) { if (q.dead) continue; const d = Math.hypot(q.x + q.w / 2 - b.x, q.y + q.h / 2 - b.y); if (d < nd) { nd = d; nq = q; } } if (nq) damageJohn(nq, b.dmg * 0.3, { wkey: b.wkey, dir: 0, type: b.type, x: b.x, y: b.y }); } b.life = 0; } continue; }
        if (rectHit(j, b.x, b.y, r)) {
          b.hit.add(j.id);
          const res = damageJohn(j, b.dmg, { wkey: b.wkey, dir: Math.sign(b.vx) || 1, slow: b.slow, type: b.type, x: b.x, y: b.y, burn: b.burn, freeze: b.freeze, knock: b.knock });
          if (res === 'block') { b.vx = -b.vx * 0.6; b.vy = -Math.abs(b.vy) - 60; b.hit.add(j.id); b.life = Math.min(b.life, 0.2); break; }
          if (b.type === 'rocket') { b.life = 0; rocketBoom(b); break; }
          if (b.pierce > 0) b.pierce--; else { b.life = 0; break; }
        }
      }
      // player shots can knock enemy missiles out of the sky
      if (b.life > 0) for (const e of Wd.eb) if (e.kind === 'missile' && e.life > 0 && Math.hypot(e.x - b.x, e.y - b.y) < b.size + 5) { e.hp -= b.dmg; sparks(e.x, e.y, '#ffd23f', 3); if (e.hp <= 0) { e.life = 0; puff(e.x, e.y, '#c8c8d8', 6); audio.sfx('boom'); addScore(50, e.x, e.y, true); } if (b.pierce > 0) b.pierce--; else { b.life = 0; break; } }
    }
    function rocketBoom(b) {
      if (b.boomed) return; b.boomed = true;
      explode(b.x, b.y, b.explode, b.edmg, b.color, b.wkey);
      if (b.cluster) for (let i = 0; i < b.cluster; i++) { const a = -Math.PI / 2 + (i - (b.cluster - 1) / 2) * 0.45; Wd.pb.push(mkShot({ type: 'grenade', dmg: 1, spd: 170, life: 0.9, size: 3, color: U.choice(['#ff4ad8', '#3df2ff', '#ffd23f', '#9cf26b']), explode: 22, edmg: b.edmg * 0.5 }, b.wkey, b.x, b.y - 4, a)); }
    }
    function splash(e) {
      audio.sfx('splash');
      for (let i = 0; i < 10; i++) Wd.parts.push({ kind: 'sq', x: e.x, y: e.y, vx: U.rand(-90, 90), vy: U.rand(-140, -30), life: 0.5, max: 0.5, c: i % 2 ? '#5ab8ff' : '#bfe6ff', s: 2, g: 500 });
      if (circleHurt(e.x, e.y - 4, 14)) hurtPlayer('splash');
    }

    /* ======================= Hazards ======================= */
    function ventState(v) { const t = (Wd.roomT + v.ph) % v.period, b = v.blast || 1, w = v.warn || 0.7; return t > v.period - b ? 'blast' : t > v.period - b - w ? 'warn' : 'idle'; }
    function railState(r) { const tot = r.on + r.off, t = (Wd.roomT + r.ph) % tot; return t < r.on ? 'on' : t > tot - r.warn ? 'warn' : 'off'; }
    function updateHazards(dt) {
      const p = Wd.player, room = Wd.room;
      for (const v of room.vents) {
        const st = ventState(v);
        if (st === 'blast') {
          if (v.last !== 'blast' && onScreen(v.x, v.y, 60)) audio.sfx(v.fire ? 'fire' : 'steam');
          if (Math.random() < 0.7) Wd.parts.push({ kind: 'smoke', x: v.x + U.rand(0, v.w), y: v.y + v.h, vx: U.rand(-10, 10), vy: U.rand(-150, -90), life: 0.45, max: 0.45, c: v.fire ? U.choice(['#ff8a2a', '#ffd23f', '#ff3d4a']) : '#e8eef4', s: 3 });
          if (overlapHurt(v)) hurtPlayer('vent');
        } else if (st === 'warn' && Math.random() < 0.2) Wd.parts.push({ kind: 'smoke', x: v.x + U.rand(0, v.w), y: v.y + v.h - 2, vx: 0, vy: -30, life: 0.3, max: 0.3, c: '#c8d0d8', s: 2 });
        v.last = st;
      }
      for (const r of room.rails) {
        const st = railState(r);
        if (st === 'on' && overlapHurt({ x: r.x1, y: r.y - 3, w: r.x2 - r.x1, h: 6 })) hurtPlayer('rail');
        if (st === 'on' && r.last !== 'on' && onScreen(r.x1, r.y, 80)) audio.sfx('zap');
        r.last = st;
      }
      for (const i of Wd.crumbTiles) {
        const c = room.crumbs[i];
        if (c.state === 'shake') { c.t += dt; if (c.t > 0.45) { c.state = 'gone'; c.t = 0; const cx = (i % room.cols) * TS, cy = Math.floor(i / room.cols) * TS; for (let k2 = 0; k2 < 6; k2++) Wd.parts.push({ kind: 'sq', x: cx + U.rand(0, 16), y: cy + U.rand(0, 16), vx: U.rand(-30, 30), vy: U.rand(-40, 20), life: 0.7, max: 0.7, c: '#9a7a5a', s: 3, g: 600 }); } }
        else if (c.state === 'gone') { c.t += dt; if (c.t > 4) { const cx = (i % room.cols) * TS, cy = Math.floor(i / room.cols) * TS; if (!overlap(p, { x: cx, y: cy, w: TS, h: TS })) { c.state = 'idle'; c.t = 0; } } }
      }
      for (const sw of room.saws) {
        const t = Wd.roomT * sw.spd + sw.ph;
        sw.x = sw.x1 + (sw.x2 - sw.x1) * (0.5 + 0.5 * Math.sin(t));
        if (circleHurt(sw.x, sw.y, sw.r - 1)) hurtPlayer('saw');
        if (onScreen(sw.x, sw.y, 0) && Math.random() < 0.05) audio.sfx('saw');
        if (Math.random() < 0.3) Wd.parts.push({ kind: 'sq', x: sw.x, y: sw.y + sw.r, vx: U.rand(-60, 60), vy: U.rand(-80, -20), life: 0.2, max: 0.2, c: '#ffd23f', s: 1, g: 400 });
      }
      for (const L of room.lights) {
        if (L.state === 'idle') { const pcx = p.x + 4; if (Math.abs(pcx - L.x) < 22 && p.y > L.y && p.y - L.y < 150) { L.state = 'shake'; L.t = 0; audio.sfx('crumble'); } }
        else if (L.state === 'shake') { L.t += dt; if (L.t > 0.55) { L.state = 'fall'; L.vy = 0; } }
        else if (L.state === 'fall') {
          L.vy = Math.min(L.vy + 900 * dt, 520); L.y += L.vy * dt;
          if (overlapHurt({ x: L.x - 7, y: L.y, w: 14, h: 10 })) hurtPlayer('light');
          if (solidPx(L.x, L.y + 10) || oneWayPx(L.x, L.y + 10) || L.y > room.h) { L.state = 'broken'; L.t = 0; audio.sfx('crash'); for (let k2 = 0; k2 < 12; k2++) Wd.parts.push({ kind: 'sq', x: L.x, y: L.y + 8, vx: U.rand(-120, 120), vy: U.rand(-160, -40), life: 0.6, max: 0.6, c: k2 % 2 ? '#fff6c0' : '#9a9aa8', s: 1, g: 600 }); }
        } else if (L.state === 'broken') { L.t += dt; if (L.t > 6) { L.state = 'idle'; L.y = L.y0; } }
      }
      for (const m of room.movers) {
        const t = Wd.roomT * m.spd + m.ph;
        const nx = m.x0 + Math.sin(t) * m.range;
        m.dx = nx - m.x; m.x = nx;
      }
    }

    /* ======================= Physics ======================= */
    function tileAt(c, r) { const room = Wd.room; if (c < 0 || c >= room.cols) return T.SOLID; if (r < 0) return T.SOLID; if (r >= room.rows) return T.E; return room.tiles[r * room.cols + c]; }
    function solidTile(c, r) { const t = tileAt(c, r); if (t === T.CRUMB) { const cr = Wd.room.crumbs[r * Wd.room.cols + c]; return !cr || cr.state !== 'gone'; } return JW.isSolid(t); }
    function solidPx(x, y) { return solidTile(Math.floor(x / TS), Math.floor(y / TS)); }
    function oneWayPx(x, y) { return tileAt(Math.floor(x / TS), Math.floor(y / TS)) === T.ONE; }
    function tileAtFeet(e) { return tileAt(Math.floor((e.x + e.w / 2) / TS), Math.floor((e.y + e.h + 1) / TS)); }
    function isOneWayUnder(e) { return tileAtFeet(e) === T.ONE; }
    function groundAhead(e, dir) { const x = dir > 0 ? e.x + e.w + 3 : e.x - 3; const y = e.y + e.h + 2; return solidPx(x, y) || oneWayPx(x, y) || Wd.room.movers.some(m => x > m.x && x < m.x + m.w && Math.abs(m.y - (e.y + e.h)) < 4); }
    function moveEntity(e, dt, isPlayer) {
      const room = Wd.room;
      if (e.mover) { e.x += e.mover.dx; }
      e.hitWall = false;
      // X axis
      e.x += e.vx * dt;
      const r0 = Math.floor(e.y / TS), r1 = Math.floor((e.y + e.h - 0.01) / TS);
      if (e.vx > 0 || e.mover || (isPlayer && e.conv)) {
        const c = Math.floor((e.x + e.w - 0.01) / TS);
        for (let r = r0; r <= r1; r++) if (solidTile(c, r)) { e.x = c * TS - e.w; e.vx = Math.min(0, e.vx); e.hitWall = true; break; }
      }
      if (e.vx < 0 || e.mover || (isPlayer && e.conv)) {
        const c = Math.floor(e.x / TS);
        for (let r = r0; r <= r1; r++) if (solidTile(c, r)) { e.x = (c + 1) * TS; e.vx = Math.max(0, e.vx); e.hitWall = true; break; }
      }
      // Y axis
      const prevBottom = e.y + e.h;
      e.y += e.vy * dt;
      e.onGround = false; e.mover = null; e.groundTile = -1; if (isPlayer) e.conv = 0;
      const c0 = Math.floor((e.x + 0.5) / TS), c1 = Math.floor((e.x + e.w - 0.5) / TS);
      if (e.vy >= 0) {
        const r = Math.floor((e.y + e.h) / TS);
        for (let c = c0; c <= c1; c++) {
          const t = tileAt(c, r);
          if (solidTile(c, r) || (t === T.ONE && prevBottom <= r * TS + 1 && !(e.dropT > 0))) {
            e.y = r * TS - e.h; e.vy = 0; e.onGround = true; e.groundTile = r * room.cols + c;
            if (isPlayer && (t === T.CONVL || t === T.CONVR)) e.conv = t === T.CONVL ? -1 : 1;
            break;
          }
        }
        if (!e.onGround && !(e.dropT > 0)) for (const m of room.movers) {
          if (e.x + e.w > m.x && e.x < m.x + m.w && prevBottom <= m.y + 1 && e.y + e.h >= m.y) { e.y = m.y - e.h; e.vy = 0; e.onGround = true; e.mover = m; break; }
        }
      } else {
        const r = Math.floor(e.y / TS);
        for (let c = c0; c <= c1; c++) if (solidTile(c, r)) { e.y = (r + 1) * TS; e.vy = 0; break; }
      }
    }
    function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
    function hurtbox() { const p = Wd.player; return { x: p.x + 1, y: p.y + 4, w: p.w - 2, h: p.h - 5 }; }
    function overlapHurt(z) { return overlap(hurtbox(), z); }
    function circleHurt(x, y, r) { const hb = hurtbox(); const cx = U.clamp(x, hb.x, hb.x + hb.w), cy = U.clamp(y, hb.y, hb.y + hb.h); return (x - cx) ** 2 + (y - cy) ** 2 < r * r; }
    function rectHit(e, x, y, r) { return x + r > e.x && x - r < e.x + e.w && y + r > e.y && y - r < e.y + e.h; }
    function touchingSpike(p) {
      const hb = hurtbox();
      const c0 = Math.floor(hb.x / TS), c1 = Math.floor((hb.x + hb.w) / TS), r0 = Math.floor(hb.y / TS), r1 = Math.floor((hb.y + hb.h) / TS);
      for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (tileAt(c, r) === T.SPIKE && overlap(hb, { x: c * TS + 1, y: r * TS + 10, w: 14, h: 6 })) return true;
      return false;
    }
    function touchingHazard(p) { return touchingSpike(p); }

    /* ======================= Camera + FX ======================= */
    function snapCam() { const p = Wd.player; Wd.cam.x = U.clamp(p.x + 4 - W / 2, 0, Math.max(0, Wd.room.w - W)); Wd.cam.y = U.clamp(p.y + 10 - H / 2, 0, Math.max(0, Wd.room.h - H)); }
    function updateCam(dt) {
      const p = Wd.player, c = Wd.cam;
      const lx = Math.cos(p.ang) * (p.aimSrc === 'face' ? 24 : 40), ly = Math.sin(p.ang) * 18;
      const tx = U.clamp(p.x + 4 + lx - W / 2, 0, Math.max(0, Wd.room.w - W));
      const ty = U.clamp(p.y + 6 + ly - H / 2, 0, Math.max(0, Wd.room.h - H));
      const k2 = 1 - Math.exp(-7 * dt);
      c.x += (tx - c.x) * k2; c.y += (ty - c.y) * k2;
      Wd.trauma = Math.max(0, Wd.trauma - dt * 1.5);
    }
    function onScreen(x, y, pad) { return x > Wd.cam.x - pad && x < Wd.cam.x + W + pad && y > Wd.cam.y - pad && y < Wd.cam.y + H + pad; }
    function addNum(x, y, text, color, big) { Wd.nums.push({ x, y, text: String(text), color, t: 0, big }); }
    function flash(x, y, c) { Wd.fx.push({ kind: 'muzzle', x, y, t: 0.06, c }); }
    function sparks(x, y, c, n) { for (let i = 0; i < n; i++) Wd.parts.push({ kind: 'sq', x, y, vx: U.rand(-90, 90), vy: U.rand(-90, 60), life: 0.25, max: 0.25, c, s: 1, g: 300 }); }
    function sparkle(x, y, c, n) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = U.rand(30, 130); Wd.parts.push({ kind: 'sq', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: U.rand(0.4, 0.8), max: 0.8, c: i % 3 ? c : '#ffffff', s: i % 4 ? 1 : 2, g: 60, drag: 0.92 }); } }
    function burst(x, y, c, n) { sparkle(x, y, c, n); }
    function dust(x, y, n) { for (let i = 0; i < n; i++) Wd.parts.push({ kind: 'smoke', x: x + U.rand(-4, 4), y: y - 1, vx: U.rand(-40, 40), vy: U.rand(-20, -5), life: 0.35, max: 0.35, c: '#d8ccb8', s: 2 }); }
    function ring(x, y, c) { Wd.fx.push({ kind: 'ring', x, y, r: 0, t: 0.25, c }); }
    function puff(x, y, c, n) { for (let i = 0; i < n; i++) Wd.parts.push({ kind: 'smoke', x: x + U.rand(-5, 5), y: y + U.rand(-6, 6), vx: U.rand(-40, 40), vy: U.rand(-50, 10), life: 0.5, max: 0.5, c, s: 3 }); }
    function smoke(x, y, scale) {
      for (let i = 0; i < 14 * scale; i++) { const a = Math.random() * 6.28, s = U.rand(20, 80) * scale; Wd.parts.push({ kind: 'smoke', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, life: U.rand(0.4, 0.8), max: 0.8, c: i % 3 ? '#e8e4f0' : '#a8a0b8', s: U.randi(3, 5) * scale, drag: 0.9 }); }
      for (let i = 0; i < 10 * scale; i++) { const a = Math.random() * 6.28, s = U.rand(60, 160); Wd.parts.push({ kind: 'sq', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, life: U.rand(0.5, 0.9), max: 0.9, c: U.choice(['#ffd23f', '#ff3d7f', '#3df2ff', '#9cf26b', '#ffffff']), s: 1, g: 400, drag: 0.97 }); }
    }
    function updateParts(dt) {
      for (const q of Wd.parts) {
        q.life -= dt;
        if (q.kind === 'ghost') continue;
        if (q.drag) { q.vx *= q.drag; q.vy *= q.drag; }
        q.vy += (q.g || 0) * dt;
        q.x += q.vx * dt; q.y += q.vy * dt;
      }
      Wd.parts = Wd.parts.filter(q => q.life > 0);
      if (Wd.parts.length > 340) Wd.parts.splice(0, Wd.parts.length - 340);
      for (const n of Wd.nums) { n.t += dt; n.y -= (n.big ? 18 : 26) * dt; }
      Wd.nums = Wd.nums.filter(n => n.t < 0.8);
      for (const f of Wd.fx) { f.t -= dt; if (f.kind === 'ring') f.r += dt * 180; }
      Wd.fx = Wd.fx.filter(f => f.t > 0);
    }

    /* ======================= Room exit / run end ======================= */
    function exitRoom() {
      Wd.phase = 'exiting'; Wd.exitT = 0;
      audio.sfx('door');
      if (Wd.room.kind === 'shop') return;
      const time = Wd.clearT || Wd.roomT;
      R.roomTimes.push(time);
      if (!Wd.roomHit) { ARC.unlock('j_7for7'); R.noHitStreak++; if (R.noHitStreak >= 5) ARC.unlock('j_untouch'); }
      if (Wd.roomShots <= 7 && Wd.roomShots > 0) ARC.unlock('j_pacifist');
      if (R.roomTimes.length === 10) { const a = R.roomTimes.slice(0, 5).reduce((s, v) => s + v, 0), b = R.roomTimes.slice(5, 10).reduce((s, v) => s + v, 0); if (b < a) ARC.unlock('j_negsplit'); }
      if (R.room === 20 && R.dk === 'state') ARC.unlock('j_state');
      if (sk('regen')) { R.regenCount++; if (R.regenCount % Math.max(1, 4 - sk('regen')) === 0 && Wd.player.hp < Wd.player.maxHp) { Wd.player.hp++; } }
    }
    function afterExit() {
      if (Wd.room.kind === 'shop') { R.shopIndex++; nextRoom(); return; }
      if (R.room % 5 === 0) loadShop(); else nextRoom();
    }
    function endRun() {
      const fav = Object.entries(R.wkills).sort((a, b) => b[1] - a[1])[0];
      const favName = fav ? JW.WEAPONS[fav[0]].name : 'PEA BLASTER';
      const list = js.highs[R.dk];
      const rank = ARC.scores.rank(list, R.score);
      S.go = { rank: R.score > 0 ? rank : -1, entry: null, initials: R.score > 0 && rank >= 0 ? new ARC.Initials() : null, fav: favName, stage: 'summary', t: 0 };
      if (js.bestRoom < R.room) js.bestRoom = R.room;
      ARC.persist(true);
      toScene('gameover');
      audio.music('over', 0.5);
    }

    /* ======================= Update ======================= */
    function update(dt) {
      S.t += dt;
      for (const e of S.embers) { e.x += e.vx * dt; e.y += e.vy * dt; e.life -= dt; if (e.life <= 0 || e.y < -4) Object.assign(e, newEmber(false)); }
      switch (S.scene) {
        case 'intro': updIntro(dt); break;
        case 'title': updTitle(dt); break;
        case 'menu': updMenu(dt); break;
        case 'diff': updDiff(dt); break;
        case 'scores': updScores(dt); break;
        case 'achs': updAchs(dt); break;
        case 'play': updPlay(dt); break;
        case 'gameover': updGameover(dt); break;
      }
    }
    function updIntro() {
      if (S.t < 0.05 && !S.swelled) { S.swelled = true; audio.sfx('synthSwell'); }
      if (S.t > 4.6 || (S.t > 0.3 && (input.anyPressed()))) { toScene('title'); S.logoLand = false; audio.music('title7', 0.5); }
    }
    function updTitle(dt) {
      S.titleT += dt;
      if (!S.logoLand && S.t > 0.45) { S.logoLand = true; S.shake = 0.7; audio.sfx('slam'); for (let i = 0; i < 26; i++) S.embers.push({ x: W / 2 + U.rand(-120, 120), y: 100, vx: U.rand(-60, 60), vy: U.rand(-60, -10), life: 1, c: '#ffd23f', s: 1 }); }
      if (S.shake > 0) S.shake -= dt * 1.6;
      S.glintT += dt;
      if (S.glintT > 3.6) { S.glintT = 0; if (S.t > 1) audio.sfx('glint'); }
      if (S.t > 0.6 && input.anyPressed()) { audio.sfx('confirm'); toScene('menu'); }
    }
    function menuItems() {
      return [
        { label: 'PLAY', id: 'play' },
        { label: 'DIFFICULTY: ' + JW.DIFFS[diffKey()].name, id: 'diff' },
        { label: js.tutorialDone ? 'REPLAY TUTORIAL' : 'TUTORIAL', id: 'tut' },
        { label: 'HIGH SCORES', id: 'scores' },
        { label: 'ACHIEVEMENTS', id: 'achs' },
        { label: 'SETTINGS', id: 'settings' },
        { label: 'BACK TO HUB', id: 'hub' }
      ];
    }
    function updMenu() {
      const items = menuItems();
      S.sel = ARC.menuNav(S.sel, items.length);
      const mm = ARC.menuMouse(items, S.sel, W / 2, 116, 13);
      S.sel = mm.sel;
      if (input.menu('back')) { audio.sfx('back'); api.exit(); return; }
      if (items[S.sel].id === 'diff' && (input.menu('left') || input.menu('right'))) { cycleDiff(input.menu('left') ? -1 : 1); }
      if (input.menu('confirm') || mm.click) {
        audio.sfx('confirm');
        const id = items[S.sel].id;
        if (id === 'play') startRun(diffKey(), !js.tutorialDone);
        else if (id === 'diff') toScene('diff');
        else if (id === 'tut') { startRun(diffKey(), true); R.tutorialReplay = js.tutorialDone; }
        else if (id === 'scores') { S.scoresDiff = diffKey(); toScene('scores'); }
        else if (id === 'achs') { S.achScroll = 0; toScene('achs'); }
        else if (id === 'settings') api.openSettings(() => {});
        else if (id === 'hub') api.exit();
      }
    }
    function cycleDiff(d) {
      let i = S.diffSel;
      do { i = (i + d + 4) % 4; } while (JW.DIFF_ORDER[i] === 'state' && !js.stateUnlocked);
      S.diffSel = i; audio.sfx('select');
    }
    function updDiff() {
      const n = 4;
      const items = JW.DIFF_ORDER.map(dk => ({ label: JW.DIFFS[dk].name, disabled: dk === 'state' && !js.stateUnlocked }));
      if (S.t < 0.02) S.sel = S.diffSel;
      S.sel = ARC.menuNav(S.sel, n, items);
      const mm = ARC.menuMouse(items, S.sel, W / 2, 78, 16);
      S.sel = mm.sel;
      if (input.menu('back')) { audio.sfx('back'); toScene('menu'); S.sel = 1; return; }
      if ((input.menu('confirm') || mm.click) && !items[S.sel].disabled) { S.diffSel = S.sel; js.lastDiff = diffKey(); ARC.persist(); audio.sfx('confirm'); toScene('menu'); S.sel = 1; }
    }
    function updScores() {
      if (input.menu('left') || input.menu('right')) { let i = JW.DIFF_ORDER.indexOf(S.scoresDiff); i = (i + (input.menu('left') ? 3 : 1)) % 4; S.scoresDiff = JW.DIFF_ORDER[i]; audio.sfx('select'); }
      if (input.mouse.pressed) { const i = JW.DIFF_ORDER.indexOf(S.scoresDiff); S.scoresDiff = JW.DIFF_ORDER[(i + (input.mouse.x < W / 2 ? 3 : 1)) % 4]; audio.sfx('select'); }
      if (input.menu('back') || input.menu('confirm')) { audio.sfx('back'); toScene('menu'); S.sel = 3; }
    }
    function updAchs() {
      const list = ARC.achDefs.filter(a => a.game === G);
      if (input.menu('down')) S.achScroll = Math.min(list.length - 7, S.achScroll + 1);
      if (input.menu('up')) S.achScroll = Math.max(0, S.achScroll - 1);
      if (input.mouse.wheel) S.achScroll = U.clamp(S.achScroll + input.mouse.wheel, 0, list.length - 7);
      if (input.menu('back') || input.menu('confirm') || input.mouse.pressed) { audio.sfx('back'); toScene('menu'); S.sel = 4; }
    }
    function pauseItems() {
      const it = [{ label: 'RESUME', id: 'resume' }, { label: 'SETTINGS', id: 'settings' }];
      if (R.tutorial && js.tutorialDone) it.push({ label: 'SKIP TUTORIAL', id: 'skip' });
      else it.push({ label: 'RESTART RUN', id: 'restart' });
      it.push({ label: 'QUIT TO TITLE', id: 'quit' });
      return it;
    }
    function updPlay(dt) {
      if (S.paused) {
        const items = pauseItems();
        S.pauseSel = ARC.menuNav(S.pauseSel, items.length);
        const mm = ARC.menuMouse(items, S.pauseSel, W / 2, 96, 14);
        S.pauseSel = mm.sel;
        if (input.hit(G, 'pause') || input.menu('back')) { S.paused = false; audio.sfx('back'); audio.suspend(false); return; }
        if (input.menu('confirm') || mm.click) {
          const id = items[S.pauseSel].id;
          audio.sfx('confirm');
          if (id === 'resume') { S.paused = false; }
          else if (id === 'settings') api.openSettings(() => {});
          else if (id === 'restart') { const dk = R.dk; startRun(dk, false); }
          else if (id === 'skip') { dlg = null; finishTutorial(); }
          else if (id === 'quit') quitToTitle();
        }
        return;
      }
      if (input.hit(G, 'pause') && Wd.phase !== 'dead') { S.paused = true; S.pauseSel = 0; audio.sfx('back'); return; }
      if (Wd.fadeIn > 0) Wd.fadeIn = Math.max(0, Wd.fadeIn - dt * 2.5);
      if (Wd.redFlash > 0) Wd.redFlash -= dt;
      if (Wd.banner) { Wd.banner.t += dt; if (Wd.banner.t > Wd.banner.dur) Wd.banner = null; }
      if (Wd.card) { Wd.card.t += dt; if (Wd.card.t > 2.6) Wd.card = null; }
      if (Wd.hitstop > 0) { Wd.hitstop -= dt; return; }
      if (dlg) dlgUpdate(dt);
      if (Wd.phase === 'exiting') { Wd.exitT += dt; if (Wd.exitT > 0.55) afterExit(); return; }
      R.time += dt;
      Wd.roomT += dt;
      if (Wd.slowT > 0) Wd.slowT -= dt;
      updatePlayer(dt);
      if (!Wd || S.scene !== 'play') return;
      // spawning
      if (Wd.phase === 'fight' && Wd.queue.length) {
        Wd.spawnT -= dt;
        let maxAlive = Math.min(7, Math.round((2 + Math.floor(R.room / 2)) * (R.diff.speed > 1 ? 1.2 : 1)));
        if (Wd.boss && !Wd.boss.dead) maxAlive = Math.min(maxAlive, Wd.boss.type === 'cyborg' ? 3 : 4);
        if (Wd.spawnT <= 0 && aliveCount() < maxAlive) { spawnFromQueue(); Wd.spawnT = Wd.queue.length ? Wd.queue[0].delay : 0; }
      }
      for (const j of Wd.johns) if (!j.dead) {
        updateJohn(j, dt);
        if (j.dead || j.static) continue;
        const wsf = (Wd.slowT > 0 ? 0.32 : 1) * (sk('timelord') ? 0.85 : 1);
        if (!j.fly) j.vy = Math.min(j.vy + 980 * dt * wsf, 420);
        if (j.dropT > 0) j.dropT -= dt;
        moveEntity(j, dt * wsf * (j.frizzT > 0 ? 0.6 : 1) * (j.frozenT > 0 ? 0 : 1), false);
        if (j.y > Wd.room.h + 20) { const s = pickSpawn(Wd.room, Wd.player, 120); if (s) { j.x = s.x - j.w / 2; j.y = s.y - j.h; j.vy = 0; } }
      }
      Wd.johns = Wd.johns.filter(j => !j.dead);
      if (Wd.dummy && Wd.dummy.flash > 0) Wd.dummy.flash -= dt;
      updateBullets(dt);
      updateHazards(dt);
      updatePickups(dt);
      updateParts(dt);
      updateCam(dt);
      if (Wd.phase === 'tutorial') tutUpdate(dt);
      if (Wd.jayson) { const jy = Wd.jayson; jy.t += dt; if (jy.spraying > 0) { jy.spraying -= dt; jy.frizz = jy.spraying < 0.4 ? 2 : jy.spraying < 1.0 ? 1 : 0; if (Math.random() < 0.7) Wd.parts.push({ kind: 'smoke', x: jy.x + 6 + U.rand(-3, 3), y: jy.y - 28 + U.rand(-3, 3), vx: U.rand(-30, 30), vy: U.rand(-30, 0), life: 0.6, max: 0.6, c: '#dff4ff', s: 2 }); if (jy.spraying <= 0) { jy.anim = 'idle'; jy.frizz = 2; } } }
      // music intensity follows how many Johns are alive
      audio.setIntensity(Wd.phase === 'fight' ? Math.min(1, 0.3 + aliveCount() * 0.14) : 0.45);
    }
    function updGameover(dt) {
      const go = S.go;
      go.t += dt;
      if (go.stage === 'summary') {
        if (go.t > 0.8 && (input.menu('confirm') || input.mouse.pressed)) {
          audio.sfx('confirm');
          if (go.initials) { go.stage = 'initials'; go.t = 0; }
          else { go.stage = 'table'; go.t = 0; }
        }
      } else if (go.stage === 'initials') {
        go.initials.update(dt);
        if (go.initials.done) {
          const fav = go.fav;
          go.entryIdx = ARC.scores.insert(js.highs[R.dk], { name: go.initials.value, score: R.score, room: R.room, date: U.today(), weapon: fav });
          go.stage = 'table'; go.t = 0;
        }
      } else if (go.stage === 'table') {
        const items = ['PLAY AGAIN', 'MAIN MENU'];
        S.sel = ARC.menuNav(S.sel, 2);
        const mm = ARC.menuMouse(items, S.sel, W / 2, 196, 12);
        S.sel = mm.sel;
        if (go.t > 0.4 && (input.menu('confirm') || mm.click)) { audio.sfx('confirm'); if (S.sel === 0) { const dk = R.dk; startRun(dk, false); } else quitToTitle(); }
      }
    }

    /* ======================= Render ======================= */
    function render(ctx) {
      ctx.imageSmoothingEnabled = false;
      const hide = S.scene === 'play' && !S.paused && !dlg;
      if (hide !== S.cursorHidden) { ctx.canvas.style.cursor = hide ? 'none' : ''; S.cursorHidden = hide; }
      switch (S.scene) {
        case 'intro': drawIntro(ctx); break;
        case 'title': drawTitleBG(ctx, true); break;
        case 'menu': drawTitleBG(ctx, false); drawMenu(ctx); break;
        case 'diff': drawTitleBG(ctx, false, true); drawDiff(ctx); break;
        case 'scores': drawTitleBG(ctx, false, true); drawScores(ctx, S.scoresDiff, -1); break;
        case 'achs': drawTitleBG(ctx, false, true); drawAchs(ctx); break;
        case 'play': drawPlay(ctx); break;
        case 'gameover': drawGameover(ctx); break;
      }
    }
    function drawEmbers(ctx) { for (const e of S.embers) { ctx.globalAlpha = Math.min(1, e.life / 1.5); ctx.fillStyle = e.c; ctx.fillRect(e.x | 0, e.y | 0, e.s, e.s); } ctx.globalAlpha = 1; }
    function drawIntro(ctx) {
      ctx.fillStyle = '#05030a'; ctx.fillRect(0, 0, W, H);
      drawEmbers(ctx);
      const t = S.t;
      let a = t < 1 ? 0 : t < 1.8 ? (t - 1) / 0.8 : t < 3.4 ? 1 : t < 4.2 ? 1 - (t - 3.4) / 0.8 : 0;
      ctx.globalAlpha = a;
      txt(ctx, CREDIT, W / 2, H / 2 - 4, { color: '#e8e0ff', align: 'center' });
      ctx.fillStyle = '#ff3d7f'; ctx.fillRect(W / 2 - 30 * a, H / 2 + 10, 60 * a, 1);
      ctx.globalAlpha = 1;
    }
    function drawTitleBG(ctx, full, dim) {
      // sunset sky
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#120822'); g.addColorStop(0.45, '#4a1640'); g.addColorStop(0.7, '#c8402a'); g.addColorStop(1, '#ff9a3a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const t = S.titleT || S.t;
      // striped retro sun
      ctx.fillStyle = '#ffd23f';
      for (let y = -36; y < 36; y++) { const hw = Math.sqrt(36 * 36 - y * y); if (y > 4 && (y % 6 < 2)) continue; ctx.fillRect(W / 2 - hw, 150 + y, hw * 2, 1); }
      // parallax ridges
      const ridge = (base, amp, freq, col, spd) => { ctx.fillStyle = col; for (let x = 0; x < W; x += 2) { const wx = x + t * spd; const h = base - Math.sin(wx * freq) * amp - Math.sin(wx * freq * 2.7) * amp * 0.4; ctx.fillRect(x, h | 0, 2, H - h); } };
      ridge(150, 14, 0.02, '#5a1838', 4);
      ridge(170, 10, 0.035, '#33102a', 9);
      ridge(190, 5, 0.05, '#1a0818', 16);
      ctx.fillStyle = '#0c0410'; ctx.fillRect(0, 196, W, H - 196);
      // seven Johns against one Will
      const john = SPR.johns.regular, will = SPR.will;
      const big = (sh, anim, f, x, y, flip, col, dx) => { ctx.save(); ctx.translate(x, y); ctx.scale(2, 2); SPR.draw(ctx, sh, anim, f, dx, 0, flip, col); ctx.restore(); };
      for (let i = 0; i < 7; i++) {
        const x = 22 + i * 21, y = 198 + (i % 3 === 1 ? 2 : 0), f = Math.floor(t * 2 + i) % 2;
        big(john, 'idle', f, x, y, false, '#ff3d4a', 0.5);
        big(john, 'idle', f, x, y, false, '#0c0410', 0);
      }
      big(will, 'idle', Math.floor(t * 4) % 4, 362, 198, true, '#3da8ff', -0.5);
      big(will, 'idle', Math.floor(t * 4) % 4, 362, 198, true, '#0c0410', 0);
      drawEmbers(ctx);
      // logo
      const L = JW.logo();
      let ly = full ? 18 : 6;
      if (L.cw == null) { const d = L.mask.getContext('2d').getImageData(0, 0, L.mask.width, L.mask.height).data; let mx = 0; for (let i = 3; i < d.length; i += 4) if (d[i]) mx = Math.max(mx, ((i - 3) / 4) % L.mask.width); L.cw = mx + 8; }
      let lx = (W - L.cw) / 2 | 0;
      if (full) {
        const p = U.clamp(S.t / 0.45, 0, 1);
        ly = Math.round(-L.h + (18 + L.h) * (p * p));
      }
      let sx = 0, sy = 0;
      if (S.shake > 0 && !ARC.save.settings.reduceShake) { sx = U.rand(-1, 1) * 6 * S.shake; sy = U.rand(-1, 1) * 6 * S.shake; }
      if (full) ctx.drawImage(L.img, lx + sx | 0, ly + sy | 0);
      else { ctx.drawImage(L.img, 0, 0, L.w, L.h, W / 2 - L.cw * 0.5 / 2 | 0, 6, L.w * 0.5 | 0, L.h * 0.5 | 0); }
      if (full && S.logoLand) drawGlint(ctx, lx + sx | 0, ly + sy | 0, L);
      if (dim) { ctx.fillStyle = 'rgba(8,4,16,.72)'; ctx.fillRect(0, 0, W, H); }
      if (full && S.t > 0.8 && Math.floor(S.t * 2.2) % 2 === 0) txt(ctx, 'PRESS START', W / 2, 136, { color: '#ffffff', align: 'center', outline: '#2a0a20' });
      if (full) tiny(ctx, 'MARACA ARCADE', W / 2, H - 8, '#8d82ad', 'center');
    }
    let glintCan = null;
    function drawGlint(ctx, x, y, L) {
      const p = S.glintT / 0.7;
      if (p > 1) return;
      if (!glintCan) glintCan = ARC.canvas(L.w, L.h);
      const g = glintCan.getContext('2d');
      g.clearRect(0, 0, L.w, L.h);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = 'rgba(255,255,255,.85)';
      const bx = -60 + p * (L.w + 120);
      g.beginPath(); g.moveTo(bx, 0); g.lineTo(bx + 14, 0); g.lineTo(bx - 26, L.h); g.lineTo(bx - 40, L.h); g.fill();
      g.fillStyle = 'rgba(255,255,255,.45)';
      g.beginPath(); g.moveTo(bx + 20, 0); g.lineTo(bx + 24, 0); g.lineTo(bx - 16, L.h); g.lineTo(bx - 20, L.h); g.fill();
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(L.mask, 2, 2);
      ctx.drawImage(glintCan, x, y);
    }
    function drawMenu(ctx) {
      const items = menuItems();
      ARC.panel(ctx, W / 2 - 108, 104, 216, items.length * 13 + 10, { fill: 'rgba(16,8,30,.86)', border: '#ff3d7f' });
      ARC.drawMenu(ctx, items, S.sel, W / 2, 110, { gap: 13 });
      const D = JW.DIFFS[diffKey()];
      if (items[S.sel].id === 'diff') { tiny(ctx, '< ' + D.desc[0] + ' ' + D.desc[1] + ' >', W / 2, H - 9, '#c8bce8', 'center'); }
      else if (items[S.sel].id === 'play' && !js.tutorialDone) tiny(ctx, 'FIRST RUN STARTS WITH A SHORT TUTORIAL', W / 2, H - 9, '#c8bce8', 'center');
    }
    function drawDiff(ctx) {
      txt(ctx, 'DIFFICULTY', W / 2, 52, { color: '#ffd23f', align: 'center', shadow: '#ff3d7f' });
      const items = JW.DIFF_ORDER.map(dk => ({ label: JW.DIFFS[dk].name, disabled: dk === 'state' && !js.stateUnlocked }));
      ARC.drawMenu(ctx, items, S.sel, W / 2, 78, { gap: 16 });
      const D = JW.DIFFS[JW.DIFF_ORDER[S.sel]];
      ARC.panel(ctx, 60, 150, W - 120, 40, { fill: '#160f2a', border: '#5d4a8a' });
      if (items[S.sel].disabled) { txt(ctx, 'LOCKED', W / 2, 158, { color: RED, align: 'center' }); tiny(ctx, 'REACH ROOM 20 ON HILL REPEATS', W / 2, 174, '#c8bce8', 'center'); }
      else { txt(ctx, D.sub.toUpperCase() + ' - ' + (D.hits) + ' HITS', W / 2, 156, { color: '#3df2ff', align: 'center' }); tiny(ctx, D.desc[0], W / 2, 170, '#e8e0ff', 'center'); tiny(ctx, D.desc[1], W / 2, 178, '#e8e0ff', 'center'); }
      tiny(ctx, 'ENTER TO PICK   ESC TO GO BACK', W / 2, H - 10, '#8d82ad', 'center');
    }
    function drawScores(ctx, dk, hi) {
      const D = JW.DIFFS[dk];
      txt(ctx, 'HIGH SCORES', W / 2, 12, { color: '#ffd23f', align: 'center', shadow: '#ff3d7f' });
      txt(ctx, '< ' + D.name + ' >', W / 2, 28, { color: '#3df2ff', align: 'center' });
      const list = js.highs[dk];
      const hc = '#8d82ad';
      tiny(ctx, '#', 38, 44, hc, 'center'); tiny(ctx, 'NAME', 62, 44, hc); tiny(ctx, 'SCORE', 166, 44, hc, 'right');
      tiny(ctx, 'ROOM', 180, 44, hc); tiny(ctx, 'DATE', 208, 44, hc); tiny(ctx, 'FAVORITE WEAPON', 252, 44, hc);
      for (let i = 0; i < 10; i++) {
        const e = list[i], y = 54 + i * 14;
        const col = i === hi ? (Math.floor(S.t * 6) % 2 ? '#ffd23f' : '#ffffff') : i === 0 ? '#ffd23f' : '#e8e0ff';
        txt(ctx, String(i + 1).padStart(2, ' '), 30, y, { color: col });
        if (e) {
          txt(ctx, e.name, 62, y, { color: col });
          txt(ctx, U.fmtNum(e.score).padStart(9, ' '), 94, y, { color: col });
          tiny(ctx, 'R' + e.room, 180, y + 1, col);
          tiny(ctx, e.date || '', 208, y + 1, '#c8bce8');
          tiny(ctx, (e.weapon || '').slice(0, 22), 252, y + 1, '#c8bce8');
        } else txt(ctx, '---       -----', 62, y, { color: '#4a4060' });
      }
      if (hi < 0) tiny(ctx, '< > SWITCH DIFFICULTY    ESC BACK', W / 2, H - 9, '#8d82ad', 'center');
    }
    function drawAchs(ctx) {
      txt(ctx, 'ACHIEVEMENTS', W / 2, 10, { color: '#ffd23f', align: 'center', shadow: '#ff3d7f' });
      const list = ARC.achDefs.filter(a => a.game === G);
      const got = list.filter(a => ARC.save.ach[a.id]).length;
      tiny(ctx, got + ' / ' + list.length + ' UNLOCKED', W / 2, 22, '#3df2ff', 'center');
      for (let i = 0; i < 7; i++) {
        const a = list[S.achScroll + i]; if (!a) break;
        const on = !!ARC.save.ach[a.id], hide = a.secret && !on, y = 32 + i * 26;
        ARC.panel(ctx, 24, y, W - 48, 22, { fill: on ? '#2a2040' : '#140e24', border: on ? '#ffd23f' : '#3a2d63' });
        ctx.fillStyle = on ? '#ffd23f' : '#3a2d63'; ctx.fillRect(30, y + 5, 12, 12);
        txt(ctx, on ? '*' : hide ? '?' : ' ', 32, y + 7, { color: on ? '#3a2a00' : '#8d82ad' });
        txt(ctx, hide ? '???' : a.name, 48, y + 4, { color: on ? '#ffd23f' : '#c8bce8' });
        tiny(ctx, hide ? 'SECRET ACHIEVEMENT' : a.desc, 48, y + 14, on ? '#e8e0ff' : '#8d82ad');
      }
      if (S.achScroll > 0) txt(ctx, '^', W - 20, 34, { color: '#ffd23f' });
      if (S.achScroll + 7 < list.length) txt(ctx, 'v', W - 20, H - 22, { color: '#ffd23f' });
    }

    /* ---------- the world ---------- */
    function drawPlay(ctx) {
      const room = Wd.room, art = room.art, cam = Wd.cam;
      let sx = 0, sy = 0;
      const shakeAmt = Wd.trauma * Wd.trauma * (ARC.save.settings.reduceShake ? 2 : 7);
      if (shakeAmt > 0.1) { sx = U.rand(-1, 1) * shakeAmt; sy = U.rand(-1, 1) * shakeAmt; }
      const cx = Math.round(cam.x + sx), cy = Math.round(cam.y + sy);
      // parallax
      ctx.drawImage(art.sky, 0, 0);
      const par = (img, f, yoff) => { const ox = -((cx * f) % 512 + 512) % 512; const oy = Math.round(yoff - cy * f * 0.3); ctx.drawImage(img, ox, oy); ctx.drawImage(img, ox + 512, oy); };
      par(art.far, 0.15, 10);
      par(art.mid, 0.4, 20);
      ctx.save();
      ctx.translate(-cx, -cy);
      // static tiles
      const vw = Math.min(W, room.w - Math.max(0, cx)), vh = Math.min(H, room.h - Math.max(0, cy));
      const scx = Math.max(0, cx), scy = Math.max(0, cy);
      if (vw > 0 && vh > 0) ctx.drawImage(room.pre, scx, scy, vw, vh, scx, scy, vw, vh);
      drawDynamicTiles(ctx, cx, cy);
      drawHazards(ctx);
      for (const m of room.movers) { ctx.fillStyle = '#1a1020'; ctx.fillRect(m.x | 0, (m.y | 0) - 1, m.w, m.h + 2); ctx.fillStyle = room.area.plank; ctx.fillRect((m.x | 0) + 1, m.y | 0, m.w - 2, 3); ctx.fillStyle = '#ffd23f'; ctx.fillRect((m.x | 0) + 4, (m.y | 0) + 3, 4, 2); ctx.fillRect((m.x | 0) + m.w - 8, (m.y | 0) + 3, 4, 2); }
      drawDoor(ctx, room.door);
      for (const c of Wd.chests) drawChest(ctx, c);
      for (const ped of Wd.pedestals) drawPedestal(ctx, ped);
      if (Wd.jayson) { const jy = Wd.jayson; SPR.draw(ctx, SPR.jayson[jy.frizz], jy.anim === 'spray' ? 'spray' : 'idle', Math.floor(jy.t * (jy.anim === 'spray' ? 8 : 2)), jy.x + 8, jy.y, (Wd.player.x < jy.x)); }
      if (Wd.dummy && !Wd.dummy.dead) drawDummy(ctx, Wd.dummy);
      // telegraph zones under everything that moves
      for (const j of Wd.johns) if (j.tele) drawTeleZone(ctx, j);
      for (const it of Wd.pickups) drawPickup(ctx, it);
      for (const j of Wd.johns) drawJohn(ctx, j);
      drawPlayer(ctx);
      drawBullets(ctx);
      drawParts(ctx);
      for (const j of Wd.johns) if (j.tele && j.state === 'tele') drawTeleIcon(ctx, j);
      for (const n of Wd.nums) { const a = 1 - Math.max(0, n.t - 0.5) / 0.3; ctx.globalAlpha = U.clamp(a, 0, 1); if (n.big) txt(ctx, n.text, n.x, n.y, { color: n.color, align: 'center', outline: '#000' }); else tiny(ctx, n.text, n.x, n.y, n.color, 'center'); }
      ctx.globalAlpha = 1;
      drawPrompts(ctx);
      ctx.restore();
      if (Wd.slowT > 0) { ctx.fillStyle = 'rgba(255,210,63,' + (0.08 + Math.sin(S.t * 8) * 0.03) + ')'; ctx.fillRect(0, 0, W, H); }
      if (Wd.redFlash > 0) { ctx.fillStyle = 'rgba(255,40,60,' + (Wd.redFlash * (ARC.save.settings.reduceShake ? 0.4 : 1.2)) + ')'; ctx.fillRect(0, 0, W, H); }
      drawOffscreen(ctx);
      drawHUD(ctx);
      if (Wd.banner) drawBanner(ctx, Wd.banner);
      if (Wd.card) drawCard(ctx, Wd.card);
      if (Wd.prompt && !dlg) drawTaskPrompt(ctx, Wd.prompt);
      if (dlg) dlgRender(ctx);
      if (Wd.phase === 'exiting') { ctx.fillStyle = 'rgba(5,3,10,' + U.clamp(Wd.exitT / 0.5, 0, 1) + ')'; ctx.fillRect(0, 0, W, H); }
      if (Wd.fadeIn > 0) { ctx.fillStyle = 'rgba(5,3,10,' + Wd.fadeIn + ')'; ctx.fillRect(0, 0, W, H); }
      if (Wd.phase === 'dead') { const a = U.clamp(Wd.player.deadT / 1.6, 0, 0.85); ctx.fillStyle = 'rgba(20,0,8,' + a + ')'; ctx.fillRect(0, 0, W, H); if (Wd.player.deadT > 0.6) txt(ctx, 'RUN OVER', W / 2, H / 2 - 8, { color: RED, align: 'center', scale: 2, outline: '#000' }); }
      if (!S.paused && !dlg && Wd.phase !== 'dead') drawCrosshair(ctx);
      if (S.paused) drawPause(ctx);
    }
    function drawDynamicTiles(ctx, cx, cy) {
      const room = Wd.room, art = room.art, f = Math.floor(Wd.roomT * 10) % 4;
      for (const i of Wd.convTiles) {
        const x = (i % room.cols) * TS, y = Math.floor(i / room.cols) * TS;
        if (x < cx - TS || x > cx + W || y < cy - TS || y > cy + H) continue;
        ctx.drawImage(room.tiles[i] === T.CONVR ? art.conv[f] : art.convFlip[f], x, y);
      }
      for (const i of Wd.crumbTiles) {
        const c = room.crumbs[i]; if (c.state === 'gone') continue;
        const x = (i % room.cols) * TS, y = Math.floor(i / room.cols) * TS;
        if (x < cx - TS || x > cx + W || y < cy - TS || y > cy + H) continue;
        const sh = c.state === 'shake' ? U.randi(-1, 1) : 0;
        ctx.drawImage(art.crumb[c.state === 'shake' ? 1 : 0], x + sh, y);
      }
    }
    function drawHazards(ctx) {
      const room = Wd.room;
      for (const v of room.vents) {
        if (!onScreen(v.x, v.y, 50)) continue;
        const st = ventState(v);
        if (st === 'warn') { const a = 0.18 + 0.2 * Math.abs(Math.sin(Wd.roomT * 14)); ctx.fillStyle = REDA + a + ')'; ctx.fillRect(v.x, v.y, v.w, v.h); ctx.fillStyle = RED; ctx.fillRect(v.x, v.y, v.w, 1); ctx.fillRect(v.x, v.y, 1, v.h); ctx.fillRect(v.x + v.w - 1, v.y, 1, v.h); }
        else if (st === 'blast' && v.fire) { const fl = Math.sin(Wd.roomT * 40) * 2; ctx.fillStyle = 'rgba(255,90,30,.6)'; ctx.fillRect(v.x, v.y + fl, v.w, v.h - fl); ctx.fillStyle = 'rgba(255,210,63,.85)'; ctx.fillRect(v.x + 3, v.y + 8 + fl, v.w - 6, v.h - 8 - fl); ctx.fillStyle = '#fff6c0'; ctx.fillRect(v.x + 5, v.y + 20, v.w - 10, v.h - 20); }
        else if (st === 'blast') { ctx.fillStyle = 'rgba(240,248,255,.55)'; ctx.fillRect(v.x + 1, v.y, v.w - 2, v.h); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fillRect(v.x + 3, v.y + ((Wd.roomT * 200) % 10), v.w - 6, v.h - 10); }
      }
      for (const sw of room.saws) {
        if (!onScreen((sw.x1 + sw.x2) / 2, sw.y, (sw.x2 - sw.x1) / 2 + 20)) continue;
        ctx.fillStyle = '#1a1020'; ctx.fillRect(sw.x1, sw.y - 1, sw.x2 - sw.x1, 3); ctx.fillStyle = '#5a5a6a'; ctx.fillRect(sw.x1, sw.y, sw.x2 - sw.x1, 1);
        const a = Wd.roomT * 18;
        ctx.fillStyle = '#1a1020'; ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r + 1, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#c8c8d8'; ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, 6.28); ctx.fill();
        ctx.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { const aa = a + i * 1.047; ctx.fillRect(sw.x + Math.cos(aa) * sw.r - 1 | 0, sw.y + Math.sin(aa) * sw.r - 1 | 0, 2, 2); }
        ctx.fillStyle = RED; ctx.fillRect(sw.x - 1 | 0, sw.y - 1 | 0, 3, 3);
      }
      for (const L of room.lights) {
        if (L.state === 'broken' || !onScreen(L.x, L.y, 40)) continue;
        const sh = L.state === 'shake' ? U.randi(-1, 1) : 0;
        if (L.state !== 'fall') { ctx.fillStyle = '#3a3a48'; ctx.fillRect(L.x, L.y0 - 40, 1, 40 + L.y - L.y0); }
        ctx.fillStyle = '#1a1020'; ctx.fillRect(L.x - 7 + sh, L.y - 1, 14, 10);
        ctx.fillStyle = '#4a4a5a'; ctx.fillRect(L.x - 6 + sh, L.y, 12, 6);
        ctx.fillStyle = '#fff6c0'; ctx.fillRect(L.x - 5 + sh, L.y + 6, 10, 2);
        if (L.state === 'shake') { ctx.fillStyle = REDA + '0.25)'; ctx.fillRect(L.x - 9, L.y + 10, 18, Math.min(140, Wd.room.h - L.y)); }
        else { ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.moveTo(L.x - 5, L.y + 8); ctx.lineTo(L.x + 5, L.y + 8); ctx.lineTo(L.x + 16, L.y + 60); ctx.lineTo(L.x - 16, L.y + 60); ctx.fill(); ctx.globalAlpha = 1; }
      }
      for (const r of room.rails) {
        if (!onScreen((r.x1 + r.x2) / 2, r.y, (r.x2 - r.x1) / 2 + 20)) continue;
        const st = railState(r);
        for (const x of [r.x1, r.x2]) { ctx.fillStyle = '#1a1020'; ctx.fillRect(x - 3, r.y - 6, 6, 12); ctx.fillStyle = '#9a9aa8'; ctx.fillRect(x - 2, r.y - 5, 4, 10); ctx.fillStyle = st === 'on' ? '#ffe95a' : st === 'warn' ? RED : '#4a4a5a'; ctx.fillRect(x - 1, r.y - 1, 2, 2); }
        if (st === 'warn') { if (Math.floor(Wd.roomT * 16) % 2) { ctx.fillStyle = RED; for (let x = r.x1 + 3; x < r.x2 - 3; x += 6) ctx.fillRect(x, r.y, 3, 1); } ctx.fillStyle = REDA + '0.15)'; ctx.fillRect(r.x1, r.y - 3, r.x2 - r.x1, 6); }
        else if (st === 'on') {
          ctx.strokeStyle = '#fff6a0'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(r.x1, r.y);
          for (let x = r.x1 + 6; x < r.x2; x += 6) ctx.lineTo(x, r.y + U.randi(-2, 2));
          ctx.lineTo(r.x2, r.y); ctx.stroke();
          ctx.fillStyle = 'rgba(255,233,90,.18)'; ctx.fillRect(r.x1, r.y - 3, r.x2 - r.x1, 6);
        }
      }
    }
    function drawDoor(ctx, d) {
      ctx.fillStyle = '#1a1020'; ctx.fillRect(d.x - 3, d.y - 4, d.w + 6, d.h + 4);
      ctx.fillStyle = '#5a5a6a'; ctx.fillRect(d.x - 2, d.y - 3, d.w + 4, d.h + 3);
      if (d.open) {
        d.t += 1 / 60;
        const g = ctx.createLinearGradient(0, d.y, 0, d.y + d.h);
        g.addColorStop(0, '#fffbe0'); g.addColorStop(1, '#9cf26b');
        ctx.fillStyle = g; ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.globalAlpha = 0.25 + Math.sin(S.t * 5) * 0.1;
        ctx.fillStyle = '#d8ffb0'; ctx.fillRect(d.x - 6, d.y - 8, d.w + 12, d.h + 8);
        ctx.globalAlpha = 1;
        if (Math.random() < 0.2) Wd.parts.push({ kind: 'sq', x: d.x + U.rand(0, d.w), y: d.y + d.h, vx: 0, vy: -U.rand(20, 50), life: 0.8, max: 0.8, c: '#ffffff', s: 1 });
        tiny(ctx, 'EXIT', d.x + d.w / 2, d.y - 10, '#9cf26b', 'center');
      } else {
        ctx.fillStyle = '#2a2230'; ctx.fillRect(d.x, d.y, d.w, d.h);
        ctx.fillStyle = '#3a3242'; ctx.fillRect(d.x + 2, d.y + 2, d.w / 2 - 3, d.h - 2); ctx.fillRect(d.x + d.w / 2 + 1, d.y + 2, d.w / 2 - 3, d.h - 2);
        ctx.fillStyle = Math.floor(S.t * 2) % 2 ? RED : '#7a1a22'; ctx.fillRect(d.x + d.w / 2 - 2, d.y - 2, 4, 2);
        if (Wd.phase === 'fight') tiny(ctx, (7 - Wd.defeated) + ' LEFT', d.x + d.w / 2, d.y - 10, '#ff8a8a', 'center');
      }
    }
    function drawChest(ctx, c) {
      const x = c.x | 0, y = c.y | 0;
      ctx.fillStyle = '#1a1020'; ctx.fillRect(x - 1, y - 1, c.w + 2, c.h + 2);
      ctx.fillStyle = c.open ? '#5a3a20' : '#8a5a2a'; ctx.fillRect(x, y + 4, c.w, c.h - 4);
      ctx.fillStyle = c.open ? '#3a2410' : '#a8743a'; ctx.fillRect(x, y, c.w, c.open ? 2 : 5);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + c.w / 2 - 1, y + 4, 2, 3);
      ctx.fillRect(x, y + 4, c.w, 1);
      if (!c.open && Math.floor(S.t * 3) % 3 === 0) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 2, y + 1, 1, 1); }
    }
    function drawPedestal(ctx, ped) {
      const x = ped.x, y = ped.y;
      ctx.fillStyle = '#1a1020'; ctx.fillRect(x + 1, y - 14, 14, 14);
      ctx.fillStyle = '#7a6a9a'; ctx.fillRect(x + 2, y - 13, 12, 13);
      ctx.fillStyle = '#a89ac8'; ctx.fillRect(x + 2, y - 13, 12, 2);
      const bob = Math.round(Math.sin(S.t * 3 + x) * 1.5);
      if (ped.kind === 'skill') {
        if (ped.sold) { tiny(ctx, 'SOLD', x + 8, y - 22, '#8d82ad', 'center'); return; }
        const col = ped.rar === 5 ? rarCol(5) : JW.SKILL_RARITY[ped.rar].color;
        ctx.globalAlpha = 0.25 + Math.sin(S.t * 4 + x) * 0.1; ctx.fillStyle = col; ctx.fillRect(x + 2, y - 40, 12, 26); ctx.globalAlpha = 1;
        ctx.fillStyle = '#1a1020'; ctx.fillRect(x + 3, y - 27 + bob, 10, 10);
        ctx.fillStyle = col; ctx.fillRect(x + 4, y - 26 + bob, 8, 8); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(x + 5, y - 25 + bob, 3, 3);
        txt(ctx, '+', x + 4, y - 26 + bob, { color: '#1a1020' });
        if (ped.rar >= 4 && Math.random() < 0.3) Wd.parts.push({ kind: 'sq', x: x + 8 + U.rand(-6, 6), y: y - 20 - U.rand(0, 14), vx: 0, vy: -20, life: 0.5, max: 0.5, c: col, s: 1 });
        drawCost(ctx, x + 8, y - 36, ped.cost);
      } else if (ped.kind === 'med') {
        if (ped.stock <= 0) { tiny(ctx, 'OUT', x + 8, y - 22, '#8d82ad', 'center'); return; }
        ctx.drawImage(ICON.med, x + 4, y - 24 + bob);
        tiny(ctx, 'x' + ped.stock, x + 8, y - 44, '#ff8a9a', 'center');
        drawCost(ctx, x + 8, y - 36, medCost(ped));
      } else {
        txt(ctx, '?', x + 4, y - 26 + bob, { color: '#3df2ff', outline: '#000' });
        drawCost(ctx, x + 8, y - 36, rerollCost(ped));
      }
    }
    function drawCost(ctx, x, y, c) { ctx.drawImage(ICON.token, x - 10, y - 1); tiny(ctx, String(c), x - 1, y, R.tokens >= c ? '#ffd23f' : '#ff6a6a'); }
    function drawDummy(ctx, d) {
      const x = d.x | 0, y = d.y | 0;
      ctx.fillStyle = '#5a3a1a'; ctx.fillRect(x + 4, y + 14, 2, 6);
      SPR.draw(ctx, SPR.johns.regular, 'idle', 0, x + 5, y + 18, true, d.flash > 0 ? '#ffffff' : '#c8a070');
      ctx.fillStyle = '#8a6a40'; ctx.fillRect(x + 1, y + 8, 8, 1);
      // target rings
      ctx.fillStyle = RED; ctx.fillRect(x + 3, y + 9, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x + 4, y + 10, 2, 2);
    }
    function drawPickup(ctx, it) {
      const x = Math.round(it.x), y = Math.round(it.y), bob = it.kind === 'weapon' ? Math.round(Math.sin(it.t * 4) * 1.5) : 0;
      switch (it.kind) {
        case 'orb': ctx.fillStyle = '#3df2ff'; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 1, 1); break;
        case 'token': ctx.drawImage(ICON.token, x - 3, y - 3); break;
        case 'medkit': ctx.drawImage(ICON.med, x - 4, y - 5); break;
        case 'shield': ctx.drawImage(ICON.shield, x - 4, y - 5); break;
        case 'shoes': ctx.fillStyle = '#ff6a2a'; ctx.fillRect(x - 3, y - 2, 6, 3); ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y + 1, 7, 1); break;
        case 'power': {
          const P = JW.POWERUPS[it.power], blink = it.life - it.t < 3 && Math.floor(it.t * 8) % 2;
          if (blink) break;
          const by = Math.round(Math.sin(it.t * 5) * 1.5);
          ctx.fillStyle = '#1a1020'; ctx.fillRect(x - 5, y - 6 + by, 11, 11); ctx.fillStyle = P.color; ctx.fillRect(x - 4, y - 5 + by, 9, 9);
          txt(ctx, P.name[0], x - 3, y - 5 + by, { color: '#1a1020' });
          ctx.globalAlpha = 0.3; ctx.strokeStyle = P.color; ctx.beginPath(); ctx.arc(x, y + by, 8 + Math.sin(it.t * 6) * 2, 0, 6.28); ctx.stroke(); ctx.globalAlpha = 1;
          break;
        }
        case 'magnet': ctx.fillStyle = '#ff3d4a'; ctx.fillRect(x - 3, y - 3, 2, 6); ctx.fillRect(x + 1, y - 3, 2, 6); ctx.fillRect(x - 3, y + 1, 6, 2); ctx.fillStyle = '#ddd'; ctx.fillRect(x - 3, y - 3, 2, 1); ctx.fillRect(x + 1, y - 3, 2, 1); break;
        case 'weapon': {
          const def = JW.WEAPONS[it.weapon], col = rarCol(def.r);
          ctx.globalAlpha = 0.35 + Math.sin(it.t * 5) * 0.15; ctx.fillStyle = col; ctx.fillRect(x - 7, y - 30, 14, 30); ctx.globalAlpha = 1;
          ctx.drawImage(SPR.weapons[it.weapon], x - 6, y - 7 + bob);
          if (def.r >= 4 && Math.random() < (def.r === 5 ? 0.6 : 0.3)) Wd.parts.push({ kind: 'sq', x: x + U.rand(-6, 6), y: y - U.rand(0, 14), vx: 0, vy: -20, life: 0.5, max: 0.5, c: '#fff6a0', s: 1 });
          break;
        }
      }
    }
    function drawTeleZone(ctx, j) {
      const tl = j.tele;
      const p = j.state === 'tele' ? U.clamp(j.t / tl.dur, 0, 1) : 1;
      const blink = Math.floor(S.t * (8 + p * 16)) % 2 === 0;
      const a = 0.12 + p * 0.28;
      const live = j.state === 'tele';
      const zoneRect = z => {
        if (!live) { ctx.fillStyle = REDA + Math.max(0, 0.2 - j.t * 0.3) + ')'; ctx.fillRect(z.x | 0, z.y | 0, z.w | 0, z.h | 0); return; }
        ctx.fillStyle = REDA + a + ')'; ctx.fillRect(z.x | 0, z.y | 0, z.w | 0, z.h | 0); if (blink || p > 0.9) { ctx.fillStyle = RED; ctx.fillRect(z.x | 0, z.y | 0, z.w | 0, 1); ctx.fillRect(z.x | 0, (z.y + z.h - 1) | 0, z.w | 0, 1); ctx.fillRect(z.x | 0, z.y | 0, 1, z.h | 0); ctx.fillRect((z.x + z.w - 1) | 0, z.y | 0, 1, z.h | 0); } };
      if (tl.zone && (j.state === 'tele' || tl.active)) zoneRect(tl.zone);
      if (tl.zones && j.state === 'tele') tl.zones.forEach(zoneRect);
      if (tl.circles && j.state === 'tele') for (const c of tl.circles) { ctx.strokeStyle = RED; ctx.beginPath(); ctx.arc(c.x, c.y - 8, 10 + Math.sin(S.t * 10) * 2, 0, 6.28); ctx.stroke(); ctx.fillStyle = REDA + a + ')'; ctx.fillRect(c.x - 7, c.y - 16, 14, 16); }
      if (tl.line && j.state === 'tele') {
        const sx = j.x + j.w / 2, sy = j.y + 5;
        const e = rayEnd(sx, sy, tl.ang, 420);
        ctx.strokeStyle = tl.lock ? (blink ? '#ffffff' : RED) : REDA + (0.5 + p * 0.4) + ')';
        ctx.lineWidth = tl.lock ? 2 : 1;
        ctx.setLineDash(tl.lock ? [] : [4, 3]);
        ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(e.x, e.y); ctx.stroke();
        ctx.setLineDash([]); ctx.lineWidth = 1;
      }
      if (tl.arc && j.state === 'tele') {
        ctx.fillStyle = RED;
        tl.arc.forEach((pt, i) => { if (i % 2 === 0 || blink) ctx.fillRect(pt.x - 1 | 0, pt.y - 1 | 0, 2, 2); });
        const l = tl.land; ctx.strokeStyle = RED; ctx.beginPath(); ctx.ellipse(l.x, l.y - 2, 14, 4, 0, 0, 6.28); ctx.stroke();
        ctx.fillStyle = REDA + a + ')'; ctx.fillRect(l.x - 14, l.y - 14, 28, 14);
      }
      if (tl.fan && j.state === 'tele') for (const f of tl.fan) { ctx.fillStyle = RED; f.arc.forEach((pt, i) => { if (i % 3 === 0 || blink) ctx.fillRect(pt.x - 1 | 0, pt.y - 1 | 0, 2, 2); }); const l = f.land; ctx.fillStyle = REDA + a + ')'; ctx.fillRect(l.x - 12, l.y - 12, 24, 12); }
      if (tl.ring && j.state === 'tele') { const cx = j.x + j.w / 2, cy = j.y + 8, rr = tl.ring * (0.4 + 0.6 * p); ctx.strokeStyle = tl.whistle ? (blink ? '#ffd23f' : RED) : RED; ctx.globalAlpha = 0.5 + p * 0.5; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 6.28); ctx.stroke(); ctx.globalAlpha = 1; if (!tl.whistle) { ctx.fillStyle = RED; for (let i = 0; i < (j.elite ? 12 : 8); i++) { const an = i * 6.283 / (j.elite ? 12 : 8); ctx.fillRect(cx + Math.cos(an) * (rr + 4) - 1 | 0, cy + Math.sin(an) * (rr + 4) - 1 | 0, 2, 2); } } }
      if (tl.angs && j.state === 'tele') { const sx = j.x + j.w / 2, sy = j.y + 8; ctx.strokeStyle = REDA + (0.4 + p * 0.5) + ')'; ctx.setLineDash([4, 3]); for (const an of tl.angs) { const e = rayEnd(sx, sy, an, 260); ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(e.x, e.y); ctx.stroke(); } ctx.setLineDash([]); }
      if (tl.target && j.state === 'tele') { const sx = j.x + j.w / 2, sy = j.y + j.h / 2, t2 = tl.target; ctx.strokeStyle = REDA + (0.3 + p * 0.6) + ')'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(t2.x, t2.y); ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = blink ? '#fff' : RED; ctx.beginPath(); ctx.arc(t2.x, t2.y, 12, 0, 6.28); ctx.stroke(); }
      if (tl.ghost && j.state === 'tele') { ctx.globalAlpha = 0.3 + p * 0.4; SPR.draw(ctx, SPR.johns.teleport, 'windup', 0, tl.ghost.x + j.w / 2, tl.ghost.y + j.h, tl.ghost.facing < 0, '#b48cff'); ctx.globalAlpha = 1; }
    }
    function drawTeleIcon(ctx, j) {
      const tl = j.tele, x = Math.round(j.x + j.w / 2), y = Math.round(j.y - 12 - (j.d.boss ? 6 : 0));
      const pulse = Math.floor(S.t * 12) % 2;
      ctx.fillStyle = '#1a0006'; ctx.fillRect(x - 6, y - 2, 12, 11);
      ctx.fillStyle = pulse ? '#ff2a3a' : '#ff6a72'; ctx.fillRect(x - 5, y - 1, 10, 9);
      if (tl.kind === 'melee') txt(ctx, '!', x - 4, y, { color: '#ffffff' });
      else if (tl.kind === 'special') { ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y, 2, 5); ctx.fillRect(x + 1, y, 2, 5); ctx.fillRect(x - 3, y + 6, 2, 1); ctx.fillRect(x + 1, y + 6, 2, 1); }
      else { ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y + 3, 7, 1); ctx.fillRect(x, y, 1, 7); ctx.fillStyle = pulse ? '#ff2a3a' : '#ff6a72'; ctx.fillRect(x, y + 3, 1, 1); }
    }
    function drawJohn(ctx, j) {
      if (j.type === 'cpart') return;
      if (j.type === 'cyborg') return drawCyborg(ctx, j);
      const sh = SPR.johns[j.type];
      const fx = j.x + j.w / 2, fy = j.y + j.h;
      if (j.state === 'spawn') {
        const p = j.t / (j.d.boss ? 1.4 : 0.8);
        ctx.strokeStyle = '#b48cff'; ctx.beginPath(); ctx.ellipse(fx, fy - 2, 4 + p * 10, 2 + p * 2, 0, 0, 6.28); ctx.stroke();
        ctx.fillStyle = 'rgba(180,140,255,.25)'; ctx.fillRect(fx - 6, fy - 24 * p, 12, 24 * p);
        if (p > 0.6) { ctx.globalAlpha = (p - 0.6) / 0.4; SPR.draw(ctx, sh, 'idle', 0, fx, fy, j.facing < 0, '#ffffff'); ctx.globalAlpha = 1; }
        return;
      }
      const flip = j.facing < 0;
      let anim = j.anim, f = Math.floor(j.animT * (anim === 'run' ? 12 : anim === 'walk' ? 7 : 2.5));
      if (!j.onGround && j.state === 'move') anim = 'jump';
      if (j.elite) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) SPR.draw(ctx, sh, anim, f, fx + ox, fy + oy, flip, '#ff2a6a');
      if (j.type === 'golden' && Math.random() < 0.25) Wd.parts.push({ kind: 'sq', x: fx + U.rand(-5, 5), y: j.y + U.rand(0, j.h), vx: 0, vy: -20, life: 0.4, max: 0.4, c: '#fff6a0', s: 1 });
      if (j.type === 'teleport') { ctx.globalAlpha = 0.25; SPR.draw(ctx, sh, anim, f, fx + Math.sin(S.t * 6) * 2, fy, flip, '#b48cff'); ctx.globalAlpha = 1; }
      if (j.buffT > 0) for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1]]) SPR.draw(ctx, sh, anim, f, fx + ox, fy + oy, flip, '#ffd23f');
      if (j.fly && !j.d.boss) { const bx = fx - j.facing * 5; ctx.fillStyle = '#5a5a6a'; ctx.fillRect(bx - 2, j.y + 6, 4, 9); ctx.fillStyle = Math.random() < 0.5 ? '#ff8a2a' : '#ffd23f'; ctx.fillRect(bx - 1, j.y + 15, 2, 3 + U.randi(0, 3)); }
      if (j.type === 'rocket') { for (const s2 of [-1, 1]) { const bx = fx + s2 * 8; ctx.fillStyle = '#5a5a6a'; ctx.fillRect(bx - 3, j.y + 14, 6, 16); ctx.fillStyle = Math.random() < 0.5 ? '#ff8a2a' : '#ffd23f'; ctx.fillRect(bx - 2, j.y + 30, 4, 6 + U.randi(0, 6)); } }
      const cloaked = j.d.cloak && j.revealT <= 0 && j.state === 'move';
      if (cloaked) ctx.globalAlpha = 0.18 + 0.06 * Math.sin(S.t * 9);
      SPR.draw(ctx, sh, anim, f, fx, fy, flip, j.flash > 0 ? 'white' : j.frozenT > 0 ? '#9ae8ff' : (j.frizzT > 0 && Math.floor(S.t * 10) % 4 === 0 ? '#cfeeff' : null));
      ctx.globalAlpha = 1;
      if (j.frozenT > 0) { ctx.fillStyle = 'rgba(200,240,255,.35)'; ctx.fillRect(j.x - 2 | 0, j.y - 1 | 0, j.w + 4, j.h + 1); ctx.fillStyle = '#ffffff'; ctx.fillRect(j.x | 0, j.y | 0, 2, 1); ctx.fillRect(j.x + j.w - 2 | 0, j.y + 6 | 0, 1, 2); }
      if (j.type === 'bomber' && j.state !== 'attack') { const hx = fx + j.facing * 5, hy = j.y + 8; ctx.fillStyle = '#1a1a1a'; ctx.fillRect(hx - 2, hy, 5, 5); ctx.fillStyle = Math.floor(S.t * 8) % 2 ? '#ff3d4a' : '#ffd23f'; ctx.fillRect(hx, hy - 2, 1, 2); }
      if (j.type === 'coach') { ctx.fillStyle = '#c8c8d8'; ctx.fillRect(fx + j.facing * 2, j.y + 7, 2, 2); }
      if (j.type === 'laser' && j.state === 'tele') { ctx.fillStyle = Math.floor(S.t * 20) % 2 ? '#ffffff' : RED; ctx.fillRect(fx + j.facing * 3 - 1, j.y + 4, 3, 1); }
      if (j.frizzT > 0) ctx.drawImage(ICON.puff, Math.round(fx - 7), Math.round(j.y - 5));
      if (j.type === 'shield') {
        const x = j.facing > 0 ? j.x + j.w + 1 : j.x - 5, y = j.y + 3;
        ctx.fillStyle = '#1a1020'; ctx.fillRect(x - 1, y - 1, 6, 17);
        ctx.fillStyle = '#c8c8d0'; ctx.fillRect(x, y, 4, 15);
        ctx.fillStyle = '#8a5a32'; ctx.fillRect(x + 1, y + 1, 2, 13);
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(x + 1, y + 6, 2, 2);
      }
      if (j.d.boss || j.elite || j.hp < j.maxHp) {
        if (!j.d.boss) { const w = 12; ctx.fillStyle = '#1a1020'; ctx.fillRect(fx - w / 2 - 1, j.y - 5, w + 2, 3); ctx.fillStyle = j.elite ? '#ff2a6a' : '#9cf26b'; ctx.fillRect(fx - w / 2, j.y - 4, Math.max(0, w * j.hp / j.maxHp), 1); }
      }
      if (j.stunned) { for (let i = 0; i < 3; i++) { const a = S.t * 5 + i * 2.1; ctx.fillStyle = '#ffd23f'; ctx.fillRect(fx + Math.cos(a) * 10 | 0, j.y - 6 + Math.sin(a) * 3 | 0, 2, 2); } }
    }
    // Cyborg John, drawn from code so every part can break off on its own
    function drawCyborg(ctx, c) {
      const P = c.parts, bob = c.bob || 0, cx = Math.round(c.cxNow || c.cx), fy = c.fy;
      const metal = '#5a5a6a', metalD = '#3a3a48', metalL = '#8a8a9a', OUT = '#120a14';
      const box = (x, y, w, h, col) => { ctx.fillStyle = OUT; ctx.fillRect(x - 1 | 0, y - 1 | 0, w + 2 | 0, h + 2 | 0); ctx.fillStyle = col; ctx.fillRect(x | 0, y | 0, w | 0, h | 0); };
      const hot = q => q.flash > 0 ? '#ffffff' : null;
      const brokenAt = (q, fn) => { if (q.dead) { ctx.fillStyle = '#20141c'; ctx.fillRect(q.x + q.w * 0.25 | 0, q.y + q.h * 0.3 | 0, q.w * 0.5 | 0, q.h * 0.5 | 0); if (Math.random() < 0.25) Wd.parts.push({ kind: Math.random() < 0.5 ? 'smoke' : 'sq', x: q.x + U.rand(0, q.w), y: q.y + U.rand(0, q.h), vx: U.rand(-20, 20), vy: -U.rand(20, 60), life: 0.6, max: 0.6, c: Math.random() < 0.5 ? '#3a3a48' : '#ff8a2a', s: 2 }); return; } fn(); if (q.hp < q.maxHp * 0.4 && Math.random() < 0.15) sparks(q.x + U.rand(0, q.w), q.y + U.rand(0, q.h), '#ffd23f', 2); };
      if (c.state === 'spawn') { ctx.save(); ctx.beginPath(); ctx.rect(cx - 140, 0, 280, fy); ctx.clip(); }
      // legs
      brokenAt(P.legs, () => { const q = P.legs, col = hot(q); box(q.x + 4, q.y, 26, q.h, col || metal); box(q.x + q.w - 30, q.y, 26, q.h, col || metal); ctx.fillStyle = metalD; ctx.fillRect(q.x + 8, q.y + 24, 18, 6); ctx.fillRect(q.x + q.w - 26, q.y + 24, 18, 6); box(q.x - 2, fy - 8, 36, 8, col || metalD); box(q.x + q.w - 34, fy - 8, 36, 8, col || metalD); ctx.fillStyle = RED; ctx.fillRect(q.x + 14, q.y + 10, 6, 2); ctx.fillRect(q.x + q.w - 20, q.y + 10, 6, 2); });
      // torso hull
      const hx = cx - 50, hy = fy - 150 + bob;
      box(hx, hy, 100, 90, metal); ctx.fillStyle = metalL; ctx.fillRect(hx, hy, 100, 3); ctx.fillStyle = metalD; for (let i = 0; i < 4; i++) ctx.fillRect(hx + 6, hy + 14 + i * 18, 14, 3); for (let i = 0; i < 4; i++) ctx.fillRect(hx + 80, hy + 14 + i * 18, 14, 3);
      // John's tracksuit, peeking out of the armor
      ctx.fillStyle = '#8a1f2a'; ctx.fillRect(hx + 24, hy + 70, 52, 20); ctx.fillStyle = '#ffd23f'; ctx.fillRect(hx + 24, hy + 74, 52, 2);
      // core
      brokenAt(P.core, () => { const q = P.core, pulse = 0.5 + 0.5 * Math.sin(S.t * 6), armored = !P.cannon.dead || !P.pod.dead; box(q.x, q.y, q.w, q.h, hot(q) || metalD); ctx.fillStyle = armored ? '#5a5a6a' : '#ff3df2'; ctx.fillRect(q.x + 6, q.y + 6, q.w - 12, q.h - 12); ctx.globalAlpha = armored ? 0.35 : pulse; ctx.fillStyle = '#ff9af0'; ctx.fillRect(q.x + 12, q.y + 12, q.w - 24, q.h - 24); ctx.globalAlpha = 1; if (armored) { ctx.fillStyle = metalL; ctx.fillRect(q.x + 4, q.y + q.h / 2 - 1, q.w - 8, 2); ctx.fillRect(q.x + q.w / 2 - 1, q.y + 4, 2, q.h - 8); } });
      // missile pod on the right shoulder
      brokenAt(P.pod, () => { const q = P.pod; box(q.x, q.y, q.w, q.h, hot(q) || metalD); for (let i = 0; i < 3; i++) for (let k2 = 0; k2 < 2; k2++) { ctx.fillStyle = '#1a1020'; ctx.fillRect(q.x + 5 + i * 12, q.y + 5 + k2 * 12, 8, 8); ctx.fillStyle = '#ff6a2a'; ctx.fillRect(q.x + 7 + i * 12, q.y + 7 + k2 * 12, 4, 4); } });
      // head: John's face behind a visor, with one red eye
      brokenAt(P.head, () => { const q = P.head; box(q.x, q.y, q.w, q.h, hot(q) || metal); ctx.fillStyle = '#4a2e1c'; ctx.fillRect(q.x + 4, q.y - 4, q.w - 8, 6); ctx.fillStyle = '#e8b48c'; ctx.fillRect(q.x + 18, q.y + 8, 22, 22); ctx.fillStyle = '#2a1a10'; ctx.fillRect(q.x + 30, q.y + 14, 3, 3); ctx.fillRect(q.x + 22, q.y + 24, 12, 2); ctx.fillStyle = '#1a1020'; ctx.fillRect(q.x + 2, q.y + 10, 16, 12); const e = cyEye(q), charging = q.atk && q.atk.phase === 'tele'; ctx.fillStyle = charging && Math.floor(S.t * 16) % 2 ? '#ffffff' : RED; ctx.fillRect(e.x - 3, e.y - 3, 7, 6); });
      // arm cannon toward the player
      brokenAt(P.cannon, () => { const q = P.cannon; ctx.fillStyle = OUT; ctx.fillRect(q.x + q.w - 4, q.y + 4, 14, 14); ctx.fillStyle = metalD; ctx.fillRect(q.x + q.w - 3, q.y + 5, 12, 12); box(q.x, q.y + 2, q.w - 4, q.h - 4, hot(q) || metal); box(q.x - 4, q.y + 6, 10, 12, metalD); ctx.fillStyle = '#ff8a2a'; ctx.fillRect(q.x - 3, q.y + 10, 4, 4); ctx.fillStyle = metalL; ctx.fillRect(q.x + 8, q.y + 4, q.w - 16, 2); });
      if (c.state === 'spawn') ctx.restore();
      // telegraphs (cosmetic) and the eye laser (the real hazard)
      for (const k of Object.keys(P)) {
        const q = P[k], A = q.atk; if (!A || q.dead) continue;
        const pp = U.clamp(A.t / A.dur, 0, 1), blink = Math.floor(S.t * (8 + pp * 16)) % 2 === 0;
        if (A.phase === 'tele') {
          if (k === 'head' || k === 'cannon') { const e = k === 'head' ? cyEye(q) : cyMuzzle(q), end = rayEnd(e.x, e.y, A.ang, 700); ctx.strokeStyle = k === 'head' && pp > 0.7 ? (blink ? '#fff' : RED) : REDA + (0.35 + pp * 0.5) + ')'; ctx.lineWidth = k === 'head' ? 2 : 1; ctx.setLineDash(k === 'head' && pp > 0.7 ? [] : [5, 3]); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(end.x, end.y); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1; }
          if (k === 'pod') { const pl = Wd.player; ctx.strokeStyle = blink ? '#fff' : RED; ctx.beginPath(); ctx.arc(pl.x + 4, pl.y + 10, 16 - pp * 6, 0, 6.28); ctx.stroke(); ctx.fillStyle = REDA + (0.2 + pp * 0.3) + ')'; ctx.fillRect(q.x, q.y - 6, q.w, 4); }
          if (k === 'core') { ctx.strokeStyle = REDA + (0.4 + pp * 0.6) + ')'; ctx.beginPath(); ctx.arc(q.x + 20, q.y + 20, 20 + pp * 30, 0, 6.28); ctx.stroke(); }
          if (k === 'legs') { ctx.fillStyle = REDA + (0.12 + pp * 0.3) + ')'; ctx.fillRect(Math.max(16, cx - 400), fy - 16, cx - 56 - Math.max(16, cx - 400), 16); if (blink) { ctx.fillStyle = RED; ctx.fillRect(Math.max(16, cx - 400), fy - 16, cx - 56 - Math.max(16, cx - 400), 1); } }
        } else if (k === 'head' && A.end) {
          const e = cyEye(q), w = 3 + Math.sin(S.t * 50) * 1;
          ctx.strokeStyle = 'rgba(255,60,80,.45)'; ctx.lineWidth = w + 6; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(A.end.x, A.end.y); ctx.stroke();
          ctx.strokeStyle = '#ff6a72'; ctx.lineWidth = w + 2; ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, w - 1); ctx.stroke(); ctx.lineWidth = 1;
        }
      }
      if (c.state === 'dying') { ctx.globalAlpha = 0.3 + 0.3 * Math.sin(S.t * 30); ctx.fillStyle = '#ffffff'; ctx.fillRect(cx - 100, fy - 186, 170, 186); ctx.globalAlpha = 1; }
    }
    function drawPlayer(ctx) {
      const p = Wd.player;
      for (const g of Wd.parts) if (g.kind === 'ghost') { ctx.globalAlpha = g.life / g.max * 0.5; SPR.draw(ctx, SPR.willArmed, 'dash', 0, g.x + 4, g.y + p.h, g.facing < 0, '#3df2ff'); }
      ctx.globalAlpha = 1;
      if (p.inv > 0 && !p.dead && Math.floor(S.t * 20) % 2 === 0 && p.dashT <= 0 && !(p.buffs.ghost > 0)) return;
      const flip = p.facing < 0;
      const fx = p.x + 4, fy = p.y + p.h;
      if (p.dead) { SPR.draw(ctx, SPR.will, 'hurt', 0, fx, fy, flip); return; }
      const shUnder = p.hurtT > 0 ? 'white' : null;
      let f = Math.floor(p.animT * (p.anim === 'run' ? 14 : 6));
      SPR.draw(ctx, SPR.willArmed, p.anim, f, fx, fy, flip, shUnder);
      const w = p.weapons[p.cur];
      const bob = p.anim === 'idle' ? [0, -1, -1, 0][f % 4] : p.anim === 'run' ? -Math.round(Math.abs(Math.sin(Math.PI * 2 * (f % 8) / 8)) * 1.4) : 0;
      const lean = p.anim === 'run' ? 1 : p.anim === 'dash' ? 3 : 0;
      SPR.drawAimArm(ctx, fx - 1 + (flip ? -lean + 1 : lean), fy - 17 + bob, p.ang, flip, w ? w.key : 'pea', p.recoil);
      if (p.shield) { ctx.strokeStyle = 'rgba(90,216,255,' + (0.5 + Math.sin(S.t * 6) * 0.2) + ')'; ctx.beginPath(); ctx.arc(fx, p.y + 10, 14, 0, 6.28); ctx.stroke(); }
      if (p.speedT > 0 && Math.random() < 0.4) Wd.parts.push({ kind: 'sq', x: fx - p.facing * 4, y: fy - 2, vx: -p.facing * 30, vy: -10, life: 0.3, max: 0.3, c: '#ff6a2a', s: 1 });
      if (p.highT > 0 && Math.random() < 0.3) Wd.parts.push({ kind: 'sq', x: fx + U.rand(-4, 4), y: p.y + U.rand(0, 20), vx: 0, vy: -30, life: 0.3, max: 0.3, c: '#9cf26b', s: 1 });
      if (sk('aegis') && p.aegisT <= 0) { ctx.strokeStyle = 'rgba(255,79,216,' + (0.45 + Math.sin(S.t * 5) * 0.2) + ')'; ctx.beginPath(); ctx.ellipse(fx, p.y - 3, 7, 2, 0, 0, 6.28); ctx.stroke(); }
      if (p.buffs.rage > 0 && Math.random() < 0.4) Wd.parts.push({ kind: 'sq', x: fx + U.rand(-5, 5), y: p.y + U.rand(0, 20), vx: 0, vy: -40, life: 0.3, max: 0.3, c: '#ff3d4a', s: 1 });
      for (const d of Wd.drones) { const x = Math.round(d.x), y = Math.round(d.y); ctx.fillStyle = '#1a1020'; ctx.fillRect(x - 3, y - 2, 7, 5); ctx.fillStyle = d.buddy ? '#b48cff' : '#3df2ff'; ctx.fillRect(x - 2, y - 1, 5, 3); ctx.fillStyle = '#fff'; ctx.fillRect(x - 4 + (Math.floor(S.t * 20) % 2) * 8, y - 3, 1, 1); }
      for (let i = 0; i < sk('batons'); i++) { const a = p.batonA + i * 6.283 / sk('batons'), bx = fx + Math.cos(a) * 26, by = p.y + 10 + Math.sin(a) * 26; ctx.save(); ctx.translate(bx | 0, by | 0); ctx.rotate(a * 2); ctx.fillStyle = '#1a1020'; ctx.fillRect(-5, -2, 10, 4); ctx.fillStyle = '#e03a3a'; ctx.fillRect(-4, -1, 4, 2); ctx.fillStyle = '#ffd23f'; ctx.fillRect(0, -1, 4, 2); ctx.restore(); }
    }
    function drawBullets(ctx) {
      for (const b of Wd.pb) {
        const x = Math.round(b.x), y = Math.round(b.y);
        if (b.type === 'spray') { ctx.globalAlpha = b.life / b.max; ctx.fillStyle = b.color; const s = 2 + Math.round((1 - b.life / b.max) * 4); ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.globalAlpha = 1; continue; }
        if (b.type === 'flame') { const k2 = 1 - b.life / b.max; ctx.globalAlpha = b.life / b.max; ctx.fillStyle = k2 < 0.3 ? '#fff6c0' : k2 < 0.6 ? b.color : (b.color === '#e8f4ff' ? '#9ad8ff' : '#ff3d4a'); const s2 = 2 + Math.round(k2 * 5); ctx.fillRect(x - s2 / 2, y - s2 / 2, s2, s2); ctx.globalAlpha = 1; continue; }
        if (b.type === 'rocket') { const a = Math.atan2(b.vy, b.vx); ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#1a1020'; ctx.fillRect(-5, -2 - b.size / 3, 9, 4 + b.size / 1.5); ctx.fillStyle = b.color; ctx.fillRect(-4, -1 - b.size / 3, 7, 2 + b.size / 1.5); ctx.fillStyle = '#fff'; ctx.fillRect(2, -1, 2, 2); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-7, -1, 2, 2); ctx.restore(); continue; }
        if (b.type === 'grenade' || b.type === 'mine') { const armed = b.type === 'mine' && b.stuck && Math.floor(S.t * 6) % 2; ctx.fillStyle = '#1a1020'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = armed ? '#ffffff' : b.color; ctx.fillRect(x - 2, y - 2, 4, 4); if (b.type === 'mine') { ctx.fillStyle = RED; ctx.fillRect(x - 1, y - 4, 2, 1); } continue; }
        if (b.type === 'orbit') { ctx.fillStyle = '#1a1020'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = b.color; ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 1, 1); continue; }
        if (b.type === 'saw') { const a = b.t * 24; ctx.fillStyle = '#1a1020'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 6.28); ctx.fill(); ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.28); ctx.fill(); ctx.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const aa = a + i * 1.57; ctx.fillRect(x + Math.cos(aa) * 4 - 1 | 0, y + Math.sin(aa) * 4 - 1 | 0, 2, 2); } continue; }
        if (b.type === 'hole') { const r2 = 6 + Math.sin(b.t * 10); ctx.fillStyle = 'rgba(180,140,255,.25)'; ctx.beginPath(); ctx.arc(x, y, r2 + 8, 0, 6.28); ctx.fill(); ctx.fillStyle = '#1a0a2a'; ctx.beginPath(); ctx.arc(x, y, r2, 0, 6.28); ctx.fill(); ctx.strokeStyle = '#b48cff'; ctx.beginPath(); ctx.arc(x, y, r2 + 2, b.t * 6, b.t * 6 + 4); ctx.stroke(); continue; }
        if (b.spear) { const a = Math.atan2(b.vy, b.vx); ctx.strokeStyle = '#1a1020'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9); ctx.lineTo(x + Math.cos(a) * 4, y + Math.sin(a) * 4); ctx.stroke(); ctx.strokeStyle = b.color; ctx.lineWidth = 1; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(x + Math.cos(a) * 4 - 1 | 0, y + Math.sin(a) * 4 - 1 | 0, 2, 2); continue; }
        if (b.type === 'homing') { ctx.fillStyle = '#1a1020'; ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = b.color; ctx.fillRect(x - 1, y - 1, 3, 3); if (Math.random() < 0.3) Wd.parts.push({ kind: 'sq', x, y, vx: 0, vy: 0, life: 0.2, max: 0.2, c: b.color, s: 1 }); continue; }
        if (b.type === 'wave') {
          const dir = Math.sign(b.vx) || 1;
          ctx.globalAlpha = 0.35; ctx.fillStyle = b.color; ctx.fillRect(x - 6, y - 10, 12, 20); ctx.globalAlpha = 1;
          ctx.fillStyle = b.color; for (let i = -9; i <= 9; i++) { const ox = Math.round((1 - (i * i) / 81) * 6) * dir; ctx.fillRect(x + ox, y + i, 2, 1); }
          ctx.fillStyle = '#fff'; for (let i = -6; i <= 6; i++) { const ox = Math.round((1 - (i * i) / 36) * 5) * dir; ctx.fillRect(x + ox + dir, y + i, 1, 1); }
          continue;
        }
        if (b.type === 'boomer') { const a = b.spin; ctx.fillStyle = b.color; for (let i = 0; i < 3; i++) { const aa = a + i * 2.09; ctx.fillRect(x + Math.cos(aa) * 3 - 1 | 0, y + Math.sin(aa) * 3 - 1 | 0, 3, 3); } ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2); continue; }
        if (b.beam) { ctx.strokeStyle = b.color; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - b.vx * 0.02, y - b.vy * 0.02); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 2); continue; }
        if (b.type === 'bounce') { ctx.fillStyle = b.color; ctx.fillRect(x - 3, y - 1, 6, 2); ctx.fillRect(x - 2, y - 2, 4, 4); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 2, 1); continue; }
        ctx.fillStyle = '#1a1020'; ctx.fillRect(x - b.size / 2 - 1, y - b.size / 2 - 1, b.size + 2, b.size + 2);
        ctx.fillStyle = b.color; ctx.fillRect(x - b.size / 2, y - b.size / 2, b.size, b.size);
      }
      for (const e of Wd.eb) {
        const x = Math.round(e.x), y = Math.round(e.y);
        if (e.kind === 'balloon') { ctx.fillStyle = '#1a1020'; ctx.fillRect(x - 3, y - 3, 7, 7); ctx.fillStyle = e.color || '#5ab8ff'; ctx.fillRect(x - 2, y - 2, 5, 5); ctx.fillStyle = '#e0f4ff'; ctx.fillRect(x - 1, y - 1, 1, 1); }
        else if (e.kind === 'bullet' && e.color) { const r2 = e.r || 2; ctx.fillStyle = '#1a0006'; ctx.fillRect(x - r2 - 1, y - r2 - 1, r2 * 2 + 2, r2 * 2 + 2); ctx.fillStyle = e.color; ctx.fillRect(x - r2, y - r2, r2 * 2, r2 * 2); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y - 1, 1, 1); }
        else if (e.kind === 'bullet') { ctx.fillStyle = RED; ctx.fillRect(x - 3, y - 1, 6, 3); ctx.fillStyle = '#fff'; ctx.fillRect(x - 1, y, 2, 1); }
        else if (e.kind === 'bomb') { ctx.fillStyle = '#1a1020'; ctx.fillRect(x - 4, y - 4, 8, 8); ctx.fillStyle = e.landed && Math.floor(S.t * 14) % 2 ? RED : '#3a3a48'; ctx.fillRect(x - 3, y - 3, 6, 6); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x, y - 6, 1, 2); if (e.landed) { ctx.strokeStyle = REDA + '0.6)'; ctx.beginPath(); ctx.arc(x, y - 4, e.rad * (0.5 + 0.5 * U.clamp(e.ft / Math.max(0.01, e.fuse), 0, 1)), 0, 6.28); ctx.stroke(); } }
        else if (e.kind === 'beam') { const w = e.w * (e.life / e.max) + 1; ctx.strokeStyle = 'rgba(255,60,80,.5)'; ctx.lineWidth = w + 4; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x2, e.y2); ctx.stroke(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, w - 1); ctx.stroke(); ctx.lineWidth = 1; }
        else if (e.kind === 'missile') { ctx.save(); ctx.translate(x, y); ctx.rotate(e.ang); ctx.fillStyle = '#1a1020'; ctx.fillRect(-6, -3, 11, 6); ctx.fillStyle = '#c8c8d8'; ctx.fillRect(-5, -2, 9, 4); ctx.fillStyle = RED; ctx.fillRect(2, -2, 3, 4); ctx.fillStyle = Math.random() < 0.5 ? '#ff8a2a' : '#ffd23f'; ctx.fillRect(-8, -1, 3, 2); ctx.restore(); }
        else if (e.kind === 'wave') { ctx.fillStyle = 'rgba(255,90,60,.6)'; ctx.fillRect(x - 5, y - 7, 10, 14); ctx.fillStyle = '#ffd0a0'; ctx.fillRect(x - 2, y - 7, 4, 14); }
      }
      for (const f of Wd.fx) {
        if (f.kind === 'muzzle') { ctx.fillStyle = '#fff'; ctx.fillRect(f.x - 2 | 0, f.y - 2 | 0, 4, 4); ctx.fillStyle = f.c; ctx.fillRect(f.x - 3 | 0, f.y - 1 | 0, 6, 2); ctx.fillRect(f.x - 1 | 0, f.y - 3 | 0, 2, 6); }
        else if (f.kind === 'zap') { ctx.strokeStyle = Math.random() < 0.5 ? '#ffffff' : f.c; ctx.lineWidth = 2; ctx.beginPath(); f.pts.forEach((pt, i) => i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)); ctx.stroke(); ctx.lineWidth = 1; }
        else if (f.kind === 'rail') { const a = f.t / f.max; ctx.globalAlpha = a; ctx.strokeStyle = f.c; ctx.lineWidth = 1 + a * 4; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x2, f.y2); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.stroke(); ctx.globalAlpha = 1; }
        else if (f.kind === 'blast') { const a = f.t / f.max; ctx.globalAlpha = a * 0.8; ctx.fillStyle = '#fff6c0'; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.1 - a * 0.4), 0, 6.28); ctx.fill(); ctx.fillStyle = f.c; ctx.globalAlpha = a * 0.5; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (1.2 - a * 0.2), 0, 6.28); ctx.fill(); ctx.globalAlpha = 1; }
        else if (f.kind === 'ring') { ctx.strokeStyle = f.c; ctx.globalAlpha = Math.min(1, f.t * 4); ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.stroke(); ctx.globalAlpha = 1; }
      }
    }
    function drawParts(ctx) {
      for (const q of Wd.parts) {
        if (q.kind === 'ghost') continue;
        const a = q.life / q.max;
        if (q.kind === 'smoke') { ctx.globalAlpha = Math.min(1, a * 1.4) * 0.85; ctx.fillStyle = q.c; const s = Math.round(q.s * (1.6 - a * 0.6)); ctx.fillRect(Math.round(q.x - s / 2), Math.round(q.y - s / 2), s, s); }
        else { ctx.globalAlpha = Math.min(1, a * 2); ctx.fillStyle = q.c; ctx.fillRect(Math.round(q.x), Math.round(q.y), q.s, q.s); }
      }
      ctx.globalAlpha = 1;
    }
    function drawPrompts(ctx) {
      const p = Wd.player, pcx = p.x + 4, pfy = p.y + p.h;
      const key = '[' + k('interact') + ']';
      for (const it of Wd.pickups) if (it.kind === 'weapon' && Math.hypot(it.x - pcx, it.y - (pfy - 6)) < 18) {
        const def = JW.WEAPONS[it.weapon];
        const label = key + ' ' + def.name;
        const w = label.length * 4 + 6;
        ARC.panel(ctx, it.x - w / 2, it.y - 22, w, 11, { fill: '#160f2a', border: rarCol(def.r) });
        tiny(ctx, label, it.x, it.y - 19, '#ffffff', 'center');
        return;
      }
      for (const c of Wd.chests) if (!c.open && Math.abs(c.x + 7 - pcx) < 16 && Math.abs(c.y + 6 - (pfy - 6)) < 16) { ARC.panel(ctx, c.x - 8, c.y - 14, 30, 11, { fill: '#160f2a', border: '#ffd23f' }); tiny(ctx, key + ' OPEN', c.x + 7, c.y - 11, '#fff', 'center'); return; }
      for (const ped of Wd.pedestals) if (Math.abs(ped.x + 8 - pcx) < 14 && Math.abs(ped.y - pfy) < 14) {
        let name, desc, col = '#ffd23f', tag = null;
        if (ped.kind === 'skill') { if (ped.sold) return; name = JW.SKILLS[ped.skill].name; desc = JW.SKILLS[ped.skill].desc; col = ped.rar === 5 ? rarCol(5) : JW.SKILL_RARITY[ped.rar].color; const own = sk(ped.skill); tag = JW.SKILL_RARITY[ped.rar].name + (own ? '  OWNED x' + own : ''); }
        else if (ped.kind === 'med') { name = 'MEDKIT'; desc = 'Heals 1 hit. Hold up to ' + medMax() + '.'; }
        else { name = 'REROLL'; desc = 'New skills on the shelf.'; }
        const w = Math.max(name.length * 8, desc.length * 4, tag ? tag.length * 4 : 0) + 14;
        const x = U.clamp(ped.x + 8 - w / 2, Wd.cam.x + 4, Wd.cam.x + W - w - 4);
        ARC.panel(ctx, x, ped.y - 78, w, 30, { fill: '#160f2a', border: col });
        if (tag) { ARC.panel(ctx, x + 4, ped.y - 86, tag.length * 4 + 6, 9, { fill: col, border: col, shadow: 'rgba(0,0,0,.4)' }); tiny(ctx, tag, x + 7, ped.y - 84, '#1a1020'); }
        txt(ctx, name, x + w / 2, ped.y - 74, { color: col, align: 'center' });
        tiny(ctx, desc, x + w / 2, ped.y - 64, '#e8e0ff', 'center');
        tiny(ctx, key + ' BUY', x + w / 2, ped.y - 57 + 1, '#9cf26b', 'center');
        return;
      }
    }
    function drawOffscreen(ctx) {
      // arrows toward the exit / the remaining Johns
      const cam = Wd.cam;
      const arrow = (tx, ty, col) => {
        const sx = tx - cam.x, sy = ty - cam.y;
        if (sx > 0 && sx < W && sy > 0 && sy < H) return;
        const cx = U.clamp(sx, 10, W - 10), cy = U.clamp(sy, 22, H - 24);
        const a = Math.atan2(sy - H / 2, sx - W / 2);
        ctx.fillStyle = col;
        for (let i = 0; i < 4; i++) ctx.fillRect(Math.round(cx - Math.cos(a) * i - 1), Math.round(cy - Math.sin(a) * i - 1), 4 - i, 4 - i);
      };
      if (Wd.room.door.open && Wd.phase !== 'shop') arrow(Wd.room.door.x + 10, Wd.room.door.y + 15, Math.floor(S.t * 4) % 2 ? '#9cf26b' : '#ffffff');
      else if (aliveCount() <= 3) for (const j of Wd.johns) if (!j.dead && !j.minion && !j.demo) arrow(j.x + j.w / 2, j.y + j.h / 2, j.type === 'golden' ? '#ffd23f' : '#ff6a72');
    }
    function drawHUD(ctx) {
      const p = Wd.player;
      // hits
      for (let i = 0; i < p.maxHp; i++) ctx.drawImage(i < p.hp ? ICON.heart : ICON.heartE, 6 + i * 10, 6);
      let hx = 8 + p.maxHp * 10;
      if (p.shield) { ctx.drawImage(ICON.shield, hx, 5); hx += 12; }
      ctx.drawImage(ICON.med, 6, 17); tiny(ctx, 'x' + p.medkits, 17, 18, p.medkits ? '#ffffff' : '#7a7088');
      const buffs = [];
      for (const k2 in p.buffs) if (p.buffs[k2] > 0) buffs.push([JW.POWERUPS[k2].name.split(' ')[0] + ' ' + Math.ceil(p.buffs[k2]), JW.POWERUPS[k2].color]);
      if (sk('aegis')) buffs.push([p.aegisT > 0 ? 'HALO ' + Math.ceil(p.aegisT) : 'HALO', p.aegisT > 0 ? '#7a6a8a' : '#ff4fd8']);
      if (p.speedT > 0) buffs.push(['SPD', '#ff8a2a']);
      if (p.magnetT > 0) buffs.push(['MAG', '#ff4ad8']);
      if (p.highT > 0) buffs.push(['HIGH', '#9cf26b']);
      if (Wd.slowT > 0) buffs.push(['SLOW-MO', '#ffd23f']);
      let bxp = 32; buffs.forEach(b => { tiny(ctx, b[0], bxp, 18, b[1]); bxp += b[0].length * 4 + 6; });
      if (Wd.phase === 'tutorial' && !dlg) { tiny(ctx, 'TRAINING', 6, 28, '#8d82ad'); }
      // johns counter
      if (Wd.phase !== 'shop' && Wd.phase !== 'tutorial') {
        const cx = W / 2;
        ARC.panel(ctx, cx - 50, 3, 100, 22, { fill: 'rgba(16,10,30,.85)', border: '#3a2d63' });
        txt(ctx, 'JOHNS ' + Wd.defeated + '/7', cx, 6, { color: Wd.defeated >= 7 ? '#9cf26b' : '#ffffff', align: 'center' });
        for (let i = 0; i < 7; i++) ctx.drawImage(i < Wd.defeated ? ICON.johnHeadX : ICON.johnHead, cx - 34 + i * 10, 15, 8, 8);
        tiny(ctx, 'ROOM ' + R.room, cx, 28, '#8d82ad', 'center');
      } else if (Wd.phase === 'shop') { txt(ctx, "JAYSON'S SHOP", W / 2, 6, { color: '#ffd23f', align: 'center', shadow: '#000' }); }
      // score
      txt(ctx, U.fmtNum(R.score).padStart(7, ' '), W - 6, 6, { color: '#ffffff', align: 'right', shadow: '#000' });
      ctx.drawImage(ICON.token, W - 36, 17); tiny(ctx, String(R.tokens), W - 27, 18, '#ffd23f');
      if (p.combo > 1) {
        const a = U.clamp(p.comboT / 2, 0, 1);
        txt(ctx, 'x' + p.combo, W - 6, 28, { color: p.combo >= 8 ? '#ff3d7f' : '#ffd23f', align: 'right', scale: p.combo >= 5 ? 2 : 1, outline: '#000' });
        ctx.fillStyle = '#3a2d63'; ctx.fillRect(W - 46, 26 + (p.combo >= 5 ? 18 : 10), 40, 2);
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(W - 46, 26 + (p.combo >= 5 ? 18 : 10), 40 * a, 2);
      }
      // boss bar
      if (Wd.boss && !Wd.boss.dead && Wd.boss.state !== 'spawn') {
        const b = Wd.boss, bw = 160, x = W / 2 - bw / 2, y = H - 18;
        let ratio = b.hp / b.maxHp;
        if (b.type === 'cyborg') { const ps = Object.values(b.parts); ratio = ps.reduce((a, q) => a + Math.max(0, q.hp), 0) / ps.reduce((a, q) => a + q.maxHp, 0); }
        ARC.panel(ctx, x - 2, y - 10, bw + 4, 16, { fill: '#1a0810', border: '#ff3d4a' });
        tiny(ctx, JW.BOSS_NAMES[b.type] || 'BOSS', x + 2, y - 7, '#ffd23f');
        if (b.type === 'cyborg') { const left = cyAlive(b).length; tiny(ctx, left + ' PARTS LEFT', x + bw - 2, y - 7, '#ff8a8a', 'right'); }
        ctx.fillStyle = '#3a0a12'; ctx.fillRect(x, y, bw, 4);
        ctx.fillStyle = '#ff3d4a'; ctx.fillRect(x, y, bw * Math.max(0, ratio), 4);
        ctx.fillStyle = '#ff9aa0'; ctx.fillRect(x, y, bw * Math.max(0, ratio), 1);
      }
      // weapons
      const w = p.weapons[p.cur];
      if (w) {
        const def = JW.WEAPONS[w.key], col = rarCol(def.r);
        ARC.panel(ctx, 4, H - 26, 128, 22, { fill: 'rgba(16,10,30,.88)', border: col });
        ctx.drawImage(SPR.weapons[w.key], 8, H - 22, 24, 14);
        tiny(ctx, def.name.slice(0, 21), 36, H - 22, col);
        if (w.reloadT > 0) { const t = 1 - w.reloadT / reloadOf(def); ctx.fillStyle = '#3a2d63'; ctx.fillRect(36, H - 13, 60, 3); ctx.fillStyle = '#ffffff'; ctx.fillRect(36, H - 13, 60 * t, 3); tiny(ctx, 'RELOAD', 100, H - 14, '#ffffff'); }
        else tiny(ctx, w.ammo === Infinity ? 'INF' : w.ammo + '/' + magOf(def), 36, H - 13, '#ffffff');
        if (def.special === 'timeslow') { const c = p.watchCharge / def.cd; ctx.fillStyle = '#3a2d63'; ctx.fillRect(80, H - 12, 44, 2); ctx.fillStyle = c >= 1 ? (Math.floor(S.t * 6) % 2 ? '#ffd23f' : '#fff') : '#c79a1e'; ctx.fillRect(80, H - 12, 44 * c, 2); }
        const o = p.weapons[1 - p.cur];
        if (o) { ARC.panel(ctx, 136, H - 20, 26, 16, { fill: 'rgba(16,10,30,.75)', border: rarCol(JW.WEAPONS[o.key].r) }); ctx.drawImage(SPR.weapons[o.key], 143, H - 16); tiny(ctx, k('swapPrev'), 166, H - 15, '#8d82ad'); }
      }
    }
    function drawBanner(ctx, b) {
      const t = b.t, inA = U.clamp(t / 0.25, 0, 1), outA = U.clamp((b.dur - t) / 0.3, 0, 1), a = Math.min(inA, outA);
      const y = 70 + (1 - U.easeOutBack(inA)) * -30;
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgba(10,4,20,.7)'; ctx.fillRect(0, y - 6, W, b.sub ? 34 : 24);
      ctx.fillStyle = b.color || '#ff3d7f'; ctx.fillRect(0, y - 6, W, 1); ctx.fillRect(0, y + (b.sub ? 27 : 17), W, 1);
      txt(ctx, b.text, W / 2, y, { color: b.color || '#ffffff', align: 'center', scale: 2, outline: '#000' });
      if (b.sub) tiny(ctx, b.sub, W / 2, y + 19, '#e8e0ff', 'center');
      ctx.globalAlpha = 1;
    }
    function drawCard(ctx, c) {
      const t = c.t, a = U.clamp(Math.min(t / 0.15, (2.6 - t) / 0.3), 0, 1);
      ctx.globalAlpha = a;
      const x = W / 2 - 90, y = H - 70;
      if (c.skill) {
        const s = JW.SKILLS[c.skill], col = s.r === 5 ? rarCol(5) : JW.SKILL_RARITY[s.r].color;
        ARC.panel(ctx, x, y, 180, 30, { fill: '#160f2a', border: col });
        tiny(ctx, JW.SKILL_RARITY[s.r].name + ' SKILL  x' + sk(c.skill), W / 2, y + 4, col, 'center');
        txt(ctx, s.name, W / 2, y + 11, { color: col, align: 'center' });
        tiny(ctx, s.desc, W / 2, y + 22, '#e8e0ff', 'center');
      } else {
        const def = JW.WEAPONS[c.key], r = JW.RARITY[def.r], col = rarCol(def.r);
        ARC.panel(ctx, x, y, 180, def.blurb ? 44 : 36, { fill: '#160f2a', border: col });
        ctx.drawImage(SPR.weapons[c.key], x + 6, y + 6, 36, 21);
        tiny(ctx, r.name, x + 48, y + 5, col);
        if (def.blurb) tiny(ctx, def.blurb, W / 2, y + 34, col, 'center');
        txt(ctx, def.name.length > 16 ? def.name.split(' ').slice(0, 2).join(' ') : def.name, x + 48, y + 12, { color: '#ffffff' });
        const rate = (1 / def.rate).toFixed(1);
        tiny(ctx, 'DMG ' + (def.dmg || def.edmg) + '  RATE ' + rate + '/S  MAG ' + (def.mag === Infinity ? 'INF' : def.mag), x + 48, y + 24, '#c8bce8');
        if (def.r >= 4) { ctx.fillStyle = '#ffd23f'; for (let i = 0; i < 4; i++) { const sx = x + ((S.t * 90 + i * 45) % 180); ctx.fillRect(sx | 0, y + 1, 2, 1); } }
      }
      ctx.globalAlpha = 1;
    }
    function drawTaskPrompt(ctx, pr) {
      const w = pr.text.length * 8 + 20;
      const y = 40;
      ARC.panel(ctx, W / 2 - w / 2, y, w, 18, { fill: pr.done ? '#1a3a20' : '#160f2a', border: pr.done ? '#9cf26b' : '#ffd23f' });
      txt(ctx, pr.done ? 'NICE!' : pr.text, W / 2, y + 5, { color: pr.done ? '#9cf26b' : '#ffffff', align: 'center' });
    }
    function drawCrosshair(ctx) {
      const m = input.mouse;
      const p = Wd.player;
      if (p.aimSrc === 'mouse' && m.inside) {
        const x = Math.round(m.x), y = Math.round(m.y);
        ctx.fillStyle = '#000'; ctx.fillRect(x - 5, y - 1, 11, 3); ctx.fillRect(x - 1, y - 5, 3, 11);
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 4, y, 3, 1); ctx.fillRect(x + 2, y, 3, 1); ctx.fillRect(x, y - 4, 1, 3); ctx.fillRect(x, y + 2, 1, 3);
      } else if (p.aimSrc === 'auto' || p.aimSrc === 'pad') {
        const x = Math.round(p.x + 4 + Math.cos(p.ang) * 30 - Wd.cam.x), y = Math.round(p.y + 5 + Math.sin(p.ang) * 30 - Wd.cam.y);
        ctx.fillStyle = '#3df2ff'; ctx.fillRect(x - 1, y - 1, 3, 3);
      }
    }
    function drawPause(ctx) {
      ctx.fillStyle = 'rgba(6,3,14,.72)'; ctx.fillRect(0, 0, W, H);
      txt(ctx, 'PAUSED', W / 2, 62, { color: '#ffd23f', align: 'center', scale: 2, outline: '#2a0a20' });
      const items = pauseItems();
      ARC.panel(ctx, W / 2 - 80, 88, 160, items.length * 14 + 10, { fill: '#160f2a', border: '#ff3d7f' });
      ARC.drawMenu(ctx, items, S.pauseSel, W / 2, 94, { gap: 14 });
      if (R && !R.tutorial) tiny(ctx, JW.DIFFS[R.dk].name + '  ROOM ' + R.room + '  SCORE ' + U.fmtNum(R.score), W / 2, H - 14, '#8d82ad', 'center');
    }
    function drawGameover(ctx) {
      const go = S.go;
      ctx.fillStyle = '#0a0614'; ctx.fillRect(0, 0, W, H);
      drawEmbers(ctx);
      if (go.stage === 'summary') {
        txt(ctx, 'RUN SUMMARY', W / 2, 10, { color: '#ffd23f', align: 'center', scale: 2, outline: '#2a0a20' });
        txt(ctx, JW.DIFFS[R.dk].name, W / 2, 30, { color: '#3df2ff', align: 'center' });
        const rows = [
          ['SCORE', U.fmtNum(R.score)], ['ROOM REACHED', String(R.room)], ['ROOMS CLEARED', String(R.roomTimes.length)],
          ['BEST COMBO', 'x' + R.bestCombo], ['LEGENDARIES', String(R.legendaries)], ['RUN TIME', U.fmtTime(R.time)], ['FAV', go.fav]
        ];
        rows.forEach((r, i) => {
          if (go.t < 0.2 + i * 0.1) return;
          const col = i % 2, y = 46 + (i >> 1) * 12, x0 = col ? 208 : 20, x1 = col ? 380 : 192;
          txt(ctx, r[0], x0, y, { color: '#8d82ad' });
          if (r[1].length > 12) tiny(ctx, r[1], x1, y + 1, '#ffffff', 'right'); else txt(ctx, r[1], x1, y, { color: '#ffffff', align: 'right' });
        });
        ctx.fillStyle = '#3a2d63'; ctx.fillRect(200, 44, 1, 46);
        // Johns by type
        const byKills = Object.keys(R.kills).filter(t2 => SPR.johns[t2] && t2 !== 'cyborg').sort((a2, b2) => R.kills[b2] - R.kills[a2]);
        const types = byKills.length >= 4 ? byKills.slice(0, 9) : ['regular', 'jogger', 'lobber', 'shield', 'sniper', 'splitter', 'teleport', 'golden', 'big'];
        if (go.t > 1) {
          tiny(ctx, 'JOHNS DEFEATED: ' + R.killsTotal, W / 2, 100, '#e8e0ff', 'center');
          if (R.kills.cyborg) tiny(ctx, 'CYBORG JOHNS SCRAPPED: ' + R.kills.cyborg, W / 2, 110, '#ff8a8a', 'center');
          types.forEach((tp, i) => { const x = 40 + i * 37, y = 170; SPR.draw(ctx, SPR.johns[tp], 'idle', 0, x, y - (JW.JOHNS[tp].boss ? -2 : 0), false, (R.kills[tp] || 0) ? null : '#2a2040'); tiny(ctx, 'x' + (R.kills[tp] || 0), x, y + 4, (R.kills[tp] || 0) ? '#ffd23f' : '#4a4060', 'center'); });
        }
        if (go.rank >= 0 && Math.floor(S.t * 4) % 2) txt(ctx, 'NEW HIGH SCORE!', W / 2, 196, { color: '#ff3d7f', align: 'center', outline: '#000' });
        if (go.t > 0.8) tiny(ctx, 'PRESS ENTER', W / 2, H - 9, Math.floor(S.t * 2) % 2 ? '#ffffff' : '#8d82ad', 'center');
      } else if (go.stage === 'initials') {
        txt(ctx, 'NEW HIGH SCORE!', W / 2, 40, { color: '#ffd23f', align: 'center', scale: 2, outline: '#ff3d7f' });
        txt(ctx, U.fmtNum(R.score), W / 2, 70, { color: '#ffffff', align: 'center' });
        txt(ctx, 'ENTER YOUR INITIALS', W / 2, 96, { color: '#3df2ff', align: 'center' });
        go.initials.render(ctx, W / 2, 124);
        tiny(ctx, 'TYPE LETTERS OR USE ARROWS   ENTER TO CONFIRM', W / 2, 176, '#8d82ad', 'center');
      } else {
        drawScores(ctx, R.dk, go.entryIdx != null ? go.entryIdx : -1);
        ARC.drawMenu(ctx, ['PLAY AGAIN', 'MAIN MENU'], S.sel, W / 2, 196, { gap: 12 });
      }
    }

    return {
      update, render,
      autoPause() { if (S.scene === 'play' && !S.paused) { S.paused = true; S.pauseSel = 0; } },
      isPaused() { return S.paused || S.scene !== 'play'; },
      destroy() { audio.music(null); }
    };
  }

  /* ======================= Hub cabinet art ======================= */
  function marquee(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2a0a1a'); g.addColorStop(1, '#5a1a2a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ffd23f'; for (let y = -10; y < 10; y++) { const hw = Math.sqrt(100 - y * y); if (y > 1 && y % 4 < 2) continue; ctx.fillRect(w - 22 - hw, 24 + y, hw * 2, 1); }
    ARC.text(ctx, '7', 6, 5, { color: '#ff6a3a', outline: '#000' });
    ARC.text(ctx, 'JOHNS,', 16, 5, { color: '#e8eeff', outline: '#000' });
    ARC.text(ctx, '1', 6, 19, { color: '#3da8ff', outline: '#000' });
    ARC.text(ctx, 'WILL', 16, 19, { color: '#e8eeff', outline: '#000' });
  }
  function attract(ctx, t) {
    const area = JW.AREAS[Math.floor(t / 8) % JW.AREAS.length];
    const art = JW.art(area);
    ctx.drawImage(art.sky, 0, 0);
    ctx.drawImage(art.far, -((t * 6) % 512), -60);
    ctx.drawImage(art.mid, -((t * 14) % 512), -50);
    for (let x = 0; x < 160; x += 16) { ctx.drawImage(art.top[(x / 16) % 3], x, 74); ctx.drawImage(art.solid[(x / 16 + 1) % 3], x, 90 - 0); }
    ctx.drawImage(art.one, 50, 46); ctx.drawImage(art.one, 66, 46);
    const cyc = t % 4;
    const wx = 30 + Math.sin(t * 0.9) * 18;
    SPR.draw(ctx, SPR.willArmed, Math.abs(Math.cos(t * 0.9)) > 0.3 ? 'run' : 'idle', Math.floor(t * 12), wx, 74, Math.cos(t * 0.9) < 0);
    SPR.drawAimArm(ctx, wx - 1, 57, 0, false, 'pea', 0);
    for (let i = 0; i < 3; i++) {
      const jx = 100 + i * 20 + Math.sin(t * 2 + i) * 4;
      const types = ['regular', 'jogger', 'shield'];
      SPR.draw(ctx, SPR.johns[types[i]], 'walk', Math.floor(t * 7 + i), jx, 74, true);
      if (i === 0 && cyc > 2) { ctx.fillStyle = 'rgba(255,59,74,.35)'; ctx.fillRect(jx - 40, 56, 36, 18); ctx.fillStyle = '#ff2a3a'; ctx.fillRect(jx - 5, 42, 10, 9); ARC.text(ctx, '!', jx - 4, 43, { color: '#fff' }); }
    }
    for (let i = 0; i < 3; i++) { const bx = (wx + 12 + ((t * 200 + i * 40) % 70)); if (bx < 96) { ctx.fillStyle = '#9cf26b'; ctx.fillRect(bx | 0, 58, 2, 2); } }
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, 160, 14);
    ARC.tiny(ctx, 'JOHNS 3/7', 4, 5, '#ffffff');
    ARC.tiny(ctx, U.fmtNum(1200 + Math.floor(t * 37) % 4000), 156, 5, '#ffd23f', 'right');
    if (Math.floor(t * 2) % 2) ARC.tiny(ctx, 'PRESS START', 80, 80, '#ffffff', 'center');
  }
  function pb() {
    const js = ARC.save.johns;
    const all = Object.values(js.highs).flat();
    if (!all.length && !js.bestRoom) return 'NO RUNS YET';
    const best = all.reduce((m, e) => Math.max(m, e.score), 0);
    return 'BEST <b>' + U.fmtNum(best) + '</b> · ROOM <b>' + (js.bestRoom || 0) + '</b>';
  }
  ARC.games.johns = { id: 'johns', title: '7 JOHNS, 1 WILL', color: '#ff6a3a', tagline: 'Seven Johns per room. One Will. Read the red lines.', marquee, attract, pb, create };
})();
