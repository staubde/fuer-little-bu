// All 6 animated story scenes on the 360x640 logical 9:16 canvas
// Coordinates are calibrated directly to the painted backgrounds in assets/bg-*.jpg

import {
  drawBigBu,
  drawLittleBu,
  drawCoupleHug,
  drawQuako,
  drawPixelHeart,
  drawStressCloud,
  drawOfficePlant,
  drawPaperPlane,
  drawSpeechBubble,
  drawNotificationPing,
} from './sprites.js';

export const CANVAS_W = 360;
export const CANVAS_H = 640;

// Shared particle helper
function spawnBurst(particles, x, y, count, type = 'heart') {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const speed = 28 + Math.random() * 56;
    particles.push({
      type,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - (type === 'splash' ? 75 : 22),
      life: 0,
      maxLife: type === 'splash' ? 0.65 + Math.random() * 0.35 : 1.0 + Math.random() * 0.7,
      size: type === 'heart' ? (Math.random() > 0.5 ? 2 : 1.5) : 2 + Math.random() * 2.5,
      color:
        type === 'splash'
          ? Math.random() > 0.45
            ? '#dff8ff'
            : '#7fd4e6'
          : type === 'sparkle'
            ? Math.random() > 0.5
              ? '#ffe27a'
              : '#fff6cc'
            : Math.random() > 0.35
              ? '#ff6b81'
              : '#ffb3c1',
    });
  }
}

function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life += dt;
    if (p.life >= p.maxLife) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.type === 'splash') {
      p.vy += 220 * dt;
    } else {
      p.vy -= 12 * dt;
      p.vx *= Math.pow(0.97, dt * 60);
    }
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, 1 - p.life / p.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (p.type === 'heart') {
      drawPixelHeart(ctx, p.x, p.y, Math.max(1, Math.round(p.size)), p.color);
    } else if (p.type === 'sparkle') {
      const sz = Math.round(p.size);
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x) - sz, Math.round(p.y), sz * 2 + 1, 2);
      ctx.fillRect(Math.round(p.x), Math.round(p.y) - sz, 2, sz * 2 + 1);
    } else {
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), Math.ceil(p.size), Math.ceil(p.size));
    }
    ctx.restore();
  }
}

function drawFireflies(ctx, time, count = 12, color = '#ffe58a', yMin = 90, yMax = 440) {
  for (let i = 0; i < count; i++) {
    const seed = i * 73.13;
    const x = ((seed * 19 + Math.sin(time * 0.55 + seed) * 28) % (CANVAS_W - 24)) + 12;
    const y = yMin + ((seed * 31) % (yMax - yMin)) + Math.cos(time * 0.7 + seed) * 14;
    const glow = 0.3 + 0.7 * Math.abs(Math.sin(time * 1.8 + seed));
    ctx.save();
    ctx.globalAlpha = glow * 0.4;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = glow;
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
    ctx.restore();
  }
}

// =========================================================================
// SCENE DEFINITIONS
// Each scene returns an instance with:
//   id, bgKey, mood, chapterLabel, getDialogue(), getActionPrompt(),
//   update(dt), draw(ctx, bgImg), onTap(x, y, audio), isComplete()
// =========================================================================

// Crisp animated dark-theme code editor on Big Bu's Left Monitor & Laptop in Homeoffice!
function drawOfficeCodeScreens(ctx, t, sleeping) {
  const codeLines = [
    [['#c792ea', 6], ['#82aaff', 9], ['#ffcb6b', 7]],
    [['#7fdbca', 4], ['#c3e88d', 11], ['#f07178', 5]],
    [['#82aaff', 8], ['#c792ea', 5], ['#c3e88d', 9]],
    [['#ffcb6b', 5], ['#89ddff', 10], ['#c792ea', 4]],
    [['#f07178', 7], ['#c3e88d', 8], ['#82aaff', 6]],
    [['#c792ea', 5], ['#ffcb6b', 9], ['#7fdbca', 7]],
    [['#82aaff', 6], ['#c3e88d', 12]],
    [['#7fdbca', 5], ['#f07178', 6], ['#ffcb6b', 8]],
  ];

  // 1) Left Monitor — exact angled perspective quad calibrated from bg-homeoffice.jpg!
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(91, 234);
  ctx.lineTo(136, 230);
  ctx.lineTo(136, 257);
  ctx.lineTo(91, 260);
  ctx.closePath();
  ctx.clip();

  // Dark VS Code editor background + subtle left sidebar
  ctx.fillStyle = sleeping ? '#1a1a26' : '#181c2c';
  ctx.fillRect(90, 229, 48, 33);
  if (!sleeping) {
    ctx.fillStyle = '#121521';
    ctx.fillRect(90, 229, 8, 33);
    // Tiny explorer dots in sidebar
    ctx.fillStyle = '#4e5c82';
    for (let s = 0; s < 5; s++) {
      ctx.fillRect(92, 235 + s * 4.5, 4, 1.5);
    }

    // Syntax-highlighted pixel code lines (tilted subtly along monitor angle + slow scroll!)
    const scrollRow = Math.floor(t * 0.9) % codeLines.length;
    for (let row = 0; row < 7; row++) {
      const tokens = codeLines[(row + scrollRow) % codeLines.length];
      let cx = 100 + ((row % 3 === 1 || row % 3 === 2) ? 3 : 0);
      for (const [color, w] of tokens) {
        const yTilt = 234 + row * 3.5 - (cx - 100) * 0.085;
        ctx.fillStyle = color;
        ctx.fillRect(cx, yTilt, w, 1.8);
        cx += w + 2;
      }
    }

    // Blinking terminal/editor cursor!
    if (Math.floor(t * 2.6) % 2 === 0) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(122, 253, 2, 3);
    }
  }
  ctx.restore();

  // 2) Laptop Screen — crisp flat coding terminal right in center!
  ctx.save();
  ctx.fillStyle = sleeping ? '#171722' : '#161b26';
  ctx.fillRect(126, 264, 28, 16);
  if (!sleeping) {
    const promptColors = ['#7fdbca', '#c3e88d', '#82aaff', '#ffcb6b'];
    for (let row = 0; row < 4; row++) {
      const y = 266.5 + row * 3.3;
      ctx.fillStyle = '#c792ea';
      ctx.fillRect(128, y, 2, 1.6);
      ctx.fillStyle = promptColors[row % promptColors.length];
      const len = 8 + ((row * 5 + Math.floor(t * 2)) % 12);
      ctx.fillRect(131.5, y, len, 1.6);
    }
    if (Math.floor(t * 3) % 2 === 0) {
      ctx.fillStyle = '#a8ffdb';
      ctx.fillRect(145, 276.4, 2.5, 2);
    }
  }
  ctx.restore();
}

