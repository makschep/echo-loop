import { Camera25D } from './camera25d.js';
import { CONFIG, PALETTE, STAGE_THEMES, getSkinById } from './config.js';
import { t } from './i18n.js';
import { createIdentityMat3, rollSphereMatrix } from './physics.js';

let cachedShadowSprite = null;

function getShadowSprite() {
  if (cachedShadowSprite) return cachedShadowSprite;
  if (typeof document === 'undefined') return null;

  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const sctx = c.getContext('2d');
  const half = size * 0.5;

  const grad = sctx.createRadialGradient(half, half, half * 0.08, half, half, half);
  grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
  grad.addColorStop(0.62, 'rgba(0, 0, 0, 0.36)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, size, size);
  cachedShadowSprite = c;
  return cachedShadowSprite;
}

/**
 * Отрисовка эллиптической контактной тени через предрендеренный 64x64 спрайт (0 аллокаций градиента).
 */
export function drawEllipticalShadow(ctx, x, y, rx, ry, alpha = 0.44) {
  if (alpha <= 0.01 || rx <= 0.5 || ry <= 0.5) return;
  const sprite = getShadowSprite();
  if (!sprite) return;

  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = prevAlpha * Math.min(1, alpha);
  ctx.drawImage(sprite, x - rx, y - ry, rx * 2, ry * 2);
  ctx.globalAlpha = prevAlpha;
}

function drawSphereRollingSeam(ctx, cx, cy, r, rotMat, cam, seamColor) {
  if (!rotMat || !seamColor || r < 5) return;

  const e1x = rotMat[0], e1y = rotMat[1], e1z = rotMat[2];
  const e2x = rotMat[3], e2y = rotMat[4], e2z = rotMat[5];

  const p1 = cam ? cam.projectVector(e1x, e1y, e1z) : { x: e1x, y: e1y, z: -e1z };
  const p2 = cam ? cam.projectVector(e2x, e2y, e2z) : { x: e2x, y: e2y, z: -e2z };

  const steps = 26;
  const rad = r * 0.94;
  ctx.save();
  ctx.strokeStyle = seamColor;
  ctx.lineWidth = Math.max(1.0, r * 0.085);
  ctx.lineCap = 'round';

  let penDown = false;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const phi = (i / steps) * Math.PI * 2;
    const c = Math.cos(phi);
    const s = Math.sin(phi);

    const nx = p1.x * c + p2.x * s;
    const ny = p1.y * c + p2.y * s;
    const nz = p1.z * c + p2.z * s;

    if (nz <= 0.04) {
      const sx = cx + nx * rad;
      const sy = cy + ny * rad;
      if (!penDown) {
        ctx.moveTo(sx, sy);
        penDown = true;
      } else {
        ctx.lineTo(sx, sy);
      }
    } else {
      penDown = false;
    }
  }
  ctx.stroke();
  ctx.restore();
}

