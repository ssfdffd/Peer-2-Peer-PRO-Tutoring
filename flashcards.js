// ============================================================
// PEER-2-Peer PRO | Flashcard Hub Frontend
// ============================================================
const API_BASE = "https://p2p-flashcard-worker.buhle-1ce.workers.dev"; // UPDATE THIS

const CAPS = {
  "1": { "Home Language": ["Phonics", "Sight Words"], "Mathematics": ["Addition", "Subtraction", "Shapes"], "Life Skills": ["My Body", "Safety"] },
  "2": { "Home Language": ["Spelling", "Sentences"], "Mathematics": ["Addition", "Subtraction", "Time"], "Life Skills": ["Animals", "Plants"] },
  "3": { "Home Language": ["Grammar", "Stories"], "Mathematics": ["Multiplication", "Division", "Money"], "Natural Science": ["Living Things", "Materials"] },
  "4": { "Home Language": ["Comprehension", "Poetry"], "Mathematics": ["Fractions", "Geometry"], "Natural Science": ["Plants & Animals", "Solids & Liquids"], "Social Sciences": ["Map Skills", "Early Settlers"] },
  "5": { "Home Language": ["Reading"], "Mathematics": ["Decimals", "Percentages", "2D Shapes"], "Natural Science": ["Energy", "Matter"], "Social Sciences": ["Geography", "History"] },
  "6": { "Home Language": ["Writing"], "Mathematics": ["Algebra Intro", "Data Handling"], "Natural Science": ["Forces", "Electricity"], "EMS": ["Entrepreneurship", "Financial Literacy"] },
  "7": { "Home Language": ["Literature"], "Mathematics": ["Integers", "Expressions"], "Natural Science": ["Cells", "Energy"], "Social Sciences": ["Democracy", "Climate"] },
  "8": { "Home Language": ["Language"], "Mathematics": ["Algebra", "Geometry", "Statistics"], "Natural Science": ["Matter", "Life & Living", "Energy"], "EMS": ["Economics", "Business"] },
  "9": { "Home Language": ["Literature"], "Mathematics": ["Equations", "Trigonometry Intro"], "Physical Science": ["Reactions", "Motion"], "Life Sciences": ["Cells", "Body Systems"], "Social Sciences": ["History", "Geography"] },
  "10": { "Home Language": ["Literature"], "Mathematics": ["Functions", "Trigonometry", "Finance"], "Physical Science": ["Matter", "Waves", "Vectors"], "Life Sciences": ["Biology", "Genetics"], "Accounting": ["Equation", "Journals"], "Business Studies": ["Environments", "Ventures"] },
  "11": { "Home Language": ["Literature"], "Mathematics": ["Calculus Intro", "Statistics"], "Physical Science": ["Chemical Change", "Mechanics"], "Life Sciences": ["Biodiversity", "Physiology"], "Economics": ["Micro", "Macro"], "History": ["Cold War", "Civil Rights"] },
  "12": { "Home Language": ["Literature"], "Mathematics": ["Calculus", "Probability", "Geometry"], "Physical Science": ["Organic Chem", "Electrodynamics"], "Life Sciences": ["Reproduction", "Evolution"], "Accounting": ["Statements", "VAT"], "Geography": ["Climate", "Geomorphology"] }
};

const $ = id => document.getElementById(id);
const authHeaders = () => ({
  "X-Session-Email": sessionStorage.getItem("p2p_email") || "",
  "X-Session-Id": sessionStorage.getItem("p2p_sessionId") || ""
});

let deck = [], idx = 0;

document.addEventListener("DOMContentLoaded", async () => {
  initBackground();
  populateGrades(["gradeSelect", "genGrade", "upGrade"]);
  wireBrowse();
  wirePlayer();
  wireGenerate();
  wireUpload();
  await loadStats();
});

