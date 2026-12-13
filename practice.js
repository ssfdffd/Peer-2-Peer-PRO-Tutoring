// ============================================================
// PEER-2-Peer PRO — Practice Questions Frontend
// No login required. Grade + Topic -> Practice.
// ============================================================

const API_BASE = "https://p2p-flashcard-worker.buhle-1ce.workers.dev"; // Update to your worker URL

// ---------- State ----------
const State = {
  phase: "setup",        // setup | quiz | results
  source: "math",        // math | theory
  questions: [],
  index: 0,
  responses: [],         // { question, given, correct, expected }
  startedAt: 0,
  grade: 7,
  count: 10
};

const GRADES = Array.from({length:12}, (_,i)=>i+1);
const SUBJECTS = ["Mathematics","English","Life Sciences","Physical Science","History","Geography","Accounting","Business Studies"];

// ---------- DOM helpers ----------
const $  = (s,r=document) => r.querySelector(s);
const $$ = (s,r=document) => Array.from(r.querySelectorAll(s));

function el(tag, attrs={}, ...kids){
  const n = document.createElement(tag);
  for(const [k,v] of Object.entries(attrs)){
    if(k === "class") n.className = v;
    else if(k === "html") n.innerHTML = v;
    else if(k.startsWith("on") && typeof v === "function") n.addEventListener(k.slice(2).toLowerCase(), v);
    else if(v != null) n.setAttribute(k, v);
  }
  for(const c of kids) if(c != null) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
  return n;
}

function toast(msg, kind="info"){
  const host = $("#toastHost");
  const t = el("div", {class: "toast "+kind}, msg);
  host.appendChild(t);
  setTimeout(()=>{ t.style.opacity="0"; t.style.transition="opacity .3s"; setTimeout(()=>t.remove(),300); }, 3200);
}

// ---------- API ----------
async function api(path, body){
  const res = await fetch(API_BASE + path, {
    method: "POST",
    headers: {"Content-Type":"application/json"},
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if(!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
}

// ---------- Init ----------
document.addEventListener("DOMContentLoaded", () => {
  initBackground();
  populateGrades();
  setupSourceToggle();
  setupStartButton();
  setupQuizButtons();
  setupResultsButtons();
  setupAnswerInput();
});

function populateGrades(){
  const sel = $("#pGrade");
  GRADES.forEach(g => {
    const o = document.createElement("option");
    o.value = g; o.textContent = "Grade " + g;
    if(g === 7) o.selected = true;
    sel.appendChild(o);
  });
}

function setupSourceToggle(){
  $$(".source-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      $$(".source-btn").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      State.source = btn.dataset.source;
      const isTheory = State.source === "theory";
      $("#subjectField").style.display = isTheory ? "flex" : "none";
      $("#topicField").style.display = isTheory ? "flex" : "none";
    });
  });
}

function setupStartButton(){
  $("#startBtn").addEventListener("click", startPractice);
}

function setupQuizButtons(){
  $("#checkBtn").addEventListener("click", submitAnswer);
  $("#nextBtn").addEventListener("click", nextQuestion);
  $("#quitBtn").addEventListener("click", () => {
    if(confirm("Abandon this practice session?")) resetToSetup();
  });
}

function setupResultsButtons(){
  $("#retryBtn").addEventListener("click", () => {
    if(State.source === "math") startMathPractice();
    else startTheoryPractice();
  });
  $("#backBtn").addEventListener("click", resetToSetup);
}

function setupAnswerInput(){
  const input = $("#answerInput");
  input.addEventListener("keydown", e => {
    if(e.key === "Enter"){
      if(!$("#checkBtn").classList.contains("hidden")) submitAnswer();
      else if(!$("#nextBtn").classList.contains("hidden")) nextQuestion();
    }
  });
}

// ---------- Flows ----------
async function startPractice(){
  State.grade = parseInt($("#pGrade").value, 10);
  State.count = parseInt($("#pCount").value, 10);

  if(State.source === "math"){
    await startMathPractice();
  } else {
    await startTheoryPractice();
  }
}

