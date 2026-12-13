// ============================================================
// PEER-2-Peer PRO — Practice Question Frontend
// Pure vanilla JS. No build step. Works on any static host.
// ============================================================

const API_BASE = (window.P2P_API_BASE || "").replace(/\/$/,"");
if(!API_BASE){
  console.error("Set window.P2P_API_BASE in practice.html");
}

// ---------- session (shared with flashcard frontend) ----------
const Session = {
  _get(k,d){ try{ return localStorage.getItem(k) || d; }catch(e){ return d; } },
  _set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} },
  email(){ return this._get("p2p_email",""); },
  id(){ const v = parseInt(this._get("p2p_session_id","0"),10); return Number.isFinite(v)?v:0; },
  save(email,sid){ this._set("p2p_email", email); this._set("p2p_session_id", String(sid)); },
  clear(){ this._set("p2p_email",""); this._set("p2p_session_id","0"); },
  ok(){ return !!this.email() && this.id()>0; }
};

function authHeaders(extra){
  const h = Object.assign({}, extra||{});
  if(Session.ok()){
    h["X-Session-Email"] = Session.email();
    h["X-Session-Id"]    = String(Session.id());
  }
  return h;
}

async function api(path, opts){
  opts = opts || {};
  const res = await fetch(API_BASE + path, {
    ...opts,
    headers: authHeaders(opts.headers || {})
  });
  const ct = res.headers.get("content-type") || "";
  const body = ct.includes("application/json") ? await res.json() : await res.text();
  if(!res.ok){
    const msg = (body && body.error) ? body.error : (typeof body === "string" ? body : `HTTP ${res.status}`);
    throw new Error(msg);
  }
  return body;
}

// ---------- DOM helpers ----------
const $  = (s,r) => (r||document).querySelector(s);
const $$ = (s,r) => Array.from((r||document).querySelectorAll(s));
function el(tag, attrs, ...kids){
  const n = document.createElement(tag);
  if(attrs) for(const k in attrs){
    if(k === "class") n.className = attrs[k];
    else if(k === "html") n.innerHTML = attrs[k];
    else if(k.startsWith("on") && typeof attrs[k]==="function") n.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
    else if(attrs[k] != null) n.setAttribute(k, attrs[k]);
  }
  for(const c of kids) if(c!=null) n.appendChild(typeof c==="string" ? document.createTextNode(c) : c);
  return n;
}
function toast(msg, kind){
  let host = $("#toast-host");
  if(!host){ host = el("div",{id:"toast-host"}); document.body.appendChild(host); }
  const t = el("div",{class:"toast "+(kind||"info")}, msg);
  host.appendChild(t);
  setTimeout(()=>{ t.classList.add("out"); setTimeout(()=>t.remove(),300); }, 3200);
}

// ---------- app state ----------
const State = {
  phase: "setup",            // setup | quiz | results
  questions: [],
  index: 0,
  responses: [],             // { question, given, correct, expected }
  startedAt: 0,
  grade: 7,
  source: "algorithmic",     // algorithmic | document
  documentId: null,
  count: 10
};

const GRADES = Array.from({length:12}, (_,i)=>i+1);

// ---------- renderers ----------
function render(){
  const root = $("#practice-app");
  root.innerHTML = "";
  root.appendChild(topbar());
  if(State.phase === "setup")    root.appendChild(renderSetup());
  if(State.phase === "quiz")     root.appendChild(renderQuiz());
  if(State.phase === "results")  root.appendChild(renderResults());
}

function topbar(){
  return el("header",{class:"topbar"},
    el("div",{class:"brand"},
      el("span",{class:"logo"},"P2P"),
      el("div",{},
        el("h1",{},"Practice Questions"),
        el("p",{class:"tag"},"Type your answer · deterministic grading · no AI")
      )
    ),
    el("div",{class:"who"},
      Session.ok() ? "Signed in: "+Session.email() : "Not signed in"
    )
  );
}

