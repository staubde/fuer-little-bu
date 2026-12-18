// Story orchestrator, asset loader, typewriter dialogue UI & Polaroid birthday finale

import { CONFIG } from '../config.js';
import { audio } from './audio.js';
import { CANVAS_W, CANVAS_H, createScenes } from './scenes.js';
import {
  preloadSprites,
  drawBigBu,
  drawLittleBu,
  drawCoupleHug,
  drawQuako,
  drawPixelHeart,
  drawMiniLetter,
} from './sprites.js';

const BG_SOURCES = {
  classroom: 'assets/bg-classroom.jpg',
  homeoffice: 'assets/bg-homeoffice.jpg',
  livingroom: 'assets/bg-livingroom.jpg',
  trail: 'assets/bg-trail.jpg',
  mill: 'assets/bg-mill.jpg',
  spa: 'assets/bg-spa.jpg',
};

const bgImages = {};

function preloadImages() {
  const entries = Object.entries(BG_SOURCES);
  return Promise.all(
    entries.map(
      ([key, src]) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            bgImages[key] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = src;
        }),
    ),
  );
}

// DOM references
const coverScreen = document.getElementById('cover-screen');
const storyScreen = document.getElementById('story-screen');
const finaleScreen = document.getElementById('finale-screen');
const transitionCurtain = document.getElementById('scene-fade');

