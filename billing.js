// A bill worked out with the app's own rules (app/services/billing_service.py), in whole paise
export const percentOf = (paise, percent) => Math.floor((paise * Math.round(percent * 100) + 5000) / 10000); // half up
export function bill(lines, kind, value, tax) {
  const subtotal = lines.reduce((sum, l) => sum + l.price * l.count, 0);
  const fail = (wrong) => ({ subtotal, wrong });
  if (![value, tax].every(Number.isFinite)) return fail("Discount and tax must be numbers.");
  if (value < 0) return fail("Discount value cannot be negative.");
  if (kind === "percent" && value > 100) return fail("Discount percent cannot exceed 100.");
  if (tax < 0 || tax > 100) return fail("Tax percent must be between 0 and 100.");
  const discount = kind === "percent" ? percentOf(subtotal, value) : Math.round(value * 100);
  if (discount > subtotal) return fail("Discount cannot exceed subtotal.");
  const taxed = percentOf(subtotal - discount, tax);
  return { subtotal, discount, tax: taxed, total: subtotal - discount + taxed };
}
// Central and state GST: two halves that add up to the whole, split as the app does it
export const splitGst = (paise) => { const down = Math.floor(paise / 2), central = paise % 2 ? down + (down % 2) : down; return [central, paise - central]; };
const money = (paise) => `₹${(paise / 100).toLocaleString("en-US", { minimumFractionDigits: 2 })}`; // 1,800.00, as the receipt prints it

if (globalThis.document) {
  const $ = (s, el = document) => el.querySelector(s);
  const rows = [...document.querySelectorAll(".menu li")].map((li) => ({ li, name: li.dataset.name, price: li.dataset.price * 100, count: +$("output", li).textContent }));
  const form = $(".terms"), out = (id) => $(`#${id}`);
  let shown = new Set(rows.filter((r) => r.count).map((r) => r.name));
  function draw() {
    const lines = rows.filter((r) => r.count);
    const value = form.value.value === "" ? 0 : +form.value.value, tax = form.tax.value === "" ? 0 : +form.tax.value;
    const sums = bill(lines, form.kind.value, value, tax);
    rows.forEach((r) => { $("output", r.li).textContent = r.count; $("button", r.li).disabled = !r.count; });
    out("lines").innerHTML = lines.map((r) => `<tr${shown.has(r.name) ? "" : ' class="new"'}><td>${r.name}</td><td>${r.count}</td><td>${money(r.price)}</td><td>${money(r.price * r.count)}</td></tr>`).join("") || '<tr class="empty"><td colspan="4">Add a service to start the bill.</td></tr>';
    shown = new Set(lines.map((r) => r.name));
    $(".wrong").textContent = sums.wrong ?? "";
    out("subtotal").textContent = money(sums.subtotal);
    out("discount").parentElement.hidden = !sums.discount;
    out("discount").textContent = `−${money(sums.discount ?? 0)}`;
    if (!sums.wrong) { // with no tax on it, the app prints a plain receipt
      out("title").textContent = sums.tax ? "TAX INVOICE" : "RECEIPT";
      document.querySelectorAll(".gst").forEach((el) => { el.hidden = !sums.tax; });
      out("plain").hidden = !!sums.tax;
      out("half").textContent = out("other").textContent = +(tax / 2).toFixed(3);
    }
    const [central, state] = splitGst(sums.tax ?? 0);
    out("taxable").textContent = sums.wrong ? "–" : money(sums.subtotal - sums.discount);
    out("cgst").textContent = sums.wrong ? "–" : money(central);
    out("sgst").textContent = sums.wrong ? "–" : money(state);
    out("total").textContent = sums.wrong ? "–" : money(sums.total);
  }
  rows.forEach((r) => { const [less, more] = r.li.querySelectorAll("button"); less.onclick = () => { r.count--; draw(); if (less.disabled) more.focus(); }; more.onclick = () => { if (r.count < 99) r.count++; draw(); }; });
  form.addEventListener("input", draw);
  form.addEventListener("submit", (e) => e.preventDefault());
  draw();
}
