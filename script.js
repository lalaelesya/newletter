/* ════════════════════════════════════════════════
   LUMIÈRE — LOVE LETTER GENERATOR
   Complete JavaScript
   ════════════════════════════════════════════════ */

'use strict';

// ══════════════════════════════════════════════
//  STATE
// ══════════════════════════════════════════════
const state = {
  mood: 'romantic',
  mode: 'starry',
  font: 'cormorant',
  photos: [],         // {dataUrl, caption}
  voiceBlob: null,
  voiceURL: null,
  musicTrack: 'none',
  customAudioURL: null,
  togglePetals: true,
  toggleSparkle: true,
  toggleChars: true,
  heartCount: 0,
  letterData: null,   // final generated letter data
  shareLink: '',
};

// Audio context for SFX
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  return audioCtx;
}

// ══════════════════════════════════════════════
//  CURSOR GLOW
// ══════════════════════════════════════════════
const cursorGlow = document.getElementById('cursor-glow');
let mouseX = 0, mouseY = 0;
document.addEventListener('mousemove', e => {
  mouseX = e.clientX; mouseY = e.clientY;
  cursorGlow.style.left = mouseX + 'px';
  cursorGlow.style.top  = mouseY + 'px';
  if (state.toggleSparkle && currentScreen === 'screen-letter') spawnSparkle(mouseX, mouseY);
});
document.addEventListener('touchmove', e => {
  const t = e.touches[0];
  mouseX = t.clientX; mouseY = t.clientY;
  cursorGlow.style.left = mouseX + 'px';
  cursorGlow.style.top  = mouseY + 'px';
}, {passive:true});

// ══════════════════════════════════════════════
//  SPARKLE TRAIL
// ══════════════════════════════════════════════
let sparkleThrottle = 0;
function spawnSparkle(x, y) {
  const now = Date.now();
  if (now - sparkleThrottle < 40) return;
  sparkleThrottle = now;
  const s = document.createElement('div');
  s.className = 'sparkle';
  s.style.left = x + 'px';
  s.style.top  = y + 'px';
  s.style.width = (Math.random()*8+4) + 'px';
  s.style.height = s.style.width;
  document.body.appendChild(s);
  setTimeout(()=>s.remove(), 650);
}

// ══════════════════════════════════════════════
//  CANVAS — STARS / PETALS / PARTICLES
// ══════════════════════════════════════════════
const canvas = document.getElementById('bgCanvas');
const ctx = canvas.getContext('2d');

let W, H, particles = [];

function resizeCanvas() {
  W = canvas.width  = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// Generate particles based on mode
function initParticles() {
  particles = [];
  const count = Math.min(120, Math.floor(W * H / 8000));
  for (let i = 0; i < count; i++) {
    particles.push(createParticle());
  }
}

function createParticle() {
  const mode = state.mode;
  let type = 'star';
  if (mode === 'rain') type = Math.random() < 0.85 ? 'rain' : 'star';
  else if (mode === 'candle') type = Math.random() < 0.5 ? 'spark' : 'star';
  else if (state.togglePetals && Math.random() < 0.3) type = 'petal';
  
  return {
    x: Math.random() * W,
    y: Math.random() * H,
    vx: (Math.random()-0.5) * 0.4,
    vy: type==='rain' ? (Math.random()*8+4) : (Math.random()*-0.5-0.2),
    size: type==='star' ? Math.random()*2+0.5 : type==='petal' ? Math.random()*5+3 : Math.random()*1+0.5,
    alpha: Math.random()*0.7+0.3,
    alphaDelta: (Math.random()-0.5)*0.015,
    type: type,
    rot: Math.random()*Math.PI*2,
    rotSpeed: (Math.random()-0.5)*0.04,
    hue: Math.random()*40+330, // pinkish
    twinklePhase: Math.random()*Math.PI*2,
  };
}

function drawParticle(p) {
  const a = Math.max(0, Math.min(1, p.alpha));
  if (p.type === 'star') {
    const twinkle = 0.5 + 0.5*Math.sin(p.twinklePhase);
    ctx.globalAlpha = a * twinkle;
    ctx.fillStyle = `hsl(${p.hue},70%,85%)`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
    ctx.fill();
    // glow
    if (p.size > 1.2) {
      ctx.globalAlpha = a * twinkle * 0.3;
      const grd = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.size*4);
      grd.addColorStop(0,`hsla(${p.hue},70%,85%,1)`);
      grd.addColorStop(1,'transparent');
      ctx.fillStyle = grd;
      ctx.beginPath();
      ctx.arc(p.x,p.y,p.size*4,0,Math.PI*2);
      ctx.fill();
    }
  } else if (p.type === 'petal') {
    ctx.save();
    ctx.globalAlpha = a * 0.65;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = `hsl(${p.hue},60%,75%)`;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size, p.size*0.55, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.restore();
  } else if (p.type === 'rain') {
    ctx.globalAlpha = a * 0.25;
    ctx.strokeStyle = 'rgba(180,210,255,0.5)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + p.vx*3, p.y - p.size*8);
    ctx.stroke();
  } else if (p.type === 'spark') {
    ctx.globalAlpha = a;
    ctx.fillStyle = `hsl(40,100%,70%)`;
    ctx.beginPath();
    ctx.arc(p.x,p.y,p.size*0.5,0,Math.PI*2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function updateParticle(p) {
  p.x += p.vx;
  p.y += p.vy;
  p.rot += p.rotSpeed;
  p.alpha += p.alphaDelta;
  p.twinklePhase += 0.03;
  if (p.alpha <= 0 || p.alpha > 1) p.alphaDelta *= -1;
  // wrap
  if (p.type === 'rain') {
    if (p.y > H + 20) { p.y = -10; p.x = Math.random()*W; }
  } else {
    if (p.y < -20) p.y = H + 20;
    if (p.y > H + 20) p.y = -20;
    if (p.x < -20) p.x = W + 20;
    if (p.x > W + 20) p.x = -20;
  }
}

function animateCanvas() {
  ctx.clearRect(0, 0, W, H);
  // Mouse parallax background glow
  const gx = mouseX/W, gy = mouseY/H;
  const grd = ctx.createRadialGradient(
    mouseX, mouseY, 0,
    mouseX, mouseY, Math.max(W,H)*0.5
  );
  grd.addColorStop(0, `rgba(232,130,154,0.04)`);
  grd.addColorStop(1, 'transparent');
  ctx.fillStyle = grd;
  ctx.fillRect(0,0,W,H);
  
  for (const p of particles) { drawParticle(p); updateParticle(p); }
  requestAnimationFrame(animateCanvas);
}
initParticles();
animateCanvas();

// ══════════════════════════════════════════════
//  SCREEN TRANSITIONS
// ══════════════════════════════════════════════
let currentScreen = 'screen-landing';

function showScreen(id) {
  const old = document.getElementById(currentScreen);
  const next = document.getElementById(id);
  old.classList.add('exiting');
  setTimeout(()=>{ old.classList.remove('active','exiting'); },700);
  setTimeout(()=>{ next.classList.add('active'); currentScreen = id; },350);
}

// ══════════════════════════════════════════════
//  LANDING
// ══════════════════════════════════════════════
document.getElementById('btnStartCreating').addEventListener('click', ()=>{
  playSfxClick();
  showScreen('screen-builder');
});

// ══════════════════════════════════════════════
//  STEP NAVIGATION
// ══════════════════════════════════════════════
function nextStep(n) {
  playSfxClick();
  document.querySelectorAll('.form-step').forEach(s=>s.classList.remove('active'));
  document.querySelectorAll('.step').forEach((s,i)=>{
    s.classList.remove('active','done');
    if (i < n-1) s.classList.add('done');
    if (i === n-1) s.classList.add('active');
  });
  document.getElementById('step'+n).classList.add('active');
  // Scroll to top of builder
  document.getElementById('screen-builder').scrollTop = 0;
}
window.nextStep = nextStep;

// ══════════════════════════════════════════════
//  MOOD BUTTONS
// ══════════════════════════════════════════════
document.querySelectorAll('.mood-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.mood-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    state.mood = btn.dataset.mood;
  });
});

