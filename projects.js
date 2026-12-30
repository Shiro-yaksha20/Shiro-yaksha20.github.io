// Everything on the front page below its lettering
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const press = (list, on) => list.forEach((b) => b.setAttribute("aria-pressed", b === on));
const replay = (el) => { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); };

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
  if (!diagram.isConnected) return; // this side of the site is put away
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
  const heads = new IntersectionObserver((entries) => entries.forEach(({ isIntersecting, target }) => {
    if (isIntersecting) { heads.unobserve(target); target.classList.add("seen"); }
  }), { rootMargin: "0px 0px -48px" });
  $$(".index h2, .lead h2").forEach((h) => { h.classList.add("inks"); heads.observe(h); });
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
