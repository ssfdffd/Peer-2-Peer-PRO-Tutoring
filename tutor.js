// ============================================================
// PEER-2-Peer PRO | Tutor Portal Frontend (FINAL)
// ============================================================

const API_BASE = "https://p2p-tutor-worker.buhle-1ce.workers.dev"; // UPDATE THIS
const authHeaders = () => ({
  "X-Session-Email": sessionStorage.getItem("p2p_email") || "",
  "X-Session-Id": sessionStorage.getItem("p2p_sessionId") || ""
});

let currentUser = null;

document.addEventListener('DOMContentLoaded', async () => {
  initBackground();
  await checkOnboardingStatus();
});

// 1. CHECK ONBOARDING STATUS
async function checkOnboardingStatus() {
  try {
    const res = await fetch(`${API_BASE}/api/tutor/profile`, { headers: authHeaders() });
    const data = await res.json();
    
    if (data.success && data.profile && data.profile.onboarding_complete === 1) {
      // Profile exists, skip onboarding
      document.getElementById('onboardingOverlay').classList.add('hidden');
      document.getElementById('mainDashboard').classList.remove('hidden');
      currentUser = data.profile;
      updateNavProfile();
      loadDashboardData();
    } else {
      // No profile, show onboarding
      document.getElementById('onboardingOverlay').classList.remove('hidden');
      document.getElementById('mainDashboard').classList.add('hidden');
    }
  } catch (e) {
    console.error("Profile check failed", e);
    document.getElementById('onboardingOverlay').classList.remove('hidden');
  }
}

function updateNavProfile() {
  const name = sessionStorage.getItem("p2p_name") || "Tutor";
  document.getElementById('navName').textContent = name;
  document.getElementById('navAvatar').textContent = name.charAt(0).toUpperCase();
  if (currentUser && currentUser.profile_image_url) {
    document.getElementById('navAvatar').innerHTML = `<img src="${currentUser.profile_image_url}" alt="Profile">`;
  }
}

// 2. ONBOARDING LOGIC
function previewImage(event) {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = function(e) {
      document.getElementById('imgPreview').src = e.target.result;
      document.getElementById('imgPreview').classList.remove('hidden');
      document.getElementById('imgIcon').classList.add('hidden');
    }
    reader.readAsDataURL(file);
  }
}

async function completeOnboarding(e) {
  e.preventDefault();
  const btn = e.target.querySelector('button[type="submit"]');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Saving Profile...';
  btn.disabled = true;

  const formData = new FormData();
  formData.append('bio', document.getElementById('bio').value);
  formData.append('policy_agreed', document.getElementById('policyAgree').checked);
  
  const grades = Array.from(document.getElementById('gradesTaught').selectedOptions).map(o => o.value);
  const subjects = Array.from(document.getElementById('subjectsTaught').selectedOptions).map(o => o.value);
  formData.append('grades', JSON.stringify(grades));
  formData.append('subjects', JSON.stringify(subjects));

  const imgFile = document.getElementById('profileImage').files[0];
  if (imgFile) formData.append('profileImage', imgFile);

  try {
    // Note: Do NOT set Content-Type header for FormData, browser sets boundary automatically
    const res = await fetch(`${API_BASE}/api/tutor/profile`, {
      method: 'POST',
      headers: { "X-Session-Email": authHeaders()["X-Session-Email"], "X-Session-Id": authHeaders()["X-Session-Id"] },
      body: formData
    });
    
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);

    document.getElementById('onboardingOverlay').classList.add('hidden');
    document.getElementById('mainDashboard').classList.remove('hidden');
    currentUser = data.profile;
    updateNavProfile();
    loadDashboardData();
  } catch (err) {
    alert("Error: " + err.message);
    btn.innerHTML = '<i class="fas fa-check-circle"></i> Complete Profile';
    btn.disabled = false;
  }
}

// 3. DASHBOARD NAVIGATION & DATA
function switchSection(sectionId, navElement) {
  document.querySelectorAll('.section-content').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(n => n.classList.remove('active'));
  document.getElementById('section-' + sectionId).classList.add('active');
  navElement.classList.add('active');
}

