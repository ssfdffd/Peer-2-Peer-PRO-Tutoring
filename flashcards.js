// ============================================================
// PEER-2-Peer PRO | Flashcard Hub Frontend
// ============================================================

const API_BASE = "https://p2p-flashcard-worker.buhle-1ce.workers.dev"; // UPDATE THIS

const CAPS = {
  "1":{"Home Language":["Phonics","Sight Words"],"Mathematics":["Addition","Subtraction","Shapes"],"Life Skills":["My Body","Safety"]},
  "2":{"Home Language":["Spelling","Sentences"],"Mathematics":["Addition","Subtraction","Time"],"Life Skills":["Animals","Plants"]},
  "3":{"Home Language":["Grammar","Stories"],"Mathematics":["Multiplication","Division","Money"],"Natural Science":["Living Things","Materials"]},
  "4":{"Home Language":["Comprehension","Poetry"],"Mathematics":["Fractions","Geometry"],"Natural Science":["Plants & Animals","Solids & Liquids"],"Social Sciences":["Map Skills","Early Settlers"]},
  "5":{"Home Language":["Reading"],"Mathematics":["Decimals","Percentages","2D Shapes"],"Natural Science":["Energy","Matter"],"Social Sciences":["Geography","History"]},
  "6":{"Home Language":["Writing"],"Mathematics":["Algebra Intro","Data Handling"],"Natural Science":["Forces","Electricity"],"EMS":["Entrepreneurship","Financial Literacy"]},
  "7":{"Home Language":["Literature"],"Mathematics":["Integers","Expressions"],"Natural Science":["Cells","Energy"],"Social Sciences":["Democracy","Climate"]},
  "8":{"Home Language":["Language"],"Mathematics":["Algebra","Geometry","Statistics"],"Natural Science":["Matter","Life & Living","Energy"],"EMS":["Economics","Business"]},
  "9":{"Home Language":["Literature"],"Mathematics":["Equations","Trigonometry Intro"],"Physical Science":["Reactions","Motion"],"Life Sciences":["Cells","Body Systems"],"Social Sciences":["History","Geography"]},
  "10":{"Home Language":["Literature"],"Mathematics":["Functions","Trigonometry","Finance"],"Physical Science":["Matter","Waves","Vectors"],"Life Sciences":["Biology","Genetics"],"Accounting":["Equation","Journals"],"Business Studies":["Environments","Ventures"]},
  "11":{"Home Language":["Literature"],"Mathematics":["Calculus Intro","Statistics"],"Physical Science":["Chemical Change","Mechanics"],"Life Sciences":["Biodiversity","Physiology"],"Economics":["Micro","Macro"],"History":["Cold War","Civil Rights"]},
  "12":{"Home Language":["Literature"],"Mathematics":["Calculus","Probability","Geometry"],"Physical Science":["Organic Chem","Electrodynamics"],"Life Sciences":["Reproduction","Evolution"],"Accounting":["Statements","VAT"],"Geography":["Climate","Geomorphology"]}
};

const $ = id => document.getElementById(id);
const authHeaders = () => ({
  "X-Session-Email": sessionStorage.getItem("p2p_email") || localStorage.getItem("p2p_email") || "",
  "X-Session-Id": sessionStorage.getItem("p2p_sessionId") || localStorage.getItem("p2p_sessionId") || ""
});

let deck = [], idx = 0, filters = [], pendingDoc = null;

document.addEventListener("DOMContentLoaded", async () => {
  initBackground();
  populateGrades(["genGrade", "upGrade"]);
  wireBrowse();
  wirePlayer();
  wireGenerate();
  wireUpload();
  await Promise.all([loadFilters(), loadStats()]);
  await loadDeck(false); // show the latest saved cards straight away
});

function populateGrades(ids) {
  ids.forEach(id => {
    const sel = $(id);
    if (!sel) return;
    sel.innerHTML = '<option value="">Select...</option>';
    for (let g = 1; g <= 12; g++) {
      const o = document.createElement("option");
      o.value = g; o.textContent = `Grade ${g}`;
      sel.appendChild(o);
    }
  });
}