export function createScenes() {
  return [
    createClassroomScene(),
    createHomeofficeScene(),
    createLivingroomScene(),
    createTrailScene(),
    createMillScene(),
    createSpaScene(),
  ];
}

// --- SZENE 1: LITTLE BUS CHAOTISCHE KLASSE ---
function createClassroomScene() {
  let t = 0;
  let clearedCount = 0;
  let bellRung = false;
  let exitTimer = 0;
  let littleBuX = 180;
  let littleBuY = 412;
  let littleBuScale = 3.0;
  const particles = [];

  // Internationale Klasse: Deutsch, Ukrainisch ("Ich verstehe nicht!") & Arabisch ("Lehrerin! Frage!")
  const chaosItems = [
    { id: 0, x: 96, y: 252, label: 'Frau Stauber!!', active: true },
    { id: 1, x: 266, y: 248, label: 'Я не розумію!', active: true },
    { id: 2, x: 184, y: 168, label: 'أستاذة! سؤال!', active: true },
    { id: 3, x: 86, y: 192, label: 'Heft vergessen!', active: true },
    { id: 4, x: 268, y: 190, label: 'Wann ist Pause?!', active: true },
  ];

  const planes = [
    { x: -20, y: 265, vx: 68, vy: -8 },
    { x: 380, y: 315, vx: -74, vy: -12 },
    { x: 40, y: 210, vx: 58, vy: 6 },
  ];

  return {
    id: 'classroom',
    bgKey: 'classroom',
    mood: 'stress',
    chapterLabel: 'Kapitel 1 · Little Bus Alltag',
    getDialogue() {
      if (!bellRung) {
        if (clearedCount === 0) {
          return {
            speaker: 'Klassenzimmer',
            text: 'Wieder volles Chaos im Klassenzimmer — fünf Sprachen durcheinander, Zettel überall und der Kopf brummt...',
          };
        }
        return {
          speaker: 'Little Bu',
          text: 'Nur noch ganz kurz durchhalten... gleich klingelt endlich die Schulglocke!',
        };
      }
      return {
        speaker: 'Klingeling! 🔔',
        text: 'Endlich Feierabend! Schnell Sachen packen und ab nach Hause...',
      };
    },
    getActionPrompt() {
      if (bellRung) return null;
      const remaining = chaosItems.length - clearedCount;
      if (remaining > 0) {
        return `Tippe die Stresswolken weg (${remaining} übrig) ☁️`;
      }
      return 'Schulglocke läuten für Feierabend 🔔';
    },
    update(dt) {
      t += dt;
      updateParticles(particles, dt);
      if (!bellRung) {
        for (const p of planes) {
          p.x += p.vx * dt;
          p.y += Math.sin(t * 4 + p.x * 0.03) * 18 * dt;
          if (p.vx > 0 && p.x > CANVAS_W + 30) p.x = -30;
          if (p.vx < 0 && p.x < -30) p.x = CANVAS_W + 30;
        }
      } else {
        exitTimer += dt;
        // Walk diagonally up-right through the open gap between teacher desk (x=236) & student desks to y=288,
        // then exit right across the completely clear floorboards ABOVE the student desk (never touching any desk!)
        if (exitTimer > 0.45 && exitTimer <= 1.45) {
          const p = (exitTimer - 0.45) / 1.0;
          littleBuX = 180 + p * 72;
          littleBuY = 412 - p * 124;
          littleBuScale = 3.0 - p * 0.72;
        } else if (exitTimer > 1.45) {
          littleBuY = 288;
          littleBuScale = 2.28;
          littleBuX += 108 * dt;
        }
      }
    },
    draw(ctx, bgImg) {
      ctx.drawImage(bgImg, 0, 0, CANVAS_W, CANVAS_H);

      // Subtle cool stress tint that fades as chaos clears
      const stressRatio = bellRung ? 0 : (chaosItems.length - clearedCount) / chaosItems.length;
      if (stressRatio > 0) {
        ctx.fillStyle = `rgba(45, 58, 86, ${0.14 * stressRatio})`;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }

      // Flying paper airplanes while chaotic
      if (!bellRung) {
        for (const p of planes) {
          const angle = p.vx > 0 ? -0.1 : Math.PI + 0.1;
          drawPaperPlane(ctx, p.x, p.y, angle);
        }
      }

      // Little Bu standing in front of the teacher's desk -> exits smoothly up the center aisle & out the back corridor!
      const isWalkingOut = bellRung && exitTimer > 0.5;
      drawLittleBu(ctx, littleBuX, littleBuY, {
        scale: littleBuScale,
        facing: 1,
        pose: isWalkingOut ? 'walk' : bellRung ? 'idle' : 'teach',
        mood: bellRung ? 'happy' : 'stressed',
        time: t,
      });

      // Active chaos clouds & student speech bubbles
      if (!bellRung) {
        for (const item of chaosItems) {
          if (!item.active) continue;
          const bob = Math.sin(t * 3.2 + item.id * 2) * 3.5;
          drawStressCloud(ctx, item.x, item.y + 4 + bob, 1.05, t + item.id);
          drawSpeechBubble(ctx, item.x, item.y - 16 + bob, item.label, {
            bg: '#fff8e8',
            fg: '#3a2b2e',
            border: '#635361',
            fontSize: 9.5,
          });
        }

        // Glowing school bell hint on the wall clock once all clouds cleared
        if (clearedCount >= chaosItems.length) {
          const pulse = 14 + Math.sin(t * 8) * 3;
          ctx.save();
          ctx.strokeStyle = '#ffe066';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(180, 96, pulse + 10, 0, Math.PI * 2);
          ctx.stroke();
          drawSpeechBubble(ctx, 180, 146, '🔔 Klingeln!', {
            bg: '#fff4c2',
            fg: '#573b10',
            border: '#c78c20',
            fontSize: 10.5,
          });
          ctx.restore();
        }
      } else {
        drawSpeechBubble(ctx, Math.min(littleBuX, 268), littleBuY - 122 * (littleBuScale / 3), 'Endlich raus! 😮‍💨', {
          bg: '#fffdf5',
          fg: '#2e4736',
          border: '#5a8a68',
          fontSize: 10,
        });
      }

      drawParticles(ctx, particles);
    },
    onTap(x, y, audio) {
      if (bellRung) return false;
      // Check if user tapped near an active cloud, otherwise clear the next remaining cloud!
      const activeList = chaosItems.filter((c) => c.active);
      if (activeList.length > 0) {
        let target = activeList[0];
        let bestDist = Infinity;
        for (const c of activeList) {
          const d = Math.hypot(x - c.x, y - c.y);
          if (d < bestDist) {
            bestDist = d;
            target = c;
          }
        }
        target.active = false;
        clearedCount++;
        audio.playPop();
        spawnBurst(particles, target.x, target.y, 8, 'sparkle');
        return true;
      }

      // All clouds cleared -> ring school bell!
      bellRung = true;
      audio.playSchoolBell();
      spawnBurst(particles, 180, 96, 14, 'sparkle');
      return true;
    },
    isComplete() {
      return bellRung && exitTimer > 2.85;
    },
  };
}

