import { CONFIG } from './config.js';

export class InputController {
  constructor(canvas, onFirstMove = null) {
    this.canvas = canvas;
    this.onFirstMove = onFirstMove;

    this.activePointerId = null;
    this.isTouching = false;
    this.lastPointer = { x: 0, y: 0 };
    this.target = { x: 0, y: 0 };
    this.enabled = false;
    this.hasMovedInRound = false;
    this.totalDragDistance = 0;
    this.yPerspectiveCompensation = 1.04;

    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);

    this.bindEvents();
  }

  bindEvents() {
    this.canvas.addEventListener('pointerdown', this.handlePointerDown, { passive: false });
    this.canvas.addEventListener('pointermove', this.handlePointerMove, { passive: false });
    this.canvas.addEventListener('pointerup', this.handlePointerUp, { passive: false });
    this.canvas.addEventListener('pointercancel', this.handlePointerUp, { passive: false });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (!this.enabled) {
      this.activePointerId = null;
      this.isTouching = false;
    }
  }

  setPerspectiveCompensation(factor) {
    this.yPerspectiveCompensation = Math.max(1.0, Math.min(1.18, Number(factor) || 1.0));
  }

  reset(x, y) {
    this.target.x = x;
    this.target.y = y;
    this.activePointerId = null;
    this.isTouching = false;
    this.hasMovedInRound = false;
    this.totalDragDistance = 0;
  }

  shiftTargetProportionally(scaleX, scaleY) {
    this.target.x *= scaleX;
    this.target.y *= scaleY;
  }

  isReGripping() {
    return this.enabled && this.hasMovedInRound && !this.isTouching;
  }

  handlePointerDown(e) {
    if (!this.enabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    if (this.activePointerId === null) {
      this.activePointerId = e.pointerId;
      this.isTouching = true;
      this.lastPointer.x = e.clientX;
      this.lastPointer.y = e.clientY;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch (_) {}
    }
  }

  handlePointerMove(e) {
    if (!this.enabled || e.pointerId !== this.activePointerId) return;
    e.preventDefault();

    const dx = (e.clientX - this.lastPointer.x) * CONFIG.inputSensitivity;
    const dy = (e.clientY - this.lastPointer.y) * CONFIG.inputSensitivity * this.yPerspectiveCompensation;

    this.lastPointer.x = e.clientX;
    this.lastPointer.y = e.clientY;

    this.target.x += dx;
    this.target.y += dy;
    this.totalDragDistance += Math.hypot(dx, dy);

    if (!this.hasMovedInRound && dx * dx + dy * dy > 4) {
      this.hasMovedInRound = true;
      if (typeof this.onFirstMove === 'function') {
        this.onFirstMove();
      }
    }
  }

  handlePointerUp(e) {
    if (e.pointerId !== this.activePointerId) return;
    try {
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
    } catch (_) {}
    this.activePointerId = null;
    this.isTouching = false;
  }

  update(dt, player, bounds, pillars = []) {
    const prevX = player.x;
    const prevY = player.y;

    const minX = bounds.minX + player.r;
    const maxX = Math.max(minX, bounds.maxX - player.r);
    const minY = bounds.minY + player.r;
    const maxY = Math.max(minY, bounds.maxY - player.r);

    this.target.x = Math.min(maxX, Math.max(minX, this.target.x));
    this.target.y = Math.min(maxY, Math.max(minY, this.target.y));

    const smoothFactor = 1 - Math.exp(-CONFIG.inputSmoothing * dt);
    player.x += (this.target.x - player.x) * smoothFactor;
    player.y += (this.target.y - player.y) * smoothFactor;

    // Скольжение по касательной вокруг 3D-колонн монолитов
    for (let i = 0; i < pillars.length; i++) {
      const p = pillars[i];
      const dx = player.x - p.x;
      const dy = player.y - p.y;
      const dist = Math.hypot(dx, dy);
      const minDist = player.r + p.r;
      if (dist < minDist) {
        const nx = dist > 1e-4 ? dx / dist : 0;
        const ny = dist > 1e-4 ? dy / dist : 1;
        player.x = p.x + nx * minDist;
        player.y = p.y + ny * minDist;
        const tdx = this.target.x - p.x;
        const tdy = this.target.y - p.y;
        if (Math.hypot(tdx, tdy) < minDist) {
          this.target.x = player.x;
          this.target.y = player.y;
        }
      }
    }

    player.x = Math.min(maxX, Math.max(minX, player.x));
    player.y = Math.min(maxY, Math.max(minY, player.y));

    player.dx = player.x - prevX;
    player.dy = player.y - prevY;
  }
}
