// ============================================================
// PEER-2-Peer PRO — Admin Practice Question Module
// ============================================================
const PRACTICE_API = "https://p2p-practice-worker.buhle-1ce.workers.dev";

let pendingQuestionDoc = null;

function pqHeaders() { return { "Content-Type": "application/json" }; }

async function pqApi(path, opts = {}) {
  const res = await fetch(PRACTICE_API + path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// ---------- Upload & Generate ----------
function initQuestionUpload() {
  const zone = document.getElementById("qUploadZone");
  const input = document.getElementById("qUpFile");
  if (!zone || !input) return;
  zone.addEventListener("click", () => input.click());
  ["dragover", "dragenter"].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.add("drag"); }));
  ["dragleave", "drop"].forEach(ev => zone.addEventListener(ev, e => { e.preventDefault(); zone.classList.remove("drag"); }));
  zone.addEventListener("drop", e => { if (e.dataTransfer.files.length) { input.files = e.dataTransfer.files; showQFileName(); } });
  input.addEventListener("change", showQFileName);
  const cont = document.getElementById("qContinueBtn");
  if (cont) cont.addEventListener("click", () => pqProcess(() => pqApi("/api/questions/continue", {
    method: "POST", headers: pqHeaders(), body: JSON.stringify({ document_id: pendingQuestionDoc })
  })));
}

function showQFileName() {
  const f = document.getElementById("qUpFile").files[0];
  const h = document.querySelector("#qUploadZone h3");
  if (h) h.textContent = f ? f.name : "Drop document here or click to browse";
}

async function handleQuestionUpload(e) {
  e.preventDefault();
  const file = document.getElementById("qUpFile").files[0];
  if (!file) return toast("Select a file", true);
  const fd = new FormData();
  fd.append("file", file);
  fd.append("subject", document.getElementById("qUpSubject").value);
  fd.append("grade", document.getElementById("qUpGrade").value);
  fd.append("topic", document.getElementById("qUpTopic").value);
  await pqProcess(() => fetch(PRACTICE_API + "/api/questions/upload", { method: "POST", body: fd }).then(r => r.json().then(d => { if (!r.ok) throw new Error(d.error || r.status); return d; })));
}

async function pqProcess(request) {
  const status = document.getElementById("qUploadStatus");
  const msg = document.getElementById("qUploadMsg");
  const btn = document.getElementById("qUploadBtn");
  const cont = document.getElementById("qContinueBtn");
  const spin = status.querySelector(".spinner");
  const summary = document.getElementById("qPoolsSummary");
  const warningsEl = document.getElementById("qWarnings");
  status.hidden = false; spin.hidden = false; btn.disabled = true;
  msg.textContent = "Reading your document…";
  try {
    const d = await request();
    pendingQuestionDoc = d.documentId;
    cont.hidden = d.finished;
    msg.textContent = d.message || "Done";
    if (d.poolsSummary) {
      const s = d.poolsSummary;
      summary.innerHTML = `<div class="pools-summary">
        <span class="meta-tag">Defs: ${s.defs}</span>
        <span class="meta-tag">Fills: ${Object.entries(s.fills).map(([k,v]) => k+':'+v).join(', ')}</span>
        <span class="meta-tag">Calcs: ${s.calcs}</span>
        <span class="meta-tag">TF: ${s.tfs}</span>
      </div>`;
    }
    warningsEl.innerHTML = (d.warnings || []).map(w => `<li>⚠ ${w}</li>`).join("");
    if (d.finished) { loadAdminQuestions(); loadStats && loadStats(); }
  } catch (err) {
    msg.textContent = "❌ " + err.message;
  } finally {
    spin.hidden = true; btn.disabled = false;
  }
}

// ---------- Manual create ----------
function toggleManualOptions() {
  const t = document.getElementById("qmType").value;
  const opts = document.getElementById("qmOptionsWrap");
  const ans = document.getElementById("qmAnswerWrap");
  if (t === "tf") {
    opts.style.display = "block";
    ans.style.display = "none";
    document.getElementById("qmOptA").value = "True";
    document.getElementById("qmOptB").value = "False";
    document.getElementById("qmOptC").value = "";
    document.getElementById("qmOptD").value = "";
    document.getElementById("qmCorrect").value = "0";
  } else if (t === "calc_numeric") {
    opts.style.display = "none";
    ans.style.display = "block";
  } else {
    opts.style.display = "block";
    ans.style.display = "none";
  }
}

