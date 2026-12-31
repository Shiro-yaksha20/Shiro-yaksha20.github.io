// Moves elements to a new place in the page and lets them travel there from the old one
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
function flip(items, change, wait = 0) {
  const before = new Map(items.map((el) => [el, el.getBoundingClientRect()]));
  change();
  if (calm) return;
  items.forEach((el, i) => {
    const a = before.get(el), b = el.getBoundingClientRect();
    el.getAnimations().forEach((move) => move.cancel());
    el.animate({ transform: [`translate(${a.left - b.left}px, ${a.top - b.top}px)`, "none"] }, { duration: 420, delay: i * wait, easing: "cubic-bezier(0.77, 0, 0.175, 1)", fill: "backwards" });
  });
}
const button = document.querySelector(".scan"), found = document.querySelector(".found"), items = [...found.children], ends = { goes: document.querySelector(".goes ul"), stays: document.querySelector(".stays ul") };
let sorted = false;
button.addEventListener("click", () => {
  sorted = !sorted;
  flip(items, () => {
    items.forEach((i) => (sorted ? ends[i.dataset.end] : found).append(i));
    document.querySelector(".sorter").classList.toggle("sorted", sorted);
  }, 25);
  button.textContent = sorted ? "Start over" : "Scan";
});
