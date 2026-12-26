const API_BASE = "https://p2p-flashcard-worker.buhle-1ce.workers.dev";

const $ = id => document.getElementById(id);
let filters = [], deck = [], idx = 0;

async function api(path) {
  const stored = key => sessionStorage.getItem(key) || localStorage.getItem(key) || "";
  const r = await fetch(API_BASE + path, {
    headers: { "X-Session-Email": stored("p2p_email"), "X-Session-Id": stored("p2p_sessionId") }
  });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) throw new Error("Please log in again to see your cards.");
  if (!r.ok) throw new Error(d.error || `Request failed (${r.status})`);
  return d;
}

// Dropdowns list only the grades, subjects and topics saved in the database.
function fillSelects() {
  const fill = (id, values, all, label = v => v) => {
    const sel = $(id), old = sel.value, seen = new Set();
    sel.replaceChildren(new Option(all, ""));
    values.forEach(v => {
      const key = String(v).toLowerCase();
      if (v === null || v === "" || seen.has(key)) return;
      seen.add(key);
      sel.add(new Option(label(v), v));
    });
    if ([...sel.options].some(o => o.value === old)) sel.value = old;
  };
  fill("gradeSelect", filters.map(f => f.grade).sort((a, b) => a - b), "All grades", g => `Grade ${g}`);
  const g = $("gradeSelect").value;
  const byGrade = filters.filter(f => !g || String(f.grade) === g);
  fill("subjectSelect", byGrade.map(f => f.subject), "All subjects");
  const s = $("subjectSelect").value.toLowerCase();
  fill("topicSelect", byGrade.filter(f => !s || String(f.subject).toLowerCase() === s).map(f => f.topic), "All topics");
}

function render() {
  const c = deck[idx];
  $("flashcard").classList.remove("flipped");
  $("cardQ").textContent = c.front;
  $("cardA").textContent = c.back;
  $("cardCounter").textContent = `Card ${idx + 1} of ${deck.length}`;
  $("progressFill").style.width = `${((idx + 1) / deck.length) * 100}%`;
}

async function generate() {
  $("genBtn").disabled = true;
  $("resultMsg").textContent = "Fetching cards…";
  try {
    const p = new URLSearchParams();
    for (const key of ["grade", "subject", "topic"]) {
      if ($(key + "Select").value) p.set(key, $(key + "Select").value);
    }
    deck = (await api(`/api/flashcards?${p}`)).cards;
    idx = 0;
    $("playerBox").hidden = !deck.length;
    $("resultMsg").textContent = deck.length ? `${deck.length} cards ready.` : "No cards saved for this yet.";
    if (deck.length) {
      render();
      $("playerBox").scrollIntoView({ behavior: "smooth", block: "center" });
    }
  } catch (e) { $("resultMsg").textContent = e.message; }
  finally { $("genBtn").disabled = false; }
}

function move(step) {
  const next = idx + step;
  if (next >= 0 && next < deck.length) { idx = next; render(); }
}

document.addEventListener("DOMContentLoaded", async () => {
  const flip = () => $("flashcard").classList.toggle("flipped");
  $("flashcard").addEventListener("click", flip);
  $("flashcard").addEventListener("keydown", e => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); }
  });
  $("prevBtn").onclick = () => move(-1);
  $("nextBtn").onclick = () => move(1);
  $("shuffleBtn").onclick = () => {
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    idx = 0; render();
  };
  $("genBtn").onclick = generate;
  $("gradeSelect").onchange = $("subjectSelect").onchange = fillSelects;
  fillSelects();
  try {
    filters = (await api("/api/flashcards/filters")).filters;
    fillSelects();
  } catch (e) { $("resultMsg").textContent = e.message; }
});
