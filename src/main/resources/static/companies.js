// Builds a small tag for a company: its website icon, or a badge with initials if the icon does not load.
function companyTag(company) {
  const tag = document.createElement("span");
  tag.className = "tag";

  const badge = document.createElement("span");
  badge.className = "logo-badge";
  const words = company.name.replace(/[^A-Za-z ]/g, "").split(" ").filter(Boolean);
  badge.textContent = (words.length > 1 ? words[0][0] + words[1][0] : (words[0] || "?").slice(0, 2)).toUpperCase();
  tag.append(badge);

  if (company.domain) {
    const img = new Image();
    img.className = "logo-img";
    img.alt = "";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("load", () => {
      if (img.naturalWidth > 0) badge.replaceWith(img);
    });
    img.src = "https://www.google.com/s2/favicons?domain=" + encodeURIComponent(company.domain) + "&sz=64";
  }

  tag.append(company.name);
  return tag;
}