// --- SZENE 2: BIG BUS HOMEOFFICE & REMOTE-MEETINGS ---
function createHomeofficeScene() {
  let t = 0;
  let pingsCleared = 0;
  let laptopClosed = false;
  let doneTimer = 0;
  let quakoHappyTimer = 0;
  const particles = [];

  const pings = [
    { id: 0, x: 106, y: 215, text: 'Hörst du mich?!', active: true },
    { id: 1, x: 244, y: 228, text: 'Kurzer Call? 📞', active: true },
    { id: 2, x: 175, y: 165, text: 'Meeting 6/7 💻', active: true },
  ];

  return {
    id: 'homeoffice',
    bgKey: 'homeoffice',
    mood: 'stress',
    chapterLabel: 'Kapitel 2 · Big Bus Homeoffice',
    getDialogue() {
      if (!laptopClosed) {
        if (pingsCleared === 0) {
          return {
            speaker: 'Homeoffice',
            text: 'Währenddessen bei Big Bu: Ein Remote-Meeting jagt das nächste, der Bildschirm glüht...',
          };
        }
        return {
          speaker: 'Big Bu',
          text: 'Noch die letzten Pings wegklicken — und dann ist Schluss für heute!',
        };
      }
      return {
        speaker: 'Big Bu',
        text: 'Laptop zu! Und ich höre gerade schon den Schlüssel an der Wohnungstür... 💛',
      };
    },
    getActionPrompt() {
      if (laptopClosed) return null;
      if (pingsCleared < 3) {
        return `Tippe die Meetings weg (${3 - pingsCleared} übrig) 💻`;
      }
      return 'Laptop zuklappen & Feierabend! ✨';
    },
    update(dt) {
      t += dt;
      updateParticles(particles, dt);
      if (quakoHappyTimer > 0) quakoHappyTimer -= dt;
      if (laptopClosed) doneTimer += dt;
      // Subtle flying green leaf crumbs when the office Quako nibbles the floor plant beside the bookshelf!
      const isNibbling = quakoHappyTimer <= 0 && !laptopClosed && (t % 2.4) > 1.35;
      if (isNibbling && Math.floor((t - dt) * 6) !== Math.floor(t * 6)) {
        particles.push({
          type: 'crumb',
          x: 294 + (Math.random() - 0.5) * 6,
          y: 356,
          vx: (Math.random() - 0.5) * 24,
          vy: -22 - Math.random() * 16,
          life: 0,
          maxLife: 0.55,
          size: 2.5,
          color: Math.random() > 0.4 ? '#8ec458' : '#5e9242',
        });
      }
    },
    draw(ctx, bgImg) {
      ctx.drawImage(bgImg, 0, 0, CANVAS_W, CANVAS_H);

      // Gentle steam rising from the coffee mug on the desk (~x=88, y=274)
      for (let i = 0; i < 3; i++) {
        const phase = (t * 0.9 + i * 0.35) % 1;
        ctx.fillStyle = `rgba(255, 250, 240, ${(1 - phase) * 0.45})`;
        ctx.fillRect(
          Math.round(88 + Math.sin(t * 3 + i) * 3),
          Math.round(270 - phase * 22),
          3,
          3,
        );
      }

      // Crisp dark-mode IDE code editor on Big Bu's Left Monitor & Laptop!
      drawOfficeCodeScreens(ctx, t, laptopClosed);

      // Subtle screen glow flicker while laptop is open
      if (!laptopClosed) {
        const flicker = 0.06 + Math.sin(t * 9) * 0.02;
        ctx.fillStyle = `rgba(110, 195, 255, ${flicker})`;
        ctx.fillRect(88, 228, 104, 54);
      } else {
        // Warm relaxed sunset glow once closed
        ctx.fillStyle = 'rgba(255, 196, 115, 0.12)';
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }

      // Big Bu at the homeoffice desk (standing/stretching once laptop closed)
      drawBigBu(ctx, laptopClosed ? 168 : 138, 412, {
        scale: 3,
        facing: laptopClosed ? 1 : -1,
        pose: laptopClosed ? 'idle' : 'sit',
        mood: laptopClosed ? 'happy' : 'stressed',
        time: t,
      });

      // Lush botanical potted plant nestled naturally in the sunlit corner right beside the bookshelf!
      const isNibbling = quakoHappyTimer <= 0 && !laptopClosed && (t % 2.4) > 1.35;
      drawOfficePlant(ctx, 322, 376, {
        nibbled: isNibbling && Math.floor(t * 7) % 2 === 0,
        height: 68,
      });

      // The black Quako with white chest, black snout & thin vertical white stripe tucked right beside the bookshelf & plant!
      drawQuako(ctx, 276 + (isNibbling ? 3 : 0), 380, {
        variant: 'tux2',
        scale: 2.35,
        facing: quakoHappyTimer > 0 ? -1 : 1,
        sitting: true,
        happy: quakoHappyTimer > 0 || laptopClosed,
        time: t,
      });

      if (quakoHappyTimer > 0) {
        drawSpeechBubble(ctx, 274, 336, 'Brrrb! 😇', { fontSize: 9.5 });
      } else if (isNibbling) {
        drawSpeechBubble(ctx, 294, 322, '*knabber* 🌿', {
          bg: '#f2ffe8',
          fg: '#2b5424',
          border: '#5c9149',
          fontSize: 9,
        });
      }

      // Notification pings
      if (!laptopClosed) {
        for (const p of pings) {
          if (!p.active) continue;
          const bob = Math.sin(t * 3.8 + p.id * 1.7) * 3;
          drawNotificationPing(ctx, p.x, p.y + bob, p.text, t + p.id);
        }
        if (pingsCleared >= 3) {
          drawSpeechBubble(ctx, 140, 265, '💻 Zuklappen!', {
            bg: '#e8fff0',
            fg: '#1e5233',
            border: '#449e67',
            fontSize: 10.5,
          });
        }
      } else {
        drawSpeechBubble(ctx, 168, 286, 'Feierabend! ✨', {
          bg: '#fff9e6',
          fg: '#4a3214',
          border: '#c99338',
          fontSize: 10,
        });
      }

      drawParticles(ctx, particles);
    },
    onTap(x, y, audio) {
      // Bonus easter egg: catch the office Quako nibbling the plant beside the bookshelf!
      if (Math.hypot(x - 288, y - 360) < 54) {
        quakoHappyTimer = 1.9;
        audio.playMeow(false);
        spawnBurst(particles, 276, 344, 5, 'heart');
        return true;
      }

      if (laptopClosed) return false;

      const activeList = pings.filter((p) => p.active);
      if (activeList.length > 0) {
        let target = activeList[0];
        let bestDist = Infinity;
        for (const p of activeList) {
          const d = Math.hypot(x - p.x, y - p.y);
          if (d < bestDist) {
            bestDist = d;
            target = p;
          }
        }
        target.active = false;
        pingsCleared++;
        audio.playPop();
        spawnBurst(particles, target.x, target.y, 7, 'sparkle');
        return true;
      }

      laptopClosed = true;
      audio.playLaptopClose();
      spawnBurst(particles, 145, 290, 14, 'sparkle');
      return true;
    },
    isComplete() {
      return laptopClosed && doneTimer > 2.4;
    },
  };
}

