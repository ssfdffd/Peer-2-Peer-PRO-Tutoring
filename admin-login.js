// ============================================================
// PEER-2-Peer PRO | Admin Login Script
// No hardcoded credentials — validates against worker secrets
// ============================================================
const API_BASE = "https://p2p-admin-worker.buhle-1ce.workers.dev";

const $ = id => document.getElementById(id);

document.addEventListener("DOMContentLoaded", () => {
  initBackground();
  
  // If already logged in, redirect to portal
  const sessionEmail = sessionStorage.getItem("p2p_admin_email");
  const sessionId = sessionStorage.getItem("p2p_admin_sessionId");
  if (sessionEmail && sessionId) {
    window.location.href = "admin-portal.html";
    return;
  }

  $("loginForm").addEventListener("submit", handleLogin);
});

async function handleLogin(e) {
  e.preventDefault();
  const email = $("loginEmail").value.trim().toLowerCase();
  const password = $("loginPassword").value;
  const btn = $("loginBtn");
  const errEl = $("errorMsg");

  errEl.classList.remove("show");
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Signing in...';

  try {
    const res = await fetch(`${API_BASE}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.error || "Login failed");
    }

    // Store session (NOT credentials)
    sessionStorage.setItem("p2p_admin_email", data.email);
    sessionStorage.setItem("p2p_admin_sessionId", String(data.sessionId));

    // Redirect to admin portal
    window.location.href = "admin-portal.html";

  } catch (err) {
    errEl.textContent = err.message;
    errEl.classList.add("show");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Sign In';
  }
}

function initBackground() {
  const c = $("bgCanvas"), x = c.getContext("2d");
  let w, h, m = { x: 0, y: 0 }, p = [];
  const syms = ["🛡️", "⚙️", "❓", "👥", "📚", "🔒"];
  const rs = () => { w = c.width = innerWidth; h = c.height = innerHeight; };
  rs();
  addEventListener("resize", rs);
  addEventListener("mousemove", e => { m.x = e.clientX; m.y = e.clientY; });
  class P {
    constructor() {
      this.x = Math.random() * w; this.y = Math.random() * h;
      this.s = Math.random() * 20 + 15;
      this.vx = (Math.random() - .5) * .5; this.vy = (Math.random() - .5) * .5;
      this.sym = syms[Math.random() * syms.length | 0];
      this.o = Math.random() * .25 + .08;
    }
    u() {
      const dx = m.x - this.x, dy = m.y - this.y, d = Math.hypot(dx, dy);
      if (d < 140) { this.x -= dx * .02; this.y -= dy * .02; }
      this.x += this.vx; this.y += this.vy;
      if (this.x < 0) this.x = w; if (this.x > w) this.x = 0;
      if (this.y < 0) this.y = h; if (this.y > h) this.y = 0;
    }
    d() {
      x.save(); x.globalAlpha = this.o;
      x.font = this.s + "px Arial"; x.textAlign = "center"; x.textBaseline = "middle";
      x.fillText(this.sym, this.x, this.y); x.restore();
    }
  }
  for (let i = 0; i < 25; i++) p.push(new P());
  (function loop() { x.clearRect(0, 0, w, h); p.forEach(q => { q.u(); q.d(); }); requestAnimationFrame(loop); })();
}
