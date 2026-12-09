const API_BASE = "https://timetable.buhle-1ce.workers.dev";
const authHeaders = () => ({
  "X-Session-Email": sessionStorage.getItem("p2p_email") || "",
  "X-Session-Id": sessionStorage.getItem("p2p_sessionId") || "",
  "Content-Type": "application/json"
});

let currentUser = null;
let mySchedule = [];
let allClasses = [];
let currentView = 'week';
const DAYS = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const HOURS = Array.from({length:16}, (_,i) => i+6); // 06:00 to 22:00

document.addEventListener('DOMContentLoaded', async () => {
  initBackground();
  await initUser();
  populateGradeDropdowns();
  await loadMySchedule();
  await loadAvailable();
  setupEventListeners();
});

async function initUser(){
  const email = sessionStorage.getItem("p2p_email");
  const role = sessionStorage.getItem("p2p_role");
  const name = sessionStorage.getItem("p2p_name");
  currentUser = { email, role, name };
  
  const roleBadge = document.getElementById('userRole');
  roleBadge.textContent = role ? role.toUpperCase() : 'USER';
  roleBadge.className = `role-badge role-${role}`;
  
  // Show add button only for teachers/schools
  if(role === 'tutor' || role === 'school' || role === 'admin'){
    document.getElementById('btnAddClass').classList.remove('hidden');
    document.getElementById('headerSubtitle').textContent = `Manage your classes, ${name}`;
    document.getElementById('availableSection').classList.add('hidden');
  } else {
    document.getElementById('headerSubtitle').textContent = `Welcome, ${name}! Enroll in classes below.`;
  }
}

function populateGradeDropdowns(){
  const selects = ['fGrade','gradeFilter','availGrade'];
  selects.forEach(id => {
    const sel = document.getElementById(id);
    if(!sel) return;
    for(let i=1;i<=12;i++){
      const opt = document.createElement('option');
      opt.value = i; opt.textContent = `Grade ${i}`;
      sel.appendChild(opt);
    }
  });
}

function setupEventListeners(){
  // View tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      switchView(btn.dataset.view);
    });
  });
  
  // Filters
  document.getElementById('gradeFilter').addEventListener('change', renderWeekView);
  document.getElementById('dayFilter').addEventListener('change', renderWeekView);
  
  // Add class button
  document.getElementById('btnAddClass').addEventListener('click', () => openModal());
  
  // Conflict check on time change
  ['fDay','fStart','fEnd'].forEach(id => {
    document.getElementById(id).addEventListener('change', checkFormConflicts);
  });
}

async function loadMySchedule(){
  if(currentUser.role !== 'student') {
    // Teachers see their own created classes
    const res = await fetch(`${API_BASE}/api/timetable/classes`, { headers: authHeaders() });
    const data = await res.json();
    if(data.success) {
      allClasses = data.classes.filter(c => c.creator_id === (await getUserId()));
      renderWeekView();
      renderListView();
    }
    return;
  }
  
  const res = await fetch(`${API_BASE}/api/timetable/my-schedule`, { headers: authHeaders() });
  const data = await res.json();
  if(data.success){
    mySchedule = data.classes || [];
    allClasses = mySchedule;
    renderWeekView();
    renderListView();
  }
}

async function getUserId(){
  // Fetch user_id from a lightweight endpoint or cache it
  const res = await fetch(`${API_BASE}/api/timetable/classes`, { headers: authHeaders() });
  const data = await res.json();
  // We'll use the creator_id from any of their classes
  if(data.classes && data.classes.length) return data.classes[0].creator_id;
  return null;
}

async function loadAvailable(){
  if(currentUser.role === 'tutor' || currentUser.role === 'school') return;
  
  const grade = document.getElementById('availGrade').value;
  const subject = document.getElementById('availSubject').value;
  
  let url = `${API_BASE}/api/timetable/classes?`;
  if(grade) url += `grade=${grade}&`;
  if(subject) url += `subject=${encodeURIComponent(subject)}&`;
  
  const res = await fetch(url, { headers: authHeaders() });
  const data = await res.json();
  if(data.success) renderAvailableList(data.classes);
}

