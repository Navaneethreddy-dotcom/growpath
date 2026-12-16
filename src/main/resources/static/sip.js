const $ = id => document.getElementById(id);
const rupees = n => "₹" + n.toLocaleString("en-IN");
let timer;
let latest = 0;

async function calculate() {
  const request = ++latest;
  const monthly = Number($("monthly").value);
  const years = Number($("years").value);
  const rate = Number($("rate").value);

  const problems = [];
  if (!Number.isInteger(monthly) || monthly < 100 || monthly > 1000000) problems.push("monthly amount ₹100 to ₹10,00,000 (whole rupees)");
  if (!Number.isInteger(years) || years < 1 || years > 40) problems.push("years 1 to 40");
  if (!(rate >= 1 && rate <= 30)) problems.push("return 1% to 30%");
  if (problems.length) {
    $("output").hidden = true;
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
  } catch (error) {
    $("output").hidden = true;
    $("sipMessage").textContent = "Could not calculate (" + error.message + "). Check that the app is running.";
  }
}

$("sipForm").addEventListener("submit", e => { e.preventDefault(); calculate(); });
$("sipForm").addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(calculate, 300); });
calculate();