// ---------- setup view ----------
function renderSetup(){
  const sessionBar = el("div",{class:"session-bar"},
    el("span",{}, Session.ok()
      ? el("span",{}, "Signed in as ", el("b",{}, Session.email()))
      : el("span",{}, "Sign in to save your progress")
    ),
    el("button",{class:"btn", onclick:openAuthDialog}, Session.ok()?"Switch user":"Sign in")
  );

  // algorithmic setup
  const algoGrade = el("select",{id:"algo-grade"}, ...GRADES.map(g =>
    el("option",{value:String(g), selected:g===State.grade?"":null}, "Grade "+g)
  ));
  const algoCount = el("input",{id:"algo-count", type:"number", min:"1", max:"40", value:"10"});

  const algoPanel = el("section",{class:"panel"},
    el("h2",{},"Math practice — algorithmic"),
    el("p",{class:"hint"},"Pure numeric generation. Each question is independently verified before it is shown."),
    el("div",{class:"form-grid"},
      el("div",{class:"field"}, el("label",{for:"algo-grade"},"Grade"), algoGrade),
      el("div",{class:"field"}, el("label",{for:"algo-count"},"How many questions"), algoCount)
    ),
    el("div",{class:"actions"},
      el("button",{class:"btn primary", onclick:()=>startAlgorithmic()}, "Start practice")
    )
  );

  // document-based setup
  const docId = el("input",{id:"doc-id", placeholder:"Paste a document ID (from your upload)"});
  const docCount = el("input",{id:"doc-count", type:"number", min:"1", max:"40", value:"10"});

  const docPanel = el("section",{class:"panel"},
    el("h2",{},"Theory practice — from your document"),
    el("p",{class:"hint"},"Uses definitions, lists, timelines and reasoning already extracted from your uploaded file. Answers are short and typed."),
    el("div",{class:"form-grid"},
      el("div",{class:"field"}, el("label",{for:"doc-id"},"Document ID"), docId),
      el("div",{class:"field"}, el("label",{for:"doc-count"},"How many questions"), docCount)
    ),
    el("div",{class:"actions"},
      el("button",{class:"btn primary", onclick:()=>startFromDocument()}, "Start practice")
    )
  );

  return el("div",{}, sessionBar, algoPanel, docPanel);
}

// ---------- quiz view ----------
function renderQuiz(){
  const q = State.questions[State.index];
  const total = State.questions.length;
  const pct = Math.round((State.index / total) * 100);

  const header = el("div",{},
    el("div",{class:"session-bar"},
      el("span",{}, "Question ", el("b",{}, `${State.index+1} / ${total}`),
        " · ", el("b",{}, q.subject || "General"),
        q.grade ? " · Grade "+q.grade : ""
      ),
      el("button",{class:"btn", onclick:()=>{ if(confirm("Abandon this session?")) resetToSetup(); }}, "Quit")
    ),
    el("div",{class:"progress-bar"}, el("div",{style:"width:"+pct+"%"}))
  );

  const meta = el("div",{class:"q-meta"},
    el("span",{class:"pill"}, q.subject || "General"),
    q.grade ? el("span",{class:"pill"}, "Grade "+q.grade) : null,
    el("span",{class:"pill ghost"}, q.kind === "numeric" ? "Number answer" : "Text answer"),
    q.source ? el("span",{class:"pill ghost"}, q.source) : null
  );

  const input = el("input",{
    id:"answer-input",
    type: q.kind === "numeric" ? "text" : "text",
    inputmode: q.kind === "numeric" ? "decimal" : "text",
    autocomplete:"off",
    autocapitalize:"off",
    spellcheck:"false",
    placeholder: q.kind === "numeric" ? "Type a number (e.g. 12, 3.5, 1/2)" : "Type your answer"
  });
  input.addEventListener("keydown", e => { if(e.key === "Enter") submitAnswer(); });

  const checkBtn = el("button",{class:"btn primary", onclick:submitAnswer}, "Check answer");
  const feedback = el("div",{id:"feedback", class:"feedback"});

  const hintBtn = q.hint ? el("button",{class:"btn", onclick:()=>{
    toast("Hint: " + q.hint, "warn");
  }}, "Hint") : null;

  const card = el("section",{class:"q-card"},
    meta,
    el("div",{class:"q-num"},"Q"+(State.index+1)),
    el("div",{class:"q-front"}, formatFront(q.front)),
    el("div",{class:"answer-row"}, input, checkBtn, hintBtn),
    feedback
  );

  setTimeout(()=>input.focus(), 50);
  return el("div",{}, header, card);
}

