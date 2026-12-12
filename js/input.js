import { CONFIG } from './config.js';

const MOVE_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'
]);

const SLOW_KEYS = new Set(['Space', 'ShiftLeft', 'ShiftRight']);

export class InputController {
  constructor(canvas, onFirstMove = null, onShortcut = null) {
    this.canvas = canvas;
    this.onFirstMove = onFirstMove;
    this.onShortcut = onShortcut;

    this.activePointerId = null;
    this.isTouching = false;
    this.usedPointerInRound = false;
    this.lastPointer = { x: 0, y: 0 };
    this.target = { x: 0, y: 0 };
    this.enabled = false;
    this.hasMovedInRound = false;
    this.totalDragDistance = 0;
    this.yPerspectiveCompensation = 1.04;

    this.pressedKeys = new Set();

    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.clearKeys = this.clearKeys.bind(this);

    this.bindEvents();
  }

  bindEvents() {
    this.canvas.addEventListener('pointerdown', this.handlePointerDown, { passive: false });
    this.canvas.addEventListener('pointermove', this.handlePointerMove, { passive: false });
    this.canvas.addEventListener('pointerup', this.handlePointerUp, { passive: false });
    this.canvas.addEventListener('pointercancel', this.handlePointerUp, { passive: false });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    if (typeof window !== 'undefined') {
      window.addEventListener('keydown', this.handleKeyDown);
      window.addEventListener('keyup', this.handleKeyUp);
      window.addEventListener('blur', this.clearKeys);
    }
  }

  clearKeys() {
    this.pressedKeys.clear();
  }

  setEnabled(flag) {
    this.enabled = Boolean(flag);
    if (!this.enabled) {
      this.activePointerId = null;
      this.isTouching = false;
      this.pressedKeys.clear();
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
    this.usedPointerInRound = false;
    this.hasMovedInRound = false;
    this.totalDragDistance = 0;
    this.pressedKeys.clear();
  }

  shiftTargetProportionally(scaleX, scaleY) {
    this.target.x *= scaleX;
    this.target.y *= scaleY;
  }

  applyExternalOffset(dx, dy) {
    this.target.x += dx;
    this.target.y += dy;
  }

  teleportTo(x, y) {
    this.target.x = x;
    this.target.y = y;
  }

  isSlowKeyHeld() {
    for (const k of SLOW_KEYS) {
      if (this.pressedKeys.has(k)) return true;
    }
    return false;
  }

  isMoveKeyHeld() {
    for (const k of MOVE_KEYS) {
      if (this.pressedKeys.has(k)) return true;
    }
    return false;
  }

  isReGripping() {
    if (!this.enabled || !this.hasMovedInRound) return false;
    if (this.isSlowKeyHeld()) return true;
    if (this.usedPointerInRound && !this.isTouching && !this.isMoveKeyHeld()) {
      return true;
    }
    return false;
  }

  handleKeyDown(e) {
    const code = e.code;

    if (!e.repeat && typeof this.onShortcut === 'function') {
      if (code === 'Escape' || code === 'KeyP') {
        e.preventDefault();
        this.onShortcut('pause');
        return;
      }
      if (code === 'KeyR') {
        this.onShortcut('restart');
      } else if (code === 'Enter') {
        this.onShortcut('enter');
      }
    }

    if (!this.enabled) return;

    if (MOVE_KEYS.has(code) || SLOW_KEYS.has(code)) {
      e.preventDefault();
      this.pressedKeys.add(code);
    }
  }

  handleKeyUp(e) {
    this.pressedKeys.delete(e.code);
  }

  handlePointerDown(e) {
    if (!this.enabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();

    if (this.activePointerId === null) {
      this.activePointerId = e.pointerId;
      this.isTouching = true;
      this.usedPointerInRound = true;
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
    const dy =
      (e.clientY - this.lastPointer.y) *
      CONFIG.inputSensitivity *
      this.yPerspectiveCompensation;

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

  applyKeyboardVelocity(dt) {
    if (!this.enabled || this.pressedKeys.size === 0) return;

    let kx = 0;
    let ky = 0;
    if (this.pressedKeys.has('KeyA') || this.pressedKeys.has('ArrowLeft')) kx -= 1;
    if (this.pressedKeys.has('KeyD') || this.pressedKeys.has('ArrowRight')) kx += 1;
    if (this.pressedKeys.has('KeyW') || this.pressedKeys.has('ArrowUp')) ky -= 1;
    if (this.pressedKeys.has('KeyS') || this.pressedKeys.has('ArrowDown')) ky += 1;

    if (kx === 0 && ky === 0) return;

    const len = Math.hypot(kx, ky);
    const speed = CONFIG.keyboardSpeedPx * dt;
    const vx = (kx / len) * speed;
    const vy = (ky / len) * speed;

    this.target.x += vx;
    this.target.y += vy;
    this.totalDragDistance += Math.hypot(vx, vy);

    if (!this.hasMovedInRound) {
      this.hasMovedInRound = true;
      if (typeof this.onFirstMove === 'function') {
        this.onFirstMove();
      }
    }
  }

  update(dt, player, bounds, pillars = []) {
    this.applyKeyboardVelocity(dt);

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
