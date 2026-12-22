/* Maraca Arcade — the hub: cabinets, settings, key rebinding, stats, achievements, save codes */
(function () {
  'use strict';
  const ARC = window.ARC;
  const S = () => ARC.save.settings;
  let root, el = {}, onBack = null, visible = false, stage = null, raf = 0, focusIdx = 0, panelClose = null, current = null;
  const CABS = ['johns', 'kick', 'hoops', 'ride'];

  function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function build() {
    root.innerHTML = '';
    const arc = h(`<div class="arc" id="arc" role="dialog" aria-modal="true" aria-label="Maraca Arcade">
      <div class="arc__bg"></div>
      <div class="arc__wrap">
        <header class="arc__top">
          <button class="arc-btn arc-btn--back" id="arcBack" type="button"><span class="arc-arrow" aria-hidden="true">&larr;</span> Back to the guide</button>
          <h1 class="arc__logo">MARACA<span>ARCADE</span></h1>
          <nav class="arc__nav" aria-label="Arcade menu">
            <button class="arc-btn" id="arcSound" type="button" aria-pressed="false">Sound: off</button>
            <button class="arc-btn" data-panel="stats" type="button">Stats</button>
            <button class="arc-btn" data-panel="ach" type="button">Achievements</button>
            <button class="arc-btn" data-panel="settings" type="button">Settings</button>
          </nav>
        </header>
        <main class="arc__floor" id="arcFloor"></main>
        <p class="arc__hint"><kbd class="arc-arrow" aria-label="Left arrow">&larr;</kbd> <kbd class="arc-arrow" aria-label="Right arrow">&rarr;</kbd> choose &nbsp;·&nbsp; <kbd>Enter</kbd> play &nbsp;·&nbsp; <kbd>Esc</kbd> back to the guide</p>
      </div>
      <section class="arc__panel" id="arcPanel" hidden></section>
      <div class="arc__stage" id="arcStage" hidden></div>
      <div class="arc__crt" id="arcCrt"></div>
      <div class="arc__toasts" id="arcToasts" aria-live="polite"></div>
    </div>`);
    root.appendChild(arc);
    el.arc = arc;
    el.floor = arc.querySelector('#arcFloor');
    el.panel = arc.querySelector('#arcPanel');
    el.stage = arc.querySelector('#arcStage');
    el.sound = arc.querySelector('#arcSound');
    arc.querySelector('#arcBack').addEventListener('click', back);
    el.sound.addEventListener('click', () => { const s = S(); s.soundOn = !s.soundOn; if (s.soundOn && s.master < 0.05) s.master = 0.7; ARC.audio.ensure(); ARC.audio.applyVolumes(); ARC.persist(); syncSound(); if (s.soundOn) { ARC.audio.music('hub', 0.6); ARC.audio.sfx('confirm'); } });
    arc.querySelectorAll('[data-panel]').forEach(b => b.addEventListener('click', () => openPanel(b.dataset.panel)));

    const noise = noiseURL();
    CABS.forEach((id, i) => {
      const g = ARC.games[id];
      let cab;
      if (g) {
        cab = h(`<div class="cab" role="button" tabindex="0" data-i="${i}" style="--c:${g.color}" aria-label="Play ${esc(g.title)}">
          <canvas class="cab__marquee" width="128" height="36"></canvas>
          <div class="cab__screen"><canvas width="160" height="90"></canvas></div>
          <div class="cab__deck" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <p class="cab__title">${esc(g.title)}</p>
          <p class="cab__tag">${esc(g.tagline)}</p>
          <p class="cab__pb"></p>
          <span class="arc-btn arc-btn--hot cab__play">Play</span>
        </div>`);
        const mq = cab.querySelector('.cab__marquee').getContext('2d');
        mq.imageSmoothingEnabled = false;
        g.marquee(mq, 128, 36);
        cab.addEventListener('click', () => launch(id));
        cab.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); launch(id); } });
      } else {
        cab = h(`<div class="cab cab--locked" tabindex="0" data-i="${i}" aria-label="Coming soon">
          <canvas class="cab__marquee" width="128" height="36"></canvas>
          <div class="cab__screen"><canvas width="160" height="90"></canvas><div class="cab__soon" style="background-image:url(${noise})">COMING<br>SOON</div></div>
          <div class="cab__deck" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
          <p class="cab__title">??????</p>
          <p class="cab__tag">A new cabinet is on the way.</p>
          <p class="cab__pb">INSERT COIN LATER</p>
        </div>`);
        const mq = cab.querySelector('.cab__marquee').getContext('2d');
        mq.fillStyle = '#120c24'; mq.fillRect(0, 0, 128, 36);
        ARC.text(mq, '? ? ?', 64, 14, { color: '#5d5470', align: 'center' });
      }
      cab.addEventListener('mouseenter', () => setFocus(i, false));
      cab.addEventListener('focus', () => setFocus(i, false));
      el.floor.appendChild(cab);
    });
    el.cabs = Array.from(el.floor.children);
  }
  function noiseURL() {
    return ARC.canvas(160, 90, x => {
      const img = x.createImageData(160, 90);
      for (let i = 0; i < img.data.length; i += 4) { const v = Math.random() * 90 | 0; img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v + 20; img.data[i + 3] = 255; }
      x.putImageData(img, 0, 0);
    }).toDataURL();
  }
  function syncSound() {
    const on = S().soundOn;
    el.sound.textContent = 'Sound: ' + (on ? 'on' : 'off');
    el.sound.setAttribute('aria-pressed', String(on));
  }
  function syncCRT() { el.arc.classList.toggle('crt-on', !!S().scanlines); }
  function refreshPB() {
    el.cabs.forEach((c, i) => { const g = ARC.games[CABS[i]]; if (g) c.querySelector('.cab__pb').innerHTML = g.pb(); });
  }
  function setFocus(i, move) {
    focusIdx = i;
    el.cabs.forEach((c, j) => c.classList.toggle('is-focus', j === i));
    if (move) el.cabs[i].focus();
  }

  /* Attract-mode screens: only the focused cabinet animates, to keep low-end machines cool */
  function attractLoop(t) {
    raf = requestAnimationFrame(attractLoop);
    if (!visible || current) return;
    el.cabs.forEach((c, i) => {
      const g = ARC.games[CABS[i]];
      if (!g) return;
      const cv = c.querySelector('.cab__screen canvas');
      const ctx = cv.getContext('2d'); ctx.imageSmoothingEnabled = false;
      if (i === focusIdx || !cv._drawn) { g.attract(ctx, t / 1000, i === focusIdx); cv._drawn = true; }
    });
  }

  function onKey(e) {
    if (!visible || el.introOn) return;
    if (el.panel && !el.panel.hidden) {
      if (e.key === 'Escape') { e.preventDefault(); closePanel(); }
      return;
    }
    if (current || el.choose) return;
    const tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (e.key === 'Escape') { e.preventDefault(); back(); return; }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1;
      setFocus((focusIdx + d + CABS.length) % CABS.length, true);
      ARC.audio.sfx('select');
    }
  }

  /* ---------- Launching games ---------- */
  // Before a game opens, ask how it will be played: keyboard, or on-screen touch controls
  const ICON_KEYS = '<svg viewBox="0 0 36 24" aria-hidden="true" shape-rendering="crispEdges"><rect x="1" y="4" width="34" height="18" fill="#1d1638" stroke="#8d82ad" stroke-width="2"/><g fill="#f4efff"><rect x="5" y="8" width="4" height="3"/><rect x="11" y="8" width="4" height="3"/><rect x="17" y="8" width="4" height="3"/><rect x="23" y="8" width="4" height="3"/><rect x="29" y="8" width="2" height="3"/><rect x="5" y="13" width="4" height="3"/><rect x="11" y="13" width="4" height="3"/><rect x="17" y="13" width="4" height="3"/><rect x="23" y="13" width="8" height="3"/><rect x="10" y="18" width="16" height="2"/></g></svg>';
  const ICON_TOUCH = '<svg viewBox="0 0 36 24" aria-hidden="true" shape-rendering="crispEdges"><rect x="2" y="1" width="32" height="22" rx="3" fill="#1d1638" stroke="#8d82ad" stroke-width="2"/><rect x="6" y="5" width="24" height="14" fill="#0d0a1a"/><circle cx="11" cy="14" r="3" fill="none" stroke="#3df2ff" stroke-width="1.5"/><circle cx="24" cy="15" r="2" fill="#ffd23f"/><circle cx="27" cy="11" r="2" fill="#ff3b4a"/></svg>';
  function launch(id) {
    const g = ARC.games[id];
    if (!g || current || el.choose) return;
    ARC.audio.ensure();
    ARC.audio.sfx('confirm');
    const coarse = matchMedia('(pointer: coarse)').matches;
    const pick = S().lastMode || (coarse ? 'touch' : 'keys');
    const box = h(`<div class="arc__choose" role="dialog" aria-modal="true" aria-labelledby="chooseT">
      <div class="pnl choose">
        <h2 class="pnl__title" id="chooseT">How are you playing?</h2>
        <p class="choose__game">${esc(g.title)}</p>
        <div class="choose__opts">
          <button class="choose__opt${pick === 'keys' ? ' is-default' : ''}" type="button" data-mode="keys">${ICON_KEYS}Keyboard mode<small>Keyboard with a trackpad or mouse</small></button>
          <button class="choose__opt${pick === 'touch' ? ' is-default' : ''}" type="button" data-mode="touch">${ICON_TOUCH}iPad / mobile mode<small>On-screen buttons and a thumb pad</small></button>
        </div>
        <div class="choose__foot"><button class="arc-btn" type="button" data-mode="cancel">Cancel</button></div>
      </div></div>`);
    const close = () => { box.remove(); el.choose = null; };
    const choose = mode => {
      close();
      if (mode === 'cancel') { ARC.audio.sfx('back'); setFocus(CABS.indexOf(id), true); return; }
      S().lastMode = mode; ARC.persist();
      startGame(id, mode === 'touch');
    };
    box.addEventListener('click', e => { const b = e.target.closest('[data-mode]'); if (b) choose(b.dataset.mode); else if (e.target === box) choose('cancel'); });
    box.addEventListener('keydown', e => {
      const opts = [...box.querySelectorAll('.choose__opt')];
      const i = opts.indexOf(document.activeElement);
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); choose('cancel'); }
      else if (/^Arrow(Left|Right|Up|Down)$/.test(e.key) && i >= 0) { e.preventDefault(); e.stopPropagation(); opts[(i + 1) % 2].focus(); ARC.audio.sfx('select'); }
    });
    el.choose = box;
    el.arc.appendChild(box);
    box.querySelector(`[data-mode="${pick}"]`).focus();
  }
  function startGame(id, touch) {
    const g = ARC.games[id];
    current = id;
    ARC.input.setTouchMode(touch);
    el.stage.hidden = false;
    el.stage.classList.toggle('is-touch', touch);
    if (!stage) stage = new ARC.Stage(el.stage);
    if (touch && ARC.touch) ARC.touch.mount(el.stage, id);
    stage.resize();
    const game = g.create({ exit: exitGame, openSettings: cb => openPanel('settings', cb), openKeys: cb => openPanel('keys', cb) });
    stage.run(game);
  }
  function exitGame() {
    if (!current) return;
    stage.stop();
    if (ARC.touch) ARC.touch.unmount();
    ARC.input.setTouchMode(false);
    el.stage.classList.remove('is-touch', 'is-portrait');
    el.stage.hidden = true;
    const prev = current;
    current = null;
    refreshPB();
    if (S().soundOn) ARC.audio.music('hub', 0.6);
    const i = CABS.indexOf(prev);
    setFocus(i, true);
  }

  /* ---------- Panels ---------- */
  function openPanel(name, onClose) {
    panelClose = onClose || null;
    ARC.input.setActive(false);
    el.panel.hidden = false;
    renderPanel(name);
  }
  function closePanel() {
    ARC.input.cancelCapture();
    el.panel.hidden = true;
    el.panel.innerHTML = '';
    if (current) ARC.input.setActive(true);
    const cb = panelClose; panelClose = null;
    if (cb) cb();
    if (current && stage) stage.canvas.focus();
    refreshPB();
  }
  function renderPanel(name) {
    const titles = { settings: 'Settings', keys: 'Key bindings', stats: 'Stats', ach: 'Achievements', save: 'Save code' };
    el.panel.innerHTML = `<div class="pnl" role="document"><div class="pnl__head"><h2 class="pnl__title">${titles[name]}</h2><button class="arc-btn" type="button" id="pnlClose">Close</button></div><div id="pnlBody"></div></div>`;
    el.panel.querySelector('#pnlClose').addEventListener('click', closePanel);
    el.panel.onclick = e => { if (e.target === el.panel) closePanel(); };
    const body = el.panel.querySelector('#pnlBody');
    ({ settings: panelSettings, keys: panelKeys, stats: panelStats, ach: panelAch, save: panelSave })[name](body);
    const first = body.querySelector('button, input, textarea');
    (first || el.panel.querySelector('#pnlClose')).focus();
  }
  function sw(id, label, sub, val) {
    return `<div class="row"><label for="${id}">${label}${sub ? `<small>${sub}</small>` : ''}</label><button class="sw" id="${id}" type="button" role="switch" aria-checked="${!!val}"><span class="sr-only">${label}</span></button></div>`;
  }
  function panelSettings(body) {
    const s = S();
    body.innerHTML =
      sw('sSound', 'Sound', 'Off by default. Turn on for chiptunes + effects.', s.soundOn) +
      `<div class="row"><label for="sVol">Master volume</label><input type="range" id="sVol" min="0" max="100" value="${Math.round(s.master * 100)}"></div>` +
      sw('sMusic', 'Music', '', s.music) +
      sw('sSfx', 'Sound effects', '', s.sfx) +
      sw('sCrt', 'CRT scanlines', '', s.scanlines) +
      sw('sShake', 'Reduce screen shake', 'Softer shakes and flashes.', s.reduceShake) +
      sw('sAim', 'Auto-aim (7 Johns, 1 Will)', 'Aims at the nearest John in sight. Great on a trackpad.', s.autoAim) +
      `<div class="btn-row"><button class="arc-btn" type="button" id="sKeys">Key bindings</button><button class="arc-btn" type="button" id="sSave">Save code</button><button class="arc-btn" type="button" id="sIntro"${current ? ' disabled' : ''}>Replay intro</button><button class="arc-btn arc-btn--danger" type="button" id="sReset">Reset progress</button></div><p class="msg" id="sMsg"></p>`;
    const bind = (id, key, after) => body.querySelector('#' + id).addEventListener('click', e => {
      s[key] = !s[key]; e.currentTarget.setAttribute('aria-checked', String(s[key])); ARC.persist(); ARC.audio.ensure(); ARC.audio.applyVolumes(); ARC.audio.sfx('select'); after && after();
    });
    bind('sSound', 'soundOn', () => { syncSound(); if (s.soundOn && !current) ARC.audio.music('hub', 0.6); });
    bind('sMusic', 'music'); bind('sSfx', 'sfx');
    bind('sCrt', 'scanlines', syncCRT); bind('sShake', 'reduceShake'); bind('sAim', 'autoAim');
    body.querySelector('#sVol').addEventListener('input', e => { s.master = e.target.value / 100; ARC.audio.applyVolumes(); ARC.persist(); });
    body.querySelector('#sVol').addEventListener('change', () => ARC.audio.sfx('select'));
    body.querySelector('#sKeys').addEventListener('click', () => renderPanel('keys'));
    body.querySelector('#sSave').addEventListener('click', () => renderPanel('save'));
    body.querySelector('#sIntro').addEventListener('click', () => { if (current) return; closePanel(); playIntro(); });
    let armed = false;
    body.querySelector('#sReset').addEventListener('click', e => {
      if (!armed) { armed = true; e.currentTarget.textContent = 'Click again to confirm'; body.querySelector('#sMsg').textContent = 'This erases high scores, achievements and settings on this device.'; body.querySelector('#sMsg').className = 'msg is-bad'; return; }
      ARC.resetSave(); syncSound(); syncCRT(); renderPanel('settings');
      body.querySelector('#sMsg') && (body.querySelector('#sMsg').textContent = 'Progress reset.');
    });
  }
  function panelKeys(body) {
    const games = [['johns', '7 Johns, 1 Will'], ['kick', 'Final Kick'], ['hoops', 'Buzzer Beater (P1)'], ['hoops2', 'Buzzer Beater (P2)'], ['ride', 'Atlanta: Hood Rider']];
    body.innerHTML = games.map(([g, name]) => `<h3>${name}</h3><table class="keys"><tbody>` +
      Object.keys(ARC.ACTION_LABELS[g]).map(a => `<tr><td>${ARC.ACTION_LABELS[g][a]}</td>` + [0, 1].map(k => `<td><button class="keybtn" type="button" data-g="${g}" data-a="${a}" data-k="${k}">${esc(ARC.keyName(S().binds[g][a][k]))}</button></td>`).join('') + '</tr>').join('') +
      '</tbody></table>').join('') +
      `<p class="msg" id="kMsg">Click a key, then press the new key. Delete clears a slot. Mouse aiming and clicking always work in 7 Johns.</p><div class="btn-row"><button class="arc-btn" type="button" id="kReset">Reset to defaults</button><button class="arc-btn" type="button" id="kBack">Back to settings</button></div>`;
    const msg = body.querySelector('#kMsg');
    body.querySelectorAll('.keybtn').forEach(b => b.addEventListener('click', () => {
      body.querySelectorAll('.keybtn.is-wait').forEach(x => { x.classList.remove('is-wait'); x.textContent = ARC.keyName(S().binds[x.dataset.g][x.dataset.a][x.dataset.k]); });
      b.classList.add('is-wait'); b.textContent = 'Press…';
      msg.className = 'msg'; msg.textContent = 'Press a key for “' + ARC.ACTION_LABELS[b.dataset.g][b.dataset.a] + '”.';
      ARC.input.captureNext(code => {
        const g = b.dataset.g, a = b.dataset.a, k = +b.dataset.k, binds = S().binds[g];
        if (code === 'Escape' && a !== 'pause') { renderPanel('keys'); return; }
        const val = code === 'Delete' ? '' : code;
        if (val === '' && k === 0) { msg.className = 'msg is-bad'; msg.textContent = 'The first slot needs a key.'; renderPanel('keys'); return; }
        let note = '';
        if (val) for (const other of Object.keys(binds)) for (let j = 0; j < 2; j++) if (binds[other][j] === val && !(other === a && j === k)) { binds[other][j] = ''; note = ' (removed it from “' + ARC.ACTION_LABELS[g][other] + '”)'; if (j === 0 && !binds[other][0]) { binds[other][0] = binds[other][1]; binds[other][1] = ''; } }
        binds[a][k] = val;
        ARC.persist();
        ARC.audio.sfx('confirm');
        renderPanel('keys');
        const m = el.panel.querySelector('#kMsg');
        if (m) m.textContent = ARC.ACTION_LABELS[g][a] + ': ' + ARC.keyName(val) + note;
      });
    }));
    body.querySelector('#kReset').addEventListener('click', () => { ARC.resetBinds(); renderPanel('keys'); });
    body.querySelector('#kBack').addEventListener('click', () => renderPanel('settings'));
  }
  function panelStats(body) {
    const st = ARC.save.stats, total = ARC.achDefs.length, got = ARC.achDefs.filter(a => ARC.save.ach[a.id]).length;
    const hrs = Math.floor(st.timePlayed / 3600), mins = Math.floor(st.timePlayed % 3600 / 60);
    const bestKick = Object.values(ARC.save.kick.highs).flat().reduce((m, e) => Math.max(m, e.dist || 0), 0);
    const bestScore = Object.values(ARC.save.johns.highs).flat().reduce((m, e) => Math.max(m, e.score || 0), 0);
    const box = (k, v) => `<div class="stat-box"><span>${k}</span><b>${v}</b></div>`;
    body.innerHTML = `<div class="stats">` +
      box('Total runs', ARC.U.fmtNum(st.runs + st.kickRuns)) +
      box('Johns defeated', ARC.U.fmtNum(st.johns)) +
      box('Achievements', got + ' / ' + total) +
      box('Time played', hrs ? hrs + 'h ' + mins + 'm' : mins + 'm') +
      box('7 Johns runs', ARC.U.fmtNum(st.runs)) +
      box('Deepest room', ARC.save.johns.bestRoom || '—') +
      box('Best 7 Johns score', bestScore ? ARC.U.fmtNum(bestScore) : '—') +
      box('Final Kick runs', ARC.U.fmtNum(st.kickRuns)) +
      box('Longest Final Kick', bestKick ? ARC.U.fmtNum(bestKick) + ' m' : '—') +
      box('Meters run (all time)', ARC.U.fmtNum(st.kickMeters) + ' m') +
      box('Buzzer Beater games', ARC.U.fmtNum((ARC.save.hoops && ARC.save.hoops.games) || 0)) +
      box('Wins vs CPU', ARC.save.hoops ? ARC.save.hoops.wins.rookie + ARC.save.hoops.wins.pro + ARC.save.hoops.wins.allstar : 0) +
      box('Best win streak', (ARC.save.hoops && ARC.save.hoops.bestStreak) || '—') +
      box('Hood Rider runs', ARC.U.fmtNum((ARC.save.ride && ARC.save.ride.games) || 0)) +
      box('Longest ride', ARC.save.ride && ARC.save.ride.bestDist ? ARC.U.fmtNum(ARC.save.ride.bestDist) + ' m' : '—') +
      box('Peaches banked', ARC.U.fmtNum((ARC.save.ride && ARC.save.ride.peaches) || 0)) +
      `</div>`;
  }
  function panelAch(body, filter) {
    filter = filter || 'all';
    const list = ARC.achDefs.filter(a => filter === 'all' || a.game === filter);
    const got = list.filter(a => ARC.save.ach[a.id]).length;
    body.innerHTML = `<div class="pnl__tabs">` + [['all', 'All'], ['johns', '7 Johns, 1 Will'], ['kick', 'Final Kick'], ['hoops', 'Buzzer Beater'], ['ride', 'Hood Rider']].map(([k, l]) => `<button class="arc-btn" type="button" data-f="${k}" aria-pressed="${k === filter}">${l}</button>`).join('') +
      `</div><p style="margin:0 0 12px;color:var(--dim)">${got} of ${list.length} unlocked</p><div class="achs">` +
      list.map(a => {
        const on = !!ARC.save.ach[a.id], hide = a.secret && !on;
        return `<div class="ach ${on ? 'is-on' : ''}"><div class="ach__ico">${on ? '★' : hide ? '?' : '·'}</div><div><p class="ach__n">${esc(hide ? '???' : a.name)}</p><p class="ach__d">${esc(hide ? 'Secret achievement' : a.desc)}</p></div></div>`;
      }).join('') + `</div>`;
    body.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => panelAch(body, b.dataset.f)));
  }
  function panelSave(body) {
    const code = ARC.exportCode();
    body.innerHTML = `<p>Copy this code to move your high scores, achievements and settings to another device. (Final Kick ghost replays stay on this device.)</p>
      <textarea class="save-code" id="svOut" readonly aria-label="Your save code">${esc(code)}</textarea>
      <div class="btn-row"><button class="arc-btn arc-btn--hot" type="button" id="svCopy">Copy code</button></div>
      <h3>Load a code</h3>
      <textarea class="save-code" id="svIn" placeholder="Paste a save code here" aria-label="Paste a save code"></textarea>
      <div class="btn-row"><button class="arc-btn" type="button" id="svLoad">Load code</button><button class="arc-btn" type="button" id="svBack">Back to settings</button></div>
      <p class="msg" id="svMsg"></p>`;
    const msg = body.querySelector('#svMsg');
    body.querySelector('#svCopy').addEventListener('click', async () => {
      const ta = body.querySelector('#svOut');
      try { await navigator.clipboard.writeText(ta.value); msg.className = 'msg'; msg.textContent = 'Copied!'; }
      catch (e) { ta.select(); document.execCommand && document.execCommand('copy'); msg.className = 'msg'; msg.textContent = 'Selected. Press Ctrl+C to copy.'; }
    });
    body.querySelector('#svLoad').addEventListener('click', () => {
      const r = ARC.importCode(body.querySelector('#svIn').value);
      msg.className = 'msg' + (r.ok ? '' : ' is-bad'); msg.textContent = r.msg;
      if (r.ok) { syncSound(); syncCRT(); refreshPB(); ARC.audio.sfx('confirm'); body.querySelector('#svOut').value = ARC.exportCode(); }
      else ARC.audio.sfx('deny');
    });
    body.querySelector('#svBack').addEventListener('click', () => renderPanel('settings'));
  }

  function playIntro() {
    if (el.introOn || !ARC.playIntro) return;
    el.introOn = true;
    ARC.playIntro(el.arc, () => {
      el.introOn = false;
      if (S().soundOn && visible && !current) ARC.audio.music('hub', 0.6);
      if (visible && el.cabs[focusIdx]) el.cabs[focusIdx].focus({ preventScroll: true });
    });
  }
  function back() { if (onBack) onBack(); }

  ARC.hub = {
    open(rootEl, backCb) {
      root = rootEl; onBack = backCb;
      if (!el.arc) build();
      visible = true;
      syncSound(); syncCRT(); refreshPB();
      setFocus(focusIdx, false);
      document.addEventListener('keydown', onKey);
      cancelAnimationFrame(raf); raf = requestAnimationFrame(attractLoop);
      let seen = false;
      try { seen = sessionStorage.getItem('arcIntroSeen') === '1'; sessionStorage.setItem('arcIntroSeen', '1'); } catch (e) {}
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!seen && !calm && ARC.playIntro) playIntro();
      else {
        if (S().soundOn) { ARC.audio.ensure(); ARC.audio.music('hub', 0.6); }
        setTimeout(() => el.cabs[focusIdx].focus({ preventScroll: true }), 50);
      }
    },
    hide() {
      if (current) exitGame();
      if (!el.panel.hidden) closePanel();
      visible = false;
      document.removeEventListener('keydown', onKey);
      cancelAnimationFrame(raf);
      ARC.audio.music(null);
      ARC.persist(true);
    },
    openPanel, closePanel, exitGame
  };
})();