// ══════════════════════════════════════════════
//  MODE BUTTONS
// ══════════════════════════════════════════════
document.querySelectorAll('.mode-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.mode-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    state.mode = btn.dataset.mode;
    document.body.className = `mode-${state.mode}`;
    initParticles();
  });
});

// ══════════════════════════════════════════════
//  CHAR COUNTER
// ══════════════════════════════════════════════
document.getElementById('letterBody').addEventListener('input', function() {
  document.getElementById('charCount').textContent = this.value.length;
});

// ══════════════════════════════════════════════
//  FONT BUTTONS
// ══════════════════════════════════════════════
document.querySelectorAll('.font-btn').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.font-btn').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    state.font = btn.dataset.font;
  });
});

// ══════════════════════════════════════════════
//  PHOTO UPLOAD
// ══════════════════════════════════════════════
const photoDropZone = document.getElementById('photoDropZone');
const photoInput    = document.getElementById('photoInput');
const photoGrid     = document.getElementById('photoPreviewGrid');
const captionFields = document.getElementById('captionFields');

photoDropZone.addEventListener('click', ()=> photoInput.click());
photoDropZone.addEventListener('dragover', e=>{e.preventDefault();photoDropZone.style.borderColor='var(--rose)';});
photoDropZone.addEventListener('dragleave', ()=>photoDropZone.style.borderColor='');
photoDropZone.addEventListener('drop', e=>{
  e.preventDefault();
  photoDropZone.style.borderColor='';
  handlePhotos(e.dataTransfer.files);
});
photoInput.addEventListener('change', ()=> handlePhotos(photoInput.files));

function handlePhotos(files) {
  const arr = Array.from(files).slice(0, 6 - state.photos.length);
  arr.forEach(file=>{
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = e=>{
      state.photos.push({ dataUrl:e.target.result, caption:'' });
      renderPhotoPreviews();
    };
    reader.readAsDataURL(file);
  });
}

function renderPhotoPreviews() {
  photoGrid.innerHTML = '';
  captionFields.innerHTML = '';
  state.photos.forEach((p, i)=>{
    const div = document.createElement('div');
    div.className = 'photo-thumb';
    const img = document.createElement('img');
    img.src = p.dataUrl;
    const rem = document.createElement('button');
    rem.className = 'remove-photo'; rem.textContent = '×';
    rem.onclick = ()=>{ state.photos.splice(i,1); renderPhotoPreviews(); };
    div.append(img, rem);
    photoGrid.appendChild(div);
    // Caption
    const inp = document.createElement('input');
    inp.type = 'text'; inp.className = 'fancy-input';
    inp.placeholder = `Caption for photo ${i+1}`;
    inp.value = p.caption;
    inp.oninput = ()=>{ state.photos[i].caption = inp.value; };
    captionFields.appendChild(inp);
  });
}

// ══════════════════════════════════════════════
//  MUSIC OPTIONS
// ══════════════════════════════════════════════
document.querySelectorAll('.music-opt').forEach(btn=>{
  btn.addEventListener('click',()=>{
    document.querySelectorAll('.music-opt').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    state.musicTrack = btn.dataset.track;
  });
});

// Custom audio
document.getElementById('customAudio').addEventListener('change', function() {
  if (this.files[0]) {
    document.getElementById('audioFileName').textContent = this.files[0].name;
    state.customAudioURL = URL.createObjectURL(this.files[0]);
    state.musicTrack = 'custom';
  }
});

