import type { Vec2 } from "../level/types";
import type { PlayerBody } from "../physics/PlayerBody";
import { CONFIG } from "../config";

export function solveRopeConstraint(
  player: PlayerBody,
  anchor: Vec2,
  length: number,
  stiffness: number,
  iterations: number
): boolean {
  let violated = false;
  for (let i = 0; i < iterations; i++) {
    const dx = player.pos.x - anchor.x;
    const dy = player.pos.y - anchor.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 1e-6) break;
    if (dist <= length) break;
    const err = dist - length;
    if (Math.abs(err) < 0.03) break;
    violated = true;

    const nx = dx / dist;
    const ny = dy / dist;
    // Hard constraint — запрещаем отдаляться дальше maxRopeLength
    player.pos.x -= nx * err * stiffness;
    player.pos.y -= ny * err * stiffness;

    // В момент натяжения проецируем скорость на касательную с сохранением модуля
    const speed = Math.hypot(player.vel.x, player.vel.y);
    if (speed > 1e-6) {
      let tx = -ny;
      let ty = nx;
      const vt = player.vel.x * tx + player.vel.y * ty;
      if (vt < 0) {
        tx = -tx;
        ty = -ty;
      }
      // Плавный разгон по дуге без потери энергии
      player.vel.x = tx * speed;
      player.vel.y = ty * speed;
    }

    // Ограничение угловой скорости — мягкий срез пропеллера (окно буста: повышенные лимиты)
    const tx2 = -ny;
    const ty2 = nx;
    const vt2 = player.vel.x * tx2 + player.vel.y * ty2;
    const angVel = vt2 / Math.max(1, length);
    const isBoostedWindow = (player as any).boosted || (player as any).highSpeedNoDamp > 0;
    const maxAV = isBoostedWindow
      ? ((CONFIG.rope as any).boostedMaxAngularVelocity ?? 11)
      : ((CONFIG.rope as any).maxAngularVelocity ?? 6.5);
    if (Math.abs(angVel) > maxAV) {
      const clampedVt = Math.sign(vt2) * maxAV * length;
      const radial = player.vel.x * nx + player.vel.y * ny;
      player.vel.x = tx2 * clampedVt + nx * radial;
      player.vel.y = ty2 * clampedVt + ny * radial;
    }

    // Ограничение центробежной — не набирать сверхзвук за пол-оборота (окно буста: повышенный потолок)
    const speed2 = Math.hypot(player.vel.x, player.vel.y);
    const maxCent = isBoostedWindow
      ? ((CONFIG.rope as any).boostedMaxCentrifugalSpeed ?? 1050)
      : ((CONFIG.rope as any).maxCentrifugalSpeed ?? 750);
    if (speed2 > maxCent) {
      const s = maxCent / speed2;
      player.vel.x *= s;
      player.vel.y *= s;
    }
  }
  return violated;
}