function renderAvailableList(classes){
  const list = document.getElementById('availableList');
  if(!classes.length){
    list.innerHTML = '<p class="empty-msg">No classes available. Try adjusting filters.</p>';
    return;
  }
  list.innerHTML = classes.map(c => `
    <div class="class-card" style="border-left-color:${c.color}">
      <div class="class-info">
        <h4>${c.subject} <span class="grade-tag">Grade ${c.grade}</span></h4>
        <p><i class="fas fa-user"></i> ${c.teacher_name}</p>
        <p><i class="fas fa-clock"></i> ${c.day_of_week} • ${c.start_time} - ${c.end_time}</p>
        <p><i class="fas fa-users"></i> ${c.enrolled_count || 0}/${c.max_students} students</p>
        ${c.topic ? `<p><i class="fas fa-bookmark"></i> ${c.topic}</p>` : ''}
        ${c.location ? `<p><i class="fas fa-map-marker-alt"></i> ${c.location}</p>` : ''}
      </div>
      <button class="btn-enroll" onclick="enrollClass('${c.id}')">
        <i class="fas fa-plus"></i> Enroll
      </button>
    </div>
  `).join('');
}

function renderWeekView(){
  const container = document.getElementById('daysContainer');
  const timeCol = document.querySelector('.time-column');
  const gradeFilter = document.getElementById('gradeFilter').value;
  const dayFilter = document.getElementById('dayFilter').value;
  
  let classes = allClasses;
  if(gradeFilter) classes = classes.filter(c => c.grade == gradeFilter);
  if(dayFilter) classes = classes.filter(c => c.day_of_week === dayFilter);
  
  // Build time column
  timeCol.innerHTML = '<div class="grid-header"></div>' + 
    HOURS.map(h => `<div class="time-slot" style="height:60px">${String(h).padStart(2,'0')}:00</div>`).join('');
  
  // Build day columns
  const daysToShow = dayFilter ? [dayFilter] : DAYS;
  container.innerHTML = daysToShow.map(day => {
    const dayClasses = classes.filter(c => c.day_of_week === day);
    return `
      <div class="day-column" data-day="${day}">
        <div class="grid-header">${day.slice(0,3)}</div>
        <div class="day-slots">
          ${HOURS.map(h => `<div class="slot" data-day="${day}" data-hour="${h}" onclick="onSlotClick('${day}','${String(h).padStart(2,'0')}:00')"></div>`).join('')}
          ${dayClasses.map(c => renderClassBlock(c)).join('')}
        </div>
      </div>
    `;
  }).join('');
}

function renderClassBlock(c){
  const startMin = timeToMin(c.start_time);
  const endMin = timeToMin(c.end_time);
  const duration = endMin - startMin;
  const top = ((startMin - 360) / 60) * 60; // 360 = 6:00 AM in minutes
  const height = (duration / 60) * 60;
  
  const isOwner = currentUser.role !== 'student' && c.creator_id;
  const isEnrolled = currentUser.role === 'student';
  
  return `
    <div class="class-block" 
         style="top:${top}px; height:${height}px; background:${c.color}20; border-left:4px solid ${c.color}"
         onclick="onClassClick('${c.id}')">
      <div class="block-content">
        <strong>${c.subject}</strong>
        <span class="block-time">${c.start_time}-${c.end_time}</span>
        <span class="block-teacher">${c.teacher_name}</span>
        ${c.topic ? `<span class="block-topic">${c.topic}</span>` : ''}
      </div>
      ${isOwner ? `<button class="block-edit" onclick="event.stopPropagation();editClass('${c.id}')"><i class="fas fa-edit"></i></button>` : ''}
      ${isEnrolled ? `<button class="block-unenroll" onclick="event.stopPropagation();unenrollClass('${c.id}')"><i class="fas fa-times"></i></button>` : ''}
    </div>
  `;
}