// ══════════════════════════════════════════════
//  VOICE RECORDING
// ══════════════════════════════════════════════
let mediaRecorder, voiceChunks=[], voiceDuration=0, voiceTimerInterval;

document.getElementById('voiceRecord').addEventListener('click', async function() {
  if (this.classList.contains('recording')) {
    // Stop
    mediaRecorder.stop();
    this.classList.remove('recording');
    this.textContent = '🎙 Start Recording';
    clearInterval(voiceTimerInterval);
    document.getElementById('voiceTimer').textContent = '00:00';
  } else {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio:true});
      mediaRecorder = new MediaRecorder(stream);
      voiceChunks = [];
      voiceDuration = 0;
      mediaRecorder.ondataavailable = e=> voiceChunks.push(e.data);
      mediaRecorder.onstop = ()=>{
        const blob = new Blob(voiceChunks, {type:'audio/webm'});
        state.voiceBlob = blob;
        state.voiceURL = URL.createObjectURL(blob);
        document.getElementById('voicePlay').disabled = false;
        stream.getTracks().forEach(t=>t.stop());
        // Draw voice waveform anim
        renderVoiceWaveform();
      };
      mediaRecorder.start();
      this.classList.add('recording');
      this.textContent = '⏹ Stop Recording';
      voiceTimerInterval = setInterval(()=>{
        voiceDuration++;
        const m = String(Math.floor(voiceDuration/60)).padStart(2,'0');
        const s = String(voiceDuration%60).padStart(2,'0');
        document.getElementById('voiceTimer').textContent = m+':'+s;
      },1000);
    } catch(e) {
      alert('Microphone access required for voice recording.');
    }
  }
});

document.getElementById('voicePlay').addEventListener('click', ()=>{
  if (state.voiceURL) {
    const a = document.getElementById('voiceAudio');
    a.src = state.voiceURL;
    a.play();
  }
});

function renderVoiceWaveform() {
  const wf = document.getElementById('voiceWaveform');
  wf.innerHTML = '';
  for (let i=0;i<30;i++){
    const s = document.createElement('span');
    s.style.height = (Math.random()*26+6)+'px';
    s.style.animationDelay = (i*0.04)+'s';
    s.style.animationDuration = (0.3+Math.random()*0.4)+'s';
    wf.appendChild(s);
  }
}

// ══════════════════════════════════════════════
//  TOGGLES
// ══════════════════════════════════════════════
document.getElementById('togglePetals').addEventListener('change', function() {
  state.togglePetals = this.checked; initParticles();
});
document.getElementById('toggleSparkle').addEventListener('change', function() {
  state.toggleSparkle = this.checked;
});
document.getElementById('toggleChars').addEventListener('change', function() {
  state.toggleChars = this.checked;
});

// ══════════════════════════════════════════════
//  GENERATE LETTER
// ══════════════════════════════════════════════
function generateLetter() {
  playSfxGenerate();
  // Collect data
  state.letterData = {
    recipientName : document.getElementById('recipientName').value.trim() || 'My Love',
    senderName    : document.getElementById('senderName').value.trim() || 'Forever Yours',
    mood          : state.mood,
    mode          : state.mode,
    font          : state.font,
    subject       : document.getElementById('letterSubject').value.trim(),
    body          : document.getElementById('letterBody').value.trim(),
    loveReasons   : document.getElementById('loveReasons').value.trim(),
    secretMsg     : document.getElementById('secretMsg').value.trim(),
    loveDate      : document.getElementById('loveDate').value,
    openingQuote  : document.getElementById('openingQuote').value.trim(),
    signOff       : document.getElementById('signOff').value.trim() || `Forever yours,\n${document.getElementById('senderName').value.trim() || 'Someone who loves you'} ♥`,
    lyrics        : document.getElementById('lyricsText').value.trim(),
    musicTrack    : state.musicTrack,
    customAudioURL: state.customAudioURL,
    photos        : state.photos,
    togglePetals  : state.togglePetals,
    toggleSparkle : state.toggleSparkle,
    toggleChars   : state.toggleChars,
    voiceURL      : state.voiceURL,
  };

  // Store in sessionStorage so "shared link" can retrieve it
  try { sessionStorage.setItem('lumiere_letter', JSON.stringify({
    ...state.letterData,
    photos: state.photos, // keep as is; base64 might be big but ok for demo
    voiceURL: null, // can't survive link
  })); } catch(e){}

  // Generate a fake unique link
  const id = Math.random().toString(36).substr(2,8).toUpperCase();
  state.shareLink = `${location.href.split('?')[0]}?letter=${id}`;
  document.getElementById('shareLinkDisplay').textContent = state.shareLink;

  // Show share screen
  showScreen('screen-share');
  setTimeout(()=>{ launchConfetti(); }, 600);
  // Animate share envelope
  setTimeout(()=>{ document.getElementById('shareEnvelope').style.display='block'; }, 300);
}
window.generateLetter = generateLetter;

// ══════════════════════════════════════════════
//  CONFETTI
// ══════════════════════════════════════════════
function launchConfetti() {
  const container = document.getElementById('shareConfetti');
  container.innerHTML = '';
  const colors = ['#e8829a','#d4a853','#b0c4de','#98d8c0','#f0cfa0','#c45c75'];
  for (let i=0;i<80;i++){
    const p = document.createElement('div');
    p.className = 'confetti-piece';
    p.style.left        = Math.random()*100+'%';
    p.style.top         = '0';
    p.style.background  = colors[Math.floor(Math.random()*colors.length)];
    p.style.width       = (Math.random()*10+4)+'px';
    p.style.height      = (Math.random()*10+4)+'px';
    p.style.borderRadius= Math.random()>0.5?'50%':'2px';
    p.style.animationDuration = (Math.random()*3+2)+'s';
    p.style.animationDelay    = (Math.random()*1.5)+'s';
    container.appendChild(p);
  }
  // floating hearts
  for (let i=0;i<20;i++){
    const h = document.createElement('div');
    h.className = 'float-heart';
    h.textContent = Math.random()>0.5?'♥':'♡';
    h.style.position = 'absolute';
    h.style.left = Math.random()*100+'%';
    h.style.color = colors[Math.floor(Math.random()*2)];
    h.style.animationDelay = (Math.random()*3)+'s';
    h.style.animationDuration = (Math.random()*4+4)+'s';
    h.style.fontSize = (Math.random()*1.5+0.8)+'rem';
    container.appendChild(h);
  }
}

