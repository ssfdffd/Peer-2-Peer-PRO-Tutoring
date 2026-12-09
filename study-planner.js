const API_BASE = "https://studyplanner.buhle-1ce.workers.dev";
const authHeaders = () => ({
  "X-Session-Email": sessionStorage.getItem("p2p_email") || "",
  "X-Session-Id": sessionStorage.getItem("p2p_sessionId") || ""
});

let currentMode = 'standard';
let timerInterval;
let timerSeconds = 0;
let activeBlockId = null;

document.addEventListener('DOMContentLoaded', async () => {
  initBackground();
  await checkProfile();
});

async function checkProfile() {
  // Try to fetch schedule; if profile is missing, show setup
  try {
    const res = await fetch(`${API_BASE}/api/planner/schedule?mode=standard`, { headers: authHeaders() });
    const data = await res.json();
    if (data.success && data.profile) {
      document.getElementById('setupSection').classList.add('hidden');
      document.getElementById('dashboardSection').classList.remove('hidden');
      renderSchedule(data.schedule);
      loadStats();
    } else {
      document.getElementById('setupSection').classList.remove('hidden');
      document.getElementById('dashboardSection').classList.add('hidden');
      addSubjectRow(); // Add one empty row by default
    }
  } catch (e) {
    document.getElementById('setupSection').classList.remove('hidden');
  }
}

// --- SETUP LOGIC ---
function addSubjectRow() {
  const div = document.createElement('div');
  div.className = 'input-row';
  div.innerHTML = `
    <input type="text" placeholder="Subject Name (e.g. Math)" class="sub-name">
    <input type="number" placeholder="Current %" class="sub-curr" min="0" max="100">
    <input type="number" placeholder="Target %" class="sub-targ" min="0" max="100">
    <select class="sub-diff">
      <option value="1">Easy</option>
      <option value="3">Medium</option>
      <option value="5">Hard</option>
    </select>
    <button class="btn-icon" onclick="this.parentElement.remove()"><i class="fas fa-trash"></i></button>
  `;
  document.getElementById('subjectsList').appendChild(div);
}

function addExamRow() {
  const div = document.createElement('div');
  div.className = 'input-row';
  // Note: In a real app, you'd populate the subject select dynamically
  div.innerHTML = `
    <input type="text" placeholder="Subject Name" class="exam-sub">
    <input type="date" class="exam-date">
    <button class="btn-icon" onclick="this.parentElement.remove()"><i class="fas fa-trash"></i></button>
  `;
  document.getElementById('examsList').appendChild(div);
}

async function saveSetup() {
  const learningStyle = document.getElementById('learningStyle').value;
  const times = Array.from(document.querySelectorAll('.checkbox-group input:checked')).map(cb => cb.value);
  const totalHours = document.getElementById('totalHours').value;

  const subjects = [];
  document.querySelectorAll('#subjectsList .input-row').forEach(row => {
    subjects.push({
      id: 'sub-' + Math.random().toString(36).substr(2, 9),
      name: row.querySelector('.sub-name').value,
      current_mark: parseFloat(row.querySelector('.sub-curr').value) || 0,
      target_mark: parseFloat(row.querySelector('.sub-targ').value) || 100,
      difficulty: parseInt(row.querySelector('.sub-diff').value)
    });
  });

  const exams = [];
  document.querySelectorAll('#examsList .input-row').forEach(row => {
    exams.push({
      id: 'exam-' + Math.random().toString(36).substr(2, 9),
      subject_id: subjects.find(s => s.name === row.querySelector('.exam-sub').value)?.id, // Simple matching
      date: row.querySelector('.exam-date').value
    });
  });

  const payload = { learning_style: learningStyle, preferred_times: times, total_hours: totalHours, subjects, exams };
  
  const btn = document.querySelector('#setupSection .btn-primary');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Generating...';
  
  try {
    await fetch(`${API_BASE}/api/planner/setup`, { method:'POST', headers:{...authHeaders(), 'Content-Type':'application/json'}, body: JSON.stringify(payload) });
    checkProfile(); // Reload to show dashboard
  } catch(e) { alert("Error saving setup"); btn.innerHTML = 'Generate My Plan'; }
}

// --- DASHBOARD LOGIC ---
function setMode(mode) {
  currentMode = mode;
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
  document.getElementById('statMode').textContent = mode.charAt(0).toUpperCase() + mode.slice(1);
  loadSchedule();
}

async function loadSchedule() {
  const res = await fetch(`${API_BASE}/api/planner/schedule?mode=${currentMode}`, { headers: authHeaders() });
  const data = await res.json();
  if (data.success) renderSchedule(data.schedule);
}

