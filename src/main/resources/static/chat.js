// Chat helper under the plan. The server builds the AI instructions from the plan numbers.
(function () {
  const $ = id => document.getElementById(id);
  const starters = ["Explain my plan", "Why this split?", "What is a SIP?", "What are the risks?"];
  let history = [];
  let busy = false;

  try { $("chatLang").value = localStorage.getItem("growpath-lang") || "en"; } catch (e) { /* ignore */ }
  $("chatLang").addEventListener("change", () => {
    try { localStorage.setItem("growpath-lang", $("chatLang").value); } catch (e) { /* ignore */ }
  });

  function clean(text) {
    return text.replace(/\*\*/g, "").replace(/^\s*[*-]\s+/gm, "• ");
  }

  function addBubble(kind, text) {
    const div = document.createElement("div");
    div.className = "bubble " + kind;
    div.textContent = text; // textContent keeps anything the AI writes from becoming HTML
    $("chatLog").appendChild(div);
    $("chatLog").scrollTop = $("chatLog").scrollHeight;
    return div;
  }

  function showStarters() {
    $("chatChips").innerHTML = "";
    starters.forEach(text => {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = text;
      button.addEventListener("click", () => send(text));
      $("chatChips").appendChild(button);
    });
  }

  document.addEventListener("plan-ready", () => {
    history = [];
    $("chatLog").innerHTML = "";
    addBubble("bot", "Hi! Ask me anything about your plan, or tap a question below.");
    showStarters();
    $("chat").hidden = false;
  });

  async function send(question) {
    const plan = window.growpathPlan;
    question = (question || "").trim();
    if (busy || !plan || !question) return;
    busy = true;
    $("chatSend").disabled = true;
    $("chatChips").innerHTML = "";
    addBubble("me", question);
    const waiting = addBubble("bot", "Thinking...");

    const body = {
      age: plan.body.age, risk: plan.body.risk, years: plan.body.years,
      amount: plan.body.amount, mode: plan.mode, language: $("chatLang").value,
      question,
      history: history.slice(-6),
      plan: plan.buckets.map(b => ({ name: b.name, percent: b.percent, amount: b.amount }))
    };

    try {
      const response = await fetch("/api/explain", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || data.error || "The AI helper could not answer right now.");
      const answer = clean(data.answer || "");
      waiting.textContent = answer;
      history.push({ role: "user", text: question }, { role: "model", text: answer });
    } catch (e) {
      waiting.textContent = e.message || "The AI helper could not answer right now.";
      waiting.classList.add("error");
    } finally {
      busy = false;
      $("chatSend").disabled = false;
      $("chatLog").scrollTop = $("chatLog").scrollHeight;
      showStarters();
    }
  }

  $("chatForm").addEventListener("submit", e => {
    e.preventDefault();
    const text = $("chatInput").value;
    $("chatInput").value = "";
    send(text);
  });
})();