// ══════════════════════════════════════════════
//  SHARE BUTTONS
// ══════════════════════════════════════════════
document.getElementById('copyLinkBtn').addEventListener('click', ()=>{
  navigator.clipboard.writeText(state.shareLink).then(()=>{
    const btn = document.getElementById('copyLinkBtn');
    btn.textContent = 'Copied!'; btn.classList.add('copied');
    setTimeout(()=>{ btn.textContent='Copy'; btn.classList.remove('copied'); },2000);
  }).catch(()=>{
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = state.shareLink;
    document.body.appendChild(ta); ta.select();
    document.execCommand('copy'); document.body.removeChild(ta);
  });
  playSfxClick();
});

document.getElementById('shareWhatsapp').addEventListener('click', ()=>{
  const msg = `💌 I made something with love, just for you…\n\n${state.shareLink}`;
  window.open('https://wa.me/?text='+encodeURIComponent(msg));
});
document.getElementById('shareTelegram').addEventListener('click', ()=>{
  const msg = `💌 I made something with love, just for you… ${state.shareLink}`;
  window.open('https://t.me/share/url?url='+encodeURIComponent(state.shareLink)+'&text='+encodeURIComponent('I made this love letter for you ♥'));
});
document.getElementById('shareInstagram').addEventListener('click', ()=>{
  navigator.clipboard.writeText(state.shareLink).then(()=>{
    alert('Link copied! Share it in your Instagram story or bio 💌');
  });
});

// ══════════════════════════════════════════════
//  OPEN LETTER (CINEMATIC)
// ══════════════════════════════════════════════
function openLetterPreview() {
  playSfxClick();
  showScreen('screen-letter');
  startCinematicIntro();
}
window.openLetterPreview = openLetterPreview;

// Check if opened via shared link
window.addEventListener('load', ()=>{
  const params = new URLSearchParams(location.search);
  if (params.has('letter')) {
    // Load from storage
    try {
      const saved = sessionStorage.getItem('lumiere_letter');
      if (saved) {
        state.letterData = JSON.parse(saved);
        state.photos = state.letterData.photos || [];
        showScreen('screen-letter');
        startCinematicIntro();
        return;
      }
    } catch(e){}
    // If no data, show a demo
    state.letterData = demoLetter();
    showScreen('screen-letter');
    startCinematicIntro();
  }
});

function demoLetter() {
  return {
    recipientName:'My Love', senderName:'Forever Yours',
    mood:'romantic', mode:'starry', font:'cormorant',
    subject:'To the one who makes everything better…',
    body:`Every moment with you feels like the first time I truly breathed.\n\nYou are the quiet warmth in my mornings, the last thought before I sleep, and everything beautiful in between.\n\nThis is for you — because some feelings are too big for silence.`,
    loveReasons:'Your laugh makes the whole world lighter\nYou see beauty in the smallest things\nWith you, every ordinary moment becomes a memory',
    secretMsg:'I knew the moment I saw you.',
    loveDate:'2023-06-14',
    openingQuote:'"In a sea of people, my eyes will always search for you."',
    signOff:'Forever yours,\nSomeone who loves you ♥',
    lyrics:'You are the answer to every question I forgot to ask…',
    musicTrack:'musicbox', photos:[], togglePetals:true, toggleSparkle:true, toggleChars:true,
  };
}

// ══════════════════════════════════════════════
//  CINEMATIC INTRO
// ══════════════════════════════════════════════
function startCinematicIntro() {
  const loader = document.getElementById('letter-loader');
  const bar    = document.getElementById('loaderBar');
  
  // Stars in loader
  const starsEl = document.getElementById('loaderStars');
  starsEl.innerHTML = '';
  for (let i=0;i<120;i++){
    const s = document.createElement('div');
    s.className='loader-star';
    s.style.left  = Math.random()*100+'%';
    s.style.top   = Math.random()*100+'%';
    s.style.width = s.style.height = (Math.random()*2.5+0.5)+'px';
    s.style.animationDelay = (Math.random()*3)+'s';
    starsEl.appendChild(s);
  }

  // Progress bar
  let prog = 0;
  const tick = setInterval(()=>{
    prog += Math.random()*4+1;
    if (prog > 100) prog = 100;
    bar.style.width = prog+'%';
    if (prog === 100) clearInterval(tick);
  },80);

  // After loading → show envelope
  setTimeout(()=>{
    loader.classList.add('fade-out');
    setTimeout(()=>{
      loader.style.display='none';
      showEnvelope();
    },1300);
  }, 3500);
}

function showEnvelope() {
  playSfxEnvelope();
  const env = document.getElementById('envelope-reveal');
  env.classList.remove('hidden');
  env.classList.add('visible');

  env.addEventListener('click', ()=>{
    playSfxHeartPop();
    env.style.transition='opacity 0.8s, transform 0.8s';
    env.style.transform='scale(1.1)';
    setTimeout(()=>{
      env.style.opacity='0';
      env.style.transform='scale(0.8)';
    },100);
    setTimeout(()=>{
      env.classList.add('hidden');
      env.classList.remove('visible');
      revealLetter();
    }, 900);
  }, {once:true});
}

