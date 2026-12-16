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
    const p = JSON.parse(localStorage.getItem("growpath-plan"));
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

// ---- Calculate (the server does the sums, the chart repeats them year by year) ----
async function calculate() {
  const request = ++latest;
  const monthly = parse($("monthly").value);
  const years = Number($("years").value);
  const rate = Number($("rate").value);

  const problems = [];
  if (!Number.isInteger(monthly) || monthly < 100 || monthly > 1000000) problems.push("monthly amount ₹100 to ₹10,00,000");
  if (!Number.isInteger(years) || years < 1 || years > 40) problems.push("years 1 to 40");
  if (!(rate >= 1 && rate <= 30)) problems.push("return 1% to 30%");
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
      body: JSON.stringify({ monthly, years, rate })
    });
    if (!response.ok) throw new Error("Server replied " + response.status);
    const r = await response.json();
    if (request !== latest) return; // ignore an older reply
    $("sipMessage").textContent = "";
    $("rInvested").textContent = rupees(r.invested);
    $("rGain").textContent = rupees(r.gain);
    $("rValue").textContent = rupees(r.value);
    $("output").hidden = false;
    drawChart(monthly, years, rate);
  } catch (error) {
    $("output").hidden = true;
    $("chartCard").hidden = true;
    $("sipMessage").textContent = "Could not calculate (" + error.message + "). Check that the app is running.";
  }
}

function calculateSoon() {
  clearTimeout(timer);
  timer = setTimeout(calculate, 150);
}
$("sipForm").addEventListener("input", calculateSoon);
$("sipForm").addEventListener("submit", e => e.preventDefault());

// ---- Chart ----
function futureValue(monthly, rate, months) {
  if (months === 0) return 0;
  const i = rate / 12 / 100;
  return monthly * (Math.pow(1 + i, months) - 1) / i * (1 + i);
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

function drawChart(monthly, years, rate) {
  const W = 640, H = 300, L = 62, R = 14, T = 14, B = 30;
  const pw = W - L - R, ph = H - T - B;
  const rows = [];
  for (let y = 0; y <= years; y++) {
    rows.push({ y, invested: monthly * 12 * y, value: futureValue(monthly, rate, 12 * y) });
  }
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
    $("chartTip").textContent = `After ${year} ${year === 1 ? "year" : "years"}: invested ${rupees(r.invested)}, value ${rupees(r.value)}, gain ${rupees(r.value - r.invested)}.`;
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
calculate();