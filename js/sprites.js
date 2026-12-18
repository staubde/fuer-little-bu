// 16-bit Eastward/Stardew-matched PNG Sprite Loader & Animator
// Renders crisp transparent PNG sprites for Big Bu, Little Bu, Couple Hug & all 3 Quakos

const SPRITE_SOURCES = {
  bigbu_stressed: 'assets/sprites/bigbu_stressed.png',
  bigbu_idle: 'assets/sprites/bigbu_idle.png',
  bigbu_w0: 'assets/sprites/bigbu_w0.png',
  bigbu_w1: 'assets/sprites/bigbu_w1.png',
  bigbu_w2: 'assets/sprites/bigbu_w2.png',
  bigbu_w3: 'assets/sprites/bigbu_w3.png',
  bigbu_w4: 'assets/sprites/bigbu_w4.png',
  bigbu_w5: 'assets/sprites/bigbu_w5.png',
  bigbu_w6: 'assets/sprites/bigbu_w6.png',
  bigbu_w7: 'assets/sprites/bigbu_w7.png',
  bigbu_swim: 'assets/sprites/bigbu_swim.png',
  bigbu_swim_jump: 'assets/sprites/bigbu_swim_jump.png',

  littlebu_stressed: 'assets/sprites/littlebu_stressed.png',
  littlebu_idle: 'assets/sprites/littlebu_idle.png',
  littlebu_w0: 'assets/sprites/littlebu_w0.png',
  littlebu_w1: 'assets/sprites/littlebu_w1.png',
  littlebu_w2: 'assets/sprites/littlebu_w2.png',
  littlebu_w3: 'assets/sprites/littlebu_w3.png',
  littlebu_w4: 'assets/sprites/littlebu_w4.png',
  littlebu_w5: 'assets/sprites/littlebu_w5.png',
  littlebu_w6: 'assets/sprites/littlebu_w6.png',
  littlebu_w7: 'assets/sprites/littlebu_w7.png',
  littlebu_swim: 'assets/sprites/littlebu_swim.png',
  littlebu_swim_jump: 'assets/sprites/littlebu_swim_jump.png',

  couple_hug: 'assets/sprites/couple_hug.png',

  // Quako 1: Black cat with white paws & white muzzle ("weißes Schnäuzchen")
  quako_muzzle_sit: 'assets/sprites/quako_muzzle_sit.png',
  quako_muzzle_walk1: 'assets/sprites/quako_muzzle_walk1.png',
  quako_muzzle_walk2: 'assets/sprites/quako_muzzle_walk2.png',

  // Quako 2: Black cat with white chest, white paws & thin vertical white face stripe
  quako_stripe_sit: 'assets/sprites/quako_stripe_sit.png',
  quako_stripe_walk1: 'assets/sprites/quako_stripe_walk1.png',
  quako_stripe_walk2: 'assets/sprites/quako_stripe_walk2.png',

  // Quako 3: Smaller warm brown-grey striped tabby tomcat (minimal white chest tuft only)
  quako_tabby_sit: 'assets/sprites/quako_tabby_sit.png',
  quako_tabby_walk1: 'assets/sprites/quako_tabby_walk1.png',
  quako_tabby_walk2: 'assets/sprites/quako_tabby_walk2.png',

  // Cozy 16-bit props
  stress_cloud: 'assets/sprites/stress_cloud.png',
  office_plant_0: 'assets/sprites/office_plant_0.png',
  office_plant_1: 'assets/sprites/office_plant_1.png',
  letter_icon: 'assets/sprites/letter_icon.png',
};

const SPRITES = {};

export function preloadSprites() {
  return Promise.all(
    Object.entries(SPRITE_SOURCES).map(
      ([key, src]) =>
        new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
            SPRITES[key] = img;
            resolve();
          };
          img.onerror = () => resolve();
          img.src = src;
        }),
    ),
  );
}

