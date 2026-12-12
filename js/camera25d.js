import { CONFIG } from './config.js';

export class Camera25D {
  constructor() {
    this.enabled = true;
    this.blend = 1.0;

    this.pitch = CONFIG.camPitchRad;
    this.roll = 0;
    this.dynPitch = 0;
    this.dynRoll = 0;

    this.sinPitch = Math.sin(this.pitch);
    this.cosPitch = Math.cos(this.pitch);
    this.sinRoll = 0;
    this.cosRoll = 1;

    this.boardW = 332;
    this.boardH = 540;
    this.screenCx = 180;
    this.screenCy = 348;
    this.focal = CONFIG.camFocalLength;
    this.fitScale = CONFIG.camFitScale25D;
  }

  setEnabled(flag, instant = false) {
    this.enabled = Boolean(flag);
    if (instant) {
      this.blend = this.enabled ? 1.0 : 0.0;
    }
  }

  configureViewport(arenaRect, boardW, boardH) {
    this.boardW = Math.max(1, boardW);
    this.boardH = Math.max(1, boardH);
    this.screenCx = arenaRect.left + arenaRect.width * 0.5;
    this.screenCy = arenaRect.top + arenaRect.height * 0.5 + 5 * this.blend;
    this.focal = Math.max(820, Math.min(1350, Math.max(boardW, boardH) * 1.95));
  }

  update(dt, arenaRect, world) {
    const targetBlend = this.enabled ? 1.0 : 0.0;
    const bLerp = 1 - Math.exp(-CONFIG.camTransitionSpeed * dt);
    this.blend += (targetBlend - this.blend) * bLerp;
    if (Math.abs(targetBlend - this.blend) < 0.0005) {
      this.blend = targetBlend;
    }

    const w = world ? world.width : arenaRect.width;
    const h = world ? world.height : arenaRect.height;

    let normX = 0;
    let normY = 0;
    if (world && world.player) {
      normX = world.player.x / Math.max(1, w) - 0.5;
      normY = world.player.y / Math.max(1, h) - 0.5;
    }

    const slowBoost = world && world.isSlowMo ? 1.12 : 1.0;
    const targetDynPitch = -normY * CONFIG.camDynamicPitchMax * slowBoost;
    const targetDynRoll = -normX * CONFIG.camDynamicRollMax * slowBoost;

    const tiltLerp = 1 - Math.exp(-7.0 * dt);
    this.dynPitch += (targetDynPitch - this.dynPitch) * tiltLerp;
    this.dynRoll += (targetDynRoll - this.dynRoll) * tiltLerp;

    const springX = world ? world.arenaSpring.x : 0;
    const springY = world ? world.arenaSpring.y : 0;

    this.pitch = (CONFIG.camPitchRad + this.dynPitch) * this.blend;
    this.roll = (this.dynRoll + springX * 0.004) * this.blend;

    this.sinPitch = Math.sin(this.pitch);
    this.cosPitch = Math.cos(this.pitch);
    this.sinRoll = Math.sin(this.roll);
    this.cosRoll = Math.cos(this.roll);

    this.fitScale = 1.0 - (1.0 - CONFIG.camFitScale25D) * this.blend;
    this.boardW = Math.max(1, w);
    this.boardH = Math.max(1, h);
    this.screenCx = arenaRect.left + arenaRect.width * 0.5 + springX;
    this.screenCy = arenaRect.top + arenaRect.height * 0.5 + springY + 5 * this.blend;
    this.focal = Math.max(840, Math.min(1380, Math.max(w, h) * 1.92));
  }

  project(x, y, z = 0, out = null) {
    const u = x - this.boardW * 0.5;
    const v = y - this.boardH * 0.5;
    const z0 = -z;

    const yc1 = v * this.cosPitch + z0 * this.sinPitch;
    const zc1 = -v * this.sinPitch + z0 * this.cosPitch;

    const xc2 = u * this.cosRoll + zc1 * this.sinRoll;
    const zc2 = -u * this.sinRoll + zc1 * this.cosRoll;

    const denom = Math.max(140, this.focal + zc2);
    const scale = (this.focal / denom) * this.fitScale;

    if (out) {
      out.x = this.screenCx + xc2 * scale;
      out.y = this.screenCy + yc1 * scale;
      out.scale = scale;
      out.depth = zc2;
      return out;
    }

    return {
      x: this.screenCx + xc2 * scale,
      y: this.screenCy + yc1 * scale,
      scale,
      depth: zc2
    };
  }

  projectDepth(x, y, z = 0) {
    const u = x - this.boardW * 0.5;
    const v = y - this.boardH * 0.5;
    const z0 = -z;
    const zc1 = -v * this.sinPitch + z0 * this.cosPitch;
    return -u * this.sinRoll + zc1 * this.cosRoll;
  }

  projectVector(nx, ny, nz = 0) {
    const z0 = -nz;
    const yc1 = ny * this.cosPitch + z0 * this.sinPitch;
    const zc1 = -ny * this.sinPitch + z0 * this.cosPitch;
    const xc2 = nx * this.cosRoll + zc1 * this.sinRoll;
    const zc2 = -nx * this.sinRoll + zc1 * this.cosRoll;
    return { x: xc2, y: yc1, z: zc2 };
  }

  getFloorEllipseAspect() {
    return Math.max(0.72, this.cosPitch);
  }

  getInputYCompensation() {
    return 1.0 / Math.max(0.84, this.cosPitch);
  }
}