const startBtn = document.getElementById('start-btn');
const muteBtn = document.getElementById('mute-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const progressContainer = document.getElementById('progress-bars');
const chapterLabelEl = document.getElementById('chapter-label');

const canvas = document.getElementById('story-canvas');
const ctx = canvas.getContext('2d');
// 2x HiDPI backing store (720x1280) mapped to 360x640 logical coords so 16-bit sprites & backgrounds render razor-sharp
ctx.setTransform(2, 0, 0, 2, 0, 0);
ctx.imageSmoothingEnabled = false;

const speakerEl = document.getElementById('dialogue-speaker');
const textEl = document.getElementById('dialogue-text');
const actionBtn = document.getElementById('action-btn');

// Populate static texts from CONFIG
function applyConfigText() {
  document.getElementById('cover-badge').textContent = 'Für ' + CONFIG.recipientName;
  document.getElementById('cover-title').innerHTML = CONFIG.cover.title.replace(/\n/g, '<br>');
  document.getElementById('cover-subtitle').textContent = CONFIG.cover.subtitle;
  startBtn.textContent = CONFIG.cover.button;

  document.getElementById('finale-eyebrow').textContent = CONFIG.finale.eyebrow;
  document.getElementById('finale-headline').innerHTML = CONFIG.finale.headline.replace(/\n/g, '<br>');
  document.getElementById('voucher-title').textContent = CONFIG.finale.voucherTitle;
  document.getElementById('voucher-location').textContent = CONFIG.hotelLocation;
  document.getElementById('voucher-subtitle').textContent = CONFIG.finale.voucherSubtitle;
  document.getElementById('voucher-date').textContent = CONFIG.finale.voucherDate;

  const listEl = document.getElementById('voucher-highlights');
  listEl.innerHTML = '';
  const icons = ['🌿', '🥐', '💛'];
  CONFIG.finale.voucherHighlights.forEach((item, idx) => {
    const li = document.createElement('li');
    li.innerHTML = `<span class="hl-icon">${icons[idx % icons.length]}</span><span>${item}</span>`;
    listEl.appendChild(li);
  });

  document.getElementById('finale-note').textContent = CONFIG.finale.loveNote;
  document.getElementById('replay-btn').textContent = CONFIG.finale.replayButton;
}

// State
let scenes = [];
let sceneIndex = 0;
let mode = 'cover'; // 'cover' | 'story' | 'finale'
let transitioning = false;
let lastFrameTime = 0;

// Typewriter state
let lastFullText = '';
let lastSpeaker = '';
let displayedChars = 0;
let typeAccumulator = 0;

function buildProgressBars() {
  progressContainer.innerHTML = '';
  for (let i = 0; i < scenes.length; i++) {
    const track = document.createElement('div');
    track.className = 'progress-track';
    const fill = document.createElement('div');
    fill.className = 'progress-fill';
    track.appendChild(fill);
    progressContainer.appendChild(track);
  }
}

function updateProgressBars() {
  const fills = progressContainer.querySelectorAll('.progress-fill');
  fills.forEach((fill, idx) => {
    if (idx < sceneIndex) {
      fill.style.width = '100%';
    } else if (idx === sceneIndex) {
      fill.style.width = '55%';
    } else {
      fill.style.width = '0%';
    }
  });
}

function syncUI(dt) {
  const scene = scenes[sceneIndex];
  if (!scene) return;

  chapterLabelEl.textContent = scene.chapterLabel;
  const dlg = scene.getDialogue();
  if (dlg.text !== lastFullText || dlg.speaker !== lastSpeaker) {
    lastFullText = dlg.text;
    lastSpeaker = dlg.speaker;
    displayedChars = 0;
    typeAccumulator = 0;
    speakerEl.textContent = dlg.speaker;
    textEl.textContent = '';
  }

  if (displayedChars < lastFullText.length) {
    typeAccumulator += dt * 46; // cozy crisp reading cadence
    displayedChars = Math.min(lastFullText.length, Math.floor(typeAccumulator));
    textEl.textContent = lastFullText.slice(0, displayedChars);
  }

  const prompt = scene.getActionPrompt();
  if (prompt) {
    actionBtn.textContent = prompt;
    actionBtn.classList.remove('hidden');
  } else {
    actionBtn.classList.add('hidden');
  }
}

function goToScene(index) {
  if (transitioning) return;
  if (index < 0) index = 0;
  if (index >= scenes.length) {
    openFinale();
    return;
  }

  transitioning = true;
  transitionCurtain.classList.add('visible');

  setTimeout(() => {
    sceneIndex = index;
    // Recreate scenes up to clean state when jumping via arrows
    const fresh = createScenes();
    scenes[sceneIndex] = fresh[sceneIndex];
    audio.setMood(scenes[sceneIndex].mood);
    lastFullText = '';
    lastSpeaker = '';
    updateProgressBars();
    transitionCurtain.classList.remove('visible');
    transitioning = false;
  }, 340);
}

function startStory() {
  audio.init();
  audio.playTap();
  scenes = createScenes();
  sceneIndex = 0;
  lastFullText = '';
  lastSpeaker = '';
  buildProgressBars();
  updateProgressBars();
  audio.setMood(scenes[0].mood);

  mode = 'story';
  coverScreen.classList.add('hidden');
  finaleScreen.classList.add('hidden');
  storyScreen.classList.remove('hidden');
  muteBtn.classList.remove('hidden');
}

function openFinale() {
  if (mode === 'finale') return;
  transitioning = true;
  transitionCurtain.classList.add('visible');

  setTimeout(() => {
    mode = 'finale';
    storyScreen.classList.add('hidden');
    finaleScreen.classList.remove('hidden');
    finaleScreen.scrollTop = 0;
    audio.setMood('celebrate');
    audio.playCelebrate();
    startFinaleAnimations();
    transitionCurtain.classList.remove('visible');
    transitioning = false;
  }, 420);
}

// Convert screen tap coordinates into logical 360x640 canvas coordinates
function handleStoryInteraction(clientX, clientY) {
  if (mode !== 'story' || transitioning) return;
  const scene = scenes[sceneIndex];
  if (!scene) return;

  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * CANVAS_W;
  const y = ((clientY - rect.top) / rect.height) * CANVAS_H;

  const result = scene.onTap(x, y, audio);
  if (result === 'FINISH_STORY') {
    openFinale();
  }
}

// Event Listeners
startBtn.addEventListener('click', startStory);

canvas.addEventListener('pointerdown', (e) => {
  audio.unlock();
  handleStoryInteraction(e.clientX, e.clientY);
});

actionBtn.addEventListener('click', () => {
  audio.unlock();
  if (mode !== 'story' || transitioning) return;
  const scene = scenes[sceneIndex];
  if (!scene) return;
  // Pass center of action stage
  const result = scene.onTap(CANVAS_W / 2, CANVAS_H * 0.52, audio);
  if (result === 'FINISH_STORY') {
    openFinale();
  }
});

prevBtn.addEventListener('click', () => {
  audio.playTap();
  if (sceneIndex > 0) goToScene(sceneIndex - 1);
});

nextBtn.addEventListener('click', () => {
  audio.playTap();
  goToScene(sceneIndex + 1);
});

muteBtn.addEventListener('click', () => {
  const muted = audio.toggleMute();
  muteBtn.textContent = muted ? '🔇' : '🔊';
  muteBtn.setAttribute('aria-label', muted ? 'Ton einschalten' : 'Ton ausschalten');
});

document.getElementById('replay-btn').addEventListener('click', () => {
  stopFinaleAnimations();
  startStory();
});

// =========================================================================
// FINALE: MINI PIXEL CELEBRATION BANNER + CONFETTI + POLAROID GALLERY
// =========================================================================

let finaleRafId = null;
const confettiPieces = [];
const bannerConfetti = Array.from({ length: 24 }, (_, i) => ({
  x: (i * 37 + 13) % 308,
  y: (i * 23) % 148,
  vy: 14 + (i % 4) * 5,
  size: 2 + (i % 2),
  color: ['#ffe066', '#ff8fa3', '#98e2c6', '#ffb88c', '#c7a4ff', '#fff5d6'][i % 6],
  phase: i * 1.1,
}));

function startFinaleAnimations() {
  stopFinaleAnimations();

  const bannerCanvas = document.getElementById('finale-banner-canvas');
  const bCtx = bannerCanvas.getContext('2d');
  bCtx.setTransform(2, 0, 0, 2, 0, 0);
  bCtx.imageSmoothingEnabled = false;

  const confettiCanvas = document.getElementById('confetti-canvas');
  const cCtx = confettiCanvas.getContext('2d');

  // Resize confetti layer to container
  const resizeConfetti = () => {
    confettiCanvas.width = confettiCanvas.clientWidth || 360;
    confettiCanvas.height = confettiCanvas.clientHeight || 640;
  };
  resizeConfetti();

  confettiPieces.length = 0;
  const colors = ['#ffe066', '#ff8fa3', '#a8e6cf', '#ffd3b6', '#c7ceea', '#fff5d6'];
  for (let i = 0; i < 48; i++) {
    confettiPieces.push({
      x: Math.random() * confettiCanvas.width,
      y: Math.random() * confettiCanvas.height - confettiCanvas.height,
      vy: 26 + Math.random() * 44,
      vx: (Math.random() - 0.5) * 18,
      size: 4 + Math.floor(Math.random() * 4),
      color: colors[i % colors.length],
      phase: Math.random() * Math.PI * 2,
    });
  }

  let ft = 0;
  let prev = performance.now();

  const loop = (now) => {
    const dt = Math.min(0.05, (now - prev) / 1000);
    prev = now;
    ft += dt;

    // 1) Draw animated pixel celebration family portrait (Big Bu, Little Bu & all 3 Quakos + Happy Birthday garlands & confetti!)
    const bw = 308;
    const bh = 148;
    bCtx.clearRect(0, 0, bw, bh);

    // Cozy starry sky gradient
    const sky = bCtx.createLinearGradient(0, 0, 0, bh);
    sky.addColorStop(0, '#1f1c3a');
    sky.addColorStop(0.65, '#3b2c52');
    sky.addColorStop(1, '#2a3c36');
    bCtx.fillStyle = sky;
    bCtx.fillRect(0, 0, bw, bh);

    // Twinkling stars
    for (let i = 0; i < 18; i++) {
      const sx = (i * 53 + 17) % bw;
      const sy = (i * 29 + 18) % (bh * 0.55);
      const a = 0.35 + 0.65 * Math.abs(Math.sin(ft * 2.4 + i));
      bCtx.fillStyle = `rgba(255, 244, 200, ${a})`;
      bCtx.fillRect(sx, sy, 2, 2);
    }

    // Festive Happy Birthday bunting garlands draped across both upper corners!
    const flagColors = ['#ff8fa3', '#ffe066', '#98e2c6', '#ffb88c', '#c7a4ff'];
    const drawGarland = (x0, y0, cx, cy, x1, y1, count, offset) => {
      bCtx.save();
      bCtx.strokeStyle = 'rgba(255, 238, 196, 0.78)';
      bCtx.lineWidth = 1.3;
      bCtx.beginPath();
      bCtx.moveTo(x0, y0);
      bCtx.quadraticCurveTo(cx, cy, x1, y1);
      bCtx.stroke();
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        const fx = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * cx + u * u * x1;
        const fy = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * cy + u * u * y1;
        const sway = Math.sin(ft * 2.5 + i + offset) * 1.1;
        bCtx.fillStyle = '#26182c';
        bCtx.beginPath();
        bCtx.moveTo(fx - 7.5, fy);
        bCtx.lineTo(fx + 7.5, fy);
        bCtx.lineTo(fx + sway, fy + 13);
        bCtx.closePath();
        bCtx.fill();
        bCtx.fillStyle = flagColors[(i + offset) % flagColors.length];
        bCtx.beginPath();
        bCtx.moveTo(fx - 6.2, fy + 1);
        bCtx.lineTo(fx + 6.2, fy + 1);
        bCtx.lineTo(fx + sway, fy + 11.4);
        bCtx.closePath();
        bCtx.fill();
      }
      bCtx.restore();
    };
    drawGarland(-4, 14, 68, 36, 140, 2, 6, 0);
    drawGarland(168, 2, 240, 36, bw + 4, 14, 6, 2);

    // Gentle festive confetti inside the Happy Birthday banner!
    for (const bp of bannerConfetti) {
      bp.y += bp.vy * dt;
      const bx = bp.x + Math.sin(ft * 2 + bp.phase) * 7;
      if (bp.y > bh - 16) {
        bp.y = -4;
        bp.x = Math.random() * bw;
      }
      bCtx.fillStyle = bp.color;
      bCtx.globalAlpha = 0.78;
      bCtx.fillRect(Math.round(bx), Math.round(bp.y), bp.size, bp.size);
    }
    bCtx.globalAlpha = 1;

    // Soft grassy hill ground
    bCtx.fillStyle = '#365442';
    bCtx.fillRect(0, bh - 28, bw, 28);
    bCtx.fillStyle = '#476e54';
    bCtx.fillRect(0, bh - 28, bw, 4);

    // All 5 family members celebrating!
    drawQuako(bCtx, 46, bh - 10, { variant: 'tux1', scale: 2.1, facing: 1, sitting: true, happy: true, time: ft });
    drawQuako(bCtx, 92, bh - 8, { variant: 'tux2', scale: 2.1, facing: 1, sitting: true, happy: true, time: ft + 0.5 });

    drawCoupleHug(bCtx, 166, bh - 10, { scale: 2.55, time: ft });

    drawQuako(bCtx, 250, bh - 10, { variant: 'tabby', scale: 2.15, facing: -1, walking: true, happy: true, time: ft });

    // Bouncing floating hearts above them
    drawPixelHeart(bCtx, 166, 22 + Math.sin(ft * 3.2) * 3, 2, '#ff6b81');
    drawPixelHeart(bCtx, 114, 38 + Math.cos(ft * 2.7) * 3, 1.5, '#ffb3c1');
    drawPixelHeart(bCtx, 224, 38 + Math.sin(ft * 2.9 + 1) * 3, 1.5, '#ffe066');

    // 2) Draw falling cozy pixel confetti across finale screen
    cCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    for (const p of confettiPieces) {
      p.y += p.vy * dt;
      p.x += (p.vx + Math.sin(ft * 2 + p.phase) * 14) * dt;
      if (p.y > confettiCanvas.height + 10) {
        p.y = -12;
        p.x = Math.random() * confettiCanvas.width;
      }
      cCtx.fillStyle = p.color;
      cCtx.globalAlpha = 0.72;
      cCtx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    cCtx.globalAlpha = 1;

    finaleRafId = requestAnimationFrame(loop);
  };

  finaleRafId = requestAnimationFrame(loop);
}

function stopFinaleAnimations() {
  if (finaleRafId) {
    cancelAnimationFrame(finaleRafId);
    finaleRafId = null;
  }
}

// =========================================================================
// COVER SCREEN BIRTHDAY DECORATIONS (BUNTING, CAKE WITH CANDLES & CONFETTI)
// =========================================================================
const coverDecorCanvas = document.getElementById('cover-decor-canvas');
const coverDecorCtx = coverDecorCanvas.getContext('2d');
coverDecorCtx.setTransform(2, 0, 0, 2, 0, 0);
coverDecorCtx.imageSmoothingEnabled = false;

const coverConfetti = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 53 + 17) % CANVAS_W,
  y: (i * 39) % CANVAS_H,
  vy: 16 + (i % 5) * 6,
  size: 2.5 + (i % 3),
  color: ['#ffe066', '#ff8fa3', '#a8e6cf', '#ffd3b6', '#c7ceea', '#fff5d6'][i % 6],
  phase: i * 0.9,
}));

