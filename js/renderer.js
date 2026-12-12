import { CONFIG, PALETTE, getSkinById } from './config.js';

export function drawTactileSphere(ctx, x, y, r, material, alpha = 1, rimDirX = 0.707, rimDirY = 0.707) {
  if (alpha <= 0.01) return;
  ctx.save();
  if (alpha < 1) {
    ctx.globalAlpha = alpha;
  }

  // 1. Мягкая контактная тень со смещением вниз-вправо (без shadowBlur)
  const sx = x + r * 0.3;
  const sy = y + r * 0.36;
  const sr = r * 1.18;
  const shadowGrad = ctx.createRadialGradient(sx, sy, r * 0.1, sx, sy, sr);
  shadowGrad.addColorStop(0, 'rgba(0, 0, 0, 0.44)');
  shadowGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.16)');
  shadowGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.arc(sx, sy, sr, 0, Math.PI * 2);
  ctx.fill();

  // 2. Объёмное тело сферы со смещённым радиальным градиентом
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

  // 3. Деликатный блик поверхности материала
  if (material.specular) {
    const hx = x - r * 0.34;
    const hy = y - r * 0.34;
    const specGrad = ctx.createRadialGradient(hx, hy, 0, hx, hy, r * 0.48);
    specGrad.addColorStop(0, material.specular);
    specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.fillStyle = specGrad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Направленный контровой свет (rim light)
  const len = Math.hypot(rimDirX, rimDirY) || 1;
  const dx = (rimDirX / len) * r;
  const dy = (rimDirY / len) * r;
  const rimGrad = ctx.createLinearGradient(x - dx, y - dy, x + dx, y + dy);
  rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.03)');
  rimGrad.addColorStop(0.48, 'rgba(255, 255, 255, 0.10)');
  rimGrad.addColorStop(1, material.rim);

  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = Math.max(1.25, r * 0.12);
  ctx.beginPath();
  ctx.arc(x, y, r - ctx.lineWidth * 0.5, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

export function renderSkinPreview(canvas, skinId) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  const cssW = canvas.clientWidth || Number(canvas.getAttribute('width')) || 44;
  const cssH = canvas.clientHeight || Number(canvas.getAttribute('height')) || 44;

  canvas.width = Math.round(cssW * dpr);
  canvas.height = Math.round(cssH * dpr);

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssW, cssH);

  const skin = getSkinById(skinId);
  const r = Math.min(cssW, cssH) * 0.35;
  drawTactileSphere(ctx, cssW * 0.48, cssH * 0.47, r, skin.material, 1);
}