async function api(path, options = {}) {
  const r = await fetch(API_BASE + path, { ...options, headers: { ...authHeaders(), ...options.headers } });
  const d = await r.json().catch(() => ({}));
  if (r.status === 401) throw new Error("Please log in again to see your flashcards.");
  if (!r.ok) throw new Error(d.error || `Request failed (${r.status})`);
  return d;
}
const postJson = (path, body) => api(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

async function loadStats() {
  try {
    const d = await api("/api/flashcards/stats");
    $("statMastered").textContent = d.stats?.mastered || 0;
  } catch (e) {}
}

async function loadFilters() {
  try {
    filters = (await api("/api/flashcards/filters")).filters;
  } catch (e) { $("resultMsg").textContent = "Couldn't load the search lists: " + e.message; }
  $("statTotal").textContent = filters.reduce((n, f) => n + f.total, 0);
  fillSelects();
}

// Lists only offer values that have saved cards, so a search can't come up empty.
function fillSelects() {
  const same = (a, b) => String(a).toLowerCase() === String(b).toLowerCase();
  const fill = (id, values, all, label = v => v) => {
    const sel = $(id), old = sel.value;
    sel.replaceChildren(new Option(all, ""));
    const seen = new Set();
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
  const s = $("subjectSelect").value;
  fill("topicSelect", byGrade.filter(f => !s || same(f.subject, s)).map(f => f.topic), "All topics");
}

function wireBrowse() {
  ["gradeSelect", "subjectSelect"].forEach(id => $(id).addEventListener("change", fillSelects));
  $("loadBtn").addEventListener("click", () => loadDeck(true));
}

function showDeck(cards, scroll) {
  deck = cards; idx = 0;
  $("playerBox").hidden = !deck.length;
  renderCard();
  if (scroll && deck.length) $("playerBox").scrollIntoView({ behavior: "smooth", block: "center" });
}

async function loadDeck(fromSearch) {
  $("loadBtn").disabled = true;
  try {
    const p = new URLSearchParams();
    for (const key of ["grade", "subject", "topic"]) {
      if ($(key + "Select").value) p.set(key, $(key + "Select").value);
    }
    const { cards } = await api(`/api/flashcards?${p}`);
    showDeck(cards, fromSearch);
    $("resultMsg").textContent = !cards.length ? "No flashcards saved for this yet. Upload notes below to create some."
      : p.size ? `${cards.length} cards found.` : `Showing the ${cards.length} newest cards.`;
  } catch (e) { $("resultMsg").textContent = e.message; }
  finally { $("loadBtn").disabled = false; }
}

function renderCard() {
  if (!deck.length) return;
  const c = deck[idx];
  $("cardQ").textContent = c.front;
  $("cardA").textContent = c.back;
  $("cardCounter").textContent = `Card ${idx + 1} of ${deck.length} · ${c.method}`;
  $("progressFill").style.width = `${((idx + 1) / deck.length) * 100}%`;
  $("flashcard").classList.remove("flipped");
}

function wirePlayer() {
  const card = $("flashcard");
  card.tabIndex = 0;
  card.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); card.click(); } });
  $("flashcard").addEventListener("click", () => $("flashcard").classList.toggle("flipped"));
  $("prevBtn").onclick = () => { if (idx > 0) { idx--; renderCard(); } };
  $("nextBtn").onclick = () => { if (idx < deck.length - 1) { idx++; renderCard(); } else toast("🎉 Deck complete!"); };
  $("shuffleBtn").onclick = () => { deck.sort(() => Math.random() - 0.5); idx = 0; renderCard(); };
  $("knownBtn").onclick = () => mark("known");
  $("againBtn").onclick = () => mark("again");
}

async function mark(status) {
  const c = deck[idx];
  if (!c) return;
  if (c.method !== "algorithmic") {
    try {
      await postJson("/api/flashcards/progress", { cardId: c.id, status });
      await loadStats();
    } catch (e) { toast("Progress not saved: " + e.message); }
  }
  if (idx < deck.length - 1) { idx++; renderCard(); } else toast("🎉 Deck complete!");
}

function wireGenerate() {
  $("genBtn").addEventListener("click", async () => {
    const g = $("genGrade").value;
    if (!g) { toast("Pick a grade."); return; }
    $("genBtn").disabled = true;
    $("genBtn").innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating…';
    try {
      const d = await postJson("/api/practice/math", { grade: g, count: $("genCount").value });
      showDeck(d.questions.map(q => ({ id: q.id, front: q.front, back: q.answer, method: "algorithmic" })), true);
    } catch (e) { toast("Error: " + e.message); }
    finally {
      $("genBtn").disabled = false;
      $("genBtn").innerHTML = '<i class="fas fa-bolt"></i> Generate Deck';
    }
  });
}