async function loadDashboardData() {
  // Load Stats
  try {
    const res = await fetch(`${API_BASE}/api/tutor/dashboard`, { headers: authHeaders() });
    const data = await res.json();
    if (data.success) {
      const s = data.stats;
      document.getElementById('statsGrid').innerHTML = `
        <div class="stat-card"><h3>Earnings (30 Days)</h3><div class="stat-val">R ${s.earnings_30d || 0}</div></div>
        <div class="stat-card"><h3>Active Classes</h3><div class="stat-val">${s.active_classes || 0}</div></div>
        <div class="stat-card"><h3>Availability Slots</h3><div class="stat-val">${s.availability_slots || 0}</div></div>
        <div class="stat-card"><h3>Average Rating</h3><div class="stat-val">${s.avg_rating ? s.avg_rating.toFixed(1) : '0.0'} <i class="fas fa-star" style="font-size:1rem; color:#ffd700;"></i></div></div>
      `;
    }
  } catch(e) { console.error("Stats error", e); }

  loadClasses();
  loadSchedule();
  loadResources();
  loadReviews();
}

// 4. CRUD OPERATIONS
async function loadClasses() {
  const res = await fetch(`${API_BASE}/api/tutor/classes`, { headers: authHeaders() });
  const data = await res.json();
  const list = document.getElementById('classList');
  if (!data.classes || data.classes.length === 0) {
    list.innerHTML = '<p style="text-align:center; color:var(--muted);">No classes created yet.</p>';
    return;
  }
  list.innerHTML = data.classes.map(c => `
    <div class="item-card">
      <div class="item-info">
        <h4>Grade ${c.grade} ${c.subject} - ${c.topic}</h4>
        <p><i class="fas fa-tag"></i> R ${c.price_per_hour}/hour · <i class="fas fa-clock"></i> ${c.duration_minutes} mins</p>
      </div>
      <button class="btn-danger" onclick="deleteClass('${c.id}')"><i class="fas fa-trash"></i></button>
    </div>
  `).join('');
}

