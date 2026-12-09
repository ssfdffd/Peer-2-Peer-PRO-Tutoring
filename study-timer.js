// ============================================================
// PEER-2-Peer PRO | Study Timer & Tools Engine (Final)
// ============================================================

document.addEventListener('DOMContentLoaded', () => {
  initBackground();
  initTimer();
  initAudio();
  initNotepad();
  initWhiteboard();
  initTabs();
  initCleanup();
});

// ---------- 1. TIMER ENGINE ----------
const techniques = {
  pomodoro: { work: 25, shortBreak: 5, longBreak: 15, cycles: 4 },
  '52-17':  { work: 52, shortBreak: 17, cycles: 1 },
  '90-min': { work: 90, shortBreak: 20, cycles: 1 },
  flowtime: { mode: 'countup' },
  custom:   { work: 25, shortBreak: 5, cycles: 1 }
};

let timerState = {
  tech: 'pomodoro',
  visual: 'hourglass',
  timeLeft: 25 * 60,
  totalTime: 25 * 60,
  isRunning: false,
  isBreak: false,
  cycle: 1,
  interval: null,
  lastTickAt: 0
};

// Returns 0..1 representing "phase fullness"
// countdown: 1 -> 0 (drains)
// countup:   0 -> 1 (fills, capped at 60 min)
function getProgress() {
  if (techniques[timerState.tech].mode === 'countup') {
    return Math.min(timerState.timeLeft / (60 * 60), 1);
  }
  if (timerState.totalTime <= 0) return 0;
  return Math.max(0, Math.min(1, timerState.timeLeft / timerState.totalTime));
}

function initTimer() {
  const techBtns = document.querySelectorAll('#techniqueGrid .opt-btn');
  const visBtns  = document.querySelectorAll('#visualGrid .opt-btn');

  techBtns.forEach(btn => btn.addEventListener('click', () => {
    techBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    timerState.tech = btn.dataset.tech;
    savePrefs();
    resetTimer();
  }));

  visBtns.forEach(btn => btn.addEventListener('click', () => {
    visBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    timerState.visual = btn.dataset.vis;
    savePrefs();
    setActiveVisual();
    updateVisual(getProgress());
  }));

  document.getElementById('btnStart').addEventListener('click', startTimer);
  document.getElementById('btnPause').addEventListener('click', pauseTimer);
  document.getElementById('btnReset').addEventListener('click', resetTimer);

  // Restore preferences
  restorePrefs();

  resetTimer();
}

function savePrefs() {
  try {
    localStorage.setItem('p2p_timer_prefs', JSON.stringify({
      tech: timerState.tech,
      visual: timerState.visual
    }));
  } catch (e) { /* ignore */ }
}

function restorePrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem('p2p_timer_prefs') || '{}');
    if (saved.tech && techniques[saved.tech]) {
      timerState.tech = saved.tech;
      document.querySelectorAll('#techniqueGrid .opt-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.tech === saved.tech);
      });
    }
    if (saved.visual) {
      timerState.visual = saved.visual;
      document.querySelectorAll('#visualGrid .opt-btn').forEach(b => {
        b.classList.toggle('active', b.dataset.vis === saved.visual);
      });
    }
  } catch (e) { /* ignore */ }
}

function startTimer() {
  if (timerState.isRunning) return;
  timerState.isRunning = true;
  timerState.lastTickAt = Date.now();
  document.getElementById('btnStart').disabled = true;
  document.getElementById('btnPause').disabled = false;
  timerState.interval = setInterval(tick, 250);
}

function pauseTimer() {
  timerState.isRunning = false;
  if (timerState.interval) {
    clearInterval(timerState.interval);
    timerState.interval = null;
  }
  document.getElementById('btnStart').disabled = false;
  document.getElementById('btnPause').disabled = true;
}

function resetTimer() {
  pauseTimer();
  const tech = techniques[timerState.tech];

  if (tech.mode === 'countup') {
    timerState.totalTime = 0;
    timerState.timeLeft = 0;
    timerState.isBreak = false;
    timerState.cycle = 1;
    document.getElementById('timeDisplay').textContent = "00:00";
    document.getElementById('statusText').textContent = "Flowtime (Counting Up)";
  } else {
    timerState.timeLeft = tech.work * 60;
    timerState.totalTime = tech.work * 60;
    timerState.isBreak = false;
    timerState.cycle = 1;
    document.getElementById('statusText').textContent = "Focus Time";
  }
  updateDisplay();
  setActiveVisual();
  updateVisual(getProgress());
}

// Wall-clock based tick to avoid drift
function tick() {
  const now = Date.now();
  const elapsed = Math.floor((now - timerState.lastTickAt) / 1000);
  if (elapsed < 1) return;

  if (techniques[timerState.tech].mode === 'countup') {
    timerState.timeLeft += elapsed;
    timerState.lastTickAt += elapsed * 1000;
    updateDisplay();
    updateVisual(getProgress());
    return;
  }

  timerState.timeLeft -= elapsed;
  timerState.lastTickAt += elapsed * 1000;

  if (timerState.timeLeft <= 0) {
    timerState.timeLeft = 0;
    updateDisplay();
    updateVisual(0);
    handleTimerEnd();
    return;
  }
  updateDisplay();
  updateVisual(getProgress());
}

