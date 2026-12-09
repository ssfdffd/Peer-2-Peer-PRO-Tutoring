// ============================================================
// PEER-2-Peer PRO — Frontend (vanilla JS, no build step)
// Works with any static host (GitHub Pages, Cloudflare Pages, localhost)
// Set API_BASE to your deployed Worker URL.
// ============================================================

const API_BASE = (window.P2P_API_BASE || "https://peer2peer-flashcards.YOUR-SUBDOMAIN.workers.dev").replace(/\/$/,"");

// ---------- session (minimal; wire to your real auth if you have one) ----------
const Session = {
  _get(k, d){ try{ return localStorage.getItem(k) || d; }catch(e){ return d; } },
  _set(k,v){ try{ localStorage.setItem(k,v); }catch(e){} },
  email(){ return this._get("p2p_email", ""); },
  id(){ const v = parseInt(this._get("p2p_session_id","0"),10); return Number.isFinite(v)?v:0; },
  save(email,id){ this._set("p2p_email", email); this._set("p2p_session_id", String(id)); },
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

// ---------- tiny DOM helpers ----------
const $  = (sel, root) => (root||document).querySelector(sel);
const $$ = (sel, root) => Array.from((root||document).querySelectorAll(sel));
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
  setTimeout(()=>{ t.classList.add("out"); setTimeout(()=>t.remove(), 300); }, 3200);
}

// ---------- view state ----------
const State = {
  grade: 7,
  subject: "",
  topic: "",
  scope: "",
  cards: [],
  busy: false
};

// ---------- render ----------
function renderShell(){
  document.body.innerHTML = "";
  document.body.appendChild(el("div",{class:"app"},
    el("header",{class:"topbar"},
      el("div",{class:"brand"},
        el("span",{class:"logo"},"P2P"),
        el("div",{},
          el("h1",{},"Peer-2-Peer PRO"),
          el("p",{class:"tag"},"Flashcard Engine · Grades 1–12")
        )
      ),
      el("div",{class:"session"},
        Session.ok()
          ? el("span",{class:"who"},"Signed in: "+Session.email())
          : el("span",{class:"who warn"},"Not signed in"),
        el("button",{class:"btn ghost", onclick:openAuthDialog}, Session.ok()?"Switch user":"Sign in")
      )
    ),
    el("main",{class:"layout"},
      el("section",{class:"panel upload"},
        el("h2",{},"1. Upload a document"),
        el("p",{class:"hint"},"DOCX, PDF (text-based), PPTX or TXT. Max 12 MB. Scanned PDFs are rejected."),
        el("div",{class:"form-grid"},
          fieldSelect("subject","Subject", SUBJECTS, v=>State.subject=v),
          fieldSelect("grade","Grade", GRADES.map(g=>({v:String(g),l:"Grade "+g})), v=>State.grade=parseInt(v,10), String(State.grade)),
          fieldInput("topic","Topic (optional)","e.g. Newton's Laws", v=>State.topic=v),
          fieldSelect("scope","Visibility",[
            {v:"personal",l:"Personal (only me)"},
            {v:"school",l:"School (my school)"},
            {v:"platform",l:"Platform (admin only)"}
          ], v=>State.scope=v, "personal")
        ),
        el("label",{class:"drop", for:"file-input"},
          el("input",{id:"file-input", type:"file", accept:".docx,.pdf,.pptx,.txt,.md", onchange:onFilePicked}),
          el("span",{class:"drop-title"},"Drop a file here or click to browse"),
          el("span",{class:"drop-sub", id:"file-name"},"No file selected")
        ),
        el("button",{class:"btn primary big", id:"btn-generate", onclick:onUploadClick, disabled:true},"Generate flashcards")
      ),
      el("section",{class:"panel algo"},
        el("h2",{},"2. Or generate practice cards"),
        el("p",{class:"hint"},"Pure algorithmic — no document needed. Grade-calibrated maths."),
        el("div",{class:"form-grid"},
          fieldSelect("algo-grade","Grade", GRADES.map(g=>({v:String(g),l:"Grade "+g})), v=>State.algoGrade=parseInt(v,10), "7"),
          fieldInput("algo-count","How many", "12", v=>State.algoCount=Math.max(1,Math.min(50, parseInt(v||"12",10))), "number")
        ),
        el("button",{class:"btn primary big", onclick:onGenerateClick},"Generate practice cards")
      ),
      el("section",{class:"panel library"},
        el("h2",{},"3. Browse the library"),
        el("div",{class:"filters"},
          fieldSelect("filter-subject","Subject", [{v:"",l:"Any"}].concat(SUBJECTS), v=>State.filterSubject=v),
          fieldSelect("filter-grade","Grade", [{v:"",l:"Any"}].concat(GRADES.map(g=>({v:String(g),l:"Grade "+g}))), v=>State.filterGrade=v),
          fieldInput("filter-topic","Topic","", v=>State.filterTopic=v),
          el("button",{class:"btn", onclick:onBrowseClick},"Search")
        ),
        el("div",{class:"cards", id:"card-grid"})
      )
    ),
    el("footer",{class:"foot"},
      "© Peer-2-Peer PRO · Deterministic, provenance-verified flashcards · No AI APIs"
    )
  ));
}