function revealLetter() {
  buildLetterContent();
  const content = document.getElementById('letter-content');
  content.classList.remove('hidden');
  content.classList.add('visible');
  startMusic();
  if (state.letterData.toggleChars) {
    document.getElementById('letterDog').classList.remove('hidden');
  }
  if (state.letterData.lyrics) startFloatingLyrics(state.letterData.lyrics);
}

// ══════════════════════════════════════════════
//  BUILD LETTER CONTENT
// ══════════════════════════════════════════════
function buildLetterContent() {
  const d = state.letterData;
  if (!d) return;

  // Background mode
  document.body.className = `mode-${d.mode||'starry'}`;
  initParticles();

  // Font
  const fontMap = {
    cormorant:'Cormorant Garamond,serif',
    playfair:'Playfair Display,serif',
    sacramento:'Sacramento,cursive',
    satisfy:'Satisfy,cursive'
  };
  document.getElementById('letterPaper').style.fontFamily = fontMap[d.font] || fontMap.cormorant;

  // Fields
  el('displayQuote').textContent = d.openingQuote || '';
  el('displaySalutation').textContent = d.recipientName ? `Dear ${d.recipientName},` : '';
  el('displaySubject').textContent = d.subject || '';
  el('displaySignOff').textContent = d.signOff || '';

  // Animate body typing
  typeText('displayBody', d.body || '', 18);

  // Date
  if (d.loveDate) {
    const dt = new Date(d.loveDate+'T00:00:00');
    el('displayDate').textContent = dt.toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'});
  }

  // Reasons
  if (d.loveReasons && d.loveReasons.trim()) {
    const lines = d.loveReasons.split('\n').filter(l=>l.trim());
    const cards = el('reasonsCards');
    cards.innerHTML = '';
    lines.forEach((line,i)=>{
      const card = document.createElement('div');
      card.className = 'reason-card';
      card.style.animationDelay = (0.5+i*0.15)+'s';
      const num  = document.createElement('div');
      num.className = 'reason-num'; num.textContent = i+1;
      const txt  = document.createElement('span');
      txt.textContent = line;
      card.append(num, txt);
      cards.appendChild(card);
    });
    el('loveReasonsSection').classList.remove('hidden');
  }

  // Photos
  if (d.photos && d.photos.length) {
    const grid = el('polaroidGrid');
    grid.innerHTML = '';
    const rots = [-3,-1.5,0,2,3.5,-2.5];
    d.photos.forEach((photo,i)=>{
      const pol = document.createElement('div');
      pol.className = 'polaroid';
      pol.style.setProperty('--rot', (rots[i%rots.length])+'deg');
      pol.style.animationDelay = (0.3+i*0.12)+'s';
      const img = document.createElement('img');
      img.src = photo.dataUrl;
      img.alt = photo.caption || `Memory ${i+1}`;
      const cap = document.createElement('div');
      cap.className = 'caption';
      cap.textContent = photo.caption || '';
      pol.append(img, cap);
      grid.appendChild(pol);
    });
    el('memoriesSection').classList.remove('hidden');
  }

  // Secret
  if (d.secretMsg) {
    el('secretMessageDisplay').textContent = d.secretMsg;
    el('secretSection').classList.remove('hidden');
    el('secretRevealBtn').addEventListener('click', ()=>{
      playSfxSparkle();
      el('secretRevealBtn').style.display = 'none';
      el('secretMessageDisplay').classList.remove('hidden');
    }, {once:true});
  }

  // Countdown
  if (d.loveDate) {
    el('countdownSection').classList.remove('hidden');
    updateCountdown(d.loveDate);
    setInterval(()=>updateCountdown(d.loveDate), 60000);
  }

  // Voice
  if (d.voiceURL) {
    const audio = document.getElementById('voiceAudio');
    audio.src = d.voiceURL;
    el('voicePlayerSection').classList.remove('hidden');
    // Waveform anim
    const wf = document.querySelector('.vp-waveform');
    for (let i=0;i<20;i++){
      const s=document.createElement('span');
      s.style.height=(Math.random()*18+4)+'px';
      s.style.animationDelay=(i*0.06)+'s';
      wf.appendChild(s);
    }
    document.getElementById('vpPlayBtn').addEventListener('click', ()=>{
      audio.paused ? audio.play() : audio.pause();
      document.getElementById('vpPlayBtn').textContent = audio.paused ? '▶' : '⏸';
    });
  }

  // Interactive heart
  state.heartCount = 0;
  el('interactiveHeart').addEventListener('click', ()=>{
    state.heartCount++;
    el('heartCounter').textContent = state.heartCount + (state.heartCount===1?' heart':' hearts');
    el('interactiveHeart').classList.remove('pop');
    void el('interactiveHeart').offsetWidth;
    el('interactiveHeart').classList.add('pop');
    playSfxHeartPop();
    spawnHeartBurst(el('interactiveHeart'));
  });
}

function el(id){ return document.getElementById(id); }

// ── Typewriter ────────────────────
function typeText(targetId, text, delay=20) {
  const target = document.getElementById(targetId);
  target.textContent = '';
  let i = 0;
  const type = ()=>{
    if (i < text.length) {
      target.textContent += text[i];
      i++;
      setTimeout(type, delay + Math.random()*10);
    }
  };
  setTimeout(type, 1200);
}

// ── Countdown ─────────────────────
function updateCountdown(dateStr) {
  const start = new Date(dateStr+'T00:00:00');
  const now   = new Date();
  const diff  = now - start;
  if (diff < 0) return;
  const days  = Math.floor(diff/(1000*60*60*24));
  const hours = Math.floor((diff%(1000*60*60*24))/(1000*60*60));
  const mins  = Math.floor((diff%(1000*60*60))/(1000*60));
  el('cdDays').textContent  = days;
  el('cdHours').textContent = hours;
  el('cdMins').textContent  = mins;
}

