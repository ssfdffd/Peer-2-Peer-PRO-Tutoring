// ============================================================
// PEER-2-Peer PRO — Flashcard Hub frontend
// ============================================================
const API_BASE = (window.P2P_API_BASE || "https://p2p-flashcard-worker.buhle-1ce.workers.dev").replace(/\/$/, "");

// ---------- tiny DOM helpers ----------
const $  = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    if (k === "class") n.className = attrs[k];
    else if (k.startsWith("on") && typeof attrs[k] === "function")
      n.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
    else if (attrs[k] != null) n.setAttribute(k, attrs[k]);
  }
  for (const c of kids) if (c != null)
    n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  return n;
}

// ---------- Session ----------
const Session = {
  _get(k, d) { try { return localStorage.getItem(k) || d; } catch { return d; } },
  _set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  email() { return this._get("p2p_email", ""); },
  id() { const v = parseInt(this._get("p2p_session_id", "0"), 10); return Number.isFinite(v) ? v : 0; },
  save(e, id) { this._set("p2p_email", e); this._set("p2p_session_id", String(id)); },
  clear() { this._set("p2p_email", ""); this._set("p2p_session_id", "0"); },
  ok() { return !!this.email() && this.id() > 0; }
};
function authHeaders(extra) {
  const h = Object.assign({}, extra || {});
  if (Session.ok()) {
    h["X-Session-Email"] = Session.email();
    h["X-Session-Id"] = String(Session.id());
  }
  return h;
}
async function api(path, opts) {
  opts = opts || {};
  const res = await fetch(API_BASE + path, { ...opts, headers: authHeaders(opts.headers || {}) });
  const ct = res.headers.get("content-type") || "";
  const body = ct.includes("application/json") ? await res.json() : await res.text();
  if (!res.ok) {
    const msg = body && body.error ? body.error : (typeof body === "string" ? body : `HTTP ${res.status}`);
    throw new Error(msg);
  }
  return body;
}

// ---------- toast ----------
let toastTimer = null;
function toast(msg, kind) {
  const t = $("#toast");
  if (!t) return;
  t.textContent = msg;
  t.className = "toast show" + (kind === "error" ? " error" : "");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = "toast" + (kind === "error" ? " error" : ""); }, 3400);
}

// ---------- constants ----------
const SUBJECTS = ["Mathematics","Mathematical Literacy","Physical Sciences","Life Sciences",
  "Geography","History","Accounting","EMS","English","Afrikaans","isiZulu","General"];
const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);

// ---------- state ----------
const State = {
  cards: [],
  idx: 0,
  deck: [],
  busy: false
};

// ---------- auth ----------
function openAuthDialog() {
  const existing = $("#auth-overlay"); if (existing) existing.remove();
  const email = el("input", { id: "auth-email", type: "email", placeholder: "you@school.co.za", value: Session.email() });
  const sid = el("input", { id: "auth-sid", type: "number", min: "1", placeholder: "Session ID", value: Session.id() || "" });
  const overlay = el("div", { id: "auth-overlay", class: "overlay" },
    el("div", { class: "dialog", style: "background:var(--navy);border:1px solid var(--green);border-radius:20px;padding:26px;max-width:400px;width:100%" },
      el("h3", { style: "font-family:Fredoka,sans-serif;color:var(--sky);margin-bottom:6px" }, "Sign in"),
      el("p", { class: "muted", style: "color:var(--text-muted);font-size:.88rem;margin-bottom:16px" },
        "Enter your email. A session ID is returned (or use an existing one)."),
      el("div", { class: "field" }, el("label", {}, "Email"), email),
      el("div", { class: "field" }, el("label", {}, "Session ID (optional)"), sid),
      el("div", { style: "display:flex;justify-content:flex-end;gap:10px;margin-top:20px" },
        el("button", { class: "control-btn", onclick: () => overlay.remove() }, "Cancel"),
        el("button", { class: "btn-primary", onclick: async () => {
          const e = (email.value || "").trim().toLowerCase();
          let s = parseInt(sid.value, 10);
          if (!e) { toast("Enter an email", "error"); return; }
          try {
            if (!Number.isFinite(s) || s < 1) {
              const r = await api("/api/session", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email: e })
              });
              s = r.id;
            }
            Session.save(e, s);
            overlay.remove();
            updateSessionUI();
            await loadStats();
            toast("Signed in as " + e);
          } catch (err) {
            toast("Sign in failed: " + err.message, "error");
          }
        } }, "Save")
      )
    )
  );
  document.body.appendChild(overlay);
}

