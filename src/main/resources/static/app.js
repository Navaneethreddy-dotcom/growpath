const $ = id => document.getElementById(id);
const rupees = n => "₹" + n.toLocaleString("en-IN");
const amountValue = () => Number($("amount").value.replace(/\D/g, ""));
const SVG = "http://www.w3.org/2000/svg";
const RADIUS = 80;
const CIRC = 2 * Math.PI * RADIUS;

// Colour and short description for each bucket sent by the server
const info = {
  "Stocks": ["#10b981", "Direct shares. Higher risk, for the long term"],
  "SIP (mutual funds)": ["#3b82f6", "Mutual funds, invested regularly"],
  "Gold and commodities": ["#f59e0b", "Helps balance the other investments"],
  "Debt (FD, PPF)": ["#5b8a94", "Lower risk, steadier returns"],
  "Cash": ["#9ca3af", "Ready money for emergencies"]
};

let mode = "lump";
let timer;
let latest = 0;
let current = null; // { buckets, body }
let pinned = -1;    // slice kept highlighted by a click

async function makePlan() {
  const request = ++latest;
  const age = Number($("age").value);
  const years = Number($("years").value);
  const amount = amountValue();

  const problems = [];
  if (!Number.isInteger(age) || age < 18 || age > 80) problems.push("age 18 to 80");
  if (!Number.isInteger(years) || years < 1 || years > 40) problems.push("years 1 to 40");
  if (amount < 1000 || amount > 100000000) problems.push("amount ₹1,000 to ₹10,00,00,000");
  if (problems.length) {
    $("result").hidden = true;
    $("message").textContent = "Please enter: " + problems.join(", ") + ".";
    return;
  }

  const body = { age, amount, risk: $("risk").value, years };
  try {
    const response = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!response.ok) throw new Error();
    const buckets = await response.json();
    if (request !== latest) return; // ignore an older reply
    $("message").textContent = "";
    current = { buckets, body };
    savePlan(body, buckets);
    pinned = -1;
    draw();
  } catch {
    $("result").hidden = true;
    $("message").textContent = "Could not make a plan. Check that the app is running.";
  }
}

// Remember the plan so the SIP page can use it, and so the planner shows it again when you come back
function savePlan(body, buckets) {
  const sip = buckets.find(b => b.name.startsWith("SIP"));
  try {
    localStorage.setItem("growpath-plan", JSON.stringify({
      age: body.age, risk: body.risk, years: body.years, amount: body.amount,
      mode, sip: sip ? sip.amount : 0
    }));
  } catch (e) { /* storage blocked: the plan still works */ }
}

function setMode(next) {
  mode = next;
  document.querySelectorAll("[data-mode]").forEach(b => b.classList.toggle("active", b.dataset.mode === next));
  $("amountLabel").textContent = next === "monthly" ? "Monthly investment (₹)" : "Investment amount (₹)";
}

function restorePlan() {
  try {
    const saved = JSON.parse(localStorage.getItem("growpath-plan"));
    if (!saved || !Number.isFinite(saved.age) || !Number.isFinite(saved.years) || !Number.isFinite(saved.amount)) return;
    $("age").value = saved.age;
    $("years").value = saved.years;
    $("amount").value = saved.amount.toLocaleString("en-IN");
    if (["LOW", "MEDIUM", "HIGH"].includes(saved.risk)) $("risk").value = saved.risk;
    setMode(saved.mode === "monthly" ? "monthly" : "lump");
  } catch (e) { /* nothing saved yet */ }
}

function draw() {
  const { buckets, body } = current;
  const donut = $("donut");
  donut.innerHTML = "";
  $("rows").innerHTML = "";
  $("legend").innerHTML = "";

  let start = 0;
  buckets.forEach((b, i) => {
    const [color, text] = info[b.name];
    const length = CIRC * b.percent / 100;

    const slice = document.createElementNS(SVG, "circle");
    slice.setAttribute("cx", 100);
    slice.setAttribute("cy", 100);
    slice.setAttribute("r", RADIUS);
    slice.setAttribute("stroke", color);
    slice.setAttribute("stroke-dasharray", `${Math.max(length - 1, 0)} ${CIRC}`);
    slice.setAttribute("stroke-dashoffset", -start);
    slice.setAttribute("transform", "rotate(-90 100 100)");
    slice.setAttribute("tabindex", 0);
    slice.setAttribute("aria-label", `${b.name} ${b.percent}%`);
    slice.dataset.i = i;
    donut.append(slice);
    start += length;

    const item = document.createElement("div");
    item.className = "item";
    item.style.borderLeftColor = color;
    item.dataset.i = i;
    item.innerHTML = `<div><strong>${b.name} (${b.percent}%)</strong><small>${text}</small></div><strong>${rupees(b.amount)}</strong>`;
    $("rows").append(item);

    const key = document.createElement("span");
    key.innerHTML = `<span class="dot" style="background:${color}"></span>${b.name}`;
    $("legend").append(key);
  });

  const equity = buckets[0].percent + buckets[1].percent;
  $("why").textContent = `💡 ${equity}% is in stocks and mutual funds, based on age ${body.age}, ${body.risk.toLowerCase()} risk and ${body.years} years.`;
  highlight(-1);
  $("result").hidden = false;
}

