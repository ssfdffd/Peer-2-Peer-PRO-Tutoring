// ============================================================
// PEER-2-Peer PRO | Admin Portal Frontend — SECURED v2
// Credentials are NEVER in this file. Auth via session token.
// ============================================================

const AUTH_API = "https://auth.peer-2-peer.co.za";
const ADMIN_API = "https://p2p-admin-worker.buhle-1ce.workers.dev";

let adminSessionToken = null;

// ─── AUTH GATE ───
function checkAdminAuth() {
  adminSessionToken = sessionStorage.getItem("p2p_sessionToken");
  const role = sessionStorage.getItem("p2p_role");
  if (!adminSessionToken || role !== "admin") {
    showAdminLoginGate();
    return false;
  }
  hideAdminLoginGate();
  return true;
}

function showAdminLoginGate() {
  const gate = document.getElementById("adminLoginGate");
  const layout = document.querySelector(".admin-layout");
  if (gate) gate.style.display = "flex";
  if (layout) layout.style.display = "none";
}

function hideAdminLoginGate() {
  const gate = document.getElementById("adminLoginGate");
  const layout = document.querySelector(".admin-layout");
  if (gate) gate.style.display = "none";
  if (layout) layout.style.display = "";
}

async function handleAdminLogin(event) {
  event.preventDefault();
  const email = document.getElementById("adminLoginEmail").value.trim();
  const password = document.getElementById("adminLoginPassword").value;
  const btn = event.target.querySelector('button[type="submit"]');
  const errEl = document.getElementById("adminLoginError");

  btn.disabled = true;
  btn.textContent = "Verifying...";
  errEl.textContent = "";

  try {
    const res = await fetch(`${AUTH_API}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: email, password })
    });
    const data = await res.json();

    if (res.status === 429) {
      errEl.textContent = data.error || "Too many attempts. Try again later.";
      return;
    }
    if (!res.ok || !data.success) {
      errEl.textContent = data.error || "Invalid credentials.";
      return;
    }
    if (data.role !== "admin") {
      errEl.textContent = "This account is not an administrator.";
      return;
    }

    // Store session
    sessionStorage.setItem("p2p_sessionToken", data.sessionToken);
    sessionStorage.setItem("p2p_role", "admin");
    sessionStorage.setItem("p2p_email", data.email);
    sessionStorage.setItem("p2p_name", data.name);
    adminSessionToken = data.sessionToken;

    hideAdminLoginGate();
    initAdminPortal();
  } catch (e) {
    errEl.textContent = "Connection error. Check your network.";
  } finally {
    btn.disabled = false;
    btn.textContent = "Login";
  }
}

// ─── AUTH HEADERS for admin worker ───
function adminHeaders() {
  return {
    "Content-Type": "application/json",
    "Authorization": `Bearer ${adminSessionToken}`
  };
}

// ─── INIT ───
(async function init() {
  initBackground();
  populateGradeDropdowns();

  // Bind admin login form
  const loginForm = document.getElementById("adminLoginForm");
  if (loginForm) loginForm.addEventListener("submit", handleAdminLogin);

  // Show/hide toggle on admin login password
  document.querySelectorAll("#adminLoginGate .toggle-password").forEach(btn => {
    btn.addEventListener("click", () => {
      const wrapper = btn.closest(".password-wrapper");
      if (!wrapper) return;
      const input = wrapper.querySelector("input");
      const eye = btn.querySelector(".icon-eye");
      const eyeOff = btn.querySelector(".icon-eye-off");
      if (input.type === "password") {
        input.type = "text";
        btn.classList.add("active");
        if (eye) eye.style.display = "none";
        if (eyeOff) eyeOff.style.display = "block";
      } else {
        input.type = "password";
        btn.classList.remove("active");
        if (eye) eye.style.display = "block";
        if (eyeOff) eyeOff.style.display = "none";
      }
    });
  });

  // Toggle for "Add User" modal password
  document.querySelectorAll("#addUserModal .toggle-password").forEach(btn => {
    btn.addEventListener("click", () => {
      const wrapper = btn.closest(".password-wrapper");
      if (!wrapper) return;
      const input = wrapper.querySelector("input");
      const eye = btn.querySelector(".icon-eye");
      const eyeOff = btn.querySelector(".icon-eye-off");
      if (input.type === "password") {
        input.type = "text";
        btn.classList.add("active");
        if (eye) eye.style.display = "none";
        if (eyeOff) eyeOff.style.display = "block";
      } else {
        input.type = "password";
        btn.classList.remove("active");
        if (eye) eye.style.display = "block";
        if (eyeOff) eyeOff.style.display = "none";
      }
    });
  });

  if (checkAdminAuth()) {
    initAdminPortal();
  }
})();

async function initAdminPortal() {
  await loadStats();
  await loadPendingCount();
}

// ─── TABS ───
function switchTab(tabName, evt) {
  document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
  const btn = evt?.currentTarget || document.querySelector(`.nav-btn[onclick*="'${tabName}'"]`);
  if (btn) btn.classList.add('active');
  const tabEl = document.getElementById(tabName + '-tab');
  if (tabEl) tabEl.classList.add('active');

  if (tabName === 'overview') loadStats();
  if (tabName === 'users') loadUsers();
  if (tabName === 'tutors-pending') loadPendingTutors();
  if (tabName === 'tutors-approved') loadApprovedTutors();
  if (tabName === 'flashcards') loadFlashcards();
  if (tabName === 'questions') loadQuestions();
  if (tabName === 'audit') loadAuditLog();
  if (tabName === 'database') loadTableData();
  if (tabName === 'security') loadLockedIPs();
  if (tabName === 'documents') loadDocuments();
}

// ─── GRADES ───
function populateGradeDropdowns() {
  ['upGrade', 'fcGrade', 'qGrade', 'fcFilterGrade', 'qFilterGrade'].forEach(id => {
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
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify({})
    });
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    if (data.success) {
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      set('statUsers', data.stats.total_users || 0);
      set('statTutors', data.stats.total_tutors || 0);
      set('statPending', data.stats.pending_tutors || 0);
      set('statCards', data.stats.total_flashcards || 0);
      set('statQuestions', data.stats.total_questions || 0);
      set('statDocs', data.stats.total_documents || 0);
      set('statResources', data.stats.total_resources || 0);
    }
  } catch (e) {
    console.error("Stats error:", e);
  }
}

async function loadPendingCount() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/tutors/pending`, {
      method: 'GET',
      headers: adminHeaders()
    });
    if (!res.ok) return;
    const data = await res.json();
    if (data.success) {
      const el = document.getElementById('pendingCount');
      if (el) el.textContent = data.tutors?.length || 0;
    }
  } catch (e) { /* silent */ }
}

