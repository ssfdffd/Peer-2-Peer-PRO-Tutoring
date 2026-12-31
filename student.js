// ============================================
// STUDENT PORTAL - COMPLETE JAVASCRIPT
// Peer-2-Peer PRO | Mobile-First Design
// ============================================

const API_BASE = "https://schools.buhle-1ce.workers.dev";

// ============================================
// UTILITY FUNCTIONS
// ============================================
function showMessage(message, type = "info") {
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

    let icon = 'fa-info-circle';
    switch (type) {
        case 'success': messageDiv.style.background = 'linear-gradient(135deg, #10b981, #059669)'; icon = 'fa-check-circle'; break;
        case 'error': messageDiv.style.background = 'linear-gradient(135deg, #ef4444, #dc2626)'; icon = 'fa-exclamation-circle'; break;
        case 'info': messageDiv.style.background = 'linear-gradient(135deg, #3b82f6, #2563eb)'; icon = 'fa-info-circle'; break;
        case 'warning': messageDiv.style.background = 'linear-gradient(135deg, #f59e0b, #d97706)'; icon = 'fa-exclamation-triangle'; break;
        default: messageDiv.style.background = 'linear-gradient(135deg, #3b82f6, #2563eb)';
    }
    const iconSpan = document.createElement('i');
    iconSpan.className = `fas ${icon}`;
    messageDiv.insertBefore(iconSpan, messageDiv.firstChild);
    messageContainer.appendChild(messageDiv);

    setTimeout(() => {
        messageDiv.style.animation = 'slideOut 0.3s ease-out forwards';
        setTimeout(() => {
            if (messageDiv.parentNode) messageDiv.parentNode.removeChild(messageDiv);
            if (messageContainer.children.length === 0) messageContainer.remove();
        }, 300);
    }, 3000);
}

(function addMessageAnimations() {
    const existingStyle = document.getElementById('messageAnimations');
    if (existingStyle) return;
    const style = document.createElement('style');
    style.id = 'messageAnimations';
    style.textContent = `@keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } } @keyframes slideOut { from { transform: translateX(0); opacity: 1; } to { transform: translateX(100%); opacity: 0; } }`;
    document.head.appendChild(style);
})();

// ============================================
// FEATURE NAVIGATION FUNCTIONS
// ============================================
function openLiveClasses() { showMessage("Opening Live Classes...", "info"); setTimeout(() => { window.location.href = "student-live-classes.html"; }, 500); }
function openStudyMaterials() { showMessage("Loading Study Materials...", "info"); setTimeout(() => { window.location.href = "student-materials.html"; }, 500); }
function openPracticeTests() { showMessage("Launching Practice Tests...", "info"); setTimeout(() => { window.location.href = "student-tests.html"; }, 500); }
function openStudyGroups() { showMessage("Joining Study Groups...", "info"); setTimeout(() => { window.location.href = "student-groups.html"; }, 500); }
function openForum() { showMessage("Opening Student Forum...", "info"); setTimeout(() => { window.location.href = "forum.html"; }, 500); }
function openShareNotes() { showMessage("Opening Note Sharing...", "info"); setTimeout(() => { window.location.href = "student-upload.html"; }, 500); }
function openProgressTracker() { showMessage("Loading Progress Tracker...", "info"); setTimeout(() => { window.location.href = "student-progress.html"; }, 500); }
function openTutoringRequests() { showMessage("Opening Tutoring Requests...", "info"); setTimeout(() => { window.location.href = "student-tutoring.html"; }, 500); }
function openResourceLibrary() { showMessage("Accessing Resource Library...", "info"); setTimeout(() => { window.location.href = "student-library.html"; }, 500); }

// ============================================
// QUICK ACTION FUNCTIONS
// ============================================
function quickJoinClass() {
    showMessage("Finding available classes...", "info");
    setTimeout(() => {
        const availableRooms = ["P2P-Live-Math101", "P2P-Live-Science202"];
        if (availableRooms.length > 0) window.location.href = `student-live.html?room=${availableRooms[0]}`;
        else showMessage("No classes available at the moment", "error");
    }, 1000);
}
function quickUpload() {
    const fileInput = document.createElement('input');
    fileInput.type = 'file'; fileInput.accept = '.pdf,.doc,.docx,.txt,.jpg,.png';
    fileInput.onchange = (e) => { if (e.target.files[0]) showMessage(`Uploading ${e.target.files[0].name}...`, "info"); };
    fileInput.click();
}
function quickAsk() {
    const question = prompt("What would you like to ask?");
    if (question && question.trim()) showMessage("Question posted to forum!", "success");
}
function quickSchedule() { showMessage("Opening tutor scheduling...", "info"); setTimeout(() => { window.location.href = "student-schedule.html"; }, 500); }
function quickGrades() { showMessage("Loading your grades...", "info"); setTimeout(() => { showMessage("Average: 85% | Top Subject: Mathematics (92%)", "success"); }, 1500); }
function quickDownload() { showMessage("Preparing all resources for download...", "info"); setTimeout(() => { showMessage("Download started!", "success"); }, 2000); }

