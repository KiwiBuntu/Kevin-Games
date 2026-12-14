// Tidy Up: the room is a mess! The shelf shows what to find; dig through the piles and put
// the right things away. Tap one to send it to the shelf, or drag it there. Tapping
// something else tucks it under the pile so the things below show. Tap boxes to tip them out.
(() => {
  const $ = s => document.querySelector(s);
  const canvas = $('#room');
  const ctx = canvas.getContext('2d');
  const INK = '#2b2d42';
  const FONT = '"Fredoka", "Comic Sans MS", system-ui, sans-serif';
  const EMOJI = '"Noto Color Emoji", "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
  const NUMBERS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
  const HINT_AFTER = 15; // seconds without putting anything away

  let saved = { level: 1 };
  try { saved = { ...saved, ...JSON.parse(localStorage.getItem('kg-tidy')) }; } catch (e) {}
  const save = () => { try { localStorage.setItem('kg-tidy', JSON.stringify(saved)); } catch (e) {} };

  // ---------- state
  let level = saved.level;
  let room = null;
  let jobs = [];
  let things = [];     // drawing order = stacking order; the last one is on top
  let current = 0;     // which job the shelf is asking for
  let won = false;
  let time = 0;
  let quiet = 0;       // seconds since the last thing went away
  let hint = null;     // { t, thing }
  let grab = null;     // the finger: { t, x, y, dx, dy, moved }
  let poofs = [];      // { x, y, t } little clouds
  let cover = 1;
  const vw = { w: 0, h: 0, dpr: 1, size: 60, floor: { x: 0, y: 0, w: 1, h: 1 }, shelf: { x: 0, y: 0, w: 1, h: 1 }, cubbies: [] };
  let bg = null;

  // ---------- emoji pictures, drawn once and kept
  const sprites = new Map();
  function sprite(e, size, withMask) {
    const px = Math.max(8, Math.round(size * vw.dpr / 4) * 4);
    const key = `${e}|${px}|${withMask ? 1 : 0}`;
    let s = sprites.get(key);
    if (s) return s;
    const pad = Math.ceil(px * 0.2);
    const n = px + pad * 2;
    const c = document.createElement('canvas');
    c.width = c.height = n;
    const g = c.getContext('2d', { willReadFrequently: withMask });
    g.font = `${Math.round(px * 0.82)}px ${EMOJI}`;
    g.textAlign = 'center';
    g.textBaseline = 'alphabetic';
    const m = g.measureText(e);
    const up = m.actualBoundingBoxAscent || px * 0.7, down = m.actualBoundingBoxDescent || px * 0.1;
    const by = n / 2 + (up - down) / 2;
    let mask = null;
    if (withMask) {
      g.fillText(e, n / 2, by);
      const d = g.getImageData(0, 0, n, n).data;
      mask = new Uint8Array(n * n);
      for (let i = 0; i < n * n; i++) mask[i] = d[i * 4 + 3] > 70 ? 1 : 0;
      g.clearRect(0, 0, n, n);
    }
    g.shadowColor = 'rgba(40, 30, 20, 0.4)';
    g.shadowBlur = px * 0.05;
    g.shadowOffsetY = px * 0.04;
    g.fillText(e, n / 2, by);
    s = { c, n, px, mask, css: n / vw.dpr };
    sprites.set(key, s);
    return s;
  }

  // ---------- a new level
  function startLevel(n) {
    Guard.round(`L${n}`);
    Win.hide();
    level = Math.max(1, n);
    saved.level = level;
    save();
    const m = Mess.make(level);
    room = m.room;
    jobs = m.jobs;
    cover = m.cover;
    things = m.things.map(t => ({ ...t, state: t.hidden ? 'inside' : 'floor', tw: null, wob: 0 }));
    // boxes keep their own things, not copies
    things.forEach(t => { if (t.box) t.inside = t.inside.map(i => things[m.things.indexOf(i)]); });
    current = 0;
    won = false;
    quiet = 0;
    hint = null;
    grab = null;
    poofs = [];
    $('#level').textContent = level;
    layout(true);
    showJob();
  }

  // ---------- sizes and places
  function layout(fresh) {
    const r = canvas.getBoundingClientRect();
    const old = { ...vw.floor };
    vw.dpr = Math.min(2.5, window.devicePixelRatio || 1);
    vw.w = r.width; vw.h = r.height;
    canvas.width = Math.round(vw.w * vw.dpr);
    canvas.height = Math.round(vw.h * vw.dpr);
    ctx.setTransform(vw.dpr, 0, 0, vw.dpr, 0, 0);

    // the bookcase across the top: pick the number of rows that gives the biggest cubbies
    const K = jobs.length;
    const shelfH = Math.round(vw.h * (vw.w > vw.h ? 0.3 : 0.27));
    const bw = Math.min(vw.w - 16, Math.max(320, K * 170));
    const sx = (vw.w - bw) / 2, sy = 6;
    const pad = 8;
    let best = null;
    for (let rows = 1; rows <= 3; rows++) {
      const cols = Math.ceil(K / rows);
      const cw = (bw - pad * (cols + 1)) / cols, ch = (shelfH - sy - pad * (rows + 1)) / rows;
      const score = Math.min(cw / 1.6, ch);
      if (!best || score > best.score) best = { rows, cols, cw, ch, score };
    }
    vw.shelf = { x: sx, y: sy, w: bw, h: shelfH - sy };
    vw.cubbies = jobs.map((j, k) => {
      const row = Math.floor(k / best.cols), inRow = Math.min(best.cols, K - row * best.cols), col = k % best.cols;
      const rowW = inRow * best.cw + (inRow - 1) * pad;
      const x = sx + (bw - rowW) / 2 + col * (best.cw + pad);
      const y = sy + pad + row * (best.ch + pad);
      return { x, y, w: best.cw, h: best.ch, ...slots(j.need, best.cw, best.ch) };
    });

    vw.floor = { x: 0, y: shelfH + 14, w: vw.w, h: vw.h - shelfH - 14 };
    const N = things.length;
    vw.size = Math.max(40, Math.min(100, vw.w / 6.5, Math.sqrt(vw.floor.w * vw.floor.h * cover / Math.max(1, N) / 1.15)));
    const F = vw.floor, inset = vw.size * 0.45;
    if (fresh) {
      // things start as 0..1 across the floor
      things.forEach(t => {
        t.x = F.x + inset + t.x * (F.w - inset * 2);
        t.y = F.y + inset + t.y * (F.h - inset * 2);
      });
    } else if (old.w > 1) {
      things.forEach(t => {
        if (t.state === 'shelf') return;
        t.x = F.x + (t.x - old.x) / old.w * F.w;
        t.y = F.y + (t.y - old.y) / old.h * F.h;
      });
    }
    sprites.clear();
    bg = null;
  }

  // where each thing sits inside a cubby
  function slots(need, w, h) {
    let best = null;
    const top = Math.min(34, h * 0.3); // room for the "2 / 6" label
    for (let cols = 1; cols <= need; cols++) {
      const rows = Math.ceil(need / cols);
      const s = Math.min((w - 10) / cols, (h - top - 6) / rows);
      if (!best || s > best.s) best = { cols, rows, s };
    }
    const list = [];
    for (let k = 0; k < need; k++) {
      const row = Math.floor(k / best.cols), col = k % best.cols;
      const inRow = Math.min(best.cols, need - row * best.cols);
      list.push({
        x: (w - inRow * best.s) / 2 + (col + 0.5) * best.s,
        y: top + (h - top - best.rows * best.s) / 2 + (row + 0.5) * best.s,
      });
    }
    return { spots: list, s: Math.min(best.s * 0.92, vw.size * 1.1) };
  }
  const spotOf = (k, i) => { const c = vw.cubbies[k]; const p = c.spots[i]; return { x: c.x + p.x, y: c.y + p.y, s: c.s }; };

  // ---------- the room picture (drawn once per size)
  function drawRoom() {
    const c = document.createElement('canvas');
    c.width = canvas.width; c.height = canvas.height;
    const g = c.getContext('2d');
    g.setTransform(vw.dpr, 0, 0, vw.dpr, 0, 0);
    const F = vw.floor;
    // wallpaper
    g.fillStyle = room.wall;
    g.fillRect(0, 0, vw.w, F.y);
    g.fillStyle = room.stripe;
    for (let x = 0; x < vw.w; x += 44) g.fillRect(x, 0, 18, F.y);
    // floorboards
    g.fillStyle = room.floor;
    g.fillRect(0, F.y, vw.w, F.h);
    g.strokeStyle = room.board;
    g.lineWidth = 2;
    const bh = 34;
    for (let y = F.y + bh, i = 0; y < vw.h; y += bh, i++) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(vw.w, y); g.stroke();
      for (let x = (i % 2) * 90 + 40; x < vw.w; x += 180) { g.beginPath(); g.moveTo(x, y - bh); g.lineTo(x, y); g.stroke(); }
    }
    // a big round rug
    g.fillStyle = room.rug;
    g.beginPath();
    g.ellipse(vw.w / 2, F.y + F.h * 0.55, vw.w * 0.4, F.h * 0.38, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = room.rug2;
    g.lineWidth = 10;
    g.beginPath();
    g.ellipse(vw.w / 2, F.y + F.h * 0.55, vw.w * 0.4 - 18, F.h * 0.38 - 14, 0, 0, Math.PI * 2);
    g.stroke();
    // skirting board
    g.fillStyle = '#fff';
    g.fillRect(0, F.y - 10, vw.w, 12);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(0, F.y, vw.w, 3);
    // the bookcase
    const S = vw.shelf;
    g.fillStyle = '#9c6230';
    roundRect(g, S.x - 6, S.y - 4, S.w + 12, S.h + 8, 14);
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = INK;
    g.stroke();
    vw.cubbies.forEach(cb => {
      g.fillStyle = '#8f5a2c';
      roundRect(g, cb.x, cb.y, cb.w, cb.h, 8);
      g.fill();
      g.fillStyle = '#c98a4e';
      g.fillRect(cb.x, cb.y + cb.h - 6, cb.w, 6);
    });
    return c;
  }

  function roundRect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  // ---------- drawing every frame
  function draw() {
    if (!bg) bg = drawRoom();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(bg, 0, 0);
    ctx.setTransform(vw.dpr, 0, 0, vw.dpr, 0, 0);

    // the cubbies: things put away, faint ones still to find, a glow on the one being asked for
    const dropK = grab && grab.moved && overShelf(grab.t.y) && grab.t.kind >= 0 && !done(grab.t.kind) ? grab.t.kind : -1;
    jobs.forEach((j, k) => {
      const cb = vw.cubbies[k];
      if ((k === current && !done(k)) || k === dropK) {
        ctx.save();
        ctx.lineWidth = 5;
        ctx.strokeStyle = k === dropK ? '#7cff6b' : `rgba(255, 243, 107, ${0.6 + 0.4 * Math.sin(time * 5)})`;
        ctx.shadowColor = '#fff36b';
        ctx.shadowBlur = 16;
        roundRect(ctx, cb.x - 2, cb.y - 2, cb.w + 4, cb.h + 4, 10);
        ctx.stroke();
        ctx.restore();
      }
      const s = sprite(j.e, cb.s, false);
      for (let i = j.got; i < j.need; i++) {
        const p = cb.spots[i];
        ctx.globalAlpha = k === current ? 0.45 : 0.28;
        ctx.drawImage(s.c, cb.x + p.x - s.css / 2, cb.y + p.y - s.css / 2, s.css, s.css);
      }
      ctx.globalAlpha = 1;
      for (let i = 0; i < j.got; i++) {
        const p = cb.spots[i];
        ctx.drawImage(s.c, cb.x + p.x - s.css / 2, cb.y + p.y - s.css / 2, s.css, s.css);
      }
      // how many found / how many needed, as numbers
      const full = finished(k);
      const lh = Math.min(34, cb.h * 0.3) - 6;
      ctx.font = `700 ${Math.round(lh * 0.85)}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const label = `${j.got} / ${j.need}`;
      const lw = ctx.measureText(label).width + lh * 0.9;
      ctx.fillStyle = full ? '#5cd65c' : k === current ? '#ffd60a' : '#fff';
      roundRect(ctx, cb.x + cb.w / 2 - lw / 2, cb.y + 4, lw, lh, lh / 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = INK;
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.fillText(label, cb.x + cb.w / 2, cb.y + 4 + lh / 2 + 1);
    });

    // the floor, bottom of the pile first
    for (const t of things) {
      if (t.state !== 'floor' || (grab && grab.t === t && grab.moved)) continue;
      drawThing(t, 1);
    }
    // hint sparkle over the pile
    if (hint) {
      const t = hint.thing;
      const a = Math.min(1, hint.t * 3) * Math.min(1, (3.5 - hint.t) * 2);
      const R = vw.size * (t.box ? 1.2 : 0.75) * (1 + 0.12 * Math.sin(time * 8));
      ctx.save();
      ctx.globalAlpha = Math.max(0, a);
      ctx.strokeStyle = '#fff36b';
      ctx.lineWidth = 6;
      ctx.setLineDash([10, 10]);
      ctx.lineDashOffset = -time * 40;
      ctx.beginPath();
      ctx.arc(t.x, t.y, R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = `${vw.size * 0.5}px ${EMOJI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (let i = 0; i < 3; i++) {
        const ang = time * 2 + i * 2.1;
        ctx.fillText('✨', t.x + Math.cos(ang) * R, t.y + Math.sin(ang) * R);
      }
      ctx.restore();
    }
    // things in the air: being carried, hopping, flying to the shelf, popping out of boxes
    for (const t of things) {
      if (t.state === 'fly' || t.state === 'run') drawThing(t, 1);
    }
    if (grab && grab.moved) drawThing(grab.t, 1.18, true);
    // poofs
    for (const p of poofs) {
      ctx.globalAlpha = Math.max(0, 1 - p.t * 2);
      ctx.font = `${vw.size * (1 + p.t * 2)}px ${EMOJI}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💨', p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawThing(t, scale, lifted) {
    const base = vw.size * t.sc;
    const s = sprite(t.e, base, true);
    const size = t.drawSize || base;
    ctx.save();
    ctx.translate(t.x, t.y);
    let rot = t.rot;
    if (t.wob > 0) rot += Math.sin(t.wob * 30) * 0.25 * t.wob;
    ctx.rotate(rot);
    if (lifted) {
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath();
      ctx.ellipse(6, size * 0.45, size * 0.4, size * 0.12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const w = s.n * size / s.px * scale; // the sprite is a little bigger than the thing, for its shadow
    ctx.drawImage(s.c, -w / 2, -w / 2, w, w);
    ctx.restore();
  }

  // ---------- finding what's under a finger
  function hit(t, x, y) {
    const size = vw.size * t.sc;
    const s = sprite(t.e, size, true);
    const k = s.px / size; // sprite pixels per css pixel
    const c = Math.cos(-t.rot), sn = Math.sin(-t.rot);
    // test the spot and a few around it, so small fingers can be a little off
    const r = Math.max(4, vw.size * 0.08);
    for (const [ox, oy] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) {
      const dx = x + ox - t.x, dy = y + oy - t.y;
      const lx = dx * c - dy * sn, ly = dx * sn + dy * c;
      const px = Math.floor(lx * k + s.n / 2), py = Math.floor(ly * k + s.n / 2);
      if (px >= 0 && py >= 0 && px < s.n && py < s.n && s.mask[py * s.n + px]) return true;
    }
    return false;
  }
  function thingAt(x, y) {
    for (let i = things.length - 1; i >= 0; i--) {
      const t = things[i];
      if (t.state === 'floor' && !t.tw && hit(t, x, y)) return t;
    }
    return null;
  }
  const overShelf = y => y < vw.floor.y + vw.size * 0.15;
  const done = k => jobs[k].got + jobs[k].coming >= jobs[k].need;
  const finished = k => jobs[k].got >= jobs[k].need;
  function cubbyAt(x, y) {
    return vw.cubbies.findIndex(c => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h);
  }

  // ---------- fingers
  const pos = e => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  canvas.addEventListener('pointerdown', e => {
    Sound.unlock();
    if (won || grab) return;
    const p = pos(e);
    if (overShelf(p.y)) {
      const k = cubbyAt(p.x, p.y);
      if (k >= 0 && !done(k)) { current = k; Sound.pop(); showJob(); }
      else if (k >= 0) Sound.nope();
      return;
    }
    const t = thingAt(p.x, p.y);
    if (!t) return;
    canvas.setPointerCapture(e.pointerId);
    grab = { t, id: e.pointerId, sx: p.x, sy: p.y, dx: t.x - p.x, dy: t.y - p.y, moved: false };
  });
  canvas.addEventListener('pointermove', e => {
    if (!grab || e.pointerId !== grab.id) return;
    const p = pos(e);
    if (!grab.moved && Math.hypot(p.x - grab.sx, p.y - grab.sy) > 12) {
      grab.moved = true;
      // carry it on top of everything
      things.splice(things.indexOf(grab.t), 1);
      things.push(grab.t);
      Sound.flip();
    }
    if (grab.moved) {
      grab.t.x = p.x + grab.dx;
      grab.t.y = p.y + grab.dy;
    }
  });
  const letGo = e => {
    if (!grab || e.pointerId !== grab.id) return;
    const g = grab;
    grab = null;
    const t = g.t;
    if (!g.moved) { tap(t); return; }
    const p = pos(e);
    if (overShelf(p.y)) {
      if (t.kind >= 0 && !done(t.kind)) { putAway(t); return; }
      // not for the shelf: back down it goes
      Sound.boing();
      Guard.count('🙃 wrong thing');
      if (t.kitten) meow(t);
      tween(t, { x: t.x, y: vw.floor.y + vw.size * 0.8, dur: 0.35, arc: 0 });
      return;
    }
    keepOnFloor(t);
  };
  canvas.addEventListener('pointerup', letGo);
  canvas.addEventListener('pointercancel', letGo);

  function keepOnFloor(t) {
    const F = vw.floor, m = vw.size * 0.3;
    t.x = Math.max(F.x + m, Math.min(F.x + F.w - m, t.x));
    t.y = Math.max(F.y + m, Math.min(F.y + F.h - m, t.y));
  }

  function tap(t) {
    if (t.box) { tipOut(t); return; }
    if (t.kitten) { meow(t); return; }
    if (t.kind === current && !done(t.kind)) { putAway(t); return; }
    // the wrong thing: say what it is and tuck it under the pile so what's below shows
    Sound.say(jobs[t.kind].one);
    Sound.pop();
    Guard.count('🔎 moved aside');
    t.wob = 0.4;
    const away = awayFromPile(t);
    things.splice(things.indexOf(t), 1);
    things.unshift(t);
    tween(t, { x: t.x + away.x * vw.size * 0.9, y: t.y + away.y * vw.size * 0.9, dur: 0.3, arc: vw.size * 0.3, floor: true });
  }

  // which way is out of the pile? away from the middle of its neighbours
  function awayFromPile(t) {
    let sx = 0, sy = 0, n = 0;
    for (const o of things) {
      if (o === t || o.state !== 'floor') continue;
      const d = Math.hypot(o.x - t.x, o.y - t.y);
      if (d < vw.size * 1.6) { sx += o.x; sy += o.y; n++; }
    }
    let x, y;
    if (n) { x = t.x - sx / n; y = t.y - sy / n; } else { const a = Math.random() * Math.PI * 2; x = Math.cos(a); y = Math.sin(a); }
    const l = Math.hypot(x, y) || 1;
    return { x: x / l, y: y / l };
  }

  // ---------- moving things smoothly
  function tween(t, { x, y, dur, arc = 0, to = null, size = null, rot = null, floor = false, then = null }) {
    t.tw = { x0: t.x, y0: t.y, x1: x, y1: y, s0: t.drawSize || vw.size * t.sc, s1: size, r0: t.rot, r1: rot, u: 0, dur, arc, to, floor, then };
  }
  function stepTween(t, dt) {
    const w = t.tw;
    w.u = Math.min(1, w.u + dt / w.dur);
    const e = 1 - (1 - w.u) ** 3;
    let x1 = w.x1, y1 = w.y1;
    if (w.to) { const p = w.to(); x1 = p.x; y1 = p.y; }
    t.x = w.x0 + (x1 - w.x0) * e;
    t.y = w.y0 + (y1 - w.y0) * e - w.arc * Math.sin(Math.PI * w.u);
    if (w.s1) t.drawSize = w.s0 + (w.s1 - w.s0) * e;
    if (w.r1 !== null) t.rot = w.r0 + (w.r1 - w.r0) * e;
    if (w.u >= 1) {
      t.tw = null;
      if (w.floor) keepOnFloor(t);
      if (w.then) w.then();
    }
  }

  // ---------- putting away
  function putAway(t) {
    const k = t.kind, j = jobs[k];
    const i = j.got + j.coming;
    j.coming++;
    t.state = 'fly';
    t.drawSize = vw.size * t.sc;
    things.splice(things.indexOf(t), 1);
    things.push(t);
    if (hint && hint.thing === t) hint = null;
    quiet = 0;
    Sound.whoosh();
    if (navigator.vibrate) navigator.vibrate(20);
    tween(t, {
      dur: 0.5, arc: vw.size * 0.8, to: () => spotOf(k, i), size: spotOf(k, i).s, rot: 0,
      then: () => {
        t.state = 'shelf';
        j.coming--;
        j.got++;
        Sound.popNote(j.got - 1);
        if (finished(k)) jobDone(k);
        else Sound.say(NUMBERS[j.got - 1] || String(j.got));
        updateBadge();
      },
    });
    updateBadge();
  }

  function jobDone(k) {
    const j = jobs[k];
    Sound.sparkle();
    Guard.count('✅ shelves filled');
    if (jobs.every((_, i) => finished(i))) { win(); return; }
    if (k === current || done(current)) {
      // on to the next one that still needs finding
      for (let s = 1; s <= jobs.length; s++) {
        const n = (current + s) % jobs.length;
        if (!done(n)) { current = n; break; }
      }
      Sound.say(`All the ${j.many}! Now find ${jobs[current].need - jobs[current].got} ${plural(current)}.`);
      quiet = 0;
      hint = null;
    } else {
      Sound.say(`All the ${j.many}!`);
    }
    updateBadge();
  }

  const plural = k => { const j = jobs[k]; return j.need - j.got === 1 ? j.one : j.many; };

  function showJob() {
    const j = jobs[current];
    const left = j.need - j.got - j.coming;
    Sound.say(j.got ? `Find ${left} more ${left === 1 ? j.one : j.many}.` : `Find ${left} ${left === 1 ? j.one : j.many}!`);
    quiet = 0;
    hint = null;
    updateBadge();
  }

  function updateBadge() {
    const j = jobs[current];
    $('#job-pic').textContent = j.e;
    $('#job-left').textContent = `${j.got} / ${j.need}`;
    const left = things.filter(t => t.kind >= 0 && (t.state === 'floor' || t.state === 'inside')).length;
    $('#mess-left').textContent = left;
  }

  // ---------- boxes, baskets and the kitten
  function tipOut(box) {
    Sound.thump();
    Guard.count('📦 tipped out');
    if (navigator.vibrate) navigator.vibrate(40);
    box.state = 'gone';
    poofs.push({ x: box.x, y: box.y, t: 0 });
    let at = things.indexOf(box);
    box.inside.forEach((t, i) => {
      t.state = 'floor';
      t.x = box.x; t.y = box.y;
      t.rot = (Math.random() - 0.5) * 1.4;
      const a = (i / box.inside.length) * Math.PI * 2 + Math.random() * 0.5;
      const d = vw.size * (0.6 + Math.random() * 1.1);
      things.splice(things.indexOf(t), 1);
      at = things.indexOf(box);
      things.splice(at + 1, 0, t);
      tween(t, { x: box.x + Math.cos(a) * d, y: box.y + Math.sin(a) * d * 0.8, dur: 0.45 + Math.random() * 0.2, arc: vw.size * 0.9, floor: true });
      setTimeout(() => Sound.pop(), 60 + i * 50);
    });
    things.splice(things.indexOf(box), 1);
    if (hint && hint.thing === box) hint = null;
    updateBadge();
  }

  function meow(t) {
    Sound.meow();
    Sound.say('Meow!');
    Guard.count('🐈 found the kitten');
    t.state = 'run';
    t.rot = 0;
    const dir = t.x < vw.w / 2 ? -1 : 1;
    tween(t, { x: dir < 0 ? -vw.size * 2 : vw.w + vw.size * 2, y: t.y, dur: 1.2, arc: vw.size * 0.5, then: () => { t.state = 'gone'; } });
  }

  // ---------- the end
  function win() {
    won = true;
    saved.level = level + 1;
    save();
    hint = null;
    setTimeout(() => Win.show({ picture: '🧹✨', again: () => startLevel(level + 1) }), 1200);
  }

  // ---------- hints: after a while a sparkle shows where one is (or which box it's in)
  function giveHint() {
    const want = things.filter(t => t.kind === current && t.state === 'floor' && !t.tw);
    let pick = want.length ? want[Math.floor(Math.random() * want.length)] : null;
    if (!pick) pick = things.find(t => t.box && t.state === 'floor' && t.inside.some(i => i.kind === current));
    if (pick) { hint = { thing: pick, t: 0 }; Guard.count('✨ hints'); }
  }

  // ---------- frame
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    if (!won) {
      quiet += dt;
      if (!hint && quiet > HINT_AFTER) { giveHint(); quiet = HINT_AFTER - 6; }
    }
    if (hint) { hint.t += dt; if (hint.t > 3.5 || hint.thing.state !== 'floor') hint = null; }
    for (const t of things) {
      if (t.tw) stepTween(t, dt);
      if (t.wob > 0) t.wob = Math.max(0, t.wob - dt);
    }
    things = things.filter(t => t.state !== 'gone');
    poofs.forEach(p => { p.t += dt; });
    poofs = poofs.filter(p => p.t < 0.5);
    draw();
    requestAnimationFrame(loop);
  }

  // ---------- grown-ups: choose the level
  function openPanel() {
    $('#t-level').textContent = level;
    $('#panel').hidden = false;
  }
  $('#settings').addEventListener('click', () => { Sound.unlock(); Gate.ask(openPanel); });
  $('#panel-close').addEventListener('click', () => { $('#panel').hidden = true; });
  $('#t-down').addEventListener('click', () => { $('#panel').hidden = true; startLevel(level - 1); });
  $('#t-up').addEventListener('click', () => { $('#panel').hidden = true; startLevel(level + 1); });
  $('#t-reset').addEventListener('click', () => { $('#panel').hidden = true; startLevel(1); });

  // ---------- buttons
  $('#job').addEventListener('click', () => { Sound.unlock(); if (!won) showJob(); });
  $('#restart').addEventListener('click', () => { Sound.unlock(); Sound.pop(); startLevel(level); });
  const muteBtn = $('#mute');
  const showMute = () => { muteBtn.textContent = Sound.isMuted() ? '🔇' : '🔊'; };
  muteBtn.addEventListener('click', () => { Sound.setMuted(!Sound.isMuted()); showMute(); Sound.unlock(); Sound.pop(); });
  showMute();
  window.addEventListener('resize', () => layout(false));

  // for poking at the game from the browser console
  window.__tidy = { get jobs() { return jobs; }, get things() { return things; }, get current() { return current; }, get level() { return level; }, vw, startLevel, putAway, tipOut, tap };

  startLevel(level);
  Sound.intro('What a mess! Find the things the shelf is asking for. Tap them, or drag them up to the shelf.');
  requestAnimationFrame(loop);
})();
