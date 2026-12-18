const $ = id => document.getElementById(id);
const parse = v => Number(String(v).replace(/[^\d.]/g, "")) || 0;
const rupees = n => "₹" + Math.round(n).toLocaleString("en-IN");
const NIFTY_RATE = 12;
const SVG = "http://www.w3.org/2000/svg";
let timer;
let latest = 0;

// ---- Start values: the SIP share of the plan made on the Planner page ----
function loadPlan() {
  try {
    const p = JSON.parse(sessionStorage.getItem("growpath-plan"));
    if (p && Number.isFinite(p.sip) && p.sip > 0 && Number.isFinite(p.years) && p.years > 0) return p;
  } catch (e) { /* nothing saved */ }
  return null;
}

function setStartValues() {
  const plan = loadPlan();
  const note = $("planNote");
  note.textContent = "";

  if (!plan) {
    note.append("No plan yet. Make one on the ", Object.assign(document.createElement("a"), { href: "index.html", textContent: "Planner page" }),
      " and this amount fills in automatically. Using ₹5,000 for now.");
    return;
  }

  let monthly;
  if (plan.mode === "monthly") {
    monthly = plan.sip;
    note.textContent = `From your plan: ${rupees(plan.sip)} a month goes into SIPs.`;
  } else {
    // A lump sum is spread over the plan's years, rounded to the nearest ₹500
    monthly = Math.max(500, Math.round(plan.sip / (plan.years * 12) / 500) * 500);
    note.textContent = `From your plan: ${rupees(plan.sip)} goes into SIPs. Spread over ${plan.years} years that is about ${rupees(monthly)} a month.`;
  }
  monthly = Math.min(1000000, Math.max(100, Math.round(monthly)));
  $("monthly").value = monthly.toLocaleString("en-IN");
}

// ---- Tidy the amount when you leave the box ----
$("monthly").addEventListener("blur", () => { const n = parse($("monthly").value); if (n) $("monthly").value = n.toLocaleString("en-IN"); });
$("niftyReset").addEventListener("click", () => {
  $("rate").value = NIFTY_RATE;
  calculateSoon();
});

// ---- Rupee examples under the percentage boxes, for people who find % confusing ----
function showMoneyExamples() {
  const rate = Number($("rate").value);
  const stepUp = Number($("stepUp").value || 0);
  const monthly = parse($("monthly").value);
  const years = Number($("years").value);

  $("rateMoney").textContent = rate >= 1 && rate <= 30
    ? `In rupees: ₹1,00,000 grows to ${rupees(100000 * (1 + rate / 100))} in one year, a gain of ${rupees(100000 * rate / 100)}.`
    : "";

  if (!(stepUp >= 0 && stepUp <= 50) || monthly < 100) { $("stepMoney").textContent = ""; return; }
  if (stepUp === 0) {
    $("stepMoney").textContent = `In rupees: you pay ${rupees(monthly)} every month, all years. With 10%, it would be ${rupees(monthly)} now and ${rupees(monthly * 1.1)} next year.`;
    return;
  }
  const pay = k => rupees(monthly * Math.pow(1 + stepUp / 100, k));
  const shown = Math.min(years, 3);
  const parts = [];
  for (let k = 0; k < shown; k++) parts.push(`year ${k + 1}: ${pay(k)}`);
  if (years > shown) parts.push(`... year ${years}: ${pay(years - 1)}`);
  $("stepMoney").textContent = `In rupees, your monthly SIP is ${parts.join(", ")}.`;
}

// ---- Calculate (the server does the sums, the chart repeats them year by year) ----
async function calculate() {
  const request = ++latest;
  const monthly = parse($("monthly").value);
  const years = Number($("years").value);
  const rate = Number($("rate").value);
  const stepUp = Number($("stepUp").value || 0);

  const problems = [];
  if (!Number.isInteger(monthly) || monthly < 100 || monthly > 1000000) problems.push("monthly amount ₹100 to ₹10,00,000");
  if (!Number.isInteger(years) || years < 1 || years > 40) problems.push("years 1 to 40");
  if (!(rate >= 1 && rate <= 30)) problems.push("return 1% to 30%");
  if (!(stepUp >= 0 && stepUp <= 50)) problems.push("step-up 0% to 50%");
  if (problems.length) {
    $("output").hidden = true;
    $("chartCard").hidden = true;
    $("sipMessage").textContent = "Please enter: " + problems.join(", ") + ".";
    return;
  }

  try {
    const response = await fetch("/api/sip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monthly, years, rate, stepUp })
    });
    if (!response.ok) throw new Error("Server replied " + response.status);
    const r = await response.json();
    if (request !== latest) return; // ignore an older reply
    $("sipMessage").textContent = "";
    $("rInvested").textContent = rupees(r.invested);
    $("rGain").textContent = rupees(r.gain);
    $("rValue").textContent = rupees(r.value);
    $("output").hidden = false;
    drawChart(monthly, years, rate, stepUp);
  } catch (error) {
    $("output").hidden = true;
    $("chartCard").hidden = true;
    $("sipMessage").textContent = "Could not calculate (" + error.message + "). Check that the app is running.";
  }
}

