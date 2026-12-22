/* 7 Johns, 1 Will — data tables, procedural rooms from hand-built chunks, and area art */
(function () {
  'use strict';
  const ARC = window.ARC, U = ARC.U, SPR = ARC.SPR;
  const JW = ARC.JW = {};
  const TS = JW.TS = 16;

  /* ================= Difficulty ================= */
  JW.DIFFS = {
    warmup: { key: 'warmup', name: 'WARM-UP', sub: 'Easy', hits: 7, tele: 1.35, speed: 0.8, medkit: 1.3, score: 0.75, elite: 0.5, boss: 10, hazard: 0.7, shopMed: 3, desc: ['Long telegraphs, 7 hits,', 'slower Johns. Score x0.75'] },
    race: { key: 'race', name: 'RACE PACE', sub: 'Normal', hits: 5, tele: 1.0, speed: 1.0, medkit: 1.0, score: 1, elite: 1, boss: 10, hazard: 1, shopMed: 3, desc: ['The standard game.', 'Score x1'] },
    hill: { key: 'hill', name: 'HILL REPEATS', sub: 'Hard', hits: 5, tele: 0.75, speed: 1.12, medkit: 0.6, score: 1.5, elite: 1.7, boss: 10, hazard: 1.25, shopMed: 2, desc: ['Shorter telegraphs, more', 'elites, fewer medkits. x1.5'] },
    state: { key: 'state', name: 'STATE FINALS', sub: 'Nightmare', hits: 5, tele: 0.62, speed: 1.18, medkit: 0.5, score: 2.5, elite: 2.2, boss: 5, hazard: 2.2, shopMed: 1, desc: ['Boss every 5 rooms, hazards', 'everywhere, 1 medkit/shop. x2.5'] }
  };
  JW.DIFF_ORDER = ['warmup', 'race', 'hill', 'state'];

  /* ================= Johns ================= */
  JW.JOHNS = {
    // vol = how volatile a John is (1 calm .. 5 wild). Deeper runs quietly favor the wild ones.
    regular: { name: 'REGULAR JOHN', hp: 3, spd: 46, pts: 100, tok: [1, 2], atk: 'lunge', range: 40, w: 8, h: 20, vol: 1 },
    jogger: { name: 'JOGGER JOHN', hp: 2.4, spd: 100, pts: 150, tok: [1, 2], atk: 'charge', range: 120, w: 8, h: 20, vol: 2 },
    lobber: { name: 'LOBBER JOHN', hp: 3, spd: 34, pts: 200, tok: [1, 3], atk: 'lob', keep: 110, w: 8, h: 20, vol: 2 },
    shield: { name: 'SHIELD JOHN', hp: 4, spd: 34, pts: 250, tok: [2, 3], atk: 'bash', range: 34, w: 8, h: 20, vol: 2 },
    sniper: { name: 'SNIPER JOHN', hp: 2.4, spd: 28, pts: 300, tok: [2, 3], atk: 'snipe', keep: 170, w: 8, h: 20, vol: 3 },
    splitter: { name: 'SPLITTER JOHN', hp: 4, spd: 48, pts: 300, tok: [2, 3], atk: 'lunge', range: 40, w: 8, h: 20, split: true, vol: 3 },
    teleport: { name: 'TELEPORT JOHN', hp: 3, spd: 0, pts: 400, tok: [2, 4], atk: 'blink', w: 8, h: 20, vol: 4 },
    sprinkler: { name: 'SPRINKLER JOHN', hp: 3.4, spd: 24, pts: 300, tok: [2, 3], atk: 'radial', keep: 90, w: 8, h: 20, vol: 3 },
    coach: { name: 'COACH JOHN', hp: 4, spd: 30, pts: 400, tok: [2, 4], atk: 'whistle', keep: 150, w: 8, h: 20, vol: 3 },
    bomber: { name: 'BOMBER JOHN', hp: 3, spd: 36, pts: 350, tok: [2, 3], atk: 'bomb', keep: 120, w: 8, h: 20, vol: 3 },
    hurdler: { name: 'HURDLER JOHN', hp: 3.2, spd: 70, pts: 350, tok: [2, 3], atk: 'leap', range: 170, w: 8, h: 20, vol: 4 },
    jetpack: { name: 'JETPACK JOHN', hp: 2.8, spd: 70, pts: 450, tok: [2, 4], atk: 'fly', keep: 120, w: 8, h: 20, vol: 4, fly: true },
    linebacker: { name: 'LINEBACKER JOHN', hp: 8, spd: 40, pts: 500, tok: [3, 4], atk: 'tackle', range: 150, w: 10, h: 22, vol: 4, heavy: true },
    phantom: { name: 'PHANTOM JOHN', hp: 3, spd: 62, pts: 500, tok: [3, 4], atk: 'lunge', range: 44, w: 8, h: 20, vol: 5, cloak: true },
    laser: { name: 'LASER JOHN', hp: 3, spd: 24, pts: 600, tok: [3, 5], atk: 'beam', keep: 190, w: 8, h: 20, vol: 3.5 },
    golden: { name: 'GOLDEN JOHN', hp: 5, spd: 92, pts: 1000, tok: [8, 12], atk: 'flee', w: 8, h: 20 },
    mini: { name: 'MINI JOHN', hp: 1.4, spd: 72, pts: 0, tok: [0, 1], atk: 'lunge', range: 30, w: 6, h: 14 },
    // bosses
    big: { name: 'BIG JOHN', hp: 70, spd: 40, pts: 5000, tok: [20, 25], atk: 'boss', w: 22, h: 44, boss: true, heavy: true },
    hydra: { name: 'HYDRA JOHN', hp: 54, spd: 46, pts: 5000, tok: [16, 20], atk: 'boss', w: 22, h: 44, boss: true, heavy: true },
    hydrakid: { name: 'HYDRA SPROUT', hp: 9, spd: 62, pts: 500, tok: [2, 3], atk: 'lunge', range: 46, w: 12, h: 28 },
    rocket: { name: 'ROCKET JOHN', hp: 62, spd: 90, pts: 6000, tok: [20, 26], atk: 'rocket', w: 22, h: 44, boss: true, heavy: true, fly: true },
    cyborg: { name: 'CYBORG JOHN', hp: 1, spd: 0, pts: 25000, tok: [40, 50], atk: 'cyborg', w: 150, h: 184, boss: true, heavy: true },
    cpart: { name: 'CYBORG PART', hp: 40, spd: 0, pts: 2000, tok: [4, 6], atk: 'none', w: 10, h: 10, heavy: true }
  };
  JW.JOHN_UNLOCK = [['regular', 1], ['jogger', 1], ['lobber', 2], ['shield', 3], ['sniper', 4], ['splitter', 6], ['sprinkler', 7], ['teleport', 8], ['coach', 9], ['bomber', 10], ['hurdler', 11], ['jetpack', 12], ['linebacker', 14], ['phantom', 16], ['laser', 18]];
  // boss rooms rotate; every 30th room is always Cyborg John
  JW.BOSS_ROTATION = ['big', 'hydra', 'rocket'];
  JW.bossFor = function (n, every) { if (n % 30 === 0) return 'cyborg'; let i = 0; for (let k = every; k < n; k += every) if (k % 30) i++; return JW.BOSS_ROTATION[i % JW.BOSS_ROTATION.length]; };
  JW.BOSS_NAMES = { big: 'BIG JOHN', hydra: 'HYDRA JOHN', rocket: 'ROCKET JOHN', cyborg: 'CYBORG JOHN' };

  /* ================= Weapons ================= */
  JW.RARITY = [
    { name: 'COMMON', color: '#c4c4d4', sfx: 'shoot-common' },
    { name: 'UNCOMMON', color: '#5fd35f', sfx: 'shoot-uncommon' },
    { name: 'RARE', color: '#4aa8ff', sfx: 'shoot-rare' },
    { name: 'EPIC', color: '#c86bff', sfx: 'shoot-epic' },
    { name: 'LEGENDARY', color: '#ffd23f', sfx: 'shoot-legendary' },
    { name: 'MYTHIC', color: '#ff4fd8', sfx: 'shoot-mythic', rainbow: true }
  ];
  JW.WEAPONS = {
    pea: { name: 'PEA BLASTER', r: 0, rate: 0.2, dmg: 1, spd: 300, spread: 0.04, mag: Infinity, reload: 0, type: 'bullet', size: 2, color: '#9cf26b', life: 0.9 },
    band: { name: 'RUBBER BAND LAUNCHER', r: 0, rate: 0.28, dmg: 1.5, spd: 360, spread: 0.02, mag: 14, reload: 0.9, type: 'bullet', size: 2, color: '#ff5a8a', pierce: 1, life: 0.8 },
    dart: { name: 'FOAM DART REPEATER', r: 1, rate: 0.085, dmg: 0.65, spd: 330, spread: 0.12, mag: 32, reload: 1.2, type: 'bullet', size: 2, color: '#ff8a1a', life: 0.8 },
    frisbee: { name: 'FRISBEE THROWER', r: 1, rate: 0.42, dmg: 2.2, spd: 240, spread: 0, mag: 6, reload: 1.1, type: 'bounce', bounces: 4, pierce: 2, size: 4, color: '#ff4ad8', life: 2.2 },
    ricochet: { name: 'RICOCHET LASER', r: 2, rate: 0.22, dmg: 1.7, spd: 520, spread: 0.02, mag: 18, reload: 1.0, type: 'bounce', bounces: 2, size: 2, color: '#7ad8ff', life: 1.1, beam: true },
    boomer: { name: 'BOOMERANG SPIKES', r: 2, rate: 0.5, dmg: 2.4, spd: 300, spread: 0, mag: 5, reload: 1.0, type: 'boomer', pierce: 99, size: 5, color: '#ff8a1a', life: 1.6 },
    spray: { name: 'SEA SALT SPRAY CANNON', r: 3, rate: 0.05, dmg: 0.4, spd: 210, spread: 0.35, count: 2, mag: 70, reload: 1.4, type: 'spray', life: 0.34, color: '#cfeeff', slow: true },
    baton: { name: 'RELAY BATON LIGHTNING', r: 3, rate: 0.38, dmg: 2.6, mag: 10, reload: 1.3, type: 'chain', range: 170, chains: 3, color: '#ffe95a' },
    kick: { name: 'FINAL KICK', r: 4, rate: 0.5, dmg: 4.5, spd: 330, spread: 0, mag: 8, reload: 1.0, type: 'wave', pierce: 99, size: 10, color: '#ffd23f', life: 0.9 },
    watch: { name: 'GOLDEN STOPWATCH', r: 4, rate: 0.16, dmg: 1.5, spd: 380, spread: 0.03, mag: 24, reload: 0.9, type: 'bullet', pierce: 1, size: 2, color: '#ffe066', life: 0.9, special: 'timeslow', cd: 12 },
    // ---- common ----
    whistle: { name: 'WHISTLE POPPER', r: 0, rate: 0.14, dmg: 0.8, spd: 340, spread: 0.08, mag: 24, reload: 0.9, type: 'bullet', size: 2, color: '#e0e0ff', life: 0.7 },
    chalk: { name: 'CHALK CHUCKER', r: 0, rate: 0.3, dmg: 1.4, spd: 300, spread: 0.03, mag: 12, reload: 1.0, type: 'bullet', size: 3, color: '#f4f4f4', life: 0.9, pierce: 2 },
    pingpong: { name: 'PING PONG PADDLE', r: 0, rate: 0.24, dmg: 1.1, spd: 320, spread: 0.05, mag: 16, reload: 0.9, type: 'bounce', bounces: 3, size: 2, color: '#ffffff', life: 1.4 },
    shuttle: { name: 'SHUTTLECOCK SLINGER', r: 0, rate: 0.4, dmg: 1.0, spd: 260, spread: 0.02, mag: 10, reload: 1.0, type: 'bullet', size: 3, color: '#fff6d0', life: 1.0, split: { n: 3, t: 0.22, arc: 0.5 } },
    clicker: { name: 'PEN CLICKER', r: 0, rate: 0.42, dmg: 1.0, spd: 380, spread: 0.03, mag: 18, reload: 1.0, type: 'bullet', size: 2, color: '#3a7aff', life: 0.8, burst: 3 },
    // ---- uncommon ----
    stapler: { name: 'STAPLER SMG', r: 1, rate: 0.07, dmg: 0.55, spd: 400, spread: 0.1, mag: 40, reload: 1.3, type: 'bullet', size: 2, color: '#c8c8d8', life: 0.7 },
    scatter: { name: 'SCATTER SNEAKER', r: 1, rate: 0.6, dmg: 0.9, spd: 330, spread: 0.28, count: 6, mag: 6, reload: 1.2, type: 'bullet', size: 2, color: '#ff8a3a', life: 0.38 },
    balloon: { name: 'WATER BALLOON BOMBS', r: 1, rate: 0.55, dmg: 1.2, spd: 240, spread: 0.02, mag: 8, reload: 1.2, type: 'grenade', size: 4, color: '#5ab8ff', life: 1.4, explode: 28, edmg: 2.2, slow: true },
    homework: { name: 'HOMEWORK HOMERS', r: 1, rate: 0.3, dmg: 1.1, spd: 220, spread: 0.3, mag: 14, reload: 1.1, type: 'homing', home: 5, size: 3, color: '#ffffff', life: 1.8 },
    tennis: { name: 'TENNIS SERVER', r: 1, rate: 0.32, dmg: 1.5, spd: 380, spread: 0.02, mag: 12, reload: 1.0, type: 'bounce', bounces: 5, size: 3, color: '#d8ff3a', life: 1.8, knock: 80 },
    hurdlemine: { name: 'HURDLE MINES', r: 1, rate: 0.45, dmg: 0, spd: 200, spread: 0.05, mag: 6, reload: 1.4, type: 'mine', size: 4, color: '#ff3d4a', life: 12, explode: 34, edmg: 4 },
    // ---- rare ----
    cleat: { name: 'CLEAT ROCKET', r: 2, rate: 0.7, dmg: 2, spd: 280, spread: 0, mag: 5, reload: 1.4, type: 'rocket', size: 3, color: '#ff6a2a', life: 1.4, explode: 36, edmg: 3.4 },
    javelin: { name: 'JAVELIN TOSS', r: 2, rate: 0.65, dmg: 5, spd: 420, spread: 0, mag: 4, reload: 1.2, type: 'bullet', size: 3, color: '#e8d0a0', life: 1.4, pierce: 99, grav: 260, spear: true },
    pepper: { name: 'PEPPER FLAMER', r: 2, rate: 0.05, dmg: 0.25, spd: 190, spread: 0.22, count: 2, mag: 80, reload: 1.5, type: 'flame', life: 0.32, color: '#ff7a2a', burn: 2.2 },
    orbiter: { name: 'ORBIT RINGS', r: 2, rate: 0.9, dmg: 1.6, spd: 0, spread: 0, count: 3, mag: 3, reload: 1.8, type: 'orbit', size: 4, color: '#9cf26b', life: 5, pierce: 99 },
    pointer: { name: 'LASER POINTER RAIL', r: 2, rate: 0.55, dmg: 2.4, mag: 6, reload: 1.3, type: 'rail', range: 360, color: '#ff3d4a' },
    discus: { name: 'DISCUS SAW', r: 2, rate: 0.6, dmg: 1.4, spd: 180, spread: 0, mag: 4, reload: 1.3, type: 'saw', bounces: 8, pierce: 99, size: 6, color: '#c8c8d8', life: 3.2 },
    // ---- epic ----
    confetti: { name: 'CLUSTER CONFETTI', r: 3, rate: 0.8, dmg: 2, spd: 260, spread: 0, mag: 4, reload: 1.5, type: 'rocket', size: 4, color: '#ff4ad8', life: 1.2, explode: 30, edmg: 2.8, cluster: 6 },
    icebath: { name: 'ICE BATH BLASTER', r: 3, rate: 0.12, dmg: 0.8, spd: 360, spread: 0.05, mag: 30, reload: 1.3, type: 'bullet', size: 3, color: '#9ae8ff', life: 0.8, freeze: 0.9, pierce: 1 },
    tesla: { name: 'TESLA TRACK SPIKES', r: 3, rate: 0.3, dmg: 1.8, mag: 14, reload: 1.2, type: 'chain', range: 140, chains: 6, color: '#7af2ff' },
    hornet: { name: 'HORNET HOMERS', r: 3, rate: 0.5, dmg: 1.3, spd: 240, spread: 0.9, count: 4, mag: 8, reload: 1.3, type: 'homing', home: 7, size: 2, color: '#ffd23f', life: 2 },
    megaphone: { name: 'MEGAPHONE MINIGUN', r: 3, rate: 0.12, dmg: 0.75, spd: 420, spread: 0.12, mag: 120, reload: 2.0, type: 'bullet', size: 2, color: '#ffe95a', life: 0.8, spin: true },
    kickball: { name: 'NOVA KICKBALL', r: 3, rate: 0.55, dmg: 1.6, spd: 260, ring: true, count: 12, mag: 6, reload: 1.3, type: 'bullet', size: 3, color: '#ff5a5a', life: 0.7, pierce: 1 },
    // ---- legendary ----
    dodgeball: { name: 'BLACK HOLE DODGEBALL', r: 4, rate: 1.1, dmg: 2.2, spd: 120, spread: 0, mag: 3, reload: 1.6, type: 'hole', size: 6, color: '#b48cff', life: 2.6, explode: 46, edmg: 5 },
    thunder: { name: 'THUNDER CLAP', r: 4, rate: 0.5, dmg: 3.4, mag: 8, reload: 1.2, type: 'rail', range: 380, color: '#ffe95a', chains: 3 },
    star: { name: 'SHOOTING STAR', r: 4, rate: 0.22, dmg: 1.9, spd: 300, spread: 0.15, mag: 20, reload: 1.0, type: 'homing', home: 6, pierce: 2, size: 3, color: '#fff6a0', life: 1.6, split: { n: 2, t: 0.5, arc: 0.8 } },
    trophy: { name: 'GOLDEN TROPHY CANNON', r: 4, rate: 1.0, dmg: 6, spd: 220, spread: 0, mag: 3, reload: 1.5, type: 'rocket', size: 5, color: '#ffd23f', life: 1.8, explode: 60, edmg: 8 },
    // ---- mythic: no reloads, and each one does something nothing else can ----
    maraca: { name: 'MARACA OF DESTINY', r: 5, rate: 0.16, dmg: 1.8, spd: 340, spread: 0.06, mag: Infinity, reload: 0, type: 'homing', home: 4, size: 3, color: '#ff4fd8', life: 1.2, pierce: 1, special: 'rhythm', blurb: 'EVERY 4TH SHAKE: A RING OF NOTES' },
    solar: { name: 'SOLAR FLARE', r: 5, rate: 0.3, dmg: 3.2, mag: Infinity, reload: 0, type: 'rail', range: 420, color: '#ff9a2a', burn: 3, special: 'flare', blurb: 'SETS EVERYTHING IT TOUCHES ON FIRE' },
    anchor: { name: 'THE ANCHOR LEG', r: 5, rate: 0.4, dmg: 4.2, spd: 340, mag: Infinity, reload: 0, type: 'wave', pierce: 99, size: 10, color: '#3df2ff', life: 1.0, special: 'drones', blurb: 'TWO RELAY DRONES FIGHT BESIDE YOU' },
    hairspray: { name: "JAYSON'S HAIRSPRAY", r: 5, rate: 0.04, dmg: 0.5, spd: 240, spread: 0.4, count: 3, mag: Infinity, reload: 0, type: 'flame', life: 0.42, color: '#e8f4ff', slow: true, burn: 2.5, blurb: 'FRIZZES AND BURNS. EVERY 50 KILLS: +1 HIT' }
  };
  JW.BY_RARITY = [[], [], [], [], [], []];
  for (const k of Object.keys(JW.WEAPONS)) if (k !== 'pea') JW.BY_RARITY[JW.WEAPONS[k].r].push(k);
  JW.rollWeapon = function (room, bonus) {
    const b = (bonus || 0) + Math.min(room * 0.6, 14);
    const r = U.weighted([[0, Math.max(10, 42 - b * 1.5)], [1, 30], [2, 17 + b * 0.6], [3, 8 + b * 0.5], [4, 3 + b * 0.3], [5, b >= 8 ? 0.3 + (b - 8) * 0.06 : 0]]);
    return U.choice(JW.BY_RARITY[r]);
  };

  /* ================= Skills (shop) ================= */
  // Every skill stacks without limit (a few have a soft cap noted in code). r = rarity, 0 common .. 5 mythic.
  JW.SKILL_RARITY = [
    { name: 'COMMON', color: '#c4c4d4', w: 40, pct: [0.22, 0.27], floor: 7 },
    { name: 'UNCOMMON', color: '#5fd35f', w: 27, pct: [0.37, 0.42], floor: 11 },
    { name: 'RARE', color: '#4aa8ff', w: 17, pct: [0.52, 0.57], floor: 16 },
    { name: 'EPIC', color: '#c86bff', w: 9, pct: [0.76, 0.80], floor: 23 },
    { name: 'LEGENDARY', color: '#ffd23f', w: 5, pct: [0.93, 0.97], floor: 30 },
    { name: 'MYTHIC!', color: '#ff4fd8', w: 2, pct: [0.95, 0.99], floor: 32 }
  ];
  JW.SKILLS = {
    // common
    reload: { r: 0, name: 'FAST HANDS', desc: 'Reload 12% faster.' },
    range: { r: 0, name: 'LONG ARMS', desc: 'Grab pickups from farther.' },
    pockets: { r: 0, name: 'DEEP POCKETS', desc: '+20% magazine size.' },
    swift: { r: 0, name: 'LIGHT SHOES', desc: '+6% run speed.' },
    luck: { r: 0, name: 'LUCKY SOCKS', desc: '+15% chance of a bonus token.' },
    carbo: { r: 0, name: 'CARBO LOAD', desc: '+10% damage.' },
    velocity: { r: 0, name: 'FASTBALL', desc: 'Shots fly 12% faster and farther.' },
    // uncommon
    crit: { r: 1, name: 'CRIT +8%', desc: '8% more chance of x2 damage.' },
    iframes: { r: 1, name: 'THICK SKIN', desc: '+0.3s invincibility after hits.' },
    dash2: { r: 1, name: 'EXTRA DASH', desc: 'One more dash in a row.' },
    high: { r: 1, name: "RUNNER'S HIGH", desc: 'Kills give a longer speed burst.' },
    rate: { r: 1, name: 'QUICK TRIGGER', desc: 'Fire 8% faster.' },
    medbag: { r: 1, name: 'BIGGER MED BAG', desc: 'Carry 1 more medkit.' },
    scout: { r: 1, name: 'SCOUTING REPORT', desc: 'Chests and power-ups show up more.' },
    // rare
    maxhp: { r: 2, name: '+1 MAX HIT', desc: 'Take one more hit.' },
    regen: { r: 2, name: 'AUTO-HEAL', desc: 'Heal 1 hit every few rooms.' },
    negsplit: { r: 2, name: 'NEGATIVE SPLIT', desc: 'Damage grows a bit each room.' },
    pierce: { r: 2, name: 'PIERCING', desc: 'Shots pass through 1 more John.' },
    thorns: { r: 2, name: 'SPIKED SINGLET', desc: 'Johns that hit you take 3 damage.' },
    bounce: { r: 2, name: 'RUBBER BULLETS', desc: 'Shots bounce off 1 more wall.' },
    bubble: { r: 2, name: 'BUBBLE WRAP', desc: 'Start every room with a shield.' },
    // epic
    second: { r: 3, name: 'SECOND WIND', desc: 'Revive once more this run.' },
    explode: { r: 3, name: 'POP GOES JOHN', desc: 'Defeated Johns explode.' },
    twin: { r: 3, name: 'TWIN SHOT', desc: 'Every shot fires 1 more projectile.' },
    vamp: { r: 3, name: 'RECOVERY RUN', desc: 'Heal 1 hit every 25 kills.' },
    frenzy: { r: 3, name: 'ADRENALINE', desc: 'Below half health: +40% dmg & rate.' },
    batons: { r: 3, name: 'ORBITING BATONS', desc: 'A baton circles you, hitting Johns.' },
    // legendary
    lifesteal: { r: 4, name: 'MIRACLE SNEAKERS', desc: '4% of kills heal 1 hit.' },
    drone: { r: 4, name: 'WINGMAN DRONE', desc: 'A drone shoots at Johns for you.' },
    goldrush: { r: 4, name: 'GOLD RUSH', desc: '+50% tokens from everything.' },
    endure: { r: 4, name: 'ENDURANCE BASE', desc: '+2 max hits and a full heal.' },
    clock: { r: 4, name: 'CLOCK MANAGEMENT', desc: 'Slow-mo kicks in when you are hit.' },
    // mythic
    phoenix: { r: 5, name: 'PHOENIX STRIDE', desc: 'Die: revive at full and blast the room. Recharges in 8 rooms.' },
    aegis: { r: 5, name: 'HALO OF HAIRSPRAY', desc: 'A shield that rebuilds every 12s.' },
    storm: { r: 5, name: 'BULLET STORM', desc: 'Every few shots: a ring of extra shots.' },
    midas: { r: 5, name: 'MIDAS TOUCH', desc: '+2 tokens per kill. Every 120 tokens: heal 1.' },
    timelord: { r: 5, name: 'TIME LORD', desc: 'Johns and their shots move 15% slower.' }
  };
  JW.SKILLS_BY_RARITY = [[], [], [], [], [], []];
  for (const k of Object.keys(JW.SKILLS)) JW.SKILLS_BY_RARITY[JW.SKILLS[k].r].push(k);
  JW.rollSkill = function (avoid) {
    const r = U.weighted(JW.SKILL_RARITY.map((x, i) => [i, x.w]));
    const list = JW.SKILLS_BY_RARITY[r].filter(k => !avoid || !avoid.has(k));
    return U.choice(list.length ? list : JW.SKILLS_BY_RARITY[r]);
  };

  /* ================= Power-ups (timed pickups) ================= */
  JW.POWERUPS = {
    rage: { name: 'RAGE', color: '#ff3d4a', dur: 8, desc: '+60% DAMAGE' },
    haste: { name: 'HASTE', color: '#ffe95a', dur: 8, desc: 'FIRE 60% FASTER' },
    ghost: { name: 'STAR POWER', color: '#fff6a0', dur: 5, desc: 'INVINCIBLE' },
    infinite: { name: 'BOTTOMLESS', color: '#3df2ff', dur: 8, desc: 'NO RELOADS' },
    multi: { name: 'MULTISHOT', color: '#9cf26b', dur: 8, desc: '+2 SHOTS' },
    freeze: { name: 'ICE AGE', color: '#9ae8ff', dur: 0, desc: 'ALL JOHNS FROZEN' },
    nuke: { name: 'AIR HORN', color: '#ff8a2a', dur: 0, desc: 'BLAST EVERY JOHN' },
    buddy: { name: 'BUDDY DRONE', color: '#b48cff', dur: 14, desc: 'A DRONE HELPS OUT' }
  };

  /* ================= Jayson lines ================= */
  JW.SHOP_LINES = [
    ['Welcome to the shop!', 'I would have been here sooner but my hair got stuck in the door.'],
    ['Back again!', 'Humidity is at 80% today. My hair has filed a complaint.'],
    ['Hey Will!', 'I tried a comb this morning. The comb did not survive.'],
    ['Buy something, please.', 'I need the money for more sea salt spray. It is an addiction.'],
    ['Oh, it is you!', 'Somebody asked if I was a cloud. Rude. Accurate, but rude.'],
    ['Shop is open!', 'My hair has its own zip code now.'],
    ['Good run so far!', 'A bird tried to nest in my hair on the way here. I let it.'],
    ['Need upgrades?', 'I washed my hair yesterday and it doubled in size. Science.'],
    ['Hi, it is Jayson.', 'Sorry, still Jayson. The hair is new though. Bigger.'],
    ['Welcome, welcome!', 'If you see a lost earbud, check my hair first.']
  ];

  /* ================= Achievements ================= */
  ARC.defineAchievements('johns', [
    { id: 'j_tutorial', name: "Hi, I'm Jayson.", desc: 'Finish the tutorial.' },
    { id: 'j_seasalt', name: 'Sea Salt Certified', desc: 'Defeat 50 Johns with the Sea Salt Spray Cannon.' },
    { id: 'j_7for7', name: '7 for 7', desc: 'Clear a room without taking a hit.' },
    { id: 'j_negsplit', name: 'Negative Split', desc: 'Clear rooms 6-10 faster than rooms 1-5.' },
    { id: 'j_golden', name: 'Golden Boy', desc: 'Defeat a Golden John.' },
    { id: 'j_legend', name: 'Legend Status', desc: 'Find a Legendary weapon.' },
    { id: 'j_bigjohn', name: 'Big John, Bigger Will', desc: 'Defeat Big John.' },
    { id: 'j_untouch', name: 'Untouchable', desc: 'Clear 5 rooms in a row without being hit.' },
    { id: 'j_combo', name: 'Combo King', desc: 'Reach a x8 combo.' },
    { id: 'j_hoarder', name: 'Hoarder', desc: 'Hold 3 medkits and 2 Epic-or-better weapons at once.' },
    { id: 'j_iron', name: 'Iron Lungs', desc: 'Reach room 30.' },
    { id: 'j_state', name: 'State Champ', desc: 'Clear room 20 on State Finals.' },
    { id: 'j_pacifist', name: 'Pacifist... Almost', desc: 'Clear a room using only one shot per John.' },
    { id: 'j_frizz', name: 'Frizz Pandemic', desc: 'Have 5 Johns frizzy at the same time.', secret: true },
    { id: 'j_7in7', name: '7 in 7', desc: 'Defeat 7 Johns within 7 seconds.', secret: true },
    { id: 'j_shopper', name: 'Product Placement', desc: 'Buy 3 skills in one shop visit.', secret: true },
    { id: 'j_cyborg', name: 'Scrap Metal', desc: 'Blow up every part of Cyborg John.' },
    { id: 'j_hydra', name: 'Cut Them All Down', desc: 'Defeat Hydra John and all of his sprouts.' },
    { id: 'j_rocket', name: 'Grounded', desc: 'Defeat Rocket John.' },
    { id: 'j_mythic', name: 'MYTHIC!', desc: 'Find a Mythic weapon.' },
    { id: 'j_mythskill', name: 'Big Spender', desc: 'Buy a Mythic skill from Jayson.' },
    { id: 'j_room50', name: 'Marathoner', desc: 'Reach room 50.' },
    { id: 'j_room100', name: 'Ultramarathon', desc: 'Reach room 100.', secret: true },
    { id: 'j_powers', name: 'Power Trip', desc: 'Use 5 different power-ups in one run.' },
    { id: 'j_stack', name: 'Stacked', desc: 'Own 20 skills at once.' }
  ]);

  /* ================= Areas ================= */
  JW.AREAS = [
    { name: 'THE GYM', sky: ['#1b1020', '#3a1c2a'], solid: '#7a4a2a', solidD: '#4e2e18', top: '#d89a52', topD: '#a8703a', plank: '#e0aa60', far: '#2c1824', mid: '#40222e', accent: '#ff8a3a', deco: 'gym' },
    { name: 'LOCKER HALL', sky: ['#0e1a24', '#1c3442'], solid: '#3e5a68', solidD: '#25394a', top: '#86b8c8', topD: '#5a8a9a', plank: '#9ad0dc', far: '#16303e', mid: '#21424f', accent: '#3df2ff', deco: 'lockers' },
    { name: 'THE TRACK', sky: ['#0a0e2a', '#2a2a5a'], solid: '#a8463a', solidD: '#702a22', top: '#5ac84a', topD: '#3a9a30', plank: '#f0f0f0', far: '#1a1a44', mid: '#26265a', accent: '#ffe95a', deco: 'stadium' },
    { name: 'BOILER ROOM', sky: ['#1a0a06', '#3e1a0c'], solid: '#6a4030', solidD: '#42261a', top: '#b0b0b8', topD: '#7a7a84', plank: '#c8c8d0', far: '#2e140c', mid: '#46200f', accent: '#ff6a2a', deco: 'pipes' },
    { name: 'NIGHT COURSE', sky: ['#080616', '#24124a'], solid: '#3a2a5a', solidD: '#22183a', top: '#6ab86a', topD: '#3e8a4a', plank: '#b89aff', far: '#1a1040', mid: '#2a1a5a', accent: '#b48cff', deco: 'hills' },
    { name: 'POOL DECK', sky: ['#06202a', '#0e4a5a'], solid: '#b8c8d0', solidD: '#7a9098', top: '#5ad8ff', topD: '#2a98c8', plank: '#ffffff', far: '#0c3a48', mid: '#125060', accent: '#5ad8ff', deco: 'pool' },
    { name: 'SNOW TRAIL', sky: ['#1a2440', '#6a7ab0'], solid: '#5a6a8a', solidD: '#3a4a6a', top: '#f4f8ff', topD: '#c8d8f0', plank: '#d8b48a', far: '#3a4a7a', mid: '#55658f', accent: '#ffffff', deco: 'snow' },
    { name: 'CAFETERIA', sky: ['#2a1a10', '#5a3a20'], solid: '#b89868', solidD: '#8a6a40', top: '#e05a4a', topD: '#a83a30', plank: '#f0d8a0', far: '#3e2818', mid: '#563622', accent: '#ffd23f', deco: 'cafe' },
    { name: 'ROOFTOP', sky: ['#05040e', '#2a1240'], solid: '#4a4a58', solidD: '#2e2e3a', top: '#8a8a9a', topD: '#5a5a6a', plank: '#ff8a3a', far: '#140c28', mid: '#1e1438', accent: '#ff3df2', deco: 'city' },
    { name: 'SCIENCE LAB', sky: ['#04140e', '#0e3a2a'], solid: '#3a5a50', solidD: '#22382e', top: '#9cf26b', topD: '#5ab83a', plank: '#c8f0e0', far: '#0a2a20', mid: '#12382c', accent: '#9cf26b', deco: 'lab' }
  ];
  JW.CYBER = { name: 'CYBER CORE', sky: ['#0a0208', '#2a0612'], solid: '#3a3a48', solidD: '#20202a', top: '#ff3d4a', topD: '#a01a26', plank: '#ff6a72', far: '#1a0610', mid: '#280a16', accent: '#ff3d4a', deco: 'cyber' };
  JW.areaFor = n => JW.AREAS[Math.floor((n - 1) / 5) % JW.AREAS.length];

  /* ================= Chunk templates (10 x 7) ================= */
  // . empty  # solid  = one-way  ^ spike  V vent  C crumble  < > conveyor  Z rail end
  // m moving platform  ? floor-hazard slot (spike)  ! solid-hazard slot  _ pit  k chest spot
  // S spring pad  I ice  F flame jet  O saw-track end (pairs on a row)  L falling stage light
  const START = ['..........', '..........', '..........', '.....===..', '..........', '..........', '##########'];
  const EXIT = ['..........', '..........', '.===......', '..........', '..........', '..........', '##########'];
  const BOTTOM = [
    ['..........', '..........', '...====...', '..........', '..........', '.....?....', '!!########'],
    ['..........', '....==....', '..........', '.==....==.', '..........', '..........', '####__####'],
    ['..........', '.......===', '..........', '....###...', '....###...', '..?.......', '###!!!####'],
    ['..........', '.===..===.', '..........', 'Z........Z', '..........', '...?..?...', '##########'],
    ['..........', '..........', '....m.....', '..........', '.==....==.', '..........', '#<<<##>>>#'],
    ['..........', '..........', '.==....==.', '..........', '....m.....', '..........', '###____###'],
    ['..........', '..====....', '..........', '......===.', '.##.......', '.##...k...', '####!!####'],
    ['..........', '...==.....', '..........', '.......==.', '..===.....', '.........?', '##__######'],
    ['..........', '..L....L..', '..........', '..........', '.===..===.', '..........', '###SS#####'],
    ['..........', '...==.....', '..........', 'O........O', '..........', '..........', 'IIIIIIIIII'],
    ['..........', '..L.......', '..........', '....===...', '..........', '..........', '#F#####F##'],
    ['..........', '.==....==.', '..........', '...O..O...', '..........', '..........', '##S####S##'],
    ['..........', '..........', '.===......', '......L...', '.....===..', '..?....k..', 'II####IIII'],
    ['..........', '....==....', 'O........O', '..........', '..........', '...F..F...', '###!##!###']
  ];
  const BOSS_BOTTOM = [
    ['..........', '..........', '..====....', '..........', '..........', '..........', '##########'],
    ['..........', '..........', '....====..', '..........', '..........', '..........', '##########'],
    ['..........', '..........', '.===..===.', '..........', '..........', '..........', '##########']
  ];
  const MID = [
    ['..........', '..====....', '..........', '.......===', '..........', '===.......', '..........'],
    ['..........', '....##....', '..==##==..', '..........', '=........=', '...====...', '..........'],
    ['..........', '.=......=.', '..........', '..CCCCCC..', '..........', '.==....==.', '..........'],
    ['..........', '...====...', '.??....??.', '.###..###.', '..........', '....==....', '=........='],
    ['..........', '.===..===.', '..........', '....!!....', '..........', '.==....==.', '..........'],
    ['..........', '..======..', '..........', 'Z........Z', '..........', '.===..===.', '..........'],
    ['..........', '.......===', '..m.......', '..........', '.===......', '......====', '..........'],
    ['..........', '===....===', '..........', '...<<<<...', '..........', '.==....==.', '..........'],
    ['..........', '..L....L..', '..........', '..IIIIII..', '..........', '.==....==.', '..........'],
    ['..........', 'O........O', '..........', '...====...', '..........', '=...SS...=', '..........'],
    ['..........', '...====...', '..........', '.##F..F##.', '..........', '....==....', '=........='],
    ['..........', '.L......L.', '..........', '..======..', '..........', 'O...SS...O', '..........']
  ];

  /* ================= Room generation ================= */
  // tile codes
  const E = 0, SOLID = 1, ONE = 2, SPIKE = 3, VENT = 4, CRUMB = 5, CONVL = 6, CONVR = 7, SPRING = 8, ICE = 9, FIRE = 10;
  JW.TILE = { E, SOLID, ONE, SPIKE, VENT, CRUMB, CONVL, CONVR, SPRING, ICE, FIRE };
  JW.isSolid = t => t === SOLID || t === VENT || t === CRUMB || t === CONVL || t === CONVR || t === SPRING || t === ICE || t === FIRE;

  JW.buildRoom = function (n, diff, boss) {
    const cw = 10, ch = 7, nx = 5, ny = 3;
    const cols = 2 + nx * cw, rows = 2 + ny * ch;
    const tiles = new Uint8Array(cols * rows);
    const room = { n, cols, rows, w: cols * TS, h: rows * TS, tiles, area: JW.areaFor(n), boss: !!boss, vents: [], rails: [], movers: [], crumbs: {}, chestSpots: [], spawns: [], door: null, pits: [], saws: [], lights: [] };
    const set = (c, r, v) => { if (c >= 0 && r >= 0 && c < cols && r < rows) tiles[r * cols + c] = v; };
    for (let c = 0; c < cols; c++) { set(c, 0, SOLID); set(c, rows - 1, SOLID); }
    for (let r = 0; r < rows; r++) { set(0, r, SOLID); set(cols - 1, r, SOLID); }
    const dens = U.clamp((0.12 + n * 0.035) * diff.hazard, 0, 0.95);
    const unlockedSolid = ['C'].concat(n >= 2 ? ['V'] : []).concat(n >= 3 ? ['<', '>'] : []).concat(n >= 4 ? ['S'] : []).concat(n >= 6 ? ['I'] : []).concat(n >= 10 ? ['F', 'F'] : []);
    let usedBottom = new Set();
    for (let cy = 0; cy < ny; cy++) for (let cx = 0; cx < nx; cx++) {
      let tpl;
      if (cy === ny - 1) {
        if (cx === 0) tpl = START; else if (cx === nx - 1) tpl = EXIT;
        else if (boss) tpl = U.choice(BOSS_BOTTOM);
        else { let i; do { i = U.randi(0, BOTTOM.length - 1); } while (usedBottom.has(i) && usedBottom.size < BOTTOM.length); usedBottom.add(i); tpl = BOTTOM[i]; }
      } else tpl = U.choice(MID);
      const mirror = Math.random() < 0.5 && tpl !== START && tpl !== EXIT;
      const ox = 1 + cx * cw, oy = 1 + cy * ch;
      const railRow = {}, sawRow = {};
      for (let r = 0; r < ch; r++) for (let c = 0; c < cw; c++) {
        let chr = tpl[r][mirror ? cw - 1 - c : c];
        if (mirror && chr === '<') chr = '>'; else if (mirror && chr === '>') chr = '<';
        const X = ox + c, Y = oy + r;
        switch (chr) {
          case '#': set(X, Y, SOLID); break;
          case '=': set(X, Y, ONE); break;
          case '^': set(X, Y, SPIKE); break;
          case 'V': set(X, Y, VENT); break;
          case 'C': set(X, Y, CRUMB); break;
          case '<': set(X, Y, n >= 3 ? CONVL : SOLID); break;
          case '>': set(X, Y, n >= 3 ? CONVR : SOLID); break;
          case '?': if (Math.random() < dens) set(X, Y, SPIKE); break;
          case '!': set(X, Y, Math.random() < dens ? tileOf(U.choice(unlockedSolid)) : SOLID); break;
          case '_': if (boss) set(X, Y, SOLID); else { set(X, Y, E); set(X, rows - 1, E); room.pits.push(X); } break;
          case 'm': room.movers.push({ x0: X * TS - 16, y0: Y * TS, x: X * TS - 16, y: Y * TS, w: 48, h: 6, range: 34 + Math.random() * 14, spd: 0.9 + Math.random() * 0.5, ph: Math.random() * 6.28, axis: 'x', dx: 0, dy: 0 }); break;
          case 'Z': (railRow[Y] = railRow[Y] || []).push(X); break;
          case 'S': set(X, Y, n >= 4 ? SPRING : SOLID); break;
          case 'I': set(X, Y, n >= 6 ? ICE : SOLID); break;
          case 'F': set(X, Y, n >= 10 && Math.random() < dens + 0.3 ? FIRE : SOLID); break;
          case 'O': (sawRow[Y] = sawRow[Y] || []).push(X); break;
          case 'L': if (n >= 12 && Math.random() < Math.min(0.85, dens + 0.2)) room.lights.push({ x: X * TS + 8, y0: Y * TS + 2, y: Y * TS + 2, vy: 0, state: 'idle', t: 0 }); break;
          case 'k': room.chestSpots.push({ x: X * TS + 8, y: (Y + 1) * TS }); break;
        }
      }
      for (const y of Object.keys(railRow)) {
        const xs = railRow[y];
        if (xs.length >= 2 && n >= 2 && Math.random() < Math.min(0.9, dens + 0.15)) {
          const a = Math.min(...xs), b = Math.max(...xs);
          room.rails.push({ x1: a * TS + 8, x2: b * TS + 8, y: +y * TS + 8, ph: Math.random() * 4, on: 1.9, off: 2.3, warn: 0.6 });
        }
      }
      for (const y of Object.keys(sawRow)) {
        const xs = sawRow[y];
        if (xs.length >= 2 && n >= 8 && Math.random() < Math.min(0.9, dens + 0.1)) {
          const a = Math.min(...xs), b = Math.max(...xs);
          room.saws.push({ x1: a * TS + 8, x2: b * TS + 8, y: +y * TS + 8, x: a * TS + 8, ph: Math.random() * 6.28, spd: 0.7 + Math.random() * 0.5, r: 7 });
        }
      }
    }
    function tileOf(ch) { return ch === 'V' ? VENT : ch === 'C' ? CRUMB : ch === '<' ? CONVL : ch === '>' ? CONVR : ch === 'S' ? SPRING : ch === 'I' ? ICE : ch === 'F' ? FIRE : SOLID; }
    // Hazard tiles become live objects
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const t = tiles[r * cols + c];
      if (t === VENT) { if (tiles[(r - 1) * cols + c] === E) room.vents.push({ c, r, x: c * TS + 3, y: r * TS - 46, w: 10, h: 46, ph: Math.random() * 3.4, period: 3.4, blast: 1.0, warn: 0.7 }); else tiles[r * cols + c] = SOLID; }
      if (t === FIRE) { if (tiles[(r - 1) * cols + c] === E) room.vents.push({ c, r, x: c * TS + 2, y: r * TS - 40, w: 12, h: 40, ph: Math.random() * 4.4, period: 4.4, blast: 1.4, warn: 0.8, fire: true }); else tiles[r * cols + c] = SOLID; }
      if (t === CRUMB) room.crumbs[r * cols + c] = { state: 'idle', t: 0 };
      if (t === SPIKE && !JW.isSolid(tiles[(r + 1) * cols + c])) tiles[r * cols + c] = E;
    }
    // Exit door on the floor of the last bottom chunk
    const floorY = (rows - 2) * TS;
    const dc = 1 + (nx - 1) * cw + 7;
    room.door = { x: dc * TS - 2, y: floorY - 30, w: 20, h: 30, open: false, t: 0 };
    room.start = { x: 3 * TS, y: floorY };
    // Spawn candidates: empty 2-tall space standing on something, away from hazards
    for (let r = 2; r < rows - 1; r++) for (let c = 1; c < cols - 1; c++) {
      const here = tiles[r * cols + c], above = tiles[(r - 1) * cols + c], below = tiles[(r + 1) * cols + c];
      if (here === E && above === E && (below === SOLID || below === ONE || below === CONVL || below === CONVR || below === ICE)) {
        const x = c * TS + 8;
        if (Math.abs(x - room.door.x) < 30 && r > rows - 5) continue;
        room.spawns.push({ x, y: (r + 1) * TS });
      }
    }
    return room;
  };

  /* Fixed layouts: the shop and the tutorial training room */
  JW.buildFixed = function (kind, n) {
    const maps = {
      shop: [
        '##########################',
        '#........................#',
        '#........................#',
        '#........................#',
        '#........................#',
        '#........................#',
        '#........................#',
        '#........................#',
        '#........................#',
        '#........................#',
        '#........................#',
        '#........................#',
        '##########################',
        '##########################'
      ],
      cyborg: [
        '##############################',
        '#............................#',
        '#............................#',
        '#............................#',
        '#............................#',
        '#.........====...............#',
        '#............................#',
        '#..====......................#',
        '#............................#',
        '#.........====...............#',
        '#............................#',
        '#............................#',
        '#...====.....................#',
        '#............................#',
        '#............................#',
        '#.........====...............#',
        '##############################',
        '##############################'
      ],
      tutorial: [
        '############################################',
        '#..........................................#',
        '#..........................................#',
        '#..........................................#',
        '#..........................................#',
        '#..........................................#',
        '#.....................====.................#',
        '#..........................................#',
        '#.................====.........###.........#',
        '#..............................###.........#',
        '#.............................####.........#',
        '#..........................................#',
        '############################################',
        '############################################'
      ]
    };
    const m = maps[kind], rows = m.length, cols = m[0].length;
    const tiles = new Uint8Array(cols * rows);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) tiles[r * cols + c] = m[r][c] === '#' ? SOLID : m[r][c] === '=' ? ONE : E;
    const area = kind === 'tutorial' ? JW.AREAS[0] : kind === 'cyborg' ? JW.CYBER : JW.areaFor(n || 1);
    const floorY = (rows - 2) * TS;
    const room = { n: n || 0, kind, cols, rows, w: cols * TS, h: rows * TS, tiles, area, vents: [], rails: [], movers: [], crumbs: {}, chestSpots: [], spawns: [], pits: [], saws: [], lights: [], start: { x: 3 * TS, y: floorY } };
    room.door = { x: (cols - 3) * TS - 2, y: floorY - 30, w: 20, h: 30, open: kind !== 'cyborg', t: 1 };
    if (kind === 'cyborg') {
      room.boss = true;
      // Johns that join the fight can only appear on the left, away from the giant
      for (let r = 2; r < rows - 1; r++) for (let c = 2; c < 15; c++) if (m[r][c] === '.' && m[r - 1][c] === '.' && (m[r + 1][c] === '#' || m[r + 1][c] === '=')) room.spawns.push({ x: c * TS + 8, y: (r + 1) * TS });
    }
    return room;
  };

  /* ================= Area art ================= */
  const artCache = {};
  JW.art = function (area) {
    if (artCache[area.name]) return artCache[area.name];
    const P = SPR.helpers;
    const tile = draw => ARC.canvas(TS, TS, draw);
    const noise = (x, seed) => { const r = U.rng(seed); for (let i = 0; i < 14; i++) { x.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.08)'; x.fillRect((r() * 15) | 0, (r() * 15) | 0, 1 + (r() < 0.3 ? 1 : 0), 1); } };
    const a = {};
    a.solid = [0, 1, 2].map(v => tile(x => {
      x.fillStyle = area.solid; x.fillRect(0, 0, TS, TS);
      x.fillStyle = area.solidD; x.fillRect(0, 15, TS, 1); x.fillRect(15, 0, 1, TS);
      if (area.deco === 'gym' || area.deco === 'stadium') { x.fillStyle = area.solidD; x.fillRect(0, 7, TS, 1); x.fillRect(v * 5 + 3, 0, 1, 7); x.fillRect((v * 5 + 10) % 16, 8, 1, 7); }
      else if (area.deco === 'pipes' || area.deco === 'lockers') { x.fillStyle = area.solidD; x.fillRect(2, 2, 2, 2); x.fillRect(12, 12, 2, 2); x.fillRect(12, 2, 2, 2); x.fillRect(2, 12, 2, 2); }
      noise(x, 10 + v);
    }));
    a.top = [0, 1, 2].map(v => tile(x => {
      x.drawImage(a.solid[v], 0, 0);
      x.fillStyle = area.top; x.fillRect(0, 0, TS, 4);
      x.fillStyle = area.topD; x.fillRect(0, 4, TS, 1);
      x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(0, 0, TS, 1);
      if (area.deco === 'stadium' || area.deco === 'hills') { x.fillStyle = area.top; x.fillRect(v * 4 + 2, 5, 1, 1); x.fillRect(v * 3 + 9, 5, 1, 2); }
    }));
    a.one = tile(x => {
      x.fillStyle = area.plank; x.fillRect(0, 0, TS, 4);
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(0, 3, TS, 1); x.fillRect(7, 0, 1, 3);
      x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(0, 0, TS, 1);
      x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(2, 4, 2, 3); x.fillRect(12, 4, 2, 3);
    });
    a.spike = tile(x => {
      for (let i = 0; i < 4; i++) {
        const bx = i * 4;
        x.fillStyle = '#c8c8d8'; x.fillRect(bx, 13, 4, 3); x.fillRect(bx + 1, 10, 2, 3);
        x.fillStyle = '#ffffff'; x.fillRect(bx + 1, 10, 1, 2);
        x.fillStyle = '#7a7a8a'; x.fillRect(bx + 3, 13, 1, 3);
        x.fillStyle = '#ff4a5a'; x.fillRect(bx + 1, 9, 2, 1);
      }
      x.fillStyle = '#5a5a6a'; x.fillRect(0, 15, TS, 1);
    });
    a.vent = tile(x => {
      x.fillStyle = '#5a5a66'; x.fillRect(0, 0, TS, TS);
      x.fillStyle = '#2a2a32'; for (let i = 0; i < 4; i++) x.fillRect(3, 2 + i * 3, 10, 1);
      x.fillStyle = '#9a9aa8'; x.fillRect(0, 0, TS, 1);
      x.fillStyle = '#ff6a3a'; x.fillRect(1, 1, 2, 2); x.fillRect(13, 1, 2, 2);
    });
    a.crumb = [0, 1].map(v => tile(x => {
      x.fillStyle = '#9a7a5a'; x.fillRect(0, 0, TS, TS);
      x.fillStyle = '#6a4a32'; x.fillRect(0, 15, TS, 1);
      x.fillStyle = '#4a321e'; P.line(x, 3, 0, 7, 8, '#4a321e', 1); P.line(x, 7, 8, 5, 15, '#4a321e', 1); P.line(x, 7, 8, 13, 11, '#4a321e', 1);
      if (v) { P.line(x, 11, 0, 9, 6, '#4a321e', 1); P.line(x, 2, 9, 0, 13, '#4a321e', 1); }
      x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(0, 0, TS, 1);
    }));
    a.conv = [0, 1, 2, 3].map(f => tile(x => {
      x.fillStyle = '#3a3a46'; x.fillRect(0, 0, TS, TS);
      x.fillStyle = '#22222a'; x.fillRect(0, 4, TS, 9);
      x.fillStyle = '#ffd23f';
      for (let i = -1; i < 3; i++) { const bx = i * 8 + f * 2; x.fillRect(bx + 2, 7, 2, 1); x.fillRect(bx + 3, 8, 2, 1); x.fillRect(bx + 2, 9, 2, 1); }
      x.fillStyle = '#7a7a8a'; x.fillRect(0, 0, TS, 2); x.fillRect(0, 14, TS, 2);
    }));
    a.convFlip = a.conv.map(c => SPR.helpers.flipCanvas(c));
    a.spring = tile(x => {
      x.drawImage(a.solid[0], 0, 0);
      x.fillStyle = '#2a2a32'; x.fillRect(1, 0, 14, 6);
      x.fillStyle = '#c8c8d8'; for (let i = 0; i < 3; i++) x.fillRect(3, 1 + i * 2, 10, 1);
      x.fillStyle = '#ff3d7f'; x.fillRect(0, 0, TS, 2); x.fillStyle = '#ffb0c8'; x.fillRect(1, 0, 14, 1);
    });
    a.ice = [0, 1, 2].map(v => tile(x => {
      x.fillStyle = '#9ad8f0'; x.fillRect(0, 0, TS, TS);
      x.fillStyle = '#6ab0d8'; x.fillRect(0, 15, TS, 1); x.fillRect(15, 0, 1, TS);
      x.fillStyle = '#e8faff'; x.fillRect(0, 0, TS, 3); x.fillRect(v * 4 + 2, 6, 4, 1); x.fillRect(v * 3 + 7, 10, 3, 1);
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, TS, 1);
    }));
    a.fire = tile(x => {
      x.fillStyle = '#3a2a2a'; x.fillRect(0, 0, TS, TS);
      x.fillStyle = '#1a1010'; x.fillRect(2, 2, 12, 5);
      x.fillStyle = '#ff6a2a'; x.fillRect(3, 3, 2, 3); x.fillRect(7, 3, 2, 3); x.fillRect(11, 3, 2, 3);
      x.fillStyle = '#9a8a8a'; x.fillRect(0, 0, TS, 1);
      x.fillStyle = '#ffd23f'; x.fillRect(0, 9, TS, 2); x.fillStyle = '#1a1010'; for (let i = 0; i < 4; i++) x.fillRect(i * 4 + 2, 9, 2, 2);
    });
    // Parallax layers (tile horizontally)
    a.sky = ARC.canvas(ARC.W, ARC.H, x => {
      const g = x.createLinearGradient(0, 0, 0, ARC.H); g.addColorStop(0, area.sky[0]); g.addColorStop(1, area.sky[1]);
      x.fillStyle = g; x.fillRect(0, 0, ARC.W, ARC.H);
      const r = U.rng(3);
      for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.4})`; x.fillRect((r() * ARC.W) | 0, (r() * ARC.H * 0.5) | 0, 1, 1); }
    });
    a.far = ARC.canvas(512, ARC.H, x => drawLayer(x, area, 0));
    a.mid = ARC.canvas(512, ARC.H, x => drawLayer(x, area, 1));
    return (artCache[area.name] = a);
  };
  function drawLayer(x, area, depth) {
    const r = U.rng(area.name.length * 7 + depth), col = depth ? area.mid : area.far, W = 512, H = ARC.H;
    x.fillStyle = col;
    const base = depth ? H * 0.72 : H * 0.6;
    if (area.deco === 'gym') {
      if (!depth) { for (let i = 0; i < 6; i++) { x.fillRect(i * 90 + 10, base - 70, 60, 70); x.fillStyle = area.accent + '33'; x.fillRect(i * 90 + 18, base - 62, 44, 14); x.fillStyle = col; } x.fillRect(0, base, W, H); }
      else { for (let s = 0; s < 6; s++) x.fillRect(0, base - s * 8, W, 3); x.fillRect(0, base, W, H); x.fillStyle = area.accent + '55'; for (let i = 0; i < 8; i++) x.fillRect(i * 64 + 20, base - 54, 10, 22); }
    } else if (area.deco === 'lockers') {
      for (let i = 0; i < W / 14; i++) { const h = depth ? 60 : 90; x.fillRect(i * 14, base - h, 12, h); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(i * 14 + 2, base - h + 6, 8, 2); x.fillRect(i * 14 + 9, base - h / 2, 1, 4); x.fillStyle = col; }
      x.fillRect(0, base, W, H);
    } else if (area.deco === 'stadium') {
      if (!depth) { x.fillRect(0, base - 30, W, H); for (let i = 0; i < 4; i++) { x.fillRect(i * 128 + 50, base - 120, 4, 90); x.fillStyle = '#fff6c0'; x.fillRect(i * 128 + 42, base - 126, 20, 8); x.fillStyle = col; } }
      else { for (let i = 0; i < W; i += 2) x.fillRect(i, base - 20 - Math.round(Math.sin(i * 0.3) * 2 + r() * 3), 2, 30); x.fillRect(0, base, W, H); }
    } else if (area.deco === 'pipes') {
      for (let i = 0; i < 5; i++) { const y = base - 30 - i * (depth ? 14 : 22); x.fillRect(0, y, W, depth ? 5 : 8); for (let k = 0; k < 4; k++) x.fillRect(((r() * W) | 0), y - 30, depth ? 5 : 8, 30); }
      x.fillRect(0, base, W, H);
      if (!depth) { x.fillStyle = area.accent + '44'; for (let k = 0; k < 6; k++) x.fillRect(((r() * W) | 0), base - 100 + ((r() * 40) | 0), 3, 3); }
    } else if (area.deco === 'pool') {
      if (!depth) { x.fillRect(0, base - 50, W, H); x.fillStyle = area.accent + '30'; for (let i = 0; i < 8; i++) x.fillRect(i * 64 + 8, base - 110, 46, 40); x.fillStyle = col; for (let i = 0; i < 6; i++) x.fillRect(i * 86, base - 60, 70, 10); }
      else { x.fillRect(0, base, W, H); x.fillStyle = area.accent + '55'; for (let i = 0; i < W; i += 4) x.fillRect(i, base - 3 + Math.round(Math.sin(i * 0.12) * 2), 4, 3); x.fillStyle = '#ffffff22'; for (let k = 0; k < 7; k++) x.fillRect(0, base + 8 + k * 9, W, 1); for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#ff3d4a66' : '#ffffff66'; x.fillRect(i * 90 + 30, base - 30, 4, 30); } }
    } else if (area.deco === 'snow') {
      if (!depth) { for (let i = -1; i < 6; i++) { const cx = i * 100 + 40, hh = 80 + (r() * 50 | 0); x.fillStyle = col; x.beginPath(); x.moveTo(cx - 70, base); x.lineTo(cx, base - hh); x.lineTo(cx + 70, base); x.fill(); x.fillStyle = '#e8f0ff'; x.beginPath(); x.moveTo(cx - 18, base - hh + 26); x.lineTo(cx, base - hh); x.lineTo(cx + 18, base - hh + 26); x.fill(); } x.fillStyle = col; x.fillRect(0, base, W, H); }
      else { x.fillRect(0, base, W, H); for (let i = 0; i < 14; i++) { const tx = (i * 37 + (r() * 20 | 0)) % W, th = 26 + (r() * 22 | 0); for (let k = 0; k < th; k += 2) { const hw = Math.round((k / th) * 8); x.fillRect(tx - hw, base - th + k, hw * 2 + 1, 2); } } x.fillStyle = '#f4f8ff40'; x.fillRect(0, base, W, 2); }
    } else if (area.deco === 'cafe') {
      if (!depth) { x.fillRect(0, base - 120, W, H); x.fillStyle = area.accent + '28'; for (let i = 0; i < 6; i++) x.fillRect(i * 90 + 12, base - 104, 60, 30); x.fillStyle = '#00000030'; for (let i = 0; i < 6; i++) x.fillRect(i * 90 + 40, base - 104, 2, 30); }
      else { x.fillRect(0, base, W, H); for (let i = 0; i < 6; i++) { x.fillRect(i * 90 + 8, base - 16, 70, 4); x.fillRect(i * 90 + 12, base - 12, 3, 12); x.fillRect(i * 90 + 70, base - 12, 3, 12); x.fillStyle = area.accent + '66'; x.fillRect(i * 90 + 20, base - 19, 12, 3); x.fillRect(i * 90 + 48, base - 19, 12, 3); x.fillStyle = col; } }
    } else if (area.deco === 'city') {
      if (!depth) { for (let i = 0; i < 18; i++) { const bw = 20 + (r() * 16 | 0), bh = 50 + (r() * 90 | 0), bx = i * 30; x.fillStyle = col; x.fillRect(bx, base - bh, bw, bh + 200); x.fillStyle = r() < 0.5 ? area.accent + '55' : '#ffe95a44'; for (let wy = base - bh + 4; wy < base - 6; wy += 6) for (let wx = bx + 3; wx < bx + bw - 3; wx += 5) if (r() < 0.35) x.fillRect(wx, wy, 2, 3); } x.fillStyle = col; x.fillRect(0, base, W, H); }
      else { x.fillRect(0, base, W, H); for (let i = 0; i < 8; i++) { x.fillRect(i * 64 + 6, base - 18, 26, 18); x.fillRect(i * 64 + 44, base - 40, 2, 40); x.fillStyle = '#ff3d4a'; x.fillRect(i * 64 + 43, base - 42, 4, 2); x.fillStyle = col; } }
    } else if (area.deco === 'lab') {
      if (!depth) { x.fillRect(0, base - 120, W, H); for (let i = 0; i < 8; i++) { x.fillStyle = '#00000040'; x.fillRect(i * 64 + 4, base - 100, 56, 2); x.fillRect(i * 64 + 4, base - 70, 56, 2); x.fillStyle = area.accent + '40'; for (let k = 0; k < 4; k++) x.fillRect(i * 64 + 8 + k * 12, base - 110 + (k % 2) * 2, 6, 10); } }
      else { x.fillRect(0, base, W, H); for (let i = 0; i < 7; i++) { const tx = i * 74 + 20; x.fillRect(tx, base - 50, 10, 50); x.fillStyle = area.accent + '66'; x.fillRect(tx + 2, base - 40 + ((i * 7) % 12), 6, 38 - ((i * 7) % 12)); x.fillStyle = col; x.fillRect(tx - 6, base - 54, 22, 4); } }
    } else if (area.deco === 'cyber') {
      if (!depth) { x.fillRect(0, base - 140, W, H); x.strokeStyle = area.accent + '40'; x.lineWidth = 1; for (let i = 0; i < 14; i++) { const yy = base - 130 + (r() * 120 | 0), xx = (r() * W) | 0; x.beginPath(); x.moveTo(xx, yy); x.lineTo(xx + 40, yy); x.lineTo(xx + 50, yy + 10); x.lineTo(xx + 90, yy + 10); x.stroke(); x.fillStyle = area.accent + '80'; x.fillRect(xx + 88, yy + 8, 4, 4); } }
      else { x.fillRect(0, base, W, H); for (let i = 0; i < 5; i++) { const gx = i * 110 + 40; x.beginPath(); x.arc(gx, base - 10, 26, 0, 6.3); x.fill(); x.fillStyle = '#00000050'; x.beginPath(); x.arc(gx, base - 10, 9, 0, 6.3); x.fill(); x.fillStyle = col; for (let k = 0; k < 8; k++) { const a = k * 0.785; x.fillRect(gx + Math.cos(a) * 28 - 3, base - 10 + Math.sin(a) * 28 - 3, 6, 6); } } }
    } else {
      x.beginPath(); x.moveTo(0, H);
      for (let i = 0; i <= W; i += 8) x.lineTo(i, base - 16 - Math.sin(i / W * Math.PI * (depth ? 4 : 2)) * (depth ? 16 : 30));
      x.lineTo(W, H); x.fill();
      if (!depth) { x.fillStyle = '#f4f0d8'; x.beginPath(); x.arc(360, 46, 14, 0, 6.3); x.fill(); x.fillStyle = area.sky[0]; x.beginPath(); x.arc(366, 42, 12, 0, 6.3); x.fill(); }
    }
  }

  /* Pre-render the static tiles of a room to one canvas */
  JW.prerender = function (room) {
    const art = JW.art(room.area);
    const c = ARC.canvas(room.w, room.h), x = c.getContext('2d');
    const t = room.tiles, cols = room.cols;
    for (let r = 0; r < room.rows; r++) for (let col = 0; col < cols; col++) {
      const v = t[r * cols + col], X = col * TS, Y = r * TS;
      const v3 = (col * 7 + r * 13) % 3;
      if (v === SOLID) x.drawImage(r > 0 && !JW.isSolid(t[(r - 1) * cols + col]) ? art.top[v3] : art.solid[v3], X, Y);
      else if (v === ONE) x.drawImage(art.one, X, Y);
      else if (v === SPIKE) x.drawImage(art.spike, X, Y);
      else if (v === VENT) x.drawImage(art.vent, X, Y);
      else if (v === SPRING) x.drawImage(art.spring, X, Y);
      else if (v === ICE) x.drawImage(art.ice[v3], X, Y);
      else if (v === FIRE) x.drawImage(art.fire, X, Y);
    }
    // soft shadow under one-way platforms and ledges
    x.fillStyle = 'rgba(0,0,0,.18)';
    for (let r = 1; r < room.rows; r++) for (let col = 0; col < cols; col++) if (t[(r - 1) * cols + col] === ONE && t[r * cols + col] === E) x.fillRect(col * TS, r * TS - 9, TS, 2);
    room.pre = c;
    room.art = art;
    return c;
  };

  /* ================= Title logo ================= */
  JW.logo = function () {
    if (JW._logo) return JW._logo;
    const big = 5, sm = 3;
    const w = 300, h = 104;
    const mask = ARC.canvas(w, h, x => {
      ARC.text(x, '7', 8, 4, { scale: big, color: '#fff' });
      ARC.text(x, 'JOHNS,', 60, 12, { scale: sm + 1, color: '#fff' });
      ARC.text(x, '1', 8, 56, { scale: big, color: '#fff' });
      ARC.text(x, 'WILL', 60, 64, { scale: sm + 1, color: '#fff' });
    });
    const metal = (x, y0, y1, cols) => { const g = x.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => { g.addColorStop(c[0], c[1]); }); return g; };
    const fill = ARC.canvas(w, h, x => {
      // steel bands for the words, hot colors for the numbers
      x.fillStyle = metal(x, 12, 44, [[0, '#ffffff'], [0.45, '#c8d2ea'], [0.5, '#6a7898'], [0.75, '#9aa8c8'], [1, '#e8eeff']]); x.fillRect(56, 0, w, 52);
      x.fillStyle = metal(x, 64, 96, [[0, '#ffffff'], [0.45, '#c8d2ea'], [0.5, '#6a7898'], [0.75, '#9aa8c8'], [1, '#e8eeff']]); x.fillRect(56, 52, w, 52);
      x.fillStyle = metal(x, 4, 44, [[0, '#fff0a0'], [0.4, '#ff8a2a'], [0.55, '#d8301a'], [1, '#ff6a3a']]); x.fillRect(0, 0, 56, 52);
      x.fillStyle = metal(x, 56, 96, [[0, '#d0f4ff'], [0.4, '#3da8ff'], [0.55, '#1a4ad8'], [1, '#5ac8ff']]); x.fillRect(0, 52, 56, 52);
      // keep only the letter shapes
      x.globalCompositeOperation = 'destination-in';
      x.drawImage(mask, 0, 0);
    });
    const full = ARC.canvas(w + 8, h + 8, x => {
      const dark = SPR.solid(mask, '#140818'), rim = SPR.solid(mask, '#ff3d7f');
      x.drawImage(dark, 5, 6);
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-2, -2], [2, 2], [2, -2], [-2, 2]]) x.drawImage(dark, 2 + dx, 2 + dy);
      x.drawImage(rim, 2, 1);
      x.drawImage(fill, 2, 2);
    });
    return (JW._logo = { img: full, mask, w: w + 8, h: h + 8 });
  };
})();
