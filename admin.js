// ============================================================
// PEER-2-Peer PRO | Admin Portal Frontend — SECURED v3
// Seamless auth: No prompt required.
// ============================================================
const ADMIN_API = "https://p2p-admin-worker.buhle-1ce.workers.dev";
// This key is used silently. Ensure it matches the ADMIN_KEY in your Cloudflare Worker settings.
const DEFAULT_ADMIN_KEY = "p2p-sec-a7f9c2e4b8d1x3z6";
let adminSessionToken = DEFAULT_ADMIN_KEY;

// ─── AUTH GATE ───
function checkAdminAuth() {
  // Automatically set the token without prompting the user
  localStorage.setItem('p2p_adminKey', adminSessionToken);
  return true;
}

// ─── AUTH HEADERS for admin worker ───
function adminHeaders(isFormData = false) {
  const headers = {
    "Authorization": `Bearer ${adminSessionToken}`
  };
  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }
  return headers;
}

// ─── RESPONSE HELPERS ───
async function readJson(res) {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.debug || data.error || `Request failed (${res.status})`);
  return data;
}

function clean(v) {
  if (typeof v === 'string') return v.replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);
  if (Array.isArray(v)) return v.map(clean);
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x)]));
  return v;
}

// ─── UPLOAD ZONE ───
function showFileName() {
  const file = document.getElementById('upFile').files[0];
  const label = document.querySelector('#uploadZone h3');
  if (label) label.textContent = file ? file.name : 'Drop file here or click to browse';
}

function initUploadZone() {
  const zone = document.getElementById('uploadZone');
  const input = document.getElementById('upFile');
  if (!zone || !input) return;
  input.required = false; 
  zone.style.cursor = 'pointer';
  zone.addEventListener('click', e => { if (e.target !== input) input.click(); });
  input.addEventListener('change', showFileName);
  zone.addEventListener('dragover', e => e.preventDefault());
  zone.addEventListener('drop', e => {
    e.preventDefault();
    if (e.dataTransfer.files.length) { input.files = e.dataTransfer.files; showFileName(); }
  });
}

