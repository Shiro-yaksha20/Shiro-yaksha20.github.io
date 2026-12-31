// The same decisions as the script takes (src/Triggers.gs), for three made-up devices
export function send(form, device, right) {
  if (!right) return { problem: `Wrong serial number for ${device.id}. Nothing was changed, and IT gets a mail.` };
  const next = { ...device };
  if (form === "update") Object.assign(next, { user: "Meena", status: "Active" });
  if (form === "move") next.place = device.place === "Head office" ? "Site 12" : "Head office";
  if (form === "repair") next.status = "In Repair";
  if (form === "check") { if (device.status === "Lost") next.status = device.user ? "Active" : "Spare"; next.checked = "Today"; }
  if (form === "exit") Object.assign(next, { user: "", status: "Spare" });
  const said = ["user", "place", "status"].filter((k) => next[k] !== device[k]).map((k) => `${{ user: "User", place: "Location", status: "Status" }[k]}: ${device[k] || "nobody"} → ${next[k] || "nobody"}`);
  return { next, history: said.join(", ") };
}
if (globalThis.document) {
  const form = document.querySelector(".sender"), sheet = document.querySelector("#assets"), log = document.querySelector("#history"), note = document.querySelector(".note");
  let devices = [
    { id: "LT001", user: "Asha", place: "Head office", status: "Active", checked: "Last month" },
    { id: "DT002", user: "Ravi", place: "Site 12", status: "Active", checked: "Last month" },
    { id: "PR001", user: "", place: "Head office", status: "Lost", checked: "Last month" },
  ];
  const keys = ["user", "place", "status", "checked"];
  const names = { update: "Asset Update", move: "Location Change", repair: "Repair Log", check: "Monthly Check", exit: "Employee Exit" };
  const draw = (id, changed = []) => {
    sheet.innerHTML = devices.map((d) => `<tr><th scope="row">${d.id}</th>${keys.map((k) => `<td${d.id === id && changed.includes(k) ? ' class="fresh"' : ""}>${d[k] || "–"}</td>`).join("")}</tr>`).join("");
  };
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const device = devices.find((d) => d.id === form.device.value), kind = form.kind.value;
    const { problem, next, history } = send(kind, device, form.right.checked);
    note.textContent = problem ?? (history ? `${names[kind]} recorded for ${device.id}.` : `${device.id} checked. Nothing to change.`);
    note.classList.toggle("bad", !!problem);
    if (problem) return draw();
    devices = devices.map((d) => (d === device ? next : d));
    draw(device.id, keys.filter((k) => next[k] !== device[k]));
    if (!history) return;
    log.querySelector(".none")?.remove();
    log.insertAdjacentHTML("afterbegin", `<li class="fresh"><b>${device.id}, ${names[kind]}</b><span>${history}</span></li>`);
    [...log.children].slice(4).forEach((old) => old.remove());
  });
  draw();
}
