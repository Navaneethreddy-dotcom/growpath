const period = document.getElementById("period");
const rows = document.getElementById("rows");
let sectors = [];

function show() {
  const key = period.value;
  rows.innerHTML = "";

  [...sectors].sort((a, b) => b[key] - a[key]).forEach((s, i) => {
    const row = rows.insertRow();
    row.insertCell().textContent = `${i + 1}. ${s.sector}`;
    row.insertCell().textContent = s[key].toFixed(1) + "%";
  });
}

period.addEventListener("change", show);

fetch("/api/sectors")
  .then(response => {
    if (!response.ok) throw new Error();
    return response.json();
  })
  .then(data => { sectors = data; show(); })
  .catch(() => { rows.insertRow().insertCell().textContent = "Could not load sectors."; });