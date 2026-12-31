// ============================================
// STUDENT PORTAL - COMPLETE JAVASCRIPT
// Peer-2-Peer PRO | Mobile-First Design
// ============================================
// ============================================
// UTILITY FUNCTIONS
// ============================================
/**
Show toast notification messages
@param {string} message - Message to display
@param {string} type - Message type (success, error, info, warning)
*/
function showMessage(message, type = "info") {
// Create or use existing message container
let messageContainer = document.getElementById('messageContainer');
if (!messageContainer) {
messageContainer = document.createElement('div');
messageContainer.id = 'messageContainer';
messageContainer.style.cssText = `position: fixed; top: 20px; right: 20px; z-index: 10000; max-width: 400px;`;
document.body.appendChild(messageContainer);
}
const messageDiv = document.createElement('div');
messageDiv.className = `message ${type}`;
messageDiv.textContent = message;
messageDiv.style.cssText = `padding: 14px 20px; margin-bottom: 10px; border-radius: 12px; color: white; font-weight: 600; font-size: 0.9rem; box-shadow: 0 4px 16px rgba(0,0,0,0.2); animation: slideIn 0.3s ease-out; display: flex; align-items: center; gap: 10px; backdrop-filter: blur(10px);`;
// Set background color and icon based on type
let icon = 'fa-info-circle';
switch (type) {
case 'success':
messageDiv.style.background = 'linear-gradient(135deg, #10b981, #059669)';
icon = 'fa-check-circle';
break;
case 'error':
messageDiv.style.background = 'linear-gradient(135deg, #ef4444, #dc2626)';
icon = 'fa-exclamation-circle';
break;
case 'info':
messageDiv.style.background = 'linear-gradient(135deg, #3b82f6, #2563eb)';
icon = 'fa-info-circle';
break;
case 'warning':
messageDiv.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)';
icon = 'fa-exclamation-triangle';
break;
default:
messageDiv.style.background = 'linear-gradient(135deg, #3b82f6, #2563eb)';
}
// Add icon
const iconSpan = document.createElement('i');
iconSpan.className = `fas ${icon}`;
messageDiv.insertBefore(iconSpan, messageDiv.firstChild);
messageContainer.appendChild(messageDiv);
// Remove message after 3 seconds
setTimeout(() => {
messageDiv.style.animation = 'slideOut 0.3s ease-out forwards';
setTimeout(() => {
if (messageDiv.parentNode) {
messageDiv.parentNode.removeChild(messageDiv);
}
// Remove container if empty
if (messageContainer.children.length === 0) {
messageContainer.remove();
}
}, 300);
}, 3000);
}
// Add CSS animations for messages dynamically
(function addMessageAnimations() {
const existingStyle = document.getElementById('messageAnimations');
if (existingStyle) return;
const style = document.createElement('style');
 style.id = 'messageAnimations';
 style.textContent = `
     @keyframes slideIn { 
         from { 
             transform: translateX(100%); 
             opacity: 0; 
         } 
         to { 
             transform: translateX(0); 
             opacity: 1; 
         } 
     } 
     @keyframes slideOut { 
         from { 
             transform: translateX(0); 
             opacity: 1; 
         } 
         to { 
             transform: translateX(100%); 
             opacity: 0; 
         } 
     }
 `;
 document.head.appendChild(style);
})();
// ============================================
// FEATURE NAVIGATION FUNCTIONS
// ============================================
function openLiveClasses() {
showMessage("Opening Live Classes...", "info");
setTimeout(() => {
window.location.href = "student-live-classes.html";
}, 500);
}
function openStudyMaterials() {
showMessage("Loading Study Materials...", "info");
setTimeout(() => {
window.location.href = "student-materials.html";
}, 500);
}
function openPracticeTests() {
showMessage("Launching Practice Tests...", "info");
setTimeout(() => {
window.location.href = "student-tests.html";
}, 500);
}
function openStudyGroups() {
showMessage("Joining Study Groups...", "info");
setTimeout(() => {
window.location.href = "student-groups.html";
}, 500);
}
function openForum() {
showMessage("Opening Student Forum...", "info");
setTimeout(() => {
window.location.href = "forum.html";
}, 500);
}
function openShareNotes() {
showMessage("Opening Note Sharing...", "info");
setTimeout(() => {
window.location.href = "student-upload.html";
}, 500);
}
function openProgressTracker() {
showMessage("Loading Progress Tracker...", "info");
setTimeout(() => {
window.location.href = "student-progress.html";
}, 500);
}
function openTutoringRequests() {
showMessage("Opening Tutoring Requests...", "info");
setTimeout(() => {
window.location.href = "student-tutoring.html";
}, 500);
}
function openResourceLibrary() {
showMessage("Accessing Resource Library...", "info");
setTimeout(() => {
window.location.href = "student-library.html";
}, 500);
}
// ============================================
// QUICK ACTION FUNCTIONS
// ============================================
function quickJoinClass() {
showMessage( "Finding available classes... ",  "info ");
setTimeout(() = > {
const availableRooms = [ "P2P-Live-Math101 ",  "P2P-Live-Science202 "];
if (availableRooms.length  > 0) {
window.location.href =  `student-live.html?room=${availableRooms[0]}` ;
} else {
showMessage( "No classes available at the moment ",  "error ");
}
}, 1000);
}
function quickUpload() {
const fileInput = document.createElement('input');
fileInput.type = 'file';
fileInput.accept = '.pdf,.doc,.docx,.txt,.jpg,.png';
fileInput.onchange = (e) => {
const file = e.target.files[0];
if (file) {
showMessage(`Uploading ${file.name}...`, "info");
// Upload logic would go here
}
};
fileInput.click();
}
function quickAsk() {
const question = prompt("What would you like to ask?");
if (question && question.trim()) {
showMessage("Question posted to forum!", "success");
// Post to forum logic would go here
}
}
function quickSchedule() {
showMessage("Opening tutor scheduling...", "info");
setTimeout(() => {
window.location.href = "student-schedule.html";
}, 500);
}
function quickGrades() {
showMessage("Loading your grades...", "info");
setTimeout(() => {
showMessage("Average: 85% | Top Subject: Mathematics (92%)", "success");
}, 1500);
}
function quickDownload() {
showMessage("Preparing all resources for download...", "info");
setTimeout(() => {
showMessage("Download started!", "success");
}, 2000);
}
// ============================================
// SEARCH FUNCTIONALITY
// ============================================
function filterFeatures() {
const searchInput = document.getElementById('globalSearch');
if (!searchInput) return;
const searchTerm = searchInput.value.toLowerCase().trim();
const cards = document.querySelectorAll('.feature-card, .quick-action-card');
cards.forEach(card => {
    const text = card.textContent.toLowerCase();
    if (text.includes(searchTerm) || searchTerm === '') {
        card.style.display = 'flex';
        card.classList.add('animate__animated', 'animate__fadeIn');
    } else {
        card.style.display = 'none';
    }
});
}
// ============================================
// MOBILE MENU FUNCTIONALITY
// ============================================
/**
Toggle mobile menu visibility
*/
function toggleMobileMenu() {
const mobileMenu = document.getElementById('mobileMenu');
const toggleIcon = document.querySelector('.mobile-menu-toggle i');
if (mobileMenu && toggleIcon) {
mobileMenu.classList.toggle('active');
 // Toggle icon between bars and times
 if (mobileMenu.classList.contains('active')) {
     toggleIcon.classList.remove('fa-bars');
     toggleIcon.classList.add('fa-times');
     document.body.style.overflow = 'hidden'; // Prevent scrolling when menu is open
 } else {
     toggleIcon.classList.remove('fa-times');
     toggleIcon.classList.add('fa-bars');
     document.body.style.overflow = '';
 }
}
}
/**
Close mobile menu
*/
function closeMobileMenu() {
const mobileMenu = document.getElementById('mobileMenu');
const toggleIcon = document.querySelector('.mobile-menu-toggle i');
if (mobileMenu && toggleIcon) {
mobileMenu.classList.remove('active');
toggleIcon.classList.remove('fa-times');
toggleIcon.classList.add('fa-bars');
document.body.style.overflow = '';
}
}
// ============================================
// LOGOUT FUNCTIONALITY
// ============================================
/**
Enhanced logout function with confirmation
*/
function logout() {
if (confirm("Are you sure you want to logout?")) {
// Show loading state on logout button
const logoutBtn = document.querySelector('.logout-minimal');
if (logoutBtn) {
const originalHTML = logoutBtn.innerHTML;
logoutBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging out...';
logoutBtn.disabled = true;
logoutBtn.style.cursor = 'not-allowed';
logoutBtn.style.opacity = '0.7';
}
 // Clear session storage
 sessionStorage.clear();
 localStorage.clear();
 // Show success message
 showMessage("Logging out successfully...", "success");
 // Redirect to login page
 setTimeout(() => {
     window.location.href = "login.html";
 }, 1000);
}
}
// ============================================
// INITIALIZATION FUNCTIONS
// ============================================
/**
Initialize student information display
*/
function initializeStudentInfo() {
const studentName = sessionStorage.getItem('p2p_name') || 'Student';
const studentEmail = sessionStorage.getItem('p2p_email') || '';
const studentGrade = sessionStorage.getItem('p2p_grade') || 'Learner';
// Desktop display
const nameDisplay = document.getElementById('studentNameDisplay');
const avatar = document.getElementById('studentAvatar');
// Mobile display
const mobileName = document.getElementById('mobileStudentName');
const mobileAvatar = document.getElementById('mobileAvatar');
// Update desktop elements
if (nameDisplay) {
nameDisplay.textContent = studentName;
}
if (avatar) {
avatar.textContent = studentName.charAt(0).toUpperCase();
}
// Update mobile elements
if (mobileName) {
mobileName.textContent = studentName;
}
if (mobileAvatar) {
mobileAvatar.textContent = studentName.charAt(0).toUpperCase();
}
// Update user role if element exists
const userRoles = document.querySelectorAll('.user-role, .mobile-user-role');
userRoles.forEach(role => {
role.textContent = /^\d+$/.test(studentGrade) ? `Grade ${studentGrade}` : studentGrade;
});
}
/**
Add hover animations to feature cards
*/
function initializeCardAnimations() {
const cards = document.querySelectorAll('.feature-card, .quick-action-card, .activity-item');
cards.forEach(card => {
// Mouse enter
card.addEventListener('mouseenter', () => {
card.style.transform = 'translateY(-8px)';
});
 // Mouse leave
 card.addEventListener('mouseleave', () => {
     card.style.transform = 'translateY(0)';
 });
 // Touch feedback for mobile
 card.addEventListener('touchstart', () => {
     card.style.transform = 'scale(0.98)';
 });
 card.addEventListener('touchend', () => {
     card.style.transform = 'translateY(-8px)';
 });
});
}
/**
Initialize scroll animations
*/
function initializeScrollAnimations() {
const observerOptions = {
threshold: 0.1,
rootMargin: '0px 0px -50px 0px'
};
const observer = new IntersectionObserver((entries) => {
entries.forEach(entry => {
if (entry.isIntersecting) {
entry.target.classList.add('animate-in');
observer.unobserve(entry.target);
}
});
}, observerOptions);
// Observe all fade-in elements
document.querySelectorAll('.fade-in').forEach(el => {
observer.observe(el);
});
}
/**
Initialize progress bar animations
*/
function initializeProgressBars() {
const progressBars = document.querySelectorAll('.progress-fill');
const progressObserver = new IntersectionObserver((entries) => {
entries.forEach(entry => {
if (entry.isIntersecting) {
const width = entry.target.style.width;
entry.target.style.width = '0';
setTimeout(() => {
entry.target.style.width = width;
}, 100);
progressObserver.unobserve(entry.target);
}
});
}, { threshold: 0.5 });
progressBars.forEach(bar => {
progressObserver.observe(bar);
});
}
/**
Close mobile menu when clicking outside
*/
function initializeMobileMenuClickOutside() {
document.addEventListener('click', function (e) {
const mobileMenu = document.getElementById('mobileMenu');
const toggle = document.querySelector('.mobile-menu-toggle');
 if (mobileMenu && mobileMenu.classList.contains('active')) {
     if (!mobileMenu.contains(e.target) && !toggle.contains(e.target)) {
         closeMobileMenu();
     }
 }
});
}
/**
Close mobile menu when clicking on a link
*/
function initializeMobileMenuLinkClicks() {
const mobileLinks = document.querySelectorAll('.mobile-menu .nav-link');
mobileLinks.forEach(link => {
link.addEventListener('click', () => {
closeMobileMenu();
});
});
}
/**
Add smooth scroll to all anchor links
*/
function initializeSmoothScroll() {
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
anchor.addEventListener('click', function (e) {
const href = this.getAttribute('href');
if (href !== '#') {
e.preventDefault();
const target = document.querySelector(href);
if (target) {
target.scrollIntoView({
behavior: 'smooth',
block: 'start'
});
}
}
});
});
}
/**
Add loading state to all clickable cards
*/
function initializeCardLoadingStates() {
const clickableCards = document.querySelectorAll('.feature-card[onclick]');
clickableCards.forEach(card => {
card.addEventListener('click', function (e) {
// Add loading indicator
const originalContent = this.innerHTML;
this.style.pointerEvents = 'none';
this.style.opacity = '0.7';
     // Reset after navigation (in case navigation fails)
     setTimeout(() => {
         this.style.pointerEvents = '';
         this.style.opacity = '';
     }, 2000);
 });
});
}
/**
Initialize floating elements animation pause on hover
*/
function initializeFloatingElements() {
const floatingElements = document.querySelectorAll('.floating-element');
floatingElements.forEach(element => {
element.addEventListener('mouseenter', () => {
element.style.animationPlayState = 'paused';
});
 element.addEventListener('mouseleave', () => {
     element.style.animationPlayState = 'running';
 });
});
}
/**
Check if user is logged in
*/
function checkAuthentication() {
const userName = sessionStorage.getItem('p2p_name') || sessionStorage.getItem('p2p_sessionToken');
if (!userName) {
// User not logged in, redirect to login
showMessage("Please login to access the student portal", "warning");
setTimeout(() => {
window.location.href = "login.html";
}, 1500);
return false;
}
return true;
}