// ─── DOCUMENT LIST ───
async function loadDocuments() {
  let list = document.getElementById('documentList');
  if (!list) {
    document.getElementById('upload-tab').insertAdjacentHTML( 'beforeend',
      '<div class="glass-card"><h2>Uploaded Documents</h2><div id="documentList" class="card-list"></div></div>');
    list = document.getElementById('documentList');
  }
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/documents`, { headers: adminHeaders() });
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = clean(await readJson(res));
    if (!data.documents?.length) { list.innerHTML = '<p class="section-desc">No documents yet.</p>'; return; }
    list.innerHTML = data.documents.map(d =>  
      `<div class="card-item"> 
        <div class="card-content"><h4>${d.title || d.filename}</h4> 
        <div class="card-meta"><span class="meta-tag">${d.subject || 'General'}</span><span class="meta-tag">Grade ${d.grade || '—'}</span> 
        <span class="meta-tag">${d.topic || 'General'}</span><span class="meta-tag">${d.filename || ''}</span></div></div> 
        <div class="card-actions"><button class="btn-icon danger" onclick="deleteDocument('${d.id}')"><i class="fas fa-trash"></i></button></div> 
      </div>` 
    ).join('');
  } catch (e) { toast('Failed to load documents: ' + e.message, true); }
}

async function deleteDocument(id) {
  if (!confirm('Delete this document?')) return;
  try {
    await readJson(await fetch(`${ADMIN_API}/api/admin/documents/${encodeURIComponent(id)}`, { method: 'DELETE', headers: adminHeaders() }));
    toast('Deleted'); loadDocuments(); loadStats();
  } catch (e) { toast('Failed: ' + e.message, true); }
}

// ─── INIT ───
(async function init() {
  if (typeof initBackground === 'function') initBackground();
  if (typeof populateGradeDropdowns === 'function') populateGradeDropdowns();
  initUploadZone();
  if (checkAdminAuth()) {
    if (typeof initAdminPortal === 'function') await initAdminPortal();
  }
})();

async function initAdminPortal() {
  if (typeof loadStats === 'function') await loadStats();
  if (typeof loadPendingCount === 'function') await loadPendingCount();
}

// ─── TABS ───
function switchTab(tabName, evt) {
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
  const btn = evt?.currentTarget || document.querySelector(`.nav-btn[onclick*="'${tabName}'"]`);
  if (btn) btn.classList.add('active');
  const tabEl = document.getElementById(tabName + '-tab');
  if (tabEl) tabEl.classList.add('active');
  
  if (tabName === 'overview' && typeof loadStats === 'function') loadStats();
  if (tabName === 'users' && typeof loadUsers === 'function') loadUsers();
  if (tabName === 'upload' && typeof loadDocuments === 'function') loadDocuments();
  if (tabName === 'tutors-pending' && typeof loadPendingTutors === 'function') loadPendingTutors();
  if (tabName === 'tutors-approved' && typeof loadApprovedTutors === 'function') loadApprovedTutors();
  if (tabName === 'flashcards' && typeof loadFlashcards === 'function') loadFlashcards();
  if (tabName === 'questions' && typeof loadQuestions === 'function') loadQuestions();
  if (tabName === 'audit' && typeof loadAuditLog === 'function') loadAuditLog();
  if (tabName === 'database' && typeof loadTableData === 'function') loadTableData();
  if (tabName === 'security' && typeof loadLockedIPs === 'function') loadLockedIPs();
}

// ─── GRADES ───
function populateGradeDropdowns() {
  ['upGrade','fcGrade','qGrade','fcFilterGrade','qFilterGrade'].forEach(id => {
    const sel = document.getElementById(id);
    if (!sel) return;
    [...sel.querySelectorAll('option')].forEach(o => { if (o.value !== '') o.remove(); });
    if (!sel.querySelector('option[value=""]')) {
      const ph = document.createElement('option');
      ph.value = '';
      ph.textContent = id.includes('Filter') ? 'All Grades' : 'Select Grade...';
      sel.insertBefore(ph, sel.firstChild);
    }
    for (let i = 1; i <= 12; i++) {
      const o = document.createElement('option');
      o.value = i;
      o.textContent = `Grade ${i}`;
      sel.appendChild(o);
    }
  });
}

// ─── STATS ───
async function loadStats() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/stats`, {
      method: 'POST', headers: adminHeaders(), body: JSON.stringify({})
    });
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = await readJson(res);
    if (data.success) {
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      set('statUsers', data.stats.total_users || 0);
      set('statTutors', data.stats.total_tutors || 0);
      set('statPending', data.stats.pending_tutors || 0);
      set('statCards', data.stats.total_flashcards || 0);
      set('statQuestions', data.stats.total_questions || 0);
      set('statDocs', data.stats.total_documents || 0);
    }
  } catch (e) { console.error("Stats error:", e); toast("Stats failed: " + e.message, true); }
}

async function loadPendingCount() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/tutors/pending`, { method: 'GET', headers: adminHeaders() });
    if (!res.ok) return;
    const data = await readJson(res);
    if (data.success) {
      const el = document.getElementById('pendingCount');
      if (el) el.textContent = data.tutors?.length || 0;
    }
  } catch (e) {}
}

// ─── DATABASE VIEWER ───
async function loadTableData() {
  const table = document.getElementById('dbTableSelect').value;
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/db/${table}`, { method: 'GET', headers: adminHeaders() });
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = await readJson(res);
    const thead = document.getElementById('dbTableHead');
    const tbody = document.getElementById('dbTableBody');
    thead.innerHTML = '';
    tbody.innerHTML = '';
    if (data.columns && data.columns.length) {
      data.columns.forEach(col => { const th = document.createElement('th'); th.textContent = col; thead.appendChild(th); });
    }
    (data.rows || []).forEach(row => {
      const tr = document.createElement('tr');
      Object.values(row).forEach(val => { const td = document.createElement('td'); td.textContent = val === null ? '—' : String(val); tr.appendChild(td); });
      tbody.appendChild(tr);
    });
    const info = document.getElementById('tableInfo');
    if (info) info.textContent = `${data.rows?.length || 0} records loaded from "${table}"${data.warning ? ` (${data.warning})`: ''}`;
  } catch (e) { toast('Failed to load table: ' + e.message, true); }
}

// ─── USERS ───
async function loadUsers() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/users`, { method: 'GET', headers: adminHeaders() });
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = clean(await readJson(res));
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';
    (data.users || []).forEach(u => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${u.email}</td> <td><span class="meta-tag">${u.user_type}</span></td> <td>${u.unique_id || '—'}</td> <td><span class="meta-tag" style="background:${u.access === 'granted' ? 'rgba(50,205,50,0.2)' : 'rgba(255,107,157,0.2)'};color:${u.access === 'granted' ? 'var(--green, #32cd32)' : 'var(--accent, #ff6b9d)'}">${u.access}</span></td> <td><button class="btn-icon danger" onclick="deleteUser('${u.id}')"><i class="fas fa-trash"></i></button></td>`;
      tbody.appendChild(tr);
    });
  } catch (e) { toast('Failed to load users: ' + (e?.message || ''), true); }
}

