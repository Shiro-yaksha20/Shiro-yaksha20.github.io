const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const press = (list, on) => list.forEach((b) => b.setAttribute("aria-pressed", b === on));
const replay = (el) => { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); };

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
}

/* ---------- Opening: 夜叉 is written stroke by stroke on a small tile, which grows into the slab ---------- */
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
function playOpening() {
  const root = document.documentElement, hero = $(".hero"), still = $(".still");
  const h = hero.getBoundingClientRect(), s = still.getBoundingClientRect();
  const w = Math.min(380, innerWidth * 0.72), tall = w * 0.62;
  const cx = h.width / 2, cy = Math.min(h.height, innerHeight - h.top) / 2;
  const tile = `inset(${cy - tall / 2}px ${cx - w / 2}px ${h.height - cy - tall / 2}px ${cx - w / 2}px round 10px)`;
  const dx = h.left + cx - (s.left + s.width / 2), dy = h.top + cy - (s.top + s.height / 2);
  const out = "cubic-bezier(0.23, 1, 0.32, 1)", inOut = "cubic-bezier(0.77, 0, 0.175, 1)";

  const characters = $$("path", still);
  still.insertAdjacentHTML("afterbegin", brush.map((strokes, i) => `<mask id="ink${i}" maskUnits="userSpaceOnUse" x="-50" y="-920" width="1100" height="1100">${strokes.map(([width, d]) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${width}" stroke-linejoin="round" stroke-dasharray="2"/>`).join("")}</mask>`).join(""));
  characters.forEach((p, i) => p.setAttribute("mask", `url(#ink${i})`));
  let at = 180;
  const strokes = $$("mask path", still).map((p) => {
    const length = p.getTotalLength(), duration = 45 + length * 0.105; // long strokes take longer, as they do by hand
    p.style.strokeDasharray = length;
    const move = p.animate({ strokeDashoffset: [length, 0] }, { delay: at, duration, easing: "cubic-bezier(0.45, 0, 0.3, 1)", fill: "both" });
    at += duration * 0.86;
    return move;
  });
  const grow = { delay: at + 120, duration: 850, easing: inOut, fill: "both" };
  const moves = [
    hero.animate({ opacity: [0, 1] }, { duration: 250, easing: out, fill: "both" }),
    ...strokes,
    hero.animate({ clipPath: [tile, "inset(0px 0px 0px 0px round 10px)"] }, grow),
    still.animate({ transform: [`translate(${dx}px, ${dy}px) scale(${w * 0.68 / s.width})`, "none"] }, grow),
  ];
  const cue = hero.animate(null, grow.delay + 560); // the headline comes in as the slab lands
  cue.finished.then(() => root.classList.add("words"), () => {});

  const skips = ["pointerdown", "wheel", "keydown"];
  let over = false;
  const done = () => {
    if (over) return;
    over = true;
    cue.cancel();
    skips.forEach((e) => removeEventListener(e, done));
    moves.forEach((m) => m.cancel());
    $$("mask", still).forEach((m) => m.remove());
    characters.forEach((p) => p.removeAttribute("mask"));
    root.classList.remove("opening", "words");
    showLettering();
  };
  skips.forEach((e) => addEventListener(e, done, { passive: true })); // anyone in a hurry skips it
  Promise.all(moves.map((m) => m.finished)).then(done, () => {});
}
if (document.documentElement.classList.contains("opening")) playOpening(); else showLettering();

/* ---------- Server map: the wires follow the boxes, the chosen route lights up ---------- */
const diagram = $(".diagram");
const wires = $(".wires");
const services = $$(".service");
let chosen = services[0];
function wire(from, to) {
  const o = diagram.getBoundingClientRect(), a = from.getBoundingClientRect(), b = to.getBoundingClientRect();
  if (b.left >= a.right) {
    const x1 = a.right - o.left, y1 = a.top + a.height / 2 - o.top, x2 = b.left - o.left, y2 = b.top + b.height / 2 - o.top, m = (x1 + x2) / 2;
    return `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`;
  }
  const x1 = a.left + a.width / 2 - o.left, y1 = a.bottom - o.top, x2 = b.left + b.width / 2 - o.left, y2 = b.top - o.top, m = (y1 + y2) / 2;
  return `M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2}`;
}
function route() {
  const vpn = $(".vpn"), group = chosen.closest(".group");
  const line = (cls, d) => `<path class="${cls}" pathLength="1" d="${d}"/>`;
  const staff = wire($(".staff"), vpn);
  wires.innerHTML = $$(".group").filter((g) => g !== group).map((g) => `<path d="${wire(vpn, g)}"/>`).join("")
    + [staff, wire(vpn, group)].map((d, i) => line("live", d) + (diagram.classList.contains("seen") ? line("pulse", d).replace("/>", ` style="animation-delay:${i * 0.5}s"/>`) : "")).join("");
}
services.forEach((service) => service.addEventListener("click", () => {
  chosen = service;
  press(services, service);
  $$("[data-about]").forEach((about) => { about.hidden = about.dataset.about !== service.dataset.service; if (!about.hidden) replay(about); });
  route();
}));
new ResizeObserver(route).observe(diagram);

/* ---------- Pictures of data play once, when they come into view ---------- */
// 703 rolls into place like a counter while the copies are cleared
function rollFigure() {
  $$(".figure span").forEach((digit, i) => {
    const last = +digit.textContent, steps = last + i * 10;
    digit.classList.add("roll");
    digit.innerHTML = Array.from({ length: steps + 1 }, (_, n) => `<i>${n % 10}</i>`).join("");
    const moves = [...digit.children].map((n) => n.animate({ transform: ["none", `translateY(-${steps}em)`] }, { duration: 1000 + i * 150, easing: "cubic-bezier(0.3, 0, 0.1, 1)", fill: "both" }));
    moves[0].finished.then(() => { digit.classList.remove("roll"); digit.textContent = last; }, () => {});
  });
}
const merged = $$(".change b").map((el) => ({ el, from: +el.previousElementSibling.textContent, to: +el.textContent }));
function countDown() {
  const start = performance.now();
  requestAnimationFrame(function tick(now) {
    const t = Math.min(1, Math.max(0, now - start) / 800), done = 1 - (1 - t) ** 3;
    merged.forEach(({ el, from, to }) => { el.textContent = Math.round(from + (to - from) * done); });
    if (t < 1) requestAnimationFrame(tick);
  });
}
const plays = new Map([[diagram, route], [$(".records"), rollFigure], [$(".assets"), countDown], [$(".printer"), null], [$("table"), null]]);
const seen = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
  if (!isIntersecting) return;
  seen.unobserve(target);
  target.classList.add("seen");
  plays.get(target)?.();
}), { rootMargin: "-35% 0px" }); // on reaching the middle of the screen, however tall the part is
if (!calm) {
  $$("tbody tr").forEach((row, i) => row.style.setProperty("--i", i));
  merged.forEach(({ el, from }) => { el.textContent = from; });
  plays.forEach((_, part) => { part.classList.add("waits"); seen.observe(part); });
} else plays.forEach((_, part) => part.classList.add("seen"));