function renderListView(){
  const container = document.getElementById('listContainer');
  const byDay = {};
  allClasses.forEach(c => { (byDay[c.day_of_week] = byDay[c.day_of_week] || []).push(c); });
  
  container.innerHTML = DAYS.filter(d => byDay[d]).map(day => `
    <div class="day-section">
      <h3>${day}</h3>
      <div class="day-classes">
        ${byDay[day].sort((a,b) => timeToMin(a.start_time) - timeToMin(b.start_time)).map(c => `
          <div class="list-class-card" style="border-left-color:${c.color}">
            <div class="list-class-info">
              <h4>${c.subject} <span class="grade-tag">Grade ${c.grade}</span></h4>
              <p><i class="fas fa-clock"></i> ${c.start_time} - ${c.end_time}</p>
              <p><i class="fas fa-user"></i> ${c.teacher_name}</p>
              ${c.location ? `<p><i class="fas fa-map-marker-alt"></i> ${c.location}</p>` : ''}
            </div>
            <div class="list-class-actions">
              ${currentUser.role !== 'student' ? `<button class="btn-icon" onclick="editClass('${c.id}')"><i class="fas fa-edit"></i></button>` : ''}
              ${currentUser.role === 'student' ? `<button class="btn-icon" onclick="unenrollClass('${c.id}')"><i class="fas fa-times"></i></button>` : ''}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('') || '<p class="empty-msg">No classes scheduled yet.</p>';
}

function switchView(view){
  currentView = view;
  document.querySelectorAll('.view-section').forEach(s => s.classList.add('hidden'));
  document.getElementById(view+'View').classList.remove('hidden');
  if(view === 'week') renderWeekView();
  else if(view === 'list') renderListView();
}

// --- MODAL & FORM ---

function openModal(classData = null){
  document.getElementById('classModal').classList.remove('hidden');
  document.getElementById('conflictWarning').classList.add('hidden');
  
  if(classData){
    document.getElementById('modalTitle').textContent = 'Edit Class';
    document.getElementById('classId').value = classData.id;
    document.getElementById('fSubject').value = classData.subject;
    document.getElementById('fGrade').value = classData.grade;
    document.getElementById('fTeacher').value = classData.teacher_name;
    document.getElementById('fTopic').value = classData.topic || '';
    document.getElementById('fDay').value = classData.day_of_week;
    document.getElementById('fStart').value = classData.start_time;
    document.getElementById('fEnd').value = classData.end_time;
    document.getElementById('fLocation').value = classData.location || '';
    document.getElementById('fType').value = classData.class_type || 'live';
    document.getElementById('fColor').value = classData.color || '#32cd32';
    document.getElementById('fMax').value = classData.max_students || 30;
  } else {
    document.getElementById('modalTitle').textContent = 'Add New Class';
    document.getElementById('classForm').reset();
    document.getElementById('classId').value = '';
    document.getElementById('fColor').value = '#32cd32';
  }
}

function closeModal(){
  document.getElementById('classModal').classList.add('hidden');
}

async function checkFormConflicts(){
  const day = document.getElementById('fDay').value;
  const start = document.getElementById('fStart').value;
  const end = document.getElementById('fEnd').value;
  const classId = document.getElementById('classId').value;
  
  if(!day || !start || !end) return;
  
  const testClass = { day_of_week: day, start_time: start, end_time: end, id: classId };
  
  // Check against own classes
  const res = await fetch(`${API_BASE}/api/timetable/check-conflicts`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ class_id: classId || 'temp', day_of_week: day, start_time: start, end_time: end })
  });
  
  // For simplicity, check locally
  const conflicts = allClasses.filter(c => 
    c.day_of_week === day &&
    timeToMin(c.start_time) < timeToMin(end) &&
    timeToMin(start) < timeToMin(c.end_time) &&
    c.id !== classId
  );
  
  const warning = document.getElementById('conflictWarning');
  if(conflicts.length > 0){
    document.getElementById('conflictText').textContent = 
      `Conflicts with: ${conflicts.map(c => `${c.subject} (${c.start_time}-${c.end_time})`).join(', ')}`;
    warning.classList.remove('hidden');
  } else {
    warning.classList.add('hidden');
  }
}

