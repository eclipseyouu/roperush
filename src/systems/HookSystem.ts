import { CONFIG } from "../config";
import type { LevelData, Vec2 } from "../level/types";
import type { PlayerBody } from "../physics/PlayerBody";

export class HookSystem {
  private heldPrev = false;
  private buffered = false;
  private bufferTimeLeft = 0;
  private pressSeqPrev = 0;
  private sameCd = 0;
  private microCd = 0;
  private cdAnchor: Vec2 | null = null;
  private backTaps = 0;
  private maxBackTaps: number = CONFIG.rope.pityBackTapsMin;
  private currentAnchor: Vec2 | null = null;
  private lastAnchor: Vec2 | null = null;

  constructor() {
    this.maxBackTaps = this.rollMaxBackTaps();
  }

  private rollMaxBackTaps(): number {
    const min = CONFIG.rope.pityBackTapsMin;
    const max = CONFIG.rope.pityBackTapsMax;
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  update(
    dt: number,
    held: boolean,
    pressSeq: number,
    player: PlayerBody,
    level: LevelData,
    fireGap: number
  ): void {
    if (this.sameCd > 0) {
      this.sameCd = Math.max(0, this.sameCd - dt);
    }
    if (this.microCd > 0) {
      this.microCd = Math.max(0, this.microCd - dt);
    }
    const seqChanged = pressSeq !== this.pressSeqPrev;
    this.pressSeqPrev = pressSeq;
    const releaseEdge = !held && this.heldPrev;
    const pressEdge = (held && !this.heldPrev) || seqChanged;
    this.heldPrev = held;

    if (pressEdge) {
      if (this.microCd > 0) return;
      if (player.attached) this.detach(player);
      this.buffered = false;
      if (this.tryAttach(player, level, fireGap)) return;
      this.buffered = true;
      this.bufferTimeLeft = CONFIG.rope.coyoteWindow;
      return;
    }

    if (releaseEdge) {
      this.detach(player);
      this.buffered = false;
      return;
    }

    if (this.buffered && !player.attached) {
      this.bufferTimeLeft -= dt;
      if (this.tryAttach(player, level, fireGap)) {
        this.buffered = false;
      } else if (this.bufferTimeLeft <= 0) {
        this.buffered = false;
      }
    }
  }

  reset(): void {
    this.heldPrev = false;
    this.buffered = false;
    this.sameCd = 0;
    this.microCd = 0;
    this.cdAnchor = null;
    this.backTaps = 0;
    this.maxBackTaps = this.rollMaxBackTaps();
    this.currentAnchor = null;
    this.lastAnchor = null;
  }

  cooldownLeft(): number {
    return Math.max(this.sameCd, this.microCd);
  }

  private tryAttach(
    player: PlayerBody,
    level: LevelData,
    fireGap: number
  ): boolean {
    const anchor = this.findAnchor(player, level);
    if (!anchor) return false;

    const fireNear = fireGap < CONFIG.firewall.pityNearGap;
    const behind = anchor.x <= player.pos.x;

    if (fireNear && behind) {
      this.backTaps++;
      if (this.backTaps >= this.maxBackTaps) {
        const rescue = this.findNearestAhead(player, level);
        if (rescue) {
          this.attach(player, rescue);
          this.backTaps = 0;
          this.maxBackTaps = this.rollMaxBackTaps();
          return true;
        }
      }
      this.attach(player, anchor);
      return true;
    }

    this.backTaps = 0;
    this.attach(player, anchor);
    return true;
  }

  private findNearestAhead(player: PlayerBody, level: LevelData): Vec2 | null {
    let best: Vec2 | null = null;
    let bestDist = Infinity;
    for (const a of level.anchors) {
      if (a.dead || a.x <= player.pos.x) continue;
      const d = Math.hypot(a.x - player.pos.x, a.y - player.pos.y);
      if (d <= CONFIG.rope.hookRadius && d < bestDist) {
        bestDist = d;
        best = a;
      }
    }
    return best;
  }

  private attach(player: PlayerBody, anchor: Vec2): void {
    let dist = Math.hypot(player.pos.x - anchor.x, player.pos.y - anchor.y);
    // Если слишком близко к кольцу — не даём провиснуть, ставим чуть ниже
    if (dist < 1e-3) {
      player.pos.x = anchor.x;
      player.pos.y = anchor.y + 80;
      dist = 80;
    }
    player.onAttach(anchor, dist);
    this.currentAnchor = anchor;
    this.microCd = CONFIG.rope.hookCooldown;

    const dx = player.pos.x - anchor.x;
    const dy = player.pos.y - anchor.y;
    const d = Math.max(1e-3, dist);
    const nx = dx / d;
    const ny = dy / d;
    let tx = -ny;
    let ty = nx;
    if (tx < 0) {
      tx = -tx;
      ty = -ty;
    }

    const speed = Math.hypot(player.vel.x, player.vel.y);
    const vt = player.vel.x * tx + player.vel.y * ty;
    const isHighSpeed = speed > CONFIG.rope.highSpeedThreshold;
    // Commit на раскачку: быстрый тап <0.12с = без добавки, >0.22с = полный буст, между — лерп. boosted от кольца/рампы игнорит проверку
    const lastHold = (player as any).lastAttachHoldTime as number | null;
    const commitMin = (CONFIG.rope as any).attachCommitMin ?? 0.12;
    const commitFull = (CONFIG.rope as any).attachCommitFull ?? 0.22;
    const isBoosted = (player as any).boosted;
    let commitFactor = 1;
    // При низкой скорости (<350) коммит не штрафует — помогает выбраться из застревания
    if (!isBoosted && lastHold !== null && speed >= 350) {
      if (lastHold < commitMin) commitFactor = 0;
      else if (lastHold < commitFull) commitFactor = (lastHold - commitMin) / (commitFull - commitMin);
    }
    // Радиальная гасится, тангенциальная целиком в дугу — считаем полный буст, затем лерпим по commitFactor
    let fullNewVt = vt + CONFIG.rope.attachBoost;
    if (isHighSpeed) {
      fullNewVt = Math.max(fullNewVt, speed * CONFIG.rope.highSpeedBoost);
    }
    if (fullNewVt < CONFIG.rope.attachMinSpeed) {
      fullNewVt = CONFIG.rope.attachMinSpeed;
    }
    if (speed < 10) {
      fullNewVt = Math.max(fullNewVt, CONFIG.rope.attachMinSpeed);
    }
    const doDownBias = dist < 80;
    if (doDownBias && commitFactor > 0) {
      const downBias = 0.35;
      const len = Math.hypot(tx, ty + downBias);
      tx = tx / len;
      ty = (ty + downBias) / len;
      fullNewVt = Math.max(fullNewVt, 280);
    }
    const vtFromSpeed = isHighSpeed ? speed * CONFIG.rope.highSpeedBoost : speed;
    if (fullNewVt < vtFromSpeed) {
      fullNewVt = vtFromSpeed;
    }
    let newVt: number;
    if (commitFactor === 1) {
      newVt = fullNewVt;
    } else if (commitFactor === 0) {
      // Быстрый тап без коммита: теряем 15% и без халявных 250/280, но не ниже 140 — иначе deadlock на прямой веревке (135° 5.9 px/s)
      newVt = Math.max(140, vt * 0.85);
      if (speed < 10 && newVt < 80) newVt = 80;
    } else {
      const lowVt = Math.max(140, vt * 0.85);
      newVt = lowVt + (fullNewVt - lowVt) * commitFactor;
    }
    player.vel.x = tx * newVt;
    player.vel.y = ty * newVt;
    const effectiveIsHigh = isHighSpeed && commitFactor > 0;
    if (effectiveIsHigh) {
      const effectiveNoDamp = CONFIG.rope.highSpeedNoDampTime * commitFactor;
      (player as any).highSpeedNoDamp = effectiveNoDamp;
      (player as any).isHard = true;
      (player as any).slackTime = CONFIG.rope.slackPhaseDuration;
      (player as any).wasTaut = false;
    }
  }

  private detach(player: PlayerBody): void {
    player.onDetach();
    this.lastAnchor = this.currentAnchor;
    this.currentAnchor = null;
    if (this.lastAnchor && this.lastAnchor.x <= player.pos.x) {
      this.cdAnchor = this.lastAnchor;
      this.sameCd = CONFIG.rope.sameAnchorCooldown;
    } else {
      this.cdAnchor = null;
      this.sameCd = 0;
    }
  }

  private findAnchor(player: PlayerBody, level: LevelData): Vec2 | null {
    let best: Vec2 | null = null;
    let bestScore = Infinity;
    const speed = Math.hypot(player.vel.x, player.vel.y);

    for (const a of level.anchors) {
      if (a.dead) continue;
      if (this.sameCd > 0 && a === this.cdAnchor) continue;
      const dx = a.x - player.pos.x;
      const dy = a.y - player.pos.y;
      const dist = Math.hypot(dx, dy);
      if (dist > CONFIG.rope.hookRadius) continue;

      let angleScore = 0;
      if (speed > CONFIG.rope.minScoreSpeed) {
        const dot = (player.vel.x * dx + player.vel.y * dy) / (speed * dist);
        angleScore = (1 - dot) / 2;
      } else {
        const dot = dx / dist;
        angleScore = (1 - dot) / 2;
      }

      let score =
        CONFIG.rope.angleWeight * angleScore +
        CONFIG.rope.distanceWeight * (dist / CONFIG.rope.hookRadius);
      if (a === this.lastAnchor) {
        score += CONFIG.rope.sameAnchorPenalty;
      }

      if (score < bestScore) {
        bestScore = score;
        best = a;
      }
    }
    return best;
  }
}
