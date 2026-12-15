const colors = ["#1f7a4d", "#4caf7d", "#e0a800", "#3d7ab8", "#9aa5a0"];
const $ = id => document.getElementById(id);

$("planForm").addEventListener("submit", async event => {
  event.preventDefault();
  $("message").textContent = "";

  const body = {
    age: Number($("age").value),
    amount: Number($("amount").value),
    risk: $("risk").value,
    years: Number($("years").value)
  };

  try {
    const response = await fetch("/api/plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (!response.ok) throw new Error();
    show(await response.json());
  } catch {
    $("result").hidden = true;
    $("message").textContent = "Could not make a plan. Check your values and that the app is running.";
  }
});

function show(buckets) {
  let start = 0;
  const slices = [];
  $("rows").innerHTML = "";

  buckets.forEach((b, i) => {
    slices.push(`${colors[i]} ${start}% ${start + b.percent}%`);
    start += b.percent;

    const row = $("rows").insertRow();
    const name = row.insertCell();
    const dot = document.createElement("span");
    dot.className = "dot";
    dot.style.background = colors[i];
    name.append(dot, b.name);
    row.insertCell().textContent = b.percent + "%";
    row.insertCell().textContent = "₹" + b.amount.toLocaleString("en-IN");
  });

  $("donut").style.background = `conic-gradient(${slices.join(",")})`;
  $("result").hidden = false;
}