// ============================================
// SEARCH FUNCTIONALITY
// ============================================
function filterFeatures() {
    const searchInput = document.getElementById('globalSearch');
    if (!searchInput) return;
    const searchTerm = searchInput.value.toLowerCase().trim();
    document.querySelectorAll('.feature-card, .quick-action-card').forEach(card => {
        if (card.textContent.toLowerCase().includes(searchTerm) || searchTerm === '') {
            card.style.display = 'flex'; card.classList.add('animate__animated', 'animate__fadeIn');
        } else { card.style.display = 'none'; }
    });
}

// ============================================
// MOBILE MENU FUNCTIONALITY
// ============================================
function toggleMobileMenu() {
    const mobileMenu = document.getElementById('mobileMenu');
    const toggleIcon = document.querySelector('.mobile-menu-toggle i');
    if (mobileMenu && toggleIcon) {
        mobileMenu.classList.toggle('active');
        if (mobileMenu.classList.contains('active')) {
            toggleIcon.classList.remove('fa-bars'); toggleIcon.classList.add('fa-times');
            document.body.style.overflow = 'hidden';
        } else {
            toggleIcon.classList.remove('fa-times'); toggleIcon.classList.add('fa-bars');
            document.body.style.overflow = '';
        }
    }
}
function closeMobileMenu() {
    const mobileMenu = document.getElementById('mobileMenu');
    const toggleIcon = document.querySelector('.mobile-menu-toggle i');
    if (mobileMenu && toggleIcon) {
        mobileMenu.classList.remove('active');
        toggleIcon.classList.remove('fa-times'); toggleIcon.classList.add('fa-bars');
        document.body.style.overflow = '';
    }
}

// ============================================
// LOGOUT FUNCTIONALITY
// ============================================
function logout() {
    if (confirm("Are you sure you want to logout?")) {
        const logoutBtn = document.querySelector('.logout-minimal');
        if (logoutBtn) {
            logoutBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging out...';
            logoutBtn.disabled = true; logoutBtn.style.cursor = 'not-allowed'; logoutBtn.style.opacity = '0.7';
        }
        sessionStorage.clear(); localStorage.clear();
        showMessage("Logging out successfully...", "success");
        setTimeout(() => { window.location.href = "login.html"; }, 1000);
    }
}

// ============================================
// FETCH STUDENT PROFILE
// ============================================
async function fetchStudentProfile() {
    try {
        const token = sessionStorage.getItem("p2p_sessionToken");
        if (!token) return null;
        
        const res = await fetch(`${API_BASE}/api/student/profile`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        
        if (res.ok) {
            const data = await res.json();
            if (data.success && data.student) {
                // Store student info in sessionStorage
                sessionStorage.setItem('p2p_name', data.student.fullName || 'Student');
                sessionStorage.setItem('p2p_email', data.student.email || '');
                sessionStorage.setItem('p2p_grade', data.student.grade || 'Learner');
                sessionStorage.setItem('p2p_userId', data.student.uniqueId || '');
                sessionStorage.setItem('p2p_school', data.student.schoolCode || '');
                return data.student;
            }
        }
    } catch (e) {
        console.error("Failed to fetch student profile", e);
    }
    return null;
}

// ============================================
// NOTIFICATION CHECK
// ============================================
async function checkNotifications() {
    try {
        const token = sessionStorage.getItem("p2p_sessionToken");
        if (!token) return;
        const res = await fetch(`${API_BASE}/api/student/notifications`, {
            headers: { "Authorization": `Bearer ${token}` }
        });
        if (res.ok) {
            const data = await res.json();
            const badge = document.getElementById("notifBadge");
            if (badge) badge.style.display = (data.count > 0) ? "block" : "none";
        }
    } catch (e) { console.error("Failed to check notifications", e); }
}

// ============================================
// INITIALIZATION FUNCTIONS
// ============================================
function initializeStudentInfo() {
    const studentName = sessionStorage.getItem('p2p_name') || 'Student';
    const studentGrade = sessionStorage.getItem('p2p_grade') || 'Learner';
    const studentId = sessionStorage.getItem('p2p_userId') || 'ST0000';
    const studentSchool = sessionStorage.getItem('p2p_school') || 'My School';

    const nameDisplay = document.getElementById('studentNameDisplay');
    const heroName = document.getElementById('heroStudentName');
    const avatar = document.getElementById('studentAvatar');
    const mobileName = document.getElementById('mobileStudentName');
    const mobileAvatar = document.getElementById('mobileAvatar');

    if (nameDisplay) nameDisplay.textContent = studentName;
    if (heroName) heroName.textContent = studentName;
    if (avatar) avatar.textContent = studentName.charAt(0).toUpperCase();
    if (mobileName) mobileName.textContent = studentName;
    if (mobileAvatar) mobileAvatar.textContent = studentName.charAt(0).toUpperCase();

    document.querySelectorAll('.user-role, .mobile-user-role').forEach(role => { role.textContent = studentGrade; });
    
    const idDisplay = document.getElementById('studentIdDisplay');
    const schoolDisplay = document.getElementById('studentSchoolDisplay');
    const gradeDisplay = document.getElementById('studentGradeDisplay');
    if (idDisplay) idDisplay.textContent = studentId;
    if (schoolDisplay) schoolDisplay.textContent = studentSchool;
    if (gradeDisplay) gradeDisplay.textContent = studentGrade;
}

function initializeCardAnimations() {
    document.querySelectorAll('.feature-card, .quick-action-card, .activity-item').forEach(card => {
        card.addEventListener('mouseenter', () => { card.style.transform = 'translateY(-8px)'; });
        card.addEventListener('mouseleave', () => { card.style.transform = 'translateY(0)'; });
        card.addEventListener('touchstart', () => { card.style.transform = 'scale(0.98)'; });
        card.addEventListener('touchend', () => { card.style.transform = 'translateY(-8px)'; });
    });
}

function initializeScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('animate-in'); observer.unobserve(entry.target); } });
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });
    document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
}

