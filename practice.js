// ============================================================
// PEER-2-Peer PRO — Practice Questions Frontend (FINAL)
// No login required. Grade + Topic -> Practice.
// All syntax errors fixed. API endpoints aligned to worker.
// Navbar updated to match brand standards.
// ============================================================

const API_BASE = (window.P2P_API_BASE || "https://p2p-live-lessons-worker.buhle-1ce.workers.dev").replace(/\/$/, "");

// ---------- DOM helpers ----------
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

function el(tag, attrs, ...kids) {
  const n = document.createElement(tag);
  if (attrs) {
    for (const k in attrs) {
      if (k === "class") n.className = attrs[k];
      else if (k === "html") n.innerHTML = attrs[k];
      else if (k.startsWith("on") && typeof attrs[k] === "function") {
        n.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
      }
      else if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    }
  }
  for (const c of kids) {
    if (c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  }
  return n;
}

function toast(msg, kind) {
  let host = $("#toast-host");
  if (!host) {
    host = el("div", { id: "toast-host" });
    document.body.appendChild(host);
  }
  const t = el("div", { class: "toast " + (kind || "info") }, msg);
  host.appendChild(t);
  setTimeout(() => {
    t.classList.add("out");
    setTimeout(() => t.remove(), 300);
  }, 3200);
}

// ---------- App state ----------
const State = {
  phase: "setup",
  questions: [],
  index: 0,
  responses: [],
  startedAt: 0,
  grade: 7,
  source: "math",
  count: 10
};

const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);

// ---------- API ----------
async function api(path, opts) {
  opts = opts || {};
  const res = await fetch(API_BASE + path, {
    ...opts,
    headers: Object.assign({ "Content-Type": "application/json" }, opts.headers || {})
  });
  const ct = res.headers.get("content-type") || "";
  const body = ct.includes("application/json") ? await res.json() : await res.text();
  if (!res.ok) {
    const msg = (body && body.error) ? body.error : (typeof body === "string" ? body : `HTTP ${res.status}`);
    throw new Error(msg);
  }
  return body;
}

// ---------- Renderers ----------
function render() {
  const root = $("#practice-app");
  if (!root) return;
  root.innerHTML = "";
  root.appendChild(topbar()); // <-- Updated to render the new navbar
  if (State.phase === "setup") root.appendChild(renderSetup());
  if (State.phase === "quiz") root.appendChild(renderQuiz());
  if (State.phase === "results") root.appendChild(renderResults());
}

// ✅ FIX: Updated topbar to generate the consistent brand navbar
function topbar() {
  return el("nav", { class: "glass-nav" },
    el("a", { href: "student-portal.html", class: "logo-container" },
      el("img", { src: "favicon.ico", alt: "Brand Logo", width: "32", height: "32" }),
      el("span", { class: "logo-glow" }, 
        "Peer-2-Peer ", 
        el("span", { class: "premium" }, "PRO")
      )
    ),
    el("a", { href: "student-portal.html", class: "back-button" },
      el("i", { class: "fas fa-arrow-left" }),
      el("span", {}, "Back to Portal")
    )
  );
}

// ---------- Setup view ----------
function renderSetup() {
  const gradeSelect = el("select", { id: "setup-grade" },
    ...GRADES.map(g => el("option", { value: String(g), selected: g === State.grade ? "selected" : null }, "Grade " + g))
  );

  const countSelect = el("select", { id: "setup-count" },
    el("option", { value: "5" }, "5 questions"),
    el("option", { value: "10", selected: "selected" }, "10 questions"),
    el("option", { value: "15" }, "15 questions"),
    el("option", { value: "20" }, "20 questions")
  );

  const subjectSelect = el("select", { id: "setup-subject" },
    el("option", { value: "" }, "Any Subject"),
    el("option", { value: "Mathematics" }, "Mathematics"),
    el("option", { value: "English" }, "English"),
    el("option", { value: "Life Sciences" }, "Life Sciences"),
    el("option", { value: "Physical Science" }, "Physical Science"),
    el("option", { value: "History" }, "History"),
    el("option", { value: "Geography" }, "Geography"),
    el("option", { value: "Accounting" }, "Accounting"),
    el("option", { value: "Business Studies" }, "Business Studies")
  );

  const topicInput = el("input", { id: "setup-topic", type: "text", placeholder: "e.g. Photosynthesis (optional)" });

  const mathPanel = el("section", { class: "panel" },
    el("h2", {}, "🧮 Math Practice"),
    el("p", { class: "hint" }, "Algorithmic questions generated on the fly. Each question is verified before being shown."),
    el("div", { class: "form-grid" },
      el("div", { class: "field" }, el("label", { for: "setup-grade" }, "Grade"), gradeSelect.cloneNode(true)),
      el("div", { class: "field" }, el("label", { for: "setup-count" }, "Questions"), countSelect.cloneNode(true))
    ),
    el("div", { class: "actions" },
      el("button", { class: "btn primary big", onclick: () => startMathPractice() }, "▶ Start Math Practice")
    )
  );

  const theoryPanel = el("section", { class: "panel" },
    el("h2", {}, "📚 Theory Practice"),
    el("p", { class: "hint" }, "Questions from approved platform flashcards. Pick a subject and topic to filter."),
    el("div", { class: "form-grid" },
      el("div", { class: "field" }, el("label", { for: "setup-grade" }, "Grade"), gradeSelect.cloneNode(true)),
      el("div", { class: "field" }, el("label", { for: "setup-subject" }, "Subject"), subjectSelect),
      el("div", { class: "field" }, el("label", { for: "setup-topic" }, "Topic"), topicInput),
      el("div", { class: "field" }, el("label", { for: "setup-count" }, "Questions"), countSelect.cloneNode(true))
    ),
    el("div", { class: "actions" },
      el("button", { class: "btn primary big", onclick: () => startTheoryPractice() }, "▶ Start Theory Practice")
    )
  );

  return el("div", { class: "container" }, mathPanel, theoryPanel);
}