/* ---------- Screens of an app ---------- */
$$(".viewer").forEach((viewer) => {
  const tabs = $$(".tabs button", viewer), screen = $("img", viewer), marker = $(".marker", viewer);
  // The marker glides to the chosen screen and takes its size
  const moveMarker = () => {
    const tab = $('[aria-pressed="true"]', viewer);
    marker.style.setProperty("--x", `${tab.offsetLeft}px`);
    marker.style.setProperty("--w", `${tab.offsetWidth}px`);
  };
  new ResizeObserver(moveMarker).observe(marker.parentElement);
  // Fetch the other screens as this part comes near, so a tap answers at once
  new IntersectionObserver((entries, me) => {
    if (!entries[0].isIntersecting) return;
    me.disconnect();
    tabs.forEach((tab) => { new Image().src = tab.dataset.src; });
  }, { rootMargin: "400px" }).observe(viewer);
  tabs.forEach((tab, i) => tab.addEventListener("click", async () => {
    const before = tabs.findIndex((t) => t.getAttribute("aria-pressed") === "true");
    if (i === before) return;
    screen.style.setProperty("--from", i > before ? "20px" : "-20px"); // it comes from the side you tapped
    press(tabs, tab);
    moveMarker();
    const next = new Image();
    next.src = tab.dataset.src;
    await next.decode().catch(() => {});
    if (tab.getAttribute("aria-pressed") !== "true") return; // another one was picked meanwhile
    Object.assign(screen, { src: next.src, alt: tab.dataset.alt, width: tab.dataset.w, height: tab.dataset.h });
    replay(screen);
  }));
});

