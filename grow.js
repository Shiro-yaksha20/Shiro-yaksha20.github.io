// A project's panel on the front page grows into that project's page, and shrinks back on the way home.
// On a project's page, the panel of the next project does the same.
// The browser does the movement; this only says which panel belongs to which page. Without support, links just open.
{
  const clean = (url) => new URL(url, location.href).pathname.replace(/\.html$/, "");
  const name = (transition, other) => {
    if (document.documentElement.classList.contains("opening")) return transition.skipTransition(); // the opening has its own entrance
    const project = document.querySelector(`.onward:has(a[href="${clean(other)}"])`) ?? document.querySelector(".case-top") ?? document.querySelector(`.project:has(.open[href="${clean(other)}"])`);
    if (!project) return;
    const panel = project.querySelector(".stage") ?? project;
    const parts = [[document.querySelector("header"), "bar"], [panel, "panel"], [panel.querySelector(":scope > img, .shot img"), "picture"]].filter(([el]) => el);
    parts.forEach(([el, as]) => { el.style.viewTransitionName = as; });
    transition.finished.finally(() => parts.forEach(([el]) => { el.style.viewTransitionName = ""; }));
  };
  addEventListener("pageswap", (e) => { if (e.viewTransition && e.activation) name(e.viewTransition, e.activation.entry.url); });
  addEventListener("pagereveal", (e) => { const from = globalThis.navigation?.activation?.from?.url; if (e.viewTransition && from) name(e.viewTransition, from); });
}