// ============================================
// MICROSLATS BACKGROUND (Vanilla JS Adaptation of React Bits)
// ============================================

async function initMicroSlatsBackground(still) {
  document.querySelector('.slats-bg')?.remove();

  try {
    // Dynamically import OGL from CDN (no build step required)
    const { Renderer, Program, Mesh, Triangle, RenderTarget, Texture } = await import('https://cdn.jsdelivr.net/npm/ogl@1.0.6/src/index.mjs');

    const canvas = document.createElement('canvas');
    canvas.className = 'slats-bg';
    document.body.prepend(canvas);

    const renderer = new Renderer({ alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
    const gl = renderer.gl;
    if (!renderer.isWebgl2) {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return;
    }
    gl.clearColor(0, 0, 0, 0);

    // --- SHADERS (Adapted from React Bits MicroSlats) ---
    const passVertex = `#version 300 es\nin vec2 position;\nvoid main() { gl_Position = vec4(position, 0.0, 1.0); }`;
    const fluidVertex = `#version 300 es\nin vec2 position; uniform vec2 uTexel; out vec2 vUv; out vec2 vL; out vec2 vR; out vec2 vT; out vec2 vB;\nvoid main() {\n  vUv = position * 0.5 + 0.5; vL = vUv - vec2(uTexel.x, 0.0); vR = vUv + vec2(uTexel.x, 0.0);\n  vT = vUv + vec2(0.0, uTexel.y); vB = vUv - vec2(0.0, uTexel.y); gl_Position = vec4(position, 0.0, 1.0);\n}`;
    const fluidHead = `#version 300 es\nprecision highp float; in vec2 vUv; in vec2 vL; in vec2 vR; in vec2 vT; in vec2 vB; out vec4 fragColor;`;
    const splatFragment = `${fluidHead}\nuniform sampler2D uTarget; uniform float uAspect; uniform vec2 uPoint; uniform vec3 uValue; uniform float uRadius;\nvoid main() {\n  vec2 offset = vUv - uPoint; offset.x *= uAspect;\n  fragColor = vec4(texture(uTarget, vUv).xyz + uValue * exp(-dot(offset, offset) / uRadius), 1.0);\n}`;
    const curlFragment = `${fluidHead}\nuniform sampler2D uVelocity;\nvoid main() {\n  float l = texture(uVelocity, vL).y, r = texture(uVelocity, vR).y, t = texture(uVelocity, vT).x, b = texture(uVelocity, vB).x;\n  fragColor = vec4(0.5 * (r - l - t + b), 0.0, 0.0, 1.0);\n}`;
    const vorticityFragment = `${fluidHead}\nuniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float uSwirl; uniform float uDt;\nvoid main() {\n  float l = texture(uCurl, vL).x, r = texture(uCurl, vR).x, t = texture(uCurl, vT).x, b = texture(uCurl, vB).x, m = texture(uCurl, vUv).x;\n  vec2 f = 0.5 * vec2(abs(t) - abs(b), abs(r) - abs(l));\n  f = f / (length(f) + 0.0001) * uSwirl * m; f.y = -f.y;\n  fragColor = vec4(clamp(texture(uVelocity, vUv).xy + f * uDt, -1000.0, 1000.0), 0.0, 1.0);\n}`;
    const divergenceFragment = `${fluidHead}\nuniform sampler2D uVelocity;\nvoid main() {\n  vec2 m = texture(uVelocity, vUv).xy;\n  float l = vL.x < 0.0 ? -m.x : texture(uVelocity, vL).x;\n  float r = vR.x > 1.0 ? -m.x : texture(uVelocity, vR).x;\n  float t = vT.y > 1.0 ? -m.y : texture(uVelocity, vT).y;\n  float b = vB.y < 0.0 ? -m.y : texture(uVelocity, vB).y;\n  fragColor = vec4(0.5 * (r - l + t - b), 0.0, 0.0, 1.0);\n}`;
    const pressureFragment = `${fluidHead}\nuniform sampler2D uPressure; uniform sampler2D uDivergence;\nvoid main() {\n  float l = texture(uPressure, vL).x, r = texture(uPressure, vR).x, t = texture(uPressure, vT).x, b = texture(uPressure, vB).x;\n  fragColor = vec4((l + r + t + b - texture(uDivergence, vUv).x) * 0.25, 0.0, 0.0, 1.0);\n}`;
    const projectFragment = `${fluidHead}\nuniform sampler2D uPressure; uniform sampler2D uVelocity;\nvoid main() {\n  float l = texture(uPressure, vL).x, r = texture(uPressure, vR).x, t = texture(uPressure, vT).x, b = texture(uPressure, vB).x;\n  fragColor = vec4(texture(uVelocity, vUv).xy - vec2(r - l, t - b), 0.0, 1.0);\n}`;
    const advectFragment = `${fluidHead}\nuniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 uTexel; uniform float uDt; uniform float uFade;\nvoid main() {\n  vec2 from = vUv - uDt * texture(uVelocity, vUv).xy * uTexel;\n  fragColor = texture(uSource, from) / (1.0 + uFade * uDt);\n}`;
    const scaleFragment = `${fluidHead}\nuniform sampler2D uSource; uniform float uValue;\nvoid main() { fragColor = texture(uSource, vUv) * uValue; }`;
    
    const fieldFragment = `#version 300 es
precision highp float;
uniform vec2 uSize; uniform vec4 uGrid; uniform vec2 uOrigin; uniform vec2 uSlat; uniform float uTime;
uniform float uScale; uniform float uDirection; uniform float uChop; uniform float uStretch;
uniform float uGlint; uniform float uContrast; uniform float uPerspective; uniform float uFog;
uniform float uIntro; uniform sampler2D tVelocity; uniform sampler2D tInk; uniform vec2 uFluidTexel;
uniform float uFluid; uniform float uInk; uniform float uLean; out vec4 fragColor;
const float TURN[4] = float[4](0.0, -0.95, 0.78, 1.62);
const float LENGTH[4] = float[4](2.6, 1.7, 1.12, 0.76);
const float HEIGHT[4] = float[4](1.0, 0.75, 0.5, 0.3);
const float SHIFT[4] = float[4](0.0, 2.3, 4.1, 1.1);
void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  float row = uGrid.y - 1.0 - cell.y;
  vec2 center = uOrigin + vec2(cell.x, row) * uGrid.zw + uSlat * 0.5;
  float v = clamp(center.y / uSize.y, 0.0, 1.0);
  vec2 flow = vec2(0.0); float ink = 0.0;
  if (uFluid > 0.5) {
    vec2 fluidUv = clamp(vec2(center.x / uSize.x, 1.0 - center.y / uSize.y), 0.0, 1.0);
    flow = texture(tVelocity, fluidUv).xy * uFluidTexel * uSize;
    ink = texture(tInk, fluidUv).x;
  }
  float horizon = mix(8.0, 0.5, uPerspective);
  float depth = (1.0 + horizon) / (v + horizon);
  vec2 world = vec2((center.x - uSize.x * 0.5) / uSize.y * depth, (depth - 1.0) * horizon * 2.2);
  world -= flow * 0.00018 * depth; world /= max(uScale, 0.05);
  float meander = 0.55 * sin(dot(world, vec2(0.23, 0.41)) * 0.9 + uTime * 0.13) + 0.3 * sin(dot(world, vec2(-0.37, 0.19)) * 1.4 - uTime * 0.09);
  float steep = uChop * 0.45, height = 0.0, total = 0.0;
  for (int i = 0; i < 4; i++) {
    float angle = uDirection + TURN[i]; vec2 heading = vec2(cos(angle), sin(angle));
    float k = 6.2831853 / LENGTH[i]; float omega = sqrt(9.81 * k) * 0.35;
    float theta = k * dot(world, heading) - omega * uTime + SHIFT[i] + meander * (0.6 + 0.3 * float(i));
    height += HEIGHT[i] * (cos(theta) + steep * cos(2.0 * theta)); total += HEIGHT[i] * (1.0 + steep);
  }
  float level = clamp(0.5 + 0.5 * height / (total * 0.85), 0.0, 1.0);
  float crest = smoothstep(0.6, 1.0, level); float glintVal = crest * crest * uGlint;
  float haze = mix(1.0, 1.0 - uFog, pow(1.0 - v, 1.4));
  float light = (pow(level, uContrast) + glintVal * 0.8) * haze;
  float glow = 1.0 - exp(-max(ink, 0.0) * uInk * 1.6);
  light = 1.0 - (1.0 - clamp(light, 0.0, 1.0)) * (1.0 - glow);
  float front = uIntro * 1.35; float reveal = 1.0 - smoothstep(front - 0.35, front, v);
  float sweep = exp(-pow((v - front + 0.22) / 0.07, 2.0)) * (1.0 - uIntro);
  light = (light + sweep * 0.8) * reveal; light = max(light, 0.045 * reveal);
  float span = mix(1.0 - uStretch, 1.0, level) + glow * 0.3;
  span = clamp(span, 0.08, 1.0) * mix(0.1, 1.0, reveal);
  float tint = clamp(max(glintVal * 1.4, glow * 0.9) + sweep, 0.0, 1.0);
  float lean = clamp(flow.x / 1400.0, -1.0, 1.0) * uLean * reveal;
  fragColor = vec4(clamp(light, 0.0, 1.0), span, tint, 0.5 + 0.5 * lean);
}`;

    const slatFragment = `#version 300 es
precision highp float;
uniform sampler2D tField; uniform vec2 uSize; uniform float uDpr; uniform vec4 uGrid;
uniform vec2 uOrigin; uniform vec2 uSlat; uniform float uRound; uniform float uTilt;
uniform vec3 uColor; uniform vec3 uGlintColor; uniform vec4 uBackground; out vec4 fragColor;
float pill(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
  vec2 p = vec2(gl_FragCoord.x, uSize.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 local = p - uOrigin; vec2 cell = floor(local / uGrid.zw);
  vec4 background = vec4(uBackground.rgb * uBackground.a, uBackground.a);
  vec4 slat = vec4(0.0); int reach = uTilt > 0.0 ? 1 : 0;
  for (int dx = -1; dx <= 1; dx++) {
    if (abs(dx) > reach) continue;
    vec2 neighbour = cell + vec2(float(dx), 0.0);
    if (neighbour.x < 0.0 || neighbour.y < 0.0 || neighbour.x >= uGrid.x || neighbour.y >= uGrid.y) continue;
    vec4 field = texelFetch(tField, ivec2(int(neighbour.x), int(uGrid.y - 1.0 - neighbour.y)), 0);
    vec2 offset = local - neighbour * uGrid.zw - uSlat * 0.5;
    float angle = (field.a - 0.5) * 2.0 * uTilt;
    float c = cos(angle); float s = sin(angle);
    vec2 turned = vec2(c * offset.x + s * offset.y, c * offset.y - s * offset.x);
    vec2 halfSize = vec2(uSlat.x * 0.5, uSlat.y * 0.5 * field.g);
    float radius = uRound * min(halfSize.x, halfSize.y);
    float alpha = clamp(0.5 - pill(turned, halfSize, radius) * uDpr, 0.0, 1.0) * field.r;
    if (alpha > slat.a) slat = vec4(mix(uColor, uGlintColor, field.b) * alpha, alpha);
  }
  fragColor = slat + background * (1.0 - slat.a);
}`;

    // --- CONFIGURATION (Tailored to Peer-2-Peer PRO) ---
    const parseColor = (value, fallback) => {
      try {
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.fillStyle = value;
        const resolved = ctx.fillStyle;
        if (resolved.startsWith('#')) {
          const n = parseInt(resolved.slice(1), 16);
          return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255, 1];
        }
        const parts = resolved.match(/[\d.]+/g);
        return [Number(parts[0]) / 255, Number(parts[1]) / 255, Number(parts[2]) / 255, parts[3] ? Number(parts[3]) : 1];
      } catch { return fallback; }
    };

    const settings = {
      color: parseColor('#32cd32', [0.196, 0.804, 0.196, 1]), // --pro-green
      glintColor: parseColor('#ffffff', [1, 1, 1, 1]),
      backgroundColor: parseColor('#000033', [0, 0, 0.2, 1]), // --navy-bg
      slatWidth: 10, slatHeight: 25, gap: 3, roundness: 0.75,
      scale: 1.5, speed: still ? 0 : 0.6, direction: 250, chop: 0.55,
      stretch: 0, glint: 0.7, contrast: 1.25, perspective: 0.55, fog: 0.55,
      interactive: true, cursorStrength: 1, cursorSize: 40, swirl: 0, trail: 1.4, lean: 0,
      intro: !still, introDuration: 1.5, paused: false
    };

    // --- OGL SETUP (Condensed for brevity, mirrors React logic) ---
    const geometry = new Triangle(gl);
    const blank = new Texture(gl);
    let fieldTarget = new RenderTarget(gl, { width: 1, height: 1, depth: false, minFilter: gl.NEAREST, magFilter: gl.NEAREST });
    
    const fieldUniforms = { uSize: { value: [1, 1] }, uGrid: { value: [1, 1, 1, 1] }, uOrigin: { value: [0, 0] }, uSlat: { value: [1, 1] }, uTime: { value: 0 }, uScale: { value: settings.scale }, uDirection: { value: (settings.direction * Math.PI) / 180 }, uChop: { value: settings.chop }, uStretch: { value: settings.stretch }, uGlint: { value: settings.glint }, uContrast: { value: settings.contrast }, uPerspective: { value: settings.perspective }, uFog: { value: settings.fog }, uIntro: { value: 0 }, tVelocity: { value: blank }, tInk: { value: blank }, uFluidTexel: { value: [1, 1] }, uFluid: { value: 0 }, uInk: { value: settings.cursorStrength }, uLean: { value: settings.lean } };
    const fieldMesh = new Mesh(gl, { geometry, program: new Program(gl, { vertex: passVertex, fragment: fieldFragment, uniforms: fieldUniforms, depthTest: false, depthWrite: false }) });

    const slatUniforms = { tField: { value: fieldTarget.texture }, uSize: { value: [1, 1] }, uDpr: { value: 1 }, uGrid: { value: [1, 1, 1, 1] }, uOrigin: { value: [0, 0] }, uSlat: { value: [1, 1] }, uRound: { value: settings.roundness }, uTilt: { value: 0 }, uColor: { value: settings.color.slice(0, 3) }, uGlintColor: { value: settings.glintColor.slice(0, 3) }, uBackground: { value: settings.backgroundColor } };
    const slatMesh = new Mesh(gl, { geometry, program: new Program(gl, { vertex: passVertex, fragment: slatFragment, uniforms: slatUniforms, depthTest: false, depthWrite: false }) });

    let width = 1, height = 1, raf = 0, last = performance.now(), time = 0, introClock = 0, visible = true, alive = true;
    
    const applyResize = () => {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      renderer.dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setSize(width, height);
      const pitchX = settings.slatWidth + settings.gap;
      const pitchY = settings.slatHeight + settings.gap;
      const cols = Math.min(2048, Math.ceil((width + settings.gap) / pitchX) + 1);
      const rows = Math.min(2048, Math.ceil((height + settings.gap) / pitchY) + 1);
      const originX = (width - (cols * pitchX - settings.gap)) / 2;
      const originY = (height - (rows * pitchY - settings.gap)) / 2;
      
      if (fieldTarget.width !== cols || fieldTarget.height !== rows) {
        gl.deleteFramebuffer(fieldTarget.buffer); gl.deleteTexture(fieldTarget.texture.texture);
        fieldTarget = new RenderTarget(gl, { width: cols, height: rows, depth: false, minFilter: gl.NEAREST, magFilter: gl.NEAREST });
        slatUniforms.tField.value = fieldTarget.texture;
      }
      fieldUniforms.uSize.value = [width, height];
      fieldUniforms.uGrid.value = [cols, rows, pitchX, pitchY];
      fieldUniforms.uOrigin.value = [originX, originY];
      fieldUniforms.uSlat.value = [settings.slatWidth, settings.slatHeight];
      slatUniforms.uSize.value = [width, height];
      slatUniforms.uDpr.value = renderer.dpr;
      slatUniforms.uGrid.value = [cols, rows, pitchX, pitchY];
      slatUniforms.uOrigin.value = [originX, originY];
      slatUniforms.uSlat.value = [settings.slatWidth, settings.slatHeight];
    };

    const frame = (now) => {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      if (!settings.paused && !still) time += dt * settings.speed;
      introClock = settings.intro && !still ? introClock + dt / Math.max(0.2, settings.introDuration) : 1;
      const introEase = Math.min(introClock, 1);
      
      fieldUniforms.uTime.value = time;
      fieldUniforms.uIntro.value = introEase;
      renderer.render({ scene: fieldMesh, target: fieldTarget });
      renderer.render({ scene: slatMesh });
    };

    window.addEventListener('resize', applyResize);
    applyResize();
    raf = requestAnimationFrame(frame);

    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
      alive = false;
      cancelAnimationFrame(raf);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    });

  } catch (error) {
    console.warn('MicroSlats background failed to load (WebGL2 or OGL issue):', error);
  }
}