/* ---------- A spreadsheet row and its printed label ---------- */
const sheetRows = $$(".sheet button");
const label = $(".label");
sheetRows.forEach((row) => { row.addEventListener("pointerenter", () => { new Image().src = `images/label-${row.dataset.label}.webp`; }, { once: true }); });
sheetRows.forEach((row) => row.addEventListener("click", async () => {
  press(sheetRows, row);
  const next = new Image();
  next.src = `images/label-${row.dataset.label}.webp`;
  await next.decode().catch(() => {});
  if (row.getAttribute("aria-pressed") !== "true") return; // another one was picked meanwhile
  label.src = next.src;
  label.alt = `Printed label for ${$("b", row).textContent}, with its QR code`;
  label.getAnimations().forEach((a) => { a.currentTime = 0; a.play(); }); // print it again
}));

/* ---------- Screens open in full size ---------- */
const dialog = $("dialog");
const large = $("img", dialog);
let opened; // the small picture it came from
// The small picture grows into the large one and shrinks back, where the browser can do that
function morph(from, to, change) {
  if (calm || !document.startViewTransition) return change();
  from.style.viewTransitionName = "screen";
  const move = document.startViewTransition(() => {
    from.style.viewTransitionName = "";
    change();
    to.style.viewTransitionName = "screen";
  });
  move.ready.catch(() => {}); // a quick second tap skips the movement, never the change
  move.finished.finally(() => { to.style.viewTransitionName = ""; });
}
$$(".shot").forEach((shot) => shot.addEventListener("click", async () => {
  opened = $("img", shot);
  Object.assign(large, { src: opened.src, alt: opened.alt });
  await large.decode().catch(() => {});
  if (!dialog.open) morph(opened, large, () => { if (!dialog.open) dialog.showModal(); $(".pan").scrollTo(0, 0); });
}));
const shut = () => { if (dialog.open) morph(large, opened, () => dialog.close()); };
dialog.addEventListener("click", shut);
dialog.addEventListener("cancel", (e) => { e.preventDefault(); shut(); });

/* ---------- Copying the address shows a tick ---------- */
const copy = $(".copy");
const said = $(".copied");
let timer;
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copy.dataset.email);
  } catch {
    location.href = `mailto:${copy.dataset.email}`;
    return;
  }
  const panel = $(".contact"), box = panel.getBoundingClientRect(), button = copy.getBoundingClientRect();
  panel.style.setProperty("--cx", `${button.left + button.width / 2 - box.left}px`);
  panel.style.setProperty("--cy", `${button.top + button.height / 2 - box.top}px`);
  panel.style.setProperty("--far", `${Math.hypot(box.width / 2, box.height) + 60}px`); // just past the corners, so it takes as long on a phone
  panel.classList.remove("rung");
  void panel.offsetWidth;
  panel.classList.add("rung");
  copy.classList.add("done");
  said.textContent = "Email address copied";
  clearTimeout(timer);
  timer = setTimeout(() => { copy.classList.remove("done"); said.textContent = ""; }, 2200);
});

