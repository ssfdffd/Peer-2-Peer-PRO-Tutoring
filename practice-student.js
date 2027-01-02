// ============================================================
// PEER-2-Peer PRO — Student Practice Hub (view + practice)
// ============================================================
const PRACTICE_API = (window.P2P_PRACTICE_API || "https://p2p-practice-worker.buhle-1ce.workers.dev").replace(/\/$/, "");

const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  if (attrs) for (const k in attrs) {
    if (k === "class") n.className = attrs[k];
    else if (k === "html") n.innerHTML = attrs[k];
    else if (k.startsWith("on") && typeof attrs[k] === "function") n.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
    else if (attrs[k] != null) n.setAttribute(k, attrs[k]);
  }
  for (const c of kids) if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  return n;
}
function toast(msg, kind) {
  let host = $("#toast-host"); if (!host) { host = el("div", { id: "toast-host" }); document.body.appendChild(host); }
  const t = el("div", { class: "toast " + (kind || "info") }, msg); host.appendChild(t);
  setTimeout(() => { t.classList.add("out"); setTimeout(() => t.remove(), 300); }, 3200);
}
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

async function api(path, opts = {}) {
  const res = await fetch(PRACTICE_API + path, { ...opts, headers: Object.assign({ "Content-Type": "application/json" }, opts.headers || {}) });
  const ct = res.headers.get("content-type") || "";
  const body = ct.includes("application/json") ? await res.json() : await res.text();
  if (!res.ok) throw new Error((body && body.error) ? body.error : (typeof body === "string" ? body : `HTTP ${res.status}`));
  return body;
}

const State = {
  phase: "setup",
  questions: [], index: 0, responses: [], streak: 0, bestStreak: 0,
  sessionId: null, startedAt: 0,
  grade: 7, subject: "", topic: "", count: 10
};

const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);
const SUBJECTS = ["", "Mathematics", "English", "Life Sciences", "Physical Science", "History", "Geography", "Accounting", "Business Studies"];

// ---------- Render ----------
function render() {
  const root = $("#practice-app"); if (!root) return;
  root.innerHTML = "";
  root.appendChild(topbar());
  if (State.phase === "setup") root.appendChild(renderSetup());
  if (State.phase === "quiz") root.appendChild(renderQuiz());
  if (State.phase === "results") root.appendChild(renderResults());
}

function topbar() {
  return el("nav", { class: "glass-nav" },
    el("a", { href: "student-portal.html", class: "logo-container" },
      el("img", { src: "favicon.ico", alt: "Logo", width: "32", height: "32" }),
      el("span", { class: "logo-glow" }, "Peer-2-Peer ", el("span", { class: "premium" }, "PRO"))
    ),
    el("a", { href: "student-portal.html", class: "back-button" },
      el("i", { class: "fas fa-arrow-left" }), el("span", {}, "Back to Portal")
    )
  );
}

function renderSetup() {
  const gradeSel = el("select", { id: "setup-grade" }, ...GRADES.map(g => el("option", { value: String(g), selected: g === State.grade ? "selected" : null }, "Grade " + g)));
  const countSel = el("select", { id: "setup-count" },
    el("option", { value: "5" }, "5 questions"),
    el("option", { value: "10", selected: "selected" }, "10 questions"),
    el("option", { value: "15" }, "15 questions"),
    el("option", { value: "20" }, "20 questions")
  );
  const subjectSel = el("select", { id: "setup-subject" }, ...SUBJECTS.map(s => el("option", { value: s }, s || "Any Subject")));
  const topicInp = el("input", { id: "setup-topic", type: "text", placeholder: "e.g. Social Media & the Brain (optional)" });

  return el("div", { class: "container" },
    el("section", { class: "panel" },
      el("h2", {}, "🎯 Practice Questions"),
      el("p", { class: "hint" }, "Choose a grade, subject and topic. Questions are ordered: definition MCQs first, then true/false, fill-in-the-blank and calculations."),
      el("div", { class: "form-grid" },
        el("div", { class: "field" }, el("label", {}, "Grade"), gradeSel),
        el("div", { class: "field" }, el("label", {}, "Subject"), subjectSel),
        el("div", { class: "field" }, el("label", {}, "Topic"), topicInp),
        el("div", { class: "field" }, el("label", {}, "Questions"), countSel)
      ),
      el("div", { class: "actions" },
        el("button", { class: "btn primary big", onclick: startPractice }, "▶ Start Practice")
      )
    )
  );
}

function renderQuiz() {
  const q = State.questions[State.index];
  const total = State.questions.length;
  const pct = Math.round((State.index / total) * 100);

  const header = el("div", { class: "quiz-header" },
    el("div", { class: "session-bar" },
      el("span", {}, "Question ", el("b", {}, `${State.index + 1} / ${total}`),
        " · Streak ", el("b", {}, String(State.streak)),
        " · Correct ", el("b", {}, String(State.responses.filter(r => r && r.correct).length))
      ),
      el("button", { class: "btn", onclick: () => { if (confirm("Quit this session?")) resetToSetup(); } }, "✕ Quit")
    ),
    el("div", { class: "progress-bar" }, el("div", { style: "width:" + pct + "%" }))
  );

  const meta = el("div", { class: "q-meta" },
    el("span", { class: "pill" }, q.question_type),
    el("span", { class: "pill" }, q.subject || "General"),
    q.grade ? el("span", { class: "pill" }, "Grade " + q.grade) : null,
    q.kind === "numeric" ? el("span", { class: "pill ghost" }, "Number answer") : el("span", { class: "pill ghost" }, "Choose one")
  );

  let answerRow;
  if (q.options) {
    answerRow = el("div", { class: "answer-row options" });
    q.options.forEach((opt, i) => {
      answerRow.appendChild(el("button", { class: "btn option", onclick: () => submitAnswer(i) }, opt));
    });
  } else {
    const inp = el("input", { id: "answer-input", type: "text", inputmode: "decimal", placeholder: "Type a number" });
    inp.addEventListener("keydown", e => { if (e.key === "Enter") submitAnswer(inp.value); });
    answerRow = el("div", { class: "answer-row" }, inp, el("button", { class: "btn primary", onclick: () => submitAnswer(inp.value) }, "✓ Check"));
    setTimeout(() => inp.focus(), 50);
  }

  const card = el("section", { class: "q-card" },
    meta,
    el("div", { class: "q-num" }, "Q " + (State.index + 1)),
    el("div", { class: "q-front" }, q.front),
    answerRow,
    el("div", { id: "feedback", class: "feedback" })
  );

  return el("div", { class: "container" }, header, card);
}

