import { CONFIG } from "../config";
import type { LevelData, RampSpec, Vec2 } from "../level/types";
import { moveAndCollide, depenetrate } from "./Collision";
import { solveRopeConstraint } from "../rope/RopeConstraint";

export interface ImpactEvent {
  nx: number;
  ny: number;
  speed: number;
}

export class PlayerBody {
  pos = { x: 0, y: 0 };
  vel = { x: 0, y: 0 };
  halfW = CONFIG.player.width / 2;
  halfH = CONFIG.player.height / 2;
  grounded = false;
  groundKind: "ground" | "platform" | "ramp" | "cracked" | "wall" | "moving" | null = null;
  boosted = false;
  railActive = false;
  attached = false;
  anchor: Vec2 | null = null;
  ropeLength = 0;
  lastImpact: ImpactEvent | null = null;
  private isRidingRamp = false;
  private rampSpeed = 0;
  private railS = 0;
  private railSpec: RampSpec | null = null;
  private isInTunnel = false;
  private tunnelEndX = 0;
  private tunnelFloorY = 0;
  private tunnelSpeedCur = 0;
  private tunnelTargetSpeed = 700;
  private blockedTime = 0;
  private wasTaut = false;
  private slackTime = 0;
  private isHard = false;
  private retractTarget = 0;
  private retractElapsed = 0;
  private retracting = false;
  public highSpeedNoDamp = 0;
  public attachHoldTime = 0;
  public lastAttachHoldTime: number | null = null;
  public darkZoneActive = false;
  private sideNudgeCooldown = 0;
  private sideStuckTime = 0;
  private sidePullActive = false;
  private sidePullTime = 0;
  private sidePullStartLen = 0;
  private sidePullTargetLen = 0;
  // Ledge Correction (Corner Nudge) state
  private ledgeNudging = false;
  private ledgeNudgeTime = 0;
  private ledgeNudgeDuration = 0;
  private ledgeFrom = { x: 0, y: 0 };
  private ledgeTo = { x: 0, y: 0 };
  private ledgeSavedVelX = 0;
  public get isLocked(): boolean {
    return this.isHard;
  }
  public get tunnelActive(): boolean {
    return this.isInTunnel;
  }
  public get tunnelEnd(): number {
    return this.tunnelEndX;
  }
  public get sideStuckDebug(): { time: number; active: boolean } {
    return { time: this.sideStuckTime, active: this.sidePullActive };
  }

  onAttach(anchor: Vec2, length: number): void {
    this.attached = true;
    this.anchor = { x: anchor.x, y: anchor.y };
    this.ropeLength = length;
    this.wasTaut = false;
    this.slackTime = 0;
    this.isHard = false;
    this.attachHoldTime = 0;
    // One-time soft retraction: 15-20% of initial, over ~0.25s, then fixed, speed preserved
    const factor = length > 80 ? 0.80 : CONFIG.rope.oneTimeRetractFactor;
    this.retractTarget = length * factor;
    this.retractElapsed = 0;
    this.retracting = true;
    this.ledgeNudging = false;
    this.ledgeNudgeTime = 0;
  }

  onDetach(): void {
    if (this.attached) {
      this.lastAttachHoldTime = this.attachHoldTime;
    }
    this.attached = false;
    this.anchor = null;
    this.wasTaut = false;
    this.slackTime = 0;
    this.isHard = false;
    this.retracting = false;
    this.ledgeNudging = false;
    this.ledgeNudgeTime = 0;
    this.isInTunnel = false;
    this.sideStuckTime = 0;
    this.sidePullActive = false;
    this.sidePullTime = 0;
  }

  setDarkZoneActive(active: boolean): void {
    this.darkZoneActive = active;
  }

  respawn(x: number, y: number): void {
    this.pos.x = x;
    this.pos.y = y;
    this.vel.x = 0;
    this.vel.y = 0;
    this.grounded = false;
    this.groundKind = null;
    this.boosted = false;
    this.attached = false;
    this.anchor = null;
    this.ropeLength = 0;
    this.lastImpact = null;
    this.isRidingRamp = false;
    this.isInTunnel = false;
    this.darkZoneActive = false;
    this.sideNudgeCooldown = 0;
    this.sideStuckTime = 0;
    this.sidePullActive = false;
    this.sidePullTime = 0;
    this.blockedTime = 0;
    this.wasTaut = false;
    this.slackTime = 0;
    this.isHard = false;
    this.retracting = false;
    this.ledgeNudging = false;
    this.ledgeNudgeTime = 0;
    this.attachHoldTime = 0;
    this.lastAttachHoldTime = null;
  }