async function saveClass(e){
  e.preventDefault();
  const id = document.getElementById('classId').value;
  const data = {
    subject: document.getElementById('fSubject').value,
    grade: parseInt(document.getElementById('fGrade').value),
    teacher_name: document.getElementById('fTeacher').value,
    topic: document.getElementById('fTopic').value,
    day_of_week: document.getElementById('fDay').value,
    start_time: document.getElementById('fStart').value,
    end_time: document.getElementById('fEnd').value,
    location: document.getElementById('fLocation').value,
    class_type: document.getElementById('fType').value,
    color: document.getElementById('fColor').value,
    max_students: parseInt(document.getElementById('fMax').value)
  };
  
  try{
    const url = id ? `${API_BASE}/api/timetable/classes/${id}` : `${API_BASE}/api/timetable/classes`;
    const method = id ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: authHeaders(), body: JSON.stringify(data) });
    const result = await res.json();
    
    if(!res.ok){
      if(result.conflicts){
        document.getElementById('conflictText').textContent = result.error;
        document.getElementById('conflictWarning').classList.remove('hidden');
      } else {
        alert(result.error || 'Failed to save');
      }
      return;
    }
    
    closeModal();
    await loadMySchedule();
    alert(id ? 'Class updated!' : 'Class created!');
  }catch(err){
    alert('Error: ' + err.message);
  }
}

async function editClass(id){
  const cls = allClasses.find(c => c.id === id);
  if(cls) openModal(cls);
}

async function enrollClass(classId){
  try{
    const res = await fetch(`${API_BASE}/api/timetable/enroll`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ class_id: classId })
    });
    const result = await res.json();
    
    if(!res.ok){
      if(result.conflicts){
        document.getElementById('conflictMessage').textContent = result.error;
        document.getElementById('conflictModal').classList.remove('hidden');
      } else {
        alert(result.error || 'Enrollment failed');
      }
      return;
    }
    
    alert('Enrolled successfully!');
    await loadMySchedule();
    await loadAvailable();
  }catch(err){
    alert('Error: ' + err.message);
  }
}

async function unenrollClass(classId){
  if(!confirm('Unenroll from this class?')) return;
  try{
    await fetch(`${API_BASE}/api/timetable/enroll/${classId}`, {
      method: 'DELETE',
      headers: authHeaders()
    });
    await loadMySchedule();
    await loadAvailable();
  }catch(err){
    alert('Error: ' + err.message);
  }
}

function onClassClick(id){
  const cls = allClasses.find(c => c.id === id);
  if(!cls) return;
  
  if(currentUser.role === 'student'){
    if(confirm(`View details for ${cls.subject}?\n\nTeacher: ${cls.teacher_name}\nTime: ${cls.day_of_week} ${cls.start_time}-${cls.end_time}\n${cls.location ? 'Location: '+cls.location : ''}`)){
      // Could open a detail modal here
    }
  } else {
    editClass(id);
  }
}

function onSlotClick(day, time){
  if(currentUser.role === 'student') return;
  openModal({ day_of_week: day, start_time: time });
}

// --- UTILS ---
function timeToMin(t){ const [h,m] = t.split(':').map(Number); return h*60+m; }

// --- BACKGROUND (same as other pages) ---
function initBackground(){
  const c=document.getElementById('bgCanvas'),x=c.getContext('2d');let w,h,m={x:0,y:0},p=[];
  const syms=["📅","⏰","📚","✏️","🎓","📐"];
  const rs=()=>{w=c.width=innerWidth;h=c.height=innerHeight};rs();addEventListener("resize",rs);addEventListener("mousemove",e=>{m.x=e.clientX;m.y=e.clientY});
  class P{constructor(){this.x=Math.random()*w;this.y=Math.random()*h;this.s=Math.random()*20+15;this.vx=(Math.random()-.5)*.5;this.vy=(Math.random()-.5)*.5;this.sym=syms[Math.random()*syms.length|0];this.o=Math.random()*.25+.08}u(){const dx=m.x-this.x,dy=m.y-this.y,d=Math.hypot(dx,dy);if(d<140){this.x-=dx*.02;this.y-=dy*.02}this.x+=this.vx;this.y+=this.vy;if(this.x<0)this.x=w;if(this.x>w)this.x=0;if(this.y<0)this.y=h;if(this.y>h)this.y=0}d(){x.save();x.globalAlpha=this.o;x.font=this.s+"px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(this.sym,this.x,this.y);x.restore()}}
  for(let i=0;i<30;i++)p.push(new P());
  (function loop(){x.clearRect(0,0,w,h);p.forEach(q=>{q.u();q.d()});requestAnimationFrame(loop)})();
}
