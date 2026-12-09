const FLASHCARD_API = "https://p2p-flashcard-worker.buhle-1ce.workers.dev"; // or flashcards.peer-2-peer.co.za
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
const $=id=>document.getElementById(id);
const authHeaders=()=>({"X-Session-Email":sessionStorage.getItem("p2p_email")||"","X-Session-Id":sessionStorage.getItem("p2p_sessionId")||""});
let deck=[],idx=0;
document.addEventListener("DOMContentLoaded",async()=>{
  initBackground();
  populateGrades(["gradeSelect","genGrade","upGrade"]);
  wireBrowse();wirePlayer();wireGenerate();wireUpload();
  await loadStats();
});
function populateGrades(ids){ids.forEach(id=>{const sel=$(id);sel.innerHTML='<option value="">Select…</option>';for(let g=1;g<=12;g++){const o=document.createElement("option");o.value=g;o.textContent=`Grade ${g}`;sel.appendChild(o);}});}
async function loadStats(){try{const r=await fetch(`${FLASHCARD_API}/api/flashcards/stats`,{headers:authHeaders()});if(!r.ok)return;const d=await r.json();$("statPlatform").textContent=d.stats.platform||0;$("statSchool").textContent=d.stats.school||0;$("statPersonal").textContent=d.stats.personal||0;$("statMastered").textContent=d.stats.mastered||0;}catch(e){}}
function wireBrowse(){
  $("gradeSelect").addEventListener("change",e=>{const g=e.target.value;const sub=$("subjectSelect"),top=$("topicSelect");sub.innerHTML='<option value="">Select…</option>';top.innerHTML='<option value="">Select…</option>';sub.disabled=!g;top.disabled=true;$("loadBtn").disabled=true;if(g&&CAPS[g]){Object.keys(CAPS[g]).forEach(s=>{const o=document.createElement("option");o.value=s;o.textContent=s;sub.appendChild(o);});}});
  $("subjectSelect").addEventListener("change",e=>{const g=$("gradeSelect").value,s=e.target.value,top=$("topicSelect");top.innerHTML='<option value="">Select…</option>';top.disabled=!s;$("loadBtn").disabled=true;if(g&&s&&CAPS[g][s]){CAPS[g][s].forEach(t=>{const o=document.createElement("option");o.value=t;o.textContent=t;top.appendChild(o);});}});
  $("topicSelect").addEventListener("change",()=>$("loadBtn").disabled=!($("gradeSelect").value&&$("subjectSelect").value&&$("topicSelect").value));
  $("loadBtn").addEventListener("click",loadDeck);
}
async function loadDeck(){
  $("loadBtn").disabled=true;$("loadBtn").innerHTML='<i class="fas fa-spinner fa-spin"></i> Loading…';
  try{const p=new URLSearchParams({grade:$("gradeSelect").value,subject:$("subjectSelect").value,topic:$("topicSelect").value});const r=await fetch(`${FLASHCARD_API}/api/flashcards?${p}`,{headers:authHeaders()});const d=await r.json();if(!d.success)throw new Error(d.error||"Failed");if(!d.cards.length){toast("No cards yet — try Generate or Upload.");$("loadBtn").innerHTML='<i class="fas fa-play"></i> Start Studying';$("loadBtn").disabled=false;return;}deck=d.cards;idx=0;$("playerBox").hidden=false;renderCard();$("playerBox").scrollIntoView({behavior:"smooth",block:"center"});}catch(e){toast("Error: "+e.message);}finally{$("loadBtn").innerHTML='<i class="fas fa-play"></i> Start Studying';$("loadBtn").disabled=false;}
}
function renderCard(){if(!deck.length)return;const c=deck[idx];$("cardQ").textContent=c.front;$("cardA").textContent=c.back;$("cardCounter").textContent=`Card ${idx+1} of ${deck.length} · ${c.method}`;$("progressFill").style.width=`${((idx+1)/deck.length)*100}%`;$("flashcard").classList.remove("flipped");}
function wirePlayer(){$("flashcard").addEventListener("click",()=>$("flashcard").classList.toggle("flipped"));$("prevBtn").onclick=()=>{if(idx>0){idx--;renderCard();}};$("nextBtn").onclick=()=>{if(idx<deck.length-1){idx++;renderCard();}else toast("🎉 Deck complete!");};$("shuffleBtn").onclick=()=>{deck.sort(()=>Math.random()-0.5);idx=0;renderCard();};$("knownBtn").onclick=()=>mark("known");$("againBtn").onclick=()=>mark("again");}
async function mark(status){const c=deck[idx];if(!c||!c.id)return;try{await fetch(`${FLASHCARD_API}/api/flashcards/progress`,{method:"POST",headers:{...authHeaders(),"Content-Type":"application/json"},body:JSON.stringify({cardId:c.id,status})});}catch(e){}if(status==="known")$("statMastered").textContent=(+$("statMastered").textContent)+1;if(idx<deck.length-1){idx++;renderCard();}else toast("🎉 Deck complete!");}
function wireGenerate(){$("genBtn").addEventListener("click",async()=>{const g=$("genGrade").value;if(!g){toast("Pick a grade.");return;}$("genBtn").disabled=true;$("genBtn").innerHTML='<i class="fas fa-spinner fa-spin"></i> Generating…';try{const r=await fetch(`${FLASHCARD_API}/api/flashcards/generate`,{method:"POST",headers:{...authHeaders(),"Content-Type":"application/json"},body:JSON.stringify({grade:g,count:$("genCount").value})});const d=await r.json();if(!d.success)throw new Error(d.error);deck=d.cards.map(c=>({id:"gen-"+Math.random().toString(36).slice(2),front:c.front,back:c.back,method:"algorithmic"}));idx=0;$("playerBox").hidden=false;renderCard();$("playerBox").scrollIntoView({behavior:"smooth"});}catch(e){toast("Error: "+e.message);}finally{$("genBtn").disabled=false;$("genBtn").innerHTML='<i class="fas fa-bolt"></i> Generate Deck';}});}