// i = index of the slice to show, -1 shows the total (or the clicked slice)
function highlight(i) {
  const { buckets, body } = current;
  const shown = i >= 0 ? i : pinned;
  document.querySelectorAll("#donut circle, .item").forEach(el =>
    el.classList.toggle("on", Number(el.dataset.i) === shown));
  $("donut").classList.toggle("dim", shown >= 0);

  if (shown >= 0) {
    const b = buckets[shown];
    $("centerMain").textContent = rupees(b.amount);
    $("centerSub").textContent = `${b.name} • ${b.percent}%`;
  } else {
    $("centerMain").textContent = rupees(body.amount);
    $("centerSub").textContent = (mode === "monthly" ? "per month" : "total") + " • age " + body.age;
  }
}

function indexOf(event) {
  const el = event.target.closest("[data-i]");
  return el ? Number(el.dataset.i) : -1;
}

["#donut", "#rows"].forEach(selector => {
  const area = document.querySelector(selector);
  area.addEventListener("mouseover", e => { const i = indexOf(e); if (i >= 0) highlight(i); });
  area.addEventListener("mouseleave", () => highlight(-1));
  area.addEventListener("focusin", e => { const i = indexOf(e); if (i >= 0) highlight(i); });
  area.addEventListener("focusout", () => highlight(-1));
  area.addEventListener("click", e => {
    const i = indexOf(e);
    if (i < 0) return;
    pinned = pinned === i ? -1 : i;
    highlight(pinned);
  });
});

function planSoon() {
  clearTimeout(timer);
  timer = setTimeout(makePlan, 300);
}

$("planForm").addEventListener("submit", e => { e.preventDefault(); makePlan(); });
$("planForm").addEventListener("input", planSoon);
$("amount").addEventListener("change", () => {
  const n = amountValue();
  if (n) $("amount").value = n.toLocaleString("en-IN");
});

document.querySelectorAll("[data-amount]").forEach(button =>
  button.addEventListener("click", () => {
    $("amount").value = Number(button.dataset.amount).toLocaleString("en-IN");
    makePlan();
  }));

document.querySelectorAll("[data-mode]").forEach(button =>
  button.addEventListener("click", () => {
    setMode(button.dataset.mode);
    makePlan();
  }));

$("quizForm").addEventListener("submit", e => {
  e.preventDefault();
  let score = 0;
  for (const value of new FormData(e.target).values()) score += Number(value);
  $("risk").value = score <= 4 ? "LOW" : score <= 7 ? "MEDIUM" : "HIGH";
  $("quiz").close();
  makePlan();
});
$("quiz").addEventListener("click", e => { if (e.target === $("quiz")) $("quiz").close(); }); // click outside the box
$("quiz").addEventListener("close", () => { if (location.hash === "#quiz") history.replaceState(null, "", location.pathname); });
document.querySelectorAll('a[href="index.html#quiz"]').forEach(link =>
  link.addEventListener("click", e => { e.preventDefault(); $("quiz").showModal(); }));

const dateText = iso => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

Promise.all([
  fetch("/api/sectors").then(r => { if (!r.ok) throw new Error(); return r.json(); }),
  fetch("sector-info.json").then(r => r.ok ? r.json() : {}).catch(() => ({}))
])
  .then(([list, info]) => {
    if (list.length === 0) {
      $("sectorSub").textContent = "No data yet.";
      $("sectors").textContent = "No sector data yet. After the app starts, the first load can take a minute. Refresh the page.";
      return;
    }
    $("sectorSub").textContent = "Source: AMFI data via MFAPI, as of " + dateText(list[0].asOf) + ".";
    list.sort((a, b) => b.year1 - a.year1).forEach(s => {
      const card = document.createElement("div");
      card.className = "card";
      const change = n => `<span class="${n < 0 ? "down" : "up"}">${n.toFixed(1)}%</span>`;
      card.innerHTML = `<h2>${s.sector}</h2><p>1 month ${change(s.month1)}</p><p>6 months ${change(s.month6)}</p><p>1 year ${change(s.year1)}</p>`;
      const tags = document.createElement("div");
      tags.className = "tags";
      (info[s.sector] || []).slice(0, 3).forEach(c => tags.append(companyTag(c)));
      card.append(tags);
      $("sectors").append(card);
    });
  })
  .catch(() => { $("sectorSub").textContent = ""; $("sectors").textContent = "Could not load sectors."; });

if (location.hash === "#quiz") $("quiz").showModal();
restorePlan();
makePlan();