// ─── DATABASE VIEWER ───
async function loadTableData() {
  const table = document.getElementById('dbTableSelect').value;
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/db/${table}`, {
      method: 'GET',
      headers: adminHeaders()
    });
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    const thead = document.getElementById('dbTableHead');
    const tbody = document.getElementById('dbTableBody');
    thead.innerHTML = '';
    tbody.innerHTML = '';

    if (data.columns && data.columns.length) {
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
        td.textContent = val === null ? '—' : String(val);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });

    const info = document.getElementById('tableInfo');
    if (info) {
      info.textContent = `${data.rows?.length || 0} records loaded from "${table}"${data.warning ? ` (${data.warning})` : ''}`;
    }
  } catch (e) {
    toast('Failed to load table: ' + e.message, true);
  }
}

// ─── USERS ───
async function loadUsers() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/users`, {
      method: 'GET',
      headers: adminHeaders()
    });
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';
    (data.users || []).forEach(u => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${u.email}</td>
        <td><span class="meta-tag">${u.user_type}</span></td>
        <td>${u.unique_id || '—'}</td>
        <td><span class="meta-tag" style="background:${u.access === 'granted' ? 'rgba(50,205,50,0.2)' : 'rgba(255,107,157,0.2)'};color:${u.access === 'granted' ? 'var(--green)' : 'var(--accent)'}">${u.access}</span></td>
        <td><button class="btn-icon danger" onclick="deleteUser('${u.id}')"><i class="fas fa-trash"></i></button></td>`;
      tbody.appendChild(tr);
    });
  } catch (e) {
    toast('Failed to load users', true);
  }
}

function openAddUserModal() {
  document.getElementById('addUserModal').classList.add('active');
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
}

async function addUser(e) {
  e.preventDefault();
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/users`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify({
        email: document.getElementById('newUserEmail').value,
        user_type: document.getElementById('newUserType').value,
        password: document.getElementById('newUserPassword').value,
        access: document.getElementById('newUserAccess').value
      })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    closeModal('addUserModal');
    e.target.reset();
    toast('User created successfully');
    loadUsers();
    loadStats();
  } catch (e) {
    toast(e.message, true);
  }
}