function updateSessionUI() {
  const lbl = $("#sessionLabel");
  const btn = $("#signInBtn");
  if (Session.ok()) {
    lbl.textContent = "Signed in: " + Session.email();
    btn.innerHTML = '<i class="fas fa-user"></i><span>Switch</span>';
  } else {
    lbl.textContent = "Not signed in";
    btn.innerHTML = '<i class="fas fa-user"></i><span>Sign in</span>';
  }
}

// ---------- populate selects ----------
function populateSelects() {
  const add = (sel, opts) => {
    if (!sel) return;
    sel.innerHTML = "";
    for (const o of opts) {
      const opt = document.createElement("option");
      opt.value = o.v; opt.textContent = o.l;
      sel.appendChild(opt);
    }
  };
  add($("#gradeSelect"), [{ v: "", l: "Any" }, ...GRADES.map(g => ({ v: g, l: "Grade " + g }))]);
  add($("#subjectSelect"), [{ v: "", l: "Any" }, ...SUBJECTS.map(s => ({ v: s, l: s }))]);
  add($("#genGrade"), GRADES.map(g => ({ v: g, l: "Grade " + g })));
  add($("#upGrade"), GRADES.map(g => ({ v: g, l: "Grade " + g })));
  $("#genGrade").value = "7";
  $("#upGrade").value = "7";
}

// ---------- stats ----------
async function loadStats() {
  if (!Session.ok()) return;
  try {
    const s = await api("/api/stats", { method: "GET" });
    $("#statPlatform").textContent = s.platform ?? 0;
    $("#statSchool").textContent = s.school ?? 0;
    $("#statPersonal").textContent = s.personal ?? 0;
    $("#statMastered").textContent = s.mastered ?? 0;
  } catch (e) { /* silent */ }
}

// ---------- browse ----------
async function onBrowse() {
  if (!Session.ok()) { openAuthDialog(); return; }
  const qs = new URLSearchParams();
  const g = $("#gradeSelect").value; if (g) qs.set("grade", g);
  const s = $("#subjectSelect").value; if (s) qs.set("subject", s);
  const t = $("#topicInput").value.trim(); if (t) qs.set("topic", t);
  qs.set("scope", $("#scopeSelect").value || "all");
  qs.set("limit", "200");
  try {
    const r = await api("/api/flashcards?" + qs.toString(), { method: "GET" });
    if (!r.cards || !r.cards.length) { toast("No cards match those filters", "error"); return; }
    startDeck(r.cards);
  } catch (err) { toast("Browse failed: " + err.message, "error"); }
}

// ---------- generate ----------
async function onGenerate() {
  if (!Session.ok()) { openAuthDialog(); return; }
  if (State.busy) return;
  State.busy = true;
  const btn = $("#genBtn");
  btn.disabled = true;
  const old = btn.innerHTML;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating…';
  try {
    const grade = parseInt($("#genGrade").value, 10);
    const count = parseInt($("#genCount").value || "12", 10);
    const r = await api("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ grade, count })
    });
    toast(`Generated ${r.count} practice card(s)`);
    const cards = r.cards.map(c => ({
      front_text: c.front, back_text: c.back,
      subject: "Mathematics", grade, topic: "Algorithmic",
      generation_method: "algorithmic"
    }));
    startDeck(cards);
  } catch (err) {
    toast("Generate failed: " + err.message, "error");
  } finally {
    State.busy = false;
    btn.disabled = false;
    btn.innerHTML = old;
  }
}

// ---------- upload ----------
let pickedFile = null;
function wireUpload() {
  const zone = $("#dropZone");
  const input = $("#fileInput");
  if (!zone || !input) return;
  zone.addEventListener("click", () => input.click());
  zone.addEventListener("dragover", e => { e.preventDefault(); zone.classList.add("drag"); });
  zone.addEventListener("dragleave", () => zone.classList.remove("drag"));
  zone.addEventListener("drop", e => {
    e.preventDefault();
    zone.classList.remove("drag");
    const f = e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) { pickedFile = f; handleUpload(f); }
  });
  input.addEventListener("change", e => {
    const f = e.target.files && e.target.files[0];
    if (f) { pickedFile = f; handleUpload(f); }
  });
}

