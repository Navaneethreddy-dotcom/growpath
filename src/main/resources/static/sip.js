const $ = id => document.getElementById(id);
const rupees = n => "₹" + n.toLocaleString("en-IN");
const amountValue = () => Number($("amount").value.replace(/\D/g, ""));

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

async function makePlan() {
  const form = $("planForm");
  const amount = amountValue();
  const request = ++latest;

  if (!form.checkValidity() || amount < 1000 || amount > 100000000) {
    $("result").hidden = true;
    $("message").textContent = "Enter years from 1 to 40 and an amount from ₹1,000 to ₹10,00,00,000.";
    return;
  }

  const body = { age: Number($("age").value), amount, risk: $("risk").value, years: Number($("years").value) };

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
    show(buckets, body);
  } catch {
    $("result").hidden = true;
    $("message").textContent = "Could not make a plan. Check that the app is running.";
  }
}

function show(buckets, body) {
  let start = 0;
  const slices = [];
  $("rows").innerHTML = "";
  $("legend").innerHTML = "";

  buckets.forEach(b => {
    const [color, text] = info[b.name];
    slices.push(`${color} ${start}% ${start + b.percent}%`);
    start += b.percent;

    const item = document.createElement("div");
    item.className = "item";
    item.style.borderLeftColor = color;
    item.innerHTML = `<div><strong>${b.name} (${b.percent}%)</strong><small>${text}</small></div><strong>${rupees(b.amount)}</strong>`;
    $("rows").append(item);

    const key = document.createElement("span");
    key.innerHTML = `<span class="dot" style="background:${color}"></span>${b.name}`;
    $("legend").append(key);
  });

  $("donut").style.background = `conic-gradient(${slices.join(",")})`;
  $("total").textContent = rupees(body.amount);
  $("totalLabel").textContent = (mode === "monthly" ? "per month" : "total") + " • age " + body.age;
  const equity = buckets[0].percent + buckets[1].percent;
  $("why").textContent = `💡 ${equity}% is in stocks and mutual funds, based on age ${body.age}, ${body.risk.toLowerCase()} risk and ${body.years} years.`;
  $("result").hidden = false;
}

function planSoon() {
  clearTimeout(timer);
  timer = setTimeout(makePlan, 300);
}

$("planForm").addEventListener("submit", e => { e.preventDefault(); makePlan(); });
$("planForm").addEventListener("input", () => {
  $("ageText").textContent = $("age").value + " years";
  planSoon();
});
$("amount").addEventListener("change", () => $("amount").value = amountValue().toLocaleString("en-IN"));

document.querySelectorAll("[data-amount]").forEach(button =>
  button.addEventListener("click", () => {
    $("amount").value = Number(button.dataset.amount).toLocaleString("en-IN");
    makePlan();
  }));

document.querySelectorAll("[data-mode]").forEach(button =>
  button.addEventListener("click", () => {
    mode = button.dataset.mode;
    document.querySelectorAll("[data-mode]").forEach(b => b.classList.toggle("active", b === button));
    makePlan();
  }));

$("openQuiz").addEventListener("click", e => { e.preventDefault(); $("quiz").showModal(); });
$("quizForm").addEventListener("submit", e => {
  e.preventDefault();
  let score = 0;
  for (const value of new FormData(e.target).values()) score += Number(value);
  $("risk").value = score <= 4 ? "LOW" : score <= 7 ? "MEDIUM" : "HIGH";
  $("quiz").close();
  makePlan();
});

fetch("/api/sectors")
  .then(r => { if (!r.ok) throw new Error(); return r.json(); })
  .then(list => {
    list.sort((a, b) => b.year1 - a.year1).forEach(s => {
      const card = document.createElement("div");
      card.className = "card";
      const change = n => `<span class="${n < 0 ? "down" : "up"}">${n.toFixed(1)}%</span>`;
      card.innerHTML = `<h2>${s.sector}</h2><p>1 month ${change(s.month1)}</p><p>6 months ${change(s.month6)}</p><p>1 year ${change(s.year1)}</p>`;
      $("sectors").append(card);
    });
  })
  .catch(() => $("sectors").textContent = "Could not load sectors.");

if (location.hash === "#quiz") $("quiz").showModal();
makePlan();