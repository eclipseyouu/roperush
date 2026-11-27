import { CONFIG } from "../config";
import type { LevelData } from "../level/types";
import type { PlayerBody } from "../physics/PlayerBody";

export class FireWallSystem {
  x = 0;
  active = false;
  private speed = 0;
  private graceTimer = 0;
  private runStartX = 0;

  reset(spawnX: number): void {
    this.x = spawnX - CONFIG.firewall.startGap;
    this.speed = 0;
    this.graceTimer = 0;
    this.active = false;
    this.runStartX = spawnX;
  }

  update(dt: number, hasHooked: boolean, maxX: number, level: LevelData): void {
    const f = CONFIG.firewall;
    if (!this.active) {
      this.graceTimer += dt;
      if (this.graceTimer < f.graceTime && !hasHooked) return;
      this.active = true;
    }

    const gap = maxX - this.x;
    const meters = Math.max(0, (maxX - this.runStartX) / CONFIG.gameplay.pxPerMeter);
    let target = f.baseSpeed + f.speedPerMeter * meters;
    if (gap > f.maxGap) target += f.catchupExtra;
    else if (gap < f.minGap) target *= Math.max(0.35, gap / f.minGap);

    const k = 1 - Math.exp(-f.smoothing * dt);
    this.speed += (target - this.speed) * k;
    this.x += this.speed * dt;

    for (const a of level.anchors) {
      if (!a.dead && a.x < this.x + f.burnMargin) a.dead = true;
    }
  }

  applyPull(player: PlayerBody, dt: number): void {
    const f = CONFIG.firewall;
    const gap = player.pos.x - this.x;
    if (gap >= f.pullRadius) return;
    const t = 1 - Math.max(0, gap) / f.pullRadius;
    player.vel.x -= f.pullForce * t * t * dt;
  }
}