export function renderGuideCardPreview(canvas, previewType, skinId = 'ceramic') {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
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
    ctx.moveTo(10, h - 12);
    ctx.quadraticCurveTo(w * 0.45, 10, w - 12, 16);
    ctx.stroke();

    drawTactileSphere(ctx, 22, 27, 9, PALETTE.echoNormal, 1, 0.8, -0.5);

    ctx.strokeStyle = 'rgba(231, 235, 240, 0.5)';
    ctx.setLineDash([2.5, 2.5]);
    ctx.beginPath();
    ctx.arc(w - 13, 16, 6.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (previewType === 'focus') {
    drawTactileSphere(ctx, cx, cy, 11, skin.material, 1);
    ctx.strokeStyle = 'rgba(44, 229, 216, 0.9)';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 18, -Math.PI * 0.5, Math.PI * 0.85);
    ctx.stroke();
  } else if (previewType === 'graze') {
    drawTactileSphere(ctx, cx - 8, cy + 4, 10, skin.material, 1);
    ctx.strokeStyle = 'rgba(235, 245, 255, 0.88)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx - 8, cy + 4, 13.5, 0, Math.PI * 2);
    ctx.stroke();
    drawTactileSphere(ctx, cx + 11, cy - 6, 8, PALETTE.echoNormal, 1, -0.7, 0.7);
  } else if (previewType === 'purge') {
    ctx.strokeStyle = PALETTE.beaconPurge.ring;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 17, 0, Math.PI * 2);
    ctx.stroke();
    drawTactileSphere(ctx, cx, cy, 11, PALETTE.beaconPurge, 1);
  } else if (previewType === 'fast') {
    ctx.fillStyle = PALETTE.echoFast.trail;
    ctx.beginPath();
    ctx.arc(cx - 14, cy + 7, 2.4, 0, Math.PI * 2);
    ctx.arc(cx - 9, cy + 4, 3.1, 0, Math.PI * 2);
    ctx.fill();
    drawTactileSphere(ctx, cx + 3, cy - 2, 10.5, PALETTE.echoFast, 1, 0.85, -0.45);
  } else if (previewType === 'needle') {
    drawTactileSphere(ctx, 13, cy, 7.5, PALETTE.echoSentry, 1, 1, 0);
    drawTactileSphere(ctx, w - 13, cy, 7.5, PALETTE.echoSentry, 1, -1, 0);
    drawTactileSphere(ctx, cx, cy, 9.5, skin.material, 1);
    ctx.strokeStyle = '#2ce5d8';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
  }
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.dpr = 1;
    this.viewWidth = 360;
    this.viewHeight = 640;

    this.arenaRect = {
      left: 14,
      top: 78,
      width: 332,
      height: 540
    };
  }

  resize() {
    this.dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.viewWidth = window.innerWidth;
    this.viewHeight = window.innerHeight;

    this.canvas.width = Math.round(this.viewWidth * this.dpr);
    this.canvas.height = Math.round(this.viewHeight * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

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

    return this.arenaRect;
  }

  drawArenaBackground(ctx, rect, isSlowMo = false) {
    ctx.fillStyle = PALETTE.bgOuter;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    ctx.fillStyle = PALETTE.bgArena;
    this.roundRectPath(ctx, rect.left, rect.top, rect.width, rect.height, 18);
    ctx.fill();

    ctx.strokeStyle = isSlowMo ? 'rgba(44, 229, 216, 0.18)' : PALETTE.arenaBorder;
    ctx.lineWidth = 1;
    this.roundRectPath(ctx, rect.left + 0.5, rect.top + 0.5, rect.width - 1, rect.height - 1, 18);
    ctx.stroke();

    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    ctx.strokeStyle = PALETTE.arenaGrid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy);
    ctx.lineTo(cx + 14, cy);
    ctx.moveTo(cx, cy - 14);
    ctx.lineTo(cx, cy + 14);
    ctx.stroke();

    const m = 14;
    const len = isSlowMo ? 11 : 8;
    ctx.strokeStyle = isSlowMo ? PALETTE.arenaCornerSlowMo : PALETTE.arenaCorner;
    ctx.lineWidth = isSlowMo ? 1.35 : 1;
    ctx.beginPath();
    ctx.moveTo(rect.left + m, rect.top + m + len);
    ctx.lineTo(rect.left + m, rect.top + m);
    ctx.lineTo(rect.left + m + len, rect.top + m);

    ctx.moveTo(rect.left + rect.width - m - len, rect.top + m);
    ctx.lineTo(rect.left + rect.width - m, rect.top + m);
    ctx.lineTo(rect.left + rect.width - m, rect.top + m + len);

    ctx.moveTo(rect.left + m, rect.top + rect.height - m - len);
    ctx.lineTo(rect.left + m, rect.top + rect.height - m);
    ctx.lineTo(rect.left + m + len, rect.top + rect.height - m);

    ctx.moveTo(rect.left + rect.width - m - len, rect.top + rect.height - m);
    ctx.lineTo(rect.left + rect.width - m, rect.top + rect.height - m);
    ctx.lineTo(rect.left + rect.width - m, rect.top + rect.height - m - len);
    ctx.stroke();
  }

  drawBreathingInnerFrame(ctx, world) {
    if (world.shrinkRatio <= 0.004) return;
    const b = world.getActiveBounds();

    ctx.save();
    // Затемнение неактивных полей за сжатой рамкой
    ctx.fillStyle = 'rgba(8, 10, 13, 0.45)';
    ctx.beginPath();
    ctx.rect(0, 0, world.width, world.height);
    this.subRoundRect(ctx, b.minX, b.minY, b.width, b.height, 14);
    ctx.fill('evenodd');

    // Чёткая активная внутренняя граница
    ctx.strokeStyle = 'rgba(255, 176, 58, 0.34)';
    ctx.lineWidth = 1.2;
    this.roundRectPath(ctx, b.minX, b.minY, b.width, b.height, 14);
    ctx.stroke();
    ctx.restore();
  }

  subRoundRect(ctx, x, y, w, h, radius) {
    const r = Math.min(radius, w * 0.5, h * 0.5);
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  drawPillar(ctx, p) {
    ctx.save();
    const sx = p.x + p.r * 0.22;
    const sy = p.y + p.r * 0.26;
    const sr = p.r * 1.16;
    const sh = ctx.createRadialGradient(sx, sy, p.r * 0.15, sx, sy, sr);
    sh.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
    sh.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = sh;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();

    const grad = ctx.createRadialGradient(
      p.x - p.r * 0.3,
      p.y - p.r * 0.3,
      p.r * 0.1,
      p.x,
      p.y,
      p.r
    );
    grad.addColorStop(0, PALETTE.pillar.top);
    grad.addColorStop(0.65, PALETTE.pillar.mid);
    grad.addColorStop(1, PALETTE.pillar.core);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.pillar.rim;
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r - 0.65, 0, Math.PI * 2);
    ctx.stroke();

    // Внутреннее геометрическое кольцо монолита
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * 0.58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  drawFloorGuidance(ctx, world) {
    if (!world.floorText && !world.floorSubText) return;
    if (world.floorTextAlpha <= 0.02) return;

    ctx.save();
    ctx.globalAlpha = world.floorTextAlpha;
    ctx.textAlign = 'center';
    const cx = world.width * 0.5;
    const baseY = 30;

    if (world.floorText) {
      ctx.fillStyle = world.mode === 'tutorial' ? 'rgba(44, 229, 216, 0.85)' : 'rgba(231, 235, 240, 0.38)';
      ctx.font = '700 10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(world.floorText, cx, baseY);
    }

    if (world.floorSubText) {
      ctx.fillStyle = world.mode === 'tutorial' ? 'rgba(241, 243, 245, 0.88)' : 'rgba(154, 162, 174, 0.48)';
      ctx.font = '500 11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText(world.floorSubText, cx, baseY + 16);
    }
    ctx.restore();
  }

  roundRectPath(ctx, x, y, w, h, radius) {
    const r = Math.min(radius, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  drawPolyline(ctx, points, strokeStyle, lineWidth = 1.2) {
    if (!points || points.length < 2) return;
    ctx.strokeStyle = strokeStyle;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (let i = 1; i < points.length; i++) {
      ctx.lineTo(points[i].x, points[i].y);
    }
    ctx.stroke();
  }

  drawNextBeaconGhost(ctx, ghost) {
    if (!ghost) return;
    ctx.save();

    const color = ghost.isPurge ? 'rgba(44, 229, 216, 0.34)' : 'rgba(231, 235, 240, 0.25)';

    if (ghost.isDrifting && ghost.orbitRadius > 0) {
      ctx.strokeStyle = 'rgba(231, 235, 240, 0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(ghost.anchorX, ghost.anchorY, ghost.orbitRadius, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, ghost.r * 0.85, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ghost.x, ghost.y, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  render(world, skinId) {
    const ctx = this.ctx;
    const springX = world ? world.arenaSpring.x : 0;
    const springY = world ? world.arenaSpring.y : 0;

    const shiftedRect = {
      left: this.arenaRect.left + springX,
      top: this.arenaRect.top + springY,
      width: this.arenaRect.width,
      height: this.arenaRect.height
    };

    this.drawArenaBackground(ctx, shiftedRect, Boolean(world && world.isSlowMo));

    if (!world) return;

    ctx.save();
    ctx.translate(shiftedRect.left, shiftedRect.top);

    // Сжимающаяся рамка (если активна)
    this.drawBreathingInnerFrame(ctx, world);

    // Напольная подсказка уровня / интерактивного обучения
    this.drawFloorGuidance(ctx, world);

    // Колонны-монолиты
    for (let i = 0; i < world.pillars.length; i++) {
      this.drawPillar(ctx, world.pillars[i]);
    }

    // 1. Траектории клонов
    for (let i = 0; i < world.echoes.length; i++) {
      const echo = world.echoes[i];
      const baseAlpha = echo.isSentry ? 0.14 : echo.isFast ? 0.13 : 0.11;
      const alpha = (baseAlpha * echo.lifeAlpha).toFixed(3);
      const rgb = echo.isSentry
        ? PALETTE.pathSentry
        : echo.isFast
        ? PALETTE.pathFast
        : PALETTE.pathNormal;
      this.drawPolyline(ctx, echo.points, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`, 1.2);
    }

    if (world.currentPath.length > 1) {
      this.drawPolyline(ctx, world.currentPath, PALETTE.pathCurrent, 1.0);
    }

    // 2. «Призрак следующего маяка»
    this.drawNextBeaconGhost(ctx, world.nextBeacon);

    // 3. Геометрические кольца отклика
    for (let i = 0; i < world.rings.length; i++) {
      const ring = world.rings[i];
      const t = Math.min(1, ring.elapsed / ring.duration);
      const ease = 1 - (1 - t) * (1 - t);
      const radius = ring.startR + (ring.endR - ring.startR) * ease;
      const alpha = (1 - t) * 0.65;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = ring.color;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, Math.max(0.5, radius), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Активные маяки (1 или 2 в режиме Двойного резонанса)
    for (let bIdx = 0; bIdx < world.beacons.length; bIdx++) {
      const b = world.beacons[bIdx];
      const mat = b.isPurge ? PALETTE.beaconPurge : PALETTE.beaconNormal;
      const breath = 1 + Math.sin(b.pulse) * 0.045;

      if (b.isDrifting && b.orbitRadius > 0) {
        ctx.strokeStyle = 'rgba(235, 241, 248, 0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(b.anchorX, b.anchorY, b.orbitRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.strokeStyle = mat.ring;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 1.48 * breath, 0, Math.PI * 2);
      ctx.stroke();

      if (world.comboTimer > 0) {
        const ratio = Math.max(0, Math.min(1, world.comboTimer / CONFIG.comboWindow));
        const startAngle = -Math.PI * 0.5;
        const endAngle = startAngle + Math.PI * 2 * ratio;

        ctx.strokeStyle = world.levelConfig?.chainReaction && ratio < 0.32
          ? '#ff6b6b'
          : b.isPurge
          ? '#2ce5d8'
          : '#e7ebf0';
        ctx.lineWidth = 1.65;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 1.85, startAngle, endAngle);
        ctx.stroke();
      }

      drawTactileSphere(ctx, b.x, b.y, b.r * breath, mat, 1);
    }

    // 5. Клоны и Часовые
    for (let i = 0; i < world.echoes.length; i++) {
      const echo = world.echoes[i];
      const mat = echo.isSentry
        ? PALETTE.echoSentry
        : echo.isFast
        ? PALETTE.echoFast
        : PALETTE.echoNormal;
      const isActivating = echo.activationTimer > 0;
      const baseAlpha = isActivating ? 0.42 : 1.0;
      const finalAlpha = baseAlpha * echo.lifeAlpha;

      if (!isActivating && echo.trailDots.length > 0 && finalAlpha > 0.15) {
        ctx.save();
        ctx.fillStyle = mat.trail;
        for (let d = 0; d < echo.trailDots.length; d++) {
          const dot = echo.trailDots[d];
          const dotRadius = Math.max(1.1, echo.r * (0.22 - d * 0.045));
          ctx.globalAlpha = finalAlpha * (0.58 - d * 0.16);
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, dotRadius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      drawTactileSphere(ctx, echo.x, echo.y, echo.r, mat, finalAlpha, echo.dirX, echo.dirY);

      if (isActivating) {
        const ratio = echo.activationTimer / (echo.activationMax || CONFIG.echoActivationTime);
        const ringRadius = echo.r * (1.08 + ratio * 1.05);
        ctx.save();
        ctx.globalAlpha = echo.lifeAlpha;
        ctx.strokeStyle = echo.isFast ? 'rgba(255, 176, 58, 0.55)' : 'rgba(220, 228, 240, 0.48)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(echo.x, echo.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 6. Игрок + Эхо-щит + дуга фокуса
    const skin = getSkinById(skinId);
    const invulnBlink =
      world.invulnTimer > 0 ? (Math.floor(world.invulnTimer * 18) % 2 === 0 ? 0.52 : 1.0) : 1.0;

    drawTactileSphere(
      ctx,
      world.player.x,
      world.player.y,
      world.player.r,
      skin.material,
      invulnBlink
    );

    if (world.invulnTimer > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(world.player.x, world.player.y, world.player.r * 1.32, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    if (world.hasShield) {
      ctx.save();
      ctx.strokeStyle = 'rgba(235, 245, 255, 0.85)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(world.player.x, world.player.y, world.player.r * 1.34, 0, Math.PI * 2);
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
          ? 'rgba(44, 229, 216, 0.85)'
          : 'rgba(231, 235, 240, 0.28)';
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(world.player.x, world.player.y, world.player.r * 1.62, startA, endA);
        ctx.stroke();
        ctx.restore();
      }
    }

    ctx.restore();
  }

  drawEchoMapArtwork(canvas, summary, sizePx) {
    const ctx = canvas.getContext('2d');
    canvas.width = sizePx;
    canvas.height = sizePx;

    const pad = sizePx * 0.075;
    const footerH = sizePx * 0.17;
    const mapBoxSize = sizePx - pad * 2;
    const mapH = sizePx - pad * 2 - footerH;

    ctx.fillStyle = '#101317';
    ctx.fillRect(0, 0, sizePx, sizePx);

    const mapX = pad;
    const mapY = pad;
    ctx.fillStyle = '#151920';
    this.roundRectPath(ctx, mapX, mapY, mapBoxSize, mapH, sizePx * 0.028);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = Math.max(1, sizePx * 0.002);
    this.roundRectPath(ctx, mapX, mapY, mapBoxSize, mapH, sizePx * 0.028);
    ctx.stroke();

    const innerPad = mapBoxSize * 0.07;
    const availW = mapBoxSize - innerPad * 2;
    const availH = mapH - innerPad * 2;
    const srcW = Math.max(1, summary.arenaWidth);
    const srcH = Math.max(1, summary.arenaHeight);
    const scale = Math.min(availW / srcW, availH / srcH);
    const offsetX = mapX + (mapBoxSize - srcW * scale) * 0.5;
    const offsetY = mapY + (mapH - srcH * scale) * 0.5;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const totalPaths = summary.paths.length;
    for (let i = 0; i < totalPaths; i++) {
      const pathObj = summary.paths[i];
      const pts = pathObj.points;
      if (!pts || pts.length < 2) continue;

      const weight = 0.16 + (i / Math.max(1, totalPaths)) * 0.24;
      ctx.strokeStyle = pathObj.isFast
        ? `rgba(255, 176, 58, ${weight.toFixed(3)})`
        : `rgba(230, 236, 245, ${weight.toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, sizePx * 0.0026);

      ctx.beginPath();
      ctx.moveTo(offsetX + pts[0].x * scale, offsetY + pts[0].y * scale);
      for (let j = 1; j < pts.length; j++) {
        ctx.lineTo(offsetX + pts[j].x * scale, offsetY + pts[j].y * scale);
      }
      ctx.stroke();
    }

    for (let i = 0; i < summary.beaconNodes.length; i++) {
      const node = summary.beaconNodes[i];
      const nx = offsetX + node.x * scale;
      const ny = offsetY + node.y * scale;
      ctx.fillStyle = node.isPurge ? 'rgba(44, 229, 216, 0.75)' : 'rgba(241, 243, 245, 0.45)';
      ctx.beginPath();
      ctx.arc(nx, ny, Math.max(2, sizePx * 0.0055), 0, Math.PI * 2);
      ctx.fill();
    }

    if (summary.crashPoint) {
      const cx = offsetX + summary.crashPoint.x * scale;
      const cy = offsetY + summary.crashPoint.y * scale;
      const rDot = Math.max(3.5, sizePx * 0.009);

      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = Math.max(1.4, sizePx * 0.003);
      ctx.beginPath();
      ctx.arc(cx, cy, rDot * 1.8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#ff6b6b';
      ctx.beginPath();
      ctx.arc(cx, cy, rDot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const footerY = mapY + mapH + sizePx * 0.058;
    let modeLabel = `КЛАССИКА • ${summary.dateStr}`;
    if (summary.mode === 'daily') {
      modeLabel = `ВЫЗОВ ДНЯ • ${summary.dateStr}`;
    } else if (summary.mode === 'level') {
      const starStr = summary.won ? ` • ${'★'.repeat(summary.stars)}` : '';
      modeLabel = `УРОВЕНЬ ${summary.levelId}: ${(summary.levelName || '').toUpperCase()}${starStr}`;
    }

    ctx.fillStyle = '#f1f3f5';
    ctx.font = `800 ${Math.round(sizePx * 0.04)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('ЭХО-ПЕТЛЯ', pad, footerY);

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
      `МАЯКИ ${summary.beacons}  •  GRAZE ${summary.grazes}`,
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