// ---------- Quiz view ----------
function renderQuiz() {
  const q = State.questions[State.index];
  const total = State.questions.length;
  const pct = Math.round((State.index / total) * 100);

  const header = el("div", { class: "quiz-header" },
    el("div", { class: "session-bar" },
      el("span", {}, "Question ", el("b", {}, `${State.index + 1} / ${total}`),
        " · ", el("b", {}, q.subject || "General"),
        q.grade ? " · Grade " + q.grade : ""
      ),
      el("button", { class: "btn", onclick: () => { if (confirm("Abandon this session?")) resetToSetup(); } }, "✕ Quit")
    ),
    el("div", { class: "progress-bar" }, el("div", { style: "width: " + pct + "%" }))
  );

  const meta = el("div", { class: "q-meta" },
    el("span", { class: "pill" }, q.subject || "General"),
    q.grade ? el("span", { class: "pill" }, "Grade " + q.grade) : null,
    el("span", { class: "pill ghost" }, q.kind === "numeric" ? "Number answer" : "Text answer"),
    q.source ? el("span", { class: "pill ghost" }, q.source) : null
  );

  const input = el("input", {
    id: "answer-input",
    type: "text",
    inputmode: q.kind === "numeric" ? "decimal" : "text",
    autocomplete: "off",
    autocapitalize: "off",
    spellcheck: "false",
    placeholder: q.kind === "numeric" ? "Type a number (e.g. 12, 3.5, 1/2)" : "Type your answer"
  });
  input.addEventListener("keydown", e => { if (e.key === "Enter") submitAnswer(); });

  const checkBtn = el("button", { class: "btn primary", onclick: submitAnswer }, "✓ Check answer");
  const feedback = el("div", { id: "feedback", class: "feedback" });
  const hintBtn = q.hint ? el("button", { class: "btn", onclick: () => toast("Hint: " + q.hint, "warn") }, "💡 Hint") : null;

  const card = el("section", { class: "q-card" },
    meta,
    el("div", { class: "q-num" }, "Q " + (State.index + 1)),
    el("div", { class: "q-front" }, formatFront(q.front)),
    el("div", { class: "answer-row" }, input, checkBtn, hintBtn),
    feedback
  );

  setTimeout(() => input.focus(), 50);
  return el("div", { class: "container" }, header, card);
}

function formatFront(text) {
  const frag = document.createDocumentFragment();
  const parts = String(text).split(/(\b\d+\/\d+\b|[A-Za-z]\^\d+|\b\d+x\b)/g);
  for (const p of parts) {
    if (!p) continue;
    if (/^\d+\/\d+$/.test(p) || /^[A-Za-z]\^\d+$/.test(p) || /^\d+x$/.test(p)) {
      const span = el("span", { class: "formula" }, p.replace("^", "ⁿ").replace(/^([A-Za-z])/, m => m));
      const m = p.match(/^([A-Za-z])\^(\d+)$/);
      if (m) {
        span.textContent = "";
        span.appendChild(document.createTextNode(m[1]));
        const sup = el("sup", {});
        sup.textContent = m[2];
        span.appendChild(sup);
      }
      frag.appendChild(span);
    } else {
      frag.appendChild(document.createTextNode(p));
    }
  }
  return frag;
}