// ============================================
// UPDATED BACKGROUND INITIALIZATION
// ============================================
function initializeBackgroundFX() {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelector('.hero-visual')?.remove();
  
  // 1. Initialize the full MicroSlats background
  initMicroSlatsBackground(still);

  // 2. Add floating study icons on top of the slats
  const layer = document.createElement('div');
  layer.className = 'bg-fx page'; // 'page' class ensures it's fixed and layered correctly
  layer.setAttribute('aria-hidden', 'true');
  const icons = ['fa-book', 'fa-book-open', 'fa-pencil', 'fa-ruler', 'fa-calculator', 'fa-graduation-cap', 'fa-lightbulb', 'fa-flask', 'fa-atom', 'fa-globe', 'fa-microscope', 'fa-palette'];
  const rand = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 18; i++) {
    const el = document.createElement('i');
    el.className = `fas ${icons[i % icons.length]} fx-toy`;
    el.style.left = `${(i * 37) % 95}%`;
    el.style.fontSize = `${rand(1.3, 2.8)}rem`;
    el.style.animationDuration = `${rand(16, 30)}s`;
    el.style.animationDelay = `${-rand(0, 30)}s`;
    layer.appendChild(el);
  }
  document.body.prepend(layer);
}

/**
Fill in the hero name, ID, school and grade
*/
function initializeHeroDetails() {
const set = (id, value) => {
const el = document.getElementById(id);
if (el && value) el.textContent = value;
};
set('heroStudentName', sessionStorage.getItem('p2p_name'));
set('studentIdDisplay', sessionStorage.getItem('p2p_userId'));
set('studentSchoolDisplay', sessionStorage.getItem('p2p_school'));
set('studentGradeDisplay', sessionStorage.getItem('p2p_grade'));
}
const API_BASE = "https://schools.buhle-1ce.workers.dev";
async function apiGet(path) {
const token = sessionStorage.getItem('p2p_sessionToken');
if (!token) return null;
try {
const res = await fetch(API_BASE + path, { headers: { Authorization: `Bearer ${token}` } });
return res.ok ? await res.json() : null;
} catch (e) {
console.error('Request failed:', path, e);
return null;
}
}
async function fetchStudentProfile() {
const data = await apiGet('/api/student/profile');
if (!data || !data.success || !data.student) return;
const st = data.student;
sessionStorage.setItem('p2p_name', st.fullName || 'Student');
sessionStorage.setItem('p2p_email', st.email || '');
sessionStorage.setItem('p2p_grade', st.grade || 'Learner');
sessionStorage.setItem('p2p_userId', st.uniqueId || '');
sessionStorage.setItem('p2p_school', st.schoolCode || '');
initializeStudentInfo();
initializeHeroDetails();
}
async function checkNotifications() {
const data = await apiGet('/api/student/notifications');
const badge = document.getElementById('notifBadge');
if (data && badge) badge.style.display = data.count > 0 ? 'block' : 'none';
}
// ============================================
// DOM READY INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', function () {
// Check authentication
if (!checkAuthentication()) return;
initializeBackgroundFX();
// Initialize all components
 initializeStudentInfo();
 initializeHeroDetails();
 fetchStudentProfile();
 checkNotifications();
 initializeScrollAnimations();
 initializeProgressBars();
 initializeMobileMenuClickOutside();
 initializeMobileMenuLinkClicks();
 initializeSmoothScroll();
 initializeCardLoadingStates();
 initializeFloatingElements();
 // Add page load animation
 document.body.classList.add('page-loaded');
 // Show welcome message
 const studentName = sessionStorage.getItem('p2p_name') || 'Student';
 setTimeout(() => {
     showMessage(`Welcome back, ${studentName}!`, "success");
 }, 500);
 // Log initialization complete
 console.log('Student Portal initialized successfully');
});
// ============================================
// WINDOW LOAD EVENTS
// ============================================
window.addEventListener('load', function () {
// Remove any loading screens
const loadingScreen = document.getElementById('loadingScreen');
if (loadingScreen) {
loadingScreen.style.opacity = '0';
setTimeout(() => {
loadingScreen.remove();
}, 300);
}
});
// ============================================
// KEYBOARD SHORTCUTS
// ============================================
document.addEventListener('keydown', function (e) {
// Press 'M' to toggle mobile menu (for testing)
if (e.key === 'm' || e.key === 'M') {
if (window.innerWidth <= 768) {
toggleMobileMenu();
}
}
// Press 'L' to logout (for testing)
if (e.key === 'l' || e.key === 'L') {
    if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        logout();
    }
}
// Press 'Escape' to close mobile menu
if (e.key === 'Escape') {
    closeMobileMenu();
}
});
// ============================================
// RESIZE HANDLER
// ============================================
let resizeTimer;
window.addEventListener('resize', function () {
clearTimeout(resizeTimer);
resizeTimer = setTimeout(() => {
// Close mobile menu on resize to desktop
if (window.innerWidth > 768) {
closeMobileMenu();
}
}, 250);
});
// ============================================
// ERROR HANDLING
// ============================================
window.addEventListener('error', function (e) {
console.error('Student Portal Error:', e.message);
// Don't show error messages to users in production
// showMessage("An error occurred. Please refresh the page.", "error");
});
// ============================================
// PERFORMANCE OPTIMIZATION
// ============================================
// Lazy load images
if ('loading' in HTMLImageElement.prototype) {
const images = document.querySelectorAll('img[loading="lazy"]');
images.forEach(img => {
img.src = img.dataset.src;
});
} else {
// Fallback for browsers that don't support lazy loading
const script = document.createElement('script');
script.src = 'https://cdnjs.cloudflare.com/ajax/libs/lazysizes/5.3.2/lazysizes.min.js';
document.body.appendChild(script);
}
// ============================================
// SERVICE WORKER REGISTRATION (Optional PWA)
// ============================================
if ('serviceWorker' in navigator) {
window.addEventListener('load', () => {
// Uncomment to enable service worker
// navigator.serviceWorker.register('/sw.js')
//     .then(registration => {
//         console.log('ServiceWorker registration successful');
//     })
//     .catch(err => {
//         console.log('ServiceWorker registration failed: ', err);
//     });
});
}
// ============================================
// ANALYTICS TRACKING (Optional)
// ============================================
function trackPageView(pageName) {
// Add your analytics tracking code here
console.log(`Page view tracked: ${pageName}`);
}
function trackEvent(category, action, label) {
// Add your event tracking code here
console.log(`Event tracked: ${category} - ${action} - ${label}`);
}
// Track initial page view
trackPageView('Student Portal Dashboard');