function calculateSoon() {
  showMoneyExamples();
  clearTimeout(timer);
  timer = setTimeout(calculate, 150);
}
$("sipForm").addEventListener("input", calculateSoon);
$("sipForm").addEventListener("submit", e => e.preventDefault());

// ---- Chart ----
// Year-by-year totals, using the same month-by-month steps as the server
function series(monthly, rate, stepUp, years) {
  const i = Math.pow(1 + rate / 100, 1 / 12) - 1; // true yearly rate, same as the server
  const growth = 1 + stepUp / 100;
  const rows = [{ y: 0, invested: 0, value: 0 }];
  let balance = 0, invested = 0;
  for (let m = 0; m < years * 12; m++) {
    const payment = monthly * Math.pow(growth, Math.floor(m / 12));
    invested += payment;
    balance = (balance + payment) * (1 + i);
    if ((m + 1) % 12 === 0) rows.push({ y: (m + 1) / 12, invested, value: balance });
  }
  return rows;
}

function compact(n) {
  if (n >= 1e7) return "₹" + +(n / 1e7).toFixed(2) + " Cr";
  if (n >= 1e5) return "₹" + +(n / 1e5).toFixed(2) + " L";
  if (n >= 1e3) return "₹" + +(n / 1e3).toFixed(1) + "k";
  return "₹" + Math.round(n);
}

function el(name, attrs) {
  const node = document.createElementNS(SVG, name);
  Object.entries(attrs || {}).forEach(([k, v]) => node.setAttribute(k, v));
  return node;
}

function drawChart(monthly, years, rate, stepUp) {
  const W = 640, H = 300, L = 62, R = 14, T = 14, B = 30;
  const pw = W - L - R, ph = H - T - B;
  const rows = series(monthly, rate, stepUp, years);
  const max = rows[rows.length - 1].value || 1;
  const x = y => L + (years === 0 ? 0 : (y / years) * pw);
  const yy = v => T + ph - (v / max) * ph;

  const svg = $("chart");
  svg.replaceChildren();

  for (let g = 0; g <= 4; g++) {
    const v = (max * g) / 4;
    svg.append(el("line", { class: "grid", x1: L, x2: W - R, y1: yy(v), y2: yy(v) }));
    const label = el("text", { x: L - 8, y: yy(v) + 4, "text-anchor": "end" });
    label.textContent = compact(v);
    svg.append(label);
  }
  const step = years <= 10 ? 1 : years <= 20 ? 2 : 5;
  rows.forEach(r => {
    if (r.y % step !== 0 && r.y !== years) return;
    const label = el("text", { x: x(r.y), y: H - 8, "text-anchor": "middle" });
    label.textContent = r.y + "y";
    svg.append(label);
  });

  const area = rows.map(r => `${x(r.y)},${yy(r.value)}`).join(" ") + ` ${x(years)},${yy(0)} ${x(0)},${yy(0)}`;
  svg.append(el("polygon", { class: "value-area", points: area }));
  svg.append(el("polyline", { class: "invested-line", points: rows.map(r => `${x(r.y)},${yy(r.invested)}`).join(" ") }));
  svg.append(el("polyline", { class: "value-line", points: rows.map(r => `${x(r.y)},${yy(r.value)}`).join(" ") }));

  const cursor = el("line", { class: "cursor", y1: T, y2: T + ph });
  const dotValue = el("circle", { class: "dot-value", r: 5 });
  const dotInvested = el("circle", { class: "dot-invested", r: 4 });
  svg.append(cursor, dotValue, dotInvested);

  function show(year) {
    const r = rows[year];
    cursor.setAttribute("x1", x(year));
    cursor.setAttribute("x2", x(year));
    dotValue.setAttribute("cx", x(year));
    dotValue.setAttribute("cy", yy(r.value));
    dotInvested.setAttribute("cx", x(year));
    dotInvested.setAttribute("cy", yy(r.invested));
    const invested = Math.round(r.invested), value = Math.round(r.value);
    $("chartTip").textContent = `After ${year} ${year === 1 ? "year" : "years"}: invested ${rupees(invested)}, value ${rupees(value)}, gain ${rupees(value - invested)}.`;
  }

  svg.onpointermove = e => {
    const box = svg.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    show(Math.min(years, Math.max(0, Math.round(((px - L) / pw) * years))));
  };
  svg.onpointerleave = () => show(years);
  show(years);
  $("chartCard").hidden = false;
}

setStartValues();
showMoneyExamples();
calculate();