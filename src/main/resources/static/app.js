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

let mode = "monthly";
let generated = false; // the plan is shown only after the button is pressed once
const chipSets = { monthly: [1000, 2000, 5000, 10000], lump: [10000, 50000, 100000, 500000] };
let timer;
let latest = 0;
let current = null; // { buckets, body }
let pinned = -1;    // slice kept highlighted by a click

// Reads the boxes and lists what is missing or out of range, in simple words
function readInputs() {
  const problems = [];
  const ageText = $("age").value.trim(), yearsText = $("years").value.trim();
  const age = Number(ageText), years = Number(yearsText), amount = amountValue();

  if (ageText === "") problems.push("your age");
  else if (!Number.isInteger(age) || age < 18 || age > 80) problems.push("an age from 18 to 80");
  if (yearsText === "") problems.push("how many years");
  else if (!Number.isInteger(years) || years < 1 || years > 40) problems.push("years from 1 to 40");
  if (!amount) problems.push("an amount");
  else if (amount < 1000 || amount > 100000000) problems.push("an amount from ₹1,000 to ₹10,00,00,000");
  if (!$("risk").value) problems.push("your risk level");
  if (!$("insurance").value) problems.push("health insurance (yes or no)");

  return { body: { age, amount, risk: $("risk").value, years }, problems };
}

const missingText = problems => "Please enter: " + problems.join(", ") + ".";

async function makePlan(openPopup = true) {
  if (!generated) return;
  const { body, problems } = readInputs();
  if (problems.length) return; // still typing: keep the last plan on screen, say nothing
  const request = ++latest;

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
    $("emptyPlan").hidden = false; // after closing the pop-up, this card lets them open it again
    $("emptyTitle").textContent = "Your plan is ready";
    $("emptyText").textContent = "Change the details above and press Refresh plan, or open your plan again.";
    $("viewPlan").hidden = false;
    $("planBtn").textContent = "↻ Refresh plan";
    current = { buckets, body };
    const hasCover = $("insurance").value === "YES";
    $("insuranceNote").hidden = hasCover;  // no insurance: advise it first
    $("insuranceGood").hidden = !hasCover; // has insurance: a short thank-you with a reminder
    savePlan(body, buckets);
    pinned = -1;
    draw();
    window.growpathPlan = { body, buckets, mode }; // used by the chat helper (chat.js)
    document.dispatchEvent(new Event("plan-ready"));
    if (openPopup && !$("planDialog").open) $("planDialog").showModal(); // the plan opens in a pop-up
  } catch {
    $("result").hidden = true;
    $("planDialog").close();
    $("message").textContent = "Could not make a plan. Check that the app is running.";
  }
}

// Remember the plan so the SIP page can use it, and so the planner shows it again when you come back
function savePlan(body, buckets) {
  const sip = buckets.find(b => b.name.startsWith("SIP"));
  try {
    // sessionStorage: kept while the user moves between pages, gone when the tab or app is closed
    sessionStorage.setItem("growpath-plan", JSON.stringify({
      age: body.age, risk: body.risk, years: body.years, amount: body.amount,
      insurance: $("insurance").value, mode, sip: sip ? sip.amount : 0
    }));
  } catch (e) { /* storage blocked: the plan still works */ }
}

function setMode(next) {
  mode = next;
  document.querySelectorAll("[data-mode]").forEach(b => b.classList.toggle("active", b.dataset.mode === next));
  $("amountLabel").textContent = next === "monthly" ? "Monthly investment (₹)" : "One-time amount (₹)";
  renderChips();
}

// Quick amount buttons that suit the mode; the one matching the box is highlighted
function renderChips() {
  const box = $("chips");
  box.replaceChildren();
  chipSets[mode].forEach(n => {
    const button = document.createElement("button");
    button.type = "button";
    button.dataset.amount = n;
    button.textContent = rupees(n);
    button.classList.toggle("active", n === amountValue());
    box.append(button);
  });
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


$("planForm").addEventListener("submit", e => {
  e.preventDefault();
  generated = true;
  const { problems } = readInputs();
  $("message").textContent = problems.length ? missingText(problems) : "";
  makePlan();
});
$("amount").addEventListener("input", renderChips);
$("amount").addEventListener("change", () => {
  const n = amountValue();
  if (n) $("amount").value = n.toLocaleString("en-IN");
});

$("chips").addEventListener("click", e => {
  const button = e.target.closest("[data-amount]");
  if (!button) return;
  $("amount").value = Number(button.dataset.amount).toLocaleString("en-IN");
  renderChips();
});

document.querySelectorAll("[data-mode]").forEach(button =>
  button.addEventListener("click", () => {
    setMode(button.dataset.mode);
  }));

$("quizForm").addEventListener("submit", e => {
  e.preventDefault();
  let score = 0;
  for (const value of new FormData(e.target).values()) score += Number(value);
  $("risk").value = score <= 4 ? "LOW" : score <= 7 ? "MEDIUM" : "HIGH";
  $("quiz").close();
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
    $("sectorSub").textContent = "Source: AMFI data via MFAPI, as of " + dateText(list[0].asOf) + ". Each sector is measured by one fund. Past returns do not predict the future.";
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
// Coming back from another page in the same visit: put the boxes and the plan back.
// A new visit (tab or app closed and opened again) starts empty.
function restorePlan() {
  try {
    localStorage.removeItem("growpath-plan"); // old versions saved it here for good
    // A browser refresh (F5 / reload) starts again from empty. Moving between pages keeps the plan.
    const nav = performance.getEntriesByType("navigation")[0];
    if (nav && nav.type === "reload") {
      sessionStorage.removeItem("growpath-plan");
      return;
    }
    const s = JSON.parse(sessionStorage.getItem("growpath-plan"));
    if (!s || !s.age || !s.years || !s.amount || !s.risk || !s.insurance) return;
    $("age").value = s.age;
    $("years").value = s.years;
    $("risk").value = s.risk;
    $("insurance").value = s.insurance;
    setMode(s.mode === "lump" ? "lump" : "monthly");
    $("amount").value = Number(s.amount).toLocaleString("en-IN");
    renderChips();
    generated = true;
    makePlan(false); // show the plan card, but do not pop the window open again
  } catch (e) { /* nothing saved: start empty */ }
}

setMode(mode);
restorePlan();
// The plan appears in a pop-up after Generate Smart Plan.
$("planClose").addEventListener("click", () => $("planDialog").close());
$("viewPlan").addEventListener("click", () => $("planDialog").showModal());
$("planDialog").addEventListener("click", e => { if (e.target === $("planDialog")) $("planDialog").close(); }); // click outside