function populateGrades(ids) {
  ids.forEach(id => {
    const sel = $(id);
    if (!sel) return;
    sel.innerHTML = '<option value="">Select...</option>';
    for (let g = 1; g <= 12; g++) {
      const o = document.createElement("option");
      o.value = g;
      o.textContent = `Grade ${g}`;
      sel.appendChild(o);
    }
  });
}

async function loadStats() {
  try {
    const r = await fetch(`${API_BASE}/api/flashcards/stats`, { headers: authHeaders() });
    if (!r.ok) return;
    const d = await r.json();
    $("statPlatform").textContent = d.stats?.platform || 0;
    $("statSchool").textContent = d.stats?.school || 0;
    $("statPersonal").textContent = d.stats?.personal || 0;
    $("statMastered").textContent = d.stats?.mastered || 0;
  } catch (e) {
    console.error("Stats load failed", e);
  }
}

function wireBrowse() {
  $("gradeSelect").addEventListener("change", e => {
    const g = e.target.value;
    const sub = $("subjectSelect"), top = $("topicSelect");
    sub.innerHTML = '<option value="">Select...</option>';
    top.innerHTML = '<option value="">Select...</option>';
    sub.disabled = !g;
    top.disabled = true;
    $("loadBtn").disabled = true;
    if (g && CAPS[g]) {
      Object.keys(CAPS[g]).forEach(s => {
        const o = document.createElement("option");
        o.value = s;
        o.textContent = s;
        sub.appendChild(o);
      });
    }
  });

  $("subjectSelect").addEventListener("change", e => {
    const g = $("gradeSelect").value;
    const s = e.target.value;
    const top = $("topicSelect");
    top.innerHTML = '<option value="">Select...</option>';
    top.disabled = !s;
    $("loadBtn").disabled = true;
    if (g && s && CAPS[g][s]) {
      CAPS[g][s].forEach(t => {
        const o = document.createElement("option");
        o.value = t;
        o.textContent = t;
        top.appendChild(o);
      });
    }
  });

  $("topicSelect").addEventListener("change", () => {
    $("loadBtn").disabled = !($("gradeSelect").value && $("subjectSelect").value && $("topicSelect").value);
  });

  $("loadBtn").addEventListener("click", loadDeck);
}

