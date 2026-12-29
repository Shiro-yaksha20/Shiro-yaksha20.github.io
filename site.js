const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const press = (list, on) => list.forEach((b) => b.setAttribute("aria-pressed", b === on));
const replay = (el) => { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); };

/* ---------- 夜叉 drawn in dots, which swell under the pointer ---------- */
const mark = $(".mark");
const canvas = $("canvas", mark);
const ctx = canvas.getContext("2d");
const glyphs = $$("path", mark).map((p) => new Path2D(p.getAttribute("d")));
let step = 9; // finer dots for smaller lettering, so no stroke is lost
let dots = [], started = 0, pointer = null, heat = 0, running = false;

function measure() {
  const { width, height } = mark.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const box = $(".still").getBoundingClientRect();
  const left = box.left - mark.getBoundingClientRect().left;
  const top = box.top - mark.getBoundingClientRect().top;
  const scale = 2000 / box.width; // the drawing is 2000 units wide, 1000 for each character
  step = Math.min(9, Math.max(4.5, box.width / 64));
  dots = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let y = step / 2; y < height; y += step) {
    for (let x = step / 2; x < width; x += step) {
      const u = (x - left) * scale, v = (y - top) * scale - 870;
      const inside = (u >= 0 && u < 1000 && ctx.isPointInPath(glyphs[0], u, v)) || (u >= 1000 && u < 2000 && ctx.isPointInPath(glyphs[1], u - 1000, v));
      dots.push(x, y, inside ? 1 : 0);
    }
  }
}
function draw(now) {
  const t = calm ? 9 : (now - started) / 1000;
  const dpr = Math.min(devicePixelRatio, 2);
  const { width, height } = { width: canvas.width / dpr, height: canvas.height / dpr };
  heat += ((pointer ? 1 : 0) - heat) * 0.12;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = getComputedStyle(mark).color;
  for (const layer of [0, 1]) {
    ctx.globalAlpha = layer ? 1 : 0.16;
    ctx.beginPath();
    for (let i = 0; i < dots.length; i += 3) {
      if (dots[i + 2] !== layer) continue;
      const x = dots[i], y = dots[i + 1];
      // On load a wave crosses from the left and leaves the characters behind
      const grown = Math.min(1, Math.max(0, (t * 1.5 - x / width) * 3));
      let r = (layer ? 3.1 : 0.9) * grown * step / 9;
      if (layer && grown < 1) r += Math.sin(grown * Math.PI) * 1.2;
      if (heat > 0.01 && last) {
        const d = Math.hypot(x - last.x, y - last.y);
        if (d < 130) r += (layer ? 1.3 : 1.7) * heat * (1 - d / 130);
      }
      if (r > 0.1) { ctx.moveTo(x + r, y); ctx.arc(x, y, r, 0, 7); }
    }
    ctx.fill();
  }
  // Still pictures cost nothing: the loop stops once nothing changes
  running = t < 1.2 || pointer || heat > 0.01;
  if (running) requestAnimationFrame(draw);
}
let last = null;
const wake = () => { if (!running) { running = true; requestAnimationFrame(draw); } };
measure();
started = performance.now();
wake();
mark.classList.add("drawn");
new ResizeObserver(() => { measure(); wake(); }).observe(mark);
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", wake);
if (!calm && matchMedia("(hover: hover)").matches) {
  const hero = $(".hero");
  hero.addEventListener("pointermove", (e) => { const b = mark.getBoundingClientRect(); pointer = last = { x: e.clientX - b.left, y: e.clientY - b.top }; wake(); });
  hero.addEventListener("pointerleave", () => { pointer = null; });
}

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
    + [staff, wire(vpn, group)].map((d, i) => line("live", d) + line("pulse", d).replace("/>", ` style="animation-delay:${i * 0.8}s"/>`)).join("");
}
services.forEach((service) => service.addEventListener("click", () => {
  chosen = service;
  press(services, service);
  $$("[data-about]").forEach((about) => { about.hidden = about.dataset.about !== service.dataset.service; if (!about.hidden) replay(about); });
  route();
}));
new ResizeObserver(route).observe(diagram);

/* ---------- Pictures of data play once, when they come into view ---------- */
const seen = new IntersectionObserver((entries) => entries.forEach((e) => {
  if (e.isIntersecting) { e.target.classList.add("seen"); seen.unobserve(e.target); }
}), { threshold: 0.5 });
$$(".results .cell").forEach((cell) => { cell.classList.add("waits"); seen.observe(cell); });

/* ---------- Billing screens ---------- */
const tabs = $$(".tabs button");
const screen = $(".billing .shot img");
const marker = $(".marker");
// The marker glides to the chosen screen and takes its size
function moveMarker() {
  const tab = $('[aria-pressed="true"]', marker.parentElement);
  for (const [name, value] of Object.entries({ x: tab.offsetLeft, y: tab.offsetTop, w: tab.offsetWidth, h: tab.offsetHeight })) marker.style.setProperty(`--${name}`, `${value}px`);
}
new ResizeObserver(moveMarker).observe(marker.parentElement);
// Fetch the other screens as this part comes near, so a tap answers at once
new IntersectionObserver((entries, me) => {
  if (!entries[0].isIntersecting) return;
  me.disconnect();
  tabs.forEach((tab) => { new Image().src = tab.dataset.src; });
}, { rootMargin: "400px" }).observe($(".billing"));
tabs.forEach((tab) => {
  tab.addEventListener("click", async () => {
    press(tabs, tab);
    moveMarker();
    const next = new Image();
    next.src = tab.dataset.src;
    await next.decode().catch(() => {});
    if (tab.getAttribute("aria-pressed") !== "true") return; // another one was picked meanwhile
    Object.assign(screen, { src: next.src, alt: tab.dataset.alt, width: tab.dataset.w, height: tab.dataset.h });
    replay(screen);
  });
});

/* ---------- A spreadsheet row and its printed label ---------- */
const sheetRows = $$(".sheet button");
const label = $(".label");
sheetRows.forEach((row) => row.addEventListener("click", () => {
  press(sheetRows, row);
  label.src = `images/label-${row.dataset.label}.webp`;
  label.alt = `Printed label for ${$("b", row).textContent}, with its QR code`;
  replay(label);
}));

/* ---------- Screens open in full size ---------- */
const dialog = $("dialog");
$$(".shot").forEach((shot) => shot.addEventListener("click", () => {
  const { src, alt } = $("img", shot);
  Object.assign($("img", dialog), { src, alt });
  dialog.showModal();
  $(".pan").scrollTo(0, 0);
}));
dialog.addEventListener("click", () => dialog.close());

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
  copy.classList.add("done");
  said.textContent = "Email address copied";
  clearTimeout(timer);
  timer = setTimeout(() => { copy.classList.remove("done"); said.textContent = ""; }, 2200);
});

/* ---------- The menu marks the section you are in ---------- */
const here = new IntersectionObserver((entries) => entries.forEach((e) => {
  const link = $(`nav a[href="#${e.target.id}"]`);
  if (e.isIntersecting) link.setAttribute("aria-current", "true"); else link.removeAttribute("aria-current");
}), { rootMargin: "-45% 0px -55%" });
$$(".block").forEach((block) => here.observe(block));