function drawCoverDecor(t, dt) {
  const c = coverDecorCtx;
  c.clearRect(0, 0, CANVAS_W, CANVAS_H);

  // 1) Festive birthday bunting garland draped warmly across the top edge
  const flagColors = ['#ff8fa3', '#ffe066', '#98e2c6', '#ffb88c', '#c7a4ff'];
  c.save();
  c.strokeStyle = 'rgba(255, 236, 190, 0.72)';
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(-4, 24);
  c.quadraticCurveTo(CANVAS_W / 2, 62, CANVAS_W + 4, 24);
  c.stroke();

  const numFlags = 11;
  for (let i = 0; i < numFlags; i++) {
    const u = (i + 0.5) / numFlags;
    // Point along quadratic curve B(u)
    const x = (1 - u) * (1 - u) * -4 + 2 * (1 - u) * u * (CANVAS_W / 2) + u * u * (CANVAS_W + 4);
    const y = (1 - u) * (1 - u) * 24 + 2 * (1 - u) * u * 62 + u * u * 24;
    const sway = Math.sin(t * 2.2 + i * 0.7) * 1.4;
    c.fillStyle = '#2a1c30';
    c.beginPath();
    c.moveTo(x - 10, y);
    c.lineTo(x + 10, y);
    c.lineTo(x + sway, y + 18);
    c.closePath();
    c.fill();
    c.fillStyle = flagColors[i % flagColors.length];
    c.beginPath();
    c.moveTo(x - 8.5, y + 1);
    c.lineTo(x + 8.5, y + 1);
    c.lineTo(x + sway, y + 16);
    c.closePath();
    c.fill();
  }
  c.restore();

  // 2) Gentle falling festive pixel confetti
  for (const p of coverConfetti) {
    p.y += p.vy * dt;
    const drawX = p.x + Math.sin(t * 1.6 + p.phase) * 10;
    if (p.y > CANVAS_H + 8) {
      p.y = -8;
      p.x = Math.random() * CANVAS_W;
    }
    c.fillStyle = p.color;
    c.globalAlpha = 0.72;
    c.fillRect(Math.round(drawX), Math.round(p.y), Math.round(p.size), Math.round(p.size));
  }
  c.globalAlpha = 1;

  // 3) Live flickering warm candlelight shimmer over the 5 big cake candles (shifted up 28px cleanly!)
  const candleSpots = [
    [147, 150],
    [164, 157],
    [180, 150],
    [196, 157],
    [213, 150],
  ];
  candleSpots.forEach(([fx, fy], idx) => {
    const flick = 0.24 + 0.16 * Math.abs(Math.sin(t * 7.2 + idx * 1.9));
    const g = c.createRadialGradient(fx, fy, 1, fx, fy, 16);
    g.addColorStop(0, `rgba(255, 240, 165, ${flick})`);
    g.addColorStop(1, 'rgba(255, 210, 100, 0)');
    c.fillStyle = g;
    c.fillRect(fx - 18, fy - 18, 36, 36);
  });

  // 4) Cute miniature glowing Love Letter centered right on the front of the birthday cake!
  drawMiniLetter(c, CANVAS_W / 2, 336, { height: 52, time: t });
}

// =========================================================================
// MAIN ANIMATION LOOP
// =========================================================================

let coverTime = 0;

function mainLoop(now) {
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000 || 0.016);
  lastFrameTime = now;

  if (mode === 'cover') {
    coverTime += dt;
    drawCoverDecor(coverTime, dt);
  } else if (mode === 'story' && scenes[sceneIndex]) {
    const scene = scenes[sceneIndex];
    scene.update(dt);

    const bg = bgImages[scene.bgKey];
    if (bg) {
      scene.draw(ctx, bg);
    } else {
      ctx.fillStyle = '#1f1826';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }

    syncUI(dt);

    if (!transitioning && scene.isComplete()) {
      goToScene(sceneIndex + 1);
    }
  }

  requestAnimationFrame(mainLoop);
}

// Boot
applyConfigText();
Promise.all([preloadImages(), preloadSprites()]).then(() => {
  document.getElementById('loading-hint')?.classList.add('hidden');
  startBtn.disabled = false;
  lastFrameTime = performance.now();
  requestAnimationFrame(mainLoop);
});