async function handleUpload(file) {
  if (!Session.ok()) { openAuthDialog(); return; }
  if (State.busy) return;
  if (file.size > 12 * 1024 * 1024) { toast("File too large (max 12 MB)", "error"); return; }

  State.busy = true;
  const status = $("#uploadStatus");
  const msg = $("#uploadMsg");
  status.hidden = false;
  msg.textContent = "Processing " + file.name + "…";

  const fd = new FormData();
  fd.append("file", file);
  fd.append("scope", $("#upScope").value);
  fd.append("subject", $("#upSubject").value || "General");
  fd.append("grade", $("#upGrade").value);
  fd.append("topic", $("#upTopic").value || "");

  try {
    const r = await api("/api/extract", { method: "POST", body: fd });
    const warn = (r.warnings || []).length ? " · " + r.warnings.join("; ") : "";
    msg.textContent = `Done — ${r.cards} card(s) from ${String(r.format).toUpperCase()}${warn}`;
    toast(`Generated ${r.cards} card(s)`);
    if (r.preview && r.preview.length) {
      const cards = r.preview.map(c => ({
        front_text: c.front, back_text: c.back,
        subject: r.subject, grade: r.grade, topic: r.topic,
        generation_method: c.method
      }));
      startDeck(cards);
    }
    loadStats();
  } catch (err) {
    msg.textContent = "Upload failed";
    toast("Upload failed: " + err.message, "error");
  } finally {
    State.busy = false;
    setTimeout(() => { status.hidden = true; }, 2500);
  }
}

// ---------- deck / player ----------
function startDeck(cards) {
  State.deck = cards.slice();
  State.cards = cards.slice();
  State.idx = 0;
  const box = $("#playerBox");
  box.hidden = false;
  renderCard();
  box.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderCard() {
  const d = State.deck;
  if (!d.length) return;
  State.idx = Math.max(0, Math.min(State.idx, d.length - 1));
  const c = d[State.idx];
  const fc = $("#flashcard");
  fc.classList.remove("flipped");
  $("#cardQ").textContent = c.front_text || "—";
  $("#cardA").textContent = c.back_text || "—";
  $("#cardCounter").textContent = `Card ${State.idx + 1} of ${d.length}`;
  $("#progressFill").style.width = `${((State.idx + 1) / d.length) * 100}%`;
}

function wirePlayer() {
  const fc = $("#flashcard");
  fc.addEventListener("click", () => fc.classList.toggle("flipped"));

  $("#prevBtn").addEventListener("click", () => { State.idx--; renderCard(); });
  $("#nextBtn").addEventListener("click", () => { State.idx++; renderCard(); });
  $("#againBtn").addEventListener("click", () => { State.idx++; renderCard(); });
  $("#knownBtn").addEventListener("click", () => { State.idx++; renderCard(); });
  $("#shuffleBtn").addEventListener("click", () => {
    for (let i = State.deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [State.deck[i], State.deck[j]] = [State.deck[j], State.deck[i]];
    }
    State.idx = 0;
    renderCard();
    toast("Deck shuffled");
  });
}

// ---------- background canvas + floating symbols ----------
function initCanvas() {
  const canvas = $("#bgCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let w, h, particles;
  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    particles = Array.from({ length: 60 }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: Math.random() * 2 + 0.5,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      a: Math.random() * 0.5 + 0.1
    }));
  }
  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (const p of particles) {
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
      if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(127,223,240,${p.a})`;
      ctx.fill();
    }
    requestAnimationFrame(draw);
  }
  resize();
  window.addEventListener("resize", resize);
  draw();
}

function initFloatingSymbols() {
  const host = $("#floatingSymbols");
  if (!host) return;
  const syms = ["∑", "π", "√", "∞", "∫", "∆", "θ", "λ", "α", "β"];
  for (let i = 0; i < 10; i++) {
    const s = document.createElement("span");
    s.className = "symbol";
    s.textContent = syms[i % syms.length];
    s.style.left = (Math.random() * 100) + "%";
    s.style.fontSize = (1.2 + Math.random() * 1.8) + "rem";
    s.style.animationDuration = (14 + Math.random() * 18) + "s";
    s.style.animationDelay = (Math.random() * 10) + "s";
    host.appendChild(s);
  }
}

// ---------- boot ----------
document.addEventListener("DOMContentLoaded", () => {
  populateSelects();
  updateSessionUI();
  wireUpload();
  wirePlayer();
  initCanvas();
  initFloatingSymbols();

  $("#signInBtn").addEventListener("click", openAuthDialog);
  $("#loadBtn").addEventListener("click", onBrowse);
  $("#genBtn").addEventListener("click", onGenerate);

  if (Session.ok()) {
    loadStats();
  } else {
    setTimeout(openAuthDialog, 600);
  }
});
