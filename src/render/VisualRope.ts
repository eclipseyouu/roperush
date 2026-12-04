import { CONFIG } from "../config";
import type { Vec2 } from "../level/types";

export class VisualRope {
  private waveAmplitude = 0;
  private wavePhase = 0;
  private prevTension = 0;

  update(dt: number, tension: number): void {
    const v = CONFIG.visualRope;
    this.wavePhase += dt * 18;
    this.waveAmplitude *= Math.exp(-v.waveDecay * dt);
    const impulse = Math.abs(tension - this.prevTension) * v.waveImpulseScale;
    if (impulse > this.waveAmplitude) {
      this.waveAmplitude = Math.min(v.waveMaxAmplitude, impulse);
    }
    this.prevTension = tension;
  }

  draw(
    ctx: CanvasRenderingContext2D,
    anchor: Vec2,
    playerPos: Vec2,
    tension: number,
    length: number
  ): void {
    const v = CONFIG.visualRope;
    const sag = Math.min(v.maxSag, v.sagFactor * (1 - tension) * length);
    const midX = (anchor.x + playerPos.x) / 2;
    const midY = (anchor.y + playerPos.y) / 2 + sag;
    const cpx = midX;
    const cpy = midY;

    const dx = playerPos.x - anchor.x;
    const dy = playerPos.y - anchor.y;
    const len = Math.hypot(dx, dy);
    const steps = Math.max(4, Math.ceil(len / v.segmentStep));

    const thickness =
      Math.round(
        v.thicknessMin + (v.thicknessMax - v.thicknessMin) * tension
      );
    // Шахтная палитра — пеньковый канат в тон дерева шахты, натянутый светлеет
    const outline = "#111111";
    const wood = "#6e472e";
    const woodLight = "#8a5a3a";
    const woodShadow = "#4e3220";
    const tautHl = "#a66a40";
    // Цвет по натяжению: слабина — тёмный, натянут — светлый + лёгкое золото
    const isTaut = tension > 0.75;
    const baseFill = isTaut ? woodLight : wood;
    const hlFill = isTaut ? tautHl : woodLight;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const inv = 1 - t;
      const x = inv * inv * anchor.x + 2 * inv * t * cpx + t * t * playerPos.x;
      let y = inv * inv * anchor.y + 2 * inv * t * cpy + t * t * playerPos.y;
      if (this.waveAmplitude > 0.3) {
        y += Math.sin(this.wavePhase + t * 9) * this.waveAmplitude * t * (1 - t) * 4;
      }
      const rx = Math.round(x - thickness / 2);
      const ry = Math.round(y - thickness / 2);
      // Плетение — чередуем 2 оттенка каждые 2 сегмента (скрутка)
      const braidDark = (Math.floor(i / 2) % 2) === 0;
      const fill = braidDark ? baseFill : woodShadow;
      // 1) контур 1px #111 вокруг всего сегмента (объём как у платформ)
      ctx.fillStyle = outline;
      ctx.fillRect(rx - 1, ry - 1, thickness + 2, thickness + 2);
      // 2) тело каната
      ctx.fillStyle = fill;
      ctx.fillRect(rx, ry, thickness, thickness);
      // 3) блик сверху 1px — светлый штрих для объёма (только на толстой части)
      if (thickness >= 3) {
        ctx.fillStyle = hlFill;
        ctx.fillRect(rx, ry, thickness, 1);
      }
    }
  }
}
