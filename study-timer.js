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
    btnDictate.textContent = 'Dictation not supported';
    return;
  }

  const recognition = new SR();
  recognition.continuous = true;
  recognition.interimResults = true;
  recognition.lang = 'en-ZA';

  let manualStop = false;
  let running = false;

  btnDictate.addEventListener('click', () => {
    if (running) {
      manualStop = true;
      try { recognition.stop(); } catch (e) {}
    } else {
      manualStop = false;
      try { recognition.start(); } catch (e) {}
    }
  });

  recognition.onstart = () => {
    running = true;
    btnDictate.innerHTML = '<i class="fas fa-stop"></i> Stop Dictation';
    if (status) status.textContent = 'Listening...';
  };

  recognition.onresult = (event) => {
    let finalTranscript = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript + ' ';
    }
    if (finalTranscript) {
      notepad.innerHTML += finalTranscript;
      try { localStorage.setItem('p2p_notepad', notepad.innerHTML); } catch (e) {}
      notepad.scrollTop = notepad.scrollHeight;
    }
  };

  recognition.onerror = (e) => {
    if (status) status.textContent = 'Error: ' + e.error;
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') manualStop = true;
  };

  recognition.onend = () => {
    running = false;
    btnDictate.innerHTML = '<i class="fas fa-microphone"></i> Dictate';
    if (!manualStop) {
      try { recognition.start(); } catch (e) {
        if (status) status.textContent = '';
      }
    } else {
      if (status) status.textContent = '';
    }
  };
}

// ---------- 5. WHITEBOARD ENGINE ----------
function initWhiteboard() {
  const canvas = document.getElementById('whiteboardCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const container = canvas.parentElement;
  const textInput = document.getElementById('canvasTextInput');
  let snapshotBeforeResize = null;

  function resize() {
    const newW = container.clientWidth;
    const newH = container.clientHeight;
    if (newW === 0 || newH === 0) return;
    if (canvas.width === newW && canvas.height === newH) return;

    if (canvas.width && canvas.height) {
      try { snapshotBeforeResize = ctx.getImageData(0, 0, canvas.width, canvas.height); } catch (e) {}
    }
    canvas.width = newW;
    canvas.height = newH;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, newW, newH);
    if (snapshotBeforeResize) {
      try { ctx.putImageData(snapshotBeforeResize, 0, 0); } catch (e) {}
      snapshotBeforeResize = null;
    }
  }
  resize();
  window.addEventListener('resize', resize);

  let isDrawing = false;
  let lastX = 0, lastY = 0;
  let startX = 0, startY = 0;
  let currentTool = 'brush';
  let color = '#32cd32';
  let size = 5;
  let previewSnapshot = null;

  document.querySelectorAll('.wb-tool').forEach(t => t.addEventListener('click', (e) => {
    document.querySelectorAll('.wb-tool').forEach(b => b.classList.remove('active'));
    const btn = e.currentTarget;
    btn.classList.add('active');
    currentTool = btn.dataset.tool;
    textInput.style.display = currentTool === 'text' ? 'block' : 'none';
  }));

  document.getElementById('wbColor').addEventListener('input', e => color = e.target.value);
  document.getElementById('wbSize').addEventListener('change', e => size = parseInt(e.target.value, 10));

  function getPos(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
      cssX: e.clientX - rect.left,
      cssY: e.clientY - rect.top
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    const { x, y, cssX, cssY } = getPos(e);
    lastX = x; lastY = y; startX = x; startY = y;

    if (currentTool === 'text') {
      textInput.style.left = cssX + 'px';
      textInput.style.top = cssY + 'px';
      textInput.style.display = 'block';
      textInput.focus();
      return;
    }

    isDrawing = true;
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}

    if (currentTool === 'rect' || currentTool === 'circle') {
      try { previewSnapshot = ctx.getImageData(0, 0, canvas.width, canvas.height); } catch (err) {}
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDrawing) return;
    const { x, y } = getPos(e);

    ctx.strokeStyle = currentTool === 'eraser' ? '#fff' : color;
    ctx.lineWidth = size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (currentTool === 'brush' || currentTool === 'eraser') {
      ctx.beginPath();
      ctx.moveTo(lastX, lastY);
      ctx.lineTo(x, y);
      ctx.stroke();
      lastX = x; lastY = y;
    } else if (previewSnapshot) {
      try { ctx.putImageData(previewSnapshot, 0, 0); } catch (err) {}
      if (currentTool === 'rect') {
        ctx.strokeRect(startX, startY, x - startX, y - startY);
      } else if (currentTool === 'circle') {
        const r = Math.hypot(x - startX, y - startY);
        ctx.beginPath();
        ctx.arc(startX, startY, r, 0, 2 * Math.PI);
        ctx.stroke();
      }
    }
  });

  function endDraw(e) {
    if (!isDrawing) return;
    isDrawing = false;
    previewSnapshot = null;
    if (e && e.pointerId !== undefined) {
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    }
  }

  canvas.addEventListener('pointerup', endDraw);
  canvas.addEventListener('pointercancel', endDraw);
  canvas.addEventListener('pointerleave', endDraw);

  textInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const x = parseFloat(textInput.style.left) || 0;
      const y = parseFloat(textInput.style.top) || 0;
      ctx.fillStyle = color;
      ctx.font = `${size * 3}px Inter, sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText(textInput.value, x, y);
      textInput.value = '';
      textInput.style.display = 'none';
    }
    if (e.key === 'Escape') {
      textInput.value = '';
      textInput.style.display = 'none';
    }
  });

  document.getElementById('btnClearCanvas').addEventListener('click', () => {
    if (confirm('Clear whiteboard?')) {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  });

  document.getElementById('btnSaveCanvas').addEventListener('click', () => {
    const link = document.createElement('a');
    link.download = `whiteboard-${Date.now()}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  });
}