async function createManualQuestion(e) {
  e.preventDefault();
  const t = document.getElementById("qmType").value;
  const payload = {
    question_type: t,
    stem_text: document.getElementById("qmStem").value,
    explanation: document.getElementById("qmExplanation").value,
    subject: document.getElementById("qmSubject").value,
    grade: parseInt(document.getElementById("qmGrade").value, 10) || 7,
    topic: document.getElementById("qmTopic").value,
    created_by: "admin"
  };
  if (t === "calc_numeric") {
    payload.correct_answer = document.getElementById("qmAnswer").value;
    payload.options = null;
    payload.correct_index = null;
  } else {
    const opts = ["qmOptA","qmOptB","qmOptC","qmOptD"].map(id => document.getElementById(id).value).filter(Boolean);
    payload.options = opts;
    payload.correct_index = parseInt(document.getElementById("qmCorrect").value, 10) || 0;
    payload.correct_answer = opts[payload.correct_index] || "";
  }
  try {
    await pqApi("/api/questions", { method: "POST", headers: pqHeaders(), body: JSON.stringify(payload) });
    toast("Question saved");
    e.target.reset();
    document.getElementById("qmOptionsWrap").style.display = "block";
    document.getElementById("qmAnswerWrap").style.display = "none";
    loadAdminQuestions();
  } catch (err) { toast(err.message, true); }
}

// ---------- Library ----------
async function loadAdminQuestions() {
  const grade = document.getElementById("qFilterGrade")?.value || "";
  const subject = document.getElementById("qFilterSubject")?.value || "";
  const type = document.getElementById("qFilterType")?.value || "";
  const params = new URLSearchParams();
  if (grade) params.set("grade", grade);
  if (subject) params.set("subject", subject);
  if (type) params.set("type", type);
  try {
    const d = await pqApi("/api/questions/library", {
      method: "POST", headers: pqHeaders(),
      body: JSON.stringify({ grade: grade ? parseInt(grade, 10) : undefined, subject, topic: "", type, count: 50 })
    });
    const list = document.getElementById("adminQuestionList");
    if (!d.questions?.length) { list.innerHTML = '<p class="section-desc">No questions found.</p>'; return; }
    list.innerHTML = d.questions.map(q => {
      const opts = q.options ? `<div class="q-options">${q.options.map((o, i) => `<span class="opt ${i === q.correct_index ? 'correct' : ''}">${o}</span>`).join("")}</div>` : `<p><strong>Answer:</strong> ${q.correct_answer} ${q.unit || ""}</p>`;
      return `<div class="card-item">
        <div class="card-content">
          <h4>${escapeHtml(q.front)}</h4>
          ${opts}
          <div class="card-meta">
            <span class="meta-tag">${q.question_type}</span>
            <span class="meta-tag">${q.subject}</span>
            <span class="meta-tag">Grade ${q.grade}</span>
            <span class="meta-tag">${q.topic}</span>
          </div>
        </div>
        <div class="card-actions">
          <button class="btn-icon danger" onclick="deleteAdminQuestion('${q.id}')"><i class="fas fa-trash"></i></button>
        </div>
      </div>`;
    }).join("");
  } catch (err) { toast("Load failed: " + err.message, true); }
}