async function addClass(e) {
  e.preventDefault();
  const payload = {
    subject: document.getElementById('classSubject').value,
    grade: document.getElementById('classGrade').value,
    topic: document.getElementById('classTopic').value,
    price: document.getElementById('classPrice').value,
    duration: 60
  };
  await fetch(`${API_BASE}/api/tutor/classes`, { method: 'POST', headers: {...authHeaders(), 'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
  e.target.reset();
  loadClasses();
  toast('Class added successfully');
}

async function deleteClass(id) {
  if(!confirm('Delete this class?')) return;
  await fetch(`${API_BASE}/api/tutor/classes/${id}`, { method: 'DELETE', headers: authHeaders() });
  loadClasses();
  toast('Class deleted');
}

async function loadSchedule() {
  const res = await fetch(`${API_BASE}/api/tutor/schedule`, { headers: authHeaders() });
  const data = await res.json();
  const list = document.getElementById('scheduleList');
  if (!data.schedule || data.schedule.length === 0) {
    list.innerHTML = '<p style="text-align:center; color:var(--muted);">No availability set.</p>';
    return;
  }
  list.innerHTML = data.schedule.map(s => `
    <div class="slot-card">
      <h4>${s.day_of_week}</h4>
      <p style="font-size:1.2rem; font-weight:700;">${s.start_time} - ${s.end_time}</p>
      <button class="btn-danger" style="margin-top:10px; font-size:0.8rem;" onclick="deleteSlot('${s.id}')">Remove</button>
    </div>
  `).join('');
}

async function addSlot(e) {
  e.preventDefault();
  const payload = {
    day: document.getElementById('slotDay').value,
    start: document.getElementById('slotStart').value,
    end: document.getElementById('slotEnd').value
  };
  await fetch(`${API_BASE}/api/tutor/schedule`, { method: 'POST', headers: {...authHeaders(), 'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
  e.target.reset();
  loadSchedule();
  toast('Time slot added');
}

async function deleteSlot(id) {
  if(!confirm('Remove this slot?')) return;
  await fetch(`${API_BASE}/api/tutor/schedule/${id}`, { method: 'DELETE', headers: authHeaders() });
  loadSchedule();
  toast('Slot removed');
}

async function loadResources() {
  const res = await fetch(`${API_BASE}/api/tutor/resources`, { headers: authHeaders() });
  const data = await res.json();
  const list = document.getElementById('resourceList');
  if (!data.resources || data.resources.length === 0) {
    list.innerHTML = '<p style="text-align:center; color:var(--muted);">No resources uploaded.</p>';
    return;
  }
  list.innerHTML = data.resources.map(r => `
    <div class="item-card">
      <div class="item-info">
        <h4><i class="fas fa-file-${r.resource_type === 'video' ? 'video' : 'pdf'}"></i> ${r.title}</h4>
        <p>Type: ${r.resource_type.toUpperCase()}</p>
      </div>
      <div style="display:flex; gap:10px;">
        <a href="${r.url}" target="_blank" class="btn-secondary"><i class="fas fa-external-link-alt"></i> View</a>
        <button class="btn-danger" onclick="deleteResource('${r.id}')"><i class="fas fa-trash"></i></button>
      </div>
    </div>
  `).join('');
}

async function addResource(e) {
  e.preventDefault();
  const payload = {
    title: document.getElementById('resTitle').value,
    type: document.getElementById('resType').value,
    url: document.getElementById('resUrl').value
  };
  await fetch(`${API_BASE}/api/tutor/resources`, { method: 'POST', headers: {...authHeaders(), 'Content-Type': 'application/json'}, body: JSON.stringify(payload) });
  e.target.reset();
  loadResources();
  toast('Resource added');
}

async function deleteResource(id) {
  if(!confirm('Delete this resource?')) return;
  await fetch(`${API_BASE}/api/tutor/resources/${id}`, { method: 'DELETE', headers: authHeaders() });
  loadResources();
  toast('Resource deleted');
}

async function loadReviews() {
  const res = await fetch(`${API_BASE}/api/tutor/reviews`, { headers: authHeaders() });
  const data = await res.json();
  const list = document.getElementById('reviewList');
  if (!data.reviews || data.reviews.length === 0) {
    list.innerHTML = '<p style="text-align:center; color:var(--muted);">No reviews yet. Complete your first class to get reviewed!</p>';
    return;
  }
  list.innerHTML = data.reviews.map(r => `
    <div class="review-card">
      <div class="review-header">
        <strong>${r.student_name}</strong>
        <div class="stars">${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</div>
      </div>
      <p style="color:rgba(255,255,255,0.8); font-style:italic;">"${r.comment}"</p>
    </div>
  `).join('');
}

// UTILS
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3000);
}

function logout() { sessionStorage.clear(); window.location.href = 'login.html'; }

function initBackground(){
  const c=document.getElementById('bgCanvas'),x=c.getContext('2d');let w,h,m={x:0,y:0},p=[];
  const syms=["📚","✏️","🎓","📐","👨‍🏫","💡"];
  const rs=()=>{w=c.width=innerWidth;h=c.height=innerHeight};rs();addEventListener("resize",rs);addEventListener("mousemove",e=>{m.x=e.clientX;m.y=e.clientY});
  class P{constructor(){this.x=Math.random()*w;this.y=Math.random()*h;this.s=Math.random()*20+15;this.vx=(Math.random()-.5)*.5;this.vy=(Math.random()-.5)*.5;this.sym=syms[Math.random()*syms.length|0];this.o=Math.random()*.25+.08}u(){const dx=m.x-this.x,dy=m.y-this.y,d=Math.hypot(dx,dy);if(d<140){this.x-=dx*.02;this.y-=dy*.02}this.x+=this.vx;this.y+=this.vy;if(this.x<0)this.x=w;if(this.x>w)this.x=0;if(this.y<0)this.y=h;if(this.y>h)this.y=0}d(){x.save();x.globalAlpha=this.o;x.font=this.s+"px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(this.sym,this.x,this.y);x.restore()}}
  for(let i=0;i<30;i++)p.push(new P());
  (function loop(){x.clearRect(0,0,w,h);p.forEach(q=>{q.u();q.d()});requestAnimationFrame(loop)})();
}
