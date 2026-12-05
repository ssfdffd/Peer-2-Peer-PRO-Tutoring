// Peer-2-Peer PRO | Student Resources Library (view + download only)
const API_BASE = "https://lucky-mud-57bd.buhle-1ce.workers.dev"; // your resources worker URL

let allResources = [];
let filtered = [];
let currentPage = 1;
const itemsPerPage = 12;

const $ = id => document.getElementById(id);

document.addEventListener('DOMContentLoaded', () => {
  $('currentYear').textContent = new Date().getFullYear();
  initBackground();
  initListeners();
  loadFilters();
  loadLibrary();
});

/* ---------- Background animation ---------- */
function initBackground(){
  const canvas=$('bgCanvas'), ctx=canvas.getContext('2d');
  let w,h,mouse={x:0,y:0},parts=[];
  const syms=['📚','✏️','🎓','📐','🔬','💡','🌟','📖','🔢','🅰️','🏆','🚀'];
  const resize=()=>{w=canvas.width=innerWidth;h=canvas.height=innerHeight};
  resize(); addEventListener('resize',resize);
  addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY});
  class P{constructor(){this.x=Math.random()*w;this.y=Math.random()*h;this.s=Math.random()*20+15;
    this.vx=(Math.random()-.5)*.5;this.vy=(Math.random()-.5)*.5;this.sym=syms[Math.random()*syms.length|0];
    this.o=Math.random()*.25+.08;this.r=Math.random()*6.28;this.rs=(Math.random()-.5)*.02}
    update(){const dx=mouse.x-this.x,dy=mouse.y-this.y,d=Math.hypot(dx,dy);
      if(d<140){this.x-=dx*.02;this.y-=dy*.02}this.x+=this.vx;this.y+=this.vy;this.r+=this.rs;
      if(this.x<0)this.x=w;if(this.x>w)this.x=0;if(this.y<0)this.y=h;if(this.y>h)this.y=0}
    draw(){ctx.save();ctx.translate(this.x,this.y);ctx.rotate(this.r);ctx.globalAlpha=this.o;
      ctx.font=this.s+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(this.sym,0,0);ctx.restore()}}
  for(let i=0;i<35;i++)parts.push(new P());
  (function loop(){ctx.clearRect(0,0,w,h);parts.forEach(p=>{p.update();p.draw()});requestAnimationFrame(loop)})();
  const fc=$('floatingSymbols');
  for(let i=0;i<14;i++){const s=document.createElement('div');s.className='symbol';
    s.textContent=syms[Math.random()*syms.length|0];s.style.left=Math.random()*100+'%';
    s.style.animationDuration=(Math.random()*20+15)+'s';s.style.animationDelay=Math.random()*20+'s';
    s.style.fontSize=(Math.random()*2+1)+'rem';fc.appendChild(s)}
}

/* ---------- Listeners ---------- */
function initListeners(){
  ['searchInput'].forEach(id=>$(id)?.addEventListener('input',debounce(applyFilters,300)));
  ['gradeFilter','subjectFilter','topicFilter','subTopicFilter','docTypeFilter','roleFilter']
    .forEach(id=>$(id)?.addEventListener('change',onFilterChange));
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeModal()});
}

function onFilterChange(e){
  // Cascade sub-topic when topic changes
  if(e.target.id==='topicFilter'){ populateSubTopics(); }
  applyFilters();
}

/* ---------- Load distinct filter values ---------- */
async function loadFilters(){
  try{
    const res=await fetch(`${API_BASE}/api/filters`);
    const f=await res.json();
    fillSelect('gradeFilter', f.grades, 'Grade ');
    fillSelect('subjectFilter', f.subjects, '');
    fillSelect('topicFilter', f.topics, '');
    fillSelect('docTypeFilter', f.docTypes, '', true);
    fillSelect('roleFilter', f.roles, '', true);
    populateSubTopics(f.subTopics);
  }catch(err){console.warn('Filters load failed:',err)}
}

function fillSelect(id, values, prefix='', titleCase=false){
  const sel=$(id); if(!sel) return;
  const current=sel.value;
  sel.innerHTML=`<option value="all">All ${sel.previousElementSibling?.textContent?.replace(/[^a-zA-Z -]/g,'').trim()||'Options'}</option>`;
  (values||[]).forEach(v=>{
    if(!v) return;
    const label = titleCase ? titleCaseStr(v) : (prefix+v);
    const opt=document.createElement('option'); opt.value=v; opt.textContent=label; sel.appendChild(opt);
  });
  sel.value=current||'all';
}

