import type { Rect } from "../level/types";
import { CONFIG } from "../config";

interface CollidableBody {
  pos: { x: number; y: number };
  vel: { x: number; y: number };
  halfW: number;
  halfH: number;
}

function overlaps(body: CollidableBody, s: Rect): boolean {
  return (
    body.pos.x + body.halfW > s.x &&
    body.pos.x - body.halfW < s.x + s.w &&
    body.pos.y + body.halfH > s.y &&
    body.pos.y - body.halfH < s.y + s.h
  );
}

function bounce(v: number, restitution: number): number {
  return Math.abs(v) < 20 ? 0 : -v * restitution;
}

export interface CollisionResult {
  grounded: boolean;
  sideHit: boolean;
  headHit: boolean;
  groundKind: "ground" | "platform" | "ramp" | "cracked" | "wall" | "moving" | null;
}

export function moveAndCollide(
  body: CollidableBody & { attached?: boolean },
  dx: number,
  dy: number,
  solids: Rect[]
): CollisionResult {
  let grounded = false;
  let sideHit = false;
  let headHit = false;
  let groundKind: "ground" | "platform" | "ramp" | "cracked" | "wall" | "moving" | null = null;
  const isAttached = !!(body as any).attached;

  body.pos.x += dx;
  for (const s of solids) {
    if (s.kind === "ramp") continue;
    if (overlaps(body, s)) {
      if (dx > 0) body.pos.x = s.x - body.halfW;
      else if (dx < 0) body.pos.x = s.x + s.w + body.halfW;
      else {
        // dx==0 but overlap from rope pull — push by minimal X
        const mid = s.x + s.w / 2;
        if (body.pos.x < mid) body.pos.x = s.x - body.halfW;
        else body.pos.x = s.x + s.w + body.halfW;
      }
      if (isAttached) {
        // Vector2.Slide(vel, normal) — убираем нормальную компоненту
        const nx = dx > 0 ? -1 : dx < 0 ? 1 : body.pos.x < s.x + s.w / 2 ? -1 : 1;
        const ny = 0;
        const dot = body.vel.x * nx + body.vel.y * ny;
        if (dot < 0) {
          body.vel.x -= dot * nx;
          body.vel.y -= dot * ny;
        }
      } else {
        body.vel.x = bounce(body.vel.x, CONFIG.physics.restitution);
      }
      sideHit = true;
    }
  }
  body.pos.y += dy;
  for (const s of solids) {
    if (s.kind === "ramp") {
      if (dy > 0 && overlaps(body, s)) {
        body.pos.y = s.y - body.halfH;
        grounded = true;
        groundKind = "ramp";
        if (isAttached) {
          const nx = 0;
          const ny = -1;
          const dot = body.vel.x * nx + body.vel.y * ny;
          if (dot < 0) {
            body.vel.x -= dot * nx;
            body.vel.y -= dot * ny;
          }
        } else {
          body.vel.y = bounce(body.vel.y, CONFIG.physics.restitutionTop);
        }
      }
      continue;
    }
    if (overlaps(body, s)) {
      if (dy > 0) {
        body.pos.y = s.y - body.halfH;
        grounded = true;
        if (s.kind === "platform" || s.kind === "cracked" || (s as any).kind === "moving") groundKind = s.kind === "cracked" ? "cracked" : s.kind === "moving" ? "moving" : "platform";
        else if (s.kind === "wall") groundKind = "wall";
        else groundKind = "ground";
        if (isAttached) {
          const nx = 0;
          const ny = -1;
          const dot = body.vel.x * nx + body.vel.y * ny;
          if (dot < 0) {
            body.vel.x -= dot * nx;
            body.vel.y -= dot * ny;
          }
        } else {
          if (groundKind === "ground") {
            body.vel.y = 0;
          } else {
            body.vel.y = bounce(body.vel.y, CONFIG.physics.restitutionTop);
          }
        }
      } else if (dy < 0) {
        body.pos.y = s.y + s.h + body.halfH;
        if (isAttached) {
          const nx = 0;
          const ny = 1;
          const dot = body.vel.x * nx + body.vel.y * ny;
          if (dot < 0) {
            body.vel.x -= dot * nx;
            body.vel.y -= dot * ny;
          }
        } else {
          body.vel.y = bounce(body.vel.y, CONFIG.physics.restitution);
        }
        headHit = true;
      }
    }
  }

  return { grounded, sideHit, headHit, groundKind };
}

export function depenetrate(body: CollidableBody & { attached?: boolean }, solids: Rect[]): boolean {
  let hit = false;
  const isAttached = !!(body as any).attached;
  for (const s of solids) {
    if (!overlaps(body, s)) continue;
    if (s.kind === "ramp") {
      body.pos.y = s.y - body.halfH;
      if (isAttached) {
        const nx = 0;
        const ny = -1;
        const dot = body.vel.x * nx + body.vel.y * ny;
        if (dot < 0) {
          body.vel.x -= dot * nx;
          body.vel.y -= dot * ny;
        }
      } else if (body.vel.y > 0) body.vel.y = 0;
      hit = true;
      continue;
    }
    const pushLeft = body.pos.x + body.halfW - s.x;
    const pushRight = s.x + s.w - (body.pos.x - body.halfW);
    const pushUp = body.pos.y + body.halfH - s.y;
    const pushDown = s.y + s.h - (body.pos.y - body.halfH);
    const minX = Math.min(pushLeft, pushRight);
    const minY = Math.min(pushUp, pushDown);
    if (minX <= minY) {
      if (pushLeft < pushRight) {
        body.pos.x = s.x - body.halfW;
        if (isAttached) {
          const nx = -1;
          const ny = 0;
          const dot = body.vel.x * nx + body.vel.y * ny;
          if (dot < 0) {
            body.vel.x -= dot * nx;
            body.vel.y -= dot * ny;
          }
        } else if (body.vel.x > 0) body.vel.x = 0;
      } else {
        body.pos.x = s.x + s.w + body.halfW;
        if (isAttached) {
          const nx = 1;
          const ny = 0;
          const dot = body.vel.x * nx + body.vel.y * ny;
          if (dot < 0) {
            body.vel.x -= dot * nx;
            body.vel.y -= dot * ny;
          }
        } else if (body.vel.x < 0) body.vel.x = 0;
      }
    } else {
      if (pushUp < pushDown) {
        body.pos.y = s.y - body.halfH;
        if (isAttached) {
          const nx = 0;
          const ny = -1;
          const dot = body.vel.x * nx + body.vel.y * ny;
          if (dot < 0) {
            body.vel.x -= dot * nx;
            body.vel.y -= dot * ny;
          }
        } else if (body.vel.y > 0) body.vel.y = 0;
        hit = true;
      } else {
        body.pos.y = s.y + s.h + body.halfH;
        if (isAttached) {
          const nx = 0;
          const ny = 1;
          const dot = body.vel.x * nx + body.vel.y * ny;
          if (dot < 0) {
            body.vel.x -= dot * nx;
            body.vel.y -= dot * ny;
          }
        } else if (body.vel.y < 0) body.vel.y = 0;
      }
    }
    hit = true;
  }
  return hit;
}