export function drawTactileSphere(
  ctx,
  x,
  y,
  r,
  material,
  alpha = 1,
  rimDirX = 0.707,
  rimDirY = 0.707,
  options = {}
) {
  if (alpha <= 0.01 || r <= 0.5) return;
  const drawOwnShadow = options.drawOwnShadow !== false;

  ctx.save();
  if (alpha < 1) {
    ctx.globalAlpha = alpha;
  }

  if (drawOwnShadow) {
    drawEllipticalShadow(ctx, x + r * 0.28, y + r * 0.36, r * 1.18, r * 1.05, 0.44);
  }

  const gx = x - r * 0.36;
  const gy = y - r * 0.38;
  const bodyGrad = ctx.createRadialGradient(gx, gy, r * 0.08, x, y, r * 1.04);
  bodyGrad.addColorStop(0, material.highlight);
  bodyGrad.addColorStop(0.48, material.mid);
  bodyGrad.addColorStop(1, material.core);

  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  if (options.rotMat && material.seam) {
    drawSphereRollingSeam(ctx, x, y, r, options.rotMat, options.cam || null, material.seam);
  }

  if (material.specular) {
    const hx = x - r * 0.34;
    const hy = y - r * 0.35;
    const specGrad = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 0.48);
    specGrad.addColorStop(0, material.specular);
    specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = specGrad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const len = Math.hypot(rimDirX, rimDirY) || 1;
  const dx = (rimDirX / len) * r;
  const dy = (rimDirY / len) * r;
  const rimGrad = ctx.createLinearGradient(x - dx, y - dy, x + dx, y + dy);
  rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
  rimGrad.addColorStop(0.48, 'rgba(255, 255, 255, 0.10)');
  rimGrad.addColorStop(1, material.rim);

  const rimWidth = Math.max(1.25, r * 0.12);
  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = rimWidth;
  ctx.beginPath();
  ctx.arc(x, y, r - rimWidth * 0.5, 0, Math.PI * 2);
  ctx.stroke();

  const pl = options.pointLight;
  if (pl && pl.intensity > 0.03) {
    const ang = Math.atan2(pl.dirY, pl.dirX);
    const spread = 1.05;
    const rgb = pl.rgb;
    ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(pl.intensity * 0.78).toFixed(3)})`;
    ctx.lineWidth = Math.max(1.3, r * 0.14);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, r - rimWidth * 0.45, ang - spread, ang + spread);
    ctx.stroke();
  }

  ctx.restore();
}

export function renderSkinPreview(canvas, skinId) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cssW = canvas.clientWidth || Number(canvas.getAttribute('width')) || 44;
  const cssH = canvas.clientHeight || Number(canvas.getAttribute('height')) || 44;

  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  const skin = getSkinById(skinId);
  const r = Math.min(cssW, cssH) * 0.35;
  const previewRot = createIdentityMat3();
  drawTactileSphere(ctx, cssW * 0.48, cssH * 0.47, r, skin.material, 1, 0.7, 0.7, {
    rotMat: previewRot
  });
}

const heroState = {
  rot: createIdentityMat3(),
  lastTime: 0
};

export function renderHeroDiorama(canvas, skinId, nowMs = 0) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || Number(canvas.getAttribute('width')) || 108;
  const h = canvas.clientHeight || Number(canvas.getAttribute('height')) || 88;

  const targetW = Math.round(w * dpr);
  const targetH = Math.round(h * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const tSec = nowMs * 0.001;
  const dt = Math.min(0.05, Math.max(0, (nowMs - heroState.lastTime) * 0.001));
  heroState.lastTime = nowMs;
  rollSphereMatrix(heroState.rot, dt * 16, Math.sin(tSec * 0.9) * dt * 7, 18);

  const cx = w * 0.5;
  const cy = h * 0.58;
  const rx = w * 0.43;
  const ry = h * 0.23;

  ctx.fillStyle = '#0c0e12';
  ctx.beginPath();
  ctx.ellipse(cx, cy + 5, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  const diskGrad = ctx.createLinearGradient(cx, cy - ry, cx, cy + ry);
  diskGrad.addColorStop(0, '#161a22');
  diskGrad.addColorStop(1, '#202632');
  ctx.fillStyle = diskGrad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(44, 229, 216, 0.16)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.66, ry * 0.66, 0, 0, Math.PI * 2);
  ctx.stroke();

  const orbAng = tSec * 1.35;
  const lx = cx + Math.cos(orbAng) * rx * 0.72;
  const lyFloor = cy + Math.sin(orbAng) * ry * 0.72;
  const lyHover = lyFloor - 11 - Math.sin(tSec * 2.6) * 2;
  const beaconInFront = Math.sin(orbAng) >= 0;

  const skin = getSkinById(skinId);
  const sphereR = Math.min(w, h) * 0.235;
  const sphereX = cx;
  const sphereY = cy - sphereR * 0.72;

  const drawOrbitBeacon = () => {
    drawEllipticalShadow(ctx, lx, lyFloor, 5.5, 3.0, 0.35);
    ctx.strokeStyle = 'rgba(44, 229, 216, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(lx, lyFloor);
    ctx.lineTo(lx, lyHover);
    ctx.stroke();
    drawTactileSphere(ctx, lx, lyHover, 4.2, PALETTE.beaconPurge, 1, 0.6, 0.6, {
      drawOwnShadow: false
    });
  };

  if (!beaconInFront) {
    drawOrbitBeacon();
  }

  drawEllipticalShadow(ctx, cx + 3, cy + 1, sphereR * 1.12, sphereR * 0.56, 0.52);

  drawTactileSphere(ctx, sphereX, sphereY, sphereR, skin.material, 1, 0.65, 0.75, {
    drawOwnShadow: false,
    rotMat: heroState.rot,
    pointLight: {
      dirX: lx - sphereX,
      dirY: lyHover - sphereY,
      rgb: [44, 229, 216],
      intensity: 0.72
    }
  });

  if (beaconInFront) {
    drawOrbitBeacon();
  }
}

export function renderGuideCardPreview(canvas, previewType, skinId = 'ceramic') {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || Number(canvas.getAttribute('width')) || 56;
  const h = canvas.clientHeight || Number(canvas.getAttribute('height')) || 56;

  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const skin = getSkinById(skinId);
  const cx = w * 0.5;
  const cy = h * 0.5;

  if (previewType === 'echo') {
    ctx.strokeStyle = 'rgba(218, 226, 238, 0.25)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(9, h - 11);
    ctx.quadraticCurveTo(w * 0.45, 12, w - 12, 19);
    ctx.stroke();

    drawTactileSphere(ctx, 21, 28, 8.5, PALETTE.echoNormal, 1, 0.8, -0.5);

    ctx.strokeStyle = 'rgba(231, 235, 240, 0.45)';
    ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath();
    ctx.ellipse(w - 13, 22, 6.5, 4.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(w - 13, 22);
    ctx.lineTo(w - 13, 13);
    ctx.stroke();
  } else if (previewType === 'focus') {
    drawEllipticalShadow(ctx, cx + 2, cy + 12, 11, 6, 0.4);
    drawTactileSphere(ctx, cx, cy - 2, 10.5, skin.material, 1, 0.7, 0.7, { drawOwnShadow: false });
    ctx.strokeStyle = 'rgba(44, 229, 216, 0.9)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 16.5, -Math.PI * 0.5, Math.PI * 0.85);
    ctx.stroke();
  } else if (previewType === 'graze') {
    drawTactileSphere(ctx, cx - 8, cy + 4, 9.5, skin.material, 1);
    ctx.strokeStyle = 'rgba(235, 245, 255, 0.88)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx - 8, cy + 4, 13, 0, Math.PI * 2);
    ctx.stroke();
    drawTactileSphere(ctx, cx + 11, cy - 6, 7.8, PALETTE.echoNormal, 1, -0.7, 0.7);
  } else if (previewType === 'purge') {
    drawEllipticalShadow(ctx, cx, cy + 14, 11, 5.5, 0.35);
    ctx.strokeStyle = 'rgba(44, 229, 216, 0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 14, 10, 5, 0, 0, Math.PI * 2);
    ctx.moveTo(cx, cy + 14);
    ctx.lineTo(cx, cy - 3);
    ctx.stroke();
    drawTactileSphere(ctx, cx, cy - 4, 9.5, PALETTE.beaconPurge, 1, 0.7, 0.7, {
      drawOwnShadow: false
    });
  } else if (previewType === 'fast') {
    const px = 17, py = 34, pr = 8, ph = 15;
    ctx.fillStyle = '#1b2029';
    ctx.beginPath();
    ctx.ellipse(px, py, pr, pr * 0.58, 0, 0, Math.PI);
    ctx.lineTo(px - pr, py - ph);
    ctx.ellipse(px, py - ph, pr, pr * 0.58, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#282f3c';
    ctx.beginPath();
    ctx.ellipse(px, py - ph, pr, pr * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    ctx.stroke();

    drawTactileSphere(ctx, 37, 24, 8.5, PALETTE.echoFast, 1, 0.85, -0.45);
  } else if (previewType === 'needle') {
    drawTactileSphere(ctx, 13, cy, 7.5, PALETTE.echoSentry, 1, 1, 0);
    drawTactileSphere(ctx, w - 13, cy, 7.5, PALETTE.echoSentry, 1, -1, 0);
    drawTactileSphere(ctx, cx, cy, 9.5, skin.material, 1);
    ctx.strokeStyle = '#2ce5d8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
  } else if (previewType === 'forge') {
    // Ветровая дорожка с шевронами + бронзовый 3D-бампер
    ctx.fillStyle = 'rgba(255, 159, 67, 0.11)';
    ctx.fillRect(6, 12, 16, 32);
    ctx.strokeStyle = 'rgba(255, 190, 110, 0.55)';
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 3; k++) {
      const sy = 36 - k * 9;
      ctx.beginPath();
      ctx.moveTo(10, sy);
      ctx.lineTo(14, sy - 4);
      ctx.lineTo(18, sy);
      ctx.stroke();
    }
    const bx = 37, by = 30, br = 10;
    ctx.fillStyle = '#3d2415';
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx, by, br * 0.45, 0, Math.PI * 2);
    ctx.stroke();
  } else if (previewType === 'gravity') {
    // Гравитационная воронка + пара порталов
    for (let k = 3; k >= 1; k--) {
      ctx.strokeStyle = `rgba(76, 201, 240, ${(0.14 + (3 - k) * 0.14).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(22, 31, k * 5.2, k * 3.4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = '#4cc9f0';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(15, 14, 6.5, 4.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#b388ff';
    ctx.beginPath();
    ctx.ellipse(42, 41, 6.5, 4.2, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (previewType === 'beams') {
    // Два пилона и импульсный луч между ними
    ctx.strokeStyle = 'rgba(76, 201, 240, 0.35)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(11, cy);
    ctx.lineTo(w - 11, cy);
    ctx.stroke();

    ctx.strokeStyle = '#e0f7ff';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(11, cy);
    ctx.lineTo(w - 11, cy);
    ctx.stroke();

    for (const px of [11, w - 11]) {
      ctx.fillStyle = '#1e2942';
      ctx.strokeStyle = '#4cc9f0';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(px, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.camera = new Camera25D();
    this.previewStageId = 1;

    this.baseDpr = 1;
    this.dprScale = 1.0;
    this.dpr = 1;
    this.viewWidth = 360;
    this.viewHeight = 640;

    // Автоадаптивный монитор времени кадра (45 кадров)
    this.dtSamples = new Float32Array(CONFIG.fpsSampleWindow);
    this.dtSampleIdx = 0;
    this.dtSampleCount = 0;
    this.dtSum = 0;
    this.slowHoldTimer = 0;

    // Переиспользуемый пул слотов для Z-сортировки без аллокаций в горячем цикле
    this.queuePool = [];
    this.activeQueue = [];
    this._scratchProj = { x: 0, y: 0, scale: 1, depth: 0 };

    this.arenaRect = {
      left: 14,
      top: 78,
      width: 332,
      height: 540
    };

    getShadowSprite();
  }

  setCamera25D(enabled, instant = false) {
    this.camera.setEnabled(enabled, instant);
  }

  setPreviewStage(stageId) {
    const s = Number(stageId) || 1;
    this.previewStageId = STAGE_THEMES[s] ? s : 1;
  }

  getActiveTheme(world) {
    if (world && world.mode === 'level' && world.levelConfig && world.levelConfig.stage) {
      return STAGE_THEMES[world.levelConfig.stage] || STAGE_THEMES[1];
    }
    return STAGE_THEMES[this.previewStageId] || STAGE_THEMES[1];
  }

  applyCanvasResolution() {
    this.dpr = Number((this.baseDpr * this.dprScale).toFixed(3));
    const targetW = Math.round(this.viewWidth * this.dpr);
    const targetH = Math.round(this.viewHeight * this.dpr);
    if (this.canvas.width !== targetW || this.canvas.height !== targetH) {
      this.canvas.width = targetW;
      this.canvas.height = targetH;
    }
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  monitorFrameTime(rawDt, isPlaying) {
    if (!isPlaying || this.dprScale < 1.0 || rawDt <= 0 || rawDt > 0.25) return;

    const win = CONFIG.fpsSampleWindow;
    if (this.dtSampleCount < win) {
      this.dtSamples[this.dtSampleIdx] = rawDt;
      this.dtSum += rawDt;
      this.dtSampleCount++;
      this.dtSampleIdx = (this.dtSampleIdx + 1) % win;
      return;
    }

    this.dtSum -= this.dtSamples[this.dtSampleIdx];
    this.dtSamples[this.dtSampleIdx] = rawDt;
    this.dtSum += rawDt;
    this.dtSampleIdx = (this.dtSampleIdx + 1) % win;

    const avgDt = this.dtSum / win;
    if (avgDt > CONFIG.fpsDropThresholdDt) {
      this.slowHoldTimer += rawDt;
      if (this.slowHoldTimer >= CONFIG.fpsDropHoldTime) {
        this.dprScale = CONFIG.adaptiveDprScale;
        this.applyCanvasResolution();
      }
    } else {
      this.slowHoldTimer = Math.max(0, this.slowHoldTimer - rawDt * 0.5);
    }
  }

  resize() {
    this.baseDpr = Math.min(window.devicePixelRatio || 1, CONFIG.maxCanvasDpr);
    this.viewWidth = window.innerWidth;
    this.viewHeight = window.innerHeight;
    this.applyCanvasResolution();

    const style = getComputedStyle(document.documentElement);
    const safeTop = parseFloat(style.getPropertyValue('--safe-top')) || 0;
    const safeBottom = parseFloat(style.getPropertyValue('--safe-bottom')) || 0;
    const safeLeft = parseFloat(style.getPropertyValue('--safe-left')) || 0;
    const safeRight = parseFloat(style.getPropertyValue('--safe-right')) || 0;

    const left = safeLeft + CONFIG.arenaSideMargin;
    const right = safeRight + CONFIG.arenaSideMargin;
    const top = safeTop + CONFIG.hudTopOffset;
    const bottom = safeBottom + CONFIG.arenaBottomMargin;

    this.arenaRect = {
      left,
      top,
      width: Math.max(220, this.viewWidth - left - right),
      height: Math.max(260, this.viewHeight - top - bottom)
    };

    this.camera.configureViewport(this.arenaRect, this.arenaRect.width, this.arenaRect.height);
    return this.arenaRect;
  }

  updateCamera(dt, world) {
    this.camera.update(dt, this.arenaRect, world);
  }

  traceQuad(ctx, p0, p1, p2, p3) {
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
  }

  computeDynamicLightAt(world, x, y) {
    if (!world || !world.beacons || world.beacons.length === 0) return null;
    const maxDist = world.width * CONFIG.beaconLightRadiusRatio;
    let bestB = null;
    let bestIntensity = 0;
    let bestDx = 0;
    let bestDy = 0;

    for (let i = 0; i < world.beacons.length; i++) {
      const b = world.beacons[i];
      const dx = b.x - x;
      const dy = b.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist < maxDist) {
        const raw = 1 - dist / maxDist;
        const intensity = raw * raw * 0.92;
        if (intensity > bestIntensity) {
          bestIntensity = intensity;
          bestB = b;
          bestDx = dx;
          bestDy = dy;
        }
      }
    }

    if (!bestB) return null;
    return {
      dirX: bestDx,
      dirY: bestDy,
      rgb: bestB.isPurge ? PALETTE.beaconPurge.lightRgb : PALETTE.beaconNormal.lightRgb,
      intensity: bestIntensity
    };
  }

  drawArena25D(ctx, world) {
    const cam = this.camera;
    const W = world ? world.width : this.arenaRect.width;
    const H = world ? world.height : this.arenaRect.height;
    const isSlowMo = Boolean(world && world.isSlowMo);
    const blend = cam.blend;
    const theme = this.getActiveTheme(world);

    ctx.fillStyle = theme.bgOuter;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    const rimH = CONFIG.boardRimHeight * blend;
    const rimPad = 8 * blend + 1;
    const slabDrop = -CONFIG.boardSlabThickness * blend;

    const outTL = cam.project(-rimPad, -rimPad, rimH);
    const outTR = cam.project(W + rimPad, -rimPad, rimH);
    const outBR = cam.project(W + rimPad, H + rimPad, rimH);
    const outBL = cam.project(-rimPad, H + rimPad, rimH);

    const rimTL = cam.project(0, 0, rimH);
    const rimTR = cam.project(W, 0, rimH);
    const rimBR = cam.project(W, H, rimH);
    const rimBL = cam.project(0, H, rimH);

    const flTL = cam.project(0, 0, 0);
    const flTR = cam.project(W, 0, 0);
    const flBR = cam.project(W, H, 0);
    const flBL = cam.project(0, H, 0);

    if (blend > 0.04) {
      const botBL = cam.project(-rimPad, H + rimPad, slabDrop);
      const botBR = cam.project(W + rimPad, H + rimPad, slabDrop);

      drawEllipticalShadow(
        ctx,
        (botBL.x + botBR.x) * 0.5,
        botBL.y + 8 * blend,
        (botBR.x - botBL.x) * 0.54,
        18 * blend,
        0.55 * blend
      );

      const frontGrad = ctx.createLinearGradient(0, outBL.y, 0, botBL.y);
      frontGrad.addColorStop(0, theme.slabFrontTop);
      frontGrad.addColorStop(1, theme.slabFrontBottom);
      ctx.fillStyle = frontGrad;
      this.traceQuad(ctx, outBL, outBR, botBR, botBL);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    ctx.save();
    this.traceQuad(ctx, flTL, flTR, flBR, flBL);
    ctx.clip();

    const floorGrad = ctx.createLinearGradient(0, flTL.y, 0, flBR.y);
    floorGrad.addColorStop(0, theme.bgArenaTop);
    floorGrad.addColorStop(1, theme.bgArenaBottom);
    ctx.fillStyle = floorGrad;
    this.traceQuad(ctx, flTL, flTR, flBR, flBL);
    ctx.fill();

    if (blend > 0.05) {
      const subZ = (theme.subGridDepth || CONFIG.subGridDepth) * blend;
      ctx.strokeStyle = isSlowMo ? theme.subGridSlowMo : theme.subGrid;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const cols = 6;
      const rows = 9;
      const spA = this._scratchProj;
      for (let c = 1; c < cols; c++) {
        const gx = (c / cols) * W;
        cam.project(gx, -20, subZ, spA);
        ctx.moveTo(spA.x, spA.y);
        cam.project(gx, H + 20, subZ, spA);
        ctx.lineTo(spA.x, spA.y);
      }
      for (let r = 1; r < rows; r++) {
        const gy = (r / rows) * H;
        cam.project(-20, gy, subZ, spA);
        ctx.moveTo(spA.x, spA.y);
        cam.project(W + 20, gy, subZ, spA);
        ctx.lineTo(spA.x, spA.y);
      }
      ctx.stroke();
    }

    const cL = cam.project(W * 0.5 - 15, H * 0.5, 0);
    const cR = cam.project(W * 0.5 + 15, H * 0.5, 0);
    const cT = cam.project(W * 0.5, H * 0.5 - 15, 0);
    const cB = cam.project(W * 0.5, H * 0.5 + 15, 0);
    ctx.strokeStyle = PALETTE.arenaGrid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cL.x, cL.y);
    ctx.lineTo(cR.x, cR.y);
    ctx.moveTo(cT.x, cT.y);
    ctx.lineTo(cB.x, cB.y);
    ctx.stroke();

    if (world && world.beacons) {
      const aspect = cam.getFloorEllipseAspect();
      for (let i = 0; i < world.beacons.length; i++) {
        const b = world.beacons[i];
        const fp = cam.project(b.x, b.y, 0, this._scratchProj);
        const poolR = b.r * 4.4 * fp.scale;
        const rgb = b.isPurge ? PALETTE.beaconPurge.lightRgb : PALETTE.beaconNormal.lightRgb;

        ctx.save();
        ctx.translate(fp.x, fp.y);
        ctx.scale(1, aspect);
        const pGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, poolR);
        pGrad.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.16)`);
        pGrad.addColorStop(0.55, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.05)`);
        pGrad.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(0, 0, poolR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    ctx.restore();

    if (blend > 0.04) {
      const backGrad = ctx.createLinearGradient(0, rimTL.y, 0, flTL.y);
      backGrad.addColorStop(0, theme.wallBack);
      backGrad.addColorStop(1, '#0e1116');
      ctx.fillStyle = backGrad;
      this.traceQuad(ctx, rimTL, rimTR, flTR, flTL);
      ctx.fill();

      ctx.fillStyle = theme.wallSide;
      this.traceQuad(ctx, rimTL, flTL, flBL, rimBL);
      ctx.fill();

      ctx.fillStyle = theme.wallRight || '#151920';
      this.traceQuad(ctx, rimTR, rimBR, flBR, flTR);
      ctx.fill();

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = 1;
      this.traceQuad(ctx, flTL, flTR, flBR, flBL);
      ctx.stroke();
    }

    const rimGrad = ctx.createLinearGradient(0, outTL.y, 0, outBL.y);
    rimGrad.addColorStop(0, theme.rimTopLight);
    rimGrad.addColorStop(1, theme.rimTopDark);
    ctx.fillStyle = rimGrad;
    ctx.beginPath();
    ctx.moveTo(outTL.x, outTL.y);
    ctx.lineTo(outTR.x, outTR.y);
    ctx.lineTo(outBR.x, outBR.y);
    ctx.lineTo(outBL.x, outBL.y);
    ctx.closePath();
    ctx.moveTo(rimTL.x, rimTL.y);
    ctx.lineTo(rimTR.x, rimTR.y);
    ctx.lineTo(rimBR.x, rimBR.y);
    ctx.lineTo(rimBL.x, rimBL.y);
    ctx.closePath();
    ctx.fill('evenodd');

    ctx.strokeStyle = isSlowMo ? theme.arenaCornerSlowMo : theme.arenaBorder;
    ctx.lineWidth = 1;
    this.traceQuad(ctx, rimTL, rimTR, rimBR, rimBL);
    ctx.stroke();

    if (blend > 0.04) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
      this.traceQuad(ctx, outTL, outTR, outBR, outBL);
      ctx.stroke();
    }

    const m = 13;
    const len = isSlowMo ? 12 : 8.5;
    const cornerZ = rimH + 1.5 * blend;
    ctx.strokeStyle = isSlowMo ? theme.arenaCornerSlowMo : theme.arenaCorner;
    ctx.lineWidth = isSlowMo ? 1.45 : 1.05;
    ctx.beginPath();

    const drawCornerBracket = (cx, cy, dx, dy) => {
      const pA = cam.project(cx, cy + dy * len, cornerZ);
      const pB = cam.project(cx, cy, cornerZ);
      const pC = cam.project(cx + dx * len, cy, cornerZ);
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.lineTo(pC.x, pC.y);
    };

    drawCornerBracket(m, m, 1, 1);
    drawCornerBracket(W - m, m, -1, 1);
    drawCornerBracket(m, H - m, 1, -1);
    drawCornerBracket(W - m, H - m, -1, -1);
    ctx.stroke();
  }

  drawBreathingRails25D(ctx, world) {
    if (world.shrinkRatio <= 0.004) return;
    const cam = this.camera;
    const b = world.getActiveBounds();
    const W = world.width;
    const H = world.height;

    const o0 = cam.project(0, 0, 0.2);
    const o1 = cam.project(W, 0, 0.2);
    const o2 = cam.project(W, H, 0.2);
    const o3 = cam.project(0, H, 0.2);

    const i0 = cam.project(b.minX, b.minY, 0.2);
    const i1 = cam.project(b.maxX, b.minY, 0.2);
    const i2 = cam.project(b.maxX, b.maxY, 0.2);
    const i3 = cam.project(b.minX, b.maxY, 0.2);

    ctx.save();
    ctx.fillStyle = 'rgba(7, 9, 12, 0.5)';
    ctx.beginPath();
    ctx.moveTo(o0.x, o0.y);
    ctx.lineTo(o1.x, o1.y);
    ctx.lineTo(o2.x, o2.y);
    ctx.lineTo(o3.x, o3.y);
    ctx.closePath();
    ctx.moveTo(i0.x, i0.y);
    ctx.lineTo(i1.x, i1.y);
    ctx.lineTo(i2.x, i2.y);
    ctx.lineTo(i3.x, i3.y);
    ctx.closePath();
    ctx.fill('evenodd');

    const railZ = 10 * cam.blend;
    const t0 = cam.project(b.minX, b.minY, railZ);
    const t1 = cam.project(b.maxX, b.minY, railZ);
    const t2 = cam.project(b.maxX, b.maxY, railZ);
    const t3 = cam.project(b.minX, b.maxY, railZ);

    if (cam.blend > 0.05) {
      ctx.fillStyle = 'rgba(255, 176, 58, 0.09)';
      this.traceQuad(ctx, i0, i1, t1, t0);
      ctx.fill();
      this.traceQuad(ctx, i1, i2, t2, t1);
      ctx.fill();
      this.traceQuad(ctx, i3, i0, t0, t3);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 176, 58, 0.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(i0.x, i0.y); ctx.lineTo(t0.x, t0.y);
      ctx.moveTo(i1.x, i1.y); ctx.lineTo(t1.x, t1.y);
      ctx.moveTo(i2.x, i2.y); ctx.lineTo(t2.x, t2.y);
      ctx.moveTo(i3.x, i3.y); ctx.lineTo(t3.x, t3.y);
      ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 176, 58, 0.5)';
    ctx.lineWidth = 1.25;
    this.traceQuad(ctx, t0, t1, t2, t3);
    ctx.stroke();
    ctx.restore();
  }

  drawFloorGuidance25D(ctx, world) {
    if (!world.floorText && !world.floorSubText) return;
    if (world.floorTextAlpha <= 0.02) return;

    const pTitle = this.camera.project(world.width * 0.5, 32, 0.5);
    const pSub = this.camera.project(world.width * 0.5, 50, 0.5);

    ctx.save();
    ctx.globalAlpha = world.floorTextAlpha;
    ctx.textAlign = 'center';

    if (world.floorText) {
      ctx.fillStyle =
        world.mode === 'tutorial' ? 'rgba(44, 229, 216, 0.88)' : 'rgba(231, 235, 240, 0.42)';
      ctx.font = `700 ${Math.round(10 * pTitle.scale)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.fillText(world.floorText, pTitle.x, pTitle.y);
    }

    if (world.floorSubText) {
      ctx.fillStyle =
        world.mode === 'tutorial' ? 'rgba(241, 243, 245, 0.9)' : 'rgba(154, 162, 174, 0.54)';
      ctx.font = `500 ${Math.round(11 * pSub.scale)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
      ctx.fillText(world.floorSubText, pSub.x, pSub.y);
    }
    ctx.restore();
  }

  drawPolyline25D(ctx, points, strokeStyle, lineWidth = 1.2, z = 0.4) {
    if (!points || points.length < 2) return;
    const cam = this.camera;
    const sp = this._scratchProj;
    cam.project(points[0].x, points[0].y, z, sp);

    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(sp.x, sp.y);
    for (let i = 1; i < points.length; i++) {
      cam.project(points[i].x, points[i].y, z, sp);
      ctx.lineTo(sp.x, sp.y);
    }
    ctx.stroke();
  }

  drawProjectedFloorCircle(ctx, cx, cy, radius, z, strokeStyle, lineWidth = 1.2, dashed = false) {
    if (radius <= 0.5) return;
    const cam = this.camera;
    const sp = this._scratchProj;
    const steps = 28;

    ctx.save();
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    if (dashed) {
      ctx.setLineDash([3.5, 3.5]);
    }

    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const ang = (i / steps) * Math.PI * 2;
      const px = cx + Math.cos(ang) * radius;
      const py = cy + Math.sin(ang) * radius;
      cam.project(px, py, z, sp);
      if (i === 0) ctx.moveTo(sp.x, sp.y);
      else ctx.lineTo(sp.x, sp.y);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.restore();
  }

  /**
   * Отрисовка полупрозрачного контурного маркера «Призрак личного рекорда дня» на полу арены.
   */
  drawDailyGhost25D(ctx, world) {
    const gm = world.ghostMarker;
    if (!gm || !gm.active || gm.alpha <= 0.02) return;

    const cam = this.camera;
    const sp = this._scratchProj;

    ctx.save();
    ctx.globalAlpha = gm.alpha;

    // 3 деликатные затухающие точки следа на полу
    ctx.fillStyle = PALETTE.dailyGhostTrail;
    for (let i = 0; i < gm.trailCount; i++) {
      const tp = gm.trail[i];
      cam.project(tp.x, tp.y, 0.45, sp);
      const rDot = Math.max(1.2, (2.6 - i * 0.55) * sp.scale);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, rDot, 0, Math.PI * 2);
      ctx.fill();
    }

    // Контурное пунктирное кольцо на полу (без коллизии и без визуального шума)
    this.drawProjectedFloorCircle(
      ctx,
      gm.x,
      gm.y,
      world.playerRadius * 0.88,
      0.5,
      PALETTE.dailyGhostRing,
      1.15,
      true
    );

    cam.project(gm.x, gm.y, 0.5, sp);
    ctx.fillStyle = PALETTE.dailyGhostRing;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, 2.0 * sp.scale, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  drawNextBeaconGhost25D(ctx, ghost) {
    if (!ghost) return;
    const cam = this.camera;
    const color = ghost.isPurge ? 'rgba(44, 229, 216, 0.38)' : 'rgba(231, 235, 240, 0.28)';

    if (ghost.isDrifting && ghost.orbitRadius > 0) {
      this.drawProjectedFloorCircle(
        ctx,
        ghost.anchorX,
        ghost.anchorY,
        ghost.orbitRadius,
        0.3,
        'rgba(231, 235, 240, 0.09)',
        1,
        false
      );
    }

    this.drawProjectedFloorCircle(ctx, ghost.x, ghost.y, ghost.r * 0.9, 0.4, color, 1.05, true);

    const pFloor = cam.project(ghost.x, ghost.y, 0.4);
    const pPin = cam.project(ghost.x, ghost.y, 11 * cam.blend);

    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pFloor.x, pFloor.y);
    ctx.lineTo(pPin.x, pPin.y);
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pPin.x, pPin.y, 2.2 * pPin.scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawPillar25D(ctx, world, p) {
    const cam = this.camera;
    const blend = cam.blend;
    const aspect = cam.getFloorEllipseAspect();
    const h = (p.h || CONFIG.pillarHeight) * blend;

    const baseP = cam.project(p.x, p.y, 0);
    const topP = cam.project(p.x, p.y, h);

    const rx0 = p.r * baseP.scale;
    const ry0 = rx0 * aspect;
    const rx1 = p.r * topP.scale;
    const ry1 = rx1 * aspect;

    const light = this.computeDynamicLightAt(world, p.x, p.y);

    ctx.save();

    if (blend > 0.03) {
      const cylGrad = ctx.createLinearGradient(baseP.x - rx0, baseP.y, baseP.x + rx0, baseP.y);
      cylGrad.addColorStop(0, PALETTE.pillar.sideLit);
      cylGrad.addColorStop(0.32, '#2d3442');
      cylGrad.addColorStop(0.72, PALETTE.pillar.sideMid);
      cylGrad.addColorStop(1, PALETTE.pillar.sideShade);

      ctx.fillStyle = cylGrad;
      ctx.beginPath();
      ctx.ellipse(baseP.x, baseP.y, rx0, ry0, 0, 0, Math.PI, false);
      ctx.lineTo(topP.x - rx1, topP.y);
      ctx.ellipse(topP.x, topP.y, rx1, ry1, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(baseP.x, baseP.y, rx0, ry0, 0, 0, Math.PI, false);
      ctx.moveTo(baseP.x - rx0, baseP.y);
      ctx.lineTo(topP.x - rx1, topP.y);
      ctx.moveTo(baseP.x + rx0, baseP.y);
      ctx.lineTo(topP.x + rx1, topP.y);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(topP.x, topP.y);
    ctx.scale(1, ry1 / Math.max(1, rx1));

    const capGrad = ctx.createRadialGradient(-rx1 * 0.3, -rx1 * 0.3, rx1 * 0.08, 0, 0, rx1);
    capGrad.addColorStop(0, PALETTE.pillar.topHighlight);
    capGrad.addColorStop(0.62, PALETTE.pillar.topMid);
    capGrad.addColorStop(1, PALETTE.pillar.topCore);

    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.pillar.rim;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.065)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, rx1 * 0.58, 0, Math.PI * 2);
    ctx.stroke();

    if (light && light.intensity > 0.04) {
      const ang = Math.atan2(light.dirY, light.dirX);
      const rgb = light.rgb;
      ctx.strokeStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(light.intensity * 0.7).toFixed(3)})`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(0, 0, rx1 - 0.8, ang - 0.95, ang + 0.95);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
  }

  drawBeacon25D(ctx, world, b) {
    const cam = this.camera;
    const blend = cam.blend;
    const mat = b.isPurge ? PALETTE.beaconPurge : PALETTE.beaconNormal;
    const breath = 1 + Math.sin(b.pulse) * 0.045;

    const hoverZ = (b.z || CONFIG.beaconHoverBase) * blend + b.r * 0.75 * blend;
    const floorP = cam.project(b.x, b.y, 0.3);
    const bodyP = cam.project(b.x, b.y, hoverZ);
    const sr = b.r * breath * bodyP.scale;

    if (b.isDrifting && b.orbitRadius > 0) {
      this.drawProjectedFloorCircle(
        ctx,
        b.anchorX,
        b.anchorY,
        b.orbitRadius,
        0.3,
        'rgba(235, 241, 248, 0.13)',
        1
      );
    }

    this.drawProjectedFloorCircle(ctx, b.x, b.y, b.r * 1.45 * breath, 0.35, mat.ring, 1.05);

    if (blend > 0.05) {
      const tetherGrad = ctx.createLinearGradient(floorP.x, floorP.y, bodyP.x, bodyP.y);
      tetherGrad.addColorStop(
        0,
        b.isPurge ? 'rgba(44, 229, 216, 0.10)' : 'rgba(255, 255, 255, 0.08)'
      );
      tetherGrad.addColorStop(
        1,
        b.isPurge ? 'rgba(44, 229, 216, 0.55)' : 'rgba(255, 255, 255, 0.45)'
      );
      ctx.strokeStyle = tetherGrad;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(floorP.x, floorP.y);
      ctx.lineTo(bodyP.x, bodyP.y);
      ctx.stroke();

      ctx.fillStyle = mat.rim;
      ctx.beginPath();
      ctx.arc(floorP.x, floorP.y, 1.9 * floorP.scale, 0, Math.PI * 2);
      ctx.fill();
    }

    if (world.comboTimer > 0) {
      const ratio = Math.max(0, Math.min(1, world.comboTimer / CONFIG.comboWindow));
      const startAngle = -Math.PI * 0.5;
      const endAngle = startAngle + Math.PI * 2 * ratio;

      ctx.strokeStyle =
        world.levelConfig?.chainReaction && ratio < 0.32
          ? '#ff6b6b'
          : b.isPurge
          ? '#2ce5d8'
          : '#e7ebf0';
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(bodyP.x, bodyP.y, sr * 1.72, startAngle, endAngle);
      ctx.stroke();
    }

    drawTactileSphere(ctx, bodyP.x, bodyP.y, sr, mat, 1, 0.7, 0.7, {
      drawOwnShadow: false
    });
  }

  drawEcho25D(ctx, world, echo) {
    const cam = this.camera;
    const blend = cam.blend;
    const mat = echo.isSentry
      ? PALETTE.echoSentry
      : echo.isFast
      ? PALETTE.echoFast
      : PALETTE.echoNormal;
    const isActivating = echo.activationTimer > 0;
    const baseAlpha = isActivating ? 0.44 : 1.0;
    const finalAlpha = baseAlpha * echo.lifeAlpha;
    if (finalAlpha <= 0.02) return;

    const centerZ = echo.r * 0.85 * blend;
    const sp = cam.project(echo.x, echo.y, centerZ);
    const sr = echo.r * sp.scale;

    if (!isActivating && echo.trailDots.length > 0 && finalAlpha > 0.15) {
      ctx.save();
      ctx.fillStyle = mat.trail;
      const dotSp = this._scratchProj;
      for (let d = echo.trailDots.length - 1; d >= 0; d--) {
        const dot = echo.trailDots[d];
        cam.project(dot.x, dot.y, (dot.z || 4) * blend, dotSp);
        const dotRadius = Math.max(1.05, sr * (0.23 - d * 0.045));
        ctx.globalAlpha = finalAlpha * (0.58 - d * 0.16);
        ctx.beginPath();
        ctx.arc(dotSp.x, dotSp.y, dotRadius, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    const vDir = cam.projectVector(echo.dirX, echo.dirY, 0);
    const light = !isActivating ? this.computeDynamicLightAt(world, echo.x, echo.y) : null;

    drawTactileSphere(ctx, sp.x, sp.y, sr, mat, finalAlpha, vDir.x, vDir.y, {
      drawOwnShadow: false,
      rotMat: echo.rot,
      cam,
      pointLight: light
    });

    if (isActivating) {
      const ratio = echo.activationTimer / (echo.activationMax || CONFIG.echoActivationTime);
      const ringRadius = echo.r * (1.1 + ratio * 1.05);
      const ringColor = echo.isFast ? 'rgba(255, 176, 58, 0.58)' : 'rgba(220, 228, 240, 0.5)';
      this.drawProjectedFloorCircle(ctx, echo.x, echo.y, ringRadius, 0.5, ringColor, 1.2);
    }
  }

  drawPlayer25D(ctx, world, skinId) {
    const cam = this.camera;
    const blend = cam.blend;
    const p = world.player;
    const skin = getSkinById(skinId);

    const invulnBlink =
      world.invulnTimer > 0 ? (Math.floor(world.invulnTimer * 18) % 2 === 0 ? 0.52 : 1.0) : 1.0;

    const elevZ = (p.r * 0.9 + p.zHop + p.zFloat) * blend;
    const sp = cam.project(p.x, p.y, elevZ);
    const sr = p.r * sp.scale;

    const light = this.computeDynamicLightAt(world, p.x, p.y);
    const moveLen = Math.hypot(p.dx, p.dy);
    const rdx = moveLen > 0.2 ? p.dx / moveLen : 0.707;
    const rdy = moveLen > 0.2 ? p.dy / moveLen : 0.707;
    const vDir = cam.projectVector(rdx, rdy, 0);

    drawTactileSphere(ctx, sp.x, sp.y, sr, skin.material, invulnBlink, vDir.x, vDir.y, {
      drawOwnShadow: false,
      rotMat: p.rot,
      cam,
      pointLight: light
    });

    if (world.invulnTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
      ctx.lineWidth = 1.25;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sr * 1.33, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (world.hasShield) {
      ctx.save();
      ctx.strokeStyle = 'rgba(235, 245, 255, 0.88)';
      ctx.lineWidth = 1.55;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sr * 1.35, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (world.isSlowMo || world.focusTime < CONFIG.focusMaxTime - 0.03) {
      const focusRatio = Math.max(0, Math.min(1, world.focusTime / CONFIG.focusMaxTime));
      if (focusRatio > 0.01) {
        const startA = -Math.PI * 0.5;
        const endA = startA + Math.PI * 2 * focusRatio;
        ctx.save();
        ctx.strokeStyle = world.isSlowMo
          ? 'rgba(44, 229, 216, 0.9)'
          : 'rgba(231, 235, 240, 0.3)';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sr * 1.64, startA, endA);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  drawStreams25D(ctx, world) {
    if (!world.streams || world.streams.length === 0) return;
    const cam = this.camera;

    for (let i = 0; i < world.streams.length; i++) {
      const st = world.streams[i];
      const p0 = cam.project(st.x, st.y, 0.15);
      const p1 = cam.project(st.x + st.w, st.y, 0.15);
      const p2 = cam.project(st.x + st.w, st.y + st.h, 0.15);
      const p3 = cam.project(st.x, st.y + st.h, 0.15);

      ctx.save();
      ctx.fillStyle = 'rgba(255, 165, 82, 0.065)';
      this.traceQuad(ctx, p0, p1, p2, p3);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 176, 92, 0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Бегущие шевроны направления внутри полосы потока
      ctx.clip();
      const isHorizontal = Math.abs(st.dirX) >= Math.abs(st.dirY);
      const spacing = 36;
      ctx.strokeStyle = 'rgba(255, 196, 118, 0.30)';
      ctx.lineWidth = 1.35;
      ctx.lineCap = 'round';
      ctx.beginPath();

      if (isHorizontal) {
        const cy = st.y + st.h * 0.5;
        const arm = Math.min(11, st.h * 0.32);
        const sign = st.dirX >= 0 ? 1 : -1;
        const count = Math.ceil(st.w / spacing) + 2;
        for (let k = -1; k < count; k++) {
          const cx = st.x + ((k * spacing + sign * st.flowOffset) % (st.w + spacing));
          const tip = cam.project(cx + sign * 6, cy, 0.25);
          const up = cam.project(cx - sign * 5, cy - arm, 0.25);
          const dn = cam.project(cx - sign * 5, cy + arm, 0.25);
          ctx.moveTo(up.x, up.y);
          ctx.lineTo(tip.x, tip.y);
          ctx.lineTo(dn.x, dn.y);
        }
      } else {
        const cx = st.x + st.w * 0.5;
        const arm = Math.min(11, st.w * 0.32);
        const sign = st.dirY >= 0 ? 1 : -1;
        const count = Math.ceil(st.h / spacing) + 2;
        for (let k = -1; k < count; k++) {
          const cy = st.y + ((k * spacing + sign * st.flowOffset) % (st.h + spacing));
          const tip = cam.project(cx, cy + sign * 6, 0.25);
          const lf = cam.project(cx - arm, cy - sign * 5, 0.25);
          const rt = cam.project(cx + arm, cy - sign * 5, 0.25);
          ctx.moveTo(lf.x, lf.y);
          ctx.lineTo(tip.x, tip.y);
          ctx.lineTo(rt.x, rt.y);
        }
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  drawMovingPillarTracks25D(ctx, world) {
    if (!world.movingPillars || world.movingPillars.length === 0) return;
    const cam = this.camera;

    ctx.save();
    for (let i = 0; i < world.movingPillars.length; i++) {
      const mp = world.movingPillars[i];
      const a = cam.project(mp.x1, mp.y1, 0.2);
      const b = cam.project(mp.x2, mp.y2, 0.2);

      ctx.strokeStyle = 'rgba(0, 0, 0, 0.55)';
      ctx.lineWidth = Math.max(3, 5 * ((a.scale + b.scale) * 0.5));
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 185, 120, 0.22)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawWells25D(ctx, world) {
    if (!world.wells || world.wells.length === 0) return;
    const cam = this.camera;
    const blend = cam.blend;

    for (let i = 0; i < world.wells.length; i++) {
      const w = world.wells[i];
      // 3 вогнутых концентрических кольца, уходящих вниз по -Z
      for (let ringIdx = 0; ringIdx < 3; ringIdx++) {
        const frac = 1 - ringIdx * 0.28;
        const depthZ = -ringIdx * 5.5 * blend;
        const pulseShift = Math.sin(w.phase - ringIdx * 0.9) * 0.04;
        const r = w.radius * Math.max(0.2, frac + pulseShift);
        const alpha = (0.14 + ringIdx * 0.11).toFixed(3);
        this.drawProjectedFloorCircle(
          ctx,
          w.x,
          w.y,
          r,
          depthZ,
          `rgba(76, 201, 240, ${alpha})`,
          ringIdx === 0 ? 1.0 : 1.25,
          ringIdx === 0
        );
      }

      // Центральное безопасное ядро-отбойник колодца
      const coreP = cam.project(w.x, w.y, -11 * blend);
      const cr = w.coreR * coreP.scale;
      drawTactileSphere(
        ctx,
        coreP.x,
        coreP.y,
        cr,
        {
          highlight: '#7be0ff',
          mid: '#1f4e78',
          core: '#091526',
          rim: '#b388ff',
          specular: 'rgba(255,255,255,0.35)'
        },
        0.95,
        0.6,
        0.8,
        { drawOwnShadow: false }
      );
    }
  }

  drawPortals25D(ctx, world) {
    if (!world.portals || world.portals.length === 0) return;
    const cam = this.camera;
    const blend = cam.blend;
    const aspect = cam.getFloorEllipseAspect();

    for (let i = 0; i < world.portals.length; i++) {
      const port = world.portals[i];
      const ready = port.cooldown <= 0;
      const breath = 1 + Math.sin(port.pulse) * 0.06;

      // Тонкая пунктирная линия связи между парными порталами A и B на полу
      const pa0 = cam.project(port.ax, port.ay, 0.2);
      const pb0 = cam.project(port.bx, port.by, 0.2);
      ctx.save();
      ctx.strokeStyle = ready ? 'rgba(140, 175, 255, 0.12)' : 'rgba(140, 175, 255, 0.05)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(pa0.x, pa0.y);
      ctx.lineTo(pb0.x, pb0.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      const endpoints = [
        { x: port.ax, y: port.ay, col: '#4cc9f0', fill: 'rgba(76, 201, 240, 0.16)' },
        { x: port.bx, y: port.by, col: '#b388ff', fill: 'rgba(179, 136, 255, 0.16)' }
      ];

      for (let k = 0; k < 2; k++) {
        const ep = endpoints[k];
        const pf = cam.project(ep.x, ep.y, 0.4);
        const ph = cam.project(ep.x, ep.y, 6.5 * blend);
        const rx = port.r * breath * pf.scale;
        const ry = rx * aspect;

        ctx.save();
        ctx.globalAlpha = ready ? 1.0 : 0.42;
        ctx.fillStyle = ep.fill;
        ctx.beginPath();
        ctx.ellipse(pf.x, pf.y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = ep.col;
        ctx.lineWidth = 1.7;
        ctx.stroke();

        if (blend > 0.05) {
          ctx.globalAlpha = ready ? 0.55 : 0.22;
          ctx.lineWidth = 1.15;
          ctx.beginPath();
          ctx.ellipse(ph.x, ph.y, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }
  }

  drawBumper25D(ctx, world, b) {
    const cam = this.camera;
    const blend = cam.blend;
    const aspect = cam.getFloorEllipseAspect();
    const kickScale = 1 + b.hitAnim * 0.22;
    const h = (b.h || CONFIG.bumperHeight) * blend * (1 + b.hitAnim * 0.18);

    const baseP = cam.project(b.x, b.y, 0);
    const topP = cam.project(b.x, b.y, h);

    const rx0 = b.r * kickScale * baseP.scale;
    const ry0 = rx0 * aspect;
    const rx1 = b.r * kickScale * topP.scale;
    const ry1 = rx1 * aspect;

    ctx.save();

    // Упругое внешнее кольцо на полу вокруг бампера
    this.drawProjectedFloorCircle(
      ctx,
      b.x,
      b.y,
      b.r * (1.28 + Math.sin(b.pulse) * 0.05 + b.hitAnim * 0.25),
      0.4,
      b.hitAnim > 0.1 ? 'rgba(255, 209, 102, 0.75)' : 'rgba(255, 159, 67, 0.34)',
      1.2
    );

    if (blend > 0.03) {
      const sideGrad = ctx.createLinearGradient(baseP.x - rx0, baseP.y, baseP.x + rx0, baseP.y);
      sideGrad.addColorStop(0, PALETTE.bumper.sideLit);
      sideGrad.addColorStop(1, PALETTE.bumper.sideShade);
      ctx.fillStyle = sideGrad;
      ctx.beginPath();
      ctx.ellipse(baseP.x, baseP.y, rx0, ry0, 0, 0, Math.PI, false);
      ctx.lineTo(topP.x - rx1, topP.y);
      ctx.ellipse(topP.x, topP.y, rx1, ry1, 0, Math.PI, 0, true);
      ctx.closePath();
      ctx.fill();
    }

    ctx.save();
    ctx.translate(topP.x, topP.y);
    ctx.scale(1, ry1 / Math.max(1, rx1));

    const capGrad = ctx.createRadialGradient(-rx1 * 0.28, -rx1 * 0.28, rx1 * 0.08, 0, 0, rx1);
    capGrad.addColorStop(0, PALETTE.bumper.topHighlight);
    capGrad.addColorStop(0.65, PALETTE.bumper.topMid);
    capGrad.addColorStop(1, PALETTE.bumper.topCore);

    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(0, 0, rx1, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = b.hitAnim > 0.1 ? PALETTE.bumper.ringHot : PALETTE.bumper.ring;
    ctx.lineWidth = 2.0;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, rx1 * 0.46, 0, Math.PI * 2);
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.restore();
    ctx.restore();
  }

  drawPulseBeams25D(ctx, world) {
    if (!world.pulseBeams || world.pulseBeams.length === 0) return;
    const cam = this.camera;
    const blend = cam.blend;
    const beamZ = CONFIG.beamHeightZ * blend;

    for (let i = 0; i < world.pulseBeams.length; i++) {
      const bm = world.pulseBeams[i];
      const f1 = cam.project(bm.x1, bm.y1, 0.3);
      const f2 = cam.project(bm.x2, bm.y2, 0.3);
      const p1 = cam.project(bm.x1, bm.y1, beamZ);
      const p2 = cam.project(bm.x2, bm.y2, beamZ);

      ctx.save();
      if (bm.state === 'off') {
        // Едва заметная направляющая линия на полу, чтобы игрок видел геометрию арены
        ctx.strokeStyle = 'rgba(120, 175, 255, 0.07)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(f1.x, f1.y);
        ctx.lineTo(f2.x, f2.y);
        ctx.stroke();
      } else if (bm.state === 'warn') {
        // Честное 1.0-сек предупреждение: мигающий пунктир на высоте луча
        const blink = 0.35 + 0.55 * Math.abs(Math.sin(bm.stateProgress * Math.PI * 5));
        ctx.strokeStyle = `rgba(255, 196, 102, ${blink.toFixed(3)})`;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
        ctx.setLineDash([]);
      } else if (bm.state === 'active') {
        // Тень/проекция луча на полу
        ctx.strokeStyle = 'rgba(76, 201, 240, 0.16)';
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(f1.x, f1.y);
        ctx.lineTo(f2.x, f2.y);
        ctx.stroke();

        // Объёмный энергетический луч (двухслойная чёткая линия)
        ctx.strokeStyle = 'rgba(76, 201, 240, 0.42)';
        ctx.lineWidth = 5.5;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        ctx.strokeStyle = '#e8fbff';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }

      // Два компактных 3D-пилона на концах луча
      const pylonRing =
        bm.state === 'active'
          ? '#4cc9f0'
          : bm.state === 'warn'
          ? '#ffd166'
          : 'rgba(148, 163, 184, 0.45)';

      for (const ep of [
        { f: f1, t: p1 },
        { f: f2, t: p2 }
      ]) {
        if (blend > 0.04) {
          ctx.strokeStyle = '#24304a';
          ctx.lineWidth = Math.max(3, 5.5 * ep.f.scale);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(ep.f.x, ep.f.y);
          ctx.lineTo(ep.t.x, ep.t.y);
          ctx.stroke();
        }
        ctx.fillStyle = '#162036';
        ctx.strokeStyle = pylonRing;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(ep.t.x, ep.t.y, Math.max(3.2, 4.8 * ep.t.scale), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  renderFloorShadows25D(ctx, world) {
    const cam = this.camera;
    const aspect = cam.getFloorEllipseAspect();
    const sp = this._scratchProj;

    for (let i = 0; i < world.pillars.length; i++) {
      const p = world.pillars[i];
      cam.project(p.x + p.r * 0.16, p.y + p.r * 0.22, 0, sp);
      const rx = p.r * 1.18 * sp.scale;
      drawEllipticalShadow(ctx, sp.x, sp.y, rx, rx * aspect, 0.52);
    }

    for (let i = 0; i < world.movingPillars.length; i++) {
      const mp = world.movingPillars[i];
      cam.project(mp.x + mp.r * 0.16, mp.y + mp.r * 0.22, 0, sp);
      const rx = mp.r * 1.18 * sp.scale;
      drawEllipticalShadow(ctx, sp.x, sp.y, rx, rx * aspect, 0.52);
    }

    for (let i = 0; i < world.bumpers.length; i++) {
      const b = world.bumpers[i];
      cam.project(b.x + b.r * 0.14, b.y + b.r * 0.20, 0, sp);
      const rx = b.r * 1.16 * sp.scale;
      drawEllipticalShadow(ctx, sp.x, sp.y, rx, rx * aspect, 0.44);
    }

    for (let i = 0; i < world.beacons.length; i++) {
      const b = world.beacons[i];
      cam.project(b.x + 2, b.y + 3, 0, sp);
      const rx = b.r * 1.15 * sp.scale;
      drawEllipticalShadow(ctx, sp.x, sp.y, rx, rx * aspect, 0.32);
    }

    for (let i = 0; i < world.echoes.length; i++) {
      const e = world.echoes[i];
      const alpha = (e.activationTimer > 0 ? 0.22 : 0.46) * e.lifeAlpha;
      cam.project(e.x + e.r * 0.24, e.y + e.r * 0.32, 0, sp);
      const rx = e.r * 1.16 * sp.scale;
      drawEllipticalShadow(ctx, sp.x, sp.y, rx, rx * aspect, alpha);
    }

    const p = world.player;
    const lift = p.zHop + p.zFloat;
    const shadowShift = 1 + lift * 0.08;
    cam.project(p.x + p.r * 0.24 * shadowShift, p.y + p.r * 0.32 * shadowShift, 0, sp);
    const rx = p.r * (1.16 + lift * 0.025) * sp.scale;
    const sAlpha = Math.max(0.22, 0.5 - lift * 0.018);
    drawEllipticalShadow(ctx, sp.x, sp.y, rx, rx * aspect, sAlpha);
  }

  pushQueueSlot(index, type, depth, obj) {
    let slot = this.queuePool[index];
    if (!slot) {
      slot = { type, depth, obj };
      this.queuePool[index] = slot;
    } else {
      slot.type = type;
      slot.depth = depth;
      slot.obj = obj;
    }
    this.activeQueue[index] = slot;
  }

  render(world, skinId) {
    const ctx = this.ctx;
    this.drawArena25D(ctx, world);
    if (!world) return;

    this.drawStreams25D(ctx, world);
    this.drawMovingPillarTracks25D(ctx, world);
    this.drawWells25D(ctx, world);
    this.drawPortals25D(ctx, world);
    this.drawBreathingRails25D(ctx, world);
    this.drawFloorGuidance25D(ctx, world);

    for (let i = 0; i < world.echoes.length; i++) {
      const echo = world.echoes[i];
      const baseAlpha = echo.isSentry ? 0.15 : echo.isFast ? 0.14 : 0.12;
      const alpha = (baseAlpha * echo.lifeAlpha).toFixed(3);
      const rgb = echo.isSentry
        ? PALETTE.pathSentry
        : echo.isFast
        ? PALETTE.pathFast
        : PALETTE.pathNormal;
      this.drawPolyline25D(
        ctx,
        echo.points,
        `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`,
        1.25,
        0.35
      );
    }

    if (world.currentPath.length > 1) {
      this.drawPolyline25D(ctx, world.currentPath, PALETTE.pathCurrent, 1.05, 0.35);
    }

    // Призрак личного рекорда дня (в режиме Вызова дня)
    this.drawDailyGhost25D(ctx, world);

    this.drawNextBeaconGhost25D(ctx, world.nextBeacon);

    for (let i = 0; i < world.rings.length; i++) {
      const ring = world.rings[i];
      const tProg = Math.min(1, ring.elapsed / ring.duration);
      const ease = 1 - (1 - tProg) * (1 - tProg);
      const radius = ring.startR + (ring.endR - ring.startR) * ease;
      const alpha = (1 - tProg) * 0.68;

      ctx.save();
      ctx.globalAlpha = alpha;
      this.drawProjectedFloorCircle(
        ctx,
        ring.x,
        ring.y,
        Math.max(0.5, radius),
        (ring.z || 0.8) * this.camera.blend,
        ring.color,
        1.3
      );
      ctx.restore();
    }

    this.renderFloorShadows25D(ctx, world);

    // Z-сортировка объёмных тел через переиспользуемый пул слотов (0 аллокаций на кадр)
    const cam = this.camera;
    const blend = cam.blend;
    let qCount = 0;

    for (let i = 0; i < world.pillars.length; i++) {
      const p = world.pillars[i];
      const d = cam.projectDepth(p.x, p.y, (p.h || CONFIG.pillarHeight) * 0.5 * blend);
      this.pushQueueSlot(qCount++, 'pillar', d, p);
    }

    for (let i = 0; i < world.movingPillars.length; i++) {
      const mp = world.movingPillars[i];
      const d = cam.projectDepth(mp.x, mp.y, (mp.h || CONFIG.pillarHeight) * 0.5 * blend);
      this.pushQueueSlot(qCount++, 'pillar', d, mp);
    }

    for (let i = 0; i < world.bumpers.length; i++) {
      const b = world.bumpers[i];
      const d = cam.projectDepth(b.x, b.y, (b.h || CONFIG.bumperHeight) * 0.5 * blend);
      this.pushQueueSlot(qCount++, 'bumper', d, b);
    }

    for (let i = 0; i < world.beacons.length; i++) {
      const b = world.beacons[i];
      const d = cam.projectDepth(b.x, b.y, b.r * blend);
      this.pushQueueSlot(qCount++, 'beacon', d, b);
    }

    for (let i = 0; i < world.echoes.length; i++) {
      const e = world.echoes[i];
      const d = cam.projectDepth(e.x, e.y, e.r * blend);
      this.pushQueueSlot(qCount++, 'echo', d, e);
    }

    const pDepth = cam.projectDepth(
      world.player.x,
      world.player.y,
      (world.player.r + world.player.zHop) * blend
    );
    this.pushQueueSlot(qCount++, 'player', pDepth, world.player);

    this.activeQueue.length = qCount;
    this.activeQueue.sort((a, b) => b.depth - a.depth);

    for (let i = 0; i < qCount; i++) {
      const item = this.activeQueue[i];
      if (item.type === 'pillar') {
        this.drawPillar25D(ctx, world, item.obj);
      } else if (item.type === 'beacon') {
        this.drawBeacon25D(ctx, world, item.obj);
      } else if (item.type === 'echo') {
        this.drawEcho25D(ctx, world, item.obj);
      } else if (item.type === 'bumper') {
        this.drawBumper25D(ctx, world, item.obj);
      } else if (item.type === 'player') {
        this.drawPlayer25D(ctx, world, skinId);
      }
    }

    this.drawPulseBeams25D(ctx, world);
  }

  drawEchoMapArtwork(canvas, summary, sizePx) {
    const ctx = canvas.getContext('2d');
    canvas.width = sizePx;
    canvas.height = sizePx;

    const pad = sizePx * 0.075;
    const footerH = sizePx * 0.17;
    const boxW = sizePx - pad * 2;
    const boxH = sizePx - pad * 2 - footerH;

    const pTheme = STAGE_THEMES[summary.stage || 1] || STAGE_THEMES[1];
    ctx.fillStyle = pTheme.bgOuter;
    ctx.fillRect(0, 0, sizePx, sizePx);

    const posterCam = new Camera25D();
    posterCam.setEnabled(true, true);
    const srcW = Math.max(1, summary.arenaWidth);
    const srcH = Math.max(1, summary.arenaHeight);
    const fit = Math.min((boxW * 0.86) / srcW, (boxH * 0.86) / srcH);

    posterCam.boardW = srcW * fit;
    posterCam.boardH = srcH * fit;
    posterCam.screenCx = sizePx * 0.5;
    posterCam.screenCy = pad + boxH * 0.49;
    posterCam.focal = sizePx * 1.65;
    posterCam.pitch = 0.3;
    posterCam.roll = -0.035;
    posterCam.sinPitch = Math.sin(posterCam.pitch);
    posterCam.cosPitch = Math.cos(posterCam.pitch);
    posterCam.sinRoll = Math.sin(posterCam.roll);
    posterCam.cosRoll = Math.cos(posterCam.roll);
    posterCam.fitScale = 1.0;

    const pw = posterCam.boardW;
    const ph = posterCam.boardH;
    const slabH = sizePx * 0.02;

    const tTL = posterCam.project(0, 0, 0);
    const tTR = posterCam.project(pw, 0, 0);
    const tBR = posterCam.project(pw, ph, 0);
    const tBL = posterCam.project(0, ph, 0);
    const bBL = posterCam.project(0, ph, -slabH);
    const bBR = posterCam.project(pw, ph, -slabH);

    drawEllipticalShadow(
      ctx,
      sizePx * 0.5,
      bBL.y + sizePx * 0.015,
      (bBR.x - bBL.x) * 0.52,
      sizePx * 0.028,
      0.55
    );

    ctx.fillStyle = '#141820';
    this.traceQuad(ctx, tBL, tBR, bBR, bBL);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = Math.max(1, sizePx * 0.0018);
    ctx.stroke();

    const slabGrad = ctx.createLinearGradient(0, tTL.y, 0, tBL.y);
    slabGrad.addColorStop(0, pTheme.bgArenaTop);
    slabGrad.addColorStop(1, pTheme.bgArenaBottom);
    ctx.fillStyle = slabGrad;
    this.traceQuad(ctx, tTL, tTR, tBR, tBL);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.13)';
    ctx.lineWidth = Math.max(1, sizePx * 0.0022);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.028)';
    ctx.lineWidth = Math.max(1, sizePx * 0.0015);
    ctx.beginPath();
    for (let g = 1; g < 5; g++) {
      const a = posterCam.project((g / 5) * pw, 0, 0);
      const b = posterCam.project((g / 5) * pw, ph, 0);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    for (let g = 1; g < 7; g++) {
      const a = posterCam.project(0, (g / 7) * ph, 0);
      const b = posterCam.project(pw, (g / 7) * ph, 0);
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
    }
    ctx.stroke();

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const totalPaths = summary.paths.length;
    for (let i = 0; i < totalPaths; i++) {
      const pathObj = summary.paths[i];
      const pts = pathObj.points;
      if (!pts || pts.length < 2) continue;

      const weight = 0.18 + (i / Math.max(1, totalPaths)) * 0.26;
      ctx.strokeStyle = pathObj.isFast
        ? `rgba(255, 176, 58, ${weight.toFixed(3)})`
        : `rgba(230, 236, 245, ${weight.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, sizePx * 0.0028);

      const p0 = posterCam.project(pts[0].x * fit, pts[0].y * fit, 0.6);
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      for (let j = 1; j < pts.length; j++) {
        const pj = posterCam.project(pts[j].x * fit, pts[j].y * fit, 0.6);
        ctx.lineTo(pj.x, pj.y);
      }
      ctx.stroke();
    }

    if (Array.isArray(summary.pillars)) {
      for (const pil of summary.pillars) {
        const pp = posterCam.project(pil.x * fit, pil.y * fit, sizePx * 0.014);
        const pr = pil.r * fit * pp.scale;
        ctx.fillStyle = 'rgba(34, 40, 52, 0.9)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.lineWidth = Math.max(1, sizePx * 0.002);
        ctx.beginPath();
        ctx.ellipse(pp.x, pp.y, pr, pr * posterCam.cosPitch, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    for (let i = 0; i < summary.beaconNodes.length; i++) {
      const node = summary.beaconNodes[i];
      const nf = posterCam.project(node.x * fit, node.y * fit, 0.6);
      const nh = posterCam.project(node.x * fit, node.y * fit, sizePx * 0.012);
      const col = node.isPurge ? 'rgba(44, 229, 216, 0.82)' : 'rgba(241, 243, 245, 0.52)';

      ctx.strokeStyle = col;
      ctx.lineWidth = Math.max(1, sizePx * 0.0016);
      ctx.beginPath();
      ctx.moveTo(nf.x, nf.y);
      ctx.lineTo(nh.x, nh.y);
      ctx.stroke();

      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(nh.x, nh.y, Math.max(2, sizePx * 0.0052), 0, Math.PI * 2);
      ctx.fill();
    }

    if (summary.crashPoint) {
      const cf = posterCam.project(summary.crashPoint.x * fit, summary.crashPoint.y * fit, 0.8);
      const ch = posterCam.project(
        summary.crashPoint.x * fit,
        summary.crashPoint.y * fit,
        sizePx * 0.018
      );
      const rDot = Math.max(3.5, sizePx * 0.0085);

      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = Math.max(1.4, sizePx * 0.0028);
      ctx.beginPath();
      ctx.moveTo(cf.x, cf.y);
      ctx.lineTo(ch.x, ch.y);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(ch.x, ch.y, rDot * 1.75, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(ch.x, ch.y, rDot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const footerY = pad + boxH + sizePx * 0.056;
    let modeLabel = t('posterEndless', { date: summary.dateStr });
    if (summary.mode === 'daily') {
      modeLabel = t('posterDaily', { date: summary.dateStr });
    } else if (summary.mode === 'level') {
      const starStr = summary.won ? ` • ${'★'.repeat(summary.stars)}` : '';
      modeLabel = t('posterLevel', {
        id: summary.levelId,
        name: (summary.levelName || '').toUpperCase(),
        stars: starStr
      });
    }

    ctx.fillStyle = '#f1f3f5';
    ctx.font = `800 ${Math.round(sizePx * 0.04)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(t('posterTitle'), pad, footerY);

    ctx.fillStyle = '#8e96a3';
    ctx.font = `600 ${Math.round(sizePx * 0.022)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.fillText(modeLabel, pad, footerY + sizePx * 0.042);

    ctx.textAlign = 'right';
    ctx.fillStyle = summary.won ? '#2ce5d8' : '#f1f3f5';
    ctx.font = `800 ${Math.round(sizePx * 0.068)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.fillText(String(summary.score), sizePx - pad, footerY + sizePx * 0.036);

    ctx.fillStyle = '#68717d';
    ctx.font = `700 ${Math.round(sizePx * 0.02)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.fillText(
      t('posterStats', { beacons: summary.beacons, grazes: summary.grazes }),
      sizePx - pad,
      footerY + sizePx * 0.068
    );
    ctx.textAlign = 'left';
  }

  renderEchoMapPreview(previewCanvas, summary) {
    if (!previewCanvas || !summary) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = Math.round(320 * dpr);
    this.drawEchoMapArtwork(previewCanvas, summary, size);
  }

  generateEchoMapBlob(summary) {
    return new Promise((resolve) => {
      const offscreen = document.createElement('canvas');
      this.drawEchoMapArtwork(offscreen, summary, 1080);
      offscreen.toBlob((blob) => resolve(blob), 'image/png');
    });
  }
}
