/* Practice section — drills with instant feedback, saved personal bests */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  /* ---------- Verb bank (inf | English | affirmative tú | usted subjunctive | rule tag) ---------- */
  const VERB_ROWS = `hablar|speak|habla|hable|reg
comer|eat|come|coma|reg
escribir|write|escribe|escriba|reg
estudiar|study|estudia|estudie|reg
correr|run|corre|corra|reg
abrir|open|abre|abra|reg
leer|read|lee|lea|reg
bailar|dance|baila|baile|reg
beber|drink|bebe|beba|reg
limpiar|clean|limpia|limpie|reg
escuchar|listen|escucha|escuche|reg
mirar|look|mira|mire|reg
cerrar|close|cierra|cierre|stem:e → ie
dormir|sleep|duerme|duerma|stem:o → ue
pedir|ask for|pide|pida|stem:e → i
volver|come back|vuelve|vuelva|stem:o → ue
pensar|think|piensa|piense|stem:e → ie
repetir|repeat|repite|repita|stem:e → i
servir|serve|sirve|sirva|stem:e → i
contar|count|cuenta|cuente|stem:o → ue
decir|say|di|diga|irr
hacer|do|haz|haga|irr
ir|go|ve|vaya|irr-dishes
poner|put|pon|ponga|irr
salir|leave|sal|salga|irr
ser|be|sé|sea|irr-dishes
tener|have|ten|tenga|irr
venir|come|ven|venga|irr
dar|give|da|dé|dishes
estar|be|está|esté|dishes
saber|know|sabe|sepa|dishes
traer|bring|trae|traiga|yo:traigo
conocer|meet|conoce|conozca|yo:conozco
oír|hear|oye|oiga|yo:oigo
ver|see|ve|vea|yo:veo
tocar|touch|toca|toque|car
buscar|look for|busca|busque|car
sacar|take out|saca|saque|car
practicar|practice|practica|practique|car
llegar|arrive|llega|llegue|gar
pagar|pay|paga|pague|gar
apagar|turn off|apaga|apague|gar
jugar|play|juega|juegue|gar
empezar|begin|empieza|empiece|zar
cruzar|cross|cruza|cruce|zar
almorzar|eat lunch|almuerza|almuerce|zar`;
  const VERBS = VERB_ROWS.split('\n').map(r => { const [inf, en, tu, sub, tag] = r.split('|'); return { inf, en, tu, sub, tag }; });

  const FORMS = [
    { key: 'tu+', label: 'tú · affirmative' },
    { key: 'tu-', label: 'tú · negative' },
    { key: 'ud+', label: 'usted · affirmative' },
    { key: 'ud-', label: 'usted · negative' },
    { key: 'uds+', label: 'ustedes · affirmative' },
    { key: 'uds-', label: 'ustedes · negative' }
  ];
  function tuNeg(v) { return v.sub === 'dé' ? 'des' : v.sub + 's'; }
  function plural(v) { return v.sub === 'dé' ? 'den' : v.sub + 'n'; }
  function formOf(v, key) {
    switch (key) {
      case 'tu+': return v.tu;
      case 'tu-': return 'no ' + tuNeg(v);
      case 'ud+': return v.sub;
      case 'ud-': return 'no ' + v.sub;
      case 'uds+': return plural(v);
      case 'uds-': return 'no ' + plural(v);
    }
  }
  function ruleFor(v, key) {
    const neg = key.endsWith('-');
    const tag = v.tag;
    if (key === 'tu+') {
      if (tag.startsWith('irr')) return `${v.tu} is one of the 8 irregular affirmative tú commands (Vin Diesel Has Ten Very Powerful Sports Sedans).`;
      if (tag.startsWith('stem')) return `Affirmative tú = the él/ella present form, stem change included (${tag.split(':')[1]}).`;
      return `Affirmative tú = the él/ella present form: ${v.tu}.`;
    }
    const who = key.startsWith('uds') ? 'Ustedes' : key.startsWith('ud') ? 'Usted' : 'Negative tú';
    const base = key === 'tu-' ? 'Negative tú = no + present subjunctive' : `${who} commands use the present subjunctive${neg ? ' after no' : ''}${key.startsWith('uds') ? ' + -n' : ''}`;
    if (tag === 'car') return `${base}. -car verbs change c → qu to keep the hard sound (${v.sub}).`;
    if (tag === 'gar') return `${base}. -gar verbs change g → gu before e (${v.sub}).`;
    if (tag === 'zar') return `${base}. -zar verbs change z → c before e (${v.sub}).`;
    if (tag === 'dishes' || tag === 'irr-dishes') return `${base}. ${v.inf} has an irregular subjunctive stem (DISHES verbs): ${v.sub}.`;
    if (tag === 'irr') return `${base}. Start from the yo form (${yoOf(v)}), drop -o, add the opposite ending.`;
    if (tag.startsWith('yo:')) return `${base}. Start from the irregular yo form (${tag.slice(3)}), drop -o, add the opposite ending.`;
    if (tag.startsWith('stem')) return `${base}. The stem change (${tag.split(':')[1]}) carries over from the yo form.`;
    return `${base}: yo form → drop -o → ${/ar$/.test(v.inf) ? '-e' : '-a'} ending.`;
  }
  function yoOf(v) { return ({ decir: 'digo', hacer: 'hago', poner: 'pongo', salir: 'salgo', tener: 'tengo', venir: 'vengo' })[v.inf] || v.inf; }

  /* ---------- Pronoun placement bank ---------- */
  const PRONOUN = [
    ['Compra el pan.', 'el pan → lo', ['cómpralo'], 'Affirmative: attach lo and add an accent, since the stress is now 3rd from the end.'],
    ['No compres el pan.', 'el pan → lo', ['no lo compres'], 'Negative: the pronoun goes between no and the verb.'],
    ['Haz la tarea.', 'la tarea → la', ['hazla'], 'Attach la to haz. Only two syllables, so no accent.'],
    ['No hagas la tarea ahora.', 'la tarea → la', ['no la hagas ahora'], 'Negative: no + pronoun + verb.'],
    ['Pon los platos en la mesa.', 'los platos → los', ['ponlos en la mesa'], 'Attach los to pon. Two syllables, no accent.'],
    ['Lea el libro.', 'el libro → lo (usted)', ['léalo'], 'Formal affirmative: attach and accent to keep the stress on le-.'],
    ['Abran las ventanas.', 'las ventanas → las', ['ábranlas'], 'Ustedes affirmative: attach las and accent the á.'],
    ['No abran las ventanas.', 'las ventanas → las', ['no las abran'], 'Negative: pronoun before the verb.'],
    ['Da el regalo a María.', 'el regalo → lo, a María → le', ['dáselo'], 'Le becomes se before lo. Three syllables, so accent the dá.'],
    ['No le des el regalo a María.', 'el regalo → lo, a María → le', ['no se lo des'], 'Le → se before lo, and both go in front of the negative verb.'],
    ['Traiga la cuenta.', 'la cuenta → la (usted)', ['tráigala'], 'Attach la; the stress (trái-) is now 3rd from the end.'],
    ['Lávate las manos.', 'las manos → las', ['lávatelas'], 'Reflexive first, then direct object: te + las.'],
    ['Ponte la chaqueta.', 'la chaqueta → la', ['póntela'], 'Ponte + la = three syllables, so pón- takes an accent.'],
    ['No te pongas la chaqueta.', 'la chaqueta → la', ['no te la pongas'], 'Negative: reflexive + direct object before the verb.'],
    ['Explíqueme el problema.', 'el problema → lo (usted)', ['explíquemelo'], 'Indirect (me) before direct (lo), attached; the accent stays.'],
    ['Diga la respuesta.', 'la respuesta → la (usted)', ['dígala'], 'Attach la and accent the í of di-.'],
    ['No digas mentiras.', 'mentiras → las', ['no las digas'], 'Negative: no + las + digas.'],
    ['Busquen sus libros.', 'sus libros → los', ['búsquenlos'], 'Attach los and accent the ú.'],
    ['Cierra la puerta.', 'la puerta → la', ['ciérrala'], 'Attach la; accent the é in cié-.'],
    ['No cierres la puerta.', 'la puerta → la', ['no la cierres'], 'Negative: pronoun in front.'],
    ['Mándame las fotos.', 'las fotos → las', ['mándamelas'], 'Indirect (me) then direct (las), all attached.'],
    ['Prepare la cena.', 'la cena → la (usted)', ['prepárela'], 'Attach la; the stress (-pá-) needs an accent now.'],
    ['No toques mi teléfono.', 'mi teléfono → lo', ['no lo toques'], 'Negative: no + lo + toques.'],
    ['Lava los platos.', 'los platos → los', ['lávalos'], 'Attach los and accent the first á.'],
    ['Escuchen la canción.', 'la canción → la', ['escúchenla'], 'Attach la; accent the ú to keep the stress.'],
    ['Cómprame los zapatos.', 'los zapatos → los', ['cómpramelos'], 'Me before los, attached, accent on ó.'],
    ['Dile la verdad a tu mamá.', 'la verdad → la, a tu mamá → le', ['dísela'], 'Le → se before la; di + se + la = dísela.'],
    ['No le digan el secreto.', 'el secreto → lo, le → se', ['no se lo digan'], 'Negative ustedes: se lo before the verb.'],
    ['Siéntese en la silla.', 'make it negative', ['no se siente en la silla'], 'Negative: se moves in front and the accent disappears.'],
    ['No te levantes.', 'make it affirmative', ['levántate'], 'Affirmative: attach te and add an accent: levántate.']
  ];

  /* ---------- Situation bank ---------- */
  const SITUATIONS = [
    ['Tell your little brother not to touch your phone.', ['no toques mi teléfono', 'no toques mi celular', 'no toques mi móvil'], 'Little brother = tú. Negative tú: no + subjunctive, and tocar → toques.'],
    ['Ask your teacher to repeat that.', ['repita', 'repítalo', 'repita eso'], 'Teacher = usted. Usted commands use the subjunctive: repita.'],
    ['Tell your friend to come here.', ['ven aquí', 'ven acá', 'ven'], 'Friend = tú. Venir → ven, one of the 8 irregulars.'],
    ['Tell your dog to sit.', ['siéntate'], 'A pet gets tú. Sentarse → siéntate (attach te, add accent).'],
    ['Tell a group of classmates to open their books.', ['abran sus libros', 'abran los libros'], 'A group = ustedes: subjunctive + n.'],
    ['Tell your grandmother, formally, to sit down.', ['siéntese'], 'Usted reflexive: siente + se, with an accent.'],
    ['Tell your friend not to be late.', ['no llegues tarde'], 'Llegar → no llegues (g → gu before e).'],
    ['Tell your sister to do her homework.', ['haz la tarea', 'haz tu tarea'], 'Hacer → haz, one of the 8 irregular tú commands.'],
    ['Tell the bus driver to wait.', ['espere', 'espere usted'], 'Driver = usted: esperar → espere.'],
    ['Tell your friends not to run in the hallway.', ['no corran en el pasillo', 'no corran por el pasillo'], 'Ustedes negative: no + corran.'],
    ['Tell your friend to tell you the truth.', ['dime la verdad'], 'Di + me. Only two syllables, so no accent.'],
    ['Tell a stranger not to worry.', ['no se preocupe'], 'Stranger = usted. Negative: se goes before the verb.'],
    ['Tell your little brother to go to bed.', ['ve a la cama', 'acuéstate', 'vete a la cama', 've a dormir', 'vete a dormir'], 'Ir → ve (irregular tú), or acostarse → acuéstate.'],
    ['Tell your friend to be nice.', ['sé amable', 'sé simpático', 'sé simpática', 'sé bueno', 'sé buena', 'sé amable conmigo'], 'Ser → sé (with an accent, so it isn’t the pronoun se).'],
    ['Tell your class to stand up.', ['levántense', 'pónganse de pie'], 'Class = ustedes. Levanten + se, with an accent.'],
    ['Tell your friend to put on a jacket.', ['ponte una chaqueta', 'ponte la chaqueta', 'ponte un abrigo', 'ponte la chamarra'], 'Ponerse → ponte. Two syllables, no accent.'],
    ['Tell the waiter to bring the check.', ['traiga la cuenta', 'tráiganos la cuenta', 'tráigame la cuenta'], 'Waiter = usted: traer → traiga (from traigo).'],
    ['Tell your friend not to say it.', ['no lo digas'], 'Negative tú: no + lo + digas.'],
    ['Tell your brother to leave the room.', ['sal del cuarto', 'sal de la habitación', 'sal del cuarto ahora', 'sal de mi cuarto'], 'Salir → sal, one of the 8 irregulars.'],
    ['Ask your teacher not to give a test today.', ['no dé un examen hoy', 'no nos dé un examen hoy', 'no dé una prueba hoy', 'no nos dé una prueba hoy'], 'Usted negative of dar: no dé (keep the accent).'],
    ['Tell your friend not to go to the party.', ['no vayas a la fiesta'], 'Ir has an irregular subjunctive: no vayas.'],
    ['Say “Let’s eat!” to your friends.', ['comamos', 'vamos a comer'], 'Nosotros command: the nosotros subjunctive, comamos.'],
    ['Ask your mom to buy you the shirt (la camisa).', ['cómpramela', 'cómprame la camisa'], 'Tú + me + la: cómpramela, with an accent.'],
    ['Tell a group of tourists to be careful.', ['tengan cuidado'], 'Ustedes: tener → tengan.'],
    ['Tell your friend to call you later.', ['llámame más tarde', 'llámame luego', 'llámame después'], 'Llama + me: three syllables, so it needs an accent.'],
    ['Tell your friend to be patient.', ['ten paciencia'], 'Tener → ten, one of the 8 irregulars.'],
    ['Ask the doctor to explain it to you (it = lo).', ['explíquemelo'], 'Usted + me + lo, all attached, with an accent.'],
    ['Tell your cat not to sleep on the bed.', ['no duermas en la cama', 'no duermas en mi cama'], 'Dormir keeps its o → ue change: no duermas.'],
    ['Tell your friend not to start without you.', ['no empieces sin mí'], 'Empezar: e → ie stem change and z → c: no empieces.'],
    ['Tell the students not to touch the paintings.', ['no toquen los cuadros', 'no toquen las pinturas'], 'Ustedes negative: no toquen (c → qu).'],
    ['Tell your friend to wake up.', ['despiértate'], 'Despertarse → despierta + te, with an accent.'],
    ['Tell your little sister not to play in the street.', ['no juegues en la calle'], 'Jugar: u → ue and g → gu: no juegues.'],
    ['Tell your friend to listen to you.', ['escúchame'], 'Escucha + me: accent on the ú.'],
    ['Tell your coach, formally, to look.', ['mire'], 'Usted: mirar → mire.'],
    ['Tell your friends to be quiet.', ['cállense', 'estén callados', 'estén calladas'], 'Ustedes: callarse → cállense.']
  ];

  /* ---------- Speed round: every irregular form ---------- */
  const IRR_INFS = ['decir', 'hacer', 'ir', 'poner', 'salir', 'ser', 'tener', 'venir', 'dar', 'estar', 'saber'];
  const SPEED_FORMS = ['tu+', 'tu-', 'ud+', 'ud-'];

  /* ---------- Helpers ---------- */
  const stripMarks = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
  function norm(s) {
    return s.toLowerCase().normalize('NFC')
      .replace(/por favor/g, ' ')
      .replace(/[¡!¿?.,;:"“”'’()]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function display(s) { return cap(s) + (/[.!?]$/.test(s) ? '' : '.'); }

  /* ---------- Build item pools ---------- */
  function buildPool(mode) {
    if (mode === 'drill') {
      const items = [];
      VERBS.forEach(v => FORMS.forEach(f => items.push({
        kicker: 'Conjugation drill',
        prompt: `${v.inf} <span class="muted">(${v.en})</span>`,
        sub: f.label,
        answers: [formOf(v, f.key)],
        show: formOf(v, f.key),
        rule: ruleFor(v, f.key)
      })));
      return shuffle(items);
    }
    if (mode === 'pronoun') {
      return shuffle(PRONOUN.map(([s, hint, ans, rule]) => ({ kicker: 'Rewrite with pronouns', prompt: s, sub: hint, answers: ans, show: display(ans[0]), rule })));
    }
    if (mode === 'situation') {
      return shuffle(SITUATIONS.map(([s, ans, rule]) => ({ kicker: 'Situation', prompt: s, sub: 'Write the command in Spanish.', answers: ans, show: display(ans[0]), rule })));
    }
    const items = [];
    IRR_INFS.forEach(inf => { const v = VERBS.find(x => x.inf === inf); SPEED_FORMS.forEach(k => items.push({ kicker: 'Speed round', prompt: v.inf, sub: FORMS.find(f => f.key === k).label, answers: [formOf(v, k)], show: formOf(v, k), rule: ruleFor(v, k) })); });
    return shuffle(items);
  }

  /* ---------- State + persistence ---------- */
  const KEY = 's2cmd_practice_v1';
  let saved = { best: {}, lenient: false };
  try { saved = Object.assign(saved, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} };

  const el = {
    tabs: $$('.practice__modes button'), score: $('#pScore'), streak: $('#pStreak'), best: $('#pBest'),
    timerWrap: $('#pTimerWrap'), timer: $('#pTimer'), lenient: $('#pLenient'),
    kicker: $('#pKicker'), prompt: $('#pPrompt'), sub: $('#pSub'), form: $('#pForm'), input: $('#pInput'),
    submit: $('#pSubmit'), fb: $('#pFeedback'), speedStart: $('#pSpeedStart'), speedGo: $('#pSpeedGo')
  };
  const st = { mode: 'drill', pool: [], idx: 0, item: null, score: 0, streak: 0, answered: false, timeLeft: 0, timerId: 0, running: false };

  el.lenient.checked = !!saved.lenient;
  el.lenient.addEventListener('change', () => { saved.lenient = el.lenient.checked; persist(); });

  function bump(node, val) { node.textContent = val; node.classList.remove('bump'); void node.offsetWidth; node.classList.add('bump'); }
  function updateBar() {
    el.score.textContent = st.score;
    el.streak.textContent = st.streak;
    el.best.textContent = saved.best[st.mode] || 0;
  }

  function setMode(mode) {
    st.mode = mode;
    el.tabs.forEach(t => t.setAttribute('aria-selected', String(t.dataset.mode === mode)));
    clearInterval(st.timerId);
    st.running = false;
    st.score = 0; st.streak = 0;
    st.pool = buildPool(mode); st.idx = 0;
    el.timerWrap.hidden = mode !== 'speed';
    el.fb.innerHTML = '';
    updateBar();
    if (mode === 'speed') {
      el.timer.textContent = '60';
      el.speedStart.hidden = false;
      el.speedStart.querySelector('p').textContent = 'Sixty seconds. Every irregular form: tú and usted, affirmative and negative. How many can you get?';
      el.speedGo.textContent = 'Start the clock';
      nextItem(true);
    } else {
      el.speedStart.hidden = true;
      nextItem();
    }
  }

  function nextItem(silent) {
    if (st.idx >= st.pool.length) { st.pool = buildPool(st.mode); st.idx = 0; }
    st.item = st.pool[st.idx++];
    st.answered = false;
    el.kicker.textContent = st.item.kicker;
    el.prompt.innerHTML = st.item.prompt;
    el.sub.textContent = st.item.sub;
    el.input.value = '';
    el.input.readOnly = false;
    el.input.className = 'practice__input';
    el.submit.textContent = 'Check';
    if (st.mode !== 'speed') el.fb.innerHTML = '';
    if (!silent && isInView()) el.input.focus({ preventScroll: true });
  }
  function isInView() { const r = el.form.getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }

  function check() {
    const raw = el.input.value;
    if (!raw.trim()) { el.input.focus(); return; }
    const given = norm(raw);
    const exact = st.item.answers.some(a => norm(a) === given);
    const loose = !exact && saved.lenient && st.item.answers.some(a => stripMarks(norm(a)) === stripMarks(given));
    const ok = exact || loose;
    st.answered = true;
    if (ok) {
      st.score++; st.streak++;
      bump(el.score, st.score); bump(el.streak, st.streak);
      if (st.mode !== 'speed' && st.streak > (saved.best[st.mode] || 0)) { saved.best[st.mode] = st.streak; persist(); bump(el.best, st.streak); }
    } else {
      st.streak = 0; el.streak.textContent = 0;
    }
    el.input.className = 'practice__input ' + (ok ? 'is-good' : 'is-bad');
    if (st.mode === 'speed') {
      // In the speed round, flash and move straight on
      el.fb.innerHTML = '<div class="fb ' + (ok ? 'fb--good' : 'fb--bad') + '"><p class="fb__head">' + (ok ? '¡Sí!' : 'Not quite: ') + (ok ? '' : '<b>' + escapeHTML(st.item.show) + '</b>') + '</p></div>';
      setTimeout(() => { if (st.running) nextItem(); }, ok ? 120 : 650);
      return;
    }
    el.input.readOnly = true;
    el.submit.textContent = 'Next';
    const head = ok ? (loose ? 'Correct, but watch the accents:' : '¡Correcto!') : 'Not quite. The answer is:';
    el.fb.innerHTML = '<div class="fb ' + (ok ? 'fb--good' : 'fb--bad') + '"><p class="fb__head">' + head + '</p>' +
      (ok && !loose ? '' : '<p class="fb__ans">' + escapeHTML(display(st.item.show)) + '</p>') +
      '<p class="fb__rule">' + escapeHTML(st.item.rule) + '</p></div>';
  }
  function escapeHTML(s) { return s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  el.form.addEventListener('submit', e => {
    e.preventDefault();
    if (st.mode === 'speed' && !st.running) return;
    if (st.answered) nextItem(); else check();
  });
  el.tabs.forEach(t => t.addEventListener('click', () => setMode(t.dataset.mode)));
  // Arrow-key navigation between tabs
  document.querySelector('.practice__modes').addEventListener('keydown', e => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = el.tabs.findIndex(t => t.getAttribute('aria-selected') === 'true');
    const n = el.tabs[(i + (e.key === 'ArrowRight' ? 1 : el.tabs.length - 1)) % el.tabs.length];
    n.focus(); setMode(n.dataset.mode);
  });

  // Accent keyboard inserts at the caret without stealing focus
  $$('.accents button').forEach(b => {
    b.addEventListener('mousedown', e => e.preventDefault());
    b.addEventListener('click', () => {
      const i = el.input;
      if (i.readOnly) return;
      const s = i.selectionStart ?? i.value.length, en = i.selectionEnd ?? i.value.length;
      i.value = i.value.slice(0, s) + b.textContent + i.value.slice(en);
      i.focus();
      i.setSelectionRange(s + 1, s + 1);
    });
  });

  // Speed round timer
  el.speedGo.addEventListener('click', () => {
    st.score = 0; st.streak = 0; updateBar();
    st.pool = buildPool('speed'); st.idx = 0;
    el.speedStart.hidden = true;
    el.fb.innerHTML = '';
    st.running = true;
    st.timeLeft = 60;
    el.timer.textContent = '60';
    nextItem();
    el.input.focus({ preventScroll: true });
    const end = performance.now() + 60000;
    clearInterval(st.timerId);
    st.timerId = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      if (String(left) !== el.timer.textContent) el.timer.textContent = left;
      if (left <= 0) finishSpeed();
    }, 200);
  });
  function finishSpeed() {
    clearInterval(st.timerId);
    st.running = false;
    const prev = saved.best.speed || 0;
    const isBest = st.score > prev;
    if (isBest) { saved.best.speed = st.score; persist(); }
    updateBar();
    el.speedStart.hidden = false;
    el.speedStart.querySelector('p').innerHTML = '<span class="speed-result">' + st.score + '</span><br>' + (isBest ? 'New personal best!' : 'Personal best: ' + prev) + ' Can you beat it?';
    el.speedGo.textContent = 'Go again';
  }

  setMode('drill');
})();
