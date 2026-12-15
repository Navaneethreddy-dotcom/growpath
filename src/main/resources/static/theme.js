// Runs in <head> so the saved theme is applied before the page paints
(function () {
  let saved = null;
  try { saved = localStorage.getItem("growpath-theme"); } catch (e) {}
  document.documentElement.dataset.theme = saved === "dark" ? "dark" : "light";

  document.addEventListener("DOMContentLoaded", function () {
    const button = document.getElementById("themeBtn");
    if (!button) return;
    const label = () => {
      const dark = document.documentElement.dataset.theme === "dark";
      button.textContent = dark ? "☀ Light" : "🌙 Dark";
      button.setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    };
    label();
    button.addEventListener("click", function () {
      const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("growpath-theme", next); } catch (e) {}
      label();
    });
  });
})();