function initializeProgressBars() {
    const progressObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const width = entry.target.style.width;
                entry.target.style.width = '0';
                setTimeout(() => { entry.target.style.width = width; }, 100);
                progressObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.5 });
    document.querySelectorAll('.progress-fill').forEach(bar => progressObserver.observe(bar));
}

function initializeMobileMenuClickOutside() {
    document.addEventListener('click', function (e) {
        const mobileMenu = document.getElementById('mobileMenu');
        const toggle = document.querySelector('.mobile-menu-toggle');
        if (mobileMenu && mobileMenu.classList.contains('active')) {
            if (!mobileMenu.contains(e.target) && !toggle.contains(e.target)) closeMobileMenu();
        }
    });
}

function initializeMobileMenuLinkClicks() {
    document.querySelectorAll('.mobile-menu .nav-link').forEach(link => {
        link.addEventListener('click', () => { closeMobileMenu(); });
    });
}

function initializeSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const href = this.getAttribute('href');
            if (href !== '#') {
                e.preventDefault();
                const target = document.querySelector(href);
                if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });
}

function initializeCardLoadingStates() {
    document.querySelectorAll('.feature-card[onclick]').forEach(card => {
        card.addEventListener('click', function () {
            this.style.pointerEvents = 'none'; this.style.opacity = '0.7';
            setTimeout(() => { this.style.pointerEvents = ''; this.style.opacity = ''; }, 2000);
        });
    });
}

function initializeFloatingElements() {
    document.querySelectorAll('.floating-element').forEach(element => {
        element.addEventListener('mouseenter', () => { element.style.animationPlayState = 'paused'; });
        element.addEventListener('mouseleave', () => { element.style.animationPlayState = 'running'; });
    });
}

function checkAuthentication() {
    const userName = sessionStorage.getItem('p2p_name');
    if (!userName) {
        showMessage("Please login to access the student portal", "warning");
        setTimeout(() => { window.location.href = "login.html"; }, 1500);
        return false;
    }
    return true;
}

// ============================================
// DOM READY INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', async function () {
    if (!checkAuthentication()) return;
    
    // Fetch student profile first to ensure we have latest data
    await fetchStudentProfile();
    
    initializeStudentInfo();
    initializeCardAnimations();
    initializeScrollAnimations();
    initializeProgressBars();
    initializeMobileMenuClickOutside();
    initializeMobileMenuLinkClicks();
    initializeSmoothScroll();
    initializeCardLoadingStates();
    initializeFloatingElements();
    
    // Check and update notification badge
    checkNotifications();

    document.body.classList.add('page-loaded');
    const studentName = sessionStorage.getItem('p2p_name') || 'Student';
    setTimeout(() => { showMessage(`Welcome back, ${studentName}!`, "success"); }, 500);
    console.log('Student Portal initialized successfully');
});

window.addEventListener('load', function () {
    const loadingScreen = document.getElementById('loadingScreen');
    if (loadingScreen) {
        loadingScreen.style.opacity = '0';
        setTimeout(() => { loadingScreen.remove(); }, 300);
    }
});

document.addEventListener('keydown', function (e) {
    if ((e.key === 'm' || e.key === 'M') && window.innerWidth <= 768) toggleMobileMenu();
    if ((e.key === 'l' || e.key === 'L') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); logout(); }
    if (e.key === 'Escape') closeMobileMenu();
});

let resizeTimer;
window.addEventListener('resize', function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (window.innerWidth > 768) closeMobileMenu(); }, 250);
});

window.addEventListener('error', function (e) { console.error('Student Portal Error:', e.message); });

if ('loading' in HTMLImageElement.prototype) {
    document.querySelectorAll('img[loading="lazy"]').forEach(img => { img.src = img.dataset.src; });
} else {
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/lazysizes/5.3.2/lazysizes.min.js';
    document.body.appendChild(script);
}

function trackPageView(pageName) { console.log(`Page view tracked: ${pageName}`); }
function trackEvent(category, action, label) { console.log(`Event tracked: ${category} - ${action} - ${label}`); }
trackPageView('Student Portal Dashboard');