function wireUpload() {
  const zone = $("dropZone"), input = $("fileInput");
  input.addEventListener("click", e => e.stopPropagation());
  zone.addEventListener("click", () => input.click());
  ["dragover", "dragenter"].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.add("drag"); }));
  ["dragleave", "drop"].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.remove("drag"); }));
  zone.addEventListener("drop", e => upload(e.dataTransfer.files[0]));
  input.addEventListener("change", () => { upload(input.files[0]); input.value = ""; });
  $("continueBtn").addEventListener("click", () => process(() => postJson("/api/flashcards/continue", { document_id: pendingDoc })));
  const suggest = () => {
    const subjects = CAPS[$("upGrade").value] || {};
    $("subjectList").replaceChildren(...Object.keys(subjects).map(s => new Option(s)));
    $("topicList").replaceChildren(...(subjects[$("upSubject").value] || []).map(t => new Option(t)));
  };
  $("upGrade").addEventListener("change", suggest);
  $("upSubject").addEventListener("input", suggest);
}

function upload(file) {
  if (!file) return;
  const meta = { grade: $("upGrade").value, subject: $("upSubject").value.trim(), topic: $("upTopic").value.trim() };
  if (!meta.grade || !meta.subject || !meta.topic) { toast("Choose a grade, subject and topic first."); return; }
  const fd = new FormData();
  fd.append("file", file);
  Object.entries(meta).forEach(([k, v]) => fd.append(k, v));
  process(() => api("/api/flashcards/upload", { method: "POST", body: fd }));
}

async function process(request) {
  $("uploadStatus").hidden = false;
  document.querySelector("#uploadStatus .spinner").hidden = false;
  $("uploadMsg").textContent = "Reading your notes…";
  $("continueBtn").disabled = true;
  try {
    const d = await request();
    pendingDoc = d.documentId;
    $("continueBtn").hidden = d.finished;
    $("uploadMsg").textContent = d.message;
    if (d.cards.length) showDeck(d.cards, true);
    await Promise.all([loadFilters(), loadStats()]);
  } catch (e) { $("uploadMsg").textContent = "❌ " + e.message; }
  finally {
    $("continueBtn").disabled = false;
    document.querySelector("#uploadStatus .spinner").hidden = true;
  }
}

let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 3500);
}

function initBackground() {
  const c = $("bgCanvas"), x = c.getContext("2d");
  let w, h, m = { x: 0, y: 0 }, p = [];
  const syms = ["📚", "✏️", "🎓", "📐", "🔬", "💡", "🌟", "📖", "🔢", "🅰️", "🏆", "🚀"];
  const rs = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
  rs();
  addEventListener("resize", rs);
  addEventListener("mousemove", e => { m.x = e.clientX; m.y = e.clientY; });
  class P {
    constructor() {
      this.x = Math.random() * w; this.y = Math.random() * h;
      this.s = Math.random() * 20 + 15;
      this.vx = (Math.random() - .5) * .5; this.vy = (Math.random() - .5) * .5;
      this.sym = syms[Math.random() * syms.length | 0];
      this.o = Math.random() * .25 + .08;
      this.r = Math.random() * 6.28; this.rs = (Math.random() - .5) * .02;
    }
    u() {
      const dx = m.x - this.x, dy = m.y - this.y, d = Math.hypot(dx, dy);
      if (d < 140) { this.x -= dx * .02; this.y -= dy * .02; }
      this.x += this.vx; this.y += this.vy; this.r += this.rs;
      if (this.x < 0) this.x = w; if (this.x > w) this.x = 0;
      if (this.y < 0) this.y = h; if (this.y > h) this.y = 0;
    }
    d() {
      x.save(); x.translate(this.x, this.y); x.rotate(this.r);
      x.globalAlpha = this.o; x.font = this.s + "px Arial";
      x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(this.sym, 0, 0); x.restore();
    }
  }
  for (let i = 0; i < 32; i++) p.push(new P());
  (function loop() { x.clearRect(0, 0, w, h); p.forEach(q => { q.u(); q.d(); }); requestAnimationFrame(loop); })();
}