// ---------- form field factories ----------
const SUBJECTS = [
  {v:"Mathematics",l:"Mathematics"},
  {v:"Mathematical Literacy",l:"Mathematical Literacy"},
  {v:"Physical Sciences",l:"Physical Sciences"},
  {v:"Life Sciences",l:"Life Sciences"},
  {v:"Geography",l:"Geography"},
  {v:"History",l:"History"},
  {v:"Accounting",l:"Accounting"},
  {v:"EMS",l:"EMS"},
  {v:"English",l:"English"},
  {v:"Afrikaans",l:"Afrikaans"},
  {v:"isiZulu",l:"isiZulu"},
  {v:"General",l:"General"}
];
const GRADES = Array.from({length:12},(_,i)=>i+1);

function fieldSelect(id,label,options,onchange,value){
  const sel = el("select",{id, onchange:e=>onchange(e.target.value)});
  for(const o of options){
    const opt = el("option",{value:o.v}, o.l);
    if(value!=null && String(value)===String(o.v)) opt.selected = true;
    sel.appendChild(opt);
  }
  return el("div",{class:"field"},
    el("label",{for:id}, label),
    sel
  );
}
function fieldInput(id,label,placeholder,onchange,value,type){
  const inp = el("input",{id, type:type||"text", placeholder:placeholder||"", oninput:e=>onchange(e.target.value)});
  if(value!=null) inp.value = value;
  return el("div",{class:"field"},
    el("label",{for:id}, label),
    inp
  );
}

// ---------- auth dialog ----------
function openAuthDialog(){
  const existing = $("#auth-overlay"); if(existing) existing.remove();
  const email = el("input",{id:"auth-email", type:"email", placeholder:"you@school.co.za", value:Session.email()});
  const sid   = el("input",{id:"auth-sid",   type:"number", min:"1", placeholder:"Session ID", value:Session.id()||""});
  const overlay = el("div",{id:"auth-overlay", class:"overlay"},
    el("div",{class:"dialog"},
      el("h3",{},"Sign in"),
      el("p",{class:"hint"},"Use your Peer-2-Peer PRO credentials. The Worker verifies the session ID against D1."),
      el("div",{class:"field"}, el("label",{for:"auth-email"},"Email"), email),
      el("div",{class:"field"}, el("label",{for:"auth-sid"},"Session ID"), sid),
      el("div",{class:"row"},
        el("button",{class:"btn ghost", onclick:()=>overlay.remove()},"Cancel"),
        el("button",{class:"btn primary", onclick:()=>{
          const e = (email.value||"").trim().toLowerCase();
          const s = parseInt(sid.value,10);
          if(!e || !Number.isFinite(s) || s<1){ toast("Enter a valid email and session ID","warn"); return; }
          Session.save(e,s);
          overlay.remove();
          renderShell();
          toast("Signed in as "+e,"ok");
        }},"Save")
      )
    )
  );
  document.body.appendChild(overlay);
}

// ---------- upload ----------
let pickedFile = null;
function onFilePicked(e){
  const f = e.target.files && e.target.files[0];
  pickedFile = f || null;
  $("#file-name").textContent = f ? `${f.name} · ${(f.size/1024).toFixed(1)} KB` : "No file selected";
  $("#btn-generate").disabled = !f;
}