function populateSubTopics(preList){
  const topic=$('topicFilter')?.value||'all';
  const sel=$('subTopicFilter'); if(!sel) return;
  let list=preList;
  if(!list){ // derive from loaded data
    list=[...new Set(allResources.filter(r=>topic==='all'||r.topic===topic).map(r=>r.sub_topic).filter(Boolean))];
  }
  const current=sel.value;
  sel.innerHTML='<option value="all">All Sub-Topics</option>';
  list.forEach(v=>{const o=document.createElement('option');o.value=v;o.textContent=v;sel.appendChild(o)});
  sel.value=current||'all';
}

/* ---------- Load library ---------- */
async function loadLibrary(){
  $('fileGrid').innerHTML=`<div class="loading-container"><div class="spinner"></div><p>Accessing Cloud Library...</p></p></div>`;
  try{
    const res=await fetch(`${API_BASE}/api/resources`);
    const data=await res.json();
    allResources=Array.isArray(data)?data:(data.results||[]);
    applyFilters();
  }catch(err){
    console.error(err);
    $('fileGrid').innerHTML=`<div class="empty-state"><i class="fas fa-exclamation-triangle" style="font-size:3rem;color:#ef4444"></i>
      <p class="no-results">Failed to connect to the library.</p>
      <button class="reset-filters" style="width:auto;margin-top:16px" onclick="loadLibrary()"><i class="fas fa-redo"></i> Try Again</button></div>`;
  }
}

/* ---------- Filtering ---------- */
function applyFilters(){
  const q=($('searchInput')?.value||'').toLowerCase();
  const g=$('gradeFilter')?.value||'all';
  const s=$('subjectFilter')?.value||'all';
  const t=$('topicFilter')?.value||'all';
  const st=$('subTopicFilter')?.value||'all';
  const dt=$('docTypeFilter')?.value||'all';
  const r=$('roleFilter')?.value||'all';

  filtered=allResources.filter(item=>{
    if(g!=='all' && String(item.grade_level)!==String(g)) return false;
    if(s!=='all' && (item.subject||'').toLowerCase()!==s.toLowerCase()) return false;
    if(t!=='all' && (item.topic||'')!==t) return false;
    if(st!=='all' && (item.sub_topic||'')!==st) return false;
    if(dt!=='all' && (item.doc_type||'').toLowerCase()!==dt.toLowerCase()) return false;
    if(r!=='all' && (item.uploader_role||'').toLowerCase()!==r.toLowerCase()) return false;
    if(q){
      const hay=[item.title,item.subject,item.topic,item.sub_topic,item.description].filter(Boolean).join(' ').toLowerCase();
      if(!q.split(/\s+/).every(word=>hay.includes(word))) return false;
    }
    return true;
  });

  currentPage=1;
  renderCards();
}

function resetFilters(){
  ['searchInput'].forEach(id=>{if($(id))$(id).value=''});
  ['gradeFilter','subjectFilter','topicFilter','subTopicFilter','docTypeFilter','roleFilter']
    .forEach(id=>{if($(id))$(id).value='all'});
  populateSubTopics();
  applyFilters();
}

/* ---------- Render ---------- */
function renderCards(){
  const grid=$('fileGrid');
  const total=filtered.length;
  $('resultCount').textContent=`Showing ${total} resource${total===1?'':'s'}`;
  if(total===0){
    grid.innerHTML=`<div class="empty-state"><i class="fas fa-search"></i><p class="no-results">No resources match your filters.</p>
      <button class="reset-filters" style="width:auto;margin-top:16px" onclick="resetFilters()"><i class="fas fa-sync-alt"></i> Reset Filters</button></div>`;
    updatePagination(0); return;
  }
  const start=(currentPage-1)*itemsPerPage;
  const pageItems=filtered.slice(start,start+itemsPerPage);
  grid.innerHTML='';
  pageItems.forEach(item=>grid.appendChild(buildCard(item)));
  updatePagination(total);
}