// --- SZENE 3: HEIMKOMMEN, UMARMUNG & DIE 3 QUAKOS ---
function createLivingroomScene() {
  let t = 0;
  // Phases: 'enter' -> 'waitHug' -> 'hugging' -> 'quakosArrive' -> 'readyLeave' -> 'leaving'
  let phase = 'enter';
  let phaseT = 0;
  let lilX = 46;
  let bigX = 232;
  let quakosOffset = 140; // enter from right side
  const quakoTalk = [0, 0, 0];
  const particles = [];

  const quakoTargets = [
    { variant: 'tux1', x: 96, y: 432, facing: 1 },
    { variant: 'tux2', x: 248, y: 434, facing: -1 },
    { variant: 'tabby', x: 294, y: 424, facing: -1 },
  ];

  return {
    id: 'livingroom',
    bgKey: 'livingroom',
    mood: 'cozy',
    chapterLabel: 'Kapitel 3 · Zuhause & die Quakos',
    getDialogue() {
      if (phase === 'enter' || phase === 'waitHug') {
        return {
          speaker: 'Zuhause',
          text: 'Beide sind erschöpft vom langen Tag — die grauen Alltagswolken hängen noch über Big Bu und Little Bu...',
        };
      }
      if (phase === 'hugging') {
        return {
          speaker: 'Big Bu & Little Bu',
          text: 'Eine richtig feste Umarmung — und sofort verfliegt der ganze Alltagsstress. 💛',
        };
      }
      if (phase === 'quakosArrive' || phase === 'readyLeave') {
        return {
          speaker: 'Big Bu',
          text: 'Selbst die Quakos spüren es! Wir schnappen uns eine Auszeit und hauen ab aus unserem Alltag ins Grüne.',
        };
      }
      return {
        speaker: 'Alle zusammen',
        text: 'Auf geht’s! Raus aus dem Alltag — und die Quakos marschieren direkt mit los! 🐾',
      };
    },
    getActionPrompt() {
      if (phase === 'waitHug') return 'Tippe für eine große Umarmung 💛';
      if (phase === 'readyLeave') return 'Gemeinsam losmarschieren! 🌿 (oder Quakos streicheln 🐾)';
      return null;
    },
    update(dt) {
      t += dt;
      phaseT += dt;
      updateParticles(particles, dt);
      for (let i = 0; i < 3; i++) {
        if (quakoTalk[i] > 0) quakoTalk[i] -= dt;
      }

      if (phase === 'enter') {
        lilX = Math.min(126, lilX + 68 * dt);
        if (lilX >= 126) {
          phase = 'waitHug';
          phaseT = 0;
        }
      } else if (phase === 'hugging') {
        lilX += (164 - lilX) * Math.min(1, dt * 5);
        bigX += (196 - bigX) * Math.min(1, dt * 5);
        if (phaseT > 1.8) {
          phase = 'quakosArrive';
          phaseT = 0;
        }
      } else if (phase === 'quakosArrive') {
        quakosOffset = Math.max(0, quakosOffset - 125 * dt);
        if (quakosOffset <= 0 && phaseT > 1.3) {
          phase = 'readyLeave';
          phaseT = 0;
        }
      } else if (phase === 'leaving') {
        lilX += 85 * dt;
        bigX += 85 * dt;
        quakosOffset -= 95 * dt; // march right too!
      }
    },
    draw(ctx, bgImg) {
      ctx.drawImage(bgImg, 0, 0, CANVAS_W, CANVAS_H);

      // Warm golden sunset dust motes in the sunbeam
      drawFireflies(ctx, t, 10, '#ffe399', 150, 390);

      // Warm golden aura bloom once hugging!
      if (phase !== 'enter' && phase !== 'waitHug') {
        const glow = Math.min(1, phaseT + (phase === 'hugging' ? 0 : 1));
        const grad = ctx.createRadialGradient(180, 360, 10, 180, 360, 185);
        grad.addColorStop(0, `rgba(255, 214, 128, ${0.28 * glow})`);
        grad.addColorStop(1, 'rgba(255, 214, 128, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      }

      const isHug = phase === 'hugging';
      const isWalk = phase === 'leaving';

      // Draw Big Bu & Little Bu (dedicated cozy full-body Hug sprite when hugging!)
      if (isHug) {
        drawCoupleHug(ctx, 180, 414, { scale: 3, time: t });
      } else {
        drawBigBu(ctx, bigX, 412, {
          scale: 3,
          facing: isWalk ? 1 : -1,
          pose: isWalk ? 'walk' : 'idle',
          mood: phase === 'enter' || phase === 'waitHug' ? 'stressed' : 'love',
          time: t,
        });

        drawLittleBu(ctx, lilX, 412, {
          scale: 3,
          facing: 1,
          pose: phase === 'enter' || isWalk ? 'walk' : 'idle',
          mood: phase === 'enter' || phase === 'waitHug' ? 'stressed' : 'love',
          time: t,
        });
      }

      // Lingering plush 16-bit storm clouds over BOTH Big Bu & Little Bu before the hug!
      if (phase === 'enter' || phase === 'waitHug') {
        drawStressCloud(ctx, lilX, 286, 0.92, t);
        drawStressCloud(ctx, bigX, 276, 0.92, t + 1.4);
      }

      // Floating big heart while hugging
      if (isHug) {
        const floatY = 278 - Math.sin(t * 4) * 5;
        drawPixelHeart(ctx, 180, floatY, 3, '#ff6b81');
      }

      // Draw all 3 Quakos once they arrive!
      if (phase === 'quakosArrive' || phase === 'readyLeave' || phase === 'leaving') {
        quakoTargets.forEach((q, idx) => {
          const isMoving = phase === 'quakosArrive' ? quakosOffset > 2 : phase === 'leaving';
          const qx =
            phase === 'leaving'
              ? q.x - quakosOffset
              : idx === 0
                ? q.x - quakosOffset * 0.7
                : q.x + quakosOffset;
          const qFacing = phase === 'leaving' ? 1 : q.facing;

          drawQuako(ctx, qx, q.y, {
            variant: q.variant,
            scale: 2.5,
            facing: qFacing,
            walking: isMoving,
            sitting: !isMoving,
            happy: quakoTalk[idx] > 0 || phase === 'readyLeave',
            time: t + idx * 0.4,
          });

          if (quakoTalk[idx] > 0) {
            drawSpeechBubble(ctx, qx, q.y - 40, idx === 2 ? 'Brrrb! 🐾' : 'Brrrb! ❤️', {
              fontSize: 9,
            });
          }
        });
      }

      drawParticles(ctx, particles);
    },
    onTap(x, y, audio) {
      if (phase === 'waitHug') {
        phase = 'hugging';
        phaseT = 0;
        audio.playHug();
        spawnBurst(particles, 180, 325, 16, 'heart');
        spawnBurst(particles, lilX, 286, 9, 'sparkle');
        spawnBurst(particles, bigX, 276, 9, 'sparkle');
        return true;
      }

      if (phase === 'readyLeave') {
        // Check if she tapped a Quako to pet it!
        for (let i = 0; i < quakoTargets.length; i++) {
          const q = quakoTargets[i];
          if (Math.hypot(x - q.x, y - (q.y - 16)) < 34) {
            quakoTalk[i] = 1.4;
            audio.playMeow(q.variant === 'tabby');
            spawnBurst(particles, q.x, q.y - 26, 5, 'heart');
            return true;
          }
        }
        // Otherwise march out together!
        phase = 'leaving';
        phaseT = 0;
        audio.playTap();
        audio.playMeow(true);
        spawnBurst(particles, 180, 340, 10, 'sparkle');
        return true;
      }
      return false;
    },
    isComplete() {
      return phase === 'leaving' && phaseT > 2.3;
    },
  };
}

// --- SZENE 4: DER WEG INS GRÜNE (FLÜSSIGES WEITERLAUFEN + 1 QUAKOS-STREICHEL-STOPP!) ---
function createTrailScene() {
  let t = 0;
  let progress = 0.04;
  // Phases: 'stroll1' (continuous walk to center) -> 'petStop' (pet all 3 Quakos!) -> 'petDone' (brief joy) -> 'stroll2' (continuous walk to mill!)
  let phase = 'stroll1';
  let phaseT = 0;
  const petted = [false, false, false];
  const quakoJoy = [0, 0, 0];
  const particles = [];

  const butterflies = [
    { x: 90, y: 345, color: '#ffe07d', speed: 18 },
    { x: 250, y: 315, color: '#ffb8d1', speed: -15 },
    { x: 180, y: 295, color: '#a8e6ff', speed: 12 },
  ];

  const getQuakoPositions = (leadX, pathY, isWalking) => [
    { variant: 'tux1', x: leadX - 66, y: pathY + 6, tabby: false },
    { variant: 'tux2', x: leadX - 112, y: pathY - 2, tabby: false },
    { variant: 'tabby', x: leadX + 64 + (isWalking ? Math.sin(t * 3.5) * 6 : 0), y: pathY + 8, tabby: true },
  ];

  return {
    id: 'trail',
    bgKey: 'trail',
    mood: 'journey',
    chapterLabel: 'Kapitel 4 · Raus ins Grüne',
    getDialogue() {
      if (phase === 'stroll1') {
        return {
          speaker: 'Unterwegs',
          text: 'Die Sonne scheint über den Weinbergen von Rheinhessen. Die Luft ist frisch und der Kopf wird endlich frei...',
        };
      }
      if (phase === 'petStop' || phase === 'petDone') {
        return {
          speaker: 'Quakos-Eskorte 🐾',
          text: 'In echt passen sie zu Hause auf die Couch auf — aber hier dürfen die drei Quakos ein Stück mitspazieren!',
        };
      }
      return {
        speaker: 'Big Bu',
        text: 'Schau mal da vorne hinter den Hügeln... wir sind gleich da! ✨',
      };
    },
    getActionPrompt() {
      if (phase === 'petStop') {
        const left = petted.filter((p) => !p).length;
        if (left === 3) return 'Quakos streicheln 🐾';
        return left === 1 ? 'Noch 1 Quako streicheln 🐾' : `Noch ${left} Quakos streicheln 🐾`;
      }
      return null;
    },
    update(dt) {
      t += dt;
      phaseT += dt;
      updateParticles(particles, dt);
      for (let i = 0; i < 3; i++) {
        if (quakoJoy[i] > 0) quakoJoy[i] -= dt;
      }

      if (phase === 'stroll1') {
        progress = Math.min(0.52, progress + 0.115 * dt);
        if (progress >= 0.52) {
          phase = 'petStop';
          phaseT = 0;
        }
      } else if (phase === 'petDone') {
        if (phaseT >= 0.85) {
          phase = 'stroll2';
          phaseT = 0;
        }
      } else if (phase === 'stroll2') {
        progress += 0.125 * dt;
      }

      for (const b of butterflies) {
        b.x += b.speed * dt;
        if (b.x > CANVAS_W + 20) b.x = -20;
        if (b.x < -20) b.x = CANVAS_W + 20;
      }
    },
    draw(ctx, bgImg) {
      ctx.drawImage(bgImg, 0, 0, CANVAS_W, CANVAS_H);

      // Gentle sunbeams & fluttering butterflies
      for (const b of butterflies) {
        const by = b.y + Math.sin(t * 5 + b.x * 0.1) * 8;
        const wing = Math.abs(Math.sin(t * 14 + b.x)) * 3 + 1;
        ctx.fillStyle = b.color;
        ctx.fillRect(Math.round(b.x - wing), Math.round(by), Math.round(wing), 3);
        ctx.fillRect(Math.round(b.x + 1), Math.round(by), Math.round(wing), 3);
      }

      const isWalking = phase === 'stroll1' || phase === 'stroll2';
      const leadX = 44 + progress * 272;
      const pathY = 430;
      const qPositions = getQuakoPositions(leadX, pathY, isWalking);

      // Back Quako (tux2)
      drawQuako(ctx, qPositions[1].x, qPositions[1].y, {
        variant: 'tux2',
        scale: 2.1,
        facing: 1,
        walking: isWalking,
        sitting: !isWalking,
        happy: quakoJoy[1] > 0 || petted[1],
        time: t + 0.5,
      });

      // Big Bu & Little Bu
      drawBigBu(ctx, leadX - 18, pathY, {
        scale: 2.3,
        facing: 1,
        pose: isWalking ? 'walk' : 'idle',
        mood: 'happy',
        time: t,
      });

      drawLittleBu(ctx, leadX + 12, pathY + 4, {
        scale: 2.3,
        facing: 1,
        pose: isWalking ? 'walk' : 'idle',
        mood: 'happy',
        time: t + 0.25,
      });

      drawPixelHeart(ctx, leadX - 2, pathY - 90 + Math.sin(t * 3.5) * 3, 1.5, '#ff7b8f');

      // Foreground Quakos (tux1 + tabby)
      drawQuako(ctx, qPositions[0].x, qPositions[0].y, {
        variant: 'tux1',
        scale: 2.15,
        facing: 1,
        walking: isWalking,
        sitting: !isWalking,
        happy: quakoJoy[0] > 0 || petted[0],
        time: t,
      });

      drawQuako(ctx, qPositions[2].x, qPositions[2].y, {
        variant: 'tabby',
        scale: 2.15,
        facing: 1,
        walking: isWalking,
        sitting: !isWalking,
        happy: quakoJoy[2] > 0 || petted[2],
        time: t + 0.2,
      });

      // Cute bouncing golden indicators above each Quako still waiting to be petted!
      qPositions.forEach((qp, idx) => {
        if (phase === 'petStop' && !petted[idx]) {
          const bounceY = qp.y - 42 + Math.sin(t * 6 + idx * 1.5) * 3.5;
          drawPixelHeart(ctx, qp.x, bounceY, 1.5, '#ffe066');
        }
        if (quakoJoy[idx] > 0) {
          drawSpeechBubble(ctx, qp.x, qp.y - 38, idx === 2 ? 'Brrrb! 🐾' : 'Brrrb! 💛', {
            fontSize: 8.5,
          });
        }
      });

      drawParticles(ctx, particles);
    },
    onTap(x, y, audio) {
      const isWalking = phase === 'stroll1' || phase === 'stroll2';
      const leadX = 44 + progress * 272;
      const pathY = 430;
      const qPositions = getQuakoPositions(leadX, pathY, isWalking);

      // Find nearest Quako tapped directly
      let hitIdx = -1;
      let bestDist = 42;
      for (let i = 0; i < qPositions.length; i++) {
        const d = Math.hypot(x - qPositions[i].x, y - (qPositions[i].y - 16));
        if (d < bestDist) {
          bestDist = d;
          hitIdx = i;
        }
      }

      // During petStop, if she taps the action button (center) or misses slightly, pet the next un-petted Quako cleanly!
      if (hitIdx === -1 && phase === 'petStop') {
        hitIdx = petted.findIndex((p) => !p);
      }

      if (hitIdx !== -1) {
        const qp = qPositions[hitIdx];
        quakoJoy[hitIdx] = 1.5;
        audio.playMeow(qp.tabby);
        spawnBurst(particles, qp.x, qp.y - 24, 6, 'heart');

        if (phase === 'petStop' && !petted[hitIdx]) {
          petted[hitIdx] = true;
          if (petted.every(Boolean)) {
            phase = 'petDone';
            phaseT = 0;
          }
        }
        return true;
      }
      return false;
    },
    isComplete() {
      return phase === 'stroll2' && progress >= 1.18;
    },
  };
}

// --- SZENE 5: ANKUNFT AN JORDAN'S UNTERMÜHLE (ALLE 3 TEXTE PER KLICK BESTÄTIGEN!) ---
function createMillScene() {
  let t = 0;
  // Phases: 'arriving' -> 'wait1' (Text 1) -> 'wait2' (Text 2) -> 'entering' -> 'wait3' (Text 3) -> 'done'
  let phase = 'arriving';
  let enterTimer = 0;
  let coupleX = 48;
  let coupleY = 478;
  const particles = [];

  return {
    id: 'mill',
    bgKey: 'mill',
    mood: 'cozy',
    chapterLabel: "Kapitel 5 · Jordan's Untermühle",
    getDialogue() {
      if (phase === 'arriving' || phase === 'wait1') {
        return {
          speaker: 'Am Ziel',
          text: 'Zwischen Weinbergen, warmen Lichtern und dem sanften Plätschern des Mühlrads...',
        };
      }
      if (phase === 'wait2') {
        return {
          speaker: 'Big Bu',
          text: "Willkommen in Jordan's Untermühle, Little Bu! Hier wartet unsere ganz eigene kleine Auszeit. 💛",
        };
      }
      return {
        speaker: "Jordan's Untermühle",
        text: 'Koffer abstellen, Badesachen an — und direkt rüber in den Wellnessgarten...',
      };
    },
    getActionPrompt() {
      if (phase === 'wait1') return 'Weiter ✨';
      if (phase === 'wait2') return 'Eintreten 🏡';
      if (phase === 'wait3') return 'Ab in die Wellness-Oase ✨';
      return null;
    },
    update(dt) {
      t += dt;
      updateParticles(particles, dt);
      if (phase === 'arriving') {
        // Walk along the open cobblestone lane strictly to the LEFT of the wooden bench
        coupleX = Math.min(116, coupleX + 52 * dt);
        coupleY = Math.max(468, coupleY - 7 * dt);
        if (coupleX >= 116) phase = 'wait1';
      } else if (phase === 'entering') {
        // Walk up the cobblestone path straight toward the arched mill front door
        enterTimer += dt;
        const p = Math.min(1, enterTimer / 1.9);
        coupleX = 116 + p * 18;
        coupleY = 468 - p * 54;
        if (p >= 1) phase = 'wait3';
      }
    },
    draw(ctx, bgImg) {
      ctx.drawImage(bgImg, 0, 0, CANVAS_W, CANVAS_H);

      // Animated chimney smoke curling into sunset sky (~x=262, y=202)
      for (let i = 0; i < 5; i++) {
        const p = (t * 0.32 + i * 0.2) % 1;
        ctx.fillStyle = `rgba(255, 240, 224, ${(1 - p) * 0.42})`;
        ctx.beginPath();
        ctx.arc(262 + p * 22 + Math.sin(t * 2 + i) * 4, 204 - p * 46, 4 + p * 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sparkling water droplets & foam cascading off the painted waterwheel
      for (let i = 0; i < 10; i++) {
        const p = (t * 1.4 + i * 0.13) % 1;
        const wx = 292 + (i % 5) * 9 + Math.sin(t * 5 + i) * 2;
        const wy = 392 + p * 34;
        ctx.fillStyle = `rgba(225, 250, 255, ${(1 - p) * 0.85})`;
        ctx.fillRect(Math.round(wx), Math.round(wy), 2, 3);
      }

      drawFireflies(ctx, t, 14, '#ffd978', 220, 480);

      const pulse = 0.22 + Math.sin(t * 3.2) * 0.05;
      [
        [37, 416],
        [154, 416],
      ].forEach(([lx, ly]) => {
        const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 28);
        g.addColorStop(0, `rgba(255, 215, 115, ${pulse})`);
        g.addColorStop(1, 'rgba(255, 215, 115, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(lx - 30, ly - 30, 60, 60);
      });

      const isWalking = phase === 'arriving' || phase === 'entering';
      const enterProgress = phase === 'entering' ? Math.min(1, enterTimer / 1.9) : phase === 'wait3' || phase === 'done' ? 1 : 0;
      const depthScale = 2.05 - enterProgress * 0.36;
      const fadeAlpha = enterProgress > 0 ? Math.max(0, 1 - Math.max(0, enterProgress - 0.65) / 0.35) : 1;

      if (fadeAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = fadeAlpha;
        drawBigBu(ctx, coupleX - 15 * (depthScale / 2.05), coupleY, {
          scale: depthScale,
          facing: 1,
          pose: isWalking ? 'walk' : 'idle',
          mood: 'love',
          time: t,
        });

        drawLittleBu(ctx, coupleX + 13 * (depthScale / 2.05), coupleY + 3, {
          scale: depthScale,
          facing: 1,
          pose: isWalking ? 'walk' : 'idle',
          mood: 'love',
          time: t + 0.3,
        });
        ctx.restore();
      }

      if (phase === 'wait2') {
        drawPixelHeart(ctx, coupleX, coupleY - 82 + Math.sin(t * 3) * 3, 2, '#ff6b81');
      }

      drawParticles(ctx, particles);
    },
    onTap(x, y, audio) {
      if (phase === 'wait1') {
        phase = 'wait2';
        audio.playTap();
        spawnBurst(particles, coupleX, coupleY - 56, 8, 'heart');
        return true;
      }
      if (phase === 'wait2') {
        phase = 'entering';
        enterTimer = 0;
        audio.playHug();
        spawnBurst(particles, 150, 390, 12, 'sparkle');
        return true;
      }
      if (phase === 'wait3') {
        phase = 'done';
        audio.playTap();
        return true;
      }
      return false;
    },
    isComplete() {
      return phase === 'done';
    },
  };
}

// --- SZENE 6: WELLNESS-OASE & SPRUNG INS WASSER (ALLE 3 TEXTE IN RUHE LESBAR!) ---
function createSpaScene() {
  let t = 0;
  // Phases: 'dock' (Text 1) -> 'jumping' (jump arc, Text 2) -> 'splashed' (Text 2 confirmed by click!) -> 'floating' (Text 3 -> Finale!)
  let phase = 'dock';
  let phaseT = 0;
  let splashDone = false;
  const ripples = [];
  const particles = [];

  return {
    id: 'spa',
    bgKey: 'spa',
    mood: 'spa',
    chapterLabel: 'Kapitel 6 · Wellness-Oase',
    getDialogue() {
      if (phase === 'dock') {
        return {
          speaker: 'Herz & Rebe SPA',
          text: 'Warme Sauna, glitzerndes Wasser, Laternenlicht und der Sternenhimmel über unserer Wellness-Oase...',
        };
      }
      if (phase === 'jumping' || phase === 'splashed') {
        return {
          speaker: 'Platsch!! 💦',
          text: 'Anlauf nehmen und rein ins kühle Nass — was für eine Erfrischung!',
        };
      }
      return {
        speaker: 'Big Bu & Little Bu',
        text: 'Keine Klingel. Keine Meetings. Nur warmes Licht, klares Wasser und wir zwei. 💛',
      };
    },
    getActionPrompt() {
      if (phase === 'dock') return 'Ab in die Wellness-Oase springen! 💦';
      if (phase === 'splashed' && phaseT > 0.6) return 'Weiter entspannen 💛';
      if (phase === 'floating' && phaseT > 0.7) return 'Geburtstags-Überraschung öffnen 🎁';
      return null;
    },
    update(dt) {
      t += dt;
      phaseT += dt;
      updateParticles(particles, dt);

      if (phase === 'jumping' && phaseT >= 0.88 && !splashDone) {
        splashDone = true;
        phase = 'splashed';
        phaseT = 0;
        ripples.push({ x: 224, y: 446, r: 6, life: 0 });
        ripples.push({ x: 266, y: 454, r: 6, life: 0 });
        spawnBurst(particles, 245, 442, 24, 'splash');
      }

      if ((phase === 'splashed' || phase === 'floating') && Math.floor((t - dt) * 1.1) !== Math.floor(t * 1.1)) {
        ripples.push({ x: 226, y: 448, r: 8, life: 0 });
        ripples.push({ x: 266, y: 455, r: 8, life: 0 });
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        ripples[i].life += dt;
        ripples[i].r += 24 * dt;
        if (ripples[i].life > 1.5) ripples.splice(i, 1);
      }
    },
    draw(ctx, bgImg) {
      ctx.drawImage(bgImg, 0, 0, CANVAS_W, CANVAS_H);

      // Gentle sauna chimney smoke (~x=96, y=156)
      for (let i = 0; i < 4; i++) {
        const p = (t * 0.28 + i * 0.25) % 1;
        ctx.fillStyle = `rgba(220, 230, 248, ${(1 - p) * 0.35})`;
        ctx.beginPath();
        ctx.arc(96 - p * 16 + Math.sin(t * 1.8 + i) * 3, 158 - p * 44, 4 + p * 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Twinkling night sky stars
      for (let i = 0; i < 12; i++) {
        const sx = 28 + ((i * 67) % 304);
        const sy = 22 + ((i * 37) % 92);
        const a = 0.25 + 0.75 * Math.abs(Math.sin(t * 2.1 + i * 1.4));
        ctx.fillStyle = `rgba(255, 248, 214, ${a})`;
        ctx.fillRect(sx, sy, 2, 2);
      }

      drawFireflies(ctx, t, 14, '#ffe794', 190, 440);

      // Expanding water ripples
      for (const rp of ripples) {
        const alpha = Math.max(0, 1 - rp.life / 1.5) * 0.65;
        ctx.save();
        ctx.strokeStyle = `rgba(205, 246, 255, ${alpha})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.36, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Characters standing squarely on the open wooden jetty planks (well left of the front lantern at x=109!)
      if (phase === 'dock') {
        drawBigBu(ctx, 48, 394, {
          scale: 2.15,
          facing: 1,
          pose: 'idle',
          mood: 'happy',
          swimwear: true,
          time: t,
        });
        drawLittleBu(ctx, 78, 396, {
          scale: 2.15,
          facing: 1,
          pose: 'idle',
          mood: 'happy',
          swimwear: true,
          time: t + 0.3,
        });
      } else if (phase === 'jumping') {
        const p = Math.min(1, phaseT / 0.88);
        const arc = Math.sin(p * Math.PI) * 84;
        const bx = 48 + p * 178;
        const by = 394 + p * 52 - arc;
        const lx = 78 + p * 188;
        const ly = 396 + p * 56 - arc;

        drawBigBu(ctx, bx, by, {
          scale: 2.15,
          facing: 1,
          pose: 'jump',
          mood: 'love',
          swimwear: true,
          time: t,
        });
        drawLittleBu(ctx, lx, ly, {
          scale: 2.15,
          facing: 1,
          pose: 'jump',
          mood: 'love',
          swimwear: true,
          time: t,
        });
      } else {
        // Floating together in the glowing Wellness-Oase!
        drawBigBu(ctx, 226, 464, {
          scale: 2.2,
          facing: 1,
          pose: 'swim',
          mood: 'love',
          swimwear: true,
          time: t,
        });
        drawLittleBu(ctx, 266, 470, {
          scale: 2.2,
          facing: -1,
          pose: 'swim',
          mood: 'love',
          swimwear: true,
          time: t + 0.8,
        });

        ctx.fillStyle = 'rgba(130, 212, 224, 0.45)';
        ctx.fillRect(202, 449, 86, 4);
        ctx.fillStyle = 'rgba(225, 250, 255, 0.55)';
        ctx.fillRect(212 + Math.round(Math.sin(t * 2.5) * 6), 450, 24, 2);
        ctx.fillRect(250 - Math.round(Math.sin(t * 2.2) * 5), 452, 22, 2);

        const heartY = 400 - Math.sin(t * 2.4) * 5;
        drawPixelHeart(ctx, 246, heartY, 2, '#ff7d93');
      }

      drawParticles(ctx, particles);
    },
    onTap(x, y, audio) {
      if (phase === 'dock') {
        phase = 'jumping';
        phaseT = 0;
        audio.playTap();
        setTimeout(() => audio.playSplash(), 790);
        return true;
      }
      if (phase === 'splashed' && phaseT > 0.6) {
        phase = 'floating';
        phaseT = 0;
        audio.playHug();
        spawnBurst(particles, 246, 418, 8, 'heart');
        return true;
      }
      if (phase === 'floating' && phaseT > 0.7) {
        audio.playCelebrate();
        return 'FINISH_STORY';
      }
      return false;
    },
    isComplete() {
      return false;
    },
  };
}
