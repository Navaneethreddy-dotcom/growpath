const $ = id => document.getElementById(id);
const rupees = n => "₹" + n.toLocaleString("en-IN");

$("sipForm").addEventListener("submit", async event => {
  event.preventDefault();
  const output = $("output");

  try {
    const response = await fetch("/api/sip", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        monthly: Number($("monthly").value),
        years: Number($("years").value),
        rate: Number($("rate").value)
      })
    });
    if (!response.ok) throw new Error();
    const r = await response.json();
    output.textContent =
      `You invest ${rupees(r.invested)}. It could become ${rupees(r.value)} (gain ${rupees(r.gain)}).`;
  } catch {
    output.textContent = "Could not calculate. Check your values and that the app is running.";
  }
  output.hidden = false;
});