// Soft elliptical ground shadow anchored at character feet
export function drawShadow(ctx, cx, footY, rx, ry = 4) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 12, 24, 0.34)';
  ctx.beginPath();
  ctx.ellipse(Math.round(cx), Math.round(footY), rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGroundedSprite(ctx, img, cx, footY, targetH, {
  facing = 1,
  bobY = 0,
  tilt = 0,
  breathX = 1,
  breathY = 1,
  clipWaterRatio = null, // 0..1 keeps only top fraction above waterline
} = {}) {
  if (!img || !img.naturalHeight) return;
  const aspect = img.naturalWidth / img.naturalHeight;
  const dh = targetH;
  const dw = dh * aspect;

  ctx.save();
  ctx.translate(cx, footY - bobY);

  if (clipWaterRatio !== null) {
    // Clip everything below the waterline (y = 0) so head & shoulders bob cleanly above water!
    const visibleH = dh * clipWaterRatio;
    ctx.beginPath();
    ctx.rect(-dw, -visibleH - 12, dw * 2, visibleH + 12);
    ctx.clip();
    // Shift sprite downward so the top visibleH sits cleanly in [-visibleH, 0]
    ctx.translate(0, dh - visibleH);
  }

  ctx.rotate(tilt);
  ctx.scale(facing * breathX, breathY);
  ctx.drawImage(img, -dw / 2, -dh, dw, dh);
  ctx.restore();
}

/**
 * Draw Big Bu (190 cm — black corporate flow hair, light stubble, black shirt & jeans / teal swim trunks)
 */
export function drawBigBu(ctx, cx, footY, opts = {}) {
  const {
    scale = 2.6,
    facing = 1,
    pose = 'idle', // 'idle' | 'walk' | 'sit' | 'jump' | 'swim'
    time = 0,
    mood = 'normal',
    swimwear = false,
  } = opts;

  const targetH = scale * 38;
  const isWalk = pose === 'walk';

  // Smooth 8-frame hip-locked biomechanical walk cycle (bob & knee bend baked cleanly into frames!)
  let key = 'bigbu_idle';
  if (swimwear) {
    key = pose === 'jump' ? 'bigbu_swim_jump' : 'bigbu_swim';
  } else if (isWalk) {
    const idx = Math.floor(time * 9.5) % 8;
    key = `bigbu_w${idx}`;
  } else if (mood === 'stressed' || pose === 'sit') {
    key = 'bigbu_stressed';
  }

  const img = SPRITES[key];
  const tilt = pose === 'jump' ? 0.1 * facing : 0;
  const breathY = isWalk || pose === 'jump' ? 1 : 1 + Math.sin(time * 2.4) * 0.013;
  const breathX = 2 - breathY;

  if (pose === 'swim') {
    const floatY = Math.sin(time * 2.4) * 2.2;
    drawGroundedSprite(ctx, img, cx, footY - 14 + floatY, targetH, {
      facing,
      breathX,
      breathY,
      clipWaterRatio: 0.37,
    });
    return;
  }

  if (pose !== 'jump') {
    drawShadow(ctx, cx, footY + 1, targetH * 0.19, 3.8);
  }

  drawGroundedSprite(ctx, img, cx, footY, targetH, {
    facing,
    bobY: 0,
    tilt,
    breathX,
    breathY,
  });
}

/**
 * Draw Little Bu (177 cm — warm auburn open shoulder-length hair, brown shirt & jeans / sage swimsuit)
 */
export function drawLittleBu(ctx, cx, footY, opts = {}) {
  const {
    scale = 2.6,
    facing = 1,
    pose = 'idle', // 'idle' | 'walk' | 'teach' | 'jump' | 'swim'
    time = 0,
    mood = 'normal',
    swimwear = false,
  } = opts;

  const targetH = scale * 35.5;
  const isWalk = pose === 'walk';

  // Smooth 8-frame hip-locked biomechanical walk cycle matched to Big Bu!
  let key = 'littlebu_idle';
  if (swimwear) {
    key = pose === 'jump' ? 'littlebu_swim_jump' : 'littlebu_swim';
  } else if (isWalk) {
    const idx = Math.floor(time * 9.5) % 8;
    key = `littlebu_w${idx}`;
  } else if (pose === 'teach' || mood === 'stressed') {
    key = 'littlebu_stressed';
  }

  const img = SPRITES[key];
  const tilt = pose === 'jump' ? 0.1 * facing : 0;
  const breathY = isWalk || pose === 'jump' ? 1 : 1 + Math.sin(time * 2.6 + 0.8) * 0.013;
  const breathX = 2 - breathY;

  if (pose === 'swim') {
    const floatY = Math.sin(time * 2.4 + 1.1) * 2.2;
    drawGroundedSprite(ctx, img, cx, footY - 14 + floatY, targetH, {
      facing,
      breathX,
      breathY,
      clipWaterRatio: 0.39,
    });
    return;
  }

  if (pose !== 'jump') {
    drawShadow(ctx, cx, footY + 1, targetH * 0.18, 3.6);
  }

  drawGroundedSprite(ctx, img, cx, footY, targetH, {
    facing,
    bobY: 0,
    tilt,
    breathX,
    breathY,
  });
}

/**
 * Draw our heartwarming dedicated 16-bit full-body Couple Hug sprite!
 */
export function drawCoupleHug(ctx, cx, footY, opts = {}) {
  const { scale = 3, time = 0 } = opts;
  const img = SPRITES.couple_hug;
  const targetH = scale * 39;
  const breathY = 1 + Math.sin(time * 2.4) * 0.016;
  const breathX = 2 - breathY;
  const sway = Math.sin(time * 1.9) * 0.018;

  drawShadow(ctx, cx, footY + 2, targetH * 0.25, 4.5);
  drawGroundedSprite(ctx, img, cx, footY, targetH, {
    facing: 1,
    tilt: sway,
    breathX,
    breathY,
  });
}

/**
 * Draw one of the 3 Quakos!
 * variant: 'tux1' (black + white paws & white muzzle)
 *        | 'tux2' (black + white chest, white paws & ONLY a thin vertical white stripe on face)
 *        | 'tabby' (smaller warm brown-grey striped tomcat)
 */
export function drawQuako(ctx, cx, footY, opts = {}) {
  const {
    variant = 'tux1',
    scale = 2.4,
    facing = 1,
    walking = false,
    sitting = false,
    time = 0,
    happy = false,
  } = opts;

  const prefix =
    variant === 'tabby'
      ? 'quako_tabby'
      : variant === 'tux2'
        ? 'quako_stripe'
        : 'quako_muzzle';

  const catStep = Math.floor(time * (variant === 'tabby' ? 7.0 : 5.8)) % 2;
  const frameKey =
    sitting || !walking
      ? `${prefix}_sit`
      : catStep === 0
        ? `${prefix}_walk1`
        : `${prefix}_walk2`;

  const img = SPRITES[frameKey];
  // Smaller tabby tomcat naturally ~84% height of the two black Quakos
  const targetH = variant === 'tabby' ? scale * 13.4 : scale * 16.0;
  const hopY = walking
    ? (catStep === 1 ? 2.4 : 0)
    : happy
      ? Math.abs(Math.sin(time * 6.5)) * 2.2
      : 0;
  const breathY = walking ? 1 : 1 + Math.sin(time * 3.1 + cx * 0.05) * 0.025;
  const breathX = 2 - breathY;

  drawShadow(ctx, cx, footY + 1, targetH * 0.36, 2.8);
  drawGroundedSprite(ctx, img, cx, footY, targetH, {
    facing,
    bobY: hopY,
    breathX,
    breathY,
  });
}

// --- COZY PIXEL PROPS & EFFECTS ---

export function drawPixelHeart(ctx, x, y, size = 2, color = '#ff6b81') {
  const shape = [
    '01100110',
    '11111111',
    '11111111',
    '11111111',
    '01111110',
    '00111100',
    '00011000',
  ];
  const ox = Math.round(x - (shape[0].length * size) / 2);
  const oy = Math.round(y - (shape.length * size) / 2);
  ctx.fillStyle = color;
  for (let row = 0; row < shape.length; row++) {
    for (let col = 0; col < shape[row].length; col++) {
      if (shape[row][col] === '1') {
        ctx.fillRect(ox + col * size, oy + row * size, size, size);
      }
    }
  }
  ctx.fillStyle = '#ffd1d9';
  ctx.fillRect(ox + 2 * size, oy + 2 * size, size, size);
}

export function drawStressCloud(ctx, x, y, scale = 1, time = 0) {
  const img = SPRITES.stress_cloud;
  if (!img || !img.naturalHeight) return;
  const bob = Math.sin(time * 3.8 + x * 0.1) * 2.5;
  const dh = 36 * scale;
  const dw = dh * (img.naturalWidth / img.naturalHeight);
  ctx.drawImage(img, Math.round(x - dw / 2), Math.round(y + bob - dh / 2), Math.round(dw), Math.round(dh));
}

export function drawOfficePlant(ctx, cx, footY, { nibbled = false, height = 56 } = {}) {
  const img = SPRITES[nibbled ? 'office_plant_1' : 'office_plant_0'];
  if (!img || !img.naturalHeight) return;
  drawShadow(ctx, cx, footY + 1, height * 0.28, 3.2);
  const dw = height * (img.naturalWidth / img.naturalHeight);
  ctx.drawImage(img, Math.round(cx - dw / 2), Math.round(footY - height), Math.round(dw), Math.round(height));
}

export function drawMiniLetter(ctx, cx, footY, { height = 46, time = 0 } = {}) {
  const img = SPRITES.letter_icon;
  if (!img || !img.naturalHeight) return;
  const bob = Math.sin(time * 2.4) * 2.8;
  const sway = Math.sin(time * 1.6) * 0.055;
  const dw = height * (img.naturalWidth / img.naturalHeight);
  const centerY = footY - height / 2 + bob;

  // Soft warm golden envelope aura
  const glow = ctx.createRadialGradient(cx, centerY, 4, cx, centerY, 38);
  glow.addColorStop(0, 'rgba(255, 224, 152, 0.36)');
  glow.addColorStop(1, 'rgba(255, 224, 152, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 40, centerY - 40, 80, 80);

  ctx.save();
  ctx.translate(Math.round(cx), Math.round(centerY));
  ctx.rotate(sway);
  ctx.drawImage(img, Math.round(-dw / 2), Math.round(-height / 2), Math.round(dw), Math.round(height));
  ctx.restore();
}

export function drawPaperPlane(ctx, x, y, angle = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  ctx.fillStyle = '#f5f2eb';
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-8, -5);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-8, 5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#d3cbbd';
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-8, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawSpeechBubble(ctx, x, y, text, opts = {}) {
  const { bg = '#fffaf0', fg = '#2c222e', border = '#3b2d3d', fontSize = 9.5 } = opts;
  ctx.save();
  ctx.font = `bold ${fontSize}px "Nunito", "Segoe UI", sans-serif`;
  const padX = 7;
  const padY = 4;
  const w = Math.ceil(ctx.measureText(text).width) + padX * 2;
  const h = fontSize + padY * 2 + 2;
  const bx = Math.round(x - w / 2);
  const by = Math.round(y - h);

  ctx.fillStyle = border;
  ctx.fillRect(bx - 1, by, w + 2, h);
  ctx.fillRect(bx, by - 1, w, h + 2);
  ctx.fillStyle = bg;
  ctx.fillRect(bx + 1, by + 1, w - 2, h - 2);

  ctx.fillStyle = border;
  ctx.fillRect(Math.round(x) - 2, by + h, 5, 3);
  ctx.fillStyle = bg;
  ctx.fillRect(Math.round(x) - 1, by + h - 1, 3, 3);

  ctx.fillStyle = fg;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, Math.round(x), by + h / 2 + 0.5);
  ctx.restore();
}

export function drawNotificationPing(ctx, x, y, text, time = 0) {
  const pulse = 1 + Math.sin(time * 7 + x) * 0.04;
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(pulse, pulse);
  drawSpeechBubble(ctx, 0, 0, text, {
    bg: '#fff3f0',
    fg: '#7a2520',
    border: '#d4524a',
    fontSize: 8.5,
  });
  ctx.fillStyle = '#e8453c';
  ctx.fillRect(26, -20, 6, 6);
  ctx.restore();
}