/* ---------------- Upload + chunked "Continue" ---------------- */
const UPLOAD_EXT=["pdf","docx","pptx","txt","md"];   // PowerPoint (.pptx) now accepted
let currentDoc=null;                                  // {id,lastProcessed,total,unit,finished}

async function readJson(r){
  try{return await r.json();}
  catch(e){throw new Error(`Server error (${r.status}). The file may be too big or complex — try fewer pages.`);}
}
function clearContinue(){const b=$("continueBox");if(b)b.remove();}
function showWarnings(list){
  let box=$("uploadWarn");
  if(!list||!list.length){if(box)box.remove();return;}
  if(!box){box=document.createElement("div");box.id="uploadWarn";box.style.marginTop="12px";box.style.fontSize="0.9rem";box.style.opacity="0.9";$("uploadStatus").insertAdjacentElement("afterend",box);}
  box.innerHTML="";
  list.slice(0,8).forEach(w=>{const p=document.createElement("div");p.textContent="⚠️ "+w;box.appendChild(p);});
}
function showContinue(){
  clearContinue();
  if(!currentDoc||currentDoc.finished)return;
  const from=currentDoc.lastProcessed+1,to=Math.min(currentDoc.lastProcessed+18,currentDoc.total);
  const label=currentDoc.unit==="slide"?"Slides":"Pages";
  const box=document.createElement("div");box.id="continueBox";box.style.marginTop="16px";box.style.textAlign="center";
  const btn=document.createElement("button");btn.className="btn-primary";btn.id="continueBtn";
  btn.innerHTML=`<i class="fas fa-forward"></i> Continue Reading (${label} ${from}-${to})`;
  btn.addEventListener("click",continueUpload);
  box.appendChild(btn);
  ($("uploadWarn")||$("uploadStatus")).insertAdjacentElement("afterend",box);
}
function wireUpload(){
  const zone=$("dropZone"),input=$("fileInput");
  input.setAttribute("accept",".pdf,.docx,.pptx,.txt");
  const hint=zone.querySelector("p");if(hint)hint.textContent="PDF, DOCX, PPTX, TXT · max 12 MB · 18 pages/slides at a time";
  zone.addEventListener("click",()=>input.click());
  ["dragover","dragenter"].forEach(ev=>zone.addEventListener(ev,e=>{e.preventDefault();zone.classList.add("drag");}));
  ["dragleave","drop"].forEach(ev=>zone.addEventListener(ev,e=>{e.preventDefault();zone.classList.remove("drag");}));
  zone.addEventListener("drop",e=>{if(e.dataTransfer.files[0])upload(e.dataTransfer.files[0]);});
  input.addEventListener("change",e=>{if(e.target.files[0])upload(e.target.files[0]);input.value="";});
}
async function upload(file){
  if(!file)return;
  const ext=(file.name.split(".").pop()||"").toLowerCase();
  if(!UPLOAD_EXT.includes(ext)){toast(ext==="ppt"||ext==="doc"?"Old .doc/.ppt files aren't supported — save as .docx / .pptx first.":"Unsupported file. Use PDF, DOCX, PPTX or TXT.");return;}
  if(file.size>12*1024*1024){toast("File too large (max 12 MB).");return;}
  if(!$("upGrade").value){toast("Choose a grade (1-12) first.");return;}
  const status=$("uploadStatus");status.hidden=false;clearContinue();showWarnings([]);currentDoc=null;
  $("uploadMsg").textContent="Uploading & parsing…";
  const fd=new FormData();
  fd.append("file",file);fd.append("grade",$("upGrade").value);fd.append("subject",$("upSubject").value||"General");fd.append("topic",$("upTopic").value||"General");fd.append("scope",$("upScope").value||"personal");
  try{
    $("uploadMsg").textContent="Running 7-method extraction pipeline…";
    const r=await fetch(`${FLASHCARD_API}/api/flashcards/upload`,{method:"POST",headers:authHeaders(),body:fd});
    const d=await readJson(r);
    if(!d.success){showWarnings(d.warnings);throw new Error(d.error||"Upload failed");}
    currentDoc={id:d.documentId,lastProcessed:d.lastProcessed,total:d.totalPages,unit:d.unit||"page",finished:!!d.finished};
    if(d.cards.length){
      $("uploadMsg").textContent=`✅ ${d.cards.length} cards generated from ${file.name}`;
      deck=d.cards.map(c=>({id:c.id,front:c.front,back:c.back,method:c.method}));idx=0;$("playerBox").hidden=false;renderCard();loadStats();
      toast(`Created ${d.cards.length} flashcards!`);
    }else{
      $("uploadMsg").textContent="ℹ️ "+d.message;toast(d.message);
    }
    showWarnings(d.warnings);showContinue();
  }catch(e){$("uploadMsg").textContent="❌ "+e.message;toast("Upload failed: "+e.message);}
  finally{setTimeout(()=>status.hidden=true,4000);}
}
async function continueUpload(){
  if(!currentDoc)return;
  const btn=$("continueBtn");
  if(btn){btn.disabled=true;btn.innerHTML='<i class="fas fa-spinner fa-spin"></i> Reading next section…';}
  const status=$("uploadStatus");status.hidden=false;$("uploadMsg").textContent="Processing next section…";
  try{
    const r=await fetch(`${FLASHCARD_API}/api/flashcards/continue`,{method:"POST",headers:{...authHeaders(),"Content-Type":"application/json"},body:JSON.stringify({document_id:currentDoc.id})});
    const d=await readJson(r);
    if(!d.success)throw new Error(d.error||"Continue failed");
    currentDoc={...currentDoc,lastProcessed:d.lastProcessed,total:d.totalPages,unit:d.unit||currentDoc.unit,finished:!!d.finished};
    if(d.cards.length){
      $("uploadMsg").textContent=`✅ ${d.cards.length} more cards generated`;
      deck=d.cards.map(c=>({id:c.id,front:c.front,back:c.back,method:c.method}));idx=0;$("playerBox").hidden=false;renderCard();loadStats();
      toast(`Created ${d.cards.length} more flashcards!`);
    }else{
      $("uploadMsg").textContent="ℹ️ "+d.message;toast(d.message);
    }
    showWarnings(d.warnings);showContinue();
  }catch(e){
    $("uploadMsg").textContent="❌ "+e.message;toast("Error: "+e.message);
    if(/re-upload|expired/i.test(e.message)){currentDoc=null;clearContinue();}else showContinue();
  }finally{setTimeout(()=>status.hidden=true,4000);}
}