function renderResults() {
  const total = State.questions.length;
  const correct = State.responses.filter(r => r && r.correct).length;
  const pct = total ? Math.round((correct / total) * 100) : 0;
  const elapsed = Math.round((Date.now() - State.startedAt) / 1000);
  let title = "Keep Practicing!";
  if (pct >= 80) title = "Excellent Work! 🌟";
  else if (pct >= 60) title = "Good Job! 👍";
  else if (pct >= 40) title = "Getting There! 💪";

  const hero = el("section", { class: "panel" },
    el("div", { class: "result-hero" },
      el("p", { class: "hint" }, "Session complete"),
      el("h2", {}, pct + "%"),
      el("p", {}, `${correct} / ${total} correct · ${elapsed}s · Best streak ${State.bestStreak}`),
      el("p", { style: "font-size:18px;margin-top:10px;color:var(--green)" }, title)
    ),
    el("div", { class: "actions" },
      el("button", { class: "btn primary", onclick: () => startPractice() }, "🔄 Try again"),
      el("button", { class: "btn", onclick: resetToSetup }, "← Back to setup")
    )
  );

  const list = el("ul", { class: "result-list" });
  State.responses.forEach((r, i) => {
    if (!r) return;
    list.appendChild(el("li", { class: r.correct ? "ok" : "bad" },
      el("div", { class: "q" }, "Q" + (i + 1) + ": " + r.question.front),
      el("div", { class: "a" }, r.correct ? "✓ " + r.given : "✗ You: " + r.given + " · Correct: " + r.expected)
    ));
  });

  return el("div", { class: "container" }, hero, el("section", { class: "panel" }, el("h2", {}, "📋 Review"), list));
}

// ---------- Flows ----------
async function startPractice() {
  const grade = parseInt($("#setup-grade")?.value, 10) || State.grade;
  const subject = ($("#setup-subject")?.value || "").trim();
  const topic = ($("#setup-topic")?.value || "").trim();
  const count = Math.max(1, Math.min(40, parseInt($("#setup-count")?.value || "10", 10)));
  State.grade = grade; State.subject = subject; State.topic = topic; State.count = count;
  try {
    toast("Loading questions…", "info");
    const r = await api("/api/questions/session", {
      method: "POST", body: JSON.stringify({ grade, subject: subject || undefined, topic: topic || undefined, count })
    });
    if (!r.queue || !r.queue.length) { toast("No questions found. Try a different topic.", "warn"); return; }
    beginQuiz(r.queue, r.session_id);
  } catch (err) { toast("Load failed: " + err.message, "error"); }
}

function beginQuiz(questions, sessionId) {
  State.questions = questions; State.index = 0;
  State.responses = new Array(questions.length).fill(null);
  State.streak = 0; State.bestStreak = 0;
  State.sessionId = sessionId; State.startedAt = Date.now();
  State.phase = "quiz"; render();
}

async function submitAnswer(given) {
  const q = State.questions[State.index];
  if (given == null || (typeof given === "string" && !given.trim())) { toast("Answer first", "warn"); return; }
  const payload = { question_id: q.id, session_id: State.sessionId, given: typeof given === "number" ? String(given) : given, answer_index: typeof given === "number" ? given : undefined, time_ms: 0 };
  try {
    const r = await api("/api/questions/check", { method: "POST", body: JSON.stringify(payload) });
    State.responses[State.index] = { question: q, given, correct: r.correct, expected: r.correct_answer };
    if (r.correct) { State.streak = r.streak || State.streak + 1; State.bestStreak = Math.max(State.bestStreak, State.streak); }
    else State.streak = 0;

    const fb = $("#feedback");
    if (fb) {
      fb.className = "feedback show " + (r.correct ? "ok" : "bad");
      fb.innerHTML = "";
      fb.appendChild(el("div", {}, r.correct ? "✓ Correct!" : "✗ Not quite."));
      if (!r.correct) fb.appendChild(el("div", { class: "expected" }, "Correct answer: ", el("code", {}, r.correct_answer || "")));
      if (r.explanation) fb.appendChild(el("div", { class: "expected" }, r.explanation));
      const next = el("button", { class: "btn primary", onclick: nextQuestion }, State.index + 1 >= State.questions.length ? "🏁 See results" : "Next →");
      fb.appendChild(next);
    }
    // disable inputs
    $$(".option, #answer-input").forEach(x => { x.disabled = true; });
    $$(".answer-row .btn.primary").forEach(x => { x.disabled = true; });
  } catch (err) { toast("Check failed: " + err.message, "error"); }
}

function nextQuestion() {
  if (State.index + 1 >= State.questions.length) { State.phase = "results"; render(); }
  else { State.index++; render(); }
}

function resetToSetup() { State.phase = "setup"; State.questions = []; State.responses = []; State.index = 0; State.streak = 0; render(); }

// ---------- Boot ----------
document.addEventListener("DOMContentLoaded", render);
