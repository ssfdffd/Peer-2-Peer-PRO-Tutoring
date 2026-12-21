// ============================================================
// PEER-2-Peer PRO | Live Lesson Student Logic
// ============================================================

// URL of the student (live lessons) worker
const LIVE_WORKER_URL = "https://p2p-live-lessons-worker.buhle-1ce.workers.dev";
const REFRESH_MS = 10000; // how often open results check whether the tutor is live

// Open searches, keyed by results element id
const activeSearches = {};

// Modal Logic
function openModal(id) {
  document.getElementById(id).classList.add('active');
  document.getElementById(id).querySelector('.results-area').classList.remove('active');
  document.getElementById(id).querySelector('.results-area').innerHTML = '';
}

function closeModal(id) {
  const modal = document.getElementById(id);
  modal.classList.remove('active');
  delete activeSearches[modal.querySelector('.results-area').id];
}

window.onclick = function(event) {
  if (event.target.classList.contains('modal-overlay')) {
    closeModal(event.target.id);
  }
}

// ============================================================
// API CALLS
// ============================================================

async function searchPrivateClasses() {
  const code = document.getElementById('privateClassCode').value.trim().toUpperCase();
  if (!code) { alert("Please enter a class code."); return; }

  await performSearch('privateLoader', 'privateResults', `code=${encodeURIComponent(code)}`);
}

async function searchSchoolClasses() {
  const schoolCode = document.getElementById('schoolCode').value.trim().toUpperCase();
  const teacher = document.getElementById('teacherSurname').value.trim();

  if (!schoolCode) { alert("Please enter a school code."); return; }

  let query = `school_code=${encodeURIComponent(schoolCode)}`;
  if (teacher) query += `&teacher=${encodeURIComponent(teacher)}`;

  await performSearch('schoolLoader', 'schoolResults', query);
}

async function performSearch(loaderId, resultsId, queryParams) {
  const loader = document.getElementById(loaderId);
  const results = document.getElementById(resultsId);

  activeSearches[resultsId] = queryParams;
  loader.style.display = 'block';
  results.classList.remove('active');
  results.innerHTML = '';

  await loadResults(resultsId, false);
  loader.style.display = 'none';
}

async function loadResults(resultsId, isRefresh) {
  const query = activeSearches[resultsId];
  if (!query) return;

  const results = document.getElementById(resultsId);
  let html;

  try {
    const res = await fetch(`${LIVE_WORKER_URL}/api/classes/search?${query}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok || !data.success) throw new Error(data.error || 'Request failed');

    html = data.classes.length
      ? renderResults(data.classes)
      : '<p style="text-align:center; color:var(--accent);">No classes found matching your criteria.</p>';
  } catch (error) {
    console.error(error);
    if (isRefresh) return; // keep what is on screen and try again shortly
    html = '<p style="text-align:center; color:red;">Connection error. Please try again.</p>';
  }

  // Ignore replies for a search that was closed or replaced
  if (activeSearches[resultsId] !== query) return;

  results.innerHTML = html;
  results.classList.add('active');
}

setInterval(() => {
  Object.keys(activeSearches).forEach(id => loadResults(id, true));
}, REFRESH_MS);

// ============================================================
// RENDERING
// ============================================================

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

function renderResults(classes) {
  let html = '';

  // Group by status
  const live = classes.filter(c => c.status === 'live');
  const scheduled = classes.filter(c => c.status === 'scheduled');
  const completed = classes.filter(c => c.status === 'completed');

  if (live.length) html += createCategory('Live Now 🔴', live, 'live');
  if (scheduled.length) html += createCategory('Upcoming 📅', scheduled, 'upcoming');
  if (completed.length) html += createCategory('Completed 📼', completed, 'completed');

  return html;
}

function createCategory(title, classes, statusType) {
  let html = `<div class="class-category"><h3>${title}</h3>`;

  classes.forEach(c => {
    const cardClass = statusType === 'live' ? 'live-card' : (statusType === 'upcoming' ? 'upcoming' : 'recorded');

    let btnHtml = '';
    if (statusType === 'live' && c.meeting_url) {
      btnHtml = `<button class="join-btn" data-url="${escapeHtml(c.meeting_url)}">Join Class</button>`;
    } else if (statusType === 'upcoming') {
      btnHtml = `<button class="join-btn waiting" disabled>Waiting for Tutor</button>`;
    } else {
      btnHtml = `<button class="join-btn" disabled>Completed</button>`;
    }

    const time = new Date(c.scheduled_at).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short' });

    html += `
      <div class="class-card ${cardClass}">
        <div class="class-info">
          <h4>${escapeHtml(c.title)}</h4>
          <p><i class="fas fa-user"></i> ${escapeHtml(c.teacher)} • <i class="fas fa-clock"></i> ${escapeHtml(time)}</p>
          <p><i class="fas fa-key"></i> Code: ${escapeHtml(c.class_code)}</p>
        </div>
        ${btnHtml}
      </div>
    `;
  });

  html += `</div>`;
  return html;
}

// Join buttons are re-drawn on every refresh, so listen on the document
document.addEventListener('click', event => {
  const button = event.target.closest('.join-btn[data-url]');
  if (button) window.open(button.dataset.url, '_blank', 'noopener');
});