// render inline math markup lightly (keeps it readable for students)
function formatFront(text){
  // wrap x^n and a/b in <span class="formula">
  const frag = document.createDocumentFragment();
  const parts = String(text).split(/(\b\d+\/\d+\b|[A-Za-z]\^\d+|\b\d+x\b)/g);
  for(const p of parts){
    if(!p) continue;
    if(/^\d+\/\d+$/.test(p) || /^[A-Za-z]\^\d+$/.test(p) || /^\d+x$/.test(p)){
      const span = el("span",{class:"formula"}, p.replace("^","").replace(/^([A-Za-z])/, m=>m));
      // actual superscript rendering:
      const m = p.match(/^([A-Za-z])\^(\d+)$/);
      if(m){ span.textContent = ""; span.appendChild(document.createTextNode(m[1]));
             const sup = el("sup",{}); sup.textContent = m[2]; span.appendChild(sup); }
      frag.appendChild(span);
    } else {
      frag.appendChild(document.createTextNode(p));
    }
  }
  return frag;
}

// ---------- submit ----------
async function submitAnswer(){
  const input = $("#answer-input");
  if(!input) return;
  const given = input.value.trim();
  if(!given){ toast("Type an answer first", "warn"); return; }

  const btn = event && event.currentTarget;
  if(btn) btn.disabled = true;

  const q = State.questions[State.index];
  try{
    const r = await api("/api/practice/check", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify({ question: q, answer: given })
    });

    State.responses[State.index] = {
      question: q,
      given: given,
      correct: !!r.correct,
      expected: r.expected
    };

    const fb = $("#feedback");
    if(fb){
      fb.className = "feedback show " + (r.correct ? "ok" : "bad");
      fb.innerHTML = "";
      fb.appendChild(el("div",{}, r.correct ? "✓ Correct!" : "✗ Not quite."));
      if(!r.correct){
        fb.appendChild(el("div",{class:"expected"},
          "Correct answer: ", el("code",{}, r.expected)
        ));
      }
      if(q.hint && !r.correct){
        fb.appendChild(el("div",{class:"expected"}, "Hint: ", q.hint));
      }
    }

    // next button replaces check button
    const row = $(".answer-row");
    if(row){
      const checkBtn = row.querySelector(".btn.primary");
      if(checkBtn){
        checkBtn.replaceWith(el("button",{
          class:"btn ok",
          onclick:nextQuestion
        }, State.index+1 >= State.questions.length ? "See results" : "Next →"));
      }
    }
    input.disabled = true;
    input.blur();
  }catch(err){
    toast("Check failed: " + err.message, "error");
    if(btn) btn.disabled = false;
  }
}

function nextQuestion(){
  if(State.index + 1 >= State.questions.length){
    State.phase = "results";
    render();
  } else {
    State.index++;
    render();
  }
}

// ---------- results view ----------
function renderResults(){
  const total = State.questions.length;
  const correct = State.responses.filter(r=>r && r.correct).length;
  const pct = total ? Math.round((correct/total)*100) : 0;
  const elapsed = Math.round((Date.now() - State.startedAt)/1000);

  const hero = el("section",{class:"panel"},
    el("div",{class:"result-hero"},
      el("p",{class:"hint"},"Session complete"),
      el("h2",{}, pct + "%"),
      el("p",{}, `${correct} / ${total} correct · ${elapsed}s`)
    ),
    el("div",{class:"actions"},
      el("button",{class:"btn primary", onclick:()=>{
        // same source, same grade
        if(State.source === "algorithmic") startAlgorithmic();
        else startFromDocument();
      }}, "Try again"),
      el("button",{class:"btn", onclick:resetToSetup}, "Back to setup")
    )
  );

  const list = el("ul",{class:"result-list"});
  State.responses.forEach((r,i)=>{
    if(!r) return;
    list.appendChild(el("li",{class: r.correct ? "ok" : "bad"},
      el("div",{class:"q"}, "Q"+(i+1)+": "+r.question.front),
      el("div",{class:"a"}, r.correct ? "✓ "+r.given : "✗ You: "+r.given+" · Correct: "+r.expected)
    ));
  });

  return el("div",{}, hero, el("section",{class:"panel"},
    el("h2",{},"Review"),
    list
  ));
}