async function deleteUser(userId) {
  if (!confirm('Delete this user?')) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/users/${userId}`, {
      method: 'DELETE',
      headers: adminHeaders()
    });
    toast('User deleted');
    loadUsers();
    loadStats();
  } catch (e) {
    toast('Failed', true);
  }
}

// ─── TUTORS ───
async function loadPendingTutors() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/tutors/pending`, {
      method: 'GET',
      headers: adminHeaders()
    });
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    const list = document.getElementById('pendingTutorsList');
    list.innerHTML = '';
    if (!data.tutors?.length) {
      list.innerHTML = '<p class="section-desc" style="text-align:center">No pending tutor applications.</p>';
      return;
    }
    data.tutors.forEach(t => {
      const card = document.createElement('div');
      card.className = 'tutor-card';
      card.innerHTML = `
        <div class="tutor-info">
          <h4>${t.first_name || ''} ${t.last_name || ''}</h4>
          <p><i class="fas fa-envelope"></i> ${t.email}</p>
          <p><i class="fas fa-id-card"></i> ${t.unique_id || '—'}</p>
        </div>
        <div class="tutor-actions">
          <button class="btn-success" onclick="approveTutor('${t.user_id}')"><i class="fas fa-check"></i> Approve</button>
          <button class="btn-danger" onclick="rejectTutor('${t.user_id}')"><i class="fas fa-times"></i> Reject</button>
        </div>`;
      list.appendChild(card);
    });
  } catch (e) {
    toast('Failed to load pending tutors', true);
  }
}

async function loadApprovedTutors() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/tutors/approved`, {
      method: 'GET',
      headers: adminHeaders()
    });
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    const list = document.getElementById('approvedTutorsList');
    list.innerHTML = '';
    if (!data.tutors?.length) {
      list.innerHTML = '<p class="section-desc" style="text-align:center">No approved tutors.</p>';
      return;
    }
    data.tutors.forEach(t => {
      const card = document.createElement('div');
      card.className = 'tutor-card approved';
      card.innerHTML = `
        <div class="tutor-info">
          <h4>${t.first_name || ''} ${t.last_name || ''}</h4>
          <p><i class="fas fa-envelope"></i> ${t.email}</p>
          <p><i class="fas fa-id-card"></i> ${t.unique_id || '—'}</p>
        </div>
        <div class="tutor-actions">
          <button class="btn-danger" onclick="revokeTutor('${t.user_id}')"><i class="fas fa-ban"></i> Revoke</button>
        </div>`;
      list.appendChild(card);
    });
  } catch (e) {
    toast('Failed to load tutors', true);
  }
}

async function approveTutor(userId) {
  if (!confirm('Approve this tutor?')) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/tutors/${userId}/approve`, {
      method: 'PUT',
      headers: adminHeaders()
    });
    toast('Tutor approved');
    loadPendingTutors();
    loadPendingCount();
    loadStats();
  } catch (e) {
    toast('Failed', true);
  }
}

async function rejectTutor(userId) {
  if (!confirm('Reject this tutor?')) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/tutors/${userId}/reject`, {
      method: 'PUT',
      headers: adminHeaders()
    });
    toast('Tutor rejected');
    loadPendingTutors();
    loadPendingCount();
    loadStats();
  } catch (e) {
    toast('Failed', true);
  }
}

async function revokeTutor(userId) {
  if (!confirm("Revoke this tutor's access?")) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/users/${userId}`, {
      method: 'DELETE',
      headers: adminHeaders()
    });
    toast('Access revoked');
    loadApprovedTutors();
    loadStats();
  } catch (e) {
    toast('Failed', true);
  }
}