/* ---------- The seal: hover or hold it, the dots are drawn in, then it breaks and the page blows apart for a moment ---------- */
if (!calm) {
  const panel = $(".contact"), seal = $(".seal"), title = $("h2", panel), canvas = document.createElement("canvas"), c = canvas.getContext("2d");
  const LOAD = 1.9, FREEZE = 0.13, BLAST = 3, GAP = 12;
  const mouse = { x: 0, y: 0, tx: 0, ty: 0, on: false, power: 0 };
  let held = false, spent = false, load = 0, freeze = 0, blast = -1, last = 0, frame = 0, near = [], W, H, X, Y, letters = [];
  panel.prepend(canvas);
  seal.hidden = $(".warning").hidden = false;
  title.innerHTML = title.textContent.split(" ").map((word) => `<span>${word}</span>`).join(" ");
  const ease = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

  function measure() {
    const box = panel.getBoundingClientRect(), sharp = Math.min(2, devicePixelRatio);
    [W, H] = [box.width, box.height];
    X = seal.offsetLeft + seal.offsetWidth / 2;
    Y = seal.offsetTop + seal.offsetHeight / 2;
    canvas.width = W * sharp;
    canvas.height = H * sharp;
    c.scale(sharp, sharp);
    near = $$("h2 span, p:not(.actions, .copied), .actions > *", panel).map((el) => {
      const b = el.getBoundingClientRect(), dx = X - (b.left + b.width / 2 - box.left), dy = Y - (b.top + b.height / 2 - box.top), d = Math.hypot(dx, dy) || 1;
      return { el, dx: dx / d, dy: dy / d };
    });
  }
  // 夜叉 as dots, each with a place in the lettering and a place it is thrown to first
  function compose() {
    const w = Math.min(W * 0.84, 600), step = Math.max(4.5, w / 100), cols = Math.round(w / step), rows = Math.round(cols / 2);
    const small = new OffscreenCanvas(cols, rows).getContext("2d");
    small.scale(cols / 2000, cols / 2000);
    small.translate(0, 870);
    $$(".still path").forEach((path, i) => { small.save(); small.translate(i * 1000, 0); small.fill(new Path2D(path.getAttribute("d"))); small.restore(); });
    const { data } = small.getImageData(0, 0, cols, rows);
    letters = [];
    for (let i = 0; i < cols * rows; i++) if (data[i * 4 + 3] > 120) {
      const angle = Math.random() * 7, far = (0.25 + Math.random() * 0.75) * Math.max(W, H) * 0.6;
      letters.push({ x: (W - w) / 2 + (i % cols + 0.5) * step, y: (H - w / 2) / 2 + (Math.floor(i / cols) + 0.5) * step, ax: X + Math.cos(angle) * far, ay: Y + Math.sin(angle) * far, wait: Math.random() * 0.25, r: step * 0.4 });
    }
  }
  function breakSeal() {
    const at = seal.getBoundingClientRect(), x = at.left + at.width / 2, y = at.top + at.height / 2, root = document.documentElement;
    blast = 0;
    compose();
    root.classList.add("blasting");
    const pieces = $$("header > .brand, nav a, header > .button, .title > *, .cell > *, .contact h2 span, .contact > p:not(.actions), .contact .actions > *, .seal, footer > p:first-child, footer a").map((el) => [el, el.getBoundingClientRect()]).filter(([, b]) => b.width && b.bottom > 0 && b.top < innerHeight);
    const flights = pieces.map(([el, b]) => {
      const dx = b.left + b.width / 2 - x, dy = b.top + b.height / 2 - y, d = Math.hypot(dx, dy) || 1, far = 200 + Math.random() * 160;
      const away = `translate(${dx / d * far}px, ${(d < 2 ? -1 : dy / d) * far}px) rotate(${(Math.random() - 0.5) * 50}deg)`, wait = Math.min(0.05, d / 14000);
      return el.animate([
        { transform: "none", opacity: 1, offset: 0 },
        { transform: "none", opacity: 1, offset: wait, easing: "cubic-bezier(0.1, 0.7, 0.3, 1)" },
        { transform: away, opacity: 0, offset: wait + 0.15 },
        { transform: away, opacity: 0, offset: 0.72 + wait, easing: "cubic-bezier(0.3, 1.25, 0.5, 1)" },
        { transform: "none", opacity: 1, offset: 1 },
      ], BLAST * 1000).finished;
    });
    $("main").animate({ transform: Array.from({ length: 12 }, (_, i) => { const k = (1 - i / 11) ** 2 * 11; return `translate(${Math.sin(i * 2.4) * k}px, ${Math.cos(i * 3.1) * k}px)`; }) }, 420); // hard at first, gone quickly
    Promise.allSettled(flights).then(() => root.classList.remove("blasting"));
  }
  function draw() {
    const ink = getComputedStyle(panel).color, wave = blast * 1150, out = blast >= 0;
    const pull = out ? 0 : (load / LOAD) ** 1.6, dim = out ? 1 - 0.6 * ease(blast / 0.5) * (1 - ease((blast - 2.3) / 0.7)) : 1;
    c.clearRect(0, 0, W, H);
    c.fillStyle = c.strokeStyle = ink;
    const strong = new Path2D();
    c.beginPath();
    for (let gx = ((W - GAP) / 2) % GAP + GAP / 2 - GAP; gx < W + GAP; gx += GAP) for (let gy = GAP / 2; gy < H; gy += GAP) {
      const dx = gx - X, dy = gy - Y, d = Math.hypot(dx, dy) || 1;
      let to = d, turn = 0, r = 1.15, path = c, mx = 0, my = 0;
      if (out) {
        const hit = Math.max(0, 1 - Math.abs(d - wave) / 90);
        to = d + hit * 26;
        r += hit * 1.7;
        if (hit > 0.05) path = strong;
      } else {
        const near = Math.exp(-d / 170) * pull;
        to = Math.max(Math.min(d, 40), d * (1 - 0.8 * near));
        turn = near * 1.5;
        r += near * 1.9;
        if (near > 0.06) path = strong;
        if (mouse.power > 0.01) { // the dots make room for the mouse
          const ex = gx - mouse.x, ey = gy - mouse.y, e = Math.hypot(ex, ey) || 1, push = Math.max(0, 1 - e / 110) ** 2 * mouse.power * (1 - pull);
          mx = ex / e * push * 16;
          my = ey / e * push * 16;
          r += push * 1.3;
          if (push > 0.05) path = strong;
        }
      }
      const cos = Math.cos(turn), sin = Math.sin(turn), k = to / d, px = X + (dx * cos - dy * sin) * k + mx, py = Y + (dx * sin + dy * cos) * k + my;
      path.moveTo(px + r, py);
      path.arc(px, py, r, 0, 7);
    }
    c.globalAlpha = 0.22 * dim;
    c.fill();
    c.globalAlpha = out ? Math.max(0.25, 1 - blast) : 0.3 + 0.4 * pull;
    c.fill(strong);
    if (out) {
      const leave = ease((blast - 2.15) / 0.6);
      c.globalAlpha = Math.min(1, blast * 6) * (1 - leave);
      c.beginPath();
      letters.forEach((p) => { // thrown out, gathered into 夜叉, then let go
        const thrown = ease(blast / 0.5), home = ease((blast - 0.3 - p.wait) / 0.65);
        const x = X + (p.ax - X) * thrown, y = Y + (p.ay - Y) * thrown, px = x + (p.x - x) * home + (p.x - W / 2) * leave * 0.25, py = y + (p.y - y) * home + leave * 30;
        c.moveTo(px + p.r, py);
        c.arc(px, py, p.r, 0, 7);
      });
      c.fill();
    } else if (load > 0) {
      c.globalAlpha = 1;
      c.lineWidth = 2.5;
      c.lineCap = "round";
      c.beginPath();
      c.arc(X, Y, 50, -Math.PI / 2, -Math.PI / 2 + load / LOAD * Math.PI * 2);
      c.stroke();
    }
    c.globalAlpha = 1;
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (blast >= 0) {
      blast += dt;
      if (blast > BLAST) { blast = -1; load = 0; }
    } else if (freeze > 0) { // everything stops for a blink before it goes
      freeze -= dt;
      if (freeze <= 0) { lean(0); breakSeal(); }
    } else {
      load = held ? Math.min(LOAD, load + dt) : Math.max(0, load - dt * 8); // fills evenly, drops at once
      lean(load / LOAD);
      if (load >= LOAD) { held = false; spent = true; freeze = FREEZE; seal.style.transform = "scale(0.72)"; }
    }
    mouse.power += ((mouse.on && blast < 0 ? 1 : 0) - mouse.power) * Math.min(1, dt * 7);
    mouse.x += (mouse.tx - mouse.x) * Math.min(1, dt * 12);
    mouse.y += (mouse.ty - mouse.y) * Math.min(1, dt * 12);
    draw();
    if (held || load > 0 || blast >= 0 || mouse.on || mouse.power > 0.01) { frame = requestAnimationFrame(tick); return; }
    frame = 0;
    lean(0);
    mouse.power = 0;
    panel.classList.remove("awake");
    c.clearRect(0, 0, W, H);
  }
  // Before the blast the page leans in towards the seal, which shakes harder and harder
  function lean(k) {
    const jolt = () => (Math.random() - 0.5) * k * k * 8, pull = k * k * 12;
    seal.style.transform = k ? `translate(${jolt()}px, ${jolt()}px) scale(${1 - k * 0.12})` : "";
    near.forEach(({ el, dx, dy }) => { el.style.translate = k ? `${dx * pull + jolt() / 6}px ${dy * pull + jolt() / 6}px` : ""; });
  }
  function wake() {
    if (frame) return;
    measure();
    panel.classList.add("awake");
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  const hold = () => {
    if (held || spent || blast >= 0 || freeze > 0) return;
    held = true;
    wake();
  };
  const letGo = () => { held = false; };
  const over = (e) => { const b = seal.getBoundingClientRect(); return e.clientX >= b.left - 8 && e.clientX <= b.right + 8 && e.clientY >= b.top - 8 && e.clientY <= b.bottom + 8; };
  // Once it has gone off, it needs a fresh visit: a resting mouse does not set it off again
  addEventListener("pointermove", (e) => {
    if (held && !over(e)) letGo(); // a finger that slides off calls it off
    if (spent && blast < 0 && freeze <= 0 && !over(e)) spent = false;
  });
  ["pointerup", "keyup"].forEach((e) => addEventListener(e, (event) => { if (event.pointerType !== "mouse") letGo(); }));
  panel.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const b = panel.getBoundingClientRect();
    mouse.tx = e.clientX - b.left;
    mouse.ty = e.clientY - b.top;
    if (!mouse.on) { [mouse.x, mouse.y] = [mouse.tx, mouse.ty]; mouse.on = true; }
    wake();
  });
  panel.addEventListener("pointerleave", () => { mouse.on = false; });
  new ResizeObserver(() => { if (frame && blast < 0) measure(); }).observe(panel);
  seal.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") hold(); });
  const press = () => { spent = false; hold(); };
  seal.addEventListener("pointerdown", press);
  seal.addEventListener("keydown", (e) => { if (!e.repeat && (e.key === " " || e.key === "Enter")) press(); });
  ["pointerleave", "pointercancel", "blur"].forEach((e) => seal.addEventListener(e, letGo));
  seal.addEventListener("contextmenu", (e) => e.preventDefault());
}

/* ---------- The menu marks the section you are in ---------- */
const nav = $("nav");
function markMenu() {
  const link = $("[aria-current]", nav);
  if (link) {
    nav.style.setProperty("--x", `${link.offsetLeft}px`);
    nav.style.setProperty("--w", `${link.offsetWidth}px`);
    void nav.offsetWidth; // the first time it appears in place, after that it glides
  }
  nav.classList.toggle("on", !!link);
}
const here = new IntersectionObserver((entries) => {
  entries.forEach((e) => {
    const link = $(`nav a[href="#${e.target.id}"]`);
    if (e.isIntersecting) link.setAttribute("aria-current", "true"); else link.removeAttribute("aria-current");
  });
  markMenu();
}, { rootMargin: "-45% 0px -55%" });
$$(".group-of, .block").forEach((part) => here.observe(part));
new ResizeObserver(markMenu).observe(nav);