function renderSchedule(schedule) {
  const list = document.getElementById('scheduleList');
  list.innerHTML = '';
  if (!schedule.length) {
    list.innerHTML = '<p class="empty-msg">No blocks generated. Try adding exams or changing modes.</p>';
    return;
  }
  
  // Group by Day
  const grouped = schedule.reduce((acc, block) => {
    (acc[block.day] = acc[block.day] || []).push(block);
    return acc;
  }, {});

  for (const [day, blocks] of Object.entries(grouped)) {
    const dayHeader = document.createElement('div');
    dayHeader.className = 'day-header';
    dayHeader.innerHTML = `<h3>${day}</h3>`;
    list.appendChild(dayHeader);
    
    blocks.forEach(block => {
      const el = document.createElement('div');
      el.className = `schedule-block mode-${block.mode}`;
      el.innerHTML = `
        <div class="block-info">
          <h4>${block.subject_name}</h4>
          <p><i class="fas fa-clock"></i> ${block.time_slot} • ${block.duration} mins</p>
          <p class="method-text"><i class="fas fa-lightbulb"></i> ${block.study_method}</p>
        </div>
        <button class="btn-start" onclick="openTimer('${block.id}', '${block.subject_name}', '${block.study_method}', '${block.mode}')">
          <i class="fas fa-play"></i> Start
        </button>
      `;
      list.appendChild(el);
    });
  }
}

async function loadStats() {
  const res = await fetch(`${API_BASE}/api/planner/stats`, { headers: authHeaders() });
  const data = await res.json();
  if (data.success) {
    const mins = data.stats.total_mins || 0;
    document.getElementById('statTime').textContent = `${Math.floor(mins/60)}h ${mins%60}m`;
    document.getElementById('statSessions').textContent = data.stats.sessions || 0;
  }
}

// --- TIMER LOGIC ---
function openTimer(id, subject, method, mode) {
  activeBlockId = id;
  document.getElementById('timerSubject').textContent = subject;
  document.getElementById('timerMethod').textContent = method;
  document.getElementById('timerModal').classList.remove('hidden');
  timerSeconds = 0;
  updateTimerDisplay();
  document.getElementById('btnStartTimer').classList.remove('hidden');
  document.getElementById('btnStopTimer').classList.add('hidden');
}

function startTimerCount() {
  document.getElementById('btnStartTimer').classList.add('hidden');
  document.getElementById('btnStopTimer').classList.remove('hidden');
  timerInterval = setInterval(() => {
    timerSeconds++;
    updateTimerDisplay();
  }, 1000);
}

function stopTimerCount() {
  clearInterval(timerInterval);
  // Log to backend
  fetch(`${API_BASE}/api/planner/log`, {
    method: 'POST',
    headers: {...authHeaders(), 'Content-Type':'application/json'},
    body: JSON.stringify({ subject_id: activeBlockId, duration: Math.floor(timerSeconds/60), mode: currentMode })
  }).then(() => {
    document.getElementById('timerModal').classList.add('hidden');
    loadStats();
    alert("Session Logged! Great job.");
  });
}

function updateTimerDisplay() {
  const m = Math.floor(timerSeconds / 60).toString().padStart(2, '0');
  const s = (timerSeconds % 60).toString().padStart(2, '0');
  document.getElementById('timerDisplay').textContent = `${m}:${s}`;
}

// Attach timer buttons
document.getElementById('btnStartTimer').addEventListener('click', startTimerCount);
document.getElementById('btnStopTimer').addEventListener('click', stopTimerCount);

// --- BACKGROUND ANIMATION (Same as other pages) ---
function initBackground(){
  const c=document.getElementById('bgCanvas'),x=c.getContext('2d');let w,h,m={x:0,y:0},p=[];
  const syms=["📚","✏️","🎓","📐","📅","⏳"];
  const rs=()=>{w=c.width=innerWidth;h=c.height=innerHeight};rs();addEventListener("resize",rs);addEventListener("mousemove",e=>{m.x=e.clientX;m.y=e.clientY});
  class P{constructor(){this.x=Math.random()*w;this.y=Math.random()*h;this.s=Math.random()*20+15;this.vx=(Math.random()-.5)*.5;this.vy=(Math.random()-.5)*.5;this.sym=syms[Math.random()*syms.length|0];this.o=Math.random()*.25+.08}u(){const dx=m.x-this.x,dy=m.y-this.y,d=Math.hypot(dx,dy);if(d<140){this.x-=dx*.02;this.y-=dy*.02}this.x+=this.vx;this.y+=this.vy;if(this.x<0)this.x=w;if(this.x>w)this.x=0;if(this.y<0)this.y=h;if(this.y>h)this.y=0}d(){x.save();x.globalAlpha=this.o;x.font=this.s+"px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(this.sym,this.x,this.y);x.restore()}}
  for(let i=0;i<30;i++)p.push(new P());
  (function loop(){x.clearRect(0,0,w,h);p.forEach(q=>{q.u();q.d()});requestAnimationFrame(loop)})();
}