function openAddUserModal() { document.getElementById('addUserModal').classList.add('active'); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }

async function addUser(e) {
  e.preventDefault();
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/users`, {
      method: 'POST', headers: adminHeaders(),
      body: JSON.stringify({
        email: document.getElementById('newUserEmail').value,
        user_type: document.getElementById('newUserType').value,
        password: document.getElementById('newUserPassword').value,
        access: document.getElementById('newUserAccess').value
      })
    });
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error);
    closeModal('addUserModal');
    e.target.reset();
    toast('User created successfully');
    loadUsers(); loadStats();
  } catch (e) { toast(e.message, true); }
}

async function deleteUser(userId) {
  if (!confirm('Delete this user?')) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/users/${userId}`, { method: 'DELETE', headers: adminHeaders() });
    toast('User deleted'); loadUsers(); loadStats();
  } catch (e) { toast('Failed: ' + (e?.message || ''), true); }
}

// ─── TUTORS ───
async function loadPendingTutors() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/tutors/pending`, { method: 'GET', headers: adminHeaders() });
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = clean(await readJson(res));
    const list = document.getElementById('pendingTutorsList');
    list.innerHTML = '';
    if (!data.tutors?.length) { list.innerHTML = '<p class="section-desc" style="text-align:center">No pending tutor applications.</p>'; return; }
    data.tutors.forEach(t => {
      const card = document.createElement('div');
      card.className = 'tutor-card';
      card.innerHTML = `<div class="tutor-info"> <h4>${t.first_name || ''} ${t.last_name || ''}</h4> <p><i class="fas fa-envelope"></i> ${t.email}</p> <p><i class="fas fa-id-card"></i> ${t.unique_id || '—'}</p> </div> <div class="tutor-actions"> <button class="btn-success" onclick="approveTutor('${t.user_id}')"><i class="fas fa-check"></i> Approve</button> <button class="btn-danger" onclick="rejectTutor('${t.user_id}')"><i class="fas fa-times"></i> Reject</button> </div>`;
      list.appendChild(card);
    });
  } catch (e) { toast('Failed to load pending tutors: ' + (e?.message || ''), true); }
}

async function loadApprovedTutors() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/tutors/approved`, { method: 'GET', headers: adminHeaders() });
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = clean(await readJson(res));
    const list = document.getElementById('approvedTutorsList');
    list.innerHTML = '';
    if (!data.tutors?.length) { list.innerHTML = '<p class="section-desc" style="text-align:center">No approved tutors.</p>'; return; }
    data.tutors.forEach(t => {
      const card = document.createElement('div');
      card.className = 'tutor-card approved';
      card.innerHTML = `<div class="tutor-info"> <h4>${t.first_name || ''} ${t.last_name || ''}</h4> <p><i class="fas fa-envelope"></i> ${t.email}</p> <p><i class="fas fa-id-card"></i> ${t.unique_id || '—'}</p> </div> <div class="tutor-actions"> <button class="btn-danger" onclick="revokeTutor('${t.user_id}')"><i class="fas fa-ban"></i> Revoke</button> </div>`;
      list.appendChild(card);
    });
  } catch (e) { toast('Failed to load tutors: ' + (e?.message || ''), true); }
}

async function approveTutor(userId) {
  if (!confirm('Approve this tutor?')) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/tutors/${userId}/approve`, { method: 'PUT', headers: adminHeaders() });
    toast('Tutor approved'); loadPendingTutors(); loadPendingCount(); loadStats();
  } catch (e) { toast('Failed: ' + (e?.message || ''), true); }
}

async function rejectTutor(userId) {
  if (!confirm('Reject this tutor?')) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/tutors/${userId}/reject`, { method: 'PUT', headers: adminHeaders() });
    toast('Tutor rejected'); loadPendingTutors(); loadPendingCount(); loadStats();
  } catch (e) { toast('Failed: ' + (e?.message || ''), true); }
}

