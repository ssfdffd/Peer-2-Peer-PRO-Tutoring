// ============================================================
// PEER-2-Peer PRO | Live Lesson Student Logic
// ============================================================

const TUTOR_WORKER_URL = "https://p2p-tutor-worker.buhle-1ce.workers.dev";
let refreshInterval = null;
let activeStudentJitsi = null; // Holds the Jitsi instance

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
      btnHtml = `<button class="join-btn" onclick="joinClass('${c.meeting_url}', '${safeTitle}', '${c.status}')">Join Class</button>`;
    } else if (statusType === 'upcoming') {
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

// ============================================================
// INLINE CLASSROOM LOGIC (Replaces window.open)
// ============================================================

function joinClass(url, title, status) {
  // Double-verification: Prevent joining if not live
  if (status !== 'live') { 
    alert("This class has not started yet. Please wait for the tutor to begin the live session."); 
    return; 
  }
  if (!url) { 
    alert("Meeting link not available."); 
    return; 
  }

  const modal = document.getElementById('studentClassroomModal');
  const titleEl = document.getElementById('studentClassroomTitle');
  const container = document.getElementById('studentJitsiContainer');
  
  if (titleEl) titleEl.textContent = title || 'Live Class';
  if (modal) modal.classList.remove('hidden');

  // Clean up any previous Jitsi instance
  if (activeStudentJitsi) {
    activeStudentJitsi.dispose();
    activeStudentJitsi = null;
  }
  if (container) container.innerHTML = "";

  // Load Jitsi External API dynamically
  const loadJitsiScript = () => {
    return new Promise((resolve, reject) => {
      if (window.JitsiMeetExternalAPI) {
        resolve();
        return;
      }
      const script = document.createElement("script");
      script.src = "https://meet.jit.si/external_api.js";
      script.onload = resolve;
      script.onerror = () => reject(new Error("Could not load Jitsi Meet."));
      document.head.appendChild(script);
    });
  };

  loadJitsiScript().then(() => {
    const roomName = new URL(url).pathname.replace(/^\/+/, "");
    
    activeStudentJitsi = new JitsiMeetExternalAPI("meet.jit.si", {
      roomName: roomName,
      parentNode: container,
      width: "100%",
      height: "100%",
      configOverwrite: { 
        prejoinPageEnabled: true,
        startWithAudioMuted: true,   // Best practice for students
        startWithVideoMuted: true     // Best practice for students
      },
      interfaceConfigOverwrite: { 
        MOBILE_APP_PROMO: false,
        TOOLBAR_BUTTONS: [
          'microphone', 'camera', 'closedcaptions', 'desktop', 'fullscreen', 
          'fodeviceselection', 'hangup', 'chat', 'raisehand', 'videoquality', 
          'filmstrip', 'tileview', 'download', 'help'
        ]
      }
    });

    // When student leaves the Jitsi call, close the modal
    activeStudentJitsi.addListener("videoConferenceLeft", () => {
      closeStudentClassroom();
    });
  }).catch(err => {
    console.error("Jitsi load error:", err);
    alert("Failed to load the virtual classroom. Please check your internet connection.");
    closeStudentClassroom();
  });
}

function closeStudentClassroom() {
  // Dispose of Jitsi to free up camera/mic
  if (activeStudentJitsi) {
    activeStudentJitsi.dispose();
    activeStudentJitsi = null;
  }
  
  const container = document.getElementById('studentJitsiContainer');
  if (container) container.innerHTML = "";
  
  const modal = document.getElementById('studentClassroomModal');
  if (modal) modal.classList.add('hidden');
}
