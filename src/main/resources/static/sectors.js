const $ = id => document.getElementById(id);
const dateText = iso => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const labels = { month1: "1 month", month6: "6 months", year1: "1 year" };

let sectors = [];
let companies = {};

function pct(n) {
  const span = document.createElement("span");
  span.className = n < 0 ? "down" : "up";
  span.textContent = (n > 0 ? "+" : "") + n.toFixed(1) + "%";
  return span;
}

function show() {
  const key = $("period").value;
  const dir = $("order").value === "asc" ? 1 : -1;
  const query = $("search").value.trim().toLowerCase();

  const list = sectors
    .filter(s => !$("gainers").checked || s[key] > 0)
    .filter(s => !query || s.sector.toLowerCase().includes(query) ||
      (companies[s.sector] || []).some(c => c.toLowerCase().includes(query)))
    .sort((a, b) => dir * (a[key] - b[key]));

  $("count").textContent = `Showing ${list.length} of ${sectors.length} sectors, ranked by ${labels[key]}`;
  $("cards").replaceChildren();

  if (list.length === 0) {
    $("cards").textContent = "No sectors match. Try clearing the search or the gain filter.";
    return;
  }

  list.forEach((s, i) => {
    const card = document.createElement("div");
    card.className = "card sector";

    const top = document.createElement("div");
    top.className = "between";
    const name = document.createElement("h2");
    name.textContent = `${i + 1}. ${s.sector}`;
    const main = pct(s[key]);
    main.classList.add("bigpct");
    top.append(name, main);

    const caption = document.createElement("small");
    caption.className = "note";
    caption.textContent = labels[key] + " return";

    const others = document.createElement("p");
    others.className = "others";
    Object.keys(labels).filter(k => k !== key).forEach(k => {
      const part = document.createElement("span");
      part.append(labels[k] + " ", pct(s[k]));
      others.append(part);
    });

    card.append(top, caption, others);

    const names = companies[s.sector] || [];
    if (names.length) {
      const tags = document.createElement("div");
      tags.className = "tags";
      names.forEach(c => {
        const tag = document.createElement("span");
        tag.className = "tag";
        tag.textContent = c;
        tags.append(tag);
      });
      card.append(tags);
    }
    $("cards").append(card);
  });
}

["period", "order", "gainers"].forEach(id => $(id).addEventListener("change", show));
$("search").addEventListener("input", show);

Promise.all([
  fetch("/api/sectors").then(r => { if (!r.ok) throw new Error(); return r.json(); }),
  fetch("sector-info.json").then(r => r.ok ? r.json() : {}).catch(() => ({}))
])
  .then(([data, info]) => {
    sectors = data;
    companies = info;
    if (data.length === 0) {
      $("sub").textContent = "No data yet.";
      $("cards").textContent = "No sector data yet. After the app starts, the first load can take a minute. Refresh the page.";
      return;
    }
    $("sub").textContent = "Source: AMFI data via MFAPI, as of " + dateText(data[0].asOf) + ". Educational only.";
    show();
  })
  .catch(() => { $("sub").textContent = ""; $("cards").textContent = "Could not load sectors."; });