async function loadDeck() {
  $("loadBtn").disabled = true;
  $("loadBtn").innerHTML = '<i class="fas fa-spinner fa-spin"></i> Loading…';
  try {
    const p = new URLSearchParams({
      grade: $("gradeSelect").value,
      subject: $("subjectSelect").value,
      topic: $("topicSelect").value
    });
    
    const r = await fetch(`${API_BASE}/api/flashcards?${p}`, { headers: authHeaders() });
    const d = await r.json();
    
    if (!d.success) throw new Error(d.error || "Failed to load deck");
    if (!d.cards.length) {
      toast("No cards found for this selection. Try Generate or Upload.");
      $("loadBtn").innerHTML = '<i class="fas fa-play"></i> Start Studying';
      $("loadBtn").disabled = false;
      return;
    }
    
    deck = d.cards;
    idx = 0;
    $("playerBox").hidden = false;
    renderCard();
    $("playerBox").scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (e) {
    toast("Error: " + e.message);
  } finally {
    $("loadBtn").innerHTML = '<i class="fas fa-play"></i> Start Studying';
    $("loadBtn").disabled = false;
  }
}

function renderCard() {
  if (!deck.length) return;
  const c = deck[idx];
  $("cardQ").textContent = c.front;
  $("cardA").textContent = c.back;
  $("cardCounter").textContent = `Card ${idx + 1} of ${deck.length} · ${c.method || 'Flashcard'}`;
  $("progressFill").style.width = `${((idx + 1) / deck.length) * 100}%`;
  $("flashcard").classList.remove("flipped");
}

function wirePlayer() {
  $("flashcard").addEventListener("click", () => $("flashcard").classList.toggle("flipped"));
  $("prevBtn").onclick = () => { if (idx > 0) { idx--; renderCard(); } };
  $("nextBtn").onclick = () => { if (idx < deck.length - 1) { idx++; renderCard(); } else toast("🎉 Deck complete!"); };
  $("shuffleBtn").onclick = () => { deck.sort(() => Math.random() - 0.5); idx = 0; renderCard(); };
  $("knownBtn").onclick = () => mark("known");
  $("againBtn").onclick = () => mark("again");
}

async function mark(status) {
  const c = deck[idx];
  if (!c || !c.id) return;
  try {
    await fetch(`${API_BASE}/api/flashcards/progress`, {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify({ cardId: c.id, status })
    });
  } catch (e) {
    console.error("Progress save failed", e);
  }
  
  if (status === "known") {
    const current = parseInt($("statMastered").textContent) || 0;
    $("statMastered").textContent = current + 1;
  }
  
  if (idx < deck.length - 1) {
    idx++;
    renderCard();
  } else {
    toast("🎉 Deck complete!");
  }
}

function wireGenerate() {
  $("genBtn").addEventListener("click", async () => {
    const g = $("genGrade").value;
    if (!g) { toast("Pick a grade."); return; }
    $("genBtn").disabled = true;
    $("genBtn").innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating…';
    try {
      const r = await fetch(`${API_BASE}/api/flashcards/generate`, {
        method: "POST",
        headers: { ...authHeaders(), "Content-Type": "application/json" },
        body: JSON.stringify({ grade: g, count: $("genCount").value })
      });
      const d = await r.json();
      if (!d.success) throw new Error(d.error);
      deck = d.cards.map(c => ({ id: "gen-" + Math.random().toString(36).slice(2), front: c.front, back: c.back, method: "algorithmic" }));
      idx = 0;
      $("playerBox").hidden = false;
      renderCard();
      $("playerBox").scrollIntoView({ behavior: "smooth" });
    } catch (e) {
      toast("Error: " + e.message);
    } finally {
      $("genBtn").disabled = false;
      $("genBtn").innerHTML = '<i class="fas fa-bolt"></i> Generate Deck';
    }
  });
}

function wireUpload() {
  const zone = $("dropZone"), input = $("fileInput");
  zone.addEventListener("click", () => input.click());
  ["dragover", "dragenter"].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.add("drag"); }));
  ["dragleave", "drop"].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.remove("drag"); }));
  zone.addEventListener("drop", e => { if (e.dataTransfer.files[0]) upload(e.dataTransfer.files[0]); });
  input.addEventListener("change", e => { if (e.target.files[0]) upload(e.target.files[0]); });
}

async function upload(file) {
  if (!file) return;
  const status = $("uploadStatus");
  status.hidden = false;
  $("uploadMsg").textContent = "Uploading & parsing…";
  const fd = new FormData();
  fd.append("file", file);
  fd.append("grade", $("upGrade").value || "7");
  fd.append("subject", $("upSubject").value || "General");
  fd.append("topic", $("upTopic").value || "General");
  // FIX: Removed $("upScope") since it was removed from the HTML. Defaulting to "personal".
  fd.append("scope", "personal"); 
  
  try {
    $("uploadMsg").textContent = "Running 7-method extraction pipeline…";
    const r = await fetch(`${API_BASE}/api/flashcards/upload`, { method: "POST", headers: authHeaders(), body: fd });
    const d = await r.json();
    if (!d.success) throw new Error(d.error || "Upload failed");
    
    $("uploadMsg").textContent = `✅ ${d.saved} flashcards + ${d.questionsSaved || 0} practice questions generated from ${file.name}`;
    
    if (d.cards && d.cards.length) {
      deck = d.cards.map(c => ({ id: c.id, front: c.front, back: c.back, method: c.method }));
      idx = 0;
      $("playerBox").hidden = false;
      renderCard();
    }
    loadStats();
    toast(d.message || `Created ${d.saved} flashcards!`);
  } catch (e) {
    $("uploadMsg").textContent = "❌ " + e.message;
    toast("Upload failed: " + e.message);
  } finally {
    setTimeout(() => status.hidden = true, 5000);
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