// ── Heart burst ───────────────────
function spawnHeartBurst(target) {
  const rect = target.getBoundingClientRect();
  const cx = rect.left + rect.width/2;
  const cy = rect.top  + rect.height/2;
  for (let i=0;i<10;i++){
    const h = document.createElement('div');
    h.style.cssText = `
      position:fixed;left:${cx}px;top:${cy}px;
      font-size:${Math.random()*14+10}px;
      color:var(--rose);pointer-events:none;z-index:9999;
      animation:heartBurst 0.8s ease forwards;
      transform-origin:center;
    `;
    h.textContent = Math.random()>0.5?'♥':'♡';
    document.body.appendChild(h);
    const angle = Math.random()*360;
    const dist  = Math.random()*80+40;
    h.animate([
      {transform:`translate(-50%,-50%) scale(0)`,opacity:1},
      {transform:`translate(calc(-50% + ${Math.cos(angle*Math.PI/180)*dist}px), calc(-50% + ${Math.sin(angle*Math.PI/180)*dist}px)) scale(1)`,opacity:0.8},
      {transform:`translate(calc(-50% + ${Math.cos(angle*Math.PI/180)*dist*1.5}px), calc(-50% + ${Math.sin(angle*Math.PI/180)*dist*1.5}px - 40px)) scale(0.5)`,opacity:0},
    ], {duration:900, easing:'ease-out'}).onfinish=()=>h.remove();
  }
}

// ══════════════════════════════════════════════
//  FLOATING LYRICS
// ══════════════════════════════════════════════
function startFloatingLyrics(text) {
  const lines = text.split('\n').filter(l=>l.trim());
  if (!lines.length) return;
  let idx=0;
  const spawn = ()=>{
    const container = document.getElementById('floatingLyrics');
    const p = document.createElement('div');
    p.className = 'lyric-bubble';
    p.textContent = lines[idx % lines.length];
    p.style.left   = (Math.random()*70+5)+'%';
    p.style.bottom = '-60px';
    p.style.animationDuration = (Math.random()*5+9)+'s';
    container.appendChild(p);
    idx++;
    setTimeout(()=>p.remove(), 14000);
  };
  spawn();
  setInterval(spawn, 4500);
}

// ══════════════════════════════════════════════
//  MUSIC ENGINE (Web Audio API — generated tones)
// ══════════════════════════════════════════════
let currentAudioSource = null;
let musicGain = null;
let isPlaying = true;

function startMusic() {
  const track = (state.letterData||{}).musicTrack || state.musicTrack;
  if (track === 'none' && !state.letterData?.customAudioURL) return;
  
  if (state.letterData?.customAudioURL) {
    const aud = document.getElementById('audioCustom');
    aud.src = state.letterData.customAudioURL;
    aud.volume = 0.4;
    aud.play().catch(()=>{});
    currentAudioSource = aud;
    el('mpTrackName').textContent = 'Custom Track';
    el('musicPlayer').style.display = 'flex';
  } else if (track === 'musicbox') {
    playGeneratedMusic('musicbox');
  } else if (track === 'piano') {
    playGeneratedMusic('piano');
  } else if (track === 'rain') {
    playRainAmbience();
    playGeneratedMusic('piano');
  }
  el('musicPlayer').style.display = 'flex';
}

function playGeneratedMusic(type) {
  const actx = getAudioCtx();
  musicGain = actx.createGain();
  musicGain.gain.setValueAtTime(0,actx.currentTime);
  musicGain.gain.linearRampToValueAtTime(0.18,actx.currentTime+3);
  
  // Reverb
  const convolver = actx.createConvolver();
  const reverbBuf = createReverb(actx, 3.5, 2.5);
  convolver.buffer = reverbBuf;
  
  const delay  = actx.createDelay(2);
  delay.delayTime.value = 0.45;
  const delayGain = actx.createGain();
  delayGain.gain.value = 0.25;

  musicGain.connect(convolver);
  convolver.connect(actx.destination);
  musicGain.connect(delay);
  delay.connect(delayGain);
  delayGain.connect(actx.destination);

  const schedules = type==='musicbox' ? getMusicBoxSchedule() : getPianoSchedule();
  let loopPos = 0;
  
  const playNote = (freq, time, dur, vel=0.5)=>{
    const osc  = actx.createOscillator();
    const gain = actx.createGain();
    if (type==='musicbox') {
      osc.type = 'triangle';
      gain.gain.setValueAtTime(0,time);
      gain.gain.linearRampToValueAtTime(vel*0.8,time+0.008);
      gain.gain.exponentialRampToValueAtTime(0.001,time+dur*0.9);
    } else {
      osc.type = 'sine';
      gain.gain.setValueAtTime(0,time);
      gain.gain.linearRampToValueAtTime(vel*0.5,time+0.04);
      gain.gain.exponentialRampToValueAtTime(0.001,time+dur*1.1);
    }
    osc.frequency.value = freq;
    osc.connect(gain); gain.connect(musicGain);
    osc.start(time); osc.stop(time+dur+0.01);
  };

  let loopTime = actx.currentTime + 0.5;
  function scheduleLoop() {
    const schedule = schedules;
    const loopDur = schedule[schedule.length-1][1] + schedule[schedule.length-1][2] + 0.5;
    schedule.forEach(([freq,t,d,v])=> playNote(freq, loopTime+t, d, v||0.5));
    loopTime += loopDur;
    if (isPlaying) setTimeout(scheduleLoop, (loopDur-1)*1000);
  }
  scheduleLoop();
}

