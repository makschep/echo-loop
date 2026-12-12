import { CONFIG, PALETTE, getSkinById } from './config.js';

export function drawTactileSphere(ctx, x, y, r, material, alpha = 1) {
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

  // 4. Направленный контровой свет (rim light) по кромке
  const rimGrad = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
  rimGrad.addColorStop(0, 'rgba(255, 255, 255, 0.05)');
  rimGrad.addColorStop(0.52, 'rgba(255, 255, 255, 0.12)');
  rimGrad.addColorStop(1, material.rim);

  ctx.strokeStyle = rimGrad;
  ctx.lineWidth = Math.max(1.25, r * 0.11);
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

  drawArenaBackground(ctx, rect) {
    ctx.fillStyle = PALETTE.bgOuter;
    ctx.fillRect(0, 0, this.viewWidth, this.viewHeight);

    // Поверхность арены
    ctx.fillStyle = PALETTE.bgArena;
    this.roundRectPath(ctx, rect.left, rect.top, rect.width, rect.height, 18);
    ctx.fill();

    // Тонкая геометрическая рамка
    ctx.strokeStyle = PALETTE.arenaBorder;
    ctx.lineWidth = 1;
    this.roundRectPath(ctx, rect.left + 0.5, rect.top + 0.5, rect.width - 1, rect.height - 1, 18);
    ctx.stroke();

    // Центральное минималистичное перекрестие арены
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

    // Угловые тактильные метки внутри арены
    const m = 14;
    const len = 8;
    ctx.strokeStyle = PALETTE.arenaCorner;
    ctx.lineWidth = 1;
    ctx.beginPath();
    // Верх-лево
    ctx.moveTo(rect.left + m, rect.top + m + len);
    ctx.lineTo(rect.left + m, rect.top + m);
    ctx.lineTo(rect.left + m + len, rect.top + m);
    // Верх-право
    ctx.moveTo(rect.left + rect.width - m - len, rect.top + m);
    ctx.lineTo(rect.left + rect.width - m, rect.top + m);
    ctx.lineTo(rect.left + rect.width - m, rect.top + m + len);
    // Низ-лево
    ctx.moveTo(rect.left + m, rect.top + rect.height - m - len);
    ctx.lineTo(rect.left + m, rect.top + rect.height - m);
    ctx.lineTo(rect.left + m + len, rect.top + rect.height - m);
    // Низ-право
    ctx.moveTo(rect.left + rect.width - m - len, rect.top + rect.height - m);
    ctx.lineTo(rect.left + rect.width - m, rect.top + rect.height - m);
    ctx.lineTo(rect.left + rect.width - m, rect.top + rect.height - m - len);
    ctx.stroke();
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

  render(world, skinId) {
    const ctx = this.ctx;
    const rect = this.arenaRect;
    this.drawArenaBackground(ctx, rect);

    if (!world) return;

    ctx.save();
    ctx.translate(rect.left, rect.top);

    // 1. Тонкие траектории активных клонов (10-14% прозрачности)
    for (let i = 0; i < world.echoes.length; i++) {
      const echo = world.echoes[i];
      const color = echo.isFast ? PALETTE.pathFast : PALETTE.pathNormal;
      this.drawPolyline(ctx, echo.points, color, 1.25);
    }

    // Текущая записываемая линия
    if (world.currentPath.length > 1) {
      this.drawPolyline(ctx, world.currentPath, PALETTE.pathCurrent, 1.0);
    }

    // 2. Короткие геометрические кольца отклика (Graze / Сбор / Очистка)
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
      ctx.arc(ring.x, ring.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 3. Маяк + дуга комбо-таймера
    if (world.beacon) {
      const b = world.beacon;
      const mat = b.isPurge ? PALETTE.beaconPurge : PALETTE.beaconNormal;
      const breath = 1 + Math.sin(b.pulse) * 0.045;

      // Внешний контур маяка
      ctx.strokeStyle = mat.ring;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 1.48 * breath, 0, Math.PI * 2);
      ctx.stroke();

      // Тонкая дуга прогресса комбо-таймера вокруг маяка
      if (world.comboTimer > 0) {
        const ratio = Math.max(0, Math.min(1, world.comboTimer / CONFIG.comboWindow));
        const startAngle = -Math.PI * 0.5;
        const endAngle = startAngle + Math.PI * 2 * ratio;

        ctx.strokeStyle = b.isPurge ? '#2ce5d8' : '#e7ebf0';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 1.85, startAngle, endAngle);
        ctx.stroke();
      }

      drawTactileSphere(ctx, b.x, b.y, b.r * breath, mat, 1);
    }

    // 4. Клоны (Эхо)
    for (let i = 0; i < world.echoes.length; i++) {
      const echo = world.echoes[i];
      const mat = echo.isFast ? PALETTE.echoFast : PALETTE.echoNormal;
      const isActivating = echo.activationTimer > 0;
      const alpha = isActivating ? 0.42 : 1;

      drawTactileSphere(ctx, echo.x, echo.y, echo.r, mat, alpha);

      // Сжимающееся тонкое кольцо-таймер в фазе активации (1.5 сек)
      if (isActivating) {
        const ratio = echo.activationTimer / CONFIG.echoActivationTime;
        const ringRadius = echo.r * (1.08 + ratio * 1.05);
        ctx.save();
        ctx.strokeStyle = echo.isFast ? 'rgba(255, 176, 58, 0.55)' : 'rgba(220, 228, 240, 0.48)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(echo.x, echo.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 5. Игрок
    const skin = getSkinById(skinId);
    drawTactileSphere(ctx, world.player.x, world.player.y, world.player.r, skin.material, 1);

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

    // Тёмно-графитовый постерный фон
    ctx.fillStyle = '#101317';
    ctx.fillRect(0, 0, sizePx, sizePx);

    // Зона карты траекторий
    const mapX = pad;
    const mapY = pad;
    ctx.fillStyle = '#151920';
    this.roundRectPath(ctx, mapX, mapY, mapBoxSize, mapH, sizePx * 0.028);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.lineWidth = Math.max(1, sizePx * 0.002);
    this.roundRectPath(ctx, mapX, mapY, mapBoxSize, mapH, sizePx * 0.028);
    ctx.stroke();

    // Масштабирование всех траекторий раунда с сохранением пропорций арены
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

    // Точки собранных маяков
    for (let i = 0; i < summary.beaconNodes.length; i++) {
      const node = summary.beaconNodes[i];
      const nx = offsetX + node.x * scale;
      const ny = offsetY + node.y * scale;
      ctx.fillStyle = node.isPurge ? 'rgba(44, 229, 216, 0.75)' : 'rgba(241, 243, 245, 0.45)';
      ctx.beginPath();
      ctx.arc(nx, ny, Math.max(2, sizePx * 0.0055), 0, Math.PI * 2);
      ctx.fill();
    }

    // Точка замыкания петли (финал раунда)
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

    // Подвал карточки с типографикой
    const footerY = mapY + mapH + sizePx * 0.058;
    const modeLabel =
      summary.mode === 'daily' ? `ВЫЗОВ ДНЯ • ${summary.dateStr}` : `КЛАССИКА • ${summary.dateStr}`;

    ctx.fillStyle = '#f1f3f5';
    ctx.font = `800 ${Math.round(sizePx * 0.04)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('ЭХО-ПЕТЛЯ', pad, footerY);

    ctx.fillStyle = '#8e96a3';
    ctx.font = `600 ${Math.round(sizePx * 0.023)}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
    ctx.fillText(modeLabel, pad, footerY + sizePx * 0.042);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#f1f3f5';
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