function escapeHtml(s) { return String(s || "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }

async function deleteAdminQuestion(id) {
  if (!confirm("Delete this question?")) return;
  try { await pqApi(`/api/questions/${id}`, { method: "DELETE" }); toast("Deleted"); loadAdminQuestions(); }
  catch (err) { toast(err.message, true); }
}

// ---------- Inline practice ----------
async function startAdminPractice() {
  const grade = document.getElementById("qFilterGrade")?.value || "";
  const subject = document.getElementById("qFilterSubject")?.value || "";
  const type = document.getElementById("qFilterType")?.value || "";
  try {
    const d = await pqApi("/api/questions/session", {
      method: "POST", headers: pqHeaders(),
      body: JSON.stringify({ grade: grade ? parseInt(grade, 10) : undefined, subject, topic: "", count: 10 })
    });
    if (!d.queue?.length) { toast("No questions match this filter", "warn"); return; }
    renderAdminPractice(d.queue, d.session_id);
  } catch (err) { toast("Could not start: " + err.message, true); }
}

let adminPracticeState = null;
function renderAdminPractice(queue, sessionId) {
  adminPracticeState = { queue, sessionId, index: 0, correct: 0, streak: 0, responses: [] };
  document.getElementById("adminPracticePanel").hidden = false;
  document.getElementById("adminPracticePanel").scrollIntoView({ behavior: "smooth" });
  renderAdminQuestion();
}

function renderAdminQuestion() {
  const s = adminPracticeState;
  if (!s) return;
  if (s.index >= s.queue.length) { renderAdminPracticeResults(); return; }
  const q = s.queue[s.index];
  const wrap = document.getElementById("adminPracticePlayer");
  let answerHtml = "";
  if (q.options) {
    answerHtml = q.options.map((o, i) => `<button class="btn-secondary q-opt" data-idx="${i}">${escapeHtml(o)}</button>`).join("");
  } else {
    answerHtml = `<input type="text" id="adminAnsInput" placeholder="Type your answer"><button class="btn-primary" id="adminAnsSubmit">Check</button>`;
  }
  wrap.innerHTML = `
    <div class="quiz-header">
      <div class="session-bar"><span>Question <b>${s.index + 1} / ${s.queue.length}</b> · Streak <b>${s.streak}</b> · Correct <b>${s.correct}</b></span></div>
    </div>
    <div class="q-card">
      <div class="q-meta"><span class="pill">${q.question_type}</span><span class="pill">${q.subject}</span><span class="pill">Grade ${q.grade}</span></div>
      <div class="q-front">${escapeHtml(q.front)}</div>
      <div class="answer-row">${answerHtml}</div>
      <div id="adminFeedback" class="feedback"></div>
    </div>
  `;
  if (q.options) {
    wrap.querySelectorAll(".q-opt").forEach(btn => btn.addEventListener("click", () => submitAdminAnswer(parseInt(btn.dataset.idx, 10))));
  } else {
    const input = document.getElementById("adminAnsInput");
    const btn = document.getElementById("adminAnsSubmit");
    if (input) input.addEventListener("keydown", e => { if (e.key === "Enter") submitAdminAnswer(input.value); });
    if (btn) btn.addEventListener("click", () => submitAdminAnswer(input.value));
  }
}

async function submitAdminAnswer(given) {
  const s = adminPracticeState;
  const q = s.queue[s.index];
  try {
    const r = await pqApi("/api/questions/check", {
      method: "POST", headers: pqHeaders(),
      body: JSON.stringify({ question_id: q.id, session_id: s.sessionId, given: typeof given === "number" ? String(given) : given, answer_index: typeof given === "number" ? given : undefined })
    });
    s.responses.push({ q, correct: r.correct, given, expected: r.correct_answer, explanation: r.explanation });
    if (r.correct) { s.correct++; s.streak = r.streak || s.streak + 1; } else { s.streak = 0; }
    const fb = document.getElementById("adminFeedback");
    fb.className = "feedback show " + (r.correct ? "ok" : "bad");
    fb.innerHTML = `<div>${r.correct ? "✓ Correct!" : "✗ Not quite."}</div>` +
      (r.correct ? "" : `<div class="expected">Correct: <code>${escapeHtml(r.correct_answer)}</code></div>`) +
      (r.explanation ? `<div class="expected">${escapeHtml(r.explanation)}</div>` : "");
    const nextBtn = document.createElement("button");
    nextBtn.className = "btn primary";
    nextBtn.textContent = s.index + 1 >= s.queue.length ? "See results" : "Next →";
    nextBtn.addEventListener("click", () => { s.index++; renderAdminQuestion(); });
    fb.appendChild(nextBtn);
    // disable option buttons
    document.querySelectorAll(".q-opt, #adminAnsSubmit, #adminAnsInput").forEach(el => { el.disabled = true; });
  } catch (err) { toast(err.message, true); }
}

function renderAdminPracticeResults() {
  const s = adminPracticeState;
  const total = s.queue.length;
  const pct = Math.round((s.correct / total) * 100);
  const wrap = document.getElementById("adminPracticePlayer");
  wrap.innerHTML = `
    <div class="result-hero">
      <p class="hint">Session complete</p>
      <h2>${pct}%</h2>
      <p>${s.correct} / ${total} correct · Best streak ${s.streak}</p>
    </div>
    <ul class="result-list">
      ${s.responses.map((r, i) => `<li class="${r.correct ? 'ok' : 'bad'}"><div class="q">Q${i + 1}: ${escapeHtml(r.q.front)}</div><div class="a">${r.correct ? '✓ ' + escapeHtml(String(r.given)) : '✗ You: ' + escapeHtml(String(r.given)) + ' · Correct: ' + escapeHtml(r.expected)}</div></li>`).join("")}
    </ul>
    <button class="btn primary" onclick="startAdminPractice()">Practice again</button>
  `;
}

// ---------- Init on tab switch ----------
document.addEventListener("DOMContentLoaded", () => {
  initQuestionUpload();
  const gradeSelect = document.getElementById("qFilterGrade");
  if (gradeSelect) {
    for (let i = 1; i <= 12; i++) {
      const o = document.createElement("option"); o.value = i; o.textContent = "Grade " + i; gradeSelect.appendChild(o);
    }
  }
  // populate qUpGrade + qmGrade if not already
  ["qUpGrade","qmGrade"].forEach(id => {
    const sel = document.getElementById(id);
    if (sel && sel.options.length <= 1) {
      for (let i = 1; i <= 12; i++) {
        const o = document.createElement("option"); o.value = i; o.textContent = "Grade " + i; sel.appendChild(o);
      }
    }
  });
});