function getMusicBoxSchedule() {
  // C major pentatonic melody — dreamy music box
  const C4=261.63,E4=329.63,G4=392,A4=440,B4=493.88,C5=523.25,D5=587.33,E5=659.25,G5=783.99;
  return [
    [C5,0,0.3,0.7],[E5,0.5,0.3,0.6],[G5,1,0.3,0.6],
    [E5,1.5,0.4,0.55],[D5,2,0.35,0.6],[C5,2.5,0.5,0.65],
    [A4,3,0.3,0.5],[G4,3.5,0.3,0.5],[A4,4,0.35,0.55],
    [C5,4.5,0.3,0.6],[E5,5,0.4,0.6],[D5,5.5,0.3,0.55],
    [C5,6,0.8,0.7],[E4,6.5,0.3,0.35],[G4,7,0.3,0.4],
    [C5,7.5,0.5,0.65],[E5,8,0.35,0.6],[G5,8.5,0.35,0.6],
    [E5,9,0.4,0.55],[C5,9.5,0.8,0.7],
    // bass
    [C4,0,0.6,0.25],[G4,1,0.6,0.22],[A4,2,0.6,0.22],
    [F4=349.23,3,0.6,0.22],[C4,4,0.6,0.25],[G4,5,0.6,0.22],
    [A4,6,0.6,0.22],[G4,8,0.6,0.22],[C4,9,1,0.3],
  ];
}

function getPianoSchedule() {
  const C4=261.63,D4=293.66,E4=329.63,F4=349.23,G4=392,A4=440,B4=493.88;
  const C5=523.25,D5=587.33,E5=659.25;
  return [
    [E5,0,0.8,0.55],[D5,0.9,0.7,0.5],[C5,1.7,0.6,0.5],
    [B4,2.4,0.5,0.45],[A4,3,0.8,0.5],[G4,3.9,0.7,0.45],
    [A4,4.7,0.5,0.5],[C5,5.3,0.6,0.55],[E5,6,1,0.6],
    [D5,7.1,0.7,0.5],[C5,7.9,1.2,0.55],
    // accompaniment
    [C4,0,0.4,0.2],[E4,0,0.4,0.18],[G4,0,0.4,0.18],
    [C4,1,0.4,0.2],[F4,1,0.4,0.18],[A4,1,0.4,0.18],
    [C4,2,0.4,0.2],[E4,2,0.4,0.18],[G4,2,0.4,0.18],
    [B4,3,0.4,0.18],[D5,3,0.4,0.18],
    [C4,4,0.4,0.2],[E4,4,0.4,0.18],[A4,4,0.4,0.18],
    [C4,5,0.4,0.2],[F4,5,0.4,0.18],[C5,5,0.4,0.18],
    [G4,6,0.4,0.2],[B4,6,0.4,0.18],[D5,6,0.4,0.18],
    [C4,7,0.4,0.2],[E4,7,0.4,0.18],[G4,7,0.4,0.18],
    [C4,8,0.4,0.2],[E4,8,0.4,0.18],[G4,8,0.4,0.18],
  ];
}

function playRainAmbience() {
  const actx = getAudioCtx();
  const bufSize = actx.sampleRate * 3;
  const buf  = actx.createBuffer(1, bufSize, actx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i=0;i<bufSize;i++) data[i]=(Math.random()*2-1)*0.4;
  const src  = actx.createBufferSource();
  src.buffer = buf; src.loop = true;
  const filter = actx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 1200;
  const gain = actx.createGain(); gain.gain.value = 0.12;
  src.connect(filter); filter.connect(gain); gain.connect(actx.destination);
  src.start();
}

function createReverb(actx, duration, decay) {
  const sr = actx.sampleRate;
  const len = sr * duration;
  const buf = actx.createBuffer(2, len, sr);
  for (let ch=0;ch<2;ch++){
    const d = buf.getChannelData(ch);
    for (let i=0;i<len;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay);
  }
  return buf;
}

// Music player controls
document.getElementById('mpToggle').addEventListener('click', ()=>{
  isPlaying = !isPlaying;
  document.getElementById('mpToggle').textContent = isPlaying ? '⏸' : '▶';
  const bars = document.querySelectorAll('.eq-bar');
  bars.forEach(b=> b.classList.toggle('paused',!isPlaying));
  if (musicGain) {
    const actx = getAudioCtx();
    musicGain.gain.linearRampToValueAtTime(isPlaying?0.18:0, actx.currentTime+0.5);
  }
  const customAudio = document.getElementById('audioCustom');
  if (customAudio.src) { isPlaying ? customAudio.play() : customAudio.pause(); }
});

document.getElementById('mpVolume').addEventListener('input', function() {
  if (musicGain) {
    const actx = getAudioCtx();
    musicGain.gain.linearRampToValueAtTime(parseFloat(this.value)*0.3, actx.currentTime+0.1);
  }
  document.getElementById('audioCustom').volume = this.value;
});