function buildCard(item){
  const card=document.createElement('div');
  card.className='file-card';
  const icon=iconClass(item.doc_type,item.file_url);
  const date=item.upload_date?new Date(item.upload_date).toLocaleDateString('en-ZA',{day:'2-digit',month:'short',year:'numeric'}):'—';
  const roleLabel=(item.uploader_role||'teacher').replace(/_/g,' ');
  const typeLabel=(item.doc_type||'document').replace(/_/g,' ');
  const topicRow=item.topic?`<div class="info-item"><i class="fas fa-sitemap"></i><span><strong>Topic:</strong> ${esc(item.topic)}</span></div>`:'';
  const subRow=item.sub_topic?`<div class="info-item"><i class="fas fa-diagram-project"></i><span><strong>Sub-Topic:</strong> ${esc(item.sub_topic)}</span></div>`:'';

  card.innerHTML=`
    <div class="card-icon-header">
      <span class="category-tag">${esc(typeLabel)}</span>
      <i class="fas ${icon} file-type-icon ${iconColor(icon)}"></i>
    </div>
    <div class="card-body">
      <h3 title="${esc(item.title||'Untitled')}">${esc(item.title||'Untitled Document')}</h3>
      <div class="document-info">
        <div class="info-item"><i class="fas fa-book"></i><span><strong>Subject:</strong> ${esc(item.subject||'General')}</span></div>
        <div class="info-item"><i class="fas fa-graduation-cap"></i><span><strong>Grade:</strong> ${esc(item.grade_level||'N/A')}</span></div>
        ${topicRow}${subRow}
        <div class="info-item"><i class="fas fa-user-tag"></i><span><strong>Uploaded by:</strong> ${esc(cap(roleLabel))}</span></div>
        <div class="info-item"><i class="fas fa-calendar"></i><span><strong>Date:</strong> ${date}</span></div>
      </div>
    </div>
    <div class="card-footer">
      <button class="view-link" onclick="openDocument('${enc(item.file_url)}','${enc(item.title||'Document')}')"><i class="fas fa-eye"></i> View</button>
      <a class="down-link" href="${item.file_url}" download="${esc(item.title||'document')}"><i class="fas fa-download"></i> Download</a>
    </div>`;
  return card;
}

/* ---------- Pagination ---------- */
function updatePagination(total){
  const pages=Math.ceil(total/itemsPerPage)||1;
  $('pageInfo').textContent=`Page ${currentPage} of ${pages}`;
  $('prevPage').disabled=currentPage<=1;
  $('nextPage').disabled=currentPage>=pages;
}
function changePage(dir){
  const pages=Math.ceil(filtered.length/itemsPerPage)||1;
  const np=currentPage+dir;
  if(np>=1&&np<=pages){currentPage=np;renderCards();scrollTo({top:document.querySelector('.file-grid').offsetTop-120,behavior:'smooth'})}
}

/* ---------- Viewer ---------- */
function openDocument(encUrl,encTitle){
  const url=decodeURIComponent(encUrl), title=decodeURIComponent(encTitle);
  $('modalTitle').textContent=title;
  const v=$('docViewer');
  const u=url.toLowerCase();
  if(u.endsWith('.pdf')) v.src=`https://docs.google.com/viewer?url=${encodeURIComponent(url)}&embedded=true`;
  else if(/\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(u)) v.src=url;
  else if(/\.(mp4|webm|mov)$/i.test(u)) v.src=url;
  else if(/\.(mp3|wav|ogg|m4a)$/i.test(u)) v.src=url;
  else if(/\.(txt|html|htm|css|js|json|xml)$/i.test(u)) v.src=url;
  else { window.open(url,'_blank'); return; }
  $('docModal').style.display='flex';
  document.body.style.overflow='hidden';
}
function closeModal(){ $('docModal').style.display='none'; $('docViewer').src=''; document.body.style.overflow='auto'; }

/* ---------- Helpers ---------- */
function iconClass(docType,url){
  const t=(docType||'').toLowerCase();
  if(t.includes('worksheet'))return'fa-table';
  if(t.includes('past'))return'fa-history';
  if(t.includes('memo'))return'fa-check-double';
  if(t.includes('guide'))return'fa-compass';
  if(t.includes('note'))return'fa-sticky-note';
  if(t.includes('presentation'))return'fa-file-powerpoint';
  if(url){const u=url.toLowerCase();
    if(u.endsWith('.pdf'))return'fa-file-pdf';
    if(/\.(docx?|odt)$/.test(u))return'fa-file-word';
    if(/\.(xlsx?|csv)$/.test(u))return'fa-file-excel';
    if(/\.(pptx?)$/.test(u))return'fa-file-powerpoint';
    if(/\.(jpe?g|png|gif|webp|bmp|svg)$/.test(u))return'fa-file-image';
    if(/\.(mp4|mov|webm|avi|mkv)$/.test(u))return'fa-file-video';
    if(/\.(mp3|wav|ogg|m4a)$/.test(u))return'fa-file-audio';}
  return'fa-file-alt';
}
function iconColor(icon){
  if(icon.includes('pdf'))return'pdf-icon';
  if(icon.includes('word'))return'word-icon';
  if(icon.includes('excel'))return'excel-icon';
  if(icon.includes('powerpoint'))return'ppt-icon';
  if(icon.includes('image'))return'image-icon';
  if(icon.includes('video'))return'video-icon';
  if(icon.includes('audio'))return'audio-icon';
  return'general-icon';
}
function esc(s){const d=document.createElement('div');d.textContent=s??'';return d.innerHTML}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1)}
function titleCaseStr(s){return String(s).replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}
function enc(s){return encodeURIComponent(s||'')}
function debounce(fn,ms){let t;return(...a)=>{clearTimeout(t);t=setTimeout(()=>fn(...a),ms)}}
function goBack(){if(document.referrer)history.back();else location.href='student-portal.html'}
