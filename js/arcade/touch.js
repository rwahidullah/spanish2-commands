/* Maraca Arcade — on-screen touch controls for iPad and phones.
   Each control feeds named actions into ARC.input ('johns:jump', 'menu:confirm', ...),
   so the games read touch exactly like keys and never need to know the difference. */
(function () {
  'use strict';
  const ARC = window.ARC;
  const input = ARC.input;

  // Per game: what the d-pad directions, the buttons and the pause button do.
  // Directions also drive menus, and the main button also confirms, so every screen works by touch.
  const LAYOUTS = {
    johns: {
      pad: { left: ['johns:left', 'menu:left'], right: ['johns:right', 'menu:right'], up: ['johns:up', 'menu:up'], down: ['johns:down', 'menu:down'] },
      buttons: [
        // listed top row first, right to left; the big thumb buttons sit on the bottom row
        { label: 'Use', ids: ['johns:interact'] },
        { label: 'Swap', ids: ['johns:swapNext'] },
        { label: 'Med', ids: ['johns:medkit'] },
        { label: 'Jump', ids: ['johns:jump', 'menu:confirm'], cls: 'big a' },
        { label: 'Fire', ids: ['johns:shoot'], cls: 'big b' },
        { label: 'Dash', ids: ['johns:dash'] }
      ],
      pause: ['johns:pause', 'menu:back']
    },
    kick: {
      pad: { up: ['kick:laneUp', 'menu:up'], down: ['kick:laneDown', 'menu:down'], left: ['menu:left'], right: ['menu:right'] },
      buttons: [
        { label: 'Surge', ids: ['kick:surge'] },
        { label: 'Kick', ids: ['kick:kick'] },
        { label: 'Jump', ids: ['kick:jump', 'menu:confirm'], cls: 'big a' },
        { label: 'Slide', ids: ['kick:slide'], cls: 'big b' }
      ],
      pause: ['kick:pause', 'menu:back']
    },
    hoops: {
      pad: { left: ['hoops:left', 'menu:left'], right: ['hoops:right', 'menu:right'], up: ['hoops:up', 'menu:up'], down: ['hoops:down', 'menu:down'] },
      buttons: [
        { label: 'Turbo', ids: ['hoops:turbo'] },
        { label: 'Shoot', ids: ['hoops:shoot', 'menu:confirm'], cls: 'big a' },
        { label: 'Cross Steal', ids: ['hoops:move'], cls: 'big b' }
      ],
      pause: ['hoops:pause', 'menu:back']
    },
    ride: {
      pad: { left: ['ride:left', 'menu:left'], right: ['ride:right', 'menu:right'], up: ['ride:jump', 'menu:up'], down: ['ride:brake', 'menu:down'] },
      buttons: [
        { label: 'Brake', ids: ['ride:brake'] },
        { label: 'Hop', ids: ['ride:jump', 'menu:confirm'], cls: 'big a' },
        { label: 'Power', ids: ['ride:ability'], cls: 'big b' }
      ],
      pause: ['ride:pause', 'menu:back']
    }
  };
  // Names shown in on-screen prompts while playing by touch ("JUMP  [JUMP]")
  ARC.TOUCH_LABELS = {
    johns: { left: '<', right: '>', up: '^', down: 'v', jump: 'JUMP', dash: 'DASH', shoot: 'FIRE', swapPrev: 'SWAP', swapNext: 'SWAP', interact: 'USE', medkit: 'MED', pause: 'II' },
    kick: { laneUp: '^', laneDown: 'v', jump: 'JUMP', slide: 'SLIDE', surge: 'SURGE', kick: 'KICK', pause: 'II' },
    hoops: { up: '^', down: 'v', left: '<', right: '>', shoot: 'SHOOT', move: 'CROSS', turbo: 'TURBO', pause: 'II' },
    ride: { left: '<', right: '>', jump: 'HOP', brake: 'BRAKE', ability: 'POWER', pause: 'II' }
  };

  let root = null;
  const buzz = () => { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {} };
  const press = ids => ids.forEach(id => input.touchPress(id));
  const release = ids => ids.forEach(id => input.touchRelease(id));

  function button(cfg) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tc-btn ' + (cfg.cls || '');
    b.textContent = cfg.label;
    b.setAttribute('aria-label', cfg.label);
    let held = false;
    const on = e => { e.preventDefault(); if (held) return; held = true; try { b.setPointerCapture(e.pointerId); } catch (x) {} b.classList.add('is-on'); press(cfg.ids); buzz(); };
    const off = () => { if (!held) return; held = false; b.classList.remove('is-on'); release(cfg.ids); };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('lostpointercapture', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
    return b;
  }

  // A d-pad you can slide your thumb around on: diagonals work, so you can run and aim up at once
  function dpad(map) {
    const el = document.createElement('div');
    el.className = 'tc-pad';
    el.innerHTML = '<span class="tc-pad__arr u"></span><span class="tc-pad__arr d"></span><span class="tc-pad__arr l"></span><span class="tc-pad__arr r"></span><span class="tc-pad__knob"></span>';
    const knob = el.querySelector('.tc-pad__knob');
    const on = new Set();
    let pid = null;
    function set(dirs) {
      for (const d of ['left', 'right', 'up', 'down']) {
        const want = dirs.has(d), ids = map[d] || [];
        if (want && !on.has(d)) { on.add(d); press(ids); buzz(); }
        else if (!want && on.has(d)) { on.delete(d); release(ids); }
        el.classList.toggle('is-' + d, want);
      }
    }
    function track(e) {
      const r = el.getBoundingClientRect();
      const rad = r.width / 2;
      let nx = (e.clientX - (r.left + rad)) / rad, ny = (e.clientY - (r.top + rad)) / rad;
      const m = Math.hypot(nx, ny);
      if (m > 1) { nx /= m; ny /= m; }
      knob.style.transform = `translate(${nx * rad * 0.45}px, ${ny * rad * 0.45}px)`;
      const dirs = new Set();
      if (m > 0.22) {
        if (nx < -0.38) dirs.add('left');
        if (nx > 0.38) dirs.add('right');
        if (ny < -0.45) dirs.add('up');
        if (ny > 0.45) dirs.add('down');
      }
      set(dirs);
    }
    function end() { pid = null; knob.style.transform = ''; set(new Set()); }
    el.addEventListener('pointerdown', e => { e.preventDefault(); pid = e.pointerId; try { el.setPointerCapture(pid); } catch (x) {} track(e); });
    el.addEventListener('pointermove', e => { if (e.pointerId === pid) track(e); });
    el.addEventListener('pointerup', e => { if (e.pointerId === pid) end(); });
    el.addEventListener('pointercancel', end);
    el.addEventListener('lostpointercapture', () => { if (pid !== null) end(); });
    return el;
  }

  ARC.touch = {
    mount(host, game) {
      this.unmount();
      const L = LAYOUTS[game];
      if (!L) return;
      root = document.createElement('div');
      root.className = 'tc';
      root.setAttribute('aria-label', 'Touch controls');
      root.appendChild(dpad(L.pad));
      const pause = button({ label: 'II', ids: L.pause, cls: 'pause' });
      pause.setAttribute('aria-label', 'Pause or back');
      root.appendChild(pause);
      const grid = document.createElement('div');
      grid.className = 'tc-btns tc-btns--' + game;
      L.buttons.forEach(b => grid.appendChild(button(b)));
      root.appendChild(grid);
      const tip = document.createElement('p');
      tip.className = 'tc-tip';
      tip.textContent = 'Tip: turn your phone sideways for a bigger screen';
      root.appendChild(tip);
      host.appendChild(root);
    },
    unmount() { if (root) { root.remove(); root = null; } }
  };
})();