async function startMathPractice(){
  try{
    toast("Generating math questions...", "info");
    const r = await api("/api/practice/math", { grade: State.grade, count: State.count });
    if(!r.questions || !r.questions.length){
      toast("No questions generated. Try a different grade.", "warn");
      return;
    }
    beginQuiz(r.questions, "Math");
  }catch(err){
    toast("Failed: " + err.message, "error");
  }
}

async function startTheoryPractice(){
  const subject = $("#pSubject").value;
  const topic = $("#pTopic").value.trim();

  try{
    toast("Loading theory questions...", "info");
    const r = await api("/api/practice/library", {
      grade: State.grade,
      subject: subject || null,
      topic: topic || null,
      count: State.count
    });
    if(!r.questions || !r.questions.length){
      toast("No theory questions found for this filter. Try broadening your search or check that admin has uploaded documents.", "warn");
      return;
    }
    beginQuiz(r.questions, subject || "Theory");
  }catch(err){
    toast("Failed: " + err.message, "error");
  }
}

function beginQuiz(questions, subjectLabel){
  State.questions = questions;
  State.index = 0;
  State.responses = new Array(questions.length).fill(null);
  State.startedAt = Date.now();
  State.subjectLabel = subjectLabel;
  State.phase = "quiz";

  $("#setupPanel").classList.add("hidden");
  $("#resultsPanel").classList.add("hidden");
  $("#quizPanel").classList.remove("hidden");

  $("#qSource").textContent = subjectLabel;
  $("#qGrade").textContent = "Grade " + State.grade;

  renderQuestion();
}

function renderQuestion(){
  const q = State.questions[State.index];
  const total = State.questions.length;
  const pct = Math.round((State.index / total) * 100);

  $("#qNum").textContent = `Question ${State.index + 1} / ${total}`;
  $("#progressFill").style.width = pct + "%";
  $("#qFront").innerHTML = formatFront(q.front);

  const input = $("#answerInput");
  input.value = "";
  input.disabled = false;
  input.placeholder = q.kind === "numeric" ? "Type a number (e.g. 12, 3.5, 1/2)" : "Type your answer";
  input.focus();

  $("#checkBtn").classList.remove("hidden");
  $("#nextBtn").classList.add("hidden");
  $("#feedback").classList.remove("show", "ok", "bad");
  $("#feedback").innerHTML = "";
}

function formatFront(text){
  // Light math formatting: x^2 -> x², fractions, sqrt
  let t = String(text);
  t = t.replace(/\^2/g, "²").replace(/\^3/g, "³");
  t = t.replace(/sqrt\(([^)]+)\)/gi, "√($1)");
  t = t.replace(/\bpi\b/gi, "π");
  // Wrap math expressions
  t = t.replace(/(\d+\/\d+|[A-Za-z]\^\d+|\d+x\^\d+)/g, '<span class="formula">$1</span>');
  return t;
}

async function submitAnswer(){
  const input = $("#answerInput");
  const given = input.value.trim();
  if(!given){ toast("Type an answer first", "warn"); return; }

  const q = State.questions[State.index];
  const checkBtn = $("#checkBtn");
  checkBtn.disabled = true;

  try{
    const r = await api("/api/practice/check-public", { question: q, answer: given });

    State.responses[State.index] = {
      question: q,
      given: given,
      correct: !!r.correct,
      expected: r.expected
    };

    const fb = $("#feedback");
    fb.className = "feedback show " + (r.correct ? "ok" : "bad");
    fb.innerHTML = "";

    if(r.correct){
      fb.appendChild(el("div", {}, "✓ Correct! Well done."));
    } else {
      fb.appendChild(el("div", {}, "✗ Not quite."));
      fb.appendChild(el("div", {class:"expected"},
        "Correct answer: ", el("code", {}, r.expected)
      ));
    }

    if(q.hint && !r.correct){
      fb.appendChild(el("div", {class:"expected"}, "💡 Hint: ", q.hint));
    }

    input.disabled = true;
    checkBtn.classList.add("hidden");

    const nextBtn = $("#nextBtn");
    nextBtn.classList.remove("hidden");
    nextBtn.innerHTML = State.index + 1 >= State.questions.length
      ? '<i class="fas fa-flag-checkered"></i> See Results'
      : '<i class="fas fa-arrow-right"></i> Next Question';
    nextBtn.focus();

  }catch(err){
    toast("Check failed: " + err.message, "error");
    checkBtn.disabled = false;
  }
}