async function revokeTutor(userId) {
  if (!confirm('Revoke this tutor\'s access?')) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/users/${userId}`, { method: 'DELETE', headers: adminHeaders() });
    toast('Access revoked'); loadApprovedTutors(); loadStats();
  } catch (e) { toast('Failed: ' + (e?.message || ''), true); }
}

// ─── SECURITY: LOCKED IPs ───
async function loadLockedIPs() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/locked-ips`, { method: 'GET', headers: adminHeaders() });
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = clean(await readJson(res));
    const tbody = document.getElementById('lockedIpsBody');
    tbody.innerHTML = '';
    (data.attempts || []).forEach(row => {
      const locked = row.locked_until > Math.floor(Date.now() / 1000);
      const tr = document.createElement('tr');
      tr.innerHTML = `<td><code>${row.ip}</code></td> <td>${row.failed_count}</td> <td>${locked ? '<span class="meta-tag" style="background:rgba(255,107,157,0.2);color:var(--accent, #ff6b9d)">LOCKED</span>' : '<span class="meta-tag" style="background:rgba(50,205,50,0.2);color:var(--green, #32cd32)">Active</span>'}</td> <td>${locked ? formatTime(row.locked_until - Math.floor(Date.now() / 1000)) : '—'}</td> <td><button class="btn-success" onclick="resetIPAttempts('${row.ip}')"><i class="fas fa-unlock"></i> Reset</button></td>`;
      tbody.appendChild(tr);
    });
  } catch (e) { toast('Failed to load locked IPs: ' + (e?.message || ''), true); }
}

function formatTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

async function resetIPAttempts(ip) {
  if (!confirm(`Reset login attempts for ${ip}?`)) return;
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/reset-attempts`, {
      method: 'POST', headers: adminHeaders(), body: JSON.stringify({ ip })
    });
    const data = await readJson(res);
    if (data.success) { toast(`Reset: ${ip}`); loadLockedIPs(); }
    else toast(data.error || 'Failed', true);
  } catch (e) { toast('Failed: ' + (e?.message || ''), true); }
}

async function resetAllAttempts() {
  if (!confirm('Reset ALL login attempt counters? This unlocks every IP.')) return;
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/reset-attempts`, {
      method: 'POST', headers: adminHeaders(), body: JSON.stringify({ ip: 'all' })
    });
    const data = await readJson(res);
    if (data.success) { toast('All attempts reset'); loadLockedIPs(); }
    else toast(data.error || 'Failed', true);
  } catch (e) { toast('Failed: ' + (e?.message || ''), true); }
}

// ─── UPLOAD ───
async function handleUpload(e) {
  e.preventDefault();
  const file = document.getElementById('upFile').files[0];
  if (!file) return toast('Select a file', true);
  
  const fd = new FormData();
  fd.append('file', file);
  fd.append('title', document.getElementById('upTitle').value);
  fd.append('subject', document.getElementById('upSubject').value);
  fd.append('grade', document.getElementById('upGrade').value);
  fd.append('topic', document.getElementById('upTopic').value);
  fd.append('doc_type', document.getElementById('upDocType').value);
  fd.append('description', document.getElementById('upDesc').value);
  fd.append('generate_flashcards', document.getElementById('genFlashcards').checked);
  fd.append('generate_questions', document.getElementById('genQuestions').checked);
  
  const btn = e.target.querySelector('button[type="submit"]');
  const oldHtml = btn.innerHTML;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
  btn.disabled = true;
  
  try {
    // Note: We pass true to adminHeaders so it DOES NOT set Content-Type: application/json, 
    // allowing the browser to set the correct multipart/form-data boundary automatically.
    const res = await fetch(`${ADMIN_API}/api/admin/upload`, {
      method: 'POST', 
      headers: adminHeaders(true), 
      body: fd
    });
    
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = await readJson(res);
    toast(data.message || 'Document uploaded successfully');
    e.target.reset(); 
    if (typeof populateGradeDropdowns === 'function') populateGradeDropdowns(); 
    showFileName();
    loadDocuments(); loadStats();
  } catch (e) { toast(e.message, true); }
  finally { 
    btn.innerHTML = oldHtml; 
    btn.disabled = false; 
  }
}

