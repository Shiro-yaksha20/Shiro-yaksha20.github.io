import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { createStages } from "./stage.js";

gsap.registerPlugin(ScrollTrigger);
const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Smooth scrolling ---------- */
if (!calm) {
  const lenis = new Lenis({ lerp: 0.12, anchors: { offset: -72 } });
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  window.addEventListener("dialogchange", (e) => (e.detail ? lenis.stop() : lenis.start()));
}

/* ---------- 3D objects, turned by the scroll ---------- */
// Without WebGL the still pictures in the page stay in place.
const start = async () => {
  await document.fonts.load('500 20px "Zen Kaku Gothic New"');
  await document.fonts.load('700 20px "Zen Kaku Gothic New"');
  let show;
  try {
    show = createStages([...document.querySelectorAll(".stage")]);
  } catch {
    return;
  }
  for (const stage of show.stages) {
    const { scene } = stage.el.dataset;
    if (calm) {
      stage.p = { name: 0.3, server: 0.25 }[scene] ?? 0.55;
      continue;
    }
    const set = (p) => { stage.p = p; stage.dirty = true; };
    if (scene === "name") {
      const intro = { p: -0.35 };
      set(intro.p);
      gsap.to(intro, { p: 0.12, duration: 1.4, ease: "power3.out", onUpdate: () => set(intro.p) });
      ScrollTrigger.create({ trigger: stage.el, start: "top top", end: "bottom top", onUpdate: (t) => { gsap.killTweensOf(intro); set(0.12 + t.progress * 0.88); } });
      if (matchMedia("(hover: hover)").matches) {
        const turn = gsap.quickTo(stage, "tilt", { duration: 0.9, ease: "power3.out", onUpdate: () => { stage.dirty = true; } });
        addEventListener("pointermove", (e) => stage.visible && turn((e.clientX / innerWidth - 0.5) * 0.3), { passive: true });
      }
    } else if (scene === "server") {
      const steps = stage.el.closest(".server").querySelector(".steps");
      ScrollTrigger.create({ trigger: steps, start: "top 40%", end: "bottom 75%", onUpdate: (t) => set(t.progress) });
    } else {
      ScrollTrigger.create({ trigger: stage.el, start: "top bottom", end: "bottom top", onUpdate: (t) => set(t.progress) });
    }
  }
  gsap.ticker.add(show.frame);
  window.stages = show.stages;
};
start();

/* ---------- The name slides up into the menu ---------- */
const brand = document.querySelector(".brand");
const title = document.querySelector("h1");
gsap.matchMedia().add("(min-width: 900px) and (hover: hover) and (prefers-reduced-motion: no-preference)", () => {
  root.classList.add("name-travels");
  const travel = () => {
    const a = title.getBoundingClientRect();
    const b = brand.getBoundingClientRect();
    const size = (el) => parseFloat(getComputedStyle(el).fontSize);
    return { x: b.left - a.left, y: a.top + scrollY, by: b.top, scale: size(brand) / size(title) };
  };
  const end = () => innerHeight * 0.7;
  let t;
  const tween = gsap.fromTo(title, { x: 0, y: 0, scale: 1 }, {
    x: () => (t = travel()).x,
    y: () => end() + t.by - t.y,
    scale: () => t.scale,
    ease: "none",
    transformOrigin: "0 0",
    scrollTrigger: { start: 0, end, scrub: true, invalidateOnRefresh: true, onUpdate: (s) => root.classList.toggle("name-arrived", s.progress === 1) },
  });
  const rest = gsap.to(".rest", { opacity: 0, ease: "none", scrollTrigger: { start: 0, end: () => innerHeight * 0.28, scrub: true } });
  return () => { tween.kill(); rest.kill(); root.classList.remove("name-travels", "name-arrived"); };
});
if (!root.classList.contains("name-travels")) {
  new IntersectionObserver(([e]) => root.classList.toggle("name-arrived", !e.isIntersecting), { rootMargin: "-64px 0px 0px" }).observe(title);
}

/* ---------- The contact panel is drawn up like a curtain ---------- */
if (!calm) {
  gsap.fromTo(".contact", { clipPath: "inset(18% 6% 0% 6% round 28px)" }, {
    clipPath: "inset(0% 0% 0% 0% round 0px)", ease: "none",
    scrollTrigger: { trigger: ".contact", start: "top bottom", end: "top 25%", scrub: true },
  });
}

/* ---------- Screens open from their own thumbnail ---------- */
const dialog = document.querySelector("dialog");
const big = dialog.querySelector("img");
let opener;
const morph = (change, from, to) => {
  if (calm || !document.startViewTransition) return change();
  from.style.viewTransitionName = "screen";
  const v = document.startViewTransition(() => {
    from.style.viewTransitionName = "";
    change();
    to.style.viewTransitionName = "screen";
  });
  v.finished.finally(() => { to.style.viewTransitionName = ""; });
};
document.querySelectorAll(".screens button").forEach((button) => {
  button.addEventListener("click", async () => {
    opener = button.querySelector("img");
    big.src = opener.currentSrc || opener.src;
    big.alt = opener.alt;
    await big.decode().catch(() => {});
    morph(() => { dialog.showModal(); dispatchEvent(new CustomEvent("dialogchange", { detail: true })); }, opener, big);
  });
});
const close = () => morph(() => { dialog.close(); dispatchEvent(new CustomEvent("dialogchange", { detail: false })); }, big, opener);
dialog.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
dialog.addEventListener("click", close);

/* ---------- Copying the address turns the button into a tick ---------- */
const copy = document.querySelector(".copy");
const said = document.querySelector(".copied");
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

/* ---------- Menu highlight follows the section you are in ---------- */
document.querySelectorAll("nav a").forEach((link) => {
  ScrollTrigger.create({
    trigger: link.hash, start: "top 50%", end: "bottom 50%",
    onToggle: ({ isActive }) => (isActive ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current")),
  });
});
ScrollTrigger.create({ trigger: ".contact", start: "top 40px", end: "bottom top", toggleClass: { targets: root, className: "on-deep" } });
addEventListener("load", () => ScrollTrigger.refresh());
