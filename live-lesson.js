// ============================================================
// PEER-2-Peer PRO | Live Lesson Student Logic
// ============================================================

const TUTOR_WORKER_URL = "https://p2p-tutor-worker.buhle-1ce.workers.dev";
let refreshInterval = null;

// Modal Logic
function openModal(id) {
  document.getElementById(id).classList.add('active');
  const resultsArea = document.getElementById(id).querySelector('.results-area');
  if (resultsArea) {
    resultsArea.classList.remove('active');
    resultsArea.innerHTML = '';
  }
  stopAutoRefresh();
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
  stopAutoRefresh();
}

window.onclick = function(event) {
  if (event.target.classList.contains('modal-overlay')) {
    event.target.classList.remove('active');
    stopAutoRefresh();
  }
}

function stopAutoRefresh() {
  if (refreshInterval) {
    clearInterval(refreshInterval);
    refreshInterval = null;
  }
}

function startAutoRefresh(loaderId, resultsId, queryParams) {
  stopAutoRefresh();
  // Poll every 8 seconds to check if a scheduled class has gone live
  refreshInterval = setInterval(() => {
    performSearch(loaderId, resultsId, queryParams, true);
  }, 8000);
}

// ============================================================
// API CALLS
// ============================================================

async function searchPrivateClasses() {
  const code = document.getElementById('privateClassCode').value.trim().toUpperCase();
  if (!code) { alert("Please enter a class code."); return; }
  await performSearch('privateLoader', 'privateResults', `code=${code}`);
  startAutoRefresh('privateLoader', 'privateResults', `code=${code}`);
}

async function searchSchoolClasses() {
  const schoolCode = document.getElementById('schoolCode').value.trim().toUpperCase();
  const teacher = document.getElementById('teacherSurname').value.trim();
  if (!schoolCode) { alert("Please enter a school code."); return; }

  let query = `school_code=${schoolCode}`;
  if (teacher) query += `&teacher=${encodeURIComponent(teacher)}`;
  
  await performSearch('schoolLoader', 'schoolResults', query);
  startAutoRefresh('schoolLoader', 'schoolResults', query);
}

async function performSearch(loaderId, resultsId, queryParams, isRefresh = false) {
  const loader = document.getElementById(loaderId);
  const results = document.getElementById(resultsId);

  if (!isRefresh) {
    loader.style.display = 'block';
    results.classList.remove('active');
    results.innerHTML = '';
  }

  try {
    const res = await fetch(`${TUTOR_WORKER_URL}/api/classes/search?${queryParams}`);
    if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
    const data = await res.json();

    if (!isRefresh) loader.style.display = 'none';

    if (data.success && data.classes && data.classes.length > 0) {
      results.innerHTML = renderResults(data.classes);
      results.classList.add('active');
    } else {
      if (!isRefresh) {
        results.innerHTML = '<p style="text-align:center; color:var(--accent);">No classes found matching your criteria.</p>';
        results.classList.add('active');
      }
    }
  } catch (error) {
    if (!isRefresh) {
      loader.style.display = 'none';
      results.innerHTML = '<p style="text-align:center; color:red;">Connection error. Please try again.</p>';
      results.classList.add('active');
    }
    console.error("Search error:", error);
  }
}

// ============================================================
// RENDERING
// ============================================================

function renderResults(classes) {
  let html = '';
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
    const safeTitle = (c.title || 'Class').replace(/'/g, "\\'");
    
    let btnHtml = '';
    if (statusType === 'live') {
      // Pass status to joinClass for double-verification
      btnHtml = `<button class="join-btn" onclick="joinClass('${c.meeting_url}', '${safeTitle}', '${c.status}')">Join Class</button>`;
    } else if (statusType === 'upcoming') {
      // STRICT BLOCK: Disabled button ensures students CANNOT join until tutor starts
      btnHtml = `<button class="join-btn waiting" disabled>Waiting for Tutor to Start</button>`;
    } else {
      btnHtml = `<button class="join-btn" disabled>Completed</button>`;
    }

    html += `
      <div class="class-card ${cardClass}">
        <div class="class-info">
          <h4>${c.title || 'Class'}</h4>
          <p><i class="fas fa-user"></i> ${c.teacher || 'Tutor'} • <i class="fas fa-clock"></i> ${c.time}</p>
          <p><i class="fas fa-key"></i> Code: ${c.class_code}</p>
        </div>
        ${btnHtml}
      </div>
    `;
  });

  html += `</div>`;
  return html;
}

function joinClass(url, title, status) {
  // Double-verification: Even if someone hacks the DOM, this prevents joining
  if (status !== 'live') { 
    alert("This class has not started yet. Please wait for the tutor to begin the live session."); 
    return; 
  }
  if (!url) { 
    alert("Meeting link not available."); 
    return; 
  }
  window.open(url, '_blank');
}