// ─── FLASHCARDS ───
async function createFlashcard(e) {
  e.preventDefault();
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/flashcards`, {
      method: 'POST', headers: adminHeaders(),
      body: JSON.stringify({
        subject: document.getElementById('fcSubject').value,
        grade: parseInt(document.getElementById('fcGrade').value),
        topic: document.getElementById('fcTopic').value,
        scope: document.getElementById('fcScope').value,
        front_text: document.getElementById('fcFront').value,
        back_text: document.getElementById('fcBack').value,
        generation_method: document.getElementById('fcMethod').value
      })
    });
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error);
    toast('Flashcard created'); e.target.reset(); if (typeof populateGradeDropdowns === 'function') populateGradeDropdowns(); loadFlashcards(); loadStats();
  } catch (e) { toast(e.message, true); }
}

async function loadFlashcards() {
  const grade = document.getElementById('fcFilterGrade')?.value || '';
  const subject = document.getElementById('fcFilterSubject')?.value || '';
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/flashcards?grade=${grade}&subject=${subject}`, { method: 'GET', headers: adminHeaders() });
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = clean(await readJson(res));
    const list = document.getElementById('flashcardList');
    list.innerHTML = '';
    if (!data.flashcards?.length) { list.innerHTML = '<p class="section-desc" style="text-align:center">No flashcards found.</p>'; return; }
    data.flashcards.forEach(c => {
      const item = document.createElement('div');
      item.className = 'card-item';
      item.innerHTML = `<div class="card-content"> <h4>${c.front_text}</h4><p><strong>A:</strong> ${c.back_text}</p> <div class="card-meta"> <span class="meta-tag">${c.subject}</span><span class="meta-tag">Grade ${c.grade}</span> <span class="meta-tag">${c.topic}</span><span class="meta-tag">${c.generation_method}</span> </div> </div> <div class="card-actions"><button class="btn-icon danger" onclick="deleteFlashcard('${c.id}')"><i class="fas fa-trash"></i></button></div>`;
      list.appendChild(item);
    });
  } catch (e) { toast('Failed to load: ' + (e?.message || ''), true); }
}

async function deleteFlashcard(id) {
  if (!confirm('Delete this flashcard?')) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/flashcards/${id}`, { method: 'DELETE', headers: adminHeaders() });
    toast('Deleted'); loadFlashcards(); loadStats();
  } catch (e) { toast('Failed: ' + (e?.message || ''), true); }
}

// ─── QUESTIONS ───
function toggleQuestionType() {
  const type = document.getElementById('qType').value;
  document.getElementById('mcqOptions').style.display = (type === 'mcq' || type === 'true_false') ? 'block' : 'none';
  document.getElementById('shortAnswerGroup').style.display = type === 'short_answer' ? 'block' : 'none';
  if (type === 'true_false') {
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
    subject: document.getElementById('qSubject').value,
    grade: parseInt(document.getElementById('qGrade').value),
    topic: document.getElementById('qTopic').value,
    question_type: type,
    difficulty: document.getElementById('qDifficulty').value,
    points: parseInt(document.getElementById('qPoints').value) || 1,
    question_text: document.getElementById('qText').value,
    explanation: document.getElementById('qExplanation').value
  };
  if (type === 'mcq' || type === 'true_false') {
    payload.answers = [
      { answer_text: document.getElementById('qOptA').value, is_correct: document.getElementById('qCorrect').value === 'A' },
      { answer_text: document.getElementById('qOptB').value, is_correct: document.getElementById('qCorrect').value === 'B' },
      { answer_text: document.getElementById('qOptC').value, is_correct: document.getElementById('qCorrect').value === 'C' },
      { answer_text: document.getElementById('qOptD').value, is_correct: document.getElementById('qCorrect').value === 'D' }
    ].filter(a => a.answer_text);
    payload.correct_answer = payload.answers.find(a => a.is_correct)?.answer_text || '';
  } else if (type === 'short_answer') {
    payload.correct_answer = document.getElementById('qShortAnswer').value;
  }
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/questions`, { method: 'POST', headers: adminHeaders(), body: JSON.stringify(payload) });
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = await readJson(res);
    if (!res.ok) throw new Error(data.error);
    toast('Question created'); e.target.reset(); if (typeof populateGradeDropdowns === 'function') populateGradeDropdowns(); loadQuestions(); loadStats();
  } catch (e) { toast(e.message, true); }
}