// ---------- Submit answer ----------
async function submitAnswer() {
  const input = $("#answer-input");
  if (!input) return;
  const given = input.value.trim();
  if (!given) { toast("Type an answer first", "warn"); return; }

  const btn = event && event.currentTarget;
  if (btn) btn.disabled = true;

  const q = State.questions[State.index];
  try {
    const r = await api("/api/practice/check-public", {
      method: "POST",
      body: JSON.stringify({ question: q, answer: given })
    });

    State.responses[State.index] = {
      question: q,
      given: given,
      correct: !!r.correct,
      expected: r.expected
    };

    const fb = $("#feedback");
    if (fb) {
      fb.className = "feedback show " + (r.correct ? "ok" : "bad");
      fb.innerHTML = "";
      fb.appendChild(el("div", {}, r.correct ? "✓ Correct! Well done." : "✗ Not quite."));
      if (!r.correct) {
        fb.appendChild(el("div", { class: "expected" },
          "Correct answer: ", el("code", {}, r.expected)
        ));
      }
      if (q.hint && !r.correct) {
        fb.appendChild(el("div", { class: "expected" }, "💡 Hint: ", q.hint));
      }
    }

    const row = $(".answer-row");
    if (row) {
      const checkBtn = row.querySelector(".btn.primary");
      if (checkBtn) {
        checkBtn.replaceWith(el("button", {
          class: "btn ok",
          onclick: nextQuestion
        }, State.index + 1 >= State.questions.length ? "🏁 See results" : "Next →"));
      }
    }
    input.disabled = true;
    input.blur();
  } catch (err) {
    toast("Check failed: " + err.message, "error");
    if (btn) btn.disabled = false;
  }
}

function nextQuestion() {
  if (State.index + 1 >= State.questions.length) {
    State.phase = "results";
    render();
  } else {
    State.index++;
    render();
  }
}

// ---------- Results view ----------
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
      el("p", {}, `${correct} / ${total} correct · ${elapsed}s`),
      el("p", { style: "font-size:18px; margin-top:10px; color:var(--green);" }, title)
    ),
    el("div", { class: "actions" },
      el("button", { class: "btn primary", onclick: () => {
        if (State.source === "math") startMathPractice();
        else startTheoryPractice();
      } }, "🔄 Try again"),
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

  return el("div", { class: "container" }, hero, el("section", { class: "panel" },
    el("h2", {}, "📋 Review"),
    list
  ));
}

// ---------- Flows ----------
async function startMathPractice() {
  const grade = parseInt($("#setup-grade").value, 10) || State.grade;
  const count = Math.max(1, Math.min(40, parseInt($("#setup-count").value || "10", 10)));

  State.grade = grade;
  State.count = count;
  State.source = "math";

  try {
    toast("Generating math questions…", "info");
    const r = await api("/api/practice/math", {
      method: "POST",
      body: JSON.stringify({ grade, count })
    });
    if (!r.questions || !r.questions.length) {
      toast("No questions generated. Try a different grade.", "warn");
      return;
    }
    beginQuiz(r.questions);
  } catch (err) {
    toast("Generate failed: " + err.message, "error");
  }
}

async function startTheoryPractice() {
  const grade = parseInt($("#setup-grade").value, 10) || State.grade;
  const subject = ($("#setup-subject").value || "").trim();
  const topic = ($("#setup-topic").value || "").trim();
  const count = Math.max(1, Math.min(40, parseInt($("#setup-count").value || "10", 10)));

  State.grade = grade;
  State.count = count;
  State.source = "theory";

  try {
    toast("Loading theory questions…", "info");
    const r = await api("/api/practice/library", {
      method: "POST",
      body: JSON.stringify({ grade, subject: subject || null, topic: topic || null, count })
    });
    if (!r.questions || !r.questions.length) {
      toast("No theory questions found. Try broadening your search or check that admin has uploaded documents.", "warn");
      return;
    }
    beginQuiz(r.questions);
  } catch (err) {
    toast("Could not load questions: " + err.message, "error");
  }
}

function beginQuiz(questions) {
  State.questions = questions;
  State.index = 0;
  State.responses = new Array(questions.length).fill(null);
  State.startedAt = Date.now();
  State.phase = "quiz";
  render();
}

function resetToSetup() {
  State.phase = "setup";
  State.questions = [];
  State.responses = [];
  State.index = 0;
  render();
}

// ---------- Boot ----------
document.addEventListener("DOMContentLoaded", () => {
  render();
});
