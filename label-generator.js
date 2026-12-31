// One label, drawn the way the app draws it
const $ = (s) => document.querySelector(s), form = $(".maker"), sticker = $(".sticker"), slot = $(".sticker .qr");
const fit = (el) => { el.style.fontSize = ""; const size = parseFloat(getComputedStyle(el).fontSize); if (el.scrollWidth > el.clientWidth) el.style.fontSize = `${size * Math.max(0.3, el.clientWidth / el.scrollWidth) * 0.98}px`; };
const link = () => `https://example.com/assets/${encodeURIComponent(form.tag.value.trim())}`;
function draw() {
  const tag = form.tag.value.trim(), serial = form.serial.value.trim();
  $(".sticker .id").textContent = tag || "N/A";
  $(".sticker .serial").textContent = `S/N: ${serial || "N/A"}`;
  $(".sticker .firm").textContent = form.firm.value.trim();
  sticker.querySelectorAll(".id, .serial, .firm").forEach(fit);
  slot.replaceChildren();
  new QRCode(slot, { text: link(), width: 512, height: 512, correctLevel: QRCode.CorrectLevel.M });
  slot.removeAttribute("title");
  $(".leads").textContent = link();
}
form.addEventListener("input", draw);
form.addEventListener("submit", (e) => {
  e.preventDefault();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) sticker.animate({ transform: ["translateY(-101%)", "translateY(-68%)", "translateY(-68%)", "translateY(-34%)", "translateY(-34%)", "none"], offset: [0, 0.28, 0.35, 0.63, 0.7, 1] }, 760);
});
new ResizeObserver(draw).observe(sticker);
document.fonts.ready.then(draw);