async function loadQuestions() {
  const grade = document.getElementById('qFilterGrade')?.value || '';
  const subject = document.getElementById('qFilterSubject')?.value || '';
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/questions?grade=${grade}&subject=${subject}`, { method: 'GET', headers: adminHeaders() });
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = clean(await readJson(res));
    const list = document.getElementById('questionList');
    list.innerHTML = '';
    if (!data.questions?.length) { list.innerHTML = '<p class="section-desc" style="text-align:center">No questions found.</p>'; return; }
    data.questions.forEach(q => {
      const item = document.createElement('div');
      item.className = 'card-item';
      item.innerHTML = `<div class="card-content"> <h4>${q.question_text}</h4> <p><strong>Type:</strong> ${q.question_type} · <strong>Answer:</strong> ${q.correct_answer || 'See options'}</p> <div class="card-meta"> <span class="meta-tag">${q.subject}</span><span class="meta-tag">Grade ${q.grade}</span> <span class="meta-tag">${q.topic}</span><span class="meta-tag">${q.difficulty}</span> </div> </div> <div class="card-actions"><button class="btn-icon danger" onclick="deleteQuestion('${q.id}')"><i class="fas fa-trash"></i></button></div>`;
      list.appendChild(item);
    });
  } catch (e) { toast('Failed to load: ' + (e?.message || ''), true); }
}

async function deleteQuestion(id) {
  if (!confirm('Delete this question?')) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/questions/${id}`, { method: 'DELETE', headers: adminHeaders() });
    toast('Deleted'); loadQuestions(); loadStats();
  } catch (e) { toast('Failed: ' + (e?.message || ''), true); }
}

// ─── AUDIT ───
async function loadAuditLog() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/audit`, { method: 'GET', headers: adminHeaders() });
    if (res.status === 401 || res.status === 403) { localStorage.clear(); location.reload(); return; }
    const data = clean(await readJson(res));
    const tbody = document.getElementById('auditTableBody');
    tbody.innerHTML = '';
    (data.logs || []).forEach(log => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${new Date(log.created_at * 1000).toLocaleString()}</td> <td>${(log.admin_id || '').slice(0,8)}...</td> <td><span class="meta-tag">${log.action}</span></td> <td>${log.target_type || '—'} ${log.target_id ? '('+log.target_id.slice(0,8)+'...)' : ''}</td> <td style="max-width:300px;overflow:hidden;text-overflow:ellipsis">${log.details || '—'}</td>`;
      tbody.appendChild(tr);
    });
  } catch (e) { toast('Failed to load audit log: ' + (e?.message || ''), true); }
}

// ─── UTILS ───
function toast(msg, isError = false) {
  const t = document.getElementById('toast');
  if (!t) {
    const newToast = document.createElement('div');
    newToast.id = 'toast';
    newToast.style.cssText = 'position:fixed;bottom:20px;right:20px;padding:12px 24px;border-radius:8px;color:white;font-weight:500;z-index:9999;transition:opacity 0.3s;opacity:0;';
    document.body.appendChild(newToast);
  }
  const toastEl = document.getElementById('toast');
  toastEl.textContent = msg;
  toastEl.style.backgroundColor = isError ? '#ff6b9d' : '#32cd32';
  toastEl.style.opacity = '1';
  setTimeout(() => { toastEl.style.opacity = '0'; }, 3000);
}

function logout() {
  localStorage.removeItem('p2p_adminKey');
  location.reload();
}

function initBackground() {
  const c = document.getElementById('bgCanvas');
  if (!c) return;
  const x = c.getContext('2d');
  let w, h, m = {x:0, y:0}, p = [];
  const syms = ['🛡️','⚙️', '📊','👥','📚','🔒'];
  const rs = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
  rs();
  addEventListener('resize', rs);
  addEventListener('mousemove', e => { m.x = e.clientX; m.y = e.clientY; });
  class P {
    constructor(){
      this.x = Math.random() * w; this.y = Math.random() * h;
      this.s = Math.random() * 20 + 15;
      this.vx = (Math.random() - .5) * .5; this.vy = (Math.random() - .5) * .5;
      this.sym = syms[Math.random() * syms.length | 0];
      this.o = Math.random() * .25 + .08;
    }
    u(){
      const dx = m.x - this.x, dy = m.y - this.y, d = Math.hypot(dx, dy);
      if (d < 140) { this.x -= dx * .02; this.y -= dy * .02; }
      this.x += this.vx; this.y += this.vy;
      if (this.x < 0) this.x = w; if (this.x > w) this.x = 0;
      if (this.y < 0) this.y = h; if (this.y > h) this.y = 0;
    }
    d(){
      x.save(); x.globalAlpha = this.o;
      x.font = this.s + 'px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(this.sym, this.x, this.y); x.restore();
    }
  }
  for(let i = 0; i < 25; i++) p.push(new P());
  (function loop(){ x.clearRect(0,0,w,h); p.forEach(q => {q.u();q.d();}); requestAnimationFrame(loop); })();
}
