// ============================================================
// PEER-2-Peer PRO | Live Lesson Student Logic
// ============================================================

// UPDATE THIS URL TO YOUR TUTOR WORKER
const TUTOR_WORKER_URL = "https://p2p-tutor-worker.buhle-1ce.workers.dev"; 

document.addEventListener('DOMContentLoaded', () => {
    // Optional: Auto-check if student has a class starting soon
    // checkUpcomingClasses(); 
});

// Modal Logic
function openModal(id) {
  document.getElementById(id).classList.add('active');
  document.getElementById(id).querySelector('.results-area').classList.remove('active');
  document.getElementById(id).querySelector('.results-area').innerHTML = '';
}

function closeModal(id) {
  document.getElementById(id).classList.remove('active');
}

window.onclick = function(event) {
  if (event.target.classList.contains('modal-overlay')) {
    event.target.classList.remove('active');
  }
}

// ============================================================
// API CALLS
// ============================================================

async function searchPrivateClasses() {
  const code = document.getElementById('privateClassCode').value.trim().toUpperCase();
  if (!code) { alert("Please enter a class code."); return; }

  await performSearch('privateLoader', 'privateResults', `code=${code}`);
}

async function searchSchoolClasses() {
  const schoolCode = document.getElementById('schoolCode').value.trim().toUpperCase();
  const teacher = document.getElementById('teacherSurname').value.trim();
  
  if (!schoolCode) { alert("Please enter a school code."); return; }

  let query = `school_code=${schoolCode}`;
  if (teacher) query += `&teacher=${encodeURIComponent(teacher)}`;

  await performSearch('schoolLoader', 'schoolResults', query);
}

async function performSearch(loaderId, resultsId, queryParams) {
  const loader = document.getElementById(loaderId);
  const results = document.getElementById(resultsId);
  
  loader.style.display = 'block';
  results.classList.remove('active');
  results.innerHTML = '';

  try {
    const res = await fetch(`${TUTOR_WORKER_URL}/api/classes/search?${queryParams}`);
    const data = await res.json();

    loader.style.display = 'none';

    if (data.success && data.classes && data.classes.length > 0) {
      results.innerHTML = renderResults(data.classes);
      results.classList.add('active');
    } else {
      results.innerHTML = '<p style="text-align:center; color:var(--accent);">No classes found matching your criteria.</p>';
      results.classList.add('active');
    }
  } catch (error) {
    loader.style.display = 'none';
    results.innerHTML = '<p style="text-align:center; color:red;">Connection error. Please try again.</p>';
    results.classList.add('active');
    console.error(error);
  }
}

// ============================================================
// RENDERING
// ============================================================

function renderResults(classes) {
  let html = '';
  
  // Group by status
  const live = classes.filter(c => c.status === 'live');
  const scheduled = classes.filter(c => c.status === 'scheduled');
  const completed = classes.filter(c => c.status === 'completed');

  if (live.length) html += createCategory('Live Now 🔴', live, true);
  if (scheduled.length) html += createCategory('Upcoming 📅', scheduled, false);
  if (completed.length) html += createCategory('Completed 📼', completed, false);
  
  return html;
}

function createCategory(title, classes, isLive) {
  let html = `<div class="class-category"><h3>${title}</h3>`;
  
  classes.forEach(c => {
    const btnText = isLive ? 'Join Class' : 'View Details';
    const cardClass = isLive ? 'live-card' : '';
    const disabled = !isLive ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : '';
    
    // If live, we pass the meeting URL to the join function
    const onclick = isLive ? `onclick="joinClass('${c.meeting_url}', '${c.title}')"` : '';

    html += `
      <div class="class-card ${cardClass}">
        <div class="class-info">
          <h4>${c.title}</h4>
          <p><i class="fas fa-user"></i> ${c.teacher} • <i class="fas fa-clock"></i> ${c.time}</p>
          <p><i class="fas fa-key"></i> Code: ${c.class_code}</p>
        </div>
        <button class="join-btn" ${onclick} ${disabled}>${btnText}</button>
      </div>
    `;
  });
  
  html += `</div>`;
  return html;
}

function joinClass(url, title) {
  if (!url) { alert("Meeting link not available yet."); return; }
  
  // Record attendance (optional, if you have the endpoint)
  // recordAttendance(title, "Tutor");
  
  // Open Jitsi in new tab
  window.open(url, '_blank');
}

// Attendance logic (from your original code)
let attendanceRecorded = false;
async function recordAttendance(topic, tutor) {
    if (attendanceRecorded) return;
    // Note: You would need to implement this endpoint in your worker if you want to track attendance
    /*
    await fetch('/api/record-attendance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, tutor, student: localStorage.getItem('userName') })
    });
    */
    attendanceRecorded = true;
}
