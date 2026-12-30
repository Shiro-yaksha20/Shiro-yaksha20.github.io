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
function ring(from) {
  const panel = $(".contact"), box = panel.getBoundingClientRect(), at = from.getBoundingClientRect();
  panel.style.setProperty("--cx", `${at.left + at.width / 2 - box.left}px`);
  panel.style.setProperty("--cy", `${at.top + at.height / 2 - box.top}px`);
  panel.style.setProperty("--far", `${Math.hypot(box.width / 2, box.height) + 60}px`); // just past the corners, so it takes as long on a phone
  panel.classList.remove("rung");
  void panel.offsetWidth;
  panel.classList.add("rung");
}
const said = $(".copied");
let timer;
copy.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(copy.dataset.email);
  } catch {
    location.href = `mailto:${copy.dataset.email}`;
    return;
  }
  ring(copy);
  copy.classList.add("done");
  said.textContent = "Email address copied";
  clearTimeout(timer);
  timer = setTimeout(() => { copy.classList.remove("done"); said.textContent = ""; }, 2200);
});

/* ---------- A tiny game: drop eight servers onto the rack. What hangs over is cut off ---------- */
{
  const rack = $(".rack"), button = $("button", rack), canvas = $("canvas", rack), says = $("p", rack), c = canvas.getContext("2d");
  const FULL = 8, H = 22, SNAP = 6;
  let W, HT, unit, stack, cuts, t, clock = 0, last = 0, held = false, over, flawless, ended, visible = false, frame;
  rack.hidden = false;
  const reset = () => { stack = []; cuts = []; t = 0; over = ""; flawless = true; };
  const top = () => stack.at(-1) ?? { x: 0, w: unit };
  // The words ride just above the servers
  const lift = () => { says.style.transform = `translateY(${HT - 62 - stack.length * H}px)`; };
  // The first server swings to rest in the middle, the others keep going, a little faster each time
  const swing = () => {
    const far = Math.min(120, (W - unit) / 2), n = stack.length;
    return n ? (n % 2 ? -far : far) * Math.cos(t * (1.8 + n * 0.18)) : far * Math.cos(t * 2.2) * Math.max(0, 1 - t / 6);
  };
  function drop() {
    if (over) {
      if (clock - ended < 0.5) return; // a hurried tap should not wipe the result
      reset();
      says.textContent = `0 of ${FULL}`;
      lift();
      return;
    }
    const under = top(), x = swing(), off = x - under.x, side = Math.sign(off), perfect = Math.abs(off) <= SNAP, w = perfect ? under.w : under.w - Math.abs(off);
    const y = stack.length * H;
    t = 0;
    if (w <= 4) {
      cuts.push({ x, y, w: under.w, side, at: clock });
      over = "lost";
      says.textContent = stack.length ? `Missed at ${stack.length} of ${FULL}. Tap to go again.` : "Missed. Tap to go again.";
    } else {
      const mid = perfect ? under.x : under.x + off / 2;
      stack.push({ x: mid, w, at: clock, perfect });
      if (!perfect) { flawless = false; cuts.push({ x: mid + side * under.w / 2, y, w: under.w - w, side, at: clock }); }
      if (stack.length < FULL) says.textContent = `${stack.length} of ${FULL}${perfect ? ", spot on" : ""}`;
      else {
        over = "won";
        says.textContent = flawless ? "Eight out of eight, all perfect." : "All eight are up. Now a real one?";
        if (!calm) ring(button);
      }
    }
    if (over) ended = clock;
    lift();
  }
  function server(x, bottom, w, light) {
    c.fillStyle = ink;
    c.beginPath();
    c.roundRect(x - w / 2, HT - bottom - H + 2, w, H - 2, 3);
    c.fill();
    c.fillStyle = field;
    const y = HT - bottom - H / 2 + 1, left = x - w / 2, body = c.globalAlpha;
    c.globalAlpha = body * light;
    if (w > 14) { c.beginPath(); c.arc(left + 10, y, 2.5, 0, 7); c.fill(); }
    c.globalAlpha = body * 0.4;
    for (let i = left + w - 10; i > left + 24 && i > left + w - 46; i -= 6) c.fillRect(i, y - 4, 2, 8);
    c.globalAlpha = body;
  }
  let ink, field;
  function draw() {
    const style = getComputedStyle(canvas);
    ink = style.color;
    field = style.getPropertyValue("--field");
    c.clearRect(0, 0, W, HT);
    c.save();
    c.translate(W / 2, 0);
    c.fillStyle = ink;
    c.fillRect(-unit / 2 - 12, HT - 4, unit + 24, 4);
    c.translate(0, -5);
    stack.forEach((s, i) => {
      const age = clock - s.at, fall = Math.max(0, 1 - age / 0.12), dip = i === stack.length - 1 ? 0 : Math.max(0, 1 - Math.abs(clock - stack.at(-1).at - 0.17) / 0.07) * 1.5;
      // Lights come on after landing, flicker now and then, and run up the rack when it is full
      let light = age < 0.3 ? 0.25 : Math.sin(clock * (5 + i * 1.7) + i * 9) > 0.93 ? 0.3 : 1;
      if (over === "won") light = clock - ended < 0.35 + i * 0.09 ? 0.2 : 1;
      c.globalAlpha = over === "lost" ? 0.55 : 1;
      server(s.x, i * H + fall * fall * 12 - dip, s.w, over === "lost" ? 0.2 : light);
      if (s.perfect && age > 0.12 && age < 0.55) { // spot on: a line shoots out along the seam
        const p = (age - 0.12) / 0.43, reach = s.w / 2 + 34 * (1 - (1 - p) ** 3);
        c.globalAlpha = 1 - p;
        c.fillRect(s.x - reach, HT - i * H - 1, reach * 2, 2);
      }
    });
    cuts = cuts.filter((p) => clock - p.at < 0.8);
    cuts.forEach((p) => {
      const age = clock - p.at;
      c.save();
      c.globalAlpha = 1 - age / 0.8;
      c.translate(p.x + p.side * age * 60, HT - p.y - H / 2 + age * age * 500);
      c.rotate(p.side * age * 1.6);
      c.fillStyle = ink;
      c.beginPath();
      c.roundRect(-p.w / 2, 1 - H / 2, p.w, H - 2, 3);
      c.fill();
      c.restore();
    });
    c.globalAlpha = 1;
    if (!over) server(swing(), stack.length * H + 12, top().w, 1);
    c.restore();
  }
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    if (!held) t += dt;
    draw();
    frame = visible ? requestAnimationFrame(tick) : 0;
  }
  new ResizeObserver(() => {
    const was = unit;
    W = button.clientWidth;
    HT = button.clientHeight;
    unit = Math.min(160, W * 0.42);
    stack.forEach((s) => { s.x *= unit / was; s.w *= unit / was; }); // a turned phone keeps its rack
    const sharp = Math.min(3, devicePixelRatio);
    canvas.width = W * sharp;
    canvas.height = HT * sharp;
    c.scale(sharp, sharp);
    lift();
    draw();
  }).observe(button);
  reset();
  if (calm) { // no movement: the rack simply stands there, finished
    button.disabled = true;
    says.hidden = true;
    over = "won";
    clock = 9;
    ended = 0;
    new ResizeObserver(() => { stack = Array.from({ length: FULL }, () => ({ x: 0, w: unit, at: 0 })); draw(); }).observe(button);
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => setTimeout(draw, 50));
  } else {
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    }).observe(button);
    // It stops under your finger and falls when you let go, so scrolling past never drops one
    button.addEventListener("pointerdown", () => { held = true; });
    ["pointerup", "pointercancel", "pointerleave"].forEach((e) => button.addEventListener(e, () => { held = false; }));
    button.addEventListener("click", drop);
  }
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
