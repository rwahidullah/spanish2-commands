/* ATLANTA: HOOD RIDER — a first-person endless street ride through a cartoon Atlanta, coached by Arjun.
   Pseudo-3D road (curves + hills), pixel sprites, one crash ends the run. */
(function () {
  'use strict';
  const ARC = window.ARC, U = ARC.U;
  const W = ARC.W, H = ARC.H, input = ARC.input, audio = ARC.audio;
  const txt = ARC.text, tiny = ARC.tiny;
  const GK = 'ride';

  /* ---------- road and camera ---------- */
  const SEG = 200, ROAD_W = 1500, CAM_H = 520, DEPTH = 0.84, DRAW = 110, HZ = 96, CAMBACK = 300;
  const M = 285;                       // world units per meter
  const LANES = [-0.667, 0, 0.667];
  const PW = 0.13;                     // rider width (road half-width = 1)
  const GRAV = 5200, HOP_V = 2000, RAMP_V = 3900;

  /* ---------- content ---------- */
  const RIDES = [
    { id: 'bike', name: 'BMX BIKE', price: 0, spd: 1, grip: 1, hop: 1, desc: 'The classic. Does everything okay.' },
    { id: 'scooter', name: 'RENTAL SCOOTER', price: 180, spd: 1.06, grip: 1.12, hop: 0.92, desc: 'Found it on the sidewalk. Fast and twitchy.' },
    { id: 'cart', name: 'SHOPPING CART', price: 350, spd: 0.97, grip: 0.92, hop: 1, perk: 'reach', desc: 'Big basket: grabs peaches from farther away.' },
    { id: 'chair', name: 'OFFICE CHAIR', price: 600, spd: 0.98, grip: 1.04, hop: 1.22, desc: 'Gas lift means huge hops.' },
    { id: 'couch', name: 'THE COUCH', price: 1000, spd: 0.94, grip: 0.86, hop: 0.88, perk: 'comfy', desc: 'Shrugs off one bump per run. +25% aura.' },
    { id: 'gold', name: 'GOLD SCOOTER', price: 3000, spd: 1.1, grip: 1.12, hop: 1, perk: 'gold', desc: 'Every peach counts double. Pure aura.' }
  ];
  const THEMES = [
    { id: 'day', name: 'SUNNY DAY', price: 0, desc: 'Blue skies over the city in a forest.', sky: ['#4aa8f0', '#bfe6ff'], fog: '#cde6f4', ground: '#6a8a4a', side: '#b8b2a6', curb: ['#d9d4c8', '#9a958a'], road: ['#55545c', '#4f4e56'], lane: '#f2f2f2', sky2: '#9ec3dc', night: false },
    { id: 'golden', name: 'GOLDEN HOUR', price: 250, desc: 'Everything looks like a music video.', sky: ['#ff7a4a', '#ffd27a'], fog: '#f4b884', ground: '#8a7a3a', side: '#c4a88a', curb: ['#e2c6a0', '#a88a6a'], road: ['#5a4a52', '#544450'], lane: '#fff0c0', sky2: '#c45a5a', night: false },
    { id: 'neon', name: 'MIDNIGHT NEON', price: 450, desc: 'Streetlights, neon signs, no sleep.', sky: ['#07031a', '#2c0b4e'], fog: '#1e0c38', ground: '#141022', side: '#3a3450', curb: ['#ff6ab0', '#3a3450'], road: ['#1d1b28', '#1a1824'], lane: '#3df2ff', sky2: '#2a1a50', night: true },
    { id: 'rain', name: 'RAINY DAY', price: 450, desc: 'Wet roads. Puddles make you slide.', sky: ['#47505e', '#7c8696'], fog: '#6e7886', ground: '#3e5236', side: '#7c7a78', curb: ['#a0a0a0', '#6a6a6a'], road: ['#383a42', '#34363e'], lane: '#d8d8d8', sky2: '#5a6272', night: false, rain: true },
    { id: 'ohio', name: 'OHIO', price: 0, lock: 'r_ohio', desc: 'Survive the Ohio Zone to unlock. Nothing makes sense.', sky: ['#1a3a12', '#c8e44a'], fog: '#a6c24a', ground: '#c8a83a', side: '#8a9a5a', curb: ['#e4ff6a', '#5a6a2a'], road: ['#3a3a2a', '#363626'], lane: '#ff4aff', sky2: '#6a8a2a', night: false }
  ];
  const POWERS = [
    { id: 'zoom', name: 'ZOOM', price: 0, dur: [3, 4, 5], desc: 'Speed burst. Smash cones and trash.' },
    { id: 'armor', name: 'PLOT ARMOR', price: 300, dur: [6, 9, 12], desc: 'A shield that eats one crash.' },
    { id: 'magnet', name: 'PEACH MAGNET', price: 400, dur: [8, 11, 14], desc: 'Pulls in every peach nearby.' },
    { id: 'matrix', name: 'MATRIX MODE', price: 650, dur: [4, 5.5, 7], desc: 'Slows time. Near misses pay double.' }
  ];
  const UPG = [0, 350, 800];
  const findT = id => THEMES.find(t => t.id === id) || THEMES[0];
  const findR = id => RIDES.find(t => t.id === id) || RIDES[0];
  const findP = id => POWERS.find(t => t.id === id) || POWERS[0];

  const SAY = {
    start: ["Ight bro. Pedal. Don't hit nothing.", 'Lock in. Peachtree got potholes deeper than my rent.', "If you crash I'm posting it.", 'My mom said be home by the streetlights. GO.', 'Ride like the group chat is watching.'],
    near: ['AURA FARMING FR', 'bro has the rizz', 'that was CRAZY', '+1000 aura', 'who let him cook', 'nah that was clean'],
    crash: ["you're cooked", 'bro got ratioed by the street', "that's crazy... anyway", "I'm not mad. I'm disappointed.", 'skill issue (respectfully)', 'chat clip that', 'L + ratio + get up'],
    peach: ['peach state fr', 'we gettin peaches', 'bag secured'],
    tax: ['he FANUM TAXED you bro', 'the tax man came', 'bro took your peaches LOL'],
    air: ['SEND IT', "bro's flying", 'gravity is optional'],
    zoom: ['ZOOOOOOM'], armor: ['plot armor activated', 'main character energy'], magnet: ['peaches be magnetized fr'], matrix: ['matrix mode. very sigma.'],
    soft: ['bonk', 'watch the road bro', 'that cone had a family']
  };
  const BUB = {
    scroll: ['SKIBIDI', 'FANUM TAX', 'OHIO RIZZ', 'MEWING DAY 400', 'SIGMA GRINDSET', 'AURA -1000', '6 7!!', 'ONE MORE VIDEO', 'BRAINROT'],
    couple: ['SO... WHAT ARE WE?', 'U UP?', 'JUST FRIENDS RIGHT?', 'MY MOM LIKES YOU', '...', 'DID U SEE MY STORY?', 'WHO IS JESSICA?'],
    streamer: ['CHAT IS THIS REAL', 'W CHAT', 'WE LIVE!', 'GIFT SUBS BRO', 'CHAT CLIP THAT'],
    fanum: ['FANUM TAX!'],
    ped: ['', '', 'HEY!', 'WATCH IT', 'NICE BIKE']
  };
  const CHAT = [['peachfan23', 'W RIDER'], ['xx_sigma_xx', 'bro is cooked'], ['user8812', '+1000 AURA'], ['grandma_jo', 'who let him cook'], ['mewer', 'skibidi'], ['atlkid', '6 7'], ['lurker', 'ratio'], ['modbot', 'CHAT IS THIS REAL'], ['arjunfan', 'ARJUN 4 PREZ'], ['ohio_man', 'ohio moment'], ['lilbro', 'LETS GOOO'], ['hater99', 'mid'], ['coachk', 'lock in']];
  const BILLS = [['MEWING', 'CLASS 2PM'], ['+1000', 'AURA'], ['SIGMA', 'GRINDSET'], ['OHIO', 'EXIT 3 MI'], ['RIZZ', 'ACADEMY'], ['SKIBIDI', 'DENTAL'], ['LOCK IN'], ['NO CAP', 'AUTO SALES'], ['COOKED?', 'CALL ARJUN'], ['FANUM TAX', 'FREE SAT'], ['PEACH PIE', '4 LIFE'], ['ARJUN', '4 PREZ']];
  const SHOPS = ['WINGS', 'BARBER', 'TIRES', 'CORNER STORE', 'PHONE FIX', 'WAFFLES 24/7', 'BEAUTY SUPPLY', 'TAX PREP', 'LEMON PEPPER', 'PEACH CELL', 'GYM', 'PAWN'];
  const STREETS = ['PEACHTREE ST', 'PEACHTREE RD', 'PEACHTREE AVE', 'W PEACHTREE', 'PEACHTREE PL', 'PEACHTREE CIR', 'PEACHTREE WAY'];

  ARC.defineAchievements('ride', [
    { id: 'r_first', name: 'Pedal Pusher', desc: 'Finish your first Hood Rider run.' },
    { id: 'r_1k', name: 'Peachtree Local', desc: 'Ride 1,000 m in one run.' },
    { id: 'r_5k', name: 'Perimeter Legend', desc: 'Ride 5,000 m in one run.' },
    { id: 'r_peach', name: 'Peach State', desc: 'Grab 100 peaches in one run.' },
    { id: 'r_aura', name: 'Aura Farmer', desc: 'Pull off 10 near misses in one run.' },
    { id: 'r_tax', name: 'Taxed', desc: 'Get hit with the Fanum Tax.' },
    { id: 'r_air', name: 'Send It', desc: 'Stay in the air for 1.4 seconds.' },
    { id: 'r_cop', name: 'Outran The Sirens', desc: 'Survive a police chase.' },
    { id: 'r_ohio', name: 'Only In Ohio', desc: 'Survive the Ohio Zone. Unlocks the OHIO theme.' },
    { id: 'r_garage', name: 'Full Garage', desc: 'Own every ride in Arjun\'s Garage.' },
    { id: 'r_couch', name: 'Couch Potato', desc: 'Ride 2,000 m on the couch.', secret: true },
    { id: 'r_clip', name: 'Clipped', desc: 'Near-miss a streamer. You are on stream now.', secret: true }
  ]);

  /* ---------- tiny helpers ---------- */
  const mixCache = new Map();
  const hexRGB = c => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  function mix(a, b, f) {
    const q = Math.round(U.clamp(f, 0, 1) * 16), k = a + b + q;
    let v = mixCache.get(k);
    if (!v) { const A = hexRGB(a), B = hexRGB(b); v = 'rgb(' + A.map((x, i) => Math.round(x + (B[i] - x) * q / 16)).join(',') + ')'; mixCache.set(k, v); }
    return v;
  }
  const SKINS = ['#f2c29b', '#d9a679', '#b07b52', '#8a5a3a', '#6b4128', '#4e2e1c'];
  const HAIRS = ['#1a120c', '#3a2618', '#6b3f1f', '#0d0b10', '#c8a060', '#2a1a12'];
  const SHIRTS = ['#e03a3a', '#3a7ae0', '#f2c23a', '#3dbb5a', '#a04ad0', '#f2f2f2', '#2a2a2a', '#ff8a2a', '#2ad0c0', '#ff6ab0'];
  const PANTS = ['#2c3a5a', '#1a1a1a', '#5a4a3a', '#3a5a8a', '#6a6a72'];
  const CARS = ['#c83a3a', '#3a6ac8', '#e8e8e8', '#2a2a2a', '#c8a83a', '#3a9a5a', '#8a8a92', '#7a3ac8', '#d86a2a'];

  /* ======================= Pixel art (drawn once) ======================= */
  function person(x, o) {
    // 12 x 32 person, front-ish view. o: {skin, hair, shirt, pants, frame, phone, hunch, look}
    const P = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
    const hy = o.hunch ? 1 : 0, f = o.frame || 0;
    // legs
    P(o.pants, 3, 19, 3, 10 - (f ? 1 : 0)); P(o.pants, 6, 19, 3, 9 + (f ? 1 : 0));
    P('#1a1a1a', 2, 28 - (f ? 1 : 0), 4, 2); P('#1a1a1a', 6, 28 + (f ? 1 : 0) - 1, 4, 2);
    if (o.shoe) { P(o.shoe, 2, 29 - (f ? 1 : 0), 4, 1); P(o.shoe, 6, 29 + (f ? 1 : 0) - 1, 4, 1); }
    // body
    P(o.shirt, 2, 10 + hy, 8, 10); P('rgba(0,0,0,.18)', 8, 10 + hy, 2, 10);
    // arms
    if (o.phone) { P(o.shirt, 1, 11 + hy, 2, 5); P(o.shirt, 9, 11 + hy, 2, 5); P(o.skin, 3, 15 + hy, 6, 2); P('#101018', 4, 13 + hy, 4, 3); P('#8ad8ff', 5, 13 + hy, 2, 2); }
    else { P(o.shirt, 0, 11 + hy, 2, 6); P(o.shirt, 10, 11 + hy, 2, 6); P(o.skin, 0, 17 + hy, 2, 2); P(o.skin, 10, 17 + hy, 2, 2); }
    // head
    P(o.skin, 3, 3 + hy * 2, 6, 7); P('rgba(0,0,0,.15)', 8, 3 + hy * 2, 1, 7);
    P(o.hair, 3, 2 + hy * 2, 6, 2); P(o.hair, 2, 3 + hy * 2, 1, 3); P(o.hair, 9, 3 + hy * 2, 1, 3);
    if (o.cap) { P(o.cap, 2, 1 + hy * 2, 8, 3); P(o.cap, o.look < 0 ? 0 : 8, 3 + hy * 2, 4, 1); }
    if (!o.hunch) { P('#1a1010', 4 + (o.look || 0), 6, 1, 1); P('#1a1010', 7 + (o.look || 0), 6, 1, 1); }
    else { P('#1a1010', 4, 8, 1, 1); P('#1a1010', 7, 8, 1, 1); P('rgba(138,216,255,.35)', 3, 6, 6, 4); }
  }
  let ARTS = {};
  function art(night) {
    const key = night ? 'n' : 'd';
    if (ARTS[key]) return ARTS[key];
    const A = {}, rnd = U.rng(night ? 77 : 33), R = (a, b) => a + rnd() * (b - a), RI = (a, b) => Math.floor(R(a, b + 1)), pick = arr => arr[Math.floor(rnd() * arr.length)];
    const C = ARC.canvas;
    const win = (x, wx, wy, ww, wh) => { const lit = night && rnd() < 0.55; x.fillStyle = lit ? pick(['#ffd27a', '#ffe9a8', '#ffb35a']) : night ? '#141826' : '#2a3448'; x.fillRect(wx, wy, ww, wh); if (!lit && !night) { x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(wx, wy, 1, wh); } };
    // --- buildings ---
    A.bld = [];
    const BRICKS = ['#9a4a3a', '#8a3a30', '#b0603a', '#7a5a4a', '#a8806a', '#6a4a5a'];
    for (let v = 0; v < 4; v++) A.bld.push(C(72, 104, x => { // brick apartment
      const c = pick(BRICKS); x.fillStyle = c; x.fillRect(0, 8, 72, 96);
      x.fillStyle = 'rgba(0,0,0,.12)'; for (let y = 10; y < 104; y += 3) x.fillRect(0, y, 72, 1);
      x.fillStyle = '#3a3a40'; x.fillRect(0, 6, 72, 3);
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { win(x, 6 + k * 17, 14 + r * 20, 9, 12); if (rnd() < 0.2) { x.fillStyle = '#d8d8d8'; x.fillRect(6 + k * 17, 24 + r * 20, 7, 4); } }
      if (rnd() < 0.6) { x.fillStyle = '#1a1a1a'; for (let r = 0; r < 4; r++) { x.fillRect(40, 27 + r * 20, 20, 1); x.fillRect(40, 27 + r * 20, 1, 6); x.fillRect(59, 27 + r * 20, 1, 6); } }
      x.fillStyle = '#2a2a30'; x.fillRect(30, 88, 12, 16); x.fillStyle = night ? '#ffd27a' : '#556'; x.fillRect(32, 90, 8, 3);
    }));
    for (let v = 0; v < 5; v++) A.bld.push(C(80, 64, x => { // storefront
      const wall = pick(['#e8d8b8', '#c8c0b0', '#7aa0b8', '#b8d8a8', '#e0b8b8', '#f0e0a0', '#a8a0c8']);
      x.fillStyle = wall; x.fillRect(0, 0, 80, 64); x.fillStyle = 'rgba(0,0,0,.15)'; x.fillRect(0, 0, 80, 2);
      const name = SHOPS[(v * 5 + RI(0, 11)) % SHOPS.length], neon = pick(['#ff4a6a', '#3df2ff', '#ffd23f', '#9cf26b', '#ff6ab0']);
      x.fillStyle = night ? '#0c0a18' : '#2a2a3a'; x.fillRect(4, 6, 72, 12);
      tiny(x, name, 40, 10, night ? neon : '#ffffff', 'center');
      if (night) { x.fillStyle = neon; x.globalAlpha = 0.3; x.fillRect(3, 5, 74, 1); x.fillRect(3, 18, 74, 1); x.globalAlpha = 1; }
      const aw = pick(['#e03a3a', '#3a7ae0', '#3dbb5a', '#f2c23a']);
      for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? aw : '#f2f2f2'; x.fillRect(i * 8, 22, 8, 6); }
      x.fillStyle = night ? '#ffe2a0' : '#7fa8c8'; x.fillRect(6, 32, 40, 26); x.fillStyle = 'rgba(255,255,255,.3)'; x.fillRect(8, 34, 3, 22);
      if (night) { x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(14, 44, 6, 14); x.fillRect(30, 46, 5, 12); }
      x.fillStyle = '#3a2a1a'; x.fillRect(54, 34, 16, 30); x.fillStyle = '#888'; x.fillRect(66, 48, 2, 2);
    }));
    for (let v = 0; v < 2; v++) A.bld.push(C(56, 150, x => { // midtown tower
      const g = x.createLinearGradient(0, 0, 56, 0); g.addColorStop(0, night ? '#1a2040' : '#5a7aa8'); g.addColorStop(1, night ? '#0c1024' : '#36507a');
      x.fillStyle = g; x.fillRect(4, 14, 48, 136); x.fillStyle = night ? '#2a2a4a' : '#8aa8c8'; x.fillRect(16, 4, 24, 12); x.fillRect(26, 0, 4, 6);
      for (let r = 0; r < 26; r++) for (let k = 0; k < 6; k++) { x.fillStyle = night ? (rnd() < 0.4 ? '#ffe2a0' : '#141830') : (rnd() < 0.5 ? '#a8c8e8' : '#4a6890'); x.fillRect(7 + k * 7, 18 + r * 5, 5, 3); }
      if (night) { x.fillStyle = '#ff3a3a'; x.fillRect(27, 0, 2, 1); }
    }));
    A.bld.push(C(80, 56, x => { // mural wall
      x.fillStyle = '#e8e0d0'; x.fillRect(0, 0, 80, 56);
      const g = x.createLinearGradient(0, 0, 80, 56); g.addColorStop(0, '#ff6ab0'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#3df2ff');
      x.fillStyle = g; x.fillRect(4, 4, 72, 48);
      x.fillStyle = '#ff9a5a'; x.beginPath(); x.arc(26, 28, 13, 0, 7); x.fill(); x.fillStyle = '#ffb88a'; x.beginPath(); x.arc(22, 24, 5, 0, 7); x.fill();
      x.fillStyle = '#3dbb5a'; x.fillRect(26, 12, 6, 4); x.fillStyle = '#6a3a1a'; x.fillRect(25, 13, 2, 4);
      txt(x, 'ATL', 58, 22, { color: '#ffffff', align: 'center', outline: '#2a0a3a' });
      if (night) { x.fillStyle = 'rgba(10,6,30,.45)'; x.fillRect(0, 0, 80, 56); }
    }));
    A.bld.push(C(72, 56, x => { // house with porch
      const c = pick(['#e8e0b0', '#a8c8d8', '#d8a8a8', '#f0f0f0']);
      x.fillStyle = '#5a3a2a'; x.beginPath(); x.moveTo(0, 22); x.lineTo(36, 2); x.lineTo(72, 22); x.fill();
      x.fillStyle = c; x.fillRect(4, 22, 64, 34); x.fillStyle = 'rgba(0,0,0,.1)'; for (let y = 24; y < 56; y += 3) x.fillRect(4, y, 64, 1);
      win(x, 10, 28, 12, 10); win(x, 50, 28, 12, 10);
      x.fillStyle = '#f2f2f2'; x.fillRect(4, 42, 64, 2); for (let i = 0; i < 9; i++) x.fillRect(5 + i * 8, 44, 1, 12);
      x.fillStyle = '#4a2a1a'; x.fillRect(30, 30, 12, 26);
    }));
    A.bld.push(C(96, 48, x => { // gas station
      x.fillStyle = '#e8e8e8'; x.fillRect(0, 4, 96, 8); x.fillStyle = '#e03a3a'; x.fillRect(0, 10, 96, 3);
      x.fillStyle = '#bbb'; x.fillRect(12, 13, 4, 35); x.fillRect(80, 13, 4, 35);
      x.fillStyle = '#3a3a4a'; x.fillRect(36, 26, 10, 22); x.fillRect(52, 26, 10, 22); x.fillStyle = night ? '#9cf26b' : '#2a5a2a'; x.fillRect(38, 29, 6, 4); x.fillRect(54, 29, 6, 4);
      x.fillStyle = '#1a1a2a'; x.fillRect(64, 0, 30, 12); tiny(x, 'GAS 3.67', 79, 4, night ? '#ffd23f' : '#ffffff', 'center');
      if (night) { x.fillStyle = 'rgba(255,240,200,.25)'; x.fillRect(0, 13, 96, 35); }
    }));
    // --- props ---
    A.tree = [0, 1, 2].map(v => C(44, 64, x => {
      x.fillStyle = '#5a3a22'; x.fillRect(19, 36, 6, 28);
      const g = [night ? '#1a3a2a' : '#2f7a3a', night ? '#224a32' : '#3d9a48', night ? '#2a5a3a' : '#5ab85a'];
      for (let i = 0; i < 14; i++) { x.fillStyle = g[i % 3]; x.beginPath(); x.arc(22 + R(-14, 14), 22 + R(-14, 12), R(7, 12), 0, 7); x.fill(); }
    }));
    A.lamp = C(18, 84, x => {
      x.fillStyle = '#3a3a44'; x.fillRect(2, 8, 3, 76); x.fillRect(2, 6, 12, 3); x.fillStyle = night ? '#fff2b0' : '#d8d8d8'; x.fillRect(10, 9, 6, 3);
      if (night) { x.fillStyle = 'rgba(255,230,150,.22)'; x.beginPath(); x.arc(13, 12, 6, 0, 7); x.fill(); }
    });
    A.hydrant = C(8, 10, x => { x.fillStyle = '#d83a2a'; x.fillRect(2, 2, 4, 8); x.fillRect(0, 4, 8, 2); x.fillRect(1, 0, 6, 2); });
    A.signs = STREETS.map(s => C(48, 40, x => { x.fillStyle = '#5a5a62'; x.fillRect(22, 8, 3, 32); x.fillStyle = '#1f7a3a'; x.fillRect(0, 0, 48, 9); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 48, 1); tiny(x, s, 24, 2, '#ffffff', 'center'); }));
    A.stop = C(44, 34, x => { x.fillStyle = '#3a3a44'; x.fillRect(0, 0, 44, 3); x.fillRect(1, 0, 2, 34); x.fillRect(41, 0, 2, 34); x.fillStyle = 'rgba(160,200,230,.45)'; x.fillRect(3, 3, 38, 22); x.fillStyle = '#7a5a3a'; x.fillRect(6, 24, 32, 3); x.fillStyle = '#ffd23f'; x.fillRect(28, 6, 11, 14); tiny(x, 'BUS', 33, 10, '#1a1a1a', 'center'); });
    A.bill = BILLS.map(L => C(100, 64, x => {
      x.fillStyle = '#4a4a52'; x.fillRect(22, 40, 4, 24); x.fillRect(74, 40, 4, 24);
      x.fillStyle = '#1a1a22'; x.fillRect(0, 0, 100, 42); x.fillStyle = pick(['#ffd23f', '#ff6ab0', '#3df2ff', '#9cf26b', '#ffffff', '#ff8a2a']); x.fillRect(2, 2, 96, 38);
      L.forEach((s, i) => tiny(x, s, 50, L.length === 1 ? 15 : 8 + i * 14, '#1a1a22', 'center', 2));
      if (night) { x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(2, 2, 96, 38); }
    }));
    A.ohioBill = C(100, 64, x => { x.fillStyle = '#4a4a52'; x.fillRect(22, 40, 4, 24); x.fillRect(74, 40, 4, 24); x.fillStyle = '#e4ff6a'; x.fillRect(0, 0, 100, 42); tiny(x, 'WELCOME', 50, 8, '#3a0a3a', 'center', 2); tiny(x, 'TO OHIO', 50, 22, '#3a0a3a', 'center', 2); });
    A.light = [0, 1].map(f => C(16, 72, x => { x.fillStyle = '#2a2a30'; x.fillRect(6, 20, 3, 52); x.fillStyle = '#1a1a1a'; x.fillRect(3, 0, 10, 22); ['#ff3a3a', '#ffd23f', '#3dff6a'].forEach((c, i) => { x.fillStyle = (f ? i === 2 : i === 0) ? c : '#3a3a3a'; x.fillRect(5, 2 + i * 7, 6, 5); }); }));
    A.speaker = C(18, 30, x => { x.fillStyle = '#1a1a1a'; x.fillRect(0, 0, 18, 30); x.fillStyle = '#3a3a3a'; x.beginPath(); x.arc(9, 9, 6, 0, 7); x.fill(); x.beginPath(); x.arc(9, 22, 5, 0, 7); x.fill(); x.fillStyle = '#ff6ab0'; x.fillRect(8, 8, 2, 2); });
    // --- road obstacles ---
    A.car = CARS.map(c => C(32, 24, x => {
      x.fillStyle = '#111'; x.fillRect(2, 19, 6, 5); x.fillRect(24, 19, 6, 5);
      x.fillStyle = c; x.fillRect(0, 9, 32, 13); x.fillRect(4, 2, 24, 9);
      x.fillStyle = '#1a2030'; x.fillRect(6, 3, 20, 6); x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(7, 4, 4, 1);
      x.fillStyle = '#ff2a2a'; x.fillRect(1, 11, 6, 3); x.fillRect(25, 11, 6, 3);
      x.fillStyle = '#f2f2e0'; x.fillRect(12, 15, 8, 3); x.fillStyle = '#222'; x.fillRect(0, 19, 32, 2);
      x.fillStyle = 'rgba(0,0,0,.2)'; x.fillRect(0, 18, 32, 1);
    }));
    A.cop = [0, 1].map(f => C(32, 26, x => {
      x.fillStyle = '#111'; x.fillRect(2, 21, 6, 5); x.fillRect(24, 21, 6, 5);
      x.fillStyle = '#f2f2f2'; x.fillRect(0, 11, 32, 13); x.fillRect(4, 4, 24, 9); x.fillStyle = '#1a1a2a'; x.fillRect(0, 17, 32, 5);
      x.fillStyle = '#1a2030'; x.fillRect(6, 5, 20, 6);
      x.fillStyle = f ? '#ff2a2a' : '#6a1a1a'; x.fillRect(8, 1, 8, 3); x.fillStyle = f ? '#1a3a8a' : '#3a7aff'; x.fillRect(16, 1, 8, 3);
      x.fillStyle = '#ff2a2a'; x.fillRect(1, 13, 5, 3); x.fillRect(26, 13, 5, 3);
      tiny(x, 'POLICE', 16, 12, '#1a1a2a', 'center');
    }));
    A.bus = C(40, 48, x => {
      x.fillStyle = '#111'; x.fillRect(3, 43, 8, 5); x.fillRect(29, 43, 8, 5);
      x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, 40, 44); x.fillStyle = '#2a7ac8'; x.fillRect(0, 26, 40, 6); x.fillStyle = '#ff8a2a'; x.fillRect(0, 32, 40, 2);
      x.fillStyle = '#111'; x.fillRect(4, 2, 32, 6); tiny(x, 'NOT IN', 20, 3, '#ffb020', 'center');
      x.fillStyle = '#1a2030'; x.fillRect(4, 10, 32, 13);
      x.fillStyle = '#ffd23f'; x.fillRect(6, 12, 28, 9); tiny(x, 'ARJUN', 20, 12, '#1a1a1a', 'center'); tiny(x, '4 PREZ', 20, 17, '#e03a3a', 'center');
      x.fillStyle = '#ff2a2a'; x.fillRect(1, 36, 5, 4); x.fillRect(34, 36, 5, 4);
    });
    A.cone = C(8, 11, x => { x.fillStyle = '#ff7a1a'; x.fillRect(3, 0, 2, 2); x.fillRect(2, 2, 4, 4); x.fillRect(1, 6, 6, 3); x.fillStyle = '#ffffff'; x.fillRect(2, 4, 4, 1); x.fillRect(1, 7, 6, 1); x.fillStyle = '#d0601a'; x.fillRect(0, 9, 8, 2); });
    A.barrier = C(30, 13, x => { for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#ffffff' : '#ff7a1a'; x.fillRect(i * 5, 1, 5, 5); } x.fillStyle = '#ffd23f'; x.fillRect(2, 0, 2, 1); x.fillRect(26, 0, 2, 1); x.fillStyle = '#5a5a5a'; x.fillRect(3, 6, 2, 7); x.fillRect(25, 6, 2, 7); x.fillRect(1, 11, 6, 2); x.fillRect(23, 11, 6, 2); });
    A.trash = C(18, 11, x => { x.fillStyle = '#1a1a22'; x.beginPath(); x.arc(5, 7, 5, 0, 7); x.fill(); x.beginPath(); x.arc(12, 6, 6, 0, 7); x.fill(); x.fillStyle = '#3a3a48'; x.fillRect(10, 2, 2, 2); x.fillRect(3, 4, 2, 1); x.fillStyle = '#ffd23f'; x.fillRect(12, 0, 2, 2); });
    A.pothole = C(32, 8, x => { x.fillStyle = '#6a6a6a'; x.beginPath(); x.ellipse(16, 4, 16, 4, 0, 0, 7); x.fill(); x.fillStyle = '#141414'; x.beginPath(); x.ellipse(16, 4, 13, 3, 0, 0, 7); x.fill(); x.fillStyle = '#2a2a2a'; x.fillRect(8, 5, 10, 1); });
    A.puddle = C(30, 6, x => { x.fillStyle = 'rgba(120,170,220,.75)'; x.beginPath(); x.ellipse(15, 3, 15, 3, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.fillRect(8, 2, 6, 1); });
    A.scoot = C(32, 15, x => { for (let k = 0; k < 3; k++) { const ox = k * 9, c = ['#ff6ab0', '#9cf26b', '#ff6ab0'][k]; x.fillStyle = '#222'; x.fillRect(ox + 1, 12, 4, 3); x.fillRect(ox + 10, 12, 4, 3); x.fillStyle = c; x.fillRect(ox + 1, 10, 13, 2); x.fillRect(ox + 11 - k * 4, 2 + k, 2, 9); x.fillStyle = '#ddd'; x.fillRect(ox + 8 - k * 4, 2 + k, 7, 1); } });
    A.ramp = C(30, 16, x => { x.fillStyle = '#7a7a7a'; x.fillRect(0, 12, 6, 4); x.fillRect(24, 12, 6, 4); x.fillStyle = '#c8945a'; x.beginPath(); x.moveTo(0, 14); x.lineTo(4, 0); x.lineTo(26, 0); x.lineTo(30, 14); x.fill(); x.fillStyle = '#a87440'; x.fillRect(2, 12, 26, 2); x.fillStyle = '#ffd23f'; for (let i = 0; i < 3; i++) { x.fillRect(11, 9 - i * 4, 2, 2); x.fillRect(13, 8 - i * 4, 4, 2); x.fillRect(17, 9 - i * 4, 2, 2); } });
    A.peach = C(10, 10, x => { x.fillStyle = '#ff8a4a'; x.beginPath(); x.arc(5, 6, 4, 0, 7); x.fill(); x.fillStyle = '#ffb07a'; x.fillRect(3, 4, 2, 2); x.fillStyle = '#e8603a'; x.fillRect(5, 3, 1, 6); x.fillStyle = '#3dbb5a'; x.fillRect(5, 0, 4, 2); x.fillStyle = '#6a3a1a'; x.fillRect(4, 1, 1, 2); });
    A.can = C(8, 12, x => { x.fillStyle = '#c8c8d0'; x.fillRect(1, 0, 6, 2); x.fillStyle = '#7a2ad0'; x.fillRect(0, 2, 8, 10); x.fillStyle = '#3df2ff'; x.fillRect(4, 3, 2, 3); x.fillRect(2, 5, 4, 2); x.fillRect(2, 7, 2, 3); x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(1, 3, 1, 8); });
    A.corn = C(12, 34, x => { x.fillStyle = '#3d8a2a'; x.fillRect(5, 4, 2, 30); x.fillRect(0, 14, 5, 2); x.fillRect(7, 20, 5, 2); x.fillStyle = '#ffd23f'; x.fillRect(4, 4, 4, 9); x.fillStyle = '#e8b82a'; x.fillRect(5, 5, 1, 7); x.fillStyle = '#1a1a1a'; x.fillRect(4, 7, 1, 1); x.fillRect(7, 7, 1, 1); x.fillRect(5, 10, 2, 1); });
    // --- people ---
    A.ped = [];
    for (let v = 0; v < 8; v++) { const o = { skin: SKINS[v % SKINS.length], hair: pick(HAIRS), shirt: pick(SHIRTS), pants: pick(PANTS), shoe: pick(['#ffffff', '#e03a3a', '#1a1a1a']), cap: rnd() < 0.3 ? pick(SHIRTS) : null, look: 0 }; A.ped.push([0, 1].map(f => C(12, 32, x => person(x, Object.assign({}, o, { frame: f }))))); }
    A.scroll = [];
    for (let v = 0; v < 4; v++) { const o = { skin: SKINS[(v * 2 + 1) % SKINS.length], hair: pick(HAIRS), shirt: pick(SHIRTS), pants: pick(PANTS), phone: true, hunch: true }; A.scroll.push([0, 1].map(f => C(12, 32, x => { person(x, Object.assign({}, o, { frame: f })); x.fillStyle = 'rgba(138,216,255,.25)'; x.fillRect(2, 11, 8, 8); }))); }
    A.couple = [];
    for (let v = 0; v < 3; v++) A.couple.push(C(28, 32, x => {
      x.save(); person(x, { skin: SKINS[(v + 1) % 6], hair: pick(HAIRS), shirt: pick(SHIRTS), pants: pick(PANTS), look: -1 }); x.restore();
      x.save(); x.translate(15, 0); person(x, { skin: SKINS[(v + 4) % 6], hair: pick(HAIRS), shirt: pick(SHIRTS), pants: pick(PANTS), look: 1, cap: v === 1 ? '#3a3a3a' : null }); x.restore();
      x.fillStyle = '#ff6ab0'; x.fillRect(12, 0, 2, 2); x.fillRect(15, 0, 2, 2); x.fillRect(13, 2, 1, 1); x.fillRect(15, 2, 1, 1); // a heart split down the middle
    }));
    A.streamer = [0, 1].map(f => C(26, 34, x => {
      x.save(); x.translate(7, 2); person(x, { skin: SKINS[3], hair: '#0d0b10', shirt: '#1a1a1a', pants: '#3a3a8a', cap: '#e03a3a', look: 0, frame: f }); x.restore();
      x.fillStyle = '#8a8a8a'; x.fillRect(3, 4, 1, 12); x.fillRect(4, 15, 4, 1); x.fillStyle = '#101018'; x.fillRect(1, 1, 5, 4); x.fillStyle = '#ff4a6a'; x.fillRect(2, 2, 1, 1);
      x.strokeStyle = f ? '#ffffff' : '#fff4d0'; x.lineWidth = 2; x.beginPath(); x.arc(21, 6, 4, 0, 7); x.stroke(); x.fillStyle = '#8a8a8a'; x.fillRect(20, 10, 1, 8);
      x.fillStyle = '#3df2ff'; x.fillRect(8, 6, 1, 3);
    }));
    A.fanum = C(24, 42, x => {
      x.fillStyle = '#c8a070'; x.fillRect(1, 0, 22, 9); x.fillStyle = '#7a5a3a'; x.fillRect(11, 9, 2, 6);
      tiny(x, 'FANUM', 12, 0, '#1a1a1a', 'center'); tiny(x, 'TAX', 12, 5 - 1, '#c81a1a', 'center');
      x.save(); x.translate(6, 10); person(x, { skin: SKINS[2], hair: '#1a120c', shirt: '#3a7ae0', pants: '#1a1a1a', shoe: '#ffffff', look: 0 }); x.restore();
      x.fillStyle = '#ff8a4a'; x.fillRect(16, 26, 4, 4); x.fillStyle = '#ffffff'; x.fillRect(10, 17, 4, 1);
    });
    A.dog = [0, 1].map(f => C(16, 11, x => { x.fillStyle = '#a8703a'; x.fillRect(2, 3, 10, 5); x.fillRect(11, 0, 5, 5); x.fillStyle = '#6a4220'; x.fillRect(14, 1, 2, 2); x.fillRect(0, 2, 2, 2); x.fillStyle = '#1a1a1a'; x.fillRect(14, 2, 1, 1); x.fillStyle = '#a8703a'; x.fillRect(3, 8, 2, 3 - f); x.fillRect(9, 8, 2, 2 + f); x.fillRect(5, 8, 1, 2 + f); x.fillRect(11, 8, 1, 3 - f); x.fillStyle = '#e03a3a'; x.fillRect(11, 5, 3, 1); }));
    // --- skyline (wraps every 400 px) ---
    A.skyline = C(400, 70, x => {
      const col = night ? '#120c28' : '#6f8fb0', lit = ['#ffe2a0', '#ffd27a', '#ff9ad0'];
      x.fillStyle = night ? '#1a1236' : '#8fb0cc';
      for (let i = 0; i < 26; i++) { const w = R(10, 26), h = R(10, 30), px = R(0, 400); x.fillRect(px, 70 - h, w, h); }
      x.fillStyle = col;
      const towers = [[40, 48, 14], [70, 60, 12], [96, 40, 18], [150, 66, 10], [175, 52, 16], [230, 44, 20], [262, 58, 12], [300, 36, 16], [340, 62, 14], [372, 46, 18]];
      towers.forEach(([px, h, w], i) => {
        x.fillRect(px, 70 - h, w, h);
        if (i % 3 === 0) { x.beginPath(); x.moveTo(px, 70 - h); x.lineTo(px + w / 2, 70 - h - 10); x.lineTo(px + w, 70 - h); x.fill(); }
        if (i % 3 === 1) { x.fillRect(px + w / 2 - 1, 70 - h - 8, 2, 8); x.fillRect(px + 2, 70 - h - 3, w - 4, 3); }
        if (i === 4) { x.beginPath(); x.arc(px + w / 2, 70 - h - 3, 5, 0, 7); x.fill(); }
        if (night) for (let k = 0; k < h * w / 30; k++) { x.fillStyle = pick(lit); x.fillRect(px + 1 + Math.floor(R(0, w - 2)), 70 - h + 2 + Math.floor(R(0, h - 3)), 1, 1); x.fillStyle = col; }
      });
    });
    ARTS[key] = A;
    return A;
  }

  /* ---------- Arjun ---------- */
  let ARJ = null;
  function arjunArt() {
    if (ARJ) return ARJ;
    ARJ = [0, 1].map(talk => ARC.canvas(40, 46, x => {
      const P = (c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };
      const SK = '#6b4128', SKS = '#55331f', SKH = '#81533a', NK = '#4a2b18';
      // gray tee
      P('#8d9097', 3, 38, 34, 8); P('#8d9097', 6, 36, 28, 2); P('#767980', 3, 42, 4, 4); P('#767980', 33, 42, 4, 4);
      P('#a2a5ac', 8, 38, 6, 2); P('#6c6f76', 14, 36, 12, 2);
      // neck
      P(NK, 16, 30, 8, 7); P('#3f2414', 16, 33, 8, 1);
      // slim diamond face: narrow forehead, high cheekbones, narrow chin
      for (let y = 9; y <= 32; y++) {
        const hw = y < 20 ? 5 + Math.floor((y - 9) * 3 / 11) : Math.max(2, 8 - Math.floor((y - 20) * 6 / 12));
        P(SK, 20 - hw, y, hw * 2, 1); P(SKS, 20 + hw - 2, y, 2, 1);
      }
      P(SKH, 14, 20, 2, 2); P(SKH, 19, 21, 1, 3);
      P(SK, 11, 17, 2, 5); P(SKS, 27, 17, 2, 5);
      // eyes and brows
      P('#f2ece4', 14, 17, 4, 2); P('#f2ece4', 22, 17, 4, 2); P('#1a0f0a', 15, 17, 2, 2); P('#1a0f0a', 23, 17, 2, 2); P('#ffffff', 15, 17, 1, 1); P('#ffffff', 23, 17, 1, 1);
      P('#0d0a0e', 13, 15, 5, 1); P('#0d0a0e', 22, 15, 5, 1);
      // nose and mouth
      P('#55331f', 19, 20, 2, 3); P('#3f2414', 18, 23, 1, 1); P('#3f2414', 21, 23, 1, 1);
      if (talk) { P('#2a0f0a', 17, 26, 6, 3); P('#f2ece4', 18, 26, 4, 1); }
      else { P('#3a1d12', 17, 26, 6, 1); P('#5a2f22', 18, 27, 4, 1); P('#3a1d12', 22, 25, 1, 1); }
      // black 3b curls, always a little wet
      const rnd = U.rng(11);
      const curl = (cx, cy, r) => { x.fillStyle = '#07060a'; x.beginPath(); x.arc(cx, cy, r + 0.6, 0, 7); x.fill(); x.fillStyle = '#15121c'; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = '#3f5f8f'; x.fillRect(Math.round(cx - r / 2), Math.round(cy - r / 2), 1, 1); };
      for (let i = 0; i < 46; i++) { const a = rnd() * Math.PI, rr = 6 + rnd() * 7; curl(20 + Math.cos(a) * rr * 1.25, 10 - Math.sin(a) * rr * 0.75, 1.8 + rnd() * 1.2); }
      for (let i = 0; i < 9; i++) curl(13 + i * 1.75, 10 + (i % 2), 1.6);
      curl(10, 14, 2); curl(30, 14, 2); curl(10, 11, 2.2); curl(30, 11, 2.2);
      x.fillStyle = '#9ad8ff'; [[13, 4], [24, 3], [29, 8], [17, 7], [10, 9], [33, 12]].forEach(([a, b]) => x.fillRect(a, b, 1, 1));
      x.fillStyle = '#5a7fb0'; [[15, 3], [26, 5], [21, 2], [12, 7], [31, 9]].forEach(([a, b]) => x.fillRect(a, b, 1, 1));
    }));
    return ARJ;
  }
  function drawArjun(ctx, x, y, t, talking, scale) {
    const A = arjunArt(), s = scale || 1, fr = talking && Math.floor(t * 9) % 2 ? 1 : 0;
    ctx.drawImage(A[fr], Math.round(x), Math.round(y), 40 * s, 46 * s);
    // a drip that runs off a curl now and then
    const ph = (t * 0.7) % 1, dx = Math.floor(t * 0.7) % 2 ? 11 : 29;
    if (ph < 0.6) { ctx.fillStyle = '#9ad8ff'; ctx.fillRect(Math.round(x + dx * s), Math.round(y + (14 + ph * 14) * s), s, s * 2); }
  }

  /* ======================= Track ======================= */
  function makeTrack() {
    const T = { segs: [], base: 0, lastY: 0, k: 0, bL: 0, bR: 1, lamp: 3, inter: 70, cross: 0, bill: 14, ohio: 0 };
    T.seg = i => { i = Math.max(i, T.base); T.ensure(i); return T.segs[i - T.base]; };
    T.ensure = i => { while (T.base + T.segs.length <= i) addPiece(T); };
    T.trim = i => { if (i - T.base > 260) { T.segs.splice(0, 200); T.base += 200; } };
    addRoad(T, 0, 40, 0, 0, 0);
    return T;
  }
  function addPiece(T) {
    const k = T.k, r = Math.random();
    const curve = r < 0.3 ? 0 : (Math.random() < 0.5 ? -1 : 1) * U.rand(1.2, 2.2 + k * 2.4);
    const hill = Math.random() < 0.45 ? 0 : (Math.random() < 0.5 ? -1 : 1) * U.rand(400, 1300 + k * 1000);
    addRoad(T, U.randi(8, 14), U.randi(15, 45), U.randi(8, 14), curve, hill);
  }
  function addRoad(T, enter, hold, leave, curve, dy) {
    const y0 = T.lastY, y1 = y0 + dy, tot = enter + hold + leave;
    for (let n = 0; n < tot; n++) {
      const c = n < enter ? U.lerp(0, curve, U.easeInOut(n / enter)) : n < enter + hold ? curve : U.lerp(curve, 0, U.easeInOut((n - enter - hold) / leave));
      addSeg(T, c, U.lerp(y0, y1, U.easeInOut((n + 1) / tot)));
    }
  }
  function addSeg(T, curve, y) {
    const s = { i: T.base + T.segs.length, curve, y1: T.lastY, y2: y, sp: [], cross: false, zebra: false, a: { x: 0, y: 0, w: 0, s: 0, z: 0 }, b: { x: 0, y: 0, w: 0, s: 0, z: 0 }, n: 0 };
    T.lastY = y;
    decorate(T, s);
    T.segs.push(s);
  }
  function decorate(T, s) {
    const sp = s.sp;
    if (T.cross > 0) {
      T.cross--; s.cross = true; s.zebra = T.cross === 4 || T.cross === 0;
      if (T.cross === 4) { sp.push({ a: 'light', x: -1.5, ww: 240 }); sp.push({ a: 'light', x: 1.5, ww: 240 }); }
      return;
    }
    if (--T.inter <= 0) { T.inter = U.randi(70, 130); T.cross = 5; s.zebra = true; return; }
    if (T.ohio > 0) { T.ohio--; if (T.ohio % 14 === 0) sp.push({ a: 'ohioBill', x: (T.ohio % 28 ? -1 : 1) * 2.6, ww: 1700 }); }
    for (const side of [-1, 1]) {
      const key = side < 0 ? 'bL' : 'bR';
      if (--T[key] <= 0) {
        const r = Math.random();
        if (r < 0.62) { const v = U.randi(0, 13); sp.push({ a: 'bld', v, x: side * U.rand(2.25, 2.55), ww: 2400 }); T[key] = U.randi(2, 3); }
        else if (r < 0.9) { sp.push({ a: 'tree', v: U.randi(0, 2), x: side * U.rand(1.7, 2.1), ww: 1300 }); T[key] = U.randi(1, 2); }
        else T[key] = 2;
      }
    }
    if (--T.lamp <= 0) { T.lamp = 8; sp.push({ a: 'lamp', x: -1.5, ww: 360, flip: true }); sp.push({ a: 'lamp', x: 1.5, ww: 360 }); }
    if (--T.bill <= 0) { T.bill = U.randi(22, 40); sp.push({ a: 'bill', v: U.randi(0, BILLS.length - 1), x: (Math.random() < 0.5 ? -1 : 1) * 2.9, ww: 1800 }); }
    const r = Math.random();
    if (r < 0.04) sp.push({ a: 'hydrant', x: (Math.random() < 0.5 ? -1 : 1) * 1.3, ww: 110 });
    else if (r < 0.065) sp.push({ a: 'signs', v: U.randi(0, STREETS.length - 1), x: (Math.random() < 0.5 ? -1 : 1) * 1.42, ww: 760 });
    else if (r < 0.08) sp.push({ a: 'stop', x: (Math.random() < 0.5 ? -1 : 1) * 1.62, ww: 760 });
  }

  /* ======================= Renderer ======================= */
  const RAIN = Array.from({ length: 60 }, (_, i) => ({ x: (i * 97) % 420, y: (i * 53) % 230, s: 1 + (i % 3) }));
  function project(p, wx, wy, wz, cx, cy, cz) {
    p.z = wz - cz; const sc = DEPTH / p.z;
    p.s = sc; p.x = W / 2 + sc * (wx - cx) * W / 2; p.y = HZ - sc * (wy - cy) * H / 2; p.w = sc * ROAD_W * W / 2;
  }
  function spriteImg(A, sp, t) {
    const a = A[sp.a];
    if (!a) return null;
    if (Array.isArray(a)) { const v = a[(sp.v || 0) % a.length]; return Array.isArray(v) ? v[Math.floor(t * 6) % v.length] : v; }
    return a;
  }
  // V: { track, z, x, h, theme, t, roll, ents, wobble, skyX, night }
  function renderWorld(ctx, V) {
    const T = V.track, TH = V.theme, A = art(TH.night);
    const camZ = V.z - CAMBACK, bi = Math.floor(camZ / SEG);
    T.ensure(bi + DRAW + 2);
    const bs = T.seg(bi), pct = (camZ - bi * SEG) / SEG;
    const camY = U.lerp(bs.y1, bs.y2, pct) + CAM_H + V.h;
    ctx.save();
    if (V.roll) { ctx.translate(W / 2, H); ctx.rotate(V.roll); ctx.translate(-W / 2, -H); }
    // sky
    const g = ctx.createLinearGradient(0, -30, 0, HZ + 4); g.addColorStop(0, TH.sky[0]); g.addColorStop(1, TH.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(-40, -40, W + 80, HZ + 44);
    if (TH.night) { ctx.fillStyle = '#ffffff'; for (let i = 0; i < 30; i++) ctx.fillRect((i * 137 + Math.floor(V.skyX * 0.3)) % W, (i * 41) % 70, 1, 1); ctx.fillStyle = '#f4f0d8'; ctx.fillRect(320, 18, 10, 10); ctx.fillStyle = TH.sky[0]; ctx.fillRect(324, 16, 8, 8); }
    else if (TH.id !== 'rain') { ctx.fillStyle = TH.id === 'golden' ? '#ffe6a0' : TH.id === 'ohio' ? '#ff4aff' : '#fff8d0'; ctx.beginPath(); ctx.arc(330, 36, TH.id === 'golden' ? 16 : 10, 0, 7); ctx.fill(); }
    const sx = ((V.skyX % 400) + 400) % 400;
    ctx.drawImage(A.skyline, -sx, HZ - 66); ctx.drawImage(A.skyline, 400 - sx, HZ - 66);
    if (sx > 0) ctx.drawImage(A.skyline, -sx - 400, HZ - 66);
    ctx.fillStyle = TH.fog; ctx.globalAlpha = 0.35; ctx.fillRect(-40, HZ - 10, W + 80, 14); ctx.globalAlpha = 1;
    // project the road from near to far
    let x = 0, dx = -bs.curve * pct;
    const list = [], camX = V.x * ROAD_W;
    for (let n = 0; n < DRAW; n++) {
      const s = T.seg(bi + n);
      const wob = V.wobble ? Math.sin((bi + n) * 0.22 + V.t * 2.2) * V.wobble : 0;
      project(s.a, 0, s.y1, s.i * SEG, camX - x, camY, camZ);
      project(s.b, 0, s.y2, (s.i + 1) * SEG, camX - x - dx, camY, camZ);
      x += dx; dx += s.curve + wob;
      s.n = n;
      if (s.a.z <= 40 || s.b.y >= s.a.y) continue;
      list.push(s);
    }
    // bucket entities by segment
    const ents = V.ents || [], buckets = new Map();
    for (const e of ents) { if (e.dead) continue; const i = Math.floor(e.z / SEG); if (!buckets.has(i)) buckets.set(i, []); buckets.get(i).push(e); }
    // draw far to near: road scanlines, then that segment's sprites
    for (let k = list.length - 1; k >= 0; k--) {
      const s = list[k], a = s.a, b = s.b;
      const fog = U.clamp((s.n - DRAW * 0.3) / (DRAW * 0.7), 0, 1);
      const stripe = (s.i >> 1) & 1;
      const cG = mix(TH.ground, TH.fog, fog), cS = mix(TH.side, TH.fog, fog), cC = mix(TH.curb[stripe], TH.fog, fog), cR = mix(TH.road[stripe], TH.fog, fog), cL = mix(TH.lane, TH.fog, fog);
      const y0 = Math.max(0, Math.ceil(b.y)), y1 = Math.min(H + 40, Math.floor(a.y));
      const span = a.y - b.y;
      for (let y = y0; y <= y1; y++) {
        const f = (y - b.y) / span, cx = b.x + (a.x - b.x) * f, w = b.w + (a.w - b.w) * f;
        ctx.fillStyle = cG; ctx.fillRect(-40, y, W + 80, 1);
        if (s.cross) { ctx.fillStyle = cR; ctx.fillRect(-40, y, W + 80, 1); }
        else { ctx.fillStyle = cS; ctx.fillRect(cx - w * 1.6, y, w * 3.2, 1); ctx.fillStyle = cC; ctx.fillRect(cx - w * 1.08, y, w * 2.16, 1); }
        ctx.fillStyle = cR; ctx.fillRect(cx - w, y, w * 2, 1);
        if (s.zebra) { ctx.fillStyle = cL; for (let q = -0.9; q < 0.9; q += 0.2) ctx.fillRect(cx + w * q, y, w * 0.1, 1); }
        else {
          ctx.fillStyle = cL;
          ctx.fillRect(cx - w * 0.97, y, Math.max(1, w * 0.025), 1); ctx.fillRect(cx + w * 0.945, y, Math.max(1, w * 0.025), 1);
          if (stripe && !s.cross) { ctx.fillRect(cx - w * 0.345, y, Math.max(1, w * 0.024), 1); ctx.fillRect(cx + w * 0.321, y, Math.max(1, w * 0.024), 1); }
        }
      }
      if (V.rainy && span > 2) { ctx.fillStyle = 'rgba(200,220,255,.08)'; ctx.fillRect(a.x - a.w * 0.2, Math.round(b.y), a.w * 0.4, Math.max(1, Math.round(span))); }
      // scenery
      ctx.globalAlpha = 1 - fog * 0.75;
      for (const sp of s.sp) {
        const img = spriteImg(A, sp, V.t); if (!img) continue;
        const dw = sp.ww * a.s * W / 2; if (dw < 1) continue;
        const dh = dw * img.height / img.width, px = a.x + sp.x * a.w;
        if (px + dw < -60 || px - dw > W + 60) continue;
        if (sp.flip) { ctx.save(); ctx.translate(Math.round(px), 0); ctx.scale(-1, 1); ctx.drawImage(img, Math.round(-dw / 2), Math.round(a.y - dh), Math.round(dw), Math.round(dh)); ctx.restore(); }
        else ctx.drawImage(img, Math.round(px - dw / 2), Math.round(a.y - dh), Math.max(1, Math.round(dw)), Math.max(1, Math.round(dh)));
      }
      ctx.globalAlpha = 1;
      // entities in this segment, far first
      const bk = buckets.get(s.i);
      if (bk) {
        bk.sort((p, q) => q.z - p.z);
        for (const e of bk) drawEnt(ctx, e, s, A, V, camZ, fog);
      }
    }
    if (V.rainy) { ctx.strokeStyle = 'rgba(200,220,255,.45)'; ctx.lineWidth = 1; ctx.beginPath(); for (const r of RAIN) { const yy = (r.y + V.t * 340 * r.s) % 240 - 10, xx = (r.x - V.t * 40 + 420) % 420 - 10; ctx.moveTo(xx, yy); ctx.lineTo(xx - 2, yy + 6 + r.s * 2); } ctx.stroke(); }
    ctx.restore();
  }
  function drawEnt(ctx, e, s, A, V, camZ, fog) {
    if (e.z - camZ < 90) return;
    const K = KINDS[e.k], a = s.a, b = s.b, f = U.clamp((e.z - s.i * SEG) / SEG, 0, 1);
    const sc = a.s + (b.s - a.s) * f, cx = a.x + (b.x - a.x) * f, w = a.w + (b.w - a.w) * f, gy = a.y + (b.y - a.y) * f;
    let img = A[K.art];
    if (Array.isArray(img)) { img = K.anim ? img[Math.floor(V.t * K.anim) % img.length] : img[(e.v || 0) % img.length]; if (Array.isArray(img)) img = img[Math.floor(V.t * 5 + (e.v || 0)) % img.length]; }
    if (!img) return;
    const dw = K.ww * sc * W / 2; if (dw < 1) return;
    const dh = dw * img.height / img.width;
    let px = cx + e.x * w, py = gy - (e.alt || 0) * sc * H / 2;
    if (e.fly) { px += e.fly.x * sc * W / 2; py -= e.fly.y * sc * H / 2; }
    if (K.pick) py -= Math.sin(V.t * 5 + e.z * 0.01) * 40 * sc * H / 2 + 120 * sc * H / 2;
    ctx.globalAlpha = 1 - fog * 0.75;
    if (e.fly) { ctx.save(); ctx.translate(Math.round(px), Math.round(py - dh / 2)); ctx.rotate(e.fly.r); ctx.drawImage(img, Math.round(-dw / 2), Math.round(-dh / 2), Math.round(dw), Math.round(dh)); ctx.restore(); }
    else {
      if (!K.flat && !K.pick && dw > 6) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(Math.round(px - dw * 0.45), Math.round(gy - Math.max(1, dw * 0.06)), Math.round(dw * 0.9), Math.max(1, Math.round(dw * 0.06))); }
      ctx.drawImage(img, Math.round(px - dw / 2), Math.round(py - dh), Math.max(1, Math.round(dw)), Math.max(1, Math.round(dh)));
    }
    if (e.k === 'cop' && dw > 10 && Math.floor(V.t * 8) % 2) { ctx.fillStyle = 'rgba(255,40,40,.18)'; ctx.fillRect(Math.round(px - dw), Math.round(py - dh * 1.3), Math.round(dw * 2), Math.round(dh * 1.3)); }
    ctx.globalAlpha = 1;
    // speech bubble once you're close enough to read it
    const relZ = e.z - camZ;
    if (e.bub && !e.fly && dh > 14 && relZ > SEG * 5 && relZ < SEG * 24) {
      const tw = e.bub.length * 4 + 5, bx = Math.round(U.clamp(px - tw / 2, 2, W - tw - 2)), by = Math.round(py - dh - 13);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by, tw, 9); ctx.fillRect(Math.round(px) - 1, by + 9, 3, 2);
      ctx.fillStyle = '#1a1a22'; ctx.fillRect(bx, by + 9, tw, 1);
      tiny(ctx, e.bub, bx + 3, by + 2, e.k === 'streamer' ? '#a01a50' : '#1a1a22');
    }
  }

  /* ======================= Obstacle and pickup kinds ======================= */
  // w: hit width (road half-width = 1) · ww: drawn width in world units · hgt: hop over it when higher than this
  const KINDS = {
    car: { w: 0.34, ww: 540, hgt: 420, hard: true, art: 'car' },
    bus: { w: 0.46, ww: 700, hgt: 820, hard: true, art: 'bus' },
    cop: { w: 0.35, ww: 560, hgt: 440, hard: true, art: 'cop', anim: 8 },
    ped: { w: 0.12, ww: 190, hgt: 470, hard: true, art: 'ped' },
    scroll: { w: 0.12, ww: 190, hgt: 470, hard: true, art: 'scroll' },
    couple: { w: 0.26, ww: 420, hgt: 470, hard: true, art: 'couple' },
    streamer: { w: 0.16, ww: 400, hgt: 480, hard: true, art: 'streamer', anim: 3 },
    fanum: { w: 0.14, ww: 360, hgt: 470, soft: 'tax', art: 'fanum' },
    dog: { w: 0.1, ww: 230, hgt: 150, hard: true, art: 'dog', anim: 10 },
    cone: { w: 0.08, ww: 120, hgt: 160, soft: 'slow', art: 'cone' },
    trash: { w: 0.17, ww: 260, hgt: 150, soft: 'slow', art: 'trash' },
    scoot: { w: 0.26, ww: 440, hgt: 190, soft: 'slow', art: 'scoot' },
    pothole: { w: 0.24, ww: 420, hgt: 25, soft: 'bump', art: 'pothole', flat: true },
    puddle: { w: 0.28, ww: 460, hgt: 10, soft: 'slide', art: 'puddle', flat: true },
    barrier: { w: 0.3, ww: 470, hgt: 250, hard: true, art: 'barrier' },
    corn: { w: 0.1, ww: 200, hgt: 560, hard: true, art: 'corn' },
    ramp: { w: 0.3, ww: 460, hgt: 0, ramp: true, art: 'ramp' },
    speaker: { w: 0, ww: 300, deco: true, art: 'speaker' },
    peach: { w: 0.22, ww: 110, pick: 'peach', art: 'peach' },
    can: { w: 0.22, ww: 90, pick: 'can', art: 'can' }
  };

  /* ======================= The game ======================= */
  function create(api) {
    const save = ARC.save;
    if (!save.ride) save.ride = {};
    const rs = save.ride;
    rs.highs = rs.highs || []; rs.peaches = rs.peaches || 0; rs.bestDist = rs.bestDist || 0; rs.games = rs.games || 0;
    rs.owned = Object.assign({ skins: ['bike'], themes: ['day'], abil: ['zoom'] }, rs.owned || {});
    rs.eq = Object.assign({ skin: 'bike', theme: 'day', abil: 'zoom' }, rs.eq || {});
    rs.lv = rs.lv || {}; rs.counters = rs.counters || {};
    if (ARC.hasAch('r_ohio') && !rs.owned.themes.includes('ohio')) rs.owned.themes.push('ohio');
    const S = { scene: 'title', t: 0, sel: 0, paused: false, pauseSel: 0, launchT: -1, tab: 0, gsel: 0, go: null, msg: null };
    let G = null;
    const demo = { track: makeTrack(), z: 0, x: 0, h: 0, t: 0, skyX: 0, ents: [] };
    audio.music('rideTitle', 0.55);
    const toScene = s => { S.scene = s; S.t = 0; S.sel = 0; input.mouse.moved = false; };
    const keyOf = a => input.touchMode ? ARC.TOUCH_LABELS.ride[a] : ARC.keyName(save.settings.binds.ride[a][0], true);
    const lvOf = id => rs.lv[id] || 1;

    /* ---------- run setup ---------- */
    function startRun() {
      const ride = findR(rs.eq.skin), th = findT(rs.eq.theme), pw = findP(rs.eq.abil);
      G = {
        track: makeTrack(), ride, theme: th, baseTheme: th, pw, z: 0, x: 0, vx: 0, v: 4200, h: 0, vh: 0, t: 0, skyX: 0, roll: 0,
        dist: 0, peaches: 0, aura: 0, combo: 0, comboT: 0, near: 0, score: 0, meter: 0, act: null, actT: 0, shield: false, couchSave: ride.perk === 'comfy',
        airT: 0, maxAir: 0, ents: [], nextRow: 40 * SEG, freeLane: 1, freeZ: 0, rowN: 0, evt: null, nextEvt: 650, lastEvt: '', warn: [], chat: [], chatT: 0,
        say: null, sayQ: [], pops: [], parts: [], shake: 0, flash: 0, crashed: false, crashT: 0, cause: '', taxed: false, ohioWin: false, copWin: false,
        tut: rs.tutSeen ? -1 : 0, tutT: 0, slip: 0, brakeT: 0
      };
      G.track.k = 0;
      toScene('game'); S.paused = false;
      audio.music('ride', 0.4); audio.sfx('start');
      say(rs.tutSeen ? U.choice(SAY.start) : "First ride? Bet. I'll coach you.", 3);
    }
    function say(text, dur) { G.say = { text, t: 0, dur: dur || 2.6 }; }
    function pop(text, color) { G.pops.push({ text, color: color || '#ffd23f', t: 0 }); }
    const diffK = () => U.clamp(G.dist / 5000, 0, 1);

    /* ---------- spawning ---------- */
    function ent(k, z, x, o) { const e = Object.assign({ k, z, x, v: U.randi(0, 9) }, o || {}); G.ents.push(e); return e; }
    function laneOf(i) { return LANES[i] + U.rand(-0.03, 0.03); }
    function hardKind() {
      const d = G.dist;
      return U.weighted([['car', 30], ['bus', d > 400 ? 10 : 0], ['cop', 6], ['ped', 14], ['scroll', 12], ['couple', 10], ['streamer', d > 300 ? 6 : 0], ['barrier', 12], ['dog', 0]]);
    }
    function softKind() { return U.weighted([['cone', 30], ['trash', 22], ['scoot', 18], ['pothole', 22], ['puddle', G.theme.rain ? 30 : 0]]); }
    // a lane counts as blocked when something solid sits (or will end up) in it near this z
    function laneBlocked(z, lane) {
      return G.ents.some(e => { const K = KINDS[e.k]; if (!K.hard || e.dead || e.cross) return false; const ex = e.pull != null ? e.pull : e.x; return Math.abs(e.z - z) < SEG * 4 && Math.abs(ex - LANES[lane]) < 0.3; });
    }
    function place(kind, z, lane) {
      // never wall off the whole street: if the other two lanes are blocked here, drop in something soft instead
      if (KINDS[kind].hard && [0, 1, 2].filter(l => l !== lane && laneBlocked(z, l)).length === 2) kind = softKind();
      const K = KINDS[kind], e = ent(kind, z, laneOf(lane));
      if (BUB[kind]) e.bub = U.choice(BUB[kind]) || null;
      if (kind === 'car') e.v = U.randi(0, CARS.length - 1);
      return e;
    }
    function peachLine(z, lane, n, alt) { for (let i = 0; i < n; i++) ent('peach', z + i * SEG * 1.2, LANES[lane], { alt: alt ? alt(i) : 0 }); }
    function spawnRow(z) {
      const k = diffK(), ev = G.evt && G.evt.id;
      G.rowN++;
      // Pick this row's free lane so it can be reached from the last one in time:
      // about half a second per lane change at the speed you'll be going.
      const vEst = (5200 + Math.min(G.dist + (z - G.z) / M, 7000) * 0.85) * G.ride.spd * 1.15;
      const reach = Math.max(0, Math.floor(((z - G.freeZ) / vEst) / 0.5));
      const opts = [0, 1, 2].filter(l => Math.abs(l - G.freeLane) <= reach);
      const free = U.choice(opts.length ? opts : [G.freeLane]);
      const lanes = [0, 1, 2].filter(l => l !== free).sort(() => Math.random() - 0.5); lanes.push(free);
      const hardRow = () => { G.freeLane = free; G.freeZ = z; };
      // first ride: Arjun's lessons decide what shows up
      if (G.tut >= 0 && G.tut < 4) {
        if (G.tut === 0) place(U.choice(['cone', 'trash', 'cone']), z, lanes[0]);
        else if (G.tut === 1) { place(U.choice(['barrier', 'pothole', 'barrier']), z, lanes[0]); if (Math.random() < 0.5) place('cone', z, lanes[1]); }
        else if (G.tut === 2) peachLine(z, lanes[0], 6);
        else ent('can', z, LANES[lanes[0]]);
        return;
      }
      // the first couple of rows are a warm-up: nothing that can end the run
      if (G.rowN <= 2) { if (G.rowN === 1) peachLine(z, 1, 5); else place(softKind(), z, lanes[0]); return; }
      if (ev === 'party') { peachLine(z, lanes[0], 5); if (Math.random() < 0.5) peachLine(z, lanes[1], 5); ent('speaker', z, -1.3); ent('speaker', z, 1.3); return; }
      if (ev === 'silence') { hardRow(); place('couple', z, lanes[0]); if (Math.random() < 0.5) place('couple', z, lanes[1]); return; }
      if (ev === 'ohio') { hardRow(); place('corn', z, lanes[0]); place(Math.random() < 0.5 ? 'corn' : softKind(), z, lanes[1]); if (Math.random() < 0.4) peachLine(z, lanes[2], 3, i => 300 + i * 200); return; }
      if (ev === 'cops') { if (Math.random() < 0.6) peachLine(z, lanes[0], 4); else place(softKind(), z, lanes[0]); return; }
      if (ev === 'rush') { hardRow(); place('car', z, lanes[0]); place(Math.random() < 0.6 ? 'car' : 'bus', z, lanes[1]); return; }
      const pat = U.weighted([['peaches', 20], ['single', 26], ['double', 14 + k * 16], ['cross', 7], ['ramp', 5 + k * 3], ['pull', 5], ['fanum', 3], ['can', 4], ['soft2', 8]]);
      if (pat === 'peaches') { peachLine(z, lanes[0], U.randi(4, 7)); if (Math.random() < 0.35) place(softKind(), z + SEG * 8, lanes[1]); }
      else if (pat === 'single') { hardRow(); place(Math.random() < 0.55 + k * 0.2 ? hardKind() : softKind(), z, lanes[0]); if (Math.random() < 0.3) peachLine(z - SEG * 2, lanes[1], 4); }
      else if (pat === 'double') { hardRow(); place(hardKind(), z, lanes[0]); place(Math.random() < 0.6 ? hardKind() : softKind(), z, lanes[1]); if (Math.random() < 0.4) peachLine(z - SEG, lanes[2], 3); }
      else if (pat === 'soft2') { place(softKind(), z, lanes[0]); place(softKind(), z + SEG * 2, lanes[1]); }
      else if (pat === 'cross') {
        const kind = U.weighted([['ped', 3], ['scroll', 4], ['dog', 3]]), side = Math.random() < 0.5 ? -1 : 1;
        const e = place(kind, z, 0); e.x = side * 1.3; e.cross = -side * (kind === 'dog' ? 1.15 : kind === 'scroll' ? 0.32 : 0.5); e.bub = kind === 'scroll' ? U.choice(BUB.scroll) : e.bub;
      }
      else if (pat === 'ramp') {
        const l = lanes[0]; ent('ramp', z, LANES[l]); G.freeLane = free; G.freeZ = z + SEG * 9;
        peachLine(z + SEG * 3, l, 7, i => 900 + Math.sin((i + 1) / 8 * Math.PI) * 700);
        place(Math.random() < 0.5 ? 'bus' : 'car', z + SEG * 9, l);
        if (k > 0.3) place(hardKind(), z + SEG * 9, lanes[1]);
      }
      else if (pat === 'pull') { hardRow(); const side = free === 0 ? 1 : free === 2 ? -1 : (Math.random() < 0.5 ? -1 : 1), e = place('car', z, side < 0 ? 0 : 2); e.x = side * 1.25; e.pull = side * 0.667; if (Math.random() < 0.5 && (side < 0 ? 2 : 0) !== free) place(softKind(), z, side < 0 ? 2 : 0); }
      else if (pat === 'fanum') { const e = place('fanum', z, lanes[0]); e.bub = 'FANUM TAX!'; peachLine(z - SEG * 5, lanes[0], 4); }
      else if (pat === 'can') ent('can', z, LANES[lanes[0]]);
    }

    /* ---------- events ---------- */
    const EVENTS = {
      chat: { name: 'CHAT TAKEOVER', sub: 'AURA x2', dur: 11, color: '#ff6ab0', line: 'chat is going CRAZY rn' },
      party: { name: 'BLOCK PARTY', sub: 'PEACHES EVERYWHERE', dur: 8, color: '#ffd23f', line: 'BLOCK PARTY! grab the peaches!' },
      cops: { name: 'POLICE CHASE', sub: 'STAY OUT OF THEIR LANE', dur: 12, color: '#3a7aff', line: 'Sirens! Watch the lane lights!' },
      ohio: { name: 'OHIO ZONE', sub: 'NOTHING MAKES SENSE', dur: 13, color: '#c8ff4a', line: 'bro we in OHIO. hold on.' },
      silence: { name: 'AWKWARD SILENCE', sub: '...', dur: 8, color: '#8d82ad', line: '...' },
      rush: { name: 'RUSH HOUR', sub: 'TRAFFIC EVERYWHERE', dur: 10, color: '#ff8a2a', line: "rush hour. this is why I don't drive." }
    };
    function startEvent() {
      const pool = Object.keys(EVENTS).filter(id => id !== G.lastEvt && (id !== 'ohio' || G.dist > 1400) && (id !== 'cops' || G.dist > 900));
      const id = U.choice(pool), E = EVENTS[id];
      G.evt = { id, t: 0, dur: E.dur, n: 0 }; G.lastEvt = id;
      say(E.line, 2.8); audio.sfx(id === 'cops' ? 'siren' : id === 'silence' ? 'crickets' : 'airhorn');
      // clear the road just ahead so the event starts fresh
      G.ents = G.ents.filter(e => e.z < G.z + SEG * 30 || e.k === 'peach');
      G.nextRow = Math.max(G.nextRow, G.z + SEG * 30);
      if (id === 'silence') audio.music(null);
      if (id === 'ohio') { G.theme = findT('ohio'); G.track.ohio = 60; G.flash = 0.8; }
      if (id === 'rush') audio.sfx('honk');
    }
    function endEvent() {
      const id = G.evt.id; G.evt = null; G.nextEvt = G.dist + U.rand(550, 950);
      if (id === 'silence') audio.music('ride', speedFrac());
      if (id === 'ohio') { G.theme = G.baseTheme; G.flash = 0.6; G.ohioWin = true; if (ARC.unlock('r_ohio') || !rs.owned.themes.includes('ohio')) { if (!rs.owned.themes.includes('ohio')) rs.owned.themes.push('ohio'); ARC.persist(); pop('OHIO THEME UNLOCKED', '#c8ff4a'); } }
      if (id === 'cops') { G.copWin = true; ARC.unlock('r_cop'); say('we outran 12. respect.', 2.4); }
    }
    function updEvent(dt) {
      if (!G.evt) { if (G.tut < 0 && G.dist > G.nextEvt) startEvent(); return; }
      const E = G.evt; E.t += dt;
      if (E.id === 'chat') { G.chatT -= dt; if (G.chatT <= 0) { G.chatT = U.rand(0.25, 0.6); G.chat.push({ m: U.choice(CHAT), t: 0, c: U.choice(['#ff6ab0', '#3df2ff', '#ffd23f', '#9cf26b', '#ff8a2a']) }); if (G.chat.length > 8) G.chat.shift(); } }
      if (E.id === 'silence') { E.cr = (E.cr || 0) - dt; if (E.cr <= 0) { E.cr = 1.6; audio.sfx('crickets'); } }
      if (E.id === 'cops') {
        E.cop = (E.cop == null ? 1.2 : E.cop) - dt;
        if (E.cop <= 0 && E.t < E.dur - 2) { E.cop = U.rand(1.4, 2.1); const lane = U.randi(0, 2); G.warn.push({ lane, t: 0, dur: 1.15 }); audio.sfx('siren'); }
      }
      if (E.t > E.dur) endEvent();
    }

    /* ---------- abilities ---------- */
    function useAbility() {
      if (G.meter < 100 || G.act) return;
      G.meter = 0; G.act = G.pw.id; G.actT = G.pw.dur[lvOf(G.pw.id) - 1];
      if (G.act === 'armor') G.shield = true;
      audio.sfx(G.act === 'matrix' ? 'timeSlow' : 'powerup'); say(U.choice(SAY[G.act]), 1.8);
      if (G.tut === 3) { G.tut = 4; G.tutT = 0; }
    }
    const speedFrac = () => U.clamp((G.v - 4000) / 8000, 0, 1);

    /* ---------- the ride ---------- */
    function crash(e, why) {
      if (G.shield) {
        G.shield = false; if (G.act === 'armor') { G.act = null; G.actT = 0; }
        if (e) { e.fly = { x: 0, y: 0, vx: (e.x > G.x ? 1 : -1) * 1600, vy: 2200, r: 0 }; }
        audio.sfx('shieldPop'); pop('PLOT ARMOR!', '#3df2ff'); G.shake = 0.4; G.flash = 0.4; return;
      }
      if (G.tut >= 0) {
        // first ride: Arjun lets it slide so the lesson keeps going
        if (e) e.fly = { x: 0, y: 0, vx: (e.x > G.x ? 1 : -1) * 1400, vy: 1800, r: 0 };
        G.v *= 0.5; G.shake = 0.5; audio.sfx('bonk'); pop('OOF', '#ff8a8a'); say(why === 'barrier' ? 'Hop OVER it! Tap ' + keyOf('jump') + ' earlier.' : "That one counts next time. Dodge!", 2.4); G.combo = 0; return;
      }
      G.crashed = true; G.crashT = 0; G.cause = why; G.v *= 0.2; G.shake = 1; G.flash = 1;
      audio.sfx('crash'); audio.sfx('bigBoom'); audio.music(null);
      say(U.choice(SAY.crash), 3);
    }
    function softHit(e, K) {
      if (K.soft === 'tax') {
        const lose = Math.max(3, Math.floor(G.peaches * 0.25));
        G.peaches = Math.max(0, G.peaches - lose); G.taxed = true; ARC.unlock('r_tax');
        pop('FANUM TAX -' + lose, '#ff6ab0'); say(U.choice(SAY.tax), 2.2); audio.sfx('deny'); e.dead = true; G.combo = 0; return;
      }
      if (G.act === 'zoom') { e.fly = { x: 0, y: 0, vx: (e.x >= G.x ? 1 : -1) * 1400, vy: 1800, r: 0 }; audio.sfx('bonk'); pop('YEET', '#ffd23f'); return; }
      if (K.soft === 'slide') { G.slip = 0.6; G.vx += (Math.random() < 0.5 ? -1 : 1) * 1.4; audio.sfx('splash'); pop('SPLASH', '#8ad8ff'); return; }
      if (G.couchSave) { G.couchSave = false; pop('COUCH ABSORBED IT', '#ffd23f'); audio.sfx('land'); if (K.soft !== 'bump') e.fly = { x: 0, y: 0, vx: (e.x >= G.x ? 1 : -1) * 1000, vy: 1500, r: 0 }; return; }
      if (K.soft === 'bump') { G.v *= 0.8; G.vh = 700; G.h = Math.max(G.h, 1); G.shake = 0.35; audio.sfx('land'); pop('BUMP', '#e8e0ff'); }
      else { G.v *= 0.72; e.fly = { x: 0, y: 0, vx: (e.x >= G.x ? 1 : -1) * 1200, vy: 1600, r: 0 }; G.shake = 0.3; audio.sfx('bonk'); pop('BONK', '#ff8a8a'); if (Math.random() < 0.4) say(U.choice(SAY.soft), 1.6); }
      G.combo = 0;
    }
    function nearMiss(e) {
      G.near++;
      const mult = (G.evt && G.evt.id === 'chat' ? 2 : 1) * (G.act === 'matrix' ? 2 : 1) * (G.ride.perk === 'comfy' ? 1.25 : 1);
      const gain = Math.round(25 * (1 + G.combo) * mult);
      G.aura += gain; G.combo = Math.min(G.combo + 1, 9); G.comboT = 3; G.meter = Math.min(100, G.meter + 7);
      pop('+' + gain + ' AURA', '#c8a0ff'); audio.sfx('whoosh');
      if (e.k === 'streamer') { pop('YOU ARE ON STREAM', '#ff6ab0'); G.aura += 150; ARC.unlock('r_clip'); }
      if (G.near === 10) ARC.unlock('r_aura');
      if (Math.random() < 0.3) say(U.choice(SAY.near), 1.6);
    }
    function pickup(e, K) {
      e.dead = true;
      if (K.pick === 'peach') {
        const v = G.ride.perk === 'gold' ? 2 : 1;
        G.peaches += v; G.meter = Math.min(100, G.meter + 1.5); audio.sfx('peach');
        if (G.peaches >= 100 && G.peaches - v < 100) { ARC.unlock('r_peach'); say(U.choice(SAY.peach), 1.8); }
        G.parts.push({ x: 0, y: 0, t: 0, k: 'peach' });
      } else { G.meter = Math.min(100, G.meter + 34); audio.sfx('gulp'); pop('+POWER', '#3df2ff'); }
    }
    function step(dt) {
      G.t += dt;
      const ts = G.act === 'matrix' ? 0.55 : 1, wdt = dt * ts;
      // pops, chat, banners
      if (G.say) { G.say.t += dt; if (G.say.t > G.say.dur) G.say = null; }
      for (const p of G.pops) p.t += dt; G.pops = G.pops.filter(p => p.t < 1.1);
      for (const c of G.chat) c.t += dt;
      for (const p of G.parts) p.t += dt; G.parts = G.parts.filter(p => p.t < 0.5);
      G.shake = Math.max(0, G.shake - dt * 2); G.flash = Math.max(0, G.flash - dt * 2.5);
      if (G.crashed) {
        G.crashT += dt; G.v = Math.max(0, G.v - 9000 * dt); G.z += G.v * dt;
        if (G.crashT > 2.1) endRun();
        return;
      }
      const R = G.ride, k = diffK();
      const L = input.down(GK, 'left'), Rt = input.down(GK, 'right'), brake = input.down(GK, 'brake');
      if (input.hit(GK, 'ability')) useAbility();
      // speed
      const sidewalk = Math.abs(G.x) > 1.06;
      let target = (5200 + Math.min(G.dist, 7000) * 0.85) * R.spd;
      if (G.act === 'zoom') target *= 1.5;
      if (brake) target *= 0.55;
      if (sidewalk) target *= 0.82;
      G.v = U.approach(G.v, target, (G.v > target ? (brake ? 9000 : 3000) : 2600) * wdt);
      if (brake) G.brakeT += dt;
      // steering: eased so it feels smooth, never twitchy
      const steer = (Rt ? 1 : 0) - (L ? 1 : 0), air = G.h > 0;
      const lat = (1.9 + speedFrac() * 0.5) * R.grip * (air ? 0.6 : 1);
      G.slip = Math.max(0, G.slip - dt);
      G.vx += (steer * lat - G.vx) * (1 - Math.exp(-dt * (G.slip > 0 ? 2 : 12)));
      const seg = G.track.seg(Math.floor(G.z / SEG));
      G.x += G.vx * dt - seg.curve * (G.v / 11000) * 0.24 * wdt;
      if (Math.abs(G.x) > 1.42) { G.x = Math.sign(G.x) * 1.42; G.v *= 1 - 1.6 * dt; G.shake = Math.max(G.shake, 0.15); if (Math.random() < dt * 8) audio.sfx('saw'); if (Math.random() < 0.3) G.parts.push({ x: Math.sign(G.x), y: 0, t: 0, k: 'spark' }); }
      G.roll = U.lerp(G.roll, -G.vx * 0.045 + seg.curve * 0.006, 1 - Math.exp(-dt * 8));
      // hop and gravity
      if (input.hit(GK, 'jump') && !air) { G.vh = HOP_V * R.hop; G.h = 1; audio.sfx('jump'); if (G.tut === 1) G.tutHop = true; }
      if (G.h > 0 || G.vh > 0) {
        G.vh -= GRAV * wdt; G.h += G.vh * wdt; G.airT += wdt;
        if (G.h <= 0) { G.h = 0; G.vh = 0; if (G.airT > 0.9) { audio.sfx('land'); G.shake = Math.max(G.shake, 0.2); } if (G.airT > G.maxAir) G.maxAir = G.airT; if (G.airT >= 1.4) ARC.unlock('r_air'); G.airT = 0; }
      }
      // forward
      const dz = G.v * wdt;
      G.z += dz; G.dist = G.z / M;
      G.skyX += seg.curve * (G.v / 11000) * wdt * 30;
      G.track.k = k; G.track.trim(Math.floor(G.z / SEG) - 10);
      // abilities
      if (G.act) { G.actT -= dt; if (G.actT <= 0) { if (G.act === 'armor') G.shield = false; G.act = null; } }
      if (G.comboT > 0) { G.comboT -= dt; if (G.comboT <= 0) G.combo = 0; }
      // cops from behind: a warning light, then the car
      for (const w of G.warn) { w.t += dt; if (w.t >= w.dur && !w.done) { w.done = true; ent('cop', G.z - SEG * 6, LANES[w.lane], { vz: G.v + 2600, chase: true, v: 0 }); } }
      G.warn = G.warn.filter(w => !w.done);
      // entities
      const reach = G.ride.perk === 'reach' ? 0.18 : 0, mag = G.act === 'magnet';
      for (const e of G.ents) {
        if (e.dead) continue;
        const K = KINDS[e.k];
        if (e.fly) { e.fly.t = (e.fly.t || 0) + dt; e.fly.x += e.fly.vx * dt; e.fly.y += e.fly.vy * dt; e.fly.vy -= 4000 * dt; e.fly.r += dt * 8; if (e.fly.t > 1.5) e.dead = true; continue; }
        const rel0 = e.z - G.z;
        if (e.vz) e.z += e.vz * wdt;
        if (e.cross && rel0 < SEG * 32) { e.x += e.cross * wdt; if (Math.abs(e.x) > 1.5) e.dead = true; }
        if (e.pull != null && rel0 < SEG * 28) { e.x = U.approach(e.x, e.pull, 0.7 * wdt); }
        if (mag && K.pick === 'peach' && rel0 < SEG * 14 && rel0 > 0) { e.x += (G.x - e.x) * Math.min(1, dt * 6); e.alt = (e.alt || 0) + (G.h - (e.alt || 0)) * Math.min(1, dt * 6); }
        const rel = e.z - G.z, prev = e.prevRel; e.prevRel = rel;
        if (prev === undefined || K.deco) continue;
        const crossed = (prev > 0 && rel <= 0) || (prev < 0 && rel >= 0);
        if (!crossed) continue;
        const dx = Math.abs(G.x - e.x), hitW = (K.w + PW) / 2;
        if (K.pick) { const altOK = e.alt ? Math.abs(G.h - e.alt) < 520 : G.h < 520; if (dx < hitW + reach + (mag ? 0.5 : 0) && altOK) pickup(e, K); continue; }
        if (K.ramp) { if (dx < hitW && G.h < 60) { G.vh = RAMP_V * R.hop; G.h = 1; audio.sfx('spring'); pop('SEND IT', '#9cf26b'); if (Math.random() < 0.5) say(U.choice(SAY.air), 1.6); } continue; }
        const over = G.h > K.hgt;
        if (dx < hitW && !over) { if (K.hard) crash(e, e.k); else softHit(e, K); if (G.crashed) return; }
        else if (K.hard && dx < hitW + 0.16 && !over) nearMiss(e);
        else if (K.hard && over && G.h < K.hgt + 260) { G.aura += 10; pop('+10 HOP', '#9cf26b'); }
      }
      G.ents = G.ents.filter(e => !e.dead && (e.z > G.z - SEG * 3 || (e.chase && e.z > G.z - SEG * 10)) && !(e.chase && e.z > G.z + SEG * 40));
      // spawn ahead
      while (G.nextRow < G.z + SEG * (DRAW - 6)) {
        spawnRow(G.nextRow);
        const gap = U.lerp(11, 5, k) + U.rand(0, 3) - (G.evt && G.evt.id === 'rush' ? 1.5 : 0);
        G.nextRow += SEG * gap;
      }
      updEvent(dt);
      updTut(dt);
      // score
      G.score = Math.floor(G.dist) + G.aura + G.peaches * 10;
      if (R.id === 'couch' && G.dist >= 2000) ARC.unlock('r_couch');
      if (G.dist >= 1000) ARC.unlock('r_1k');
      if (G.dist >= 5000) ARC.unlock('r_5k');
      if (G.evt && G.evt.id === 'silence') {} else audio.setIntensity(0.4 + speedFrac() * 0.5);
    }
    const TUT = [
      { text: () => 'Steer with ' + keyOf('left') + ' / ' + keyOf('right') + '. Dodge the cones.', until: 170 },
      { text: () => 'Tap ' + keyOf('jump') + ' to hop over barriers and potholes.', until: 360 },
      { text: () => 'Peaches are money. Spend them at my garage.', until: 520 },
      { text: () => 'Power bar is full. Press ' + keyOf('ability') + ' to use ' + G.pw.name + '.', until: 1e9 },
      { text: () => "That's it. Don't crash. I'm watching.", until: 0 }
    ];
    function updTut(dt) {
      if (G.tut < 0) return;
      G.tutT += dt;
      if (G.tut < 3 && G.dist > TUT[G.tut].until) { G.tut++; G.tutT = 0; audio.sfx('blip'); if (G.tut === 3) { G.meter = 100; } }
      if (G.tut === 3 && G.meter < 100 && !G.act) G.meter = 100;
      if (G.tut === 4 && G.tutT > 3) { G.tut = -1; rs.tutSeen = true; ARC.persist(); G.nextEvt = G.dist + 500; }
    }
    function endRun() {
      const R = G;
      rs.games++; rs.peaches += R.peaches * 1; rs.bestDist = Math.max(rs.bestDist, Math.floor(R.dist));
      rs.counters.totalDist = (rs.counters.totalDist || 0) + Math.floor(R.dist);
      ARC.unlock('r_first'); ARC.persist();
      const rank = R.score > 0 ? ARC.scores.rank(rs.highs, R.score) : -1;
      S.go = { stage: 'summary', t: 0, rank, idx: -1, initials: rank >= 0 ? new ARC.Initials() : null, newBest: Math.floor(R.dist) >= rs.bestDist && R.dist > 50 };
      toScene('over'); audio.music('rideTitle', 0.5);
    }

    /* ======================= Scenes ======================= */
    function update(dt) {
      S.t += dt;
      demo.t += dt; demo.z += 5200 * dt; demo.x = Math.sin(demo.t * 0.4) * 0.5; demo.skyX += demo.track.seg(Math.floor(demo.z / SEG)).curve * dt * 14; demo.track.trim(Math.floor(demo.z / SEG) - 10);
      switch (S.scene) {
        case 'title': if (S.launchT >= 0) { S.launchT += dt; if (S.launchT > 0.6) { S.launchT = -1; toScene('menu'); } } else if (S.t > 0.4 && input.anyPressed()) { S.launchT = 0; audio.sfx('bell'); } break;
        case 'menu': updMenu(); break;
        case 'garage': updGarage(); break;
        case 'highs': case 'how': case 'achs': if (S.t > 0.2 && (input.menu('back') || input.menu('confirm') || input.mouse.pressed)) { audio.sfx('back'); const back = { highs: 2, how: 3, achs: 4 }[S.scene]; toScene('menu'); S.sel = back; } break;
        case 'game': updGame(dt); break;
        case 'over': updOver(dt); break;
      }
    }
    function menuItems() {
      return [{ label: 'RIDE', id: 'ride' }, { label: "ARJUN'S GARAGE", id: 'garage' }, { label: 'HIGH SCORES', id: 'highs' }, { label: 'HOW TO PLAY', id: 'how' }, { label: 'ACHIEVEMENTS', id: 'achs' }, { label: 'SETTINGS', id: 'settings' }, { label: 'BACK TO HUB', id: 'hub' }];
    }
    function updMenu() {
      const items = menuItems();
      S.sel = ARC.menuNav(S.sel, items.length, items);
      const mm = ARC.menuMouse(items, S.sel, W / 2, 98, 13); S.sel = mm.sel;
      if (input.menu('back')) { audio.sfx('back'); api.exit(); return; }
      if (input.menu('confirm') || mm.click) {
        const id = items[S.sel].id; audio.sfx('confirm');
        if (id === 'ride') startRun();
        else if (id === 'garage') { toScene('garage'); S.gsel = 0; S.msg = null; }
        else if (id === 'highs' || id === 'how' || id === 'achs') toScene(id);
        else if (id === 'settings') api.openSettings(() => {});
        else api.exit();
      }
    }
    /* ---------- Arjun's Garage ---------- */
    const TABS = ['RIDES', 'THEMES', 'POWERS'];
    function gItems() { return S.tab === 0 ? RIDES : S.tab === 1 ? THEMES : POWERS; }
    function gState(it) {
      const own = S.tab === 0 ? rs.owned.skins : S.tab === 1 ? rs.owned.themes : rs.owned.abil;
      const eqKey = S.tab === 0 ? 'skin' : S.tab === 1 ? 'theme' : 'abil';
      const owned = own.includes(it.id), eq = rs.eq[eqKey] === it.id;
      return { owned, eq, own, eqKey };
    }
    function updGarage() {
      const items = gItems();
      if (input.menu('left') || input.menu('right')) { S.tab = (S.tab + (input.menu('left') ? 2 : 1)) % 3; S.gsel = 0; audio.sfx('select'); S.msg = null; }
      if (input.menu('up')) { S.gsel = (S.gsel + items.length - 1) % items.length; audio.sfx('select'); S.msg = null; }
      if (input.menu('down')) { S.gsel = (S.gsel + 1) % items.length; audio.sfx('select'); S.msg = null; }
      const m = input.mouse;
      if (m.pressed || m.moved) {
        TABS.forEach((t, i) => { if (m.pressed && m.y >= 22 && m.y <= 34 && m.x >= 150 + i * 82 && m.x <= 226 + i * 82) { S.tab = i; S.gsel = 0; audio.sfx('select'); } });
        const i = Math.floor((m.y - 42) / 15);
        if (m.x > 146 && m.x < 392 && i >= 0 && i < items.length) { if (S.gsel !== i && m.moved) { S.gsel = i; audio.sfx('select'); } if (m.pressed) { if (S.gsel === i) gConfirm(); else S.gsel = i; } }
        if (m.pressed && m.y > H - 16 && m.x < 80) { audio.sfx('back'); toScene('menu'); S.sel = 1; return; }
      }
      if (input.menu('back')) { audio.sfx('back'); toScene('menu'); S.sel = 1; return; }
      if (input.menu('confirm')) gConfirm();
    }
    function gConfirm() {
      const it = gItems()[S.gsel], st = gState(it);
      if (it.lock && !st.owned) { audio.sfx('deny'); S.msg = 'Survive the Ohio Zone first. Trust.'; return; }
      if (!st.owned) {
        if (rs.peaches < it.price) { audio.sfx('deny'); S.msg = 'You need ' + (it.price - rs.peaches) + ' more peaches, bro.'; return; }
        rs.peaches -= it.price; st.own.push(it.id); rs.eq[st.eqKey] = it.id; audio.sfx('buy'); S.msg = U.choice(['Pleasure doing business.', 'W purchase.', 'Now THAT has aura.', 'No refunds lol.']);
        if (RIDES.every(r => rs.owned.skins.includes(r.id))) ARC.unlock('r_garage');
        ARC.persist(); return;
      }
      if (S.tab === 2 && st.eq) {
        const lv = lvOf(it.id);
        if (lv >= 3) { audio.sfx('deny'); S.msg = "It's maxed out. Peak."; return; }
        const cost = UPG[lv];
        if (rs.peaches < cost) { audio.sfx('deny'); S.msg = 'Level ' + (lv + 1) + ' costs ' + cost + ' peaches.'; return; }
        rs.peaches -= cost; rs.lv[it.id] = lv + 1; audio.sfx('buy'); S.msg = 'Upgraded. It lasts longer now.'; ARC.persist(); return;
      }
      rs.eq[st.eqKey] = it.id; audio.sfx('confirm'); S.msg = 'Equipped. Looking clean.'; ARC.persist();
    }
    /* ---------- in game ---------- */
    function pauseItems() { return [{ label: 'RESUME', id: 'resume' }, { label: 'SETTINGS', id: 'settings' }, { label: 'RESTART', id: 'restart' }, { label: 'QUIT TO MENU', id: 'quit' }]; }
    function updGame(dt) {
      if (S.paused) {
        const items = pauseItems();
        S.pauseSel = ARC.menuNav(S.pauseSel, items.length);
        const mm = ARC.menuMouse(items, S.pauseSel, W / 2, 96, 14); S.pauseSel = mm.sel;
        if (input.hit(GK, 'pause') || input.menu('back')) { S.paused = false; audio.sfx('back'); return; }
        if (input.menu('confirm') || mm.click) {
          const id = items[S.pauseSel].id; audio.sfx('confirm');
          if (id === 'resume') S.paused = false;
          else if (id === 'settings') api.openSettings(() => {});
          else if (id === 'restart') startRun();
          else { G = null; S.paused = false; toScene('menu'); audio.music('rideTitle', 0.55); }
        }
        return;
      }
      if (!G.crashed && input.hit(GK, 'pause')) { S.paused = true; S.pauseSel = 0; audio.sfx('back'); return; }
      step(dt);
    }
    function updOver(dt) {
      const go = S.go; go.t += dt;
      if (go.stage === 'summary') {
        if (go.t > 0.9 && (input.menu('confirm') || input.mouse.pressed)) { audio.sfx('confirm'); go.stage = go.initials ? 'initials' : 'table'; go.t = 0; }
      } else if (go.stage === 'initials') {
        go.initials.update(dt);
        if (go.initials.done) { go.idx = ARC.scores.insert(rs.highs, { score: G.score, dist: Math.floor(G.dist), name: go.initials.value, date: U.today() }); go.stage = 'table'; go.t = 0; }
      } else {
        const items = ['RIDE AGAIN', "ARJUN'S GARAGE", 'MAIN MENU'];
        S.sel = ARC.menuNav(S.sel, 3);
        const mm = ARC.menuMouse(items, S.sel, W / 2, 186, 12); S.sel = mm.sel;
        if (go.t > 0.4 && (input.menu('confirm') || mm.click)) {
          audio.sfx('confirm');
          if (S.sel === 0) startRun(); else if (S.sel === 1) { G = null; toScene('garage'); S.gsel = 0; S.msg = 'Spend that bag.'; } else { G = null; toScene('menu'); }
        }
      }
    }

    /* ======================= Rendering ======================= */
    function render(ctx) {
      ctx.imageSmoothingEnabled = false;
      if (S.scene === 'game' || S.scene === 'over') { if (G) drawGame(ctx, S.scene === 'over'); if (S.scene === 'over') drawOver(ctx); else if (S.paused) drawPause(ctx); return; }
      renderWorld(ctx, { track: demo.track, z: demo.z, x: demo.x, h: 0, theme: findT(rs.eq.theme), t: demo.t, roll: -Math.cos(demo.t * 0.4) * 0.02, ents: null, skyX: demo.skyX, rainy: findT(rs.eq.theme).rain });
      drawRide(ctx, findR(rs.eq.skin), Math.cos(demo.t * 0.4) * 0.3, demo.t, 4200, false);
      switch (S.scene) {
        case 'title': drawTitle(ctx); break;
        case 'menu': drawLogo(ctx, 10); ARC.panel(ctx, W / 2 - 92, 88, 184, 100, { fill: 'rgba(14,8,30,.9)', border: '#ff8a4a' }); ARC.drawMenu(ctx, menuItems(), S.sel, W / 2, 98, { gap: 13 }); tiny(ctx, 'PEACHES: ' + U.fmtNum(rs.peaches), W / 2, 194, '#ffb07a', 'center'); break;
        case 'garage': drawGarage(ctx); break;
        case 'highs': drawHighs(ctx); break;
        case 'how': drawHow(ctx); break;
        case 'achs': drawAchs(ctx); break;
      }
    }
    function drawLogo(ctx, y) {
      txt(ctx, 'ATLANTA:', W / 2, y, { color: '#ffd23f', align: 'center', outline: '#3a0a2a' });
      txt(ctx, 'HOOD RIDER', W / 2, y + 12, { color: '#ffffff', align: 'center', scale: 3, outline: '#c8401a' });
      tiny(ctx, 'COACHED BY ARJUN', W / 2, y + 40, '#ffb07a', 'center');
    }
    function drawTitle(ctx) {
      const s = S.launchT >= 0 ? 1 + S.launchT * 0.4 : 1;
      ctx.save(); ctx.translate(W / 2, 40); ctx.scale(s, s); ctx.translate(-W / 2, -40); drawLogo(ctx, 18); ctx.restore();
      ARC.panel(ctx, 12, 118, 170, 52, { fill: 'rgba(14,8,30,.88)', border: '#8d9097' });
      drawArjun(ctx, 16, 121, S.t, Math.floor(S.t / 2) % 2 === 0);
      txt(ctx, 'ARJUN', 60, 126, { color: '#ffd23f' });
      tiny(ctx, 'YO. YOU RIDING OR NAH', 60, 140, '#e8e0ff'); tiny(ctx, 'THE HOOD AWAITS', 60, 150, '#e8e0ff');
      if (Math.floor(S.t * 2) % 2 === 0) txt(ctx, 'PRESS ANY KEY', W / 2, 182, { color: '#ffffff', align: 'center', shadow: '#000' });
    }
    // First-person view of whatever you're riding
    function drawRide(ctx, R, lean, t, v, hud) {
      const bob = Math.sin(t * (6 + v / 1500)) * 1.2;
      ctx.save(); ctx.translate(W / 2, H + 6 + bob); ctx.rotate(lean * 0.12);
      const P = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
      const glove = (x, y) => { P('#1a1a22', x - 9, y - 6, 18, 12); P('#2a2a36', x - 8, y - 5, 16, 3); P('#e03a3a', x - 9, y + 4, 18, 3); };
      if (R.id === 'bike') {
        P('#141414', -7, -30, 14, 30); P('#3a3a3a', -2, -30, 4, 30);
        P('#8a8a92', -18, -44, 4, 18); P('#8a8a92', 14, -44, 4, 18);
        P('#2a2a32', -12, -50, 24, 8); P('#c8c8d0', -10, -49, 20, 2);
        P('#3a3a44', -110, -46, 220, 5); P('#5a5a66', -110, -46, 220, 1); P('#3a3a44', -118, -50, 10, 6); P('#3a3a44', 108, -50, 10, 6);
        P('#ffd23f', -86, -52, 8, 6);
        P('#101014', -38, -78, 76, 30); P('#1a2a3a', -35, -75, 70, 24);
        if (hud !== false) { txt(ctx, String(Math.round(v / 260)), 0, -72, { color: '#9cf26b', align: 'center', scale: 2 }); tiny(ctx, 'MPH', 0, -56, '#5a8a6a', 'center'); }
        glove(-112, -46); glove(112, -46);
      } else if (R.id === 'scooter' || R.id === 'gold') {
        const c = R.id === 'gold' ? '#ffc83a' : '#9cf26b', c2 = R.id === 'gold' ? '#c8901a' : '#3a8a3a';
        P('#2a2a2a', -40, -14, 80, 14); P(c, -40, -16, 80, 4);
        P(c2, -5, -96, 10, 84); P(c, -4, -96, 3, 84);
        P('#2a2a32', -80, -100, 160, 6); P('#5a5a66', -80, -100, 160, 1);
        P('#101014', -24, -122, 48, 22); P('#1a2a3a', -22, -120, 44, 18);
        if (hud !== false) { txt(ctx, String(Math.round(v / 260)), 0, -117, { color: c, align: 'center' }); tiny(ctx, 'MPH', 0, -107, '#8a8a8a', 'center'); }
        glove(-82, -98); glove(82, -98);
        if (R.id === 'gold') { P('#ffffff', -30 + ((t * 40) % 60), -15, 2, 2); }
      } else if (R.id === 'cart') {
        ctx.strokeStyle = '#c8c8d4'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(-130, -70); ctx.lineTo(130, -70); ctx.lineTo(100, 6); ctx.lineTo(-100, 6); ctx.closePath(); ctx.stroke();
        ctx.lineWidth = 1; ctx.beginPath(); for (let i = -120; i <= 120; i += 12) { ctx.moveTo(i, -70); ctx.lineTo(i * 0.78, 6); } for (let y = -60; y < 6; y += 10) { const w = 130 - (y + 70) * 0.4; ctx.moveTo(-w, y); ctx.lineTo(w, y); } ctx.stroke();
        P('#ff8a4a', 40, -40, 14, 12); P('#3dbb5a', 46, -44, 4, 4); P('#e03a3a', -60, -48, 22, 30); P('#ffd23f', -58, -40, 18, 6);
        P('#c81a1a', -140, -8, 280, 8); P('#ff4a4a', -140, -8, 280, 2);
        glove(-90, -6); glove(90, -6);
      } else if (R.id === 'chair') {
        P('#1a1a22', -180, -60, 70, 12); P('#1a1a22', 110, -60, 70, 12); P('#2a2a36', -180, -60, 70, 3); P('#2a2a36', 110, -60, 70, 3);
        P('#3a3a44', -130, -48, 6, 48); P('#3a3a44', 124, -48, 6, 48);
        P('#2c3a5a', -70, -30, 60, 30); P('#2c3a5a', 10, -30, 60, 30); P('#3a4a6a', -66, -30, 52, 6); P('#3a4a6a', 14, -30, 52, 6);
        glove(-150, -62); glove(150, -62);
        P('#ffffff', -10, -44, 20, 14); P('#e8e8e8', -8, -42, 16, 2); tiny(ctx, 'TPS', 0, -38, '#1a1a22', 'center');
      } else if (R.id === 'couch') {
        P('#7a2a3a', -210, -70, 56, 80); P('#7a2a3a', 154, -70, 56, 80); P('#9a3a4a', -210, -70, 56, 10); P('#9a3a4a', 154, -70, 56, 10);
        P('#5a1a2a', -154, -24, 308, 30); P('#8a3040', -150, -24, 146, 16); P('#8a3040', 4, -24, 146, 16);
        P('#1a1a22', 120, -46, 12, 24); P('#e03a3a', 123, -43, 6, 3); P('#ffd23f', 123, -37, 2, 2); P('#3df2ff', 127, -37, 2, 2);
        P('#ffffff', -140, -42, 24, 20); P('#e03a3a', -140, -34, 24, 3); P('#fff4c0', -137, -48, 18, 8);
        glove(126, -30);
      }
      ctx.restore();
    }
    function drawGame(ctx, noHud) {
      const sh = save.settings.reduceShake ? 0 : G.shake;
      ctx.save();
      if (sh > 0) ctx.translate(Math.round(U.rand(-3, 3) * sh), Math.round(U.rand(-2, 2) * sh));
      let roll = G.roll, h = G.h;
      if (G.crashed) { const c = Math.min(1, G.crashT / 0.8); roll += c * 0.9 * (G.x >= 0 ? -1 : 1); h = -CAM_H * 0.7 * U.easeOut(c); }
      const wob = G.evt && G.evt.id === 'ohio' ? 0.9 : 0;
      renderWorld(ctx, { track: G.track, z: G.z, x: G.x, h, theme: G.theme, t: G.t, roll, ents: G.ents, wobble: wob, skyX: G.skyX, rainy: G.theme.rain });
      // speed lines when fast
      const sf = speedFrac() + (G.act === 'zoom' ? 0.6 : 0);
      if (sf > 0.45) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.5, (sf - 0.45)) + ')'; for (let i = 0; i < 10; i++) { const a = (i * 2.4 + G.t * 0.7) % 6.28, r = 60 + ((G.t * 700 + i * 50) % 160); ctx.fillRect(Math.round(W / 2 + Math.cos(a) * r * 1.4), Math.round(HZ + Math.sin(a) * r * 0.6), 2, 2); } }
      if (!G.crashed) drawRide(ctx, G.ride, G.vx / 2, G.t, G.v);
      if (G.shield) { ctx.strokeStyle = 'rgba(61,242,255,' + (0.35 + Math.sin(G.t * 8) * 0.15) + ')'; ctx.lineWidth = 3; ctx.strokeRect(4, 4, W - 8, H - 8); }
      if (G.act === 'matrix') { ctx.fillStyle = 'rgba(60,255,120,.08)'; ctx.fillRect(0, 0, W, H); }
      if (G.act === 'zoom') { ctx.fillStyle = 'rgba(255,200,60,.07)'; ctx.fillRect(0, 0, W, H); }
      ctx.restore();
      if (G.evt && G.evt.id === 'ohio') { ctx.fillStyle = 'rgba(200,0,255,' + (0.06 + Math.sin(G.t * 3) * 0.05) + ')'; ctx.fillRect(0, 0, W, H); }
      if (G.evt && G.evt.id === 'silence') { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(0, 0, W, H); }
      if (G.evt && G.evt.id === 'cops') { ctx.fillStyle = Math.floor(G.t * 6) % 2 ? 'rgba(255,40,40,.08)' : 'rgba(40,80,255,.08)'; ctx.fillRect(0, 0, W, H); }
      if (G.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, G.flash) + ')'; ctx.fillRect(0, 0, W, H); }
      if (!noHud) drawHUD(ctx);
    }
    function drawHUD(ctx) {
      // distance and score
      ARC.panel(ctx, 4, 4, 88, 24, { fill: 'rgba(10,6,24,.8)', border: '#ff8a4a' });
      txt(ctx, U.fmtNum(G.dist) + 'm', 9, 8, { color: '#ffffff' });
      tiny(ctx, 'SCORE ' + U.fmtNum(G.score), 9, 20, '#ffd23f');
      // peaches and aura
      ARC.panel(ctx, W - 78, 4, 74, 24, { fill: 'rgba(10,6,24,.8)', border: '#ff8a4a' });
      const A = art(false); ctx.drawImage(A.peach, W - 74, 7, 10, 10);
      txt(ctx, String(G.peaches), W - 60, 8, { color: '#ffb07a' });
      tiny(ctx, 'AURA ' + U.fmtNum(G.aura), W - 74, 20, '#c8a0ff');
      if (G.combo > 1) txt(ctx, 'x' + G.combo, W - 8, 32, { color: '#c8a0ff', align: 'right', shadow: '#000' });
      // power bar
      const p = G.pw, full = G.meter >= 100, bx = W / 2 - 50;
      ARC.panel(ctx, bx - 2, 4, 104, 14, { fill: 'rgba(10,6,24,.8)', border: full ? '#3df2ff' : '#5d5470' });
      ctx.fillStyle = '#2a2040'; ctx.fillRect(bx, 6, 100, 3);
      ctx.fillStyle = G.act ? '#ffd23f' : full ? (Math.floor(G.t * 6) % 2 ? '#3df2ff' : '#ffffff') : '#3df2ff';
      ctx.fillRect(bx, 6, Math.round(G.act ? 100 * G.actT / p.dur[lvOf(p.id) - 1] : G.meter), 3);
      tiny(ctx, G.act ? p.name + '!' : full ? keyOf('ability') + ': ' + p.name : p.name, W / 2, 11, full || G.act ? '#ffffff' : '#8d82ad', 'center');
      // event banner
      if (G.evt) {
        const E = EVENTS[G.evt.id], a = G.evt.t < 0.3 ? G.evt.t / 0.3 : 1, sc = G.evt.t < 1.6 ? 2 : 1;
        ctx.globalAlpha = a;
        txt(ctx, E.name, W / 2, sc === 2 ? 44 : 22, { color: E.color, align: 'center', scale: sc, outline: '#000' });
        if (sc === 2) tiny(ctx, E.sub, W / 2, 64, '#ffffff', 'center');
        else { ctx.fillStyle = E.color; ctx.fillRect(W / 2 - 40, 32, Math.round(80 * (1 - G.evt.t / G.evt.dur)), 2); }
        ctx.globalAlpha = 1;
      }
      // chat takeover
      if (G.evt && G.evt.id === 'chat') {
        ctx.fillStyle = 'rgba(10,6,24,.6)'; ctx.fillRect(W - 128, 36, 124, 98);
        tiny(ctx, 'LIVE CHAT', W - 124, 39, '#ff4a6a');
        G.chat.forEach((c, i) => { const y = 48 + i * 10; tiny(ctx, c.m[0].replace(/_/g, ' ') + ':', W - 124, y, c.c); tiny(ctx, c.m[1], W - 124 + (c.m[0].length + 2) * 4, y, '#ffffff'); });
      }
      // cop lane warnings
      for (const w of G.warn) {
        const lx = W / 2 + (LANES[w.lane] - G.x) * 150, on = Math.floor(w.t * 10) % 2;
        ctx.fillStyle = on ? '#ff2a2a' : '#2a5aff'; ctx.fillRect(Math.round(lx - 22), H - 26, 44, 6);
        tiny(ctx, 'COP', Math.round(lx), H - 34, on ? '#ff8a8a' : '#8aa8ff', 'center');
      }
      // pops
      G.pops.forEach((p, i) => { const y = 84 - p.t * 24 - i * 2; ctx.globalAlpha = 1 - p.t / 1.1; txt(ctx, p.text, W / 2, Math.round(y), { color: p.color, align: 'center', outline: '#000' }); ctx.globalAlpha = 1; });
      // peach sparkle flying to the counter
      for (const q of G.parts) {
        if (q.k === 'peach') { const f = q.t / 0.5; ctx.fillStyle = '#ffb07a'; ctx.fillRect(Math.round(U.lerp(W / 2, W - 68, f)), Math.round(U.lerp(160, 12, f)), 3, 3); }
        else { ctx.fillStyle = '#ffd23f'; ctx.fillRect(Math.round(W / 2 + q.x * 170 + U.rand(-6, 6)), Math.round(170 + U.rand(-10, 10)), 2, 2); }
      }
      // Arjun
      if (G.say) {
        const sv = G.say, a = sv.t < 0.2 ? sv.t / 0.2 : sv.t > sv.dur - 0.3 ? (sv.dur - sv.t) / 0.3 : 1;
        const lines = ARC.wrap(sv.text, 26), w = Math.max(...lines.map(l => l.length)) * 8 + 58;
        ctx.globalAlpha = U.clamp(a, 0, 1);
        ARC.panel(ctx, 4, 34, Math.min(W - 140, w), 30 + Math.max(0, lines.length - 2) * 10, { fill: 'rgba(14,8,30,.92)', border: '#8d9097' });
        ctx.save(); ctx.beginPath(); ctx.rect(5, 35, 44, 28 + Math.max(0, lines.length - 2) * 10); ctx.clip(); drawArjun(ctx, 6, 33, G.t, sv.t < sv.dur - 0.5); ctx.restore();
        lines.slice(0, 3).forEach((l, i) => txt(ctx, l, 50, 39 + i * 10, { color: '#ffffff' }));
        tiny(ctx, 'ARJUN', 50, 39 + lines.length * 10 + 1, '#ffd23f');
        ctx.globalAlpha = 1;
      }
      // first-ride lessons
      if (G.tut >= 0) {
        const L = TUT[G.tut], line = L.text();
        const ly = G.say ? 70 : 36;
        ARC.panel(ctx, 20, ly, W - 40, 20, { fill: 'rgba(10,6,24,.9)', border: '#ffd23f' });
        tiny(ctx, 'LESSON ' + Math.min(G.tut + 1, 4) + '/4', 26, ly + 3, '#ffd23f');
        txt(ctx, line, W / 2, ly + 10, { color: '#ffffff', align: 'center' });
      }
      if (G.crashed && G.crashT > 0.6) { const a = Math.min(1, (G.crashT - 0.6) / 0.4); ctx.globalAlpha = a; txt(ctx, 'WIPEOUT', W / 2, 92, { color: '#ff4a4a', align: 'center', scale: 3, outline: '#000' }); ctx.globalAlpha = 1; }
    }
    function drawPause(ctx) {
      ctx.fillStyle = 'rgba(6,3,14,.72)'; ctx.fillRect(0, 0, W, H);
      txt(ctx, 'PAUSED', W / 2, 62, { color: '#ffd23f', align: 'center', scale: 2, outline: '#2a0a20' });
      const items = pauseItems();
      ARC.panel(ctx, W / 2 - 80, 88, 160, items.length * 14 + 10, { fill: '#160f2a', border: '#ffd23f' });
      ARC.drawMenu(ctx, items, S.pauseSel, W / 2, 96, { gap: 14 });
    }
    function drawOver(ctx) {
      const go = S.go;
      ctx.fillStyle = 'rgba(6,3,14,.86)'; ctx.fillRect(0, 0, W, H);
      if (go.stage === 'summary') {
        txt(ctx, 'WIPEOUT', W / 2, 8, { color: '#ff4a4a', align: 'center', scale: 2, outline: '#000' });
        const rows = [['DISTANCE', U.fmtNum(G.dist) + ' m'], ['PEACHES', String(G.peaches) + (G.taxed ? '  (TAXED)' : '')], ['AURA', U.fmtNum(G.aura)], ['NEAR MISSES', String(G.near)], ['BIG AIR', G.maxAir.toFixed(1) + ' s']];
        rows.forEach(([a, b], i) => { tiny(ctx, a, 120, 36 + i * 11, '#8d82ad'); tiny(ctx, b, 280, 36 + i * 11, '#ffffff', 'right'); });
        txt(ctx, 'SCORE ' + U.fmtNum(G.score), W / 2, 96, { color: '#ffd23f', align: 'center', scale: 2, outline: '#000' });
        if (go.newBest) txt(ctx, 'NEW LONGEST RIDE!', W / 2, 116, { color: '#9cf26b', align: 'center' });
        tiny(ctx, '+' + G.peaches + ' PEACHES BANKED   TOTAL ' + U.fmtNum(rs.peaches), W / 2, 130, '#ffb07a', 'center');
        ARC.panel(ctx, 40, 144, W - 80, 40, { fill: 'rgba(14,8,30,.95)', border: '#8d9097' });
        ctx.save(); ctx.beginPath(); ctx.rect(41, 145, 44, 38); ctx.clip(); drawArjun(ctx, 42, 141, S.t, go.t < 2.5); ctx.restore();
        ARC.wrap(G.say ? G.say.text : "you're cooked", 32).slice(0, 2).forEach((l, i) => txt(ctx, l, 92, 149 + i * 10, { color: '#ffffff' }));
        tiny(ctx, 'CAUSE: ' + causeName(G.cause), 92, 173, '#8d82ad');
        if (go.t > 0.9 && Math.floor(go.t * 2) % 2 === 0) tiny(ctx, 'PRESS ' + (input.touchMode ? 'HOP' : 'ENTER') + ' TO CONTINUE', W / 2, 200, '#ffffff', 'center');
      } else if (go.stage === 'initials') {
        txt(ctx, 'HIGH SCORE!', W / 2, 40, { color: '#ffd23f', align: 'center', scale: 2, outline: '#000' });
        txt(ctx, 'ENTER YOUR INITIALS', W / 2, 70, { color: '#ffffff', align: 'center' });
        go.initials.render(ctx, W / 2, 96);
        tiny(ctx, input.touchMode ? 'PAD TO CHANGE   HOP TO CONFIRM' : 'TYPE OR USE ARROWS   ENTER TO CONFIRM', W / 2, 140, '#8d82ad', 'center');
      } else {
        drawTable(ctx, go.idx);
        ARC.drawMenu(ctx, ['RIDE AGAIN', "ARJUN'S GARAGE", 'MAIN MENU'], S.sel, W / 2, 186, { gap: 12 });
      }
    }
    function causeName(c) { return ({ car: 'PARKED CAR', bus: 'CITY BUS', cop: 'POLICE CAR', ped: 'A PEDESTRIAN', scroll: 'A DOOMSCROLLER', couple: 'AN AWKWARD COUPLE', streamer: 'A STREAMER', dog: 'A VERY GOOD DOG', barrier: 'ROAD WORK', corn: 'OHIO CORN' })[c] || 'THE STREETS'; }
    function drawTable(ctx, hi) {
      txt(ctx, 'HIGH SCORES', W / 2, 10, { color: '#ffd23f', align: 'center', outline: '#000' });
      tiny(ctx, 'RANK  NAME     SCORE       DISTANCE', W / 2, 26, '#8d82ad', 'center');
      for (let i = 0; i < 10; i++) {
        const e = rs.highs[i], y = 36 + i * 13, c = i === hi ? '#ffd23f' : '#e8e0ff';
        tiny(ctx, String(i + 1), 112, y, c, 'right');
        if (e) { tiny(ctx, e.name, 130, y, c); tiny(ctx, U.fmtNum(e.score), 236, y, c, 'right'); tiny(ctx, U.fmtNum(e.dist) + ' M', 300, y, c, 'right'); }
        else tiny(ctx, '---', 130, y, '#3a3050');
      }
    }
    function drawHighs(ctx) { ctx.fillStyle = 'rgba(6,3,14,.85)'; ctx.fillRect(0, 0, W, H); drawTable(ctx, -1); tiny(ctx, 'LONGEST RIDE ' + U.fmtNum(rs.bestDist) + ' M   RUNS ' + rs.games, W / 2, 176, '#ffb07a', 'center'); tiny(ctx, 'PRESS ANY KEY', W / 2, H - 12, '#ffffff', 'center'); }
    function drawHow(ctx) {
      ctx.fillStyle = 'rgba(6,3,14,.88)'; ctx.fillRect(0, 0, W, H);
      txt(ctx, 'HOW TO RIDE', W / 2, 8, { color: '#ffd23f', align: 'center', outline: '#000' });
      const L = [['STEER', keyOf('left') + ' / ' + keyOf('right')], ['HOP', keyOf('jump') + '  CLEARS CONES, BARRIERS, DOGS'], ['BRAKE', 'HOLD ' + keyOf('brake') + '  SLOW DOWN TO THREAD GAPS'], ['POWER', keyOf('ability') + '  WHEN THE BAR IS FULL'], ['RAMPS', 'HIT ONE TO FLY OVER CARS']];
      L.forEach(([a, b], i) => { tiny(ctx, a, 40, 26 + i * 11, '#3df2ff'); tiny(ctx, b, 92, 26 + i * 11, '#e8e0ff'); });
      const R2 = ['CARS, BUSES, COPS AND PEOPLE END YOUR RIDE. CONES, TRASH,', 'POTHOLES AND SCOOTERS JUST SLOW YOU DOWN.', 'SQUEEZE PAST STUFF FOR NEAR MISSES: THAT IS AURA.', 'GRAB PEACHES AND SPEND THEM AT ARJUN\'S GARAGE.', 'ENERGY CANS FILL YOUR POWER BAR.', 'WATCH OUT FOR THE FANUM TAX GUY. HE TAKES PEACHES.', 'EVENTS: CHAT TAKEOVER, BLOCK PARTY, POLICE CHASE,', 'RUSH HOUR, AWKWARD SILENCE... AND THE OHIO ZONE.', 'DURING A CHASE, A FLASHING LIGHT SHOWS THE COP\'S LANE.'];
      R2.forEach((s, i) => tiny(ctx, s, W / 2, 92 + i * 10, '#8d82ad', 'center'));
      tiny(ctx, 'PRESS ANY KEY', W / 2, H - 10, '#ffffff', 'center');
    }
    function drawAchs(ctx) {
      ctx.fillStyle = 'rgba(6,3,14,.88)'; ctx.fillRect(0, 0, W, H);
      txt(ctx, 'ACHIEVEMENTS', W / 2, 6, { color: '#ffd23f', align: 'center', outline: '#000' });
      ARC.achDefs.filter(a => a.game === 'ride').forEach((a, i) => {
        const got = ARC.hasAch(a.id), col = i % 2, row = i >> 1, x = 14 + col * 194, y = 22 + row * 30;
        ctx.fillStyle = got ? '#ffd23f' : '#2a2040'; ctx.fillRect(x, y + 1, 8, 8);
        txt(ctx, got || !a.secret ? a.name : '???', x + 12, y, { color: got ? '#ffffff' : '#8d82ad' });
        ARC.wrap(got || !a.secret ? a.desc.toUpperCase() : 'SECRET', 44).slice(0, 2).forEach((l, k) => tiny(ctx, l, x + 12, y + 10 + k * 7, '#5d5470'));
      });
    }
    function drawGarage(ctx) {
      ctx.fillStyle = 'rgba(6,3,14,.86)'; ctx.fillRect(0, 0, W, H);
      txt(ctx, "ARJUN'S GARAGE", 10, 6, { color: '#ff8a4a', outline: '#000' });
      ctx.drawImage(art(false).peach, W - 70, 5, 10, 10); txt(ctx, U.fmtNum(rs.peaches), W - 56, 6, { color: '#ffb07a' });
      // Arjun at the counter
      ARC.panel(ctx, 8, 22, 132, 112, { fill: '#160f2a', border: '#8d9097' });
      ctx.save(); ctx.beginPath(); ctx.rect(9, 23, 130, 110); ctx.clip(); drawArjun(ctx, 34, 28, S.t, !!S.msg && S.t % 3 < 1.5, 2); ctx.restore();
      const items = gItems(), it = items[S.gsel], st = gState(it);
      const bubble = S.msg || ({ bike: 'The OG. Respect.', scooter: 'Somebody left it on the sidewalk. Finders keepers.', cart: "Don't ask where I got it.", chair: 'From my uncle\'s office. He was fired anyway.', couch: 'Yes. A couch. On wheels. Trust.', gold: 'Pure. Gold. Aura.', day: 'Nice day for it.', golden: 'Golden hour hits different.', neon: 'Night rides are elite.', rain: 'Wet roads. Be careful fr.', ohio: 'Only real ones unlock Ohio.', zoom: 'Go fast. Simple.', armor: 'Main character protection.', magnet: 'Peaches come to YOU.', matrix: 'Slow-mo like a movie.' })[it.id];
      ARC.panel(ctx, 8, 138, 132, 46, { fill: '#ffffff', border: '#1a1a22', inner: false });
      ARC.wrap(bubble, 15).slice(0, 4).forEach((l, i) => txt(ctx, l, 14, 142 + i * 10, { color: '#1a1a22' }));
      // tabs
      TABS.forEach((t, i) => { const on = i === S.tab; ARC.panel(ctx, 150 + i * 82, 22, 76, 13, { fill: on ? '#ff8a4a' : '#160f2a', border: on ? '#ffd23f' : '#3a3050' }); txt(ctx, t, 188 + i * 82, 25, { color: on ? '#1a0a00' : '#8d82ad', align: 'center' }); });
      // list
      items.forEach((x, i) => {
        const s = gState(x), y = 42 + i * 15, on = i === S.gsel;
        if (on) { ctx.fillStyle = 'rgba(255,138,74,.18)'; ctx.fillRect(148, y - 2, 244, 14); }
        txt(ctx, x.name, 154, y + 1, { color: on ? '#ffd23f' : s.owned ? '#ffffff' : '#8d82ad' });
        let right;
        if (x.lock && !s.owned) right = 'LOCKED';
        else if (!s.owned) right = U.fmtNum(x.price) + ' P';
        else if (S.tab === 2) right = (s.eq ? 'ON ' : '') + 'LV' + lvOf(x.id);
        else right = s.eq ? 'EQUIPPED' : 'OWNED';
        tiny(ctx, right, 388, y + 3, !s.owned ? (rs.peaches >= x.price && !x.lock ? '#9cf26b' : '#ff8a8a') : s.eq ? '#3df2ff' : '#8d82ad', 'right');
      });
      // description and action
      const y0 = 140;
      ARC.panel(ctx, 148, y0, 244, 44, { fill: '#160f2a', border: '#3a3050' });
      ARC.wrap(it.desc.toUpperCase(), 58).slice(0, 2).forEach((l, i) => tiny(ctx, l, 154, y0 + 5 + i * 8, '#e8e0ff'));
      if (S.tab === 0) { tiny(ctx, 'SPEED ' + bars(it.spd, 0.92, 1.1) + '  GRIP ' + bars(it.grip, 0.84, 1.12) + '  HOP ' + bars(it.hop, 0.86, 1.22), 154, y0 + 23, '#8d82ad'); }
      if (S.tab === 2) { const lv = lvOf(it.id); tiny(ctx, 'LASTS ' + it.dur[lv - 1] + 'S' + (lv < 3 ? '   NEXT LV ' + it.dur[lv] + 'S FOR ' + UPG[lv] + ' P' : '   MAXED'), 154, y0 + 23, '#8d82ad'); }
      const act = it.lock && !st.owned ? 'LOCKED' : !st.owned ? 'BUY' : S.tab === 2 && st.eq ? (lvOf(it.id) < 3 ? 'UPGRADE' : 'MAXED') : st.eq ? 'EQUIPPED' : 'EQUIP';
      txt(ctx, (input.touchMode ? 'HOP: ' : 'ENTER: ') + act, 386, y0 + 32, { color: '#ffd23f', align: 'right' });
      tiny(ctx, (input.touchMode ? 'PAD' : 'ARROWS') + ': TABS AND ITEMS   BACK: MENU', 10, H - 10, '#5d5470');
    }
    function bars(v, lo, hi) { const n = Math.round(1 + (v - lo) / (hi - lo) * 4); return '+'.repeat(U.clamp(n, 1, 5)) + '.'.repeat(5 - U.clamp(n, 1, 5)); }

    return {
      update, render,
      autoPause() { if (S.scene === 'game' && !S.paused && G && !G.crashed) { S.paused = true; S.pauseSel = 0; } },
      isPaused() { return S.paused || S.scene !== 'game'; },
      destroy() { audio.music(null); },
      _debug: { get G() { return G; }, S, startRun, spawnRow: z => spawnRow(z), startEvent: () => startEvent() }
    };
  }

  /* ======================= Hub cabinet art ======================= */
  function marquee(ctx, w, h) {
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3a0a3a'); g.addColorStop(1, '#ff8a4a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    const A = art(false); ctx.drawImage(A.peach, 6, 13, 10, 10); ctx.drawImage(A.peach, w - 16, 13, 10, 10);
    ARC.text(ctx, 'ATLANTA', w / 2, 4, { color: '#ffd23f', align: 'center', outline: '#2a0a20' });
    ARC.text(ctx, 'HOOD RIDER', w / 2, 19, { color: '#ffffff', align: 'center', outline: '#a02a1a' });
  }
  let attractV = null, attractC = null;
  function attract(ctx, t) {
    if (!attractV) { attractV = { track: makeTrack(), z: 0, x: 0, h: 0, t: 0, skyX: 0, ents: [] }; attractC = ARC.canvas(W, H); }
    const V = attractV, dt = Math.max(0, Math.min(0.1, t - V.t));
    V.t = t; V.z += 6000 * dt; V.x = Math.sin(t * 0.6) * 0.55; V.skyX += V.track.seg(Math.floor(V.z / SEG)).curve * dt * 14; V.track.trim(Math.floor(V.z / SEG) - 10);
    // a few things on the road to dodge
    if (!V.ents.length || V.ents[V.ents.length - 1].z < V.z + SEG * 60) { const k = U.choice(['car', 'cone', 'peach', 'couple', 'bus', 'scroll', 'peach']); V.ents.push({ k, z: V.z + SEG * U.randi(80, 100), x: U.choice(LANES), v: U.randi(0, 8) }); }
    V.ents = V.ents.filter(e => e.z > V.z);
    const night = Math.floor(t / 8) % 2 === 1;
    const c = attractC.getContext('2d'); c.imageSmoothingEnabled = false;
    renderWorld(c, { track: V.track, z: V.z, x: V.x, h: 0, theme: night ? THEMES[2] : THEMES[0], t, roll: -Math.cos(t * 0.6) * 0.03, ents: V.ents, skyX: V.skyX });
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(attractC, 0, 0, 160, 90);
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, 0, 160, 11);
    ARC.tiny(ctx, U.fmtNum(Math.floor(t * 21) % 9000) + ' M', 4, 3, '#ffffff');
    ctx.drawImage(art(false).peach, 140, 1, 9, 9); ARC.tiny(ctx, String(Math.floor(t * 1.3) % 300), 138, 3, '#ffb07a', 'right');
    if (Math.floor(t * 2) % 2) ARC.tiny(ctx, 'PRESS START', 80, 30, '#ffffff', 'center');
  }
  function pb() {
    const rs = ARC.save.ride;
    if (!rs || !rs.games) return 'NO RIDES YET';
    const best = (rs.highs && rs.highs[0]) ? rs.highs[0].score : 0;
    return 'BEST <b>' + U.fmtNum(best) + '</b> · <b>' + U.fmtNum(rs.bestDist || 0) + ' M</b>';
  }
  ARC.games.ride = { id: 'ride', title: 'ATLANTA: HOOD RIDER', color: '#ff8a4a', tagline: 'First-person street riding. Dodge the city, farm aura, spend peaches with Arjun.', marquee, attract, pb, create };
})();
