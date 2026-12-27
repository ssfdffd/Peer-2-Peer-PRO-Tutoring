// ============================================================
// PEER-2-Peer PRO | Admin Portal Frontend (FINAL v4)
// - All DB tables browsable
// - Admin document upload → flashcard worker (7-method pipeline)
// - In-portal Flashcard manager (no redirect to student page)
// ============================================================

const API_BASE      = "https://p2p-admin-worker.buhle-1ce.workers.dev";
const FLASHCARD_API = "https://p2p-flashcard-worker.buhle-1ce.workers.dev";
const ADMIN_EMAIL    = "admin@peer-2-peer.co.za";
const ADMIN_PASSWORD = "Admin@2014";

const authHeaders = () => ({ "Content-Type": "application/json" });
const adminAuth   = { adminEmail: ADMIN_EMAIL, adminPassword: ADMIN_PASSWORD };

function apiUrl(path){
  const sep = path.includes("?") ? "&" : "?";
  return `${API_BASE}${path}${sep}adminEmail=${encodeURIComponent(ADMIN_EMAIL)}&adminPassword=${encodeURIComponent(ADMIN_PASSWORD)}`;
}

// ---------- INIT ----------
(async function init(){
  initBackground();
  populateGradeDropdowns();
  await loadStats();
  await loadPendingCount();
})();

// ---------- TABS ----------
function switchTab(tabName, evt) {
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
  const btn = evt?.currentTarget || document.querySelector(`.nav-btn[onclick*="'${tabName}'"]`);
  if(btn) btn.classList.add('active');
  const tabEl = document.getElementById(tabName + '-tab');
  if(tabEl) tabEl.classList.add('active');

  if(tabName === 'overview')        loadStats();
  if(tabName === 'users')           loadUsers();
  if(tabName === 'tutors-pending')  loadPendingTutors();
  if(tabName === 'tutors-approved') loadApprovedTutors();
  if(tabName === 'flashcards')      loadAdminFlashcards();
  if(tabName === 'questions')       loadQuestions();
  if(tabName === 'audit')           loadAuditLog();
  if(tabName === 'database')        loadTableData();
}

// ---------- GRADES ----------
function populateGradeDropdowns() {
  ['upGrade','fcGrade','qGrade','fcFilterGrade','qFilterGrade'].forEach(id => {
    const sel = document.getElementById(id);
    if(!sel) return;
    [...sel.querySelectorAll('option')].forEach(o => { if(o.value !== '') o.remove(); });
    if(!sel.querySelector('option[value=""]')){
      const ph = document.createElement('option');
      ph.value = '';
      ph.textContent = id.includes('Filter') ? 'All Grades' : 'Select Grade...';
      sel.insertBefore(ph, sel.firstChild);
    }
    for(let i=1;i<=12;i++){
      const o = document.createElement('option');
      o.value = i;
      o.textContent = `Grade ${i}`;
      sel.appendChild(o);
    }
  });
}

// ---------- STATS ----------
async function loadStats() {
  try {
    const res = await fetch(`${API_BASE}/api/admin/stats`, {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify(adminAuth)
    });
    const data = await res.json();
    if(data.success) {
      const set = (id, v) => { const el = document.getElementById(id); if(el) el.textContent = v; };
      set('statUsers',     data.stats.total_users     || 0);
      set('statTutors',    data.stats.total_tutors    || 0);
      set('statPending',   data.stats.pending_tutors  || 0);
      set('statCards',     data.stats.total_flashcards|| 0);
      set('statQuestions', data.stats.total_questions || 0);
      set('statDocs',      data.stats.total_documents || 0);
    }
  } catch(e) { console.error("Stats error:", e); }
}

async function loadPendingCount() {
  try {
    const res = await fetch(apiUrl('/api/admin/tutors/pending'), { method: 'GET', headers: authHeaders() });
    const data = await res.json();
    if(data.success) {
      const el = document.getElementById('pendingCount');
      if(el) el.textContent = data.tutors?.length || 0;
    }
  } catch(e) {}
}