// ---------- flows ----------
async function startAlgorithmic(){
  if(!Session.ok()){ openAuthDialog(); return; }
  const grade = parseInt($("#algo-grade").value, 10);
  const count = Math.max(1, Math.min(40, parseInt($("#algo-count").value||"10", 10)));
  State.grade = grade;
  State.count = count;
  State.source = "algorithmic";
  State.documentId = null;

  try{
    toast("Generating practice questions…","info");
    const r = await api("/api/practice/generate", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify({grade, count})
    });
    if(!r.questions || !r.questions.length){ toast("No questions generated","warn"); return; }
    beginQuiz(r.questions);
  }catch(err){
    toast("Generate failed: "+err.message, "error");
  }
}

async function startFromDocument(){
  if(!Session.ok()){ openAuthDialog(); return; }
  const docId = ($("#doc-id").value||"").trim();
  const count = Math.max(1, Math.min(40, parseInt($("#doc-count").value||"10", 10)));
  if(!docId){ toast("Paste a document ID first","warn"); return; }
  State.source = "document";
  State.documentId = docId;
  State.count = count;

  try{
    toast("Building questions from your document…","info");
    const r = await api("/api/practice/from-doc", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify({documentId: docId, count})
    });
    if(!r.questions || !r.questions.length){
      toast("No short-answer theory questions in that document. Try re-uploading with [DEF:]/[LIST:] tags.","warn");
      return;
    }
    beginQuiz(r.questions);
  }catch(err){
    toast("Could not load questions: "+err.message, "error");
  }
}

function beginQuiz(questions){
  State.questions = questions;
  State.index = 0;
  State.responses = new Array(questions.length).fill(null);
  State.startedAt = Date.now();
  State.phase = "quiz";
  render();
}

function resetToSetup(){
  State.phase = "setup";
  State.questions = [];
  State.responses = [];
  State.index = 0;
  render();
}

// ---------- auth dialog ----------
function openAuthDialog(){
  const existing = $("#auth-overlay"); if(existing) existing.remove();
  const email = el("input",{type:"email", placeholder:"you@school.co.za", value:Session.email()});
  const sid   = el("input",{type:"number", min:"1", placeholder:"Session ID", value:Session.id()||""});
  const overlay = el("div",{id:"auth-overlay", style:"position:fixed;inset:0;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;z-index:999;"},
    el("div",{class:"panel", style:"min-width:320px;max-width:420px;"},
      el("h2",{},"Sign in"),
      el("p",{class:"hint"},"Use the same credentials as the flashcard page. Session ID is verified against D1."),
      el("div",{class:"field"}, el("label",{},"Email"), email),
      el("div",{class:"field"}, el("label",{},"Session ID"), sid),
      el("div",{class:"actions", style:"justify-content:flex-end;"},
        el("button",{class:"btn", onclick:()=>overlay.remove()},"Cancel"),
        el("button",{class:"btn primary", onclick:()=>{
          const e = (email.value||"").trim().toLowerCase();
          const s = parseInt(sid.value,10);
          if(!e || !Number.isFinite(s) || s<1){ toast("Enter a valid email and session ID","warn"); return; }
          Session.save(e,s);
          overlay.remove();
          render();
          toast("Signed in","ok");
        }},"Save")
      )
    )
  );
  document.body.appendChild(overlay);
}

// ---------- boot ----------
document.addEventListener("DOMContentLoaded", () => {
  render();
  if(!Session.ok()) setTimeout(openAuthDialog, 400);
});
