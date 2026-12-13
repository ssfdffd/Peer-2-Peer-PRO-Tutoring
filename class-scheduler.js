const API_BASE = "https://p2p-class-scheduler.buhle-1ce.workers.dev"; // UPDATE THIS
const PAYSTACK_PUBLIC_KEY = "pk_live_xxxxxxxxxxxxxxxxxxxxxxxx"; // UPDATE THIS

const authHeaders = () => ({
  "X-Session-Email": sessionStorage.getItem("p2p_email") || "",
  "X-Session-Id": sessionStorage.getItem("p2p_sessionId") || "",
  "Content-Type": "application/json"
});

let currentStep = 1;

document.addEventListener('DOMContentLoaded', () => {
  initBackground();
  updateForm();
});

function goToStep(step) {
  document.querySelectorAll('.step').forEach(s => s.classList.add('hidden'));
  document.getElementById(`step-${step === 1 ? 'config' : step === 2 ? 'details' : 'success'}`).classList.remove('hidden');
  currentStep = step;
  if(step === 2) updateForm();
}

function updateForm() {
  const count = parseInt(document.getElementById('classCount').value) || 1;
  const type = document.getElementById('classType').value;
  const container = document.getElementById('dynamicForms');
  
  container.innerHTML = '';
  const rate = type === 'one-on-one' ? 120 : 20;
  const typeName = type === 'one-on-one' ? 'One-on-One' : 'Group Session';

  for(let i = 1; i <= count; i++) {
    const div = document.createElement('div');
    div.className = 'class-entry';
    div.innerHTML = `
      <h4>Class ${i}</h4>
      <div class="form-grid">
        <div class="field"><label>Subject</label><input type="text" class="c-subject" placeholder="e.g. Mathematics" required></div>
        <div class="field"><label>Date</label><input type="date" class="c-date" required></div>
        <div class="field"><label>Time</label><input type="time" class="c-time" required></div>
        <div class="field"><label>Duration (Hours)</label>
          <select class="c-duration">
            <option value="1">1 Hour</option>
            <option value="1.5">1.5 Hours</option>
            <option value="2">2 Hours</option>
          </select>
        </div>
      </div>
    `;
    container.appendChild(div);
  }

  // Update Summary
  document.getElementById('sumCount').textContent = count;
  document.getElementById('sumType').textContent = typeName;
  document.getElementById('sumRate').textContent = `R${rate}/hr`;
  
  // Calculate total (sum of all durations * rate)
  let totalHours = 0;
  document.querySelectorAll('.c-duration').forEach(sel => totalHours += parseFloat(sel.value));
  document.getElementById('sumTotal').textContent = `R${(totalHours * rate).toFixed(2)}`;
}

async function processBooking() {
  const count = parseInt(document.getElementById('classCount').value);
  const type = document.getElementById('classType').value;
  const rate = type === 'one-on-one' ? 120 : 20;
  
  const classes = [];
  let totalAmount = 0;
  let valid = true;

  document.querySelectorAll('.class-entry').forEach(entry => {
    const subject = entry.querySelector('.c-subject').value.trim();
    const date = entry.querySelector('.c-date').value;
    const time = entry.querySelector('.c-time').value;
    const duration = parseFloat(entry.querySelector('.c-duration').value);

    if(!subject || !date || !time) { valid = false; return; }
    
    classes.push({ type, subject, date, time, duration });
    totalAmount += (rate * duration);
  });

  if(!valid) { alert("Please fill in all subject, date, and time fields."); return; }

  const btn = document.querySelector('#step-details .btn-primary');
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processing...';
  btn.disabled = true;

  try {
    const res = await fetch(`${API_BASE}/api/classes/book`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ classes, total_amount: totalAmount })
    });
    const data = await res.json();
    
    if(!res.ok) throw new Error(data.error || "Booking failed");

    // Handle Group vs One-on-One UI
    if(type === 'group') {
      document.getElementById('groupMessage').classList.remove('hidden');
      document.getElementById('contactEmail').textContent = sessionStorage.getItem('p2p_email');
      document.getElementById('successTitle').textContent = "Request Received!";
      document.getElementById('successMessage').textContent = "We will contact you to finalize the group schedule.";
    } else {
      document.getElementById('successTitle').textContent = "Booking Scheduled!";
      document.getElementById('successMessage').textContent = "Redirecting to Paystack...";
    }

    goToStep(3);

    // Trigger Paystack (Only if One-on-One or if you want group to pay a deposit)
    // For this flow, we trigger payment for both, but group shows the contact message too.
    if(data.authorization_url) {
      const handler = PaystackPop.setup({
        key: PAYSTACK_PUBLIC_KEY,
        email: sessionStorage.getItem('p2p_email'),
        amount: Math.round(totalAmount * 100),
        currency: 'ZAR',
        ref: data.reference,
        callback: function(response) {
          window.location.href = `${API_BASE}/api/classes/verify?reference=${response.reference}`;
        },
        onClose: function() {
          alert('Payment window closed. Your booking is pending payment.');
        }
      });
      handler.openIframe();
    }

  } catch(err) {
    alert(err.message);
    btn.innerHTML = '<i class="fas fa-lock"></i> Schedule & Pay';
    btn.disabled = false;
  }
}

// Simple background animation
function initBackground(){
  const c=document.getElementById('bgCanvas'),x=c.getContext('2d');let w,h,m={x:0,y:0},p=[];
  const syms=["📅","⏰","📚","✏️","🎓"];
  const rs=()=>{w=c.width=innerWidth;h=c.height=innerHeight};rs();addEventListener("resize",rs);addEventListener("mousemove",e=>{m.x=e.clientX;m.y=e.clientY});
  class P{constructor(){this.x=Math.random()*w;this.y=Math.random()*h;this.s=Math.random()*20+15;this.vx=(Math.random()-.5)*.5;this.vy=(Math.random()-.5)*.5;this.sym=syms[Math.random()*syms.length|0];this.o=Math.random()*.25+.08}u(){const dx=m.x-this.x,dy=m.y-this.y,d=Math.hypot(dx,dy);if(d<140){this.x-=dx*.02;this.y-=dy*.02}this.x+=this.vx;this.y+=this.vy;if(this.x<0)this.x=w;if(this.x>w)this.x=0;if(this.y<0)this.y=h;if(this.y>h)this.y=0}d(){x.save();x.globalAlpha=this.o;x.font=this.s+"px Arial";x.textAlign="center";x.textBaseline="middle";x.fillText(this.sym,this.x,this.y);x.restore()}}
  for(let i=0;i<20;i++)p.push(new P());
  (function loop(){x.clearRect(0,0,w,h);p.forEach(q=>{q.u();q.d()});requestAnimationFrame(loop)})();
}