function handleTimerEnd() {
  pauseTimer();
  playChime();
  const tech = techniques[timerState.tech];

  if (!timerState.isBreak) {
    timerState.isBreak = true;
    const isLong = tech.cycles > 1 && (timerState.cycle % tech.cycles === 0);
    const breakMins = isLong ? (tech.longBreak || tech.shortBreak) : tech.shortBreak;
    timerState.timeLeft = breakMins * 60;
    timerState.totalTime = breakMins * 60;
    document.getElementById('statusText').textContent = isLong ? "Long Break" : "Short Break";
    timerState.cycle++;
  } else {
    timerState.isBreak = false;
    timerState.timeLeft = tech.work * 60;
    timerState.totalTime = tech.work * 60;
    document.getElementById('statusText').textContent = "Focus Time";
  }

  updateDisplay();
  updateVisual(getProgress());
  startTimer(); // auto-start next phase
}

function updateDisplay() {
  const m = Math.floor(timerState.timeLeft / 60);
  const s = timerState.timeLeft % 60;
  const txt = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  const el = document.getElementById('timeDisplay');
  if (el) el.textContent = txt;
  document.title = `${txt} - Study Timer`;
}

function playChime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g); g.connect(ctx.destination);
    o.type = 'sine';
    o.frequency.setValueAtTime(880, ctx.currentTime);
    o.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.4);
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.6);
    o.start();
    o.stop(ctx.currentTime + 0.65);
  } catch (e) { /* ignore */ }
}

// ---------- 2. VISUAL ENGINE ----------
function setActiveVisual() {
  document.querySelectorAll('.visual-svg, .visual-div').forEach(el => el.classList.remove('active'));
  const el = document.getElementById(`vis-${timerState.visual}`);
  if (el) el.classList.add('active');
}

// percent: 0..1 (1 = full phase remaining / fully filled for countup)
function updateVisual(percent) {
  const p = Math.max(0, Math.min(1, percent));

  if (timerState.visual === 'hourglass') {
    const top = document.getElementById('sand-top');
    const bottom = document.getElementById('sand-bottom');
    if (top) top.setAttribute('transform', `translate(0 ${15 * (1 - p)}) scale(1 ${p})`);
    if (bottom) bottom.setAttribute('transform', `translate(0 ${135 * p}) scale(1 ${Math.max(0.001, 1 - p)})`);
  }
  else if (timerState.visual === 'tree') {
    const trunk = document.getElementById('tree-trunk');
    if (trunk) trunk.style.strokeDashoffset = 40 - (40 * p);
    const leaves = document.getElementById('tree-leaves');
    if (leaves) {
      const leafP = p > 0.3 ? (p - 0.3) / 0.7 : 0;
      leaves.style.opacity = leafP;
      leaves.setAttribute('transform', `translate(50 40) scale(${leafP}) translate(-50 -40)`);
    }
  }
  else if (timerState.visual === 'glass') {
    const water = document.getElementById('water-level');
    if (water) {
      const maxH = 78;
      const h = maxH * p;
      water.setAttribute('height', h);
      water.setAttribute('y', 89 - h);
    }
  }
  else if (timerState.visual === 'melt') {
    const cube = document.querySelector('.ice-cube');
    const puddle = document.querySelector('.puddle');
    if (cube && puddle) {
      cube.style.transform = `scaleY(${Math.max(0.001, p)})`;
      cube.style.opacity = p;
      puddle.style.transform = `scaleX(${Math.min(1, 1 - p + 0.15)})`;
    }
  }
  else if (timerState.visual === 'color') {
    const el = document.getElementById('vis-color');
    if (el) {
      // Green (50,205,50) -> Navy-ish (0,0,255) as phase drains
      const r = Math.round(50 * p);
      const g = Math.round(205 * p);
      const b = Math.round(50 * p + 255 * (1 - p));
      el.style.background = `rgb(${r}, ${g}, ${b})`;
    }
  }
}

// ---------- 3. AUDIO ENGINE ----------
function initAudio() {
  document.querySelectorAll('.vol-slider').forEach(slider => {
    const sound = slider.dataset.sound;
    const audio = document.getElementById(`audio-${sound}`);
    if (!audio) return;

    // Restore saved volume
    try {
      const saved = localStorage.getItem(`p2p_vol_${sound}`);
      if (saved !== null) {
        slider.value = saved;
        audio.volume = parseInt(saved, 10) / 100;
      }
    } catch (e) { /* ignore */ }

    slider.addEventListener('input', (e) => {
      const vol = e.target.value / 100;
      audio.volume = vol;
      try { localStorage.setItem(`p2p_vol_${sound}`, e.target.value); } catch (err) {}
      if (vol > 0 && audio.paused) {
        audio.play().catch(() => {});
      } else if (vol === 0 && !audio.paused) {
        audio.pause();
      }
    });
  });
}

// ---------- 4. NOTEPAD ENGINE (Web Speech API) ----------
function initNotepad() {
  const notepad = document.getElementById('notepad');
  const btnDictate = document.getElementById('btnDictate');
  const status = document.getElementById('dictateStatus');
  if (!notepad || !btnDictate) return;

  notepad.innerHTML = localStorage.getItem('p2p_notepad') || '';
  notepad.addEventListener('input', () => {
    try { localStorage.setItem('p2p_notepad', notepad.innerHTML); } catch (e) {}
  });

  document.getElementById('btnClearNote').addEventListener('click', () => {
    if (confirm('Clear notepad?')) {
      notepad.innerHTML = '';
      localStorage.removeItem('p2p_notepad');
    }
  });

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    btnDictate.disabled = true;
    btnDictate