// ─── SECURITY: LOCKED IPs ───
async function loadLockedIPs() {
  try {
    const res = await fetch(`${AUTH_API}/api/admin/locked-ips`, {
      method: 'GET',
      headers: adminHeaders()
    });
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    const tbody = document.getElementById('lockedIpsBody');
    tbody.innerHTML = '';
    (data.attempts || []).forEach(row => {
      const locked = row.locked_until > Math.floor(Date.now() / 1000);
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><code>${row.ip}</code></td>
        <td>${row.failed_count}</td>
        <td>${locked
          ? '<span class="meta-tag" style="background:rgba(255,107,157,0.2);color:var(--accent)">LOCKED</span>'
          : '<span class="meta-tag" style="background:rgba(50,205,50,0.2);color:var(--green)">Active</span>'
        }</td>
        <td>${locked ? formatTime(row.locked_until - Math.floor(Date.now() / 1000)) : '—'}</td>
        <td><button class="btn-success" onclick="resetIPAttempts('${row.ip}')"><i class="fas fa-unlock"></i> Reset</button></td>`;
      tbody.appendChild(tr);
    });
  } catch (e) {
    toast('Failed to load locked IPs', true);
  }
}

async function resetIPAttempts(ip) {
  if (!confirm(`Reset login attempts for ${ip}?`)) return;
  try {
    const res = await fetch(`${AUTH_API}/api/admin/reset-attempts`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify({ ip })
    });
    const data = await res.json();
    if (data.success) {
      toast(`Reset: ${ip}`);
      loadLockedIPs();
    } else {
      toast(data.error || 'Failed', true);
    }
  } catch (e) {
    toast('Failed', true);
  }
}

async function resetAllAttempts() {
  if (!confirm('Reset ALL login attempt counters? This unlocks every IP.')) return;
  try {
    const res = await fetch(`${AUTH_API}/api/admin/reset-attempts`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify({ ip: 'all' })
    });
    const data = await res.json();
    if (data.success) {
      toast('All attempts reset');
      loadLockedIPs();
    } else {
      toast(data.error || 'Failed', true);
    }
  } catch (e) {
    toast('Failed', true);
  }
}

// ─── DOCUMENT UPLOAD ───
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
    const res = await fetch(`${ADMIN_API}/api/admin/upload`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${adminSessionToken}` },
      body: fd
    });
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');
    toast(data.message || 'Document uploaded successfully');
    e.target.reset();
    populateGradeDropdowns();
    loadStats();
    loadDocuments();
  } catch (e) {
    toast(e.message, true);
  } finally {
    btn.innerHTML = oldHtml;
    btn.disabled = false;
  }
}

// ─── DOCUMENTS LIST ───
async function loadDocuments() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/documents`, {
      method: 'GET',
      headers: adminHeaders()
    });
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    const list = document.getElementById('documentsList');
    if (!list) return;
    list.innerHTML = '';
    if (!data.documents?.length) {
      list.innerHTML = '<p class="section-desc" style="text-align:center">No documents uploaded yet.</p>';
      return;
    }
    data.documents.forEach(d => {
      const item = document.createElement('div');
      item.className = 'card-item';
      item.innerHTML = `
        <div class="card-content">
          <h4>${d.title || d.filename}</h4>
          <p><strong>Subject:</strong> ${d.subject || '—'} · <strong>Grade:</strong> ${d.grade || '—'} · <strong>Type:</strong> ${d.resource_type || d.doc_type || '—'}</p>
          <div class="card-meta">
            <span class="meta-tag">${d.topic || 'General'}</span>
            <span class="meta-tag">${(d.size_bytes / 1024).toFixed(1)} KB</span>
            <span class="meta-tag">${d.filename || ''}</span>
          </div>
        </div>
        <div class="card-actions">
          <button class="btn-icon danger" onclick="deleteDocument('${d.id}')"><i class="fas fa-trash"></i></button>
        </div>`;
      list.appendChild(item);
    });
  } catch (e) {
    toast('Failed to load documents', true);
  }
}

async function deleteDocument(id) {
  if (!confirm('Delete this document?')) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/documents/${id}`, {
      method: 'DELETE',
      headers: adminHeaders()
    });
    toast('Document deleted');
    loadDocuments();
    loadStats();
  } catch (e) {
    toast('Failed', true);
  }
}

