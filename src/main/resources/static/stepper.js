// Makes every .stepper work: a minus button and a plus button around an input.
// Click for one step, hold to keep going. Steps snap to multiples (for example 1,875 + step 1,000 = 2,000).
(function () {
  const parse = v => Number(String(v).replace(/[^\d.]/g, "")) || 0;

  function bump(input, dir) {
    const step = Number(input.dataset.step || input.step || 1);
    const min = input.dataset.min !== undefined ? Number(input.dataset.min) : (input.min !== "" ? Number(input.min) : -Infinity);
    const max = input.dataset.max !== undefined ? Number(input.dataset.max) : (input.max !== "" ? Number(input.max) : Infinity);
    const v = parse(input.value);
    let next = dir > 0 ? (Math.floor(v / step + 1e-9) + 1) * step : (Math.ceil(v / step - 1e-9) - 1) * step;
    next = Math.min(max, Math.max(min, next));
    input.value = input.dataset.format === "inr" ? next.toLocaleString("en-IN") : String(next);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  }

  document.querySelectorAll(".stepper").forEach(box => {
    const input = box.querySelector("input");
    box.querySelectorAll(".step-btn").forEach(button => {
      const dir = Number(button.dataset.dir);
      let start, repeat, handled = false;
      const stop = () => {
        clearTimeout(start);
        clearInterval(repeat);
        setTimeout(() => { handled = false; }, 50);
      };
      button.addEventListener("pointerdown", e => {
        if (e.button !== 0) return;
        handled = true;
        bump(input, dir);
        start = setTimeout(() => { repeat = setInterval(() => bump(input, dir), 100); }, 400);
      });
      ["pointerup", "pointerleave", "pointercancel"].forEach(name => button.addEventListener(name, stop));
      button.addEventListener("click", () => { if (!handled) bump(input, dir); }); // keyboard (Enter / Space)
    });
  });
})();