let toastTimer;function toast(msg){const t=$("toast");t.textContent=msg;t.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove("show"),2600);}
function initBackground(){const c=$("bgCanvas"),x=c.getContext("2d");let w,h,m={x:0,y:0},p=[];const syms=["📚","✏️","🎓","📐","🔬","💡","🌟","📖","🔢","🅰️","🏆","🚀"];const rs=()=>{w=c.width=innerWidth;h=c.height=innerHeight};rs();addEventListener("resize",rs);addEventListener("mousemove",e=>{m.x=e.clientX;m.y=e.clientY});class P{constructor(){this.x=Math.random()*w;this.y=Math.random()*h;this.s=Math.random()*20+15;this.vx=(Math.random()-.5)*.5;this.vy=(Math.random()-.5)*.5;this.sym=syms[Math.random()*syms.length|0];this.o=Math.random()*.25+.08;this.r=Math.random()*6.28;this.rs=(Math.random()-.5)*.02}u(){const dx=m.x-this.x,dy=m.y-this.y,d=Math.hypot(dx,dy);if(d<140){this.x-=dx*.02;this.y-=dy*.02}this.x+=this.vx;this.y+=this.vy;this.r+=this.rs;if(this.x<0)this.x=w;if(this.x>w)this.x=0;if(this.y<0)this.y=h;if(this.y>h)this.y=0}d(){x.save();x.translate(this.x,this.y);x.rotate(this.r);x.globalAlpha=this.o;x.font=this.s+"px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(this.sym,0,0);x.restore()}}for(let i=0;i<32;i++)p.push(new P());(function loop(){x.clearRect(0,0,w,h);p.forEach(q=>{q.u();q.d()});requestAnimationFrame(loop)})();const fc=$("floatingSymbols");for(let i=0;i<12;i++){const s=document.createElement("div");s.className="symbol";s.textContent=syms[Math.random()*syms.length|0];s.style.left=Math.random()*100+"%";s.style.animationDuration=(Math.random()*20+15)+"s";s.style.animationDelay=Math.random()*20+"s";s.style.fontSize=(Math.random()*2+1)+"rem";fc.appendChild(s);}}