// ─── FLASHCARDS ───
async function createFlashcard(e) {
  e.preventDefault();
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/flashcards`, {
      method: 'POST',
      headers: adminHeaders(),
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
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    toast('Flashcard created');
    e.target.reset();
    populateGradeDropdowns();
    loadFlashcards();
    loadStats();
  } catch (e) {
    toast(e.message, true);
  }
}

async function loadFlashcards() {
  const grade = document.getElementById('fcFilterGrade').value;
  const subject = document.getElementById('fcFilterSubject').value;
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/flashcards?grade=${grade}&subject=${subject}`, {
      method: 'GET',
      headers: adminHeaders()
    });
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    const list = document.getElementById('flashcardList');
    list.innerHTML = '';
    if (!data.flashcards?.length) {
      list.innerHTML = '<p class="section-desc" style="text-align:center">No flashcards found.</p>';
      return;
    }
    data.flashcards.forEach(c => {
      const item = document.createElement('div');
      item.className = 'card-item';
      item.innerHTML = `
        <div class="card-content">
          <h4>${c.front_text}</h4>
          <p><strong>A:</strong> ${c.back_text}</p>
          <div class="card-meta">
            <span class="meta-tag">${c.subject}</span>
            <span class="meta-tag">Grade ${c.grade}</span>
            <span class="meta-tag">${c.topic}</span>
            <span class="meta-tag">${c.generation_method}</span>
          </div>
        </div>
        <div class="card-actions">
          <button class="btn-icon danger" onclick="deleteFlashcard('${c.id}')"><i class="fas fa-trash"></i></button>
        </div>`;
      list.appendChild(item);
    });
  } catch (e) {
    toast('Failed to load', true);
  }
}

async function deleteFlashcard(id) {
  if (!confirm('Delete this flashcard?')) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/flashcards/${id}`, {
      method: 'DELETE',
      headers: adminHeaders()
    });
    toast('Deleted');
    loadFlashcards();
    loadStats();
  } catch (e) {
    toast('Failed', true);
  }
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
    points: parseInt(document.getElementById('qPoints').value),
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
  } else if (type === 'short_answer') {
    payload.correct_answer = document.getElementById('qShortAnswer').value;
  }
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/questions`, {
      method: 'POST',
      headers: adminHeaders(),
      body: JSON.stringify(payload)
    });
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    toast('Question created');
    e.target.reset();
    populateGradeDropdowns();
    loadQuestions();
    loadStats();
  } catch (e) {
    toast(e.message, true);
  }
}