  update(dt: number, level: LevelData): void {
    this.railActive = false;
    if (this.sideNudgeCooldown > 0) this.sideNudgeCooldown -= dt;
    // Tunnel rail: катится по полу тоннеля (узкий 44, yLerp 12), а не парит в центре
    if (this.isInTunnel) {
      this.railActive = true;
      // Если тёмная зона активна — принудительно замедляем до clampSpeed
      if (this.darkZoneActive && (CONFIG as any).tunnelDarkZone?.enabled) {
        const clamp = (CONFIG as any).tunnelDarkZone.clampSpeed;
        if (this.tunnelTargetSpeed !== clamp) this.tunnelTargetSpeed = clamp;
      }
      const target = this.tunnelTargetSpeed;
      const accel = (CONFIG.tunnel as any).accel ?? 950;
      if (this.tunnelSpeedCur < target) {
        this.tunnelSpeedCur = Math.min(target, this.tunnelSpeedCur + accel * dt);
      } else if (this.tunnelSpeedCur > target) {
        this.tunnelSpeedCur = Math.max(target, this.tunnelSpeedCur - accel * dt * 0.5);
      }
      this.pos.x += this.tunnelSpeedCur * dt;
      // Пол тоннеля — нижняя грань щели, а не центр (куб катится, не летит)
      const yTarget = this.tunnelFloorY;
      const yLerp = (CONFIG.tunnel as any).yLerp ?? 12;
      this.pos.y += (yTarget - this.pos.y) * (1 - Math.exp(-yLerp * dt));
      this.vel.x = this.tunnelSpeedCur;
      this.vel.y = (yTarget - this.pos.y) * yLerp * 0.35;
      if (Math.abs(this.vel.y) < 2) this.vel.y = 0;
      // В тоннеле — как на полу (grounded), чтобы катился, не парил
      this.grounded = true;
      this.groundKind = "platform";
      if (this.pos.x >= this.tunnelEndX) {
        this.isInTunnel = false;
        this.boosted = true;
        this.grounded = false;
        this.groundKind = null;
      }
      return;
    }
    // Tunnel suck: если почти попадает — засасывает в тоннель (0.20.16, AGENTS п.3)
    const tunnels = (level as any).tunnels as import("../level/types").Tunnel[] | undefined;
    if (tunnels && !this.isInTunnel) {
      const tCfg: any = CONFIG.tunnel as any;
      const suckRangeX = tCfg.suckRangeX ?? 72;
      const suckExtraY = tCfg.suckExtraY ?? 36;
      const suckPull = tCfg.suckPull ?? 14;
      const suckPosRate = tCfg.suckPosRate ?? 3.2;
      const funnelLen = tCfg.funnelLen ?? 48;
      const funnelH = tCfg.funnelH ?? 22;
      const gap = tCfg.gap ?? 44;
      for (const t of tunnels) {
        if (t.h !== gap) continue; // только основные тоннели — магнит у входа
        const gapCenterY = t.y + t.h / 2;
        const magnetX0 = t.x - funnelLen - suckRangeX;
        const magnetX1 = t.x + 40;
        const magnetY0 = gapCenterY - (gap / 2 + funnelH + suckExtraY);
        const magnetY1 = gapCenterY + (gap / 2 + funnelH + suckExtraY);
        if (
          this.pos.x + this.halfW > magnetX0 &&
          this.pos.x - this.halfW < magnetX1 &&
          this.pos.y + this.halfH > magnetY0 &&
          this.pos.y - this.halfH < magnetY1
        ) {
          const distToEntrance = t.x - this.pos.x;
          if (distToEntrance > -40 && distToEntrance < suckRangeX + funnelLen + 20) {
            const targetY = t.y + t.h - this.halfH;
            const dy = targetY - this.pos.y;
            const horizFactor = Math.max(0, 1 - Math.max(0, distToEntrance) / (suckRangeX + funnelLen));
            const pull = 0.35 + 0.65 * horizFactor;
            this.vel.y += dy * suckPull * dt * pull;
            this.pos.y += dy * suckPosRate * dt * pull;
            if (distToEntrance > 0 && distToEntrance < 36 && Math.abs(dy) < 28) {
              this.vel.x += 260 * dt * (1 - Math.abs(dy) / 28);
            }
          }
        }
      }
    }
    // Tunnel entry: мягкий вход — не телепорт, плавная центровка + разгон (с expanded margin 12px для магнита)
    if (tunnels && !this.isInTunnel) {
      for (const t of tunnels) {
        const ex = 12;
        const ey = 12;
        if (
          this.pos.x + this.halfW > t.x - ex &&
          this.pos.x - this.halfW < t.x + t.w + ex &&
          this.pos.y + this.halfH > t.y - ey &&
          this.pos.y - this.halfH < t.y + t.h + ey
        ) {
          if (this.attached) this.onDetach();
          this.isInTunnel = true;
          this.tunnelEndX = t.x + t.w;
          // Пол — низ щели (gapBottom) минус halfH, чтобы катиться по полу
          const gap = (CONFIG as any).tunnel.gap ?? 44;
          this.tunnelFloorY = t.y + t.h / 2 + gap / 2 - this.halfH;
          const isDark = this.darkZoneActive && (CONFIG as any).tunnelDarkZone?.enabled;
          // Атмосферный режим: в тёмной зоне — медленный комфортный clamp, иначе буст 700
          this.tunnelTargetSpeed = isDark
            ? (CONFIG as any).tunnelDarkZone.clampSpeed
            : CONFIG.tunnel.boostSpeed;
          // Стартовая скорость — текущая, не ниже 220 чтобы не ползти, не выше цели
          const cur = Math.hypot(this.vel.x, this.vel.y);
          const entry = Math.max(this.vel.x, cur * 0.9, 220);
          if (isDark) {
            // В тёмной зоне гасим скорость до clamp, не ускоряем выше
            this.tunnelSpeedCur = Math.min(entry, this.tunnelTargetSpeed);
            // Если вошли быстрее clamp — плавно затормозим до clamp (не поднимаем target)
            if (this.tunnelSpeedCur > this.tunnelTargetSpeed) {
              this.tunnelSpeedCur = this.tunnelTargetSpeed;
            }
          } else {
            this.tunnelSpeedCur = Math.min(entry, this.tunnelTargetSpeed);
            if (this.vel.x > this.tunnelTargetSpeed) {
              this.tunnelTargetSpeed = this.vel.x;
              this.tunnelSpeedCur = this.vel.x;
            }
          }
          this.railActive = true;
          this.grounded = false;
          this.groundKind = null;
          return;
        }
      }
    }
    if (this.isRidingRamp && this.attached) {
      this.isRidingRamp = false;
    }
    if (this.isRidingRamp) {
      this.railActive = true;
      this.railS += this.rampSpeed * dt;
      const sp = this.railSpec!;
      if (this.railS >= sp.flatRun + sp.slopeLen) {
        this.isRidingRamp = false;
        this.boosted = true;
        this.pos.x = sp.endX;
        this.pos.y = sp.y0 - sp.rise - this.halfH;
        this.vel.x = sp.dirX * this.rampSpeed;
        this.vel.y = sp.dirY * this.rampSpeed;
        this.grounded = false;
        this.groundKind = null;
        return;
      }
      if (this.railS <= sp.flatRun) {
        this.pos.x = sp.x0 + this.railS;
        this.pos.y = sp.y0 - this.halfH;
        this.vel.x = this.rampSpeed;
        this.vel.y = 0;
      } else {
        const t = this.railS - sp.flatRun;
        this.pos.x = sp.x0 + sp.flatRun + sp.dirX * t;
        this.pos.y = sp.y0 + sp.dirY * t - this.halfH;
        this.vel.x = sp.dirX * this.rampSpeed;
        this.vel.y = sp.dirY * this.rampSpeed;
      }
      this.grounded = false;
      this.groundKind = null;
      return;
    }

    // Ledge Correction smooth nudge (0.05-0.1s) — position lerp, preserve horizontal inertia
    if (this.ledgeNudging) {
      this.ledgeNudgeTime += dt;
      const t = Math.min(1, this.ledgeNudgeTime / this.ledgeNudgeDuration);
      const eased = 1 - Math.pow(1 - t, 3);
      this.pos.x = this.ledgeFrom.x + (this.ledgeTo.x - this.ledgeFrom.x) * eased;
      this.pos.y = this.ledgeFrom.y + (this.ledgeTo.y - this.ledgeFrom.y) * eased;
      this.vel.x = this.ledgeSavedVelX;
      if (t >= 1) {
        this.ledgeNudging = false;
        this.grounded = true;
        this.groundKind = "platform";
        this.pos.x = this.ledgeTo.x;
        this.pos.y = this.ledgeTo.y;
        this.vel.y = Math.min(this.vel.y, 0);
      } else {
        this.grounded = false;
        this.groundKind = null;
        return;
      }
    }

    const m = CONFIG.motion;

    if (this.attached) {
      this.attachHoldTime += dt;
    }

    // Сброс коммита при касании земли — следующий зацеп снова полный
    if (!this.attached && this.grounded) {
      this.lastAttachHoldTime = null;
    }

    // Гравитация с бустом на дуге внизу + снижение в тёмной зоне тоннеля
    let gravity = CONFIG.physics.gravity;
    if (this.darkZoneActive && (CONFIG as any).tunnelDarkZone?.enabled) {
      gravity *= (CONFIG as any).tunnelDarkZone.gravityFactor;
    }
    if (this.attached && this.anchor) {
      const dxg = this.pos.x - this.anchor.x;
      const dyg = this.pos.y - this.anchor.y;
      const distg = Math.hypot(dxg, dyg);
      const isTautG = distg >= this.ropeLength - 0.5;
      const inLowerHemisphere = dyg > 0;
      const isFalling = this.vel.y > 0;
      if (isTautG && inLowerHemisphere && isFalling) {
        gravity *= CONFIG.rope.gravityBoost;
      }
    }
    this.vel.y += gravity * dt;
    if (this.vel.y > CONFIG.physics.maxFallSpeed) {
      this.vel.y = CONFIG.physics.maxFallSpeed;
    }

    if (this.boosted && (this.attached || this.grounded)) {
      this.boosted = false;
    }

    // Preserve velocity during one-time retraction and high-speed hook (no damping)
    if (this.retracting || this.highSpeedNoDamp > 0) {
      if (this.highSpeedNoDamp > 0) this.highSpeedNoDamp -= dt;
    } else {
      let dampFactor = m.velocityDamping;
      if (this.attached && this.anchor) {
        const dxd = this.pos.x - this.anchor.x;
        const dyd = this.pos.y - this.anchor.y;
        const distd = Math.hypot(dxd, dyd);
        if (distd >= this.ropeLength - 0.5) {
          let swingFactor = CONFIG.rope.swingDampingFactor;
          // При низкой скорости (<280) меньше гашения — помогает выбраться из застревания без абуза на высоких скоростях
          const curSp = Math.hypot(this.vel.x, this.vel.y);
          if (curSp < 280) swingFactor *= 0.72;
          dampFactor *= swingFactor;
        }
      }
      const damp = Math.exp(-dampFactor * dt);
      this.vel.x *= damp;
      this.vel.y *= damp;
    }
    if (this.highSpeedNoDamp < 0) this.highSpeedNoDamp = 0;

    const speed = Math.hypot(this.vel.x, this.vel.y);
    if (speed > m.softMaxSpeed) {
      const over = Math.exp(-m.overSpeedDamping * dt);
      this.vel.x *= over;
      this.vel.y *= over;
    }

    if (!this.attached && !this.boosted && this.highSpeedNoDamp <= 0 && speed > m.flightSlowdownThreshold) {
      const newSpeed =
        m.flightSlowdownTarget +
        (speed - m.flightSlowdownTarget) * Math.exp(-m.flightSlowdownRate * dt);
      const scale = newSpeed / speed;
      this.vel.x *= scale;
      this.vel.y *= scale;
    }

    if (this.attached && this.anchor) {
      const dx = this.pos.x - this.anchor.x;
      const dy = this.pos.y - this.anchor.y;
      const dist = Math.max(1e-3, Math.hypot(dx, dy));
      const nx = dx / dist;
      const ny = dy / dist;
      const angle = Math.atan2(Math.abs(dx), dy);
      // При низкой скорости (<280) зона шире (+8°) и памп сильнее (+15%) — помогает выйти из сталла без разгона на высоких скоростях
      const curSpeedForPump = Math.hypot(this.vel.x, this.vel.y);
      const effectiveZoneDeg =
        CONFIG.rope.pumpZoneDeg + (curSpeedForPump < 280 ? 8 : 0);
      const effectivePumpAccel =
        CONFIG.rope.autoPumpAccel * (curSpeedForPump < 280 ? 1.15 : 1);
      if (angle < (effectiveZoneDeg * Math.PI) / 180) {
        let tx = -ny;
        let ty = nx;
        const vt = this.vel.x * tx + this.vel.y * ty;
        if (Math.abs(vt) >= CONFIG.rope.autoPumpMinSpeed) {
          if (vt < 0) {
            tx = -tx;
            ty = -ty;
          }
          const pumpAccel =
            effectivePumpAccel *
            ((this.boosted || this.highSpeedNoDamp > 0) ? (CONFIG.rope as any).boostedPumpFactor ?? 1.2 : 1);
          this.vel.x += tx * pumpAccel * dt;
          this.vel.y += ty * pumpAccel * dt;
        }
      }

      // Slack 0.42с — свободное провисание, затем жёсткий радиус
      if (!this.isHard) {
        this.slackTime += dt;
        const reachedMax = dist >= this.ropeLength - 0.5;
        if (this.slackTime >= CONFIG.rope.slackPhaseDuration || reachedMax) {
          // Фиксируем жёсткий радиус как есть, не даём вырасти с 55 до 140
          this.isHard = true;
          // Стартовый импульс уже без искусственного буста (1.0) — просто переход
          this.wasTaut = false;
        } else {
          this.wasTaut = false;
        }
      }
      const isTautNow = this.isHard && dist >= this.ropeLength - 0.5;
      if (isTautNow && !this.wasTaut) {
        const speed = Math.hypot(this.vel.x, this.vel.y);
        if (speed > 1e-6) {
          let tx = -ny;
          let ty = nx;
          const vt = this.vel.x * tx + this.vel.y * ty;
          if (vt < 0) {
            tx = -tx;
            ty = -ty;
          }
          const boost = CONFIG.rope.initialTautBoost;
          this.vel.x = tx * speed * boost;
          this.vel.y = ty * speed * boost;
        }
      }
      this.wasTaut = isTautNow;

      // Фиксация max длины — автоподмотка отключена, длина строго как при зацепе
      // if (this.ropeLength > CONFIG.rope.minRopeLength) {
      //   this.ropeLength = Math.max(
      //     CONFIG.rope.minRopeLength,
      //     this.ropeLength - CONFIG.rope.reelSpeed * dt
      //   );
      // }
    } else {
      this.wasTaut = false;
    }

    // One-time soft retraction — с момента зацепа немного укорачивается, скорость не теряется
    if (this.attached && this.retracting) {
      this.retractElapsed += dt;
      this.ropeLength = Math.max(this.retractTarget, this.ropeLength - CONFIG.rope.retractSpeed * dt);
      if (this.ropeLength <= this.retractTarget + 1e-3 || this.retractElapsed >= CONFIG.rope.oneTimeRetractDuration) {
        this.retracting = false;
        this.ropeLength = this.retractTarget;
      }
    }

    const preVx = this.vel.x;
    const preVy = this.vel.y;
    const col = moveAndCollide(
      this as any,
      this.vel.x * dt,
      this.vel.y * dt,
      level.solids
    );
    // Ledge Correction: raycast forward/down, if lower hits but middle free -> nudge to top
    if (col.sideHit && !col.grounded && this.tryNudgeToLedge(level, col, preVx, preVy)) {
      this.blockedTime = 0;
      (col as any).sideHit = false;
    }
    // 3) Wall Slide & State Fix: when ATTACHED, touching side/bottom must not set grounded
    this.grounded = this.attached ? false : col.grounded;
    this.groundKind = this.attached ? null : col.groundKind;
    if (this.grounded) this.lastAttachHoldTime = null;

    // Wall handling: smooth shorten on side/bottom — чуть больше, без телепорта
    if (this.attached && this.anchor) {
      const dxR0 = this.pos.x - this.anchor.x;
      const dyR0 = this.pos.y - this.anchor.y;
      const dR0 = Math.hypot(dxR0, dyR0);
      if (col.sideHit || col.headHit) {
        const targetLen = Math.min(this.ropeLength, dR0);
        this.ropeLength += (targetLen - this.ropeLength) * 0.28;
        if (Math.abs(this.ropeLength - targetLen) < 0.5) this.ropeLength = targetLen;
        this.ropeLength = Math.max(1e-3, this.ropeLength);
        this.isHard = true;
        this.slackTime = CONFIG.rope.slackPhaseDuration;
        if (this.retracting) {
          this.retracting = false;
          this.retractTarget = this.ropeLength;
        }
      } else if (col.grounded) {
        // On top: one-time continues (no pause), no extra horizontal pull
      }
    }

    // Side de-stick: после первого отскока от бока платформы — лёгкая подтяжка наружу, чтобы не залипать (фикс видео 2026-08-28 14-21-29) — без удлинения веревки (подтяг делает sideStuckPull)
    let didSideNudge = false;
    if (col.sideHit && this.attached && this.sideNudgeCooldown <= 0 && !this.ledgeNudging) {
      let hitSolid: any = null;
      for (const s of level.solids) {
        if ((s as any).kind === "ramp") continue;
        const vertOverlap = this.pos.y + this.halfH > s.y && this.pos.y - this.halfH < s.y + s.h;
        if (!vertOverlap) continue;
        const leftDist = Math.abs(this.pos.x + this.halfW - s.x);
        const rightDist = Math.abs(this.pos.x - this.halfW - (s.x + s.w));
        if (leftDist < 0.8 || rightDist < 0.8) { hitSolid = s; break; }
      }
      let dir = 0;
      if (hitSolid) {
        const mid = hitSolid.x + hitSolid.w / 2;
        dir = this.pos.x < mid ? -1 : 1;
      } else {
        dir = preVx > 0 ? -1 : preVx < 0 ? 1 : 0;
        if (dir === 0 && this.anchor) dir = this.pos.x < this.anchor.x ? -1 : 1;
      }
      if (dir !== 0) {
        const nudge = (CONFIG as any).collision?.sideNudge ?? 3.5;
        const push = (CONFIG as any).collision?.sideNudgePush ?? 110;
        this.pos.x += dir * nudge;
        this.vel.x += dir * push;
        this.sideNudgeCooldown = (CONFIG as any).collision?.sideNudgeCooldown ?? 0.14;
        didSideNudge = true;
        this.blockedTime = 0;
      }
    }

    // Side stuck pull: если боковой зажим держится > threshold (0.05с) на натянутой веревке — резкий но не мгновенный подтяг (лерп 0.12с easeOutCubic), оба борта симметрично, с decay чтобы короткие разрывы sideHit не сбрасывали таймер мгновенно; также триггерит когда висит в воздухе рядом со стенкой на низкой скорости (sideStk в видео 0.000 — col.sideHit ложно-отрицателен из-за малого dx)
    const isNearWallForStuck = this.isNearSideWall(level);
    const speedForStuck = Math.hypot(this.vel.x, this.vel.y);
    const nearWallStuck = isNearWallForStuck && speedForStuck < 90;
    const sideStuckCondition = this.attached && this.anchor && !this.ledgeNudging && (col.sideHit || nearWallStuck);
    if (this.sidePullActive) {
      if (!this.attached) { this.sidePullActive = false; this.sideStuckTime = 0; this.sidePullTime = 0; }
      // во время активного pull не копим время — один рывок за раз
    } else if (sideStuckCondition) {
      const dxS = this.pos.x - this.anchor!.x;
      const dyS = this.pos.y - this.anchor!.y;
      const distS = Math.hypot(dxS, dyS);
      const isTautS = distS >= this.ropeLength - 8;
      if (isTautS) this.sideStuckTime += dt;
      else this.sideStuckTime = Math.max(0, this.sideStuckTime - dt * 2);
    } else {
      // нет зажима — плавный decay, а не мгновенный сброс
      this.sideStuckTime = Math.max(0, this.sideStuckTime - dt * 2);
      if (!this.attached) { this.sidePullActive = false; this.sidePullTime = 0; this.sideStuckTime = 0; }
    }
    if (!this.sidePullActive && this.sideStuckTime >= ((CONFIG as any).collision.sideStuckThreshold ?? 0.05) && this.attached && this.anchor) {
      const dist = Math.hypot(this.pos.x - this.anchor.x, this.pos.y - this.anchor.y);
      const pullPx = (CONFIG as any).collision.sideStuckPullPx ?? 12;
      const pullFactor = (CONFIG as any).collision.sideStuckPullFactor ?? 0.9;
      const targetA = this.ropeLength - pullPx;
      const targetB = dist * pullFactor;
      let target = Math.min(targetA, targetB);
      target = Math.max(30, Math.min(target, this.ropeLength - 0.5));
      if (this.ropeLength - target > 0.5) {
        this.sidePullActive = true;
        this.sidePullTime = 0;
        this.sidePullStartLen = this.ropeLength;
        this.sidePullTargetLen = target;
        this.isHard = true;
        this.slackTime = CONFIG.rope.slackPhaseDuration;
        if (this.retracting) { this.retracting = false; this.retractTarget = this.ropeLength; }
        // тангенциальный импульс чтобы выбросить из ловушки, а не просто подтянуть и снова зависнуть (скорость в видео 5.3)
        const boost = (CONFIG as any).collision.sideStuckBoost ?? 90;
        const ddx = this.pos.x - this.anchor.x;
        const ddy = this.pos.y - this.anchor.y;
        const dlen = Math.hypot(ddx, ddy) || 1;
        const nx = ddx / dlen;
        const ny = ddy / dlen;
        let tx = -ny;
        let ty = nx;
        const vt = this.vel.x * tx + this.vel.y * ty;
        if (vt < 0) { tx = -tx; ty = -ty; }
        this.vel.x += tx * boost;
        this.vel.y += ty * boost * 0.5;
      }
      this.sideStuckTime = 0;
    }
    if (this.sidePullActive) {
      this.sidePullTime += dt;
      const dur = (CONFIG as any).collision.sideStuckDuration ?? 0.12;
      const t = Math.min(1, this.sidePullTime / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      this.ropeLength = this.sidePullStartLen + (this.sidePullTargetLen - this.sidePullStartLen) * eased;
      this.highSpeedNoDamp = Math.max(this.highSpeedNoDamp, dur - this.sidePullTime + 0.02);
      if (t >= 1) {
        this.sidePullActive = false;
        this.ropeLength = this.sidePullTargetLen;
      }
    }

    // Авто-отцепление если платформа блокирует дугу и скорость <30px/s 0.1с (не считать wall-climb)
    if (this.attached && (col.grounded || col.sideHit)) {
      const sp = Math.hypot(this.vel.x, this.vel.y);
      const dxB = this.anchor ? this.anchor.x - this.pos.x : 0;
      const dyB = this.anchor ? this.anchor.y - this.pos.y : 0;
      const distB = Math.hypot(dxB, dyB);
      const isTautForBlock = this.isHard && distB >= this.ropeLength - 8;
      if (isTautForBlock && col.sideHit) {
        this.blockedTime = 0;
      } else if (sp < 30) {
        this.blockedTime += dt;
        if (this.blockedTime > 0.1) {
          this.onDetach();
          this.blockedTime = 0;
          this.vel.x = Math.max(this.vel.x, 80);
        }
      } else {
        this.blockedTime = 0;
      }
    } else {
      this.blockedTime = 0;
    }

    const minImp = CONFIG.juice.squashMinImpact;
    if ((col.grounded || col.headHit) && Math.abs(preVy) > minImp) {
      this.lastImpact = { nx: 0, ny: preVy > 0 ? 1 : -1, speed: Math.abs(preVy) };
    }
    if (col.sideHit && Math.abs(preVx) > minImp) {
      const sx = Math.abs(preVx);
      if (!this.lastImpact || sx > this.lastImpact.speed) {
        this.lastImpact = { nx: preVx > 0 ? 1 : -1, ny: 0, speed: sx };
      }
    }

    if (
      this.grounded &&
      !this.attached &&
      (this.groundKind === "platform" || this.groundKind === "ramp" || (this.groundKind as any) === "moving")
    ) {
      const spec = level.ramps.find(
        (r) => this.pos.x >= r.x0 && this.pos.x < r.endX
      );
      if (spec) {
        this.isRidingRamp = true;
        this.railSpec = spec;
        this.rampSpeed = CONFIG.ramp.launchSpeed;
        if (this.groundKind === "platform") {
          this.railS = this.pos.x - spec.x0;
        } else {
          const slopeX0 = spec.x0 + spec.flatRun;
          this.railS =
            spec.flatRun +
            ((this.pos.x - slopeX0) * spec.slopeLen) / spec.slopeRun;
        }
        this.railS = Math.max(0, this.railS);
        this.applyRailPos();
        this.grounded = false;
        this.groundKind = null;
      }
    }

    if (this.attached && this.anchor) {
      if (this.isHard) {
        // Unilateral: only max distance, free approach — no minimal enforcement
        solveRopeConstraint(
          this,
          this.anchor,
          this.ropeLength,
          CONFIG.rope.hardStiffness,
          CONFIG.rope.constraintIterations
        );
        const depHit = depenetrate(this, level.solids);
        if (depHit) {
          const dxR = this.pos.x - this.anchor.x;
          const dyR = this.pos.y - this.anchor.y;
          const dR = Math.hypot(dxR, dyR);
          const target = Math.min(this.ropeLength, dR);
          this.ropeLength += (target - this.ropeLength) * 0.28;
          if (Math.abs(this.ropeLength - target) < 0.5) this.ropeLength = target;
          this.ropeLength = Math.max(1e-3, this.ropeLength);
        }
        solveRopeConstraint(
          this,
          this.anchor,
          this.ropeLength,
          CONFIG.rope.hardStiffness,
          CONFIG.rope.constraintIterations
        );
      } else {
        // Slack — only depenetrate, rope slack allowed (dist < length)
        const depHit = depenetrate(this, level.solids);
        if (depHit && this.anchor) {
          const dxR = this.pos.x - this.anchor.x;
          const dyR = this.pos.y - this.anchor.y;
          const dR = Math.hypot(dxR, dyR);
          const target = Math.min(this.ropeLength, dR);
          this.ropeLength += (target - this.ropeLength) * 0.28;
          if (Math.abs(this.ropeLength - target) < 0.5) this.ropeLength = target;
          this.ropeLength = Math.max(1e-3, this.ropeLength);
        }
      }
      // Unilateral final tighten only on wall contact — smooth, чуть больше
      if (col.sideHit || col.grounded || col.headHit) {
        const dxF = this.pos.x - this.anchor.x;
        const dyF = this.pos.y - this.anchor.y;
        const dF = Math.hypot(dxF, dyF);
        if (dF < this.ropeLength) {
          const target = Math.min(this.ropeLength, dF);
          this.ropeLength += (target - this.ropeLength) * 0.28;
          if (Math.abs(this.ropeLength - target) < 0.5) this.ropeLength = target;
          this.ropeLength = Math.max(1e-3, this.ropeLength);
        }
      }
      // 2) Wall slide after rope — smooth 78% to avoid snap, чуть больше
      if (col.sideHit || col.grounded || col.headHit) {
        const slideFactor = 0.78;
        if (col.sideHit && col.grounded) {
          const sideNx = this.vel.x > 0 ? -1 : this.vel.x < 0 ? 1 : preVx > 0 ? -1 : preVx < 0 ? 1 : -1;
          const nxc = sideNx;
          const nyc = -1;
          const len = Math.hypot(nxc, nyc) || 1;
          const nx = nxc / len;
          const ny = nyc / len;
          const dot = this.vel.x * nx + this.vel.y * ny;
          if (dot < 0) {
            this.vel.x -= dot * nx * slideFactor;
            this.vel.y -= dot * ny * slideFactor;
          }
        } else {
          if (col.sideHit) {
            const nx = this.vel.x > 0 ? -1 : this.vel.x < 0 ? 1 : preVx > 0 ? -1 : preVx < 0 ? 1 : 0;
            const ny = 0;
            if (nx !== 0) {
              const dot = this.vel.x * nx + this.vel.y * ny;
              if (dot < 0) {
                this.vel.x -= dot * nx * slideFactor;
                this.vel.y -= dot * ny * slideFactor;
              }
            }
          }
          if (col.grounded) {
            const nx = 0;
            const ny = -1;
            const dot = this.vel.x * nx + this.vel.y * ny;
            if (dot < 0) {
              this.vel.x -= dot * nx * slideFactor;
              this.vel.y -= dot * ny * slideFactor;
            }
          }
          if (col.headHit) {
            const nx = 0;
            const ny = 1;
            const dot = this.vel.x * nx + this.vel.y * ny;
            if (dot < 0) {
              this.vel.x -= dot * nx * slideFactor;
              this.vel.y -= dot * ny * slideFactor;
            }
          }
        }
      }
      // Wall-Climb: immediate UP on side/bottom — чуть больше, без ожидания (не применять в кадре side-nudge, чтобы отлипнуть)
      if ((col.sideHit || col.headHit) && !didSideNudge) {
        const targetVy = -CONFIG.rope.wallClimbSpeed * 1.05;
        this.vel.y += (targetVy - this.vel.y) * 0.28;
        this.pos.y -= CONFIG.rope.wallClimbSpeed * dt * 0.24;
        if (this.vel.y < -CONFIG.rope.platformSlideMaxSpeed) {
          this.vel.y = -CONFIG.rope.platformSlideMaxSpeed;
        }
        this.isHard = true;
      } else if (col.grounded) {
        const dxG = this.anchor!.x - this.pos.x;
        const dyG = this.anchor!.y - this.pos.y;
        const distG = Math.hypot(dxG, dyG);
        const isTautG = distG >= this.ropeLength - 8;
        if (isTautG) {
          const dir = Math.sign(dxG) || Math.sign(this.vel.x) || 1;
          this.vel.x += dir * 160 * dt;
          if (Math.abs(this.vel.x) > CONFIG.rope.platformSlideMaxSpeed) {
            this.vel.x = Math.sign(this.vel.x) * CONFIG.rope.platformSlideMaxSpeed;
          }
        }
      }
    }
  }

  private isNearSideWall(level: LevelData): boolean {
    const nearDist = (CONFIG as any).collision.sideStuckNearDist ?? 18;
    for (const s of level.solids) {
      if (s.kind !== "platform" && (s as any).kind !== "cracked" && (s as any).kind !== "moving" && s.kind !== "wall") continue;
      const leftDist = Math.abs(this.pos.x + this.halfW - s.x);
      const rightDist = Math.abs(this.pos.x - this.halfW - (s.x + s.w));
      const near = leftDist < nearDist || rightDist < nearDist;
      if (!near) continue;
      if (this.pos.y + this.halfH < s.y - 6 || this.pos.y - this.halfH > s.y + s.h + 6) continue;
      return true;
    }
    return false;
  }

  private tryNudgeToLedge(level: LevelData, col: { sideHit: boolean; grounded: boolean; headHit: boolean }, preVx: number, _preVy: number): boolean {
    if (!col.sideHit || col.grounded) return false;
    const thresh = CONFIG.ledge.threshold;
    const bottom = this.pos.y + this.halfH;
    // allow nudge even with zero vel (stuck at 15m) — dir from position vs platform
    for (const s of level.solids) {
      if (s.kind !== "platform" && (s as any).kind !== "moving") continue;
      const topY = s.y;
      // Ledge window 10-15px around top
      if (bottom < topY - thresh || bottom > topY + thresh) continue;
      // large part above
      if (this.pos.y > topY - this.halfH * 0.3) continue;
      // side proximity — left or right edge, more lenient 6px
      const distLeft = Math.abs(this.pos.x + this.halfW - s.x);
      const distRight = Math.abs(this.pos.x - this.halfW - (s.x + s.w));
      const hittingLeftEdge = distLeft < 6;
      const hittingRightEdge = distRight < 6;
      if (!hittingLeftEdge && !hittingRightEdge) continue;
      const dir = hittingLeftEdge ? 1 : -1;
      // raycast: lower probe inside platform, middle/upper free = corner not wall
      const probeXLeft = s.x + (dir > 0 ? 2 : s.w - 2);
      const lowerY = topY + 2;
      const middleY = topY - 6;
      const checkOverlap = (x: number, y: number): boolean => x + 1 > s.x && x - 1 < s.x + s.w && y + 1 > s.y && y - 1 < s.y + s.h;
      const lowerHits = checkOverlap(probeXLeft, lowerY);
      const middleHits = checkOverlap(probeXLeft, middleY);
      if (!lowerHits) continue;
      if (middleHits) continue;
      // nudge target on top plane, preserve horizontal inertia
      const nudgeFwd = CONFIG.ledge.nudgeForward;
      const nudgeUp = CONFIG.ledge.nudgeUp;
      let targetX = this.pos.x + dir * nudgeFwd;
      const minX = s.x + this.halfW + 1;
      const maxX = s.x + s.w - this.halfW - 1;
      targetX = Math.max(minX, Math.min(maxX, targetX));
      if (dir > 0 && targetX < this.pos.x) targetX = minX;
      if (dir < 0 && targetX > this.pos.x) targetX = maxX;
      const targetY = topY - this.halfH;
      this.ledgeFrom.x = this.pos.x;
      this.ledgeFrom.y = this.pos.y;
      this.ledgeTo.x = targetX;
      this.ledgeTo.y = targetY;
      if (this.ledgeTo.y > this.ledgeFrom.y) {
        this.ledgeTo.y = this.ledgeFrom.y - nudgeUp;
      }
      this.ledgeNudgeTime = 0;
      this.ledgeNudgeDuration = CONFIG.ledge.nudgeDuration;
      // preserve horizontal speed, if 0 keep small forward nudge velocity
      this.ledgeSavedVelX = Math.abs(preVx) > 1e-3 ? preVx : dir * 60;
      if (Math.abs(this.ledgeSavedVelX) < 20) this.ledgeSavedVelX = dir * 60;
      this.ledgeNudging = true;
      return true;
    }
    return false;
  }

  private applyRailPos(): void {
    const sp = this.railSpec!;
    if (this.railS <= sp.flatRun) {
      this.pos.x = sp.x0 + this.railS;
      this.pos.y = sp.y0 - this.halfH;
      this.vel.x = this.rampSpeed;
      this.vel.y = 0;
    } else {
      const t = Math.min(this.railS - sp.flatRun, sp.slopeLen);
      this.pos.x = sp.x0 + sp.flatRun + sp.dirX * t;
      this.pos.y = sp.y0 + sp.dirY * t - this.halfH;
      this.vel.x = sp.dirX * this.rampSpeed;
      this.vel.y = sp.dirY * this.rampSpeed;
    }
  }
}