// ---------- DATABASE VIEWER (all tables) ----------
async function loadTableData() {
  const table = document.getElementById('dbTableSelect').value;
  const thead = document.getElementById('dbTableHead');
  const tbody = document.getElementById('dbTableBody');
  const info  = document.getElementById('tableInfo');
  thead.innerHTML = ''; tbody.innerHTML = '';
  if(info) info.textContent = 'Loading…';

  try {
    const res = await fetch(apiUrl(`/api/admin/db/${encodeURIComponent(table)}`), {
      method: 'GET', headers: authHeaders()
    });
    const data = await res.json();
    if(!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

    if(data.columns && data.columns.length) {
      data.columns.forEach(col => {
        const th = document.createElement('th');
        th.textContent = col;
        thead.appendChild(th);
      });
    }

    (data.rows || []).forEach(row => {
      const tr = document.createElement('tr');
      Object.values(row).forEach(val => {
        const td = document.createElement('td');
        td.textContent = val === null ? '—' : (typeof val === 'object' ? JSON.stringify(val) : String(val));
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });

    if(info) {
      let msg = `${data.rows?.length || 0} records loaded from "${table}"`;
      if(data.warning) msg += ` (${data.warning})`;
      info.textContent = msg;
    }
  } catch(e) {
    if(info) info.textContent = 'Failed: ' + e.message;
    toast('Failed to load table: ' + e.message, true);
  }
}

// ---------- USERS ----------
async function loadUsers() {
  try {
    const res = await fetch(apiUrl('/api/admin/users'), { method: 'GET', headers: authHeaders() });
    const data = await res.json();
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';
    if(!data.users?.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center">No users found.</td></tr>';
      return;
    }
    data.users.forEach(u => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${u.email || '—'}</td>
        <td><span class="meta-tag">${u.user_type || '—'}</span></td>
        <td>${u.unique_id || '—'}</td>
        <td><span class="meta-tag" style="background:${u.access === 'granted' ? 'rgba(50,205,50,0.2)' : 'rgba(255,107,157,0.2)'};color:${u.access === 'granted' ? 'var(--green)' : 'var(--accent)'}">${u.access || '—'}</span></td>
        <td><button class="btn-icon danger" onclick="deleteUser('${u.id}')"><i class="fas fa-trash"></i></button></td>`;
      tbody.appendChild(tr);
    });
  } catch(e) { toast('Failed to load users: ' + e.message, true); }
}

function openAddUserModal() { document.getElementById('addUserModal').classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }

async function addUser(e) {
  e.preventDefault();
  try {
    const res = await fetch(`${API_BASE}/api/admin/users`, {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify({
        ...adminAuth,
        email:     document.getElementById('newUserEmail').value,
        user_type: document.getElementById('newUserType').value,
        password:  document.getElementById('newUserPassword').value,
        access:    document.getElementById('newUserAccess').value
      })
    });
    const data = await res.json();
    if(!res.ok) throw new Error(data.error || 'Failed');
    closeModal('addUserModal');
    e.target.reset();
    toast('User created');
    loadUsers(); loadStats();
  } catch(e) { toast(e.message, true); }
}

async function deleteUser(userId) {
  if(!confirm('Delete this user?')) return;
  try {
    await fetch(apiUrl(`/api/admin/users/${userId}`), {
      method: 'DELETE', headers: authHeaders(), body: JSON.stringify(adminAuth)
    });
    toast('User deleted');
    loadUsers(); loadStats();
  } catch(e) { toast('Failed: ' + e.message, true); }
}

// ---------- TUTORS ----------
async function loadPendingTutors() {
  try {
    const res = await fetch(apiUrl('/api/admin/tutors/pending'), { method: 'GET', headers: authHeaders() });
    const data = await res.json();
    const list = document.getElementById('pendingTutorsList');
    list.innerHTML = '';
    if(!data.tutors?.length) {
      list.innerHTML = '<p class="section-desc" style="text-align:center">No pending tutor applications.</p>';
      return;
    }
    data.tutors.forEach(t => {
      const card = document.createElement('div');
      card.className = 'tutor-card';
      card.innerHTML = `
        <div class="tutor-info">
          <h4>${t.first_name || ''} ${t.last_name || ''}</h4>
          <p><i class="fas fa-envelope"></i> ${t.email || '—'}</p>
          <p><i class="fas fa-id-card"></i> ${t.unique_id || '—'}</p>
        </div>
        <div class="tutor-actions">
          <button class="btn-success" onclick="approveTutor('${t.user_id}')"><i class="fas fa-check"></i> Approve</button>
          <button class="btn-danger"  onclick="rejectTutor('${t.user_id}')"><i class="fas fa-times"></i> Reject</button>
        </div>`;
      list.appendChild(card);
    });
  } catch(e) { toast('Failed to load pending tutors: ' + e.message, true); }
}

async function loadApprovedTutors() {
  try {
    const res = await fetch(apiUrl('/api/admin/tutors/approved'), { method: 'GET', headers: authHeaders() });
    const data = await res.json();
    const list = document.getElementById('approvedTutorsList');
    list.innerHTML = '';
    if(!data.tutors?.length) {
      list.innerHTML = '<p class="section-desc" style="text-align:center">No approved tutors.</p>';
      return;
    }
    data.tutors.forEach(t => {
      const card = document.createElement('div');
      card.className = 'tutor-card approved';
      card.innerHTML = `
        <div class="tutor-info">
          <h4>${t.first_name || ''} ${t.last_name || ''}</h4>
          <p><i class="fas fa-envelope"></i> ${t.email || '—'}</p>
          <p><i class="fas fa-id-card"></i> ${t.unique_id || '—'}</p>
        </div>
        <div class="tutor-actions">
          <button class="btn-danger" onclick="revokeTutor('${t.user_id}')"><i class="fas fa-ban"></i> Revoke</button>
        </div>`;
      list.appendChild(card);
    });
  } catch(e) { toast('Failed to load tutors: ' + e.message, true); }
}

async function approveTutor(userId) {
  if(!confirm('Approve this tutor?')) return;
  try {
    await fetch(apiUrl(`/api/admin/tutors/${userId}/approve`), {
      method: 'PUT', headers: authHeaders(), body: JSON.stringify(adminAuth)
    });
    toast('Tutor approved');
    loadPendingTutors(); loadPendingCount(); loadStats();
  } catch(e) { toast('Failed: ' + e.message, true); }
}

async function rejectTutor(userId) {
  if(!confirm('Reject this tutor?')) return;
  try {
    await fetch(apiUrl(`/api/admin/tutors/${userId}/reject`), {
      method: 'PUT', headers: authHeaders(), body: JSON.stringify(adminAuth)
    });
    toast('Tutor rejected');
    loadPendingTutors(); loadPendingCount(); loadStats();
  } catch(e) { toast('Failed: ' + e.message, true); }
}

async function revokeTutor(userId) {
  if(!confirm("Revoke this tutor's access?")) return;
  try {
    await fetch(apiUrl(`/api/admin/users/${userId}`), {
      method: 'DELETE', headers: authHeaders(), body: JSON.stringify(adminAuth)
    });
    toast('Access revoked');
    loadApprovedTutors(); loadStats();
  } catch(e) { toast('Failed: ' + e.message, true); }
}

// ============================================================
// DOCUMENT UPLOAD → flashcard worker (7-method pipeline)
// Admin creds are sent as form fields; worker accepts them
// ============================================================
async function handleUpload(e) {
  e.preventDefault();
  const fileInput = document.getElementById('upFile');
  const file = fileInput.files[0];
  if(!file) return toast('Select a file first', true);

  const title  = document.getElementById('upTitle').value;
  const subject= document.getElementById('upSubject').value;
  const grade  = document.getElementById('upGrade').value;
  const topic  = document.getElementById('upTopic').value || title || 'General';

  const fd = new FormData();
  fd.append('file',   file);
  fd.append('subject', subject || 'General');
  fd.append('grade',   grade   || '7');
  fd.append('topic',   topic   || 'General');
  // Admin auth for flashcard worker
  fd.append('adminEmail',    ADMIN_EMAIL);
  fd.append('adminPassword', ADMIN_PASSWORD);

  const btn = e.target.querySelector('button[type="submit"]');
  const oldHtml = btn.innerHTML;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing…';
  btn.disabled = true;

  try {
    const res = await fetch(`${FLASHCARD_API}/api/flashcards/upload`, {
      method: 'POST',
      body: fd
    });
    const data = await res.json();
    if(!res.ok) throw new Error(data.error || `Upload failed (${res.status})`);

    let msg = data.message || `Document processed. ${data.saved || 0} cards, ${data.questionsSaved || 0} questions.`;
    toast(msg);

    // Auto-continue if long document
    if(!data.finished && data.documentId){
      const go = confirm(`${msg}\n\nThis document has more parts. Process the next part now?`);
      if(go) await continueUpload(data.documentId);
    }

    e.target.reset();
    populateGradeDropdowns();
    loadStats();
    // If the flashcards tab is open, refresh it
    if(document.getElementById('flashcards-tab')?.classList.contains('active')) loadAdminFlashcards();
  } catch(err) {
    toast(err.message, true);
  } finally {
    btn.innerHTML = oldHtml;
    btn.disabled = false;
  }
}

async function continueUpload(documentId) {
  let finished = false, safety = 0;
  while(!finished && safety < 25){
    safety++;
    try {
      const res = await fetch(`${FLASHCARD_API}/api/flashcards/continue`, {
        method: 'POST', headers: authHeaders(),
        body: JSON.stringify({
          document_id: documentId,
          adminEmail:    ADMIN_EMAIL,
          adminPassword: ADMIN_PASSWORD
        })
      });
      const data = await res.json();
      if(!res.ok) throw new Error(data.error || 'Continue failed');
      toast(data.message || 'Next part processed');
      finished = !!data.finished;
      loadStats();
    } catch(err) {
      toast(err.message, true);
      break;
    }
  }
}

// ============================================================
// IN-PORTAL FLASHCARD MANAGER (calls flashcard worker w/ admin creds)
// ============================================================
async function loadAdminFlashcards() {
  const grade   = document.getElementById('fcFilterGrade')?.value   || '';
  const subject = document.getElementById('fcFilterSubject')?.value || '';
  const list    = document.getElementById('flashcardList');
  if(!list) return;
  list.innerHTML = '<p class="section-desc" style="text-align:center">Loading…</p>';

  try {
    const params = new URLSearchParams({
      adminEmail:    ADMIN_EMAIL,
      adminPassword: ADMIN_PASSWORD
    });
    if(grade)   params.set('grade', grade);
    if(subject) params.set('subject', subject);

    const res = await fetch(`${FLASHCARD_API}/api/admin/flashcards?${params}`);
    const data = await res.json();
    if(!res.ok) throw new Error(data.error || `HTTP ${res.status}`);

    const cards = data.flashcards || data.cards || [];
    if(!cards.length) {
      list.innerHTML = '<p class="section-desc" style="text-align:center">No flashcards found.</p>';
      return;
    }
    list.innerHTML = '';
    cards.forEach(c => {
      const item = document.createElement('div');
      item.className = 'card-item';
      item.innerHTML = `
        <div class="card-content">
          <h4>${escapeHtml(c.front_text || c.front || '')}</h4>
          <p><strong>A:</strong> ${escapeHtml(c.back_text || c.back || '')}</p>
          <div class="card-meta">
            <span class="meta-tag">${escapeHtml(c.subject || '')}</span>
            <span class="meta-tag">Grade ${c.grade || '—'}</span>
            <span class="meta-tag">${escapeHtml(c.topic || '')}</span>
            <span class="meta-tag">${escapeHtml(c.generation_method || c.method || '')}</span>
          </div>
        </div>
        <div class="card-actions">
          <button class="btn-icon danger" onclick="deleteFlashcard('${c.id}')"><i class="fas fa-trash"></i></button>
        </div>`;
      list.appendChild(item);
    });
  } catch(e) {
    list.innerHTML = `<p class="section-desc" style="text-align:center;color:var(--accent)">Failed to load flashcards: ${escapeHtml(e.message)}</p>`;
  }
}

async function createFlashcard(e) {
  e.preventDefault();
  try {
    const payload = {
      adminEmail:    ADMIN_EMAIL,
      adminPassword: ADMIN_PASSWORD,
      subject:       document.getElementById('fcSubject').value,
      grade:         parseInt(document.getElementById('fcGrade').value, 10),
      topic:         document.getElementById('fcTopic').value,
      scope:         document.getElementById('fcScope').value,
      front_text:    document.getElementById('fcFront').value,
      back_text:     document.getElementById('fcBack').value,
      generation_method: document.getElementById('fcMethod').value
    };
    const res = await fetch(`${FLASHCARD_API}/api/admin/flashcards`, {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if(!res.ok) throw new Error(data.error || 'Failed');
    toast('Flashcard created');
    e.target.reset();
    populateGradeDropdowns();
    loadAdminFlashcards();
    loadStats();
  } catch(e) { toast(e.message, true); }
}

async function deleteFlashcard(id) {
  if(!confirm('Delete this flashcard?')) return;
  try {
    const params = new URLSearchParams({
      adminEmail:    ADMIN_EMAIL,
      adminPassword: ADMIN_PASSWORD
    });
    const res = await fetch(`${FLASHCARD_API}/api/admin/flashcards/${id}?${params}`, {
      method: 'DELETE', headers: authHeaders(),
      body: JSON.stringify(adminAuth)
    });
    if(!res.ok) {
      const data = await res.json().catch(()=>({}));
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    toast('Deleted');
    loadAdminFlashcards();
    loadStats();
  } catch(e) { toast('Failed: ' + e.message, true); }
}

// ---------- QUESTIONS ----------
function toggleQuestionType() {
  const type = document.getElementById('qType').value;
  document.getElementById('mcqOptions').style.display     = (type === 'mcq' || type === 'true_false') ? 'block' : 'none';
  document.getElementById('shortAnswerGroup').style.display = type === 'short_answer' ? 'block' : 'none';
  if(type === 'true_false') {
    document.getElementById('qOptA').value = 'True';
    document.getElementById('qOptB').value = 'False';
    document.getElementById('qOptC').value = '';
    document.getElementById('qOptD').value = '';
  }
}

async function createQuestion(e) {
  e.preventDefault();
  const type = document.getElementById('qType').value;
  const payload = {
    ...adminAuth,
    subject:       document.getElementById('qSubject').value,
    grade:         parseInt(document.getElementById('qGrade').value, 10),
    topic:         document.getElementById('qTopic').value,
    question_type: type,
    difficulty:    document.getElementById('qDifficulty').value,
    points:        parseInt(document.getElementById('qPoints').value, 10),
    question_text: document.getElementById('qText').value,
    explanation:   document.getElementById('qExplanation').value
  };
  if(type === 'mcq' || type === 'true_false') {
    payload.answers = [
      { answer_text: document.getElementById('qOptA').value, is_correct: document.getElementById('qCorrect').value === 'A' },
      { answer_text: document.getElementById('qOptB').value, is_correct: document.getElementById('qCorrect').value === 'B' },
      { answer_text: document.getElementById('qOptC').value, is_correct: document.getElementById('qCorrect').value === 'C' },
      { answer_text: document.getElementById('qOptD').value, is_correct: document.getElementById('qCorrect').value === 'D' }
    ].filter(a => a.answer_text);
  } else if(type === 'short_answer') {
    payload.correct_answer = document.getElementById('qShortAnswer').value;
  }
  try {
    const res = await fetch(`${API_BASE}/api/admin/questions`, {
      method: 'POST', headers: authHeaders(),
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if(!res.ok) throw new Error(data.error || 'Failed');
    toast('Question created');
    e.target.reset();
    populateGradeDropdowns();
    loadQuestions(); loadStats();
  } catch(e) { toast(e.message, true); }
}

async function loadQuestions() {
  const grade   = document.getElementById('qFilterGrade')?.value   || '';
  const subject = document.getElementById('qFilterSubject')?.value || '';
  try {
    const res = await fetch(apiUrl(`/api/admin/questions?grade=${encodeURIComponent(grade)}&subject=${encodeURIComponent(subject)}`), { method: 'GET', headers: authHeaders() });
    const data = await res.json();
    const list = document.getElementById('questionList');
    list.innerHTML = '';
    if(!data.questions?.length) {
      list.innerHTML = '<p class="section-desc" style="text-align:center">No questions found.</p>';
      return;
    }
    data.questions.forEach(q => {
      const item = document.createElement('div');
      item.className = 'card-item';
      item.innerHTML = `
        <div class="card-content">
          <h4>${escapeHtml(q.question_text || '')}</h4>
          <p><strong>Type:</strong> ${escapeHtml(q.question_type || '')} · <strong>Answer:</strong> ${escapeHtml(q.correct_answer || 'See options')}</p>
          <div class="card-meta">
            <span class="meta-tag">${escapeHtml(q.subject || '')}</span>
            <span class="meta-tag">Grade ${q.grade || '—'}</span>
            <span class="meta-tag">${escapeHtml(q.topic || '')}</span>
            <span class="meta-tag">${escapeHtml(q.difficulty || '')}</span>
          </div>
        </div>
        <div class="card-actions">
          <button class="btn-icon danger" onclick="deleteQuestion('${q.id}')"><i class="fas fa-trash"></i></button>
        </div>`;
      list.appendChild(item);
    });
  } catch(e) { toast('Failed to load: ' + e.message, true); }
}

async function deleteQuestion(id) {
  if(!confirm('Delete this question?')) return;
  try {
    await fetch(apiUrl(`/api/admin/questions/${id}`), {
      method: 'DELETE', headers: authHeaders(), body: JSON.stringify(adminAuth)
    });
    toast('Deleted');
    loadQuestions(); loadStats();
  } catch(e) { toast('Failed: ' + e.message, true); }
}

// ---------- AUDIT ----------
async function loadAuditLog() {
  try {
    const res = await fetch(apiUrl('/api/admin/audit'), { method: 'GET', headers: authHeaders() });
    const data = await res.json();
    const tbody = document.getElementById('auditTableBody');
    tbody.innerHTML = '';
    if(!data.logs?.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center">No audit logs yet.</td></tr>';
      return;
    }
    data.logs.forEach(log => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${new Date(log.created_at).toLocaleString()}</td>
        <td>${(log.admin_id || '').slice(0,8)}…</td>
        <td><span class="meta-tag">${escapeHtml(log.action || '')}</span></td>
        <td>${escapeHtml(log.target_type || '—')} ${log.target_id ? '('+escapeHtml(String(log.target_id).slice(0,8))+'…)' : ''}</td>
        <td style="max-width:300px;overflow:hidden;text-overflow:ellipsis">${escapeHtml(log.details || '—')}</td>`;
      tbody.appendChild(tr);
    });
  } catch(e) { toast('Failed to load audit log: ' + e.message, true); }
}

// ---------- UTILS ----------
function escapeHtml(s){
  return String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

function toast(msg, isError=false) {
  const t = document.getElementById('toast');
  if(!t) return;
  t.textContent = msg;
  t.className = 'toast show' + (isError ? ' error' : '');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 3500);
}

function logout() { sessionStorage.clear(); window.location.href = 'login.html'; }

function initBackground(){
  const c = document.getElementById('bgCanvas');
  if(!c) return;
  const x = c.getContext('2d');
  let w, h, m = {x:0, y:0}, p = [];
  const syms = ['🛡️','⚙️','📊','👥','📚','🔒'];
  const rs = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
  rs();
  addEventListener('resize', rs);
  addEventListener('mousemove', e => { m.x = e.clientX; m.y = e.clientY; });
  class P {
    constructor(){
      this.x = Math.random()*w; this.y = Math.random()*h;
      this.s = Math.random()*20+15;
      this.vx = (Math.random()-.5)*.5; this.vy = (Math.random()-.5)*.5;
      this.sym = syms[Math.random()*syms.length|0];
      this.o = Math.random()*.25+.08;
    }
    u(){
      const dx = m.x-this.x, dy = m.y-this.y, d = Math.hypot(dx, dy);
      if(d < 140){ this.x -= dx*.02; this.y -= dy*.02; }
      this.x += this.vx; this.y += this.vy;
      if(this.x < 0) this.x = w; if(this.x > w) this.x = 0;
      if(this.y < 0) this.y = h; if(this.y > h) this.y = 0;
    }
    d(){
      x.save(); x.globalAlpha = this.o;
      x.font = this.s+'px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(this.sym, this.x, this.y); x.restore();
    }
  }
  for(let i=0;i<25;i++) p.push(new P());
  (function loop(){ x.clearRect(0,0,w,h); p.forEach(q=>{q.u();q.d();}); requestAnimationFrame(loop); })();
}
