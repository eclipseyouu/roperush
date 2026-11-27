import { CONFIG } from "../config";

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export class CameraController {
  x = 0;
  y = 0;
  viewW: number = CONFIG.render.baseWidth;
  viewH: number = CONFIG.render.baseHeight;

  constructor(private levelW: number, private levelH: number, private groundBottom?: number) {}

  setViewport(w: number, h: number): void {
    this.viewW = w;
    this.viewH = h;
  }

  setLevelWidth(w: number): void {
    this.levelW = w;
  }

  snapTo(target: { pos: { x: number; y: number } }): void {
    this.x = target.pos.x;
    this.y = target.pos.y + CONFIG.camera.yOffset;
    this.clampToBounds();
  }

  update(dt: number, target: { pos: { x: number; y: number }; vel: { x: number; y: number } }): void {
    const c = CONFIG.camera;
    const look = clamp(target.vel.x * c.lookaheadFactor, -c.lookaheadMax, c.lookaheadMax);
    const tx = target.pos.x + look;
    const ty = target.pos.y + c.yOffset;

    const k = 1 - Math.exp(-c.smoothing * dt);
    this.x += (tx - this.x) * k;
    this.y += (ty - this.y) * k;

    this.clampToBounds();
  }

  private clampToBounds(): void {
    const hw = this.viewW / 2;
    const hh = this.viewH / 2;
    if (this.levelW > this.viewW) this.x = clamp(this.x, hw, this.levelW - hw);
    else this.x = this.levelW / 2;
    let yMax = this.levelH - hh;
    if (this.groundBottom !== undefined) {
      const floorMax = this.groundBottom - CONFIG.camera.groundMargin - hh;
      yMax = Math.min(yMax, floorMax);
    }
    yMax = Math.max(hh, yMax);
    if (this.levelH > this.viewH) this.y = clamp(this.y, hh, yMax);
    else this.y = this.levelH / 2;
  }
}
