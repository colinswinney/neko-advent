/* Neko's Advent — the bigger mini-games (days 11 to 25).
   Each game: (stage, cfg, done) => optional cleanup fn. Call done() once when she wins.
   Spoken lines live in each day's cfg.lines in days.js, so make-voice can record them.
   Every drag also works as tap-then-tap, and the games with steering also take arrow keys. */
(function () {
  'use strict';
  const A = window.Advent;
  if (!A || !A.addGame) return;
  const { el, $, pick, wait, restart } = A.kit;
  const { speak, sfx, tone, confetti } = A;

  // ---------------------------------------------------------------- helpers
  const line = (cfg, k, i) => { const v = (cfg.lines || {})[k]; return Array.isArray(v) ? (i == null ? pick(v) : v[Math.min(i, v.length - 1)]) : v; };
  const say = (cfg, k, i) => { const t = line(cfg, k, i); if (t) speak(t); return t; };
  const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const local = (e, node) => { const r = node.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; };
  const burstAt = (node, emojis, n = 30) => { const r = node.getBoundingClientRect(); confetti(n, emojis, r.left + r.width / 2, r.top + r.height / 2); };
  // a frame loop that stops when the game closes; fn gets seconds since the last frame
  function loop(fn) {
    let alive = true, last = performance.now();
    const f = (t) => { if (!alive) return; const dt = Math.min(0.05, (t - last) / 1000); last = t; fn(dt, t / 1000); requestAnimationFrame(f); };
    requestAnimationFrame(f);
    return () => { alive = false; };
  }
  function sweep(f1, f2, dur = 0.3, type = 'sine', vol = 0.12) {
    const c = A.actx(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const meow = () => { sweep(600, 900, 0.12, 'triangle', 0.1); setTimeout(() => sweep(900, 480, 0.3, 'triangle', 0.1), 110); };
  // move focus to the first control in box when the focused one went away or was disabled
  function refocus(box) {
    requestAnimationFrame(() => {
      const a = document.activeElement;
      if (a && a !== document.body && a.isConnected && !a.disabled && !a.hidden) return;
      const f = box.querySelector('button:not(:disabled):not([hidden]), [tabindex="0"]');
      if (f) f.focus({ preventScroll: true });
    });
  }
  function startButton(label, onGo) {
    const b = el('button', 'adv-btn adv-big gm-start', label);
    b.onclick = () => { const box = b.parentNode; A.actx(); b.remove(); onGo(); refocus(box); };
    return b;
  }
  // APG radio group: one tab stop, arrow keys move and pick
  function radioGroup(group) {
    const all = () => [...group.querySelectorAll('[role="radio"]')];
    const sync = () => all().forEach((b) => { b.tabIndex = b.getAttribute('aria-checked') === 'true' ? 0 : -1; });
    group.addEventListener('click', sync);
    group.addEventListener('keydown', (e) => {
      const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!k) return;
      e.preventDefault();
      const list = all(), n = list[(list.indexOf(document.activeElement) + k + list.length) % list.length];
      n.focus(); n.click();
    });
    sync();
  }
  // arrow keys while a game is open; returns a cleanup
  function keys(map) {
    const h = (e) => { const f = map[e.key]; if (f) { e.preventDefault(); f(); } };
    addEventListener('keydown', h);
    return () => removeEventListener('keydown', h);
  }
  // drag an item with a finger, or tap it and then tap where it goes.
  // onDrop(x, y) gets the screen point where the dragged copy was drawn.
  function draggable(item, { onPick, onDrop, ghost }) {
    item.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const sx = e.clientX, sy = e.clientY, lift = e.pointerType === 'touch' ? 48 : 0;
      let moved = false, g = null;
      const move = (ev) => {
        if (!moved && Math.hypot(ev.clientX - sx, ev.clientY - sy) < 10) return;
        if (!moved) { moved = true; g = el('div', 'gm-ghost'); g.append(ghost()); document.body.append(g); onPick && onPick(); }
        g.style.left = ev.clientX + 'px'; g.style.top = ev.clientY - lift + 'px';
      };
      const up = (ev) => {
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (!moved) { item.dispatchEvent(new CustomEvent('gm-tap')); return; }
        g.remove();
        onDrop(ev.clientX, ev.clientY - lift);
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    });
  }
  const hitAt = (x, y, sel) => document.elementsFromPoint(x, y).find((n) => n.matches && n.matches(sel));

  const GAMES = {
    // ------------------------------------------------------------ kitty hide-and-seek
    seek(stage, cfg, done) {
      const n = cfg.kitties.length, spots = cfg.spots;
      const hide = new Set(); while (hide.size < n) hide.add(Math.floor(Math.random() * spots.length));
      let found = 0, k = 0;
      const counter = el('div', 'adv-counter', `🐱 0 / ${n}`);
      const house = el('div', 'gm-house', '<div class="gm-roof"><span>🐾</span></div><div class="gm-rooms"></div>');
      const rooms = $('.gm-rooms', house);
      spots.forEach(([e, name], i) => {
        const kitty = hide.has(i) ? cfg.kitties[k++] : null;
        const b = el('button', 'gm-room', `<span class="gm-hid" aria-hidden="true">${kitty || '💨'}</span><span class="gm-furn" aria-hidden="true">${e}</span>`);
        b.setAttribute('aria-label', 'Look behind the ' + name);
        b.onclick = () => {
          if (b.classList.contains('peek')) return;
          b.classList.add('peek'); sfx.creak();
          if (kitty) {
            found++; b.classList.add('found'); b.setAttribute('aria-label', 'A kitty was behind the ' + name);
            setTimeout(() => { meow(); burstAt(b, [kitty, '💕'], 24); }, 200);
            say(cfg, 'found', found - 1);
            counter.textContent = `🐱 ${found} / ${n}`; restart(counter, 'bump');
            if (found === n) setTimeout(done, 1300);
          } else {
            say(cfg, 'empty');
            setTimeout(() => b.classList.remove('peek'), 1100);
          }
        };
        rooms.append(b);
      });
      stage.append(counter, house);
    },

    // ------------------------------------------------------------ hurdle race
    hurdle(stage, cfg, done) {
      const goal = cfg.goal || 8;
      let cleared = 0, y = 0, vy = 0, hurdles = [], flag = null, gapLeft = 0.4, over = false, stop = null;
      const counter = el('div', 'adv-counter', `🚧 0 / ${goal}`);
      const track = el('div', 'gm-track', `<div class="gm-runner"><span>${cfg.runner}</span></div>`);
      const runner = $('.gm-runner', track);
      const jumpBtn = el('button', 'adv-btn adv-big', '⬆️ Jump!');
      jumpBtn.hidden = true;
      const jump = () => { if (y === 0 && !over) { vy = 640; sweep(400, 800, 0.18, 'triangle', 0.1); } };
      track.addEventListener('pointerdown', (e) => { e.preventDefault(); jump(); });
      jumpBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); jump(); });
      jumpBtn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); jump(); } });
      const go = startButton('▶ Ready, set, go!', () => {
        jumpBtn.hidden = false; jumpBtn.focus(); track.classList.add('running');
        stop = loop((dt) => {
          const W = track.clientWidth, speed = W * 0.42, rx = W * 0.2;
          vy -= 1800 * dt; y = Math.max(0, y + vy * dt); if (y === 0) vy = Math.max(0, vy);
          runner.style.transform = `translateY(${-y}px)`;
          gapLeft -= dt;
          if (gapLeft <= 0 && cleared + hurdles.filter((h) => !h.done).length < goal && !over) {
            const h = { el: el('div', 'gm-hurdle'), x: W + 30 }; track.append(h.el); hurdles.push(h);
            gapLeft = 1.3 + Math.random() * 1.0;
          }
          for (const h of hurdles) {
            h.x -= speed * dt; h.el.style.left = h.x + 'px';
            if (!h.done && Math.abs(h.x - rx) < 26 && y < 42) {
              h.done = true; h.el.classList.add('down'); runner.classList.remove('oops'); void runner.offsetWidth; runner.classList.add('oops');
              sfx.nope(); say(cfg, 'oops');
            }
            if (!h.done && h.x < rx - 30) {
              h.done = true; cleared++; sfx.sparkle();
              counter.textContent = `🚧 ${cleared} / ${goal}`; restart(counter, 'bump');
              if (cleared >= goal) { flag = { el: el('div', 'gm-finish', '🏁'), x: W + 60 }; track.append(flag.el); }
            }
            if (h.x < -40) h.el.remove();
          }
          hurdles = hurdles.filter((h) => h.el.isConnected);
          if (flag && !over) {
            flag.x -= speed * dt; flag.el.style.left = flag.x + 'px';
            if (flag.x < rx) {
              over = true; track.classList.remove('running'); track.classList.add('won'); jumpBtn.hidden = true;
              runner.append(el('span', 'gm-medal', '🥇')); say(cfg, 'win'); sfx.chime();
              setTimeout(done, 1400);
            }
          }
        });
      });
      stage.append(counter, track, go, jumpBtn);
      return () => { stop && stop(); };
    },

    // ------------------------------------------------------------ snowball slingshot
    fling(stage, cfg, done) {
      const goal = cfg.goal || 6, G = 900, SPOTS = [[0.6, 0.3], [0.78, 0.55], [0.9, 0.25], [0.68, 0.7], [0.88, 0.75], [0.74, 0.18], [0.5, 0.55]];
      let hits = 0, ball = null, aim = null, targets = [], stop = null, over = false;
      const counter = el('div', 'adv-counter', `❄️ 0 / ${goal}`);
      const field = el('div', 'gm-fling', '<svg class="gm-band" aria-hidden="true"><line/></svg><div class="gm-dots"></div>');
      const band = $('line', field), dots = $('.gm-dots', field);
      for (let i = 0; i < 7; i++) dots.append(el('i'));
      const hint = el('div', 'adv-hint', `Pull back the snowball and let go! Hit the snowmen, not the ${cfg.friendName || 'penguin'}.`);
      stage.append(counter, field, hint);
      const L = () => ({ x: Math.max(70, field.clientWidth * 0.15), y: field.clientHeight - 70 });
      const sb = el('div', 'gm-snowball'); field.append(sb);
      const place = (x, y) => { sb.style.transform = `translate(${x - 22}px,${y - 22}px)`; };
      const reset = () => { ball = null; const l = L(); place(l.x, l.y); sb.hidden = false; };
      function addTarget(friend) {
        const free = SPOTS.filter((s) => !targets.some((t) => t.spot === s));
        const spot = pick(free), t = { spot, friend, el: el('button', 'gm-target-btn' + (friend ? ' friend' : ''), `<span>${friend ? cfg.friend : pick(cfg.targets)}</span>`) };
        t.el.setAttribute('aria-label', friend ? `Throw at the ${cfg.friendName || 'penguin'}` : 'Throw at the snowman');
        t.el.style.left = spot[0] * 100 + '%'; t.el.style.top = spot[1] * 100 + '%';
        t.el.onclick = () => { if (ball || aim || over) return; throwAt(t); };
        field.append(t.el); targets.push(t);
      }
      const center = (t) => ({ x: t.spot[0] * field.clientWidth, y: t.spot[1] * field.clientHeight });
      const FLY = 0.7;
      const arcTo = (t) => { const l = L(), c = center(t); return { vx: (c.x - l.x) / FLY, vy: (c.y - l.y - 0.5 * G * FLY * FLY) / FLY }; };
      const throwAt = (t) => { const v = arcTo(t); launch(v.vx, v.vy); ball.only = t; };
      // a rough pull toward a snowman is enough: the nearest one by direction locks on
      const lockOn = (a) => {
        if (Math.hypot(a.dx, a.dy) < 30) return null;
        const l = L(), ang = Math.atan2(-a.dy, a.dx);
        let best = null;
        for (const t of targets) { const c = center(t), d = Math.abs(Math.atan2(l.y - c.y, c.x - l.x) - ang); if (d < 0.6 && (!best || d < best.d)) best = { t, d }; }
        return best && best.t;
      };
      function launch(vx, vy) { const l = L(); ball = { x: l.x, y: l.y, vx, vy }; sweep(300, 120, 0.2, 'triangle', 0.12); }
      const pull = (p) => {
        const l = L(); let dx = l.x - p.x, dy = l.y - p.y; const d = Math.hypot(dx, dy), max = Math.min(110, l.x - 8);
        if (d > max) { dx *= max / d; dy *= max / d; }
        const a = { dx, dy, k: Math.sqrt(0.9 * field.clientWidth * G) / max };
        a.lock = lockOn(a);
        return a;
      };
      field.addEventListener('pointerdown', (e) => {
        if (ball || over || e.target.closest('.gm-target-btn')) return;
        const p = local(e, field), l = L();
        if (Math.hypot(p.x - l.x, p.y - l.y) > 90) return;
        e.preventDefault(); field.setPointerCapture(e.pointerId); aim = pull(p); field.classList.add('aiming');
      });
      field.addEventListener('pointermove', (e) => {
        if (!aim) return;
        aim = pull(local(e, field)); const l = L();
        place(l.x - aim.dx, l.y - aim.dy);
        band.setAttribute('x1', l.x); band.setAttribute('y1', l.y); band.setAttribute('x2', l.x - aim.dx); band.setAttribute('y2', l.y - aim.dy);
        targets.forEach((t) => t.el.classList.toggle('aim', t === aim.lock));
        const v = aim.lock ? arcTo(aim.lock) : { vx: aim.dx * aim.k, vy: aim.dy * aim.k }, step = aim.lock ? FLY / 8 : 0.07;
        [...dots.children].forEach((d, i) => {
          const t = (i + 1) * step;
          d.style.transform = `translate(${l.x + v.vx * t}px,${l.y + v.vy * t + 0.5 * G * t * t}px)`;
        });
      });
      const release = () => {
        if (!aim) return;
        const a = aim; aim = null; field.classList.remove('aiming'); targets.forEach((t) => t.el.classList.remove('aim'));
        if (Math.hypot(a.dx, a.dy) < 20) { reset(); return; }
        if (a.lock && targets.includes(a.lock)) throwAt(a.lock); else launch(a.dx * a.k, a.dy * a.k);
      };
      field.addEventListener('pointerup', release); field.addEventListener('pointercancel', release);
      requestAnimationFrame(() => { reset(); for (let i = 0; i < 3; i++) addTarget(); if (cfg.friend) addTarget(true); });
      stop = loop((dt) => {
        if (!ball) return;
        ball.vy += G * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; place(ball.x, ball.y);
        for (const t of targets) {
          const c = center(t);
          if ((!ball.only || ball.only === t) && Math.hypot(c.x - ball.x, c.y - ball.y) < 42) {
            if (t.friend) {
              restart(t.el, 'dodge'); sfx.nope(); say(cfg, 'friend');
              sb.hidden = true; ball = null; setTimeout(reset, 300);
              setTimeout(() => { const free = SPOTS.filter((s) => !targets.some((x) => x.spot === s)); t.spot = pick(free); t.el.style.left = t.spot[0] * 100 + '%'; t.el.style.top = t.spot[1] * 100 + '%'; }, 700);
              return;
            }
            t.el.classList.add('hit'); targets = targets.filter((x) => x !== t); sfx.thud(); burstAt(t.el, ['❄️'], 20);
            hits++; counter.textContent = `❄️ ${hits} / ${goal}`; restart(counter, 'bump');
            setTimeout(() => t.el.remove(), 600);
            if (hits >= goal) { over = true; sb.hidden = true; ball = null; setTimeout(done, 700); return; }
            say(cfg, 'hit'); setTimeout(addTarget, 800);
            sb.hidden = true; ball = null; setTimeout(reset, 300); return;
          }
        }
        if (ball.y > field.clientHeight - 20 || ball.x > field.clientWidth + 30 || ball.x < -30) { ball = null; sb.hidden = true; setTimeout(reset, 300); }
      });
      return () => stop();
    },

    // ------------------------------------------------------------ coloring page
    paint(stage, cfg, done) {
      const C = cfg.colors;
      let color = C[0][1], painted = new Set(), finished = false;
      const band = (R, r) => `M${200 - R},232 A${R},${R} 0 0 1 ${200 + R},232 L${200 + r},232 A${r},${r} 0 0 0 ${200 - r},232 Z`;
      const cloud = (x, y) => `M${x - 46},${y + 18} a20,20 0 0 1 14,-32 a28,28 0 0 1 50,-8 a22,22 0 0 1 32,22 a16,16 0 0 1 -4,18 Z`;
      const star = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r : R; return `${(cx + Math.cos(a) * rr).toFixed(1)},${(cy + Math.sin(a) * rr).toFixed(1)}`; }).join(' ');
      const R = [
        ['sky', 'the sky', '<rect x="0" y="0" width="400" height="300" rx="18"/>'],
        ['sun', 'the sun', '<circle cx="62" cy="58" r="30"/>'],
        ['star', 'the star', `<polygon points="${star(340, 52, 24, 10)}"/>`],
        ['hill1', 'the back hill', '<path d="M0,236 Q100,186 200,230 T400,222 V300 H0 Z"/>'],
        ...[0, 1, 2, 3, 4, 5].map((i) => ['band' + i, 'rainbow stripe ' + (i + 1), `<path d="${band(168 - i * 18, 150 - i * 18)}"/>`]),
        ['cloud1', 'the left cloud', `<path d="${cloud(70, 222)}"/>`],
        ['cloud2', 'the right cloud', `<path d="${cloud(332, 222)}"/>`],
        ['hill2', 'the front hill', '<path d="M0,268 Q120,228 250,270 T400,262 V300 H0 Z"/>'],
        ['heart', 'the heart', '<path d="M200,292 C170,272 160,256 172,246 C182,238 194,242 200,252 C206,242 218,238 228,246 C240,256 230,272 200,292 Z"/>'],
      ];
      const w = el('div', 'gm-paint');
      w.innerHTML = `<svg viewBox="0 0 400 300" class="gm-page" role="group" aria-label="Coloring page">${R.map(([id, name, shape]) => `<g class="gm-region" data-id="${id}" role="button" tabindex="0" aria-label="Paint ${name}">${shape}</g>`).join('')}
        <g class="gm-lines" aria-hidden="true">${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i * Math.PI) / 4; return `<line x1="${62 + Math.cos(a) * 36}" y1="${58 + Math.sin(a) * 36}" x2="${62 + Math.cos(a) * 48}" y2="${58 + Math.sin(a) * 48}"/>`; }).join('')}</g></svg>
        <div class="gm-palette" role="radiogroup" aria-label="Colors"></div>`;
      const pal = $('.gm-palette', w), finish = el('button', 'adv-btn gm-finish-btn', '✨ All done!');
      finish.hidden = true;
      C.forEach(([name, c], i) => {
        const b = el('button', 'gm-swatch' + (i ? '' : ' on')); b.style.background = c;
        b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i ? 'false' : 'true'); b.setAttribute('aria-label', name);
        b.onclick = () => { color = c; pal.querySelectorAll('.gm-swatch').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); sfx.pop(); };
        pal.append(b);
      });
      const win = () => { if (finished) return; finished = true; finish.hidden = true; w.classList.add('done'); say(cfg, 'done'); setTimeout(done, 1200); };
      const fill = (g) => {
        g.style.fill = color; restart(g, 'gm-splash'); sweep(700, 1100, 0.12, 'sine', 0.07);
        painted.add(g.dataset.id);
        if (painted.size >= 8) finish.hidden = finished;
        if (painted.size === R.length) win();
      };
      w.querySelectorAll('.gm-region').forEach((g) => {
        g.addEventListener('click', () => fill(g));
        g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fill(g); } });
      });
      finish.onclick = win;
      radioGroup(pal);
      stage.append(w, finish);
    },

    // ------------------------------------------------------------ sing it back (memory of notes)
    echo(stage, cfg, done) {
      const pads = cfg.pads, first = cfg.from || 2, last = cfg.to || 5;
      let seq = [], pos = 0, listening = false, alive = true;
      const w = el('div', 'gm-echo', `<div class="gm-mic">🎤</div><div class="gm-echo-msg" aria-live="polite">Listen, then sing it back!</div><div class="gm-pads"></div>`);
      const mic = $('.gm-mic', w), msg = $('.gm-echo-msg', w), grid = $('.gm-pads', w);
      const replay = el('button', 'adv-btn gm-replay', '🔁 Hear it again');
      replay.hidden = true;
      replay.onclick = () => { if (listening) play(); };
      const btns = pads.map((p, i) => {
        const b = el('button', 'gm-pad', p.e); b.style.setProperty('--c', p.c); b.setAttribute('aria-label', p.name);
        b.disabled = true;
        b.onclick = () => press(i);
        grid.append(b); return b;
      });
      const glow = async (i, ms = 460) => { btns[i].classList.add('lit'); tone(pads[i].f, ms / 1000, 'triangle', 0.14); await wait(ms); btns[i].classList.remove('lit'); };
      async function play() {
        listening = false; btns.forEach((b) => { b.disabled = true; }); replay.disabled = true;
        msg.textContent = 'Listen! 🎶'; say(cfg, 'listen'); mic.classList.add('sing');
        await wait(900);
        for (const i of seq) { if (!alive) return; await glow(i); await wait(160); }
        mic.classList.remove('sing');
        if (!alive) return;
        msg.textContent = 'Your turn! 🌟'; say(cfg, 'you');
        pos = 0; listening = true; btns.forEach((b) => { b.disabled = false; }); replay.hidden = false; replay.disabled = false; btns[0].focus();
      }
      async function press(i) {
        if (!listening) return;
        glow(i, 300);
        if (i !== seq[pos]) {
          listening = false; sfx.nope(); msg.textContent = "Let's listen again! 👂"; say(cfg, 'again');
          await wait(1400); if (alive) play(); return;
        }
        pos++;
        if (pos === seq.length) {
          listening = false; await wait(350); sfx.sparkle(); burstAt(mic, ['🎵', '⭐'], 24);
          if (seq.length >= last) { msg.textContent = 'Superstar singing! ✨'; replay.hidden = true; return setTimeout(done, 900); }
          msg.textContent = line(cfg, 'good'); say(cfg, 'good');
          seq.push(Math.floor(Math.random() * pads.length));
          await wait(1500); if (alive) play();
        }
      }
      const go = startButton('▶ Start singing!', () => {
        seq = Array.from({ length: first }, () => Math.floor(Math.random() * pads.length));
        play();
      });
      stage.append(w, go, replay);
      return () => { alive = false; };
    },

    // ------------------------------------------------------------ decorate the tree
    decorate(stage, cfg, done) {
      const goal = cfg.goal || 8;
      let placed = 0, selected = null, starTime = false, finished = false;
      const w = el('div', 'gm-deco', `<div class="gm-xtree" role="img" aria-label="Christmas tree"><div class="tier t3"></div><div class="tier t2"></div><div class="tier t1"></div><div class="trunk"></div><div class="gm-hung"></div></div>`);
      const tree = $('.gm-xtree', w), hung = $('.gm-hung', w);
      const counter = el('div', 'adv-counter', `🎄 0 / ${goal}`);
      const tray = el('div', 'gm-tray', '');
      const hint = el('div', 'adv-hint', 'Drag an ornament onto the tree, or tap one and then tap the tree.');
      const putAt = (e, x, y) => {
        const r = tree.getBoundingClientRect(), o = el('span', 'gm-orn', e);
        o.style.left = ((x - r.left) / r.width) * 100 + '%'; o.style.top = ((y - r.top) / r.height) * 100 + '%';
        hung.append(o); sfx.pop(); tone(1200 + Math.random() * 600, 0.15, 'sine', 0.06);
      };
      const place = (e, x, y) => {
        if (finished) return false;
        if (e === '⭐') {
          if (!starTime) return false;
          const s = el('span', 'gm-orn gm-topstar', '⭐'); hung.append(s); finished = true; tray.innerHTML = '';
          tree.classList.add('lit'); sfx.chime(); say(cfg, 'done'); burstAt(tree, ['✨', '⭐'], 60);
          setTimeout(done, 1500); return true;
        }
        if (!hitAt(x, y, '.gm-xtree .tier')) {
          const r = tree.getBoundingClientRect();
          if (x < r.left - 30 || x > r.right + 30 || y < r.top || y > r.bottom) return false;
          const cx = r.left + r.width / 2;
          while (Math.abs(x - cx) > 4 && !hitAt(x, y, '.gm-xtree .tier')) x += Math.sign(cx - x) * 4;
          if (!hitAt(x, y, '.gm-xtree .tier')) return false;
        }
        putAt(e, x, y); placed++;
        counter.textContent = `🎄 ${Math.min(placed, goal)} / ${goal}`; restart(counter, 'bump');
        if (placed === goal) { starTime = true; addItem('⭐', true); say(cfg, 'star'); hint.textContent = 'Now put the star on top!'; }
        return true;
      };
      function addItem(e, star) {
        const b = el('button', 'gm-tray-item' + (star ? ' star' : ''), e);
        b.setAttribute('aria-label', star ? 'The star' : 'Ornament ' + e);
        draggable(b, { ghost: () => el('span', 'gm-orn', e), onDrop: (x, y) => { if (!place(e, x, y)) sfx.nope(); } });
        b.addEventListener('gm-tap', () => { selected = e; tray.querySelectorAll('.gm-tray-item').forEach((x) => x.classList.toggle('on', x === b)); sfx.pop(); });
        b.addEventListener('keydown', (ev) => {
          if (ev.key !== 'Enter' && ev.key !== ' ') return;
          ev.preventDefault();
          const r = tree.getBoundingClientRect();
          place(e, r.left + r.width * (0.3 + Math.random() * 0.4), r.top + r.height * (0.35 + Math.random() * 0.4));
        });
        tray.append(b);
      }
      cfg.ornaments.forEach((e) => addItem(e));
      tree.addEventListener('click', (ev) => { if (selected && !place(selected, ev.clientX, ev.clientY) && selected !== '⭐') sfx.nope(); });
      stage.append(counter, w, tray, hint);
    },

    // ------------------------------------------------------------ penguin fish slide
    slide(stage, cfg, done) {
      const goal = cfg.goal || 10;
      let fish = 0, x = 0.5, tx = 0.5, items = [], next = 0, over = false, stop = null, unkey = null;
      const counter = el('div', 'adv-counter', `🐟 0 / ${goal}`);
      const field = el('div', 'gm-slope', `<div class="gm-peng">${cfg.hero}</div>`);
      const peng = $('.gm-peng', field);
      const pad = el('div', 'gm-steer', '<button class="adv-btn" aria-label="Slide left">◀</button><button class="adv-btn" aria-label="Slide right">▶</button>');
      const [lb, rb] = pad.querySelectorAll('button');
      const nudge = (d) => { tx = Math.min(0.92, Math.max(0.08, tx + d)); };
      lb.onclick = () => nudge(-0.15); rb.onclick = () => nudge(0.15);
      const follow = (e) => { tx = Math.min(0.92, Math.max(0.08, local(e, field).x / field.clientWidth)); };
      field.addEventListener('pointerdown', (e) => { e.preventDefault(); field.setPointerCapture(e.pointerId); follow(e); });
      field.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType !== 'mouse') follow(e); });
      const go = startButton('▶ Wheee, go!', () => {
        field.classList.add('going');
        unkey = keys({ ArrowLeft: () => nudge(-0.12), ArrowRight: () => nudge(0.12) });
        stop = loop((dt, now) => {
          const W = field.clientWidth, H = field.clientHeight, py = H * 0.2;
          const old = x; x += (tx - x) * Math.min(1, dt * 9);
          peng.style.left = x * 100 + '%'; peng.style.setProperty('--tilt', ((x - old) / Math.max(dt, 0.001)) * 40 + 'deg');
          if (!next) next = now + 0.5;
          if (now >= next && !over) {
            const rock = Math.random() < 0.3, it = { el: el('span', 'gm-item', rock ? '🪨' : '🐟'), x: 0.08 + Math.random() * 0.84, y: H + 30, rock };
            field.append(it.el); items.push(it); next = now + 0.55 + Math.random() * 0.4;
          }
          for (const it of items) {
            it.y -= H * 0.5 * dt; it.el.style.transform = `translate(${it.x * W - 22}px,${it.y - 22}px)`;
            if (!over && !it.got && Math.abs(it.x * W - x * W) < 40 && Math.abs(it.y - py) < 34) {
              it.got = true; it.el.classList.add('got');
              if (it.rock) { peng.classList.remove('bump'); void peng.offsetWidth; peng.classList.add('bump'); sfx.nope(); say(cfg, 'bump'); }
              else {
                fish++; sfx.pop(); counter.textContent = `🐟 ${fish} / ${goal}`; restart(counter, 'bump');
                if (fish % 4 === 0 && fish < goal) say(cfg, 'fish');
                if (fish >= goal) { over = true; field.classList.remove('going'); setTimeout(done, 700); }
              }
              setTimeout(() => it.el.remove(), 350);
            }
            if (it.y < -40) it.el.remove();
          }
          items = items.filter((i) => i.el.isConnected);
        });
      });
      stage.append(counter, field, pad, go);
      return () => { stop && stop(); unkey && unkey(); };
    },

    // ------------------------------------------------------------ dot-to-dot snowflake
    dots(stage, cfg, done) {
      const N = 12, pts = Array.from({ length: N }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 6, r = i % 2 ? 46 : 96; return [Math.cos(a) * r, Math.sin(a) * r]; });
      let next = 0, finished = false;
      const w = el('div', 'gm-dotsgame');
      w.innerHTML = `<svg viewBox="-115 -115 230 230" class="gm-dotsvg">
        <polygon class="gm-flake-fill" points="${pts.map((p) => p.join(',')).join(' ')}"/>
        <g class="gm-spokes">${pts.filter((_, i) => i % 2 === 0).map(([x, y]) => `<line x1="0" y1="0" x2="${x * 0.8}" y2="${y * 0.8}"/>`).join('')}<circle r="14"/></g>
        <g class="gm-drawn"></g>
        ${pts.map(([x, y], i) => `<g class="gm-dot" data-i="${i}" role="button" tabindex="${i ? -1 : 0}" aria-label="Dot ${i + 1}"><circle cx="${x}" cy="${y}" r="13"/><text x="${x}" y="${y + 5}">${i + 1}</text></g>`).join('')}
      </svg>`;
      const drawn = $('.gm-drawn', w), dots = [...w.querySelectorAll('.gm-dot')];
      const seg = (a, b) => { const l = document.createElementNS('http://www.w3.org/2000/svg', 'line'); l.setAttribute('x1', pts[a][0]); l.setAttribute('y1', pts[a][1]); l.setAttribute('x2', pts[b][0]); l.setAttribute('y2', pts[b][1]); drawn.append(l); };
      dots[0].classList.add('next');
      const tap = (i) => {
        if (finished) return;
        if (i !== next) { if (dots[next]) { dots[next].classList.remove('hint'); void dots[next].getBBox(); restart(dots[next], 'hint'); } return; }
        dots[i].classList.remove('next'); dots[i].classList.add('done');
        if (i > 0) seg(i - 1, i);
        tone(523 * Math.pow(2, i / 12), 0.18, 'sine', 0.1); say(cfg, 'count', i);
        next++;
        if (next < N) { dots[next].classList.add('next'); dots[next].setAttribute('tabindex', 0); dots[next].focus({ preventScroll: true }); return; }
        finished = true; seg(N - 1, 0);
        setTimeout(() => { w.classList.add('done'); sfx.chime(); say(cfg, 'done'); burstAt(w, ['❄️', '✨'], 50); }, 500);
        setTimeout(done, 1800);
      };
      dots.forEach((d, i) => {
        d.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(i); });
        d.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(i); } });
      });
      const svg = $('svg', w);
      svg.addEventListener('pointermove', (e) => {
        if (!e.buttons && e.pointerType === 'mouse') return;
        const d = document.elementFromPoint(e.clientX, e.clientY)?.closest('.gm-dot');
        if (d && +d.dataset.i === next) tap(next);
      });
      stage.append(w);
    },

    // ------------------------------------------------------------ jigsaw puzzle
    puzzle(stage, cfg, done) {
      const C = 3, R = 2, PW = 160;
      const cv = document.createElement('canvas'); cv.width = C * PW; cv.height = R * PW;
      const x = cv.getContext('2d');
      const g = x.createLinearGradient(0, 0, 0, cv.height); g.addColorStop(0, '#ffd6ec'); g.addColorStop(1, '#c9b6ff');
      x.fillStyle = g; x.fillRect(0, 0, cv.width, cv.height);
      x.fillStyle = '#fff6c9'; x.beginPath(); x.arc(420, 60, 34, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#ff9fcf'; x.fillRect(0, cv.height - 46, cv.width, 46);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      for (const [e, px, py, s] of cfg.art) { x.font = `${s}px serif`; x.fillText(e, px, py); }
      const url = cv.toDataURL();
      let left = C * R, sel = null;
      const w = el('div', 'gm-puzzle');
      w.innerHTML = `<div class="gm-board" style="--img:url(${url})"></div><div class="gm-pieces"></div>`;
      const board = $('.gm-board', w), tray = $('.gm-pieces', w);
      const slots = [];
      for (let i = 0; i < C * R; i++) { const s = el('div', 'gm-slot'); s.dataset.i = i; board.append(s); slots.push(s); }
      const fit = (p, s) => {
        if (+p.dataset.i !== +s.dataset.i || s.firstChild) { sfx.nope(); restart(p, 'gm-wiggle'); return false; }
        s.append(p); p.classList.add('placed'); p.disabled = true; sel = null; sfx.pop(); tone(880, 0.15, 'sine', 0.08); refocus(tray);
        left--;
        if (left === 0) { board.classList.add('done'); say(cfg, 'done'); sfx.chime(); burstAt(board, ['🎠', '✨'], 50); setTimeout(done, 1500); }
        else if (left % 2 === 0) say(cfg, 'place');
        return true;
      };
      shuffle([...Array(C * R).keys()]).forEach((i) => {
        const p = el('button', 'gm-piece'); p.dataset.i = i;
        p.style.backgroundImage = `url(${url})`;
        p.style.backgroundPosition = `${(i % C) * 50}% ${Math.floor(i / C) * 100}%`;
        p.setAttribute('aria-label', 'Puzzle piece ' + (i + 1));
        draggable(p, {
          ghost: () => { const gh = p.cloneNode(); gh.style.width = p.offsetWidth + 'px'; gh.style.height = p.offsetHeight + 'px'; return gh; },
          onPick: () => { p.style.opacity = 0.3; },
          onDrop: (cx, cy) => { p.style.opacity = ''; const s = hitAt(cx, cy, '.gm-slot'); if (!s) { sfx.nope(); return; } fit(p, s); },
        });
        p.addEventListener('gm-tap', () => { sel = p; tray.querySelectorAll('.gm-piece').forEach((q) => q.classList.toggle('on', q === p)); sfx.pop(); });
        p.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fit(p, slots[i]); } });
        tray.append(p);
      });
      slots.forEach((s) => s.addEventListener('click', () => { if (sel) fit(sel, s); }));
      stage.append(w);
    },

    // ------------------------------------------------------------ reindeer peekaboo
    peek(stage, cfg, done) {
      const goal = cfg.goal || 12;
      let score = 0, over = false, stop = null, next = 0;
      const counter = el('div', 'adv-counter', `${cfg.hero} 0 / ${goal}`);
      const field = el('div', 'gm-meadow');
      const holes = Array.from({ length: 9 }, () => {
        const b = el('button', 'gm-hole', '<span class="gm-critter" aria-hidden="true"></span><span class="gm-mound" aria-hidden="true"></span>');
        b.setAttribute('aria-label', 'Snow hole');
        const h = { b, c: $('.gm-critter', b), up: false, until: 0, gold: false };
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); boop(h); });
        b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); boop(h); } });
        field.append(b);
        return h;
      });
      const show = (h, now) => {
        h.up = true; h.gold = Math.random() < 0.15; h.c.textContent = cfg.hero;
        h.b.classList.toggle('gold', h.gold); h.b.classList.add('up');
        h.until = now + Math.max(1.1, 1.8 - score * 0.05);
        h.b.setAttribute('aria-label', h.gold ? 'Sparkly reindeer! Tap it!' : 'Reindeer! Tap it!');
        sweep(500, 900, 0.1, 'sine', 0.05);
      };
      const hide = (h) => { h.up = false; h.b.classList.remove('up', 'gold'); h.b.setAttribute('aria-label', 'Snow hole'); };
      function boop(h) {
        if (over || !stop) return;
        if (!h.up) { sweep(260, 180, 0.08, 'sine', 0.05); return; }
        const gold = h.gold;
        score = Math.min(goal, score + (gold ? 2 : 1));
        h.c.textContent = '💫'; hide(h);
        tone(gold ? 1320 : 880, 0.15, 'triangle', 0.12); if (gold) sfx.sparkle();
        burstAt(h.b, gold ? ['✨', '⭐'] : ['❄️'], gold ? 24 : 10);
        counter.textContent = `${cfg.hero} ${score} / ${goal}`; restart(counter, 'bump');
        if (score >= goal) { over = true; holes.forEach(hide); say(cfg, 'done'); sfx.chime(); setTimeout(done, 1400); return; }
        if (gold) say(cfg, 'gold'); else if (score % 3 === 0) say(cfg, 'boop');
      }
      const go = startButton('▶ Play peekaboo!', () => {
        stop = loop((dt, now) => {
          if (over) return;
          for (const h of holes) if (h.up && now > h.until) hide(h);
          if (!next) next = now + 0.4;
          if (now >= next) {
            const free = holes.filter((h) => !h.up);
            if (holes.length - free.length < 3) show(pick(free), now);
            next = now + Math.max(0.5, 1.0 - score * 0.03) + Math.random() * 0.4;
          }
        });
      });
      stage.append(counter, field, go);
      return () => { stop && stop(); };
    },

    // ------------------------------------------------------------ spot the difference
    spot(stage, cfg, done) {
      const items = cfg.items, diffs = items.map((_, i) => i).filter((i) => items[i].alt !== undefined), total = diffs.length;
      const found = new Set();
      let finished = false;
      const counter = el('div', 'adv-counter', `🔍 0 / ${total}`);
      const w = el('div', 'gm-spot');
      const scenes = [false, true].map((right) => {
        const s = el('div', 'gm-scene' + (right ? ' right' : ''));
        s.setAttribute('role', 'group'); s.setAttribute('aria-label', right ? 'Second picture. Find what is different.' : 'First picture');
        items.forEach((it, i) => {
          const e = right && it.alt !== undefined ? it.alt : it.e;
          const t = el(right ? 'button' : 'span', 'gm-thing', e);
          t.dataset.i = i; t.style.left = it.x + '%'; t.style.top = it.y + '%'; t.style.fontSize = `${it.s}cqi`;
          if (right) t.setAttribute('aria-label', e ? 'The ' + (it.alt && it.alt !== it.e ? it.altName || it.name : it.name) : 'An empty spot');
          else t.setAttribute('aria-hidden', 'true');
          s.append(t);
        });
        s.addEventListener('click', (ev) => {
          if (finished) return;
          const b = ev.target.closest('.gm-thing');
          if (ev.detail === 0 && b) return check(+b.dataset.i, s);
          const p = local(ev, s), fx = (p.x / p.w) * 100, fy = (p.y / p.h) * 100, ratio = p.h / p.w;
          let best = null;
          for (const i of diffs) { if (found.has(i)) continue; const d = Math.hypot(items[i].x - fx, (items[i].y - fy) * ratio); if (d < 13 && (!best || d < best.d)) best = { i, d }; }
          if (best) mark(best.i); else miss(s, fx, fy);
        });
        w.append(s);
        return s;
      });
      const ring = (s, i, cls) => { const r = el('span', cls); r.style.left = items[i].x + '%'; r.style.top = items[i].y + '%'; s.append(r); return r; };
      function miss(s, fx, fy) { sfx.nope(); const m = el('span', 'gm-miss', '✖'); m.style.left = fx + '%'; m.style.top = fy + '%'; m.setAttribute('aria-hidden', 'true'); s.append(m); setTimeout(() => m.remove(), 700); }
      function check(i, s) { if (diffs.includes(i) && !found.has(i)) mark(i); else if (!found.has(i)) miss(s, items[i].x, items[i].y); }
      function mark(i) {
        found.add(i);
        scenes.forEach((s) => ring(s, i, 'gm-ring'));
        const b = scenes[1].querySelector(`[data-i="${i}"]`); b.setAttribute('aria-label', b.getAttribute('aria-label') + ', found!');
        sfx.sparkle(); burstAt(scenes[1], ['✨'], 12);
        counter.textContent = `🔍 ${found.size} / ${total}`; restart(counter, 'bump');
        if (found.size === total) { finished = true; help.hidden = true; say(cfg, 'done'); sfx.chime(); setTimeout(done, 1600); }
        else say(cfg, 'found', found.size - 1);
      }
      const help = el('button', 'adv-btn adv-quiet gm-help', '💡 Help me');
      help.onclick = () => {
        const i = diffs.find((k) => !found.has(k)); if (i == null) return;
        const r = ring(scenes[1], i, 'gm-ring hint'); say(cfg, 'hint'); setTimeout(() => r.remove(), 1800);
      };
      stage.append(counter, w, help);
    },

    // ------------------------------------------------------------ bake cookies
    bake(stage, cfg, done) {
      const ING = cfg.ingredients, CUTS = cfg.cookies || 6, TURNS = 3;
      let alive = true;
      const steps = el('div', 'gm-steps', '<i></i>'.repeat(5));
      const prompt = el('div', 'gm-prompt'); prompt.setAttribute('aria-live', 'polite');
      const area = el('div', 'gm-kitchen');
      stage.append(steps, prompt, area);
      const setStep = (k, key) => {
        [...steps.children].forEach((d, i) => d.classList.toggle('on', i <= k));
        prompt.textContent = line(cfg, key); say(cfg, key); area.innerHTML = '';
        refocus(area);
      };
      const bowl = (pile) => el('div', 'gm-bowlwrap', `<div class="gm-swirl"><i></i></div><div class="gm-pile">${pile}</div><div class="gm-bowl"></div><span class="gm-spoon" aria-hidden="true">🥄</span>`);

      function addStep() {
        setStep(0, 'add');
        const wrap = bowl(''), pile = $('.gm-pile', wrap), tray = el('div', 'gm-tray gm-pantry');
        let added = 0;
        const put = (b, i) => {
          if (b.disabled) return;
          b.disabled = true; b.classList.add('used'); refocus(tray);
          const s = el('span', '', ING[i].e); s.style.left = 18 + added * 15 + '%'; pile.append(s);
          sfx.pop(); restart(wrap, 'bump'); say(cfg, 'names', i);
          if (++added === ING.length) setTimeout(() => alive && stirStep(), 1100);
        };
        ING.forEach((it, i) => {
          const b = el('button', 'gm-tray-item', it.e); b.setAttribute('aria-label', 'Add the ' + it.name.toLowerCase());
          draggable(b, { ghost: () => el('span', 'gm-orn', it.e), onDrop: (x, y) => { if (hitAt(x, y, '.gm-bowlwrap')) put(b, i); else sfx.nope(); } });
          b.addEventListener('gm-tap', () => put(b, i));
          b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); put(b, i); } });
          tray.append(b);
        });
        area.append(wrap, tray);
      }

      function stirStep() {
        setStep(1, 'stir');
        const wrap = bowl(ING.map((it, i) => `<span style="left:${18 + i * 15}%">${it.e}</span>`).join(''));
        const swirl = $('.gm-swirl', wrap), pile = $('.gm-pile', wrap), spoon = $('.gm-spoon', wrap);
        const meter = el('div', 'gm-meter', '<i></i>'), fill = $('i', meter);
        meter.setAttribute('role', 'progressbar'); meter.setAttribute('aria-label', 'Stirring'); meter.setAttribute('aria-valuemin', 0); meter.setAttribute('aria-valuemax', 100);
        const btn = el('button', 'adv-btn', '🥄 Stir');
        let total = 0, angle = 0, last = null, sound = 0, finished = false;
        const GOAL = TURNS * Math.PI * 2;
        const advance = (d) => {
          if (finished) return;
          total += d; angle += d; sound += d;
          const k = Math.min(1, total / GOAL);
          swirl.style.opacity = k; $('i', swirl).style.transform = `rotate(${angle}rad)`; pile.style.opacity = 1 - k;
          spoon.style.left = 50 + Math.cos(angle) * 26 + '%'; spoon.style.top = 34 + Math.sin(angle) * 9 + '%';
          fill.style.width = k * 100 + '%'; meter.setAttribute('aria-valuenow', Math.round(k * 100));
          if (sound > 1) { sound = 0; sweep(300, 500, 0.12, 'sine', 0.04); }
          if (k >= 1) { finished = true; sfx.sparkle(); setTimeout(() => alive && cutStep(), 900); }
        };
        const center = () => { const r = wrap.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height * 0.4 }; };
        const ang = (e) => { const c = center(); return Math.atan2(e.clientY - c.y, e.clientX - c.x); };
        wrap.addEventListener('pointerdown', (e) => { e.preventDefault(); wrap.setPointerCapture(e.pointerId); last = ang(e); });
        wrap.addEventListener('pointermove', (e) => {
          if (last === null) return;
          const a = ang(e); let d = a - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last = a;
          advance(Math.abs(d));
        });
        const lift = () => { last = null; };
        wrap.addEventListener('pointerup', lift); wrap.addEventListener('pointercancel', lift);
        btn.onclick = () => advance(Math.PI / 2);
        area.append(wrap, meter, btn);
        advance(0);
      }

      function cutStep() {
        setStep(2, 'cut');
        const dough = el('button', 'gm-dough'); dough.setAttribute('aria-label', 'Cut out a cookie');
        const spots = [];
        dough.addEventListener('click', (e) => {
          if (spots.length >= CUTS) return;
          let x, y;
          if (e.detail === 0) {
            for (let k = 0; k < 40; k++) { x = 14 + Math.random() * 72; y = 20 + Math.random() * 60; if (spots.every((s) => Math.hypot(s.x - x, (s.y - y) * 0.66) > 18)) break; }
          } else { const p = local(e, dough); x = (p.x / p.w) * 100; y = (p.y / p.h) * 100; }
          x = Math.min(88, Math.max(12, x)); y = Math.min(82, Math.max(18, y));
          if (spots.some((s) => Math.hypot(s.x - x, (s.y - y) * 0.66) < 15)) { sfx.nope(); return; }
          spots.push({ x, y });
          const c = el('span', 'gm-cut', '🍪'); c.style.left = x + '%'; c.style.top = y + '%'; c.setAttribute('aria-hidden', 'true'); dough.append(c);
          sfx.thud(); dough.setAttribute('aria-label', `Cut out a cookie. ${spots.length} of ${CUTS} cut.`);
          if (spots.length === CUTS) setTimeout(() => alive && bakeStep(), 900);
        });
        area.append(dough);
      }

      function bakeStep() {
        setStep(3, 'bake');
        const oven = el('button', 'gm-oven', `<span class="gm-knobs" aria-hidden="true"><i></i><i></i><i></i></span><span class="gm-window" aria-hidden="true">${'<b>🍪</b>'.repeat(CUTS)}</span><span class="gm-timer" aria-hidden="true"><i></i></span>`);
        oven.setAttribute('aria-label', 'Oven. Tap to bake the cookies.');
        oven.onclick = async () => {
          if (oven.classList.contains('baking')) return;
          oven.classList.add('baking'); oven.setAttribute('aria-label', 'Baking…'); sweep(200, 260, 2.8, 'sawtooth', 0.015);
          await wait(3000); if (!alive) return;
          oven.classList.add('ready'); sfx.chime(); say(cfg, 'ding');
          await wait(1800); if (alive) sprinkleStep();
        };
        area.append(oven);
      }

      function sprinkleStep() {
        setStep(4, 'sprinkle');
        const C = cfg.sprinkles;
        let color = null, finished = false;
        const pal = el('div', 'gm-palette'); pal.setAttribute('role', 'radiogroup'); pal.setAttribute('aria-label', 'Sprinkle colors');
        C.forEach(([name, c], i) => {
          const b = el('button', 'gm-swatch' + (i ? '' : ' on')); b.style.background = c;
          b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i ? 'false' : 'true'); b.setAttribute('aria-label', name);
          b.onclick = () => { color = i ? c : null; pal.querySelectorAll('.gm-swatch').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); }); sfx.pop(); };
          pal.append(b);
        });
        const plate = el('div', 'gm-plate'), rainbow = C.slice(1).map((x) => x[1]);
        const cookies = Array.from({ length: CUTS }, (_, i) => {
          const b = el('button', 'gm-cookie', '<span aria-hidden="true">🍪</span>'); b.setAttribute('aria-label', `Sprinkle cookie ${i + 1}`);
          b.onclick = () => {
            if (finished) return;
            for (let k = 0; k < 6; k++) {
              const a = Math.random() * Math.PI * 2, r = Math.random() * 28, d = el('i', 'gm-sprinkle');
              d.style.left = 50 + Math.cos(a) * r + '%'; d.style.top = 50 + Math.sin(a) * r + '%';
              d.style.background = color || pick(rainbow); d.style.transform = `rotate(${Math.random() * 180}deg)`; b.append(d);
            }
            tone(1500 + Math.random() * 800, 0.08, 'sine', 0.06);
            if (!b.classList.contains('done')) { b.classList.add('done'); b.setAttribute('aria-label', `Cookie ${i + 1}, sprinkled. Tap for more sprinkles.`); }
            if (cookies.every((x) => x.classList.contains('done'))) {
              finished = true; plate.append(el('span', 'gm-milk', '🥛')); say(cfg, 'done'); sfx.chime(); burstAt(plate, ['🍪', '✨'], 40);
              setTimeout(done, 1800);
            }
          };
          plate.append(b);
          return b;
        });
        radioGroup(pal);
        area.append(plate, pal);
      }

      stage.append(startButton('▶ Let\'s bake!', () => addStep()));
      return () => { alive = false; };
    },

    // ------------------------------------------------------------ santa's sleigh delivery
    sleigh(stage, cfg, done) {
      const goal = cfg.goal || 6, G = 700;
      let n = 0, houses = [], gift = null, gap = 0.3, over = false, stop = null;
      const counter = el('div', 'adv-counter', `🎁 0 / ${goal}`);
      const sky = el('div', 'gm-night', `<div class="gm-sleigh">🛷<span>🦌</span></div><div class="gm-guide"></div>`);
      const dropBtn = el('button', 'adv-btn adv-big', '🎁 Drop!');
      dropBtn.hidden = true;
      const chimneyY = () => sky.clientHeight - 118;
      const drop = () => {
        if (gift || over) return;
        const W = sky.clientWidth, sx = W * 0.26, e = el('span', 'gm-gift', '🎁');
        sky.append(e); gift = { el: e, x: sx, y: 70, vx: 0, vy: 0 };
        // helping hand: steer gently toward a chimney that will be close by when it lands
        const t = Math.sqrt((2 * (chimneyY() - 70)) / G), speed = W * 0.22;
        const near = houses.filter((h) => !h.got).map((h) => ({ h, at: h.x + 64 - speed * t })).sort((a, b) => Math.abs(a.at - sx) - Math.abs(b.at - sx))[0];
        if (near && Math.abs(near.at - sx) < 90) gift.vx = (near.at - sx) / t;
        sweep(900, 400, 0.3, 'sine', 0.08);
      };
      sky.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });
      dropBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); drop(); });
      dropBtn.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); drop(); } });
      const go = startButton('▶ Fly, Santa, fly!', () => {
        dropBtn.hidden = false; dropBtn.focus(); sky.classList.add('flying');
        stop = loop((dt) => {
          const W = sky.clientWidth, H = sky.clientHeight, speed = W * 0.22;
          gap -= dt;
          if (gap <= 0 && !over) {
            const h = { el: el('div', 'gm-house2', '<i class="roof"></i><i class="chim"></i><i class="win"></i><i class="win r"></i>'), x: W + 10 };
            h.el.style.setProperty('--hue', Math.floor(Math.random() * 360)); sky.append(h.el); houses.push(h);
            gap = 1.7 + Math.random() * 0.9;
          }
          for (const h of houses) { h.x -= speed * dt; h.el.style.transform = `translateX(${h.x}px)`; if (h.x < -110) h.el.remove(); }
          houses = houses.filter((h) => h.el.isConnected);
          if (gift) {
            gift.vy += G * dt; gift.x += gift.vx * dt; gift.y += gift.vy * dt;
            gift.el.style.transform = `translate(${gift.x - 18}px,${gift.y - 18}px)`;
            if (!gift.checked && gift.y >= chimneyY()) {
              gift.checked = true;
              const h = houses.find((k) => !k.got && Math.abs(k.x + 64 - gift.x) < 34);
              if (h) {
                h.got = true; h.el.classList.add('got'); gift.el.remove(); gift = null; sfx.sparkle(); burstAt(h.el, ['✨', '⭐'], 20);
                n++; counter.textContent = `🎁 ${n} / ${goal}`; restart(counter, 'bump');
                if (n >= goal) { over = true; dropBtn.hidden = true; sky.classList.add('home'); say(cfg, 'done'); setTimeout(done, 1600); }
                else say(cfg, 'good');
              }
            }
            if (gift && gift.y > H - 24) { gift.el.classList.add('miss'); const g2 = gift.el; gift = null; setTimeout(() => g2.remove(), 800); say(cfg, 'miss'); }
          }
        });
      });
      stage.append(counter, sky, go, dropBtn);
      return () => { stop && stop(); };
    },

    // ------------------------------------------------------------ scratch to unwrap
    unwrap(stage, cfg, done) {
      const items = cfg.items, papers = cfg.papers;
      let i = 0, busy = false;
      const counter = el('div', 'adv-counter', '');
      const w = el('div', 'gm-present', '<div class="gm-surprise"></div><canvas></canvas>');
      const surprise = $('.gm-surprise', w), cv = $('canvas', w), ctx = cv.getContext('2d');
      const tear = el('button', 'adv-btn', '✋ Rip the paper!');
      const hint = el('div', 'adv-hint', 'Rub the wrapping paper with your finger!');
      const S = 300;
      function wrap() {
        const dpr = window.devicePixelRatio || 1; cv.width = cv.height = S * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const [a, b] = papers[i % papers.length];
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = a; ctx.fillRect(0, 0, S, S);
        ctx.fillStyle = b;
        for (let k = -S; k < S * 2; k += 40) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + 18, 0); ctx.lineTo(k + 18 - S, S); ctx.lineTo(k - S, S); ctx.fill(); }
        ctx.fillStyle = '#ffd34d'; ctx.fillRect(S / 2 - 18, 0, 36, S); ctx.fillRect(0, S / 2 - 18, S, 36);
        ctx.font = '84px serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('🎀', S / 2, S / 2 - 4);
        surprise.textContent = items[i].e; w.classList.remove('open');
        counter.textContent = `🎁 ${i + 1} / ${items.length}`; busy = false;
      }
      let last = null, rubs = 0;
      const rub = (x, y) => {
        ctx.globalCompositeOperation = 'destination-out'; ctx.lineCap = 'round'; ctx.lineWidth = 64;
        ctx.beginPath(); ctx.moveTo(last ? last.x : x, last ? last.y : y); ctx.lineTo(x, y); ctx.stroke();
        last = { x, y };
        if (++rubs % 6 === 0) { tone(2000 + Math.random() * 2000, 0.04, 'square', 0.02); check(); }
      };
      function cleared() {
        const d = ctx.getImageData(0, 0, cv.width, cv.height).data, step = 16 * 4;
        let clear = 0, all = 0;
        for (let k = 3; k < d.length; k += step * 4) { all++; if (d[k] < 40) clear++; }
        return clear / all;
      }
      function check() {
        if (busy || cleared() < 0.5) return;
        busy = true; w.classList.add('open'); sfx.chime(); speak(items[i].say); burstAt(w, [items[i].e, '✨'], 50);
        setTimeout(() => { i++; if (i < items.length) wrap(); else done(); }, 2200);
      }
      const pos = (e) => { const p = local(e, cv); return { x: (p.x / p.w) * S, y: (p.y / p.h) * S }; };
      cv.addEventListener('pointerdown', (e) => { if (busy) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); last = null; const p = pos(e); rub(p.x, p.y); });
      cv.addEventListener('pointermove', (e) => { if (busy || !(e.buttons || e.pointerType !== 'mouse')) return; const p = pos(e); rub(p.x, p.y); });
      cv.addEventListener('pointerup', () => { last = null; check(); });
      tear.onclick = () => {
        if (busy) return;
        for (let k = 0; k < 5; k++) { last = null; const y = Math.random() * S; rub(0, y); rub(S, y + (Math.random() - 0.5) * 80); }
        last = null; sfx.thud(); check();
      };
      stage.append(counter, w, tear, hint);
      wrap();
    },
  };

  for (const [k, f] of Object.entries(GAMES)) A.addGame(k, f);
})();
