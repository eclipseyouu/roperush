import { CONFIG } from "../config";
import type { PlayerBody } from "../physics/PlayerBody";

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

export class TensionSystem {
  current = 0;
  target = 0;
  private hadAttached = false;

  update(dt: number, player: PlayerBody): void {
    if (player.attached && player.anchor) {
      const isLocked = (player as any).isLocked;
      const dx = player.pos.x - player.anchor.x;
      const dy = player.pos.y - player.anchor.y;
      const dist = Math.max(1e-6, Math.hypot(dx, dy));
      if (isLocked) {
        // LOCKED_RIGID — натяжение строго 1.00
        this.target = 1;
        this.current = 1;
        this.hadAttached = true;
        return;
      }
      if (!this.hadAttached) this.current = 1;

      const nx = dx / dist;
      const ny = dy / dist;
      const stretch = dist / player.ropeLength;
      const radialOut = player.vel.x * nx + player.vel.y * ny;

      const tStretch = clamp01(
        (stretch - CONFIG.tension.stretchSlackStart) /
          (1 - CONFIG.tension.stretchSlackStart)
      );
      const tVel = clamp01(radialOut / CONFIG.tension.radialVelocityScale);
      this.target = Math.max(tStretch, tVel);
    } else {
      this.target = 0;
    }

    const rate =
      this.target > this.current
        ? CONFIG.tension.riseRate
        : CONFIG.tension.fallRate;
    this.current += (this.target - this.current) * (1 - Math.exp(-rate * dt));
    if (this.target === 0 && this.current < 0.005) this.current = 0;

    this.hadAttached = player.attached;
  }
}