async function loadQuestions() {
  const grade = document.getElementById('qFilterGrade').value;
  const subject = document.getElementById('qFilterSubject').value;
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/questions?grade=${grade}&subject=${subject}`, {
      method: 'GET',
      headers: adminHeaders()
    });
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    const list = document.getElementById('questionList');
    list.innerHTML = '';
    if (!data.questions?.length) {
      list.innerHTML = '<p class="section-desc" style="text-align:center">No questions found.</p>';
      return;
    }
    data.questions.forEach(q => {
      const item = document.createElement('div');
      item.className = 'card-item';
      item.innerHTML = `
        <div class="card-content">
          <h4>${q.question_text}</h4>
          <p><strong>Type:</strong> ${q.question_type} · <strong>Answer:</strong> ${q.correct_answer || 'See options'}</p>
          <div class="card-meta">
            <span class="meta-tag">${q.subject}</span>
            <span class="meta-tag">Grade ${q.grade}</span>
            <span class="meta-tag">${q.topic}</span>
            <span class="meta-tag">${q.difficulty}</span>
          </div>
        </div>
        <div class="card-actions">
          <button class="btn-icon danger" onclick="deleteQuestion('${q.id}')"><i class="fas fa-trash"></i></button>
        </div>`;
      list.appendChild(item);
    });
  } catch (e) {
    toast('Failed to load', true);
  }
}

async function deleteQuestion(id) {
  if (!confirm('Delete this question?')) return;
  try {
    await fetch(`${ADMIN_API}/api/admin/questions/${id}`, {
      method: 'DELETE',
      headers: adminHeaders()
    });
    toast('Deleted');
    loadQuestions();
    loadStats();
  } catch (e) {
    toast('Failed', true);
  }
}

// ─── AUDIT ───
async function loadAuditLog() {
  try {
    const res = await fetch(`${ADMIN_API}/api/admin/audit`, {
      method: 'GET',
      headers: adminHeaders()
    });
    if (res.status === 401 || res.status === 403) {
      sessionStorage.clear();
      showAdminLoginGate();
      return;
    }
    const data = await res.json();
    const tbody = document.getElementById('auditTableBody');
    tbody.innerHTML = '';
    (data.logs || []).forEach(log => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${new Date(log.created_at * 1000).toLocaleString()}</td>
        <td>${(log.admin_id || '').slice(0, 8)}...</td>
        <td><span class="meta-tag">${log.action}</span></td>
        <td>${log.target_type || '—'} ${log.target_id ? '(' + log.target_id.slice(0, 8) + '...)' : ''}</td>
        <td style="max-width:300px;overflow:hidden;text-overflow:ellipsis">${log.details || '—'}</td>`;
      tbody.appendChild(tr);
    });
  } catch (e) {
    toast('Failed to load audit log', true);
  }
}

// ─── UTILS ───
function toast(msg, isError = false) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.className = 'toast show' + (isError ? ' error' : '');
  setTimeout(() => t.classList.remove('show'), 3000);
}

function logout() {
  const token = sessionStorage.getItem("p2p_sessionToken");
  const email = sessionStorage.getItem("p2p_email");
  if (token) {
    fetch(`${AUTH_API}/api/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({ email, sessionToken: token })
    }).catch(() => {});
  }
  sessionStorage.clear();
  window.location.href = 'login.html';
}

function formatTime(s) {
  if (s < 0) s = 0;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}h ${m}m ${sec}s`;
  return `${m}m ${sec}s`;
}

function initBackground() {
  const c = document.getElementById('bgCanvas');
  if (!c) return;
  const x = c.getContext('2d');
  let w, h, m = { x: 0, y: 0 }, p = [];
  const syms = ['🛡️', '⚙️', '📊', '👥', '📚', '🔒'];
  const rs = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
  rs();
  addEventListener('resize', rs);
  addEventListener('mousemove', e => { m.x = e.clientX; m.y = e.clientY; });
  class P {
    constructor() {
      this.x = Math.random() * w;
      this.y = Math.random() * h;
      this.s = Math.random() * 20 + 15;
      this.vx = (Math.random() - 0.5) * 0.5;
      this.vy = (Math.random() - 0.5) * 0.5;
      this.sym = syms[Math.random() * syms.length | 0];
      this.o = Math.random() * 0.25 + 0.08;
    }
    u() {
      const dx = m.x - this.x, dy = m.y - this.y, d = Math.hypot(dx, dy);
      if (d < 140) { this.x -= dx * 0.02; this.y -= dy * 0.02; }
      this.x += this.vx;
      this.y += this.vy;
      if (this.x < 0) this.x = w;
      if (this.x > w) this.x = 0;
      if (this.y < 0) this.y = h;
      if (this.y > h) this.y = 0;
    }
    d() {
      x.save();
      x.globalAlpha = this.o;
      x.font = this.s + 'px Arial';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(this.sym, this.x, this.y);
      x.restore();
    }
  }
  for (let i = 0; i < 25; i++) p.push(new P());
  (function loop() {
    x.clearRect(0, 0, w, h);
    p.forEach(q => { q.u(); q.d(); });
    requestAnimationFrame(loop);
  })();
}
