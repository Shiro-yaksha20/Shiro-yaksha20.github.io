const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

/* ---------- 夜叉 in solid ink, which breaks into dots under the pointer ---------- */
const mark = $(".mark");
const canvas = $("canvas", mark);
const ctx = canvas.getContext("2d");
const glyphs = $$("path", mark).map((p) => new Path2D(p.getAttribute("d")));
let step, reach, dots, letters; // letters: a ready-made picture of the solid lettering
let pointer = null, spot = null, heat = 0, running = false;

function inkOn(context, left, top, unit) {
  glyphs.forEach((g, i) => { context.setTransform(unit, 0, 0, unit, left + i * 1000 * unit, top + 870 * unit); context.fill(g); });
  context.setTransform(1, 0, 0, 1, 0, 0);
}
function measure() {
  const area = mark.getBoundingClientRect(), box = $(".still").getBoundingClientRect();
  const dpr = devicePixelRatio, left = box.left - area.left, top = box.top - area.top;
  canvas.width = Math.round(area.width * dpr);
  canvas.height = Math.round(area.height * dpr);
  letters = new OffscreenCanvas(canvas.width, canvas.height);
  const pen = letters.getContext("2d");
  pen.fillStyle = getComputedStyle(mark).color;
  inkOn(pen, left * dpr, top * dpr, box.width / 2000 * dpr); // the drawing is 2000 units wide, 1000 for each character

  step = Math.min(6, Math.max(3.2, box.width / 100));
  reach = Math.min(130, box.width * 0.26);
  // Each dot is as big as the ink under it, measured on a small copy with 4 x 4 pixels per dot, so thin strokes stay whole
  const cols = Math.ceil(area.width / step), rows = Math.ceil(area.height / step), px = 4 / step;
  const copy = new OffscreenCanvas(cols * 4, rows * 4).getContext("2d", { willReadFrequently: true });
  inkOn(copy, left * px, top * px, box.width / 2000 * px);
  const ink = copy.getImageData(0, 0, cols * 4, rows * 4).data;
  dots = [];
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      let sum = 0;
      for (let k = 0; k < 16; k++) sum += ink[((row * 4 + (k >> 2)) * cols * 4 + col * 4 + (k & 3)) * 4 + 3];
      const cover = sum / 4080;
      if (cover > 0.1) dots.push((col + 0.5) * step, (row + 0.5) * step, step * 0.42 * Math.sqrt(cover));
      else if (row % 2 && col % 2) dots.push((col + 0.5) * step, (row + 0.5) * step, 0);
    }
  }
}
function draw() {
  heat += ((pointer ? 1 : 0) - heat) * 0.14;
  if (pointer) { spot.x += (pointer.x - spot.x) * 0.22; spot.y += (pointer.y - spot.y) * 0.22; }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(letters, 0, 0);
  if (heat > 0.01) {
    const r = reach * (0.4 + 0.6 * heat);
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    const hole = ctx.createRadialGradient(spot.x, spot.y, 0, spot.x, spot.y, r);
    hole.addColorStop(0, `rgb(0 0 0 / ${heat})`);
    hole.addColorStop(0.6, `rgb(0 0 0 / ${heat})`);
    hole.addColorStop(1, "transparent");
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = hole;
    ctx.fillRect(spot.x - r, spot.y - r, r * 2, r * 2);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = getComputedStyle(mark).color;
    for (const onInk of [false, true]) {
      ctx.globalAlpha = onInk ? 1 : 0.3;
      ctx.beginPath();
      for (let i = 0; i < dots.length; i += 3) {
        const x = dots[i], y = dots[i + 1], d = Math.hypot(x - spot.x, y - spot.y);
        if (d > r || dots[i + 2] > 0 !== onInk) continue;
        const size = onInk ? dots[i + 2] : step * 0.2 * heat * (1 - d / r);
        ctx.moveTo(x + size, y);
        ctx.arc(x, y, size, 0, 7);
      }
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  // A still picture costs nothing: the loop stops once nothing changes
  running = pointer ? heat < 0.99 || Math.hypot(pointer.x - spot.x, pointer.y - spot.y) > 0.3 : heat > 0.01;
  if (running) requestAnimationFrame(draw);
}
const wake = () => { if (!running) { running = true; requestAnimationFrame(draw); } };
function showLettering() {
  measure();
  draw();
  mark.classList.add("drawn");
  new ResizeObserver(() => { measure(); draw(); }).observe(mark);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => setTimeout(() => { measure(); draw(); }, 50)); // once the new colour has settled
  if (calm) return;
  const hero = $(".hero");
  const follow = (e) => {
    const b = mark.getBoundingClientRect();
    pointer = { x: e.clientX - b.left, y: e.clientY - b.top };
    if (heat < 0.02) spot = { ...pointer }; // appear where the pointer is, not where it last was
    wake();
  };
  const leave = () => { pointer = null; wake(); };
  hero.addEventListener("pointerdown", follow);
  hero.addEventListener("pointermove", follow);
  hero.addEventListener("pointerleave", leave);
  hero.addEventListener("pointercancel", leave); // a finger that starts to scroll
  const mask = new Image();
  mask.src = "images/hannya.webp"; // carved in the 19th century, The Met 59425, public domain
  mask.decode().then(() => holdLettering(mask), () => {}); // no picture, no trick
}

/* ---------- Held, the ink gathers into a demon's mask, horns first. Then it bursts, and the page comes back as its other side ---------- */
function holdLettering(mask) {
  const LOAD = 1.8, FREEZE = 0.13, BACK = 0.8, root = document.documentElement, still = $(".still"), dare = $(".dare");
  const sheet = document.createElement("canvas"), pen = sheet.getContext("2d");
  sheet.className = "burst";
  // state: "" at rest, "load" while held, "freeze" for a blink, "burst", then "settle" until the ink is solid again
  let state = "", held = false, spent = false, load = 0, since = 0, solid = 0, last = 0, at = { x: 0, y: 0 }, ink = [], pieces = [], flights = [], sharp = 1, color;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  let clock = 0, size = 1, opened = false, hurried = false, turn = null, tear = null, before, tip = { x: 0, y: 0 };
  // The carving in the page's ink: light on a dark page comes from its highlights, dark on a light page from its shadows
  const wide = mask.naturalWidth, tall = mask.naturalHeight, carving = new OffscreenCanvas(wide, tall), fitted = new OffscreenCanvas(1, 1), shown = new OffscreenCanvas(1, 1);
  let carved = "", spots = [];
  function carve() {
    if (carved === color) return;
    carved = color;
    const c = carving.getContext("2d", { willReadFrequently: true });
    c.globalCompositeOperation = "source-over";
    c.fillStyle = color;
    c.fillRect(0, 0, 1, 1);
    const [r, g, b] = c.getImageData(0, 0, 1, 1).data, dark = r + g + b < 384;
    c.clearRect(0, 0, wide, tall);
    c.drawImage(mask, 0, 0);
    const image = c.getImageData(0, 0, wide, tall), px = image.data;
    spots = [];
    for (let i = 0; i < px.length; i += 4) {
      const light = px[i] / 255, a = (dark ? Math.min(1, 1.12 * (1 - light) ** 0.85) : Math.min(1, light * 1.12)) * px[i + 3];
      px[i] = r; px[i + 1] = g; px[i + 2] = b; px[i + 3] = a;
      if (Math.random() * 255 * 24 < a) spots.push([i / 4 % wide, Math.floor(i / 4 / wide)]);
    }
    c.putImageData(image, 0, 0);
  }
  // It comes out of the ink from the horns down to the fangs
  function face(k) {
    const w = fitted.width, t = fitted.height, edge = clamp((k - 0.34) / 0.6) * 1.35 * t;
    let picture = fitted;
    if (k < 0.94) {
      const c = shown.getContext("2d"), wipe = c.createLinearGradient(0, edge - t * 0.35, 0, edge);
      wipe.addColorStop(0, "#000");
      wipe.addColorStop(1, "transparent");
      c.globalCompositeOperation = "copy";
      c.fillStyle = wipe;
      c.fillRect(0, 0, w, t);
      c.globalCompositeOperation = "source-in";
      c.drawImage(fitted, 0, 0);
      picture = shown;
    }
    pen.drawImage(picture, -wide * size / 2, -tall * size / 2, wide * size, tall * size);
  }
  color = getComputedStyle(mark).color;
  carve();
  fetchSide(beyond()).catch(() => {}); // without it, only the look changes
  addEventListener("quiet", () => { if (state) rest(); });

  const place = () => {
    const a = mark.getBoundingClientRect(), b = still.getBoundingClientRect();
    dare.style.left = `${b.left - a.left + b.width / 2}px`;
    dare.style.top = `${b.bottom - a.top + Math.min(20, b.height * 0.04)}px`;
  };
  dare.hidden = false;
  place();
  new ResizeObserver(() => { place(); if (state) rest(); }).observe(mark);

  const inside = (e) => {
    const b = still.getBoundingClientRect();
    return e.clientX > b.left && e.clientX < b.right && e.clientY > b.top && e.clientY < b.bottom;
  };
  function begin(wait) {
    held = true;
    if (state) return;
    state = "load";
    load = -wait; // a mouse on its way past does not set it off
    solid = 1;
    sharp = Math.min(2, devicePixelRatio, Math.sqrt(3.6e6 / (innerWidth * innerHeight))); // big screens get fewer pixels, not fewer frames
    const b = still.getBoundingClientRect();
    size = Math.min(b.width * 0.66 / wide, mark.clientHeight * 0.88 / tall);
    at = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    sheet.width = innerWidth * sharp;
    sheet.height = innerHeight * sharp;
    color = getComputedStyle(mark).color;
    carve();
    fitted.width = shown.width = Math.round(wide * size * sharp);
    fitted.height = shown.height = Math.round(tall * size * sharp);
    fitted.getContext("2d").drawImage(carving, 0, 0, fitted.width, fitted.height);
    ink = [];
    for (let i = 0; i < dots.length; i += 3) if (dots[i + 2]) ink.push({ hx: dots[i], hy: dots[i + 1], r: dots[i + 2], x: dots[i], y: dots[i + 1], vx: 0, vy: 0, a: Math.random() * 7, q: Math.random(), s: i % 2 ? 1 : -1, spot: spots[Math.floor(Math.random() * spots.length)] });
    gather();
    last = performance.now();
    requestAnimationFrame(tick);
  }
  function gather() {
    pieces = $$("header > .brand, nav a, header > .button, h1 span, .intro > p:not(.actions), .intro .actions > *, .dare, .index h2, .index h3, .index a, .chapter h2, .told")
      .map((el) => ({ el, b: el.getBoundingClientRect() })).filter(({ b }) => b.width && b.bottom > 0 && b.top < innerHeight);
    pieces.forEach(({ el }) => { el.style.willChange = "translate, transform, opacity"; });
  }
  function rest() {
    state = "";
    load = 0;
    held = false;
    lean(0);
    flights.forEach((f) => f.cancel());
    flights = [];
    pieces.forEach(({ el }) => { el.style.willChange = ""; });
    root.classList.remove("bursting");
    sheet.remove();
    color = getComputedStyle(mark).color;
    carve(); // ready for the next time
    heat = 0;
    draw();
    wake();
  }
  // The page leans in towards the drop, and trembles
  function lean(k) {
    pieces.forEach(({ el, b }) => {
      const dx = at.x - b.left - b.width / 2, dy = at.y - b.top - b.height / 2, d = Math.hypot(dx, dy) || 1, pull = k * k * 14, tremble = Math.sin(clock * 46 + b.left) * k * k * 0.9;
      if (el === dare) el.style.opacity = k > 0 ? 0.8 * (1 - clamp(k * 2.5)) : "";
      el.style.translate = k > 0 ? `calc(${dx / d * pull + tremble}px${el === dare ? " - 50%" : ""}) ${dy / d * pull - tremble}px` : "";
    });
  }
  // Behind the burst the page is torn open along a slit, like an eye, onto its other look
  function slit(w, h) {
    return Array.from({ length: 48 }, (_, i) => {
      const y = i < 24 ? i / 12 - 1 : 3 - i / 12, x = (1 - y * y) * (i < 24 ? w : -w);
      return [at.x + x * 0.98 - y * h * 0.2, at.y + x * 0.2 + y * h * 0.98];
    });
  }
  function turnPage() {
    const swap = () => {
      const dark = root.dataset.look ? root.dataset.look === "night" : matchMedia("(prefers-color-scheme: dark)").matches;
      root.dataset.look = dark ? "day" : "night";
      color = getComputedStyle(mark).color;
      $$('meta[name="theme-color"]').forEach((m) => { m.content = dark ? "#fcfbfe" : "#131018"; });
      if (sides[beyond()]) {
        const was = mark.getBoundingClientRect();
        lean(0);
        pieces.forEach(({ el }) => { el.style.willChange = ""; });
        showSide(beyond());
        history.pushState(null, "", side);
        const now = mark.getBoundingClientRect(); // on a phone the lettering sits below the words, which differ
        ink.forEach((p) => { p.x += was.left - now.left; p.y += was.top - now.top; });
        gather();
      }
      measure();
    };
    opened = !document.startViewTransition;
    if (opened) { swap(); return; }
    before = color;
    tear = { t: 0 };
    root.classList.add("turning");
    turn = document.startViewTransition(swap);
    turn.finished.finally(() => { root.classList.remove("turning"); turn = tear = null; });
    turn.ready.then(() => {
      const far = Math.hypot(innerWidth, innerHeight);
      tear.sizes = [[0, far * 0.1], [far * 0.025, far * 0.8], [far * 1.7, far * 2.3]];
      tear.move = root.animate({ clipPath: tear.sizes.map((s) => `polygon(${slit(...s).map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join()})`), offset: [0, 0.3, 1] }, { duration: 1000, pseudoElement: "::view-transition-new(root)", fill: "both" });
      tear.move.pause(); // opened by hand below, so that page and ink stay in step
    }).catch(() => {}).finally(() => { opened = true; });
  }
  function open(dt) {
    if (!tear?.move) return;
    tear.t += dt / 0.62;
    if (tear.t >= 1) { tear.move.finish(); tear.move = null; tear.path = new Path2D("M-9 -9H9999V9999H-9Z"); return; }
    const first = tear.t < 0.24, p = first ? 1 - (1 - tear.t / 0.24) ** 3 : ((tear.t - 0.24) / 0.76) ** 2, [a, b] = tear.sizes.slice(first ? 0 : 1);
    tear.move.currentTime = first ? p * 300 : 300 + p * 700;
    tear.path = new Path2D(`M${slit(a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p).join("L")}Z`);
  }
  function burst(o) {
    state = "burst";
    hurried = false;
    since = 0;
    lean(0);
    const wide = Math.max(innerWidth, innerHeight);
    ink.forEach((p) => {
      const speed = wide * (0.1 + 3.9 * p.q ** 1.6);
      p.vx = Math.cos(p.a) * speed;
      p.vy = Math.sin(p.a) * speed;
      p.back = BACK + clamp(p.hx / mark.clientWidth) * 0.3 + Math.random() * 0.12; // 夜 comes home first, then 叉
    });
    flights = pieces.map(({ el, b }) => {
      const dx = b.left + b.width / 2 - at.x, dy = b.top + b.height / 2 - at.y, d = Math.hypot(dx, dy) || 1, far = 180 + Math.random() * 200, wait = Math.min(0.06, d / 16000);
      const away = `translate(${dx / d * far}px, ${dy / d * far}px) rotate(${(Math.random() - 0.5) * 44}deg)`;
      return el.animate([
        { transform: "none", opacity: 1, offset: 0 },
        { transform: "none", opacity: 1, offset: wait, easing: "cubic-bezier(0.1, 0.7, 0.3, 1)" },
        { transform: away, opacity: 0, offset: wait + 0.17 },
        { transform: away, opacity: 0, offset: 0.55 + wait, easing: "cubic-bezier(0.3, 1.25, 0.5, 1)" },
        { transform: "none", opacity: 1, offset: 1 },
      ], 2300);
    });
    $("main").animate({ transform: Array.from({ length: 12 }, (_, i) => { const k = (1 - i / 11) ** 2 * 12; return `translate(${Math.sin(i * 2.4) * k}px, ${Math.cos(i * 3.1) * k}px)`; }) }, 420); // hard at first, gone quickly
  }
  function hurry() { // anyone who wants the page back gets it
    if (state !== "burst") return;
    since = Math.max(since, BACK + 0.45);
    hurried = true;
    turn?.skipTransition();
    flights.forEach((f) => { f.playbackRate = 3; });
  }
  function move(dt, o) {
    const k = clamp(load / LOAD), span = Math.hypot(mark.clientWidth, mark.clientHeight);
    let away = 0;
    for (const p of ink) {
      let tx = p.hx, ty = p.hy, stiff = 13, damp = 0.72;
      if (state === "load" || state === "freeze") {
        const dx = at.x - o.left - p.hx, dy = at.y - o.top - p.hy, d = Math.hypot(dx, dy);
        const g = clamp(k * 2.3 - d / span * 0.8) ** 2, turn = g * (1 - g) * 3.2, cos = Math.cos(turn), sin = Math.sin(turn); // near ink goes first, on a curve
        const [x, y] = p.spot;
        tx = p.hx + dx - (dx * cos - dy * sin) * (1 - g) + (x - wide / 2) * size * g;
        ty = p.hy + dy - (dx * sin + dy * cos) * (1 - g) + (y - tall / 2) * size * g;
        stiff = 20;
        damp = 0.9;
      } else if (state === "burst" && since < p.back) {
        const drag = Math.exp(-3.4 * dt);
        p.vx *= drag;
        p.vy *= drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        // The window has walls
        if (p.x + o.left < 0 || p.x + o.left > innerWidth) { p.vx *= -0.6; p.x = Math.min(innerWidth, Math.max(0, p.x + o.left)) - o.left; }
        if (p.y + o.top < 0 || p.y + o.top > innerHeight) { p.vy *= -0.6; p.y = Math.min(innerHeight, Math.max(0, p.y + o.top)) - o.top; }
        away = 99;
        continue;
      }
      if (state === "settle") { stiff = 20; damp = 0.85; }
      if (state === "burst") { const ease = clamp((since - p.back) / 0.45); stiff = hurried ? 22 : 3 + 11 * ease * ease * (3 - 2 * ease); damp = 0.86; }
      p.vx += ((tx - p.x) * stiff * stiff - 2 * damp * stiff * p.vx) * dt;
      p.vy += ((ty - p.y) * stiff * stiff - 2 * damp * stiff * p.vy) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      away = Math.max(away, Math.abs(p.x - p.hx), Math.abs(p.y - p.hy));
    }
    return away;
  }
  function paint(o) {
    const k = clamp(load / LOAD), lx = tip.x - o.left, ly = tip.y - o.top;
    pen.setTransform(1, 0, 0, 1, 0, 0);
    pen.clearRect(0, 0, sheet.width, sheet.height);
    pen.setTransform(sharp, 0, 0, sharp, o.left * sharp, o.top * sharp);
    pen.fillStyle = pen.strokeStyle = tear ? before : color;
    const hole = state === "load" ? reach * 0.9 * Math.min(1, heat + 0.1) + clamp(k * 1.6) * Math.hypot(mark.clientWidth, mark.clientHeight) : 1e5;
    if ((state === "load" && k < 0.62) || state === "settle") {
      pen.globalAlpha = state === "load" ? 1 : solid;
      pen.drawImage(letters, 0, 0, mark.clientWidth, mark.clientHeight);
      if (state === "load") { // the solid ink melts away from the finger outwards
        const melt = pen.createRadialGradient(lx, ly, hole * 0.6, lx, ly, hole);
        melt.addColorStop(0, "#000");
        melt.addColorStop(1, "transparent");
        pen.globalCompositeOperation = "destination-out";
        pen.fillStyle = melt;
        pen.fillRect(0, 0, mark.clientWidth, mark.clientHeight);
        pen.globalCompositeOperation = "source-over";
        pen.fillStyle = color;
      }
      pen.globalAlpha = 1;
    }
    const streaks = new Path2D(), dotted = new Map(); // dots of one size are one stroke of a round pen: the quickest way to draw them
    pen.lineCap = "round";
    pen.globalAlpha = state === "settle" ? 1 - solid * 0.6 : state === "burst" ? 1 : 1 - clamp((k - 0.62) / 0.3);
    if (pen.globalAlpha > 0) {
      for (const p of ink) {
        if (state === "load" && k < 0.62 && Math.hypot(p.hx - lx, p.hy - ly) > hole) continue;
        if (state === "burst" && Math.hypot(p.vx, p.vy) > 260) { streaks.moveTo(p.x + p.vx * 0.002, p.y + p.vy * 0.002); streaks.lineTo(p.x - p.vx * 0.012, p.y - p.vy * 0.012); continue; }
        const width = Math.round(p.r * 4) / 2;
        if (!dotted.has(width)) dotted.set(width, new Path2D());
        dotted.get(width).moveTo(p.x, p.y);
        dotted.get(width).lineTo(p.x + 0.01, p.y);
      }
      for (const [width, path] of dotted) { pen.lineWidth = width; pen.stroke(path); }
    }
    if (state === "burst") {
      pen.lineWidth = step * 0.7;
      pen.globalAlpha = 0.8;
      pen.stroke(streaks);
    }
    if ((state === "load" && k > 0.34) || state === "freeze") {
      const beat = state === "freeze" ? 1 + 0.07 * clamp(since / 0.08) : 1 + Math.sin(clock * 30) * 0.008 * k * k; // it lunges just before it goes
      pen.save();
      pen.translate(at.x - o.left, at.y - o.top);
      pen.scale(beat, beat);
      pen.globalAlpha = 1;
      face(k);
      pen.restore();
    }
    if (tear?.path) { // inside the tear the ink already has its new colour
      pen.setTransform(sharp, 0, 0, sharp, 0, 0);
      pen.globalAlpha = 1;
      pen.globalCompositeOperation = "source-atop";
      pen.fillStyle = color;
      pen.fill(tear.path);
      pen.globalCompositeOperation = "source-over";
    }
    pen.globalAlpha = 1;
  }
  function tick(now) {
    if (!state) return;
    const dt = Math.min(0.034, (now - last) / 1000), o = mark.getBoundingClientRect();
    last = now;
    since += dt;
    clock += dt;
    if (state === "load") {
      load = held ? Math.min(LOAD, load + dt) : Math.max(0, load - dt * 8); // fills evenly, drops at once
      if (load < 0) { requestAnimationFrame(tick); return; }
      if (!sheet.isConnected) { document.body.append(sheet); root.classList.add("bursting"); }
      lean(load / LOAD);
      if (load >= LOAD) { state = "freeze"; since = 0; held = false; spent = true; turnPage(); } // everything stops for a blink before it goes
    } else if (state === "freeze") {
      if (since >= FREEZE && opened) burst(o);
      paint(o);
      requestAnimationFrame(tick);
      return;
    }
    open(dt);
    const away = Math.max(move(dt / 2, o), move(dt / 2, o));
    if (state === "load" && !held && load === 0) { state = "settle"; solid = 0; lean(0); }
    else if (state === "burst" && since > BACK + 0.5 && away < 2.5) { state = "settle"; solid = 0; }
    else if (state === "settle") solid = Math.min(1, solid + (away < 6 ? dt / 0.35 : 0));
    if (state === "settle" && solid === 1 && flights.every((f) => f.playState !== "running")) { rest(); return; }
    paint(o);
    requestAnimationFrame(tick);
  }

  const letGo = () => { held = false; if (state === "load" && load <= 0 && !sheet.isConnected) { state = ""; load = 0; } };
  const press = (e) => { if (inside(e) && (!state || state === "load")) { spent = false; tip = { x: e.clientX, y: e.clientY }; begin(0); if (load < 0) load = 0; } };
  mark.parentElement.addEventListener("pointerdown", press);
  addEventListener("pointermove", (e) => {
    const on = inside(e);
    if (!on) { if (held) letGo(); if (!state) spent = false; return; } // once it has gone off, it needs a fresh visit
    if (state === "load" || !state) tip = { x: e.clientX, y: e.clientY };
    if (e.pointerType === "mouse" && !held && !spent && (!state || state === "load") && e.target.closest?.(".hero")) begin(0.35);
  });
  addEventListener("pointerup", (e) => { if (e.pointerType !== "mouse") letGo(); });
  addEventListener("pointercancel", letGo);
  document.documentElement.addEventListener("pointerleave", letGo);
  addEventListener("blur", letGo);
  mark.parentElement.addEventListener("contextmenu", (e) => { if (held) e.preventDefault(); }); // a long press is ours here
  ["wheel", "keydown", "pointerdown"].forEach((e) => addEventListener(e, hurry, { passive: true }));
}

/* ---------- The site has two sides: the work at /, the history of the name at /yaksha. Both share the lettering at the top ---------- */
const sideOf = (page) => {
  const all = $$("header, .intro, main > :not(.hero), footer, dialog", page);
  return { all, title: page.title, dare: $(".dare", page).textContent, code: $('script[src^="projects"]', page)?.getAttribute("src") };
};
const home = location.pathname.startsWith("/yaksha") ? "/yaksha" : "/";
const sides = { [home]: sideOf(document) };
let side = home;
const beyond = () => (side === "/" ? "/yaksha" : "/");
async function fetchSide(path) {
  if (sides[path]) return;
  const answer = await fetch(path);
  if (!answer.ok) throw new Error(answer.status);
  sides[path] = sideOf(new DOMParser().parseFromString(await answer.text(), "text/html"));
}
function showSide(path) {
  const next = sides[path], main = $("main");
  sides[side].all.forEach((el) => el.remove());
  next.all.forEach((el) => {
    if (el.matches("header")) main.before(el);
    else if (el.matches(".intro")) $(".hero").append(el);
    else if (el.matches("footer, dialog")) document.body.append(el);
    else main.append(el);
  });
  $(".dare").textContent = next.dare;
  document.title = next.title;
  side = path;
  if (next.code) import(new URL(next.code, location.origin)); // runs once, however often you come back
}
addEventListener("popstate", async () => { // the back button takes the quiet way
  const path = location.pathname.startsWith("/yaksha") ? "/yaksha" : "/";
  if (path === side) return;
  try { await fetchSide(path); } catch { location.reload(); return; }
  dispatchEvent(new Event("quiet"));
  if (calm || !document.startViewTransition) showSide(path);
  else document.startViewTransition(() => showSide(path));
});

/* ---------- Opening: 夜叉 is brushed onto the bare page, then a slit opens like an eye into the slab. A reload only writes the ink again ---------- */
// Brush width and centre line of every stroke, in writing order. They uncover the lettering, so they only need to be wide enough.
const brush = [
  [
    [125, "M495 -862L500 -675"],
    [56, "M40 -681L811 -681"],
    [112, "M784 -712L960 -712"],
    [118, "M345 -675Q305 -544 265 -481Q226 -417 181 -370Q137 -323 89 -281L42 -238"],
    [118, "M263 -454Q251 -196 249 -49L248 98"],
    [98, "M611 -675Q572 -554 535 -491Q499 -428 456 -373Q413 -317 363 -269L314 -221"],
    [40, "M568 -506L800 -506"],
    [116, "M781 -499L823 -535L848 -502Q805 -396 771 -333Q737 -270 689 -207Q642 -144 573 -86Q505 -28 399 25L293 79"],
    [100, "M532 -457L616 -391L644 -281"],
    [130, "M472 -381Q537 -238 584 -181Q632 -123 695 -78Q758 -33 866 5L974 44"],
  ],
  [
    [54, "M84 -719L726 -719"],
    [126, "M707 -714L766 -756L802 -712Q737 -565 692 -486Q647 -407 597 -336Q547 -265 497 -212Q447 -159 376 -103Q305 -47 173 16L42 79"],
    [125, "M286 -633Q226 -549 186 -497L147 -444"],
    [134, "M312 -702Q282 -612 299 -541Q316 -470 368 -368Q421 -265 473 -205Q526 -144 600 -91Q674 -38 821 5L968 48"],
    [120, "M368 -644Q474 -554 504 -489L535 -423"],
  ],
];
// Uncovers the lettering stroke by stroke. pace: how slow; together: both characters at once
function write(from, pace, together) {
  const still = $(".still"), characters = $$("path", still);
  still.insertAdjacentHTML("afterbegin", brush.map((strokes, i) => `<mask id="ink${i}" maskUnits="userSpaceOnUse" x="-50" y="-920" width="1100" height="1100">${strokes.map(([width, d]) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${width}" stroke-linejoin="round"/>`).join("")}</mask>`).join(""));
  characters.forEach((p, i) => p.setAttribute("mask", `url(#ink${i})`));
  let at = from, end = from;
  const moves = $$("mask", still).flatMap((mask) => {
    if (together) at = from;
    return $$("path", mask).map((p) => {
      const length = p.getTotalLength(), duration = (55 + length * 0.12) * pace; // long strokes take longer, as they do by hand
      p.style.strokeDasharray = length;
      const move = p.animate({ strokeDashoffset: [length, 0] }, { delay: at, duration, easing: "cubic-bezier(0.45, 0, 0.3, 1)", fill: "both" });
      end = Math.max(end, at + duration);
      at += duration * 0.7;
      return move;
    });
  });
  return { moves, end, clean() { $$("mask", still).forEach((m) => m.remove()); characters.forEach((p) => p.removeAttribute("mask")); } };
}
// Runs until every move is over, or until someone in a hurry touches, scrolls or types
function until(moves, end) {
  const skips = ["pointerdown", "wheel", "keydown"];
  let over = false;
  const done = () => {
    if (over) return;
    over = true;
    skips.forEach((e) => removeEventListener(e, done));
    moves.forEach((m) => m.cancel());
    end();
    showLettering();
  };
  skips.forEach((e) => addEventListener(e, done, { passive: true }));
  Promise.all(moves.map((m) => m.finished)).then(done, () => {});
}
function playOpening() {
  const root = document.documentElement, hero = $(".hero"), still = $(".still");
  const h = hero.getBoundingClientRect(), s = still.getBoundingClientRect();
  const cx = h.width / 2, cy = Math.min(h.height, innerHeight - h.top) / 2;
  const dx = h.left + cx - (s.left + s.width / 2), dy = h.top + cy - (s.top + s.height / 2);
  const inOut = "cubic-bezier(0.77, 0, 0.175, 1)";
  const eye = (x, y) => `ellipse(${x}px ${y}px at ${cx}px ${cy}px)`;
  const field = document.createElement("div");
  field.className = "field";
  hero.prepend(field);
  root.classList.add("writing");

  const ink = write(120, 1, false);
  const slit = 260, wide = 820, from = ink.end - 60; // the slit leaves with the last stroke
  const cue = hero.animate(null, from + slit + wide * 0.62); // the headline comes in as the eye is nearly open
  cue.finished.then(() => root.classList.add("words"), () => {});
  until([
    ...ink.moves,
    field.animate([
      { clipPath: eye(0, 0.5), easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
      { clipPath: eye(cx * 0.9, 1.5), offset: slit / (slit + wide), easing: inOut },
      { clipPath: eye(cx * 1.45, Math.max(cy, h.height - cy) * 1.45) }, // past the corners
    ], { delay: from, duration: slit + wide, fill: "both" }),
    still.animate({ transform: [`translate(${dx}px, ${dy}px) scale(${Math.min(340, innerWidth * 0.6) / s.width})`, "none"] }, { delay: from + slit, duration: wide, easing: inOut, fill: "both" }),
    cue,
  ], () => {
    ink.clean();
    field.remove();
    root.classList.remove("opening", "writing", "words");
  });
}
function playAgain() {
  const ink = write(60, 0.62, true);
  until(ink.moves, ink.clean);
}
{
  const now = document.documentElement.classList;
  if (now.contains("opening")) playOpening();
  else if (now.contains("again") && $(".still").getBoundingClientRect().bottom > 64) playAgain(); // only if it is on screen
  else showLettering();
}