// ---------- 6. TABS & BACKGROUND ----------
function initTabs() {
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tool-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      const tab = document.getElementById(`tab-${btn.dataset.tab}`);
      if (tab) tab.classList.add('active');
    });
  });
}

function initBackground() {
  const c = document.getElementById('bgCanvas');
  if (!c) return;
  const x = c.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w, h;
  const mouse = { x: -9999, y: -9999 };
  const syms = ['📚', '✏️', '🎓', '⏳', '🌳', '💧'];
  const particles = [];

  const resize = () => {
    w = c.width = window.innerWidth;
    h = c.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);
  window.addEventListener('mousemove', e => { mouse.x = e.clientX; mouse.y = e.clientY; });

  class P {
    constructor() {
      this.x = Math.random() * w;
      this.y = Math.random() * h;
      this.size = Math.random() * 18 + 14;
      this.vx = (Math.random() - 0.5) * 0.4;
      this.vy = (Math.random() - 0.5) * 0.4;
      this.sym = syms[(Math.random() * syms.length) | 0];
      this.o = Math.random() * 0.15 + 0.05;
    }
    update() {
      const dx = mouse.x - this.x;
      const dy = mouse.y - this.y;
      const d = Math.hypot(dx, dy);
      if (d < 150 && d > 0.1) {
        this.x -= (dx / d) * 1.2;
        this.y -= (dy / d) * 1.2;
      }
      this.x += this.vx;
      this.y += this.vy;
      if (this.x < -30) this.x = w + 30;
      if (this.x > w + 30) this.x = -30;
      if (this.y < -30) this.y = h + 30;
      if (this.y > h + 30) this.y = -30;
    }
    draw() {
      x.globalAlpha = this.o;
      x.font = `${this.size}px Arial`;
      x.fillText(this.sym, this.x, this.y);
    }
  }

  for (let i = 0; i < 22; i++) particles.push(new P());

  function loop() {
    x.clearRect(0, 0, w, h);
    for (let i = 0; i < particles.length; i++) {
      particles[i].update();
      particles[i].draw();
    }
    requestAnimationFrame(loop);
  }
  if (!reduceMotion) loop();
}

// ---------- 7. CLEANUP ----------
function initCleanup() {
  window.addEventListener('beforeunload', () => {
    if (timerState.interval) clearInterval(timerState.interval);
  });
}