function nextQuestion(){
  if(State.index + 1 >= State.questions.length){
    State.phase = "results";
    renderResults();
  } else {
    State.index++;
    renderQuestion();
  }
}

function renderResults(){
  const total = State.questions.length;
  const correct = State.responses.filter(r => r && r.correct).length;
  const pct = total ? Math.round((correct/total)*100) : 0;
  const elapsed = Math.round((Date.now() - State.startedAt)/1000);

  $("#quizPanel").classList.add("hidden");
  $("#resultsPanel").classList.remove("hidden");

  // Animate score ring
  const ring = $("#scoreRing");
  const deg = (pct / 100) * 360;
  setTimeout(() => {
    ring.style.background = `conic-gradient(var(--green) ${deg}deg, rgba(255,255,255,.1) ${deg}deg)`;
  }, 100);
  $("#scoreValue").textContent = pct + "%";

  let title = "Keep Practicing!";
  if(pct >= 80) title = "Excellent Work! 🌟";
  else if(pct >= 60) title = "Good Job! 👍";
  else if(pct >= 40) title = "Getting There! 💪";
  $("#resultTitle").textContent = title;
  $("#resultSubtitle").textContent = `${correct} out of ${total} correct · ${elapsed}s`;

  const list = $("#resultList");
  list.innerHTML = "";
  State.responses.forEach((r, i) => {
    if(!r) return;
    const li = el("li", {class: r.correct ? "ok" : "bad"});
    li.appendChild(el("div", {class:"q"}, `Q${i+1}: ${r.question.front}`));
    if(r.correct){
      li.appendChild(el("div", {class:"a"}, "✓ ", r.given));
    } else {
      li.appendChild(el("div", {class:"a"},
        "✗ You: ", el("strong", {}, r.given),
        " · Correct: ", el("strong", {}, r.expected)
      ));
    }
    list.appendChild(li);
  });
}

function resetToSetup(){
  State.phase = "setup";
  State.questions = [];
  State.responses = [];
  State.index = 0;

  $("#quizPanel").classList.add("hidden");
  $("#resultsPanel").classList.add("hidden");
  $("#setupPanel").classList.remove("hidden");
}

// ---------- Background animation ----------
function initBackground(){
  const c = $("#bgCanvas"), x = c.getContext("2d");
  let w, h, m = {x:0,y:0}, p = [];
  const syms = ["❓","🧮","📚","✏️","🎯","💡","🔢","📐"];
  const rs = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
  rs(); addEventListener("resize", rs);
  addEventListener("mousemove", e => { m.x = e.clientX; m.y = e.clientY; });

  class P {
    constructor(){
      this.x = Math.random()*w; this.y = Math.random()*h;
      this.s = Math.random()*20+15;
      this.vx = (Math.random()-.5)*.5; this.vy = (Math.random()-.5)*.5;
      this.sym = syms[Math.random()*syms.length|0];
      this.o = Math.random()*.25+.08;
    }
    u(){
      const dx = m.x-this.x, dy = m.y-this.y, d = Math.hypot(dx,dy);
      if(d<140){ this.x -= dx*.02; this.y -= dy*.02; }
      this.x += this.vx; this.y += this.vy;
      if(this.x<0)this.x=w; if(this.x>w)this.x=0;
      if(this.y<0)this.y=h; if(this.y>h)this.y=0;
    }
    d(){
      x.save(); x.globalAlpha = this.o;
      x.font = this.s+"px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(this.sym, this.x, this.y);
      x.restore();
    }
  }
  for(let i=0;i<30;i++) p.push(new P());
  (function loop(){ x.clearRect(0,0,w,h); p.forEach(q=>{q.u();q.d()}); requestAnimationFrame(loop); })();
}