async function onUploadClick(){
  if(!Session.ok()){ openAuthDialog(); return; }
  if(!pickedFile){ toast("Pick a file first","warn"); return; }
  if(State.busy) return;
  State.busy = true;
  const btn = $("#btn-generate"); btn.disabled = true; btn.textContent = "Extracting…";

  const fd = new FormData();
  fd.append("file", pickedFile);
  fd.append("scope",   $("#scope").value);
  fd.append("subject", $("#subject").value);
  fd.append("grade",   $("#grade").value);
  fd.append("topic",   $("#topic").value);

  try{
    const r = await api("/api/extract", {method:"POST", body:fd});
    const warn = (r.warnings||[]).length ? " · "+r.warnings.join("; ") : "";
    toast(`Generated ${r.cards} card(s) from ${r.format.toUpperCase()}${warn}`, "ok");
    if(r.preview && r.preview.length){
      State.cards = r.preview.map(c => ({front_text:c.front, back_text:c.back, subject:r.subject||"", grade:r.grade||"", topic:r.topic||"", generation_method:c.method||""}));
      renderCards(State.cards);
    }
  }catch(err){
    toast("Upload failed: "+err.message, "error");
  }finally{
    State.busy = false;
    btn.disabled = false; btn.textContent = "Generate flashcards";
  }
}

// ---------- generate ----------
async function onGenerateClick(){
  if(!Session.ok()){ openAuthDialog(); return; }
  if(State.busy) return;
  State.busy = true;
  const btn = event.currentTarget; const old = btn.textContent;
  btn.disabled = true; btn.textContent = "Generating…";
  try{
    const grade = parseInt($("#algo-grade").value,10);
    const count = parseInt($("#algo-count").value||"12",10);
    const r = await api("/api/generate", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body: JSON.stringify({grade, count})
    });
    toast(`Generated ${r.count} practice card(s)`,"ok");
    State.cards = r.cards.map(c => ({
      front_text:c.front, back_text:c.back,
      subject:"Mathematics", grade, topic:"Algorithmic",
      generation_method:"algorithmic"
    }));
    renderCards(State.cards);
  }catch(err){
    toast("Generate failed: "+err.message, "error");
  }finally{
    State.busy = false; btn.disabled = false; btn.textContent = old;
  }
}

// ---------- browse ----------
async function onBrowseClick(){
  if(!Session.ok()){ openAuthDialog(); return; }
  const qs = new URLSearchParams();
  const s = $("#filter-subject").value; if(s) qs.set("subject", s);
  const g = $("#filter-grade").value;   if(g) qs.set("grade", g);
  const t = $("#filter-topic").value;   if(t) qs.set("topic", t);
  qs.set("limit","100");
  try{
    const r = await api("/api/flashcards?"+qs.toString(), {method:"GET"});
    State.cards = r.cards || [];
    renderCards(State.cards);
    if(!State.cards.length) toast("No cards match those filters","warn");
  }catch(err){
    toast("Browse failed: "+err.message, "error");
  }
}

// ---------- cards render ----------
function renderCards(cards){
  const grid = $("#card-grid");
  grid.innerHTML = "";
  if(!cards || !cards.length){
    grid.appendChild(el("div",{class:"empty"},"No cards to show yet. Upload a document or generate practice cards above."));
    return;
  }
  cards.forEach((c, i) => grid.appendChild(cardEl(c, i)));
}

function cardEl(c, i){
  const wrap = el("article",{class:"card"});
  wrap.appendChild(el("div",{class:"card-meta"},
    el("span",{class:"pill"}, c.subject || "General"),
    el("span",{class:"pill"}, c.grade ? "Grade "+c.grade : "—"),
    el("span",{class:"pill ghost"}, c.generation_method || "auto")
  ));
  wrap.appendChild(el("div",{class:"card-q"}, c.front_text || ""));
  const back = el("div",{class:"card-a hidden"}, c.back_text || "");
  wrap.appendChild(back);
  wrap.appendChild(el("button",{class:"btn tiny", onclick:()=>back.classList.toggle("hidden")},
    "Show answer"));
  wrap.appendChild(el("div",{class:"card-num"},"#"+String(i+1).padStart(2,"0")));
  return wrap;
}

// ---------- boot ----------
document.addEventListener("DOMContentLoaded", () => {
  renderShell();
  if(!Session.ok()) setTimeout(openAuthDialog, 400);
});