// ══════════════════════════════════════════════
//  SOUND EFFECTS (Web Audio)
// ══════════════════════════════════════════════
function playSfxClick() {
  try {
    const actx=getAudioCtx(), o=actx.createOscillator(), g=actx.createGain();
    o.type='sine'; o.frequency.setValueAtTime(800,actx.currentTime);
    o.frequency.exponentialRampToValueAtTime(1200,actx.currentTime+0.08);
    g.gain.setValueAtTime(0.08,actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+0.12);
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime+0.13);
  } catch(e){}
}
function playSfxHeartPop() {
  try {
    const actx=getAudioCtx(), o=actx.createOscillator(), g=actx.createGain();
    o.type='sine'; o.frequency.setValueAtTime(440,actx.currentTime);
    o.frequency.exponentialRampToValueAtTime(880,actx.currentTime+0.05);
    o.frequency.exponentialRampToValueAtTime(660,actx.currentTime+0.15);
    g.gain.setValueAtTime(0.12,actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+0.25);
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime+0.26);
  } catch(e){}
}
function playSfxEnvelope() {
  try {
    const actx=getAudioCtx(), o=actx.createOscillator(), g=actx.createGain();
    o.type='triangle'; o.frequency.setValueAtTime(220,actx.currentTime);
    o.frequency.exponentialRampToValueAtTime(440,actx.currentTime+0.3);
    g.gain.setValueAtTime(0.1,actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+0.5);
    o.connect(g); g.connect(actx.destination);
    o.start(); o.stop(actx.currentTime+0.5);
  } catch(e){}
}
function playSfxSparkle() {
  try {
    const actx=getAudioCtx();
    [880,1100,1320,1760].forEach((f,i)=>{
      const o=actx.createOscillator(), g=actx.createGain();
      o.type='sine'; o.frequency.value=f;
      g.gain.setValueAtTime(0,actx.currentTime+i*0.06);
      g.gain.linearRampToValueAtTime(0.06,actx.currentTime+i*0.06+0.02);
      g.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+i*0.06+0.2);
      o.connect(g); g.connect(actx.destination);
      o.start(actx.currentTime+i*0.06);
      o.stop(actx.currentTime+i*0.06+0.21);
    });
  } catch(e){}
}
function playSfxGenerate() {
  try {
    const actx=getAudioCtx();
    [523,659,784,1047].forEach((f,i)=>{
      const o=actx.createOscillator(), g=actx.createGain();
      o.type='triangle'; o.frequency.value=f;
      g.gain.setValueAtTime(0,actx.currentTime+i*0.12);
      g.gain.linearRampToValueAtTime(0.1,actx.currentTime+i*0.12+0.05);
      g.gain.exponentialRampToValueAtTime(0.001,actx.currentTime+i*0.12+0.35);
      o.connect(g); g.connect(actx.destination);
      o.start(actx.currentTime+i*0.12);
      o.stop(actx.currentTime+i*0.12+0.36);
    });
  } catch(e){}
}

// ══════════════════════════════════════════════
//  RESET
// ══════════════════════════════════════════════
function resetAll() {
  playSfxClick();
  state.photos   = [];
  state.voiceURL = null;
  state.voiceBlob= null;
  state.musicTrack='none';
  state.customAudioURL=null;
  state.letterData=null;
  // Reset form
  ['recipientName','senderName','letterSubject','letterBody','loveReasons',
   'secretMsg','loveDate','openingQuote','signOff','lyricsText'].forEach(id=>{
    const e=document.getElementById(id); if(e) e.value='';
  });
  document.getElementById('charCount').textContent='0';
  document.getElementById('photoPreviewGrid').innerHTML='';
  document.getElementById('captionFields').innerHTML='';
  document.getElementById('audioFileName').textContent='No file chosen';
  document.getElementById('voiceWaveform').innerHTML='';
  document.getElementById('voicePlay').disabled=true;
  document.getElementById('voiceTimer').textContent='00:00';
  document.querySelectorAll('.mood-btn').forEach((b,i)=>b.classList.toggle('active',i===0));
  document.querySelectorAll('.mode-btn').forEach((b,i)=>b.classList.toggle('active',i===0));
  document.querySelectorAll('.music-opt').forEach((b,i)=>b.classList.toggle('active',i===0));
  document.querySelectorAll('.font-btn').forEach((b,i)=>b.classList.toggle('active',i===0));
  nextStep(1);
  showScreen('screen-builder');
  // Stop any audio
  isPlaying=false;
  ['audioMusicBox','audioPiano','audioRain','audioCustom'].forEach(id=>{
    const a=document.getElementById(id); if(a){a.pause();a.src='';}
  });
  if (musicGain) { try{musicGain.disconnect();}catch(e){} musicGain=null; }
  document.body.className=`mode-starry`;
  initParticles();
}
window.resetAll = resetAll;

// ══════════════════════════════════════════════
//  ROMANTIC QUOTE GENERATOR
// ══════════════════════════════════════════════
const quotes = [
  '"In a sea of people, my eyes will always search for you."',
  '"You are my today and all of my tomorrows."',
  '"I love you not only for what you are, but for what I am when I am with you."',
  '"Every love story is beautiful, but ours is my favourite."',
  '"I want all of my lasts to be with you."',
  '"You are the finest, loveliest, tenderest, and most beautiful person I have ever known."',
  '"Whatever our souls are made of, his and mine are the same."',
  '"I saw that you were perfect, and so I loved you. Then I saw that you were not perfect, and I loved you even more."',
  '"You are my sun, my moon, and all of my stars."',
  '"To love and be loved is to feel the sun from both sides."',
];
let quoteIdx = 0;
document.getElementById('openingQuote')?.addEventListener('focus', function(){
  if (!this.value) { this.value = quotes[quoteIdx%quotes.length]; quoteIdx++; }
});

// ══════════════════════════════════════════════
//  PARALLAX ON MOUSE
// ══════════════════════════════════════════════
document.addEventListener('mousemove', e=>{
  const x = (e.clientX/window.innerWidth - 0.5)*20;
  const y = (e.clientY/window.innerHeight - 0.5)*20;
  const aurora = document.getElementById('aurora');
  aurora.style.transform = `translate(${x*0.5}px,${y*0.5}px)`;
});

// ══════════════════════════════════════════════
//  TOUCH DEVICE — Disable cursor glow
// ══════════════════════════════════════════════
if ('ontouchstart' in window) {
  cursorGlow.style.display = 'none';
  document.body.style.cursor = 'auto';
}

// ══════════════════════════════════════════════
//  INIT
// ══════════════════════════════════════════════
document.getElementById('screen-landing').classList.add('active');

// Smooth scroll for builder
document.getElementById('screen-builder').style.overflowY = 'auto';
document.getElementById('screen-letter').style.overflowY  = 'auto';

console.log('%c✦ Lumière Love Letters — Crafted with love ✦','font-family:Georgia;font-size:18px;color:#e8829a;');
