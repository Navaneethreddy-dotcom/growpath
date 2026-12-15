const dateText = iso => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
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
  .then(data => {
    sectors = data;
    if (data.length === 0) {
      document.getElementById("sub").textContent = "No data yet.";
      rows.insertRow().insertCell().textContent = "No sector data yet. After the app starts, the first load can take a minute. Refresh the page.";
      return;
    }
    document.getElementById("sub").textContent = "Source: AMFI data via MFAPI, as of " + dateText(data[0].asOf) + ". Educational only.";
    show();
  })
  .catch(() => { rows.insertRow().insertCell().textContent = "Could not load sectors."; });