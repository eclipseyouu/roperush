import { CONFIG } from "../config";
import type { PlayerBody } from "../physics/PlayerBody";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface Ghost {
  x: number;
  y: number;
  life: number;
}

interface FloatText {
  x: number;
  y: number;
  life: number;
}

export interface TrailPoint {
  x: number;
  y: number;
}

// Атмосферные частицы — не событийные, живут в мировых координатах
export interface AmbientParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  alpha: number;
  color: string;
  seed: number;
}

export interface AirDust {
  x: number;
  y: number;
  seed: number;
  wobblePhase: number;
  alpha: number;
}

export interface AmbientState {
  steam: AmbientParticle[];
  dust: AirDust[];
}

// 0.22.0: пулька-дерево — щепки дерева + каменная крошка шахты
const HOOK_STONE_COLORS = ["#8a7a6a", "#a99a7a", "#c9b896", "#6b5a3a", "#8a5a3a", "#6e472e"];
const HOOK_SPARK_COLORS = ["#ffb347", "#ff8c2a", "#ffd23f", "#fff2a8"];
const COIN_COLOR = "#ffd23f";
const DEATH_COLORS = ["#ffcd75", "#f4f4f4"];

export class Effects {
  private particles: Particle[] = [];
  private ghosts: Ghost[] = [];
  private texts: FloatText[] = [];
  private trail: TrailPoint[] = [];
  private anchorPulses = new Map<object, number>();
  private ghostTimer = 0;
  private steamParticles: AmbientParticle[] = [];
  private steamTimer = 0;
  private dustParticles: AirDust[] = [];
  private ambientSeeded = false;

  onHook(x: number, y: number): void {
    const j = CONFIG.juice;
    for (let i = 0; i < j.hookBurstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = j.hookBurstSpeed * (0.4 + Math.random() * 0.6);
      const life = j.particleLife * (0.6 + Math.random() * 0.4);
      // 60% каменная крошка, 40% искры
      const isSpark = i % 10 < 4;
      const palette = isSpark ? HOOK_SPARK_COLORS : HOOK_STONE_COLORS;
      const col = palette[Math.floor(Math.random() * palette.length)];
      // Искры чуть ярче и быстрее вверх
      const vx = Math.cos(a) * sp + (isSpark ? (Math.random() - 0.5) * 20 : 0);
      const vy = Math.sin(a) * sp + (isSpark ? -20 - Math.random() * 18 : 0);
      this.particles.push({
        x,
        y,
        vx,
        vy,
        life: life * (isSpark ? 0.85 : 1),
        maxLife: life,
        size: isSpark ? (Math.random() < 0.3 ? 2 : 1) : (Math.random() < 0.5 ? 2 : 1),
        color: isSpark ? col : col,
      });
    }
    // Дополнительные 4 искорки вверх от крюка — характерный шахтный скрежет
    for (let i = 0; i < 4; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.9;
      const sp = 90 + Math.random() * 70;
      const life = j.particleLife * (0.5 + Math.random() * 0.3);
      this.particles.push({
        x: x + (Math.random() - 0.5) * 4,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life,
        maxLife: life,
        size: 1,
        color: HOOK_SPARK_COLORS[Math.floor(Math.random() * HOOK_SPARK_COLORS.length)],
      });
    }
  }

  pulseAnchor(anchor: object): void {
    this.anchorPulses.set(anchor, 1);
  }

  onDeath(x: number, y: number): void {
    const j = CONFIG.juice;
    for (let i = 0; i < j.deathBurstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = j.deathBurstSpeed * (0.25 + Math.random() * 0.75);
      const life = j.deathParticleLife * (0.5 + Math.random() * 0.5);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 60,
        life,
        maxLife: life,
        size: Math.random() < 0.4 ? 2 : 1,
        color: DEATH_COLORS[i % DEATH_COLORS.length],
      });
    }
  }

  getAnchorPulse(anchor: object): number {
    return this.anchorPulses.get(anchor) ?? 0;
  }

  onCoin(x: number, y: number): void {
    const j = CONFIG.juice;
    for (let i = 0; i < j.coinBurstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = j.coinBurstSpeed * (0.4 + Math.random() * 0.6);
      const life = j.particleLife * (0.6 + Math.random() * 0.4);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life,
        maxLife: life,
        size: Math.random() < 0.5 ? 2 : 1,
        color: COIN_COLOR,
      });
    }
    this.texts.push({ x, y: y - 8, life: j.floatTextLife });
  }

  clear(): void {
    this.particles.length = 0;
    this.ghosts.length = 0;
    this.texts.length = 0;
    this.trail.length = 0;
    this.anchorPulses.clear();
    this.ghostTimer = 0;
    this.steamParticles.length = 0;
    this.steamTimer = 0;
    this.dustParticles.length = 0;
    this.ambientSeeded = false;
    this.cosmicTimer = 0;
    this.haloTimer = 0;
    this.legendTimer = 0;
  }

  private cosmicTimer = 0;
  private haloTimer = 0;
  private legendTimer = 0;

  updateAmbient(
    dt: number,
    player: PlayerBody,
    camX: number,
    camY: number,
    viewW: number,
    viewH: number,
    level: { deathY: number; groundY: number; solids: readonly { kind?: string; x: number; y: number; w: number; h: number }[] }
  ): void {
    const amb = CONFIG.ambient;
    if (!amb.enabled) return;
    const hash = (n: number): number => {
      const s = Math.sin(n * 127.1) * 43758.5453;
      return s - Math.floor(s);
    };

    // Пыль в воздухе: 28 точек, циклическая переработка при выходе из окна вида
    const dust = amb.dust;
    if (dust.enabled) {
      const left = camX - viewW / 2 - dust.spreadX * 0.35;
      const right = camX + viewW / 2 + dust.spreadX * 0.35;
      const top = camY - viewH / 2 - 40;
      const bottom = camY + viewH / 2 + 40;
      if (!this.ambientSeeded || this.dustParticles.length === 0) {
        this.dustParticles.length = 0;
        for (let i = 0; i < dust.count; i++) {
          this.dustParticles.push({
            x: left + hash(i * 3.17) * (right - left),
            y: top + hash(i * 7.71) * (bottom - top),
            seed: i * 1.37,
            wobblePhase: hash(i * 2.11) * Math.PI * 2,
            alpha: dust.alphaMin + hash(i * 4.43) * (dust.alphaMax - dust.alphaMin),
          });
        }
        this.ambientSeeded = true;
      }
      for (const d of this.dustParticles) {
        const sp = dust.driftSpeedMin + hash(d.seed * 5.3) * (dust.driftSpeedMax - dust.driftSpeedMin);
        d.wobblePhase += dt * (0.6 + hash(d.seed * 9.1) * 0.8);
        d.x += (sp + Math.sin(d.wobblePhase) * dust.wobble) * dt;
        d.y -= sp * 0.35 * dt + dt * 0.6;
        // Мягкий возврат к окну вида — телепорта частиц не ощущается (small drift)
        if (d.x > right) d.x = left + (d.x - right) % (right - left);
        else if (d.x < left) d.x = right - (left - d.x) % (right - left);
        if (d.y < top) d.y = bottom - (top - d.y) % Math.max(1, bottom - top);
        else if (d.y > bottom) d.y = top + (d.y - bottom) % Math.max(1, bottom - top);
      }
    }

    // Пар из ям: strem-частицы медленно поднимаются над провалами у земли
    const steam = amb.pitSteam;
    if (!steam.enabled) return;
    const px = player.pos.x;
    this.steamTimer -= dt;
    if (this.steamTimer <= 0) {
      this.steamTimer = steam.spawnInterval * (1 + (Math.random() * 2 - 1) * steam.spawnJitter);
      const groundY = level.groundY;
      // спавн у ближайшей ямы (провал между сегментами земли) в окне вида
      const grounds = level.solids
        .filter((s) => s.kind === "ground")
        .sort((a, b) => a.x - b.x);
      let sx: number | null = null;
      if (grounds.length > 1) {
        const gaps: { x: number; w: number }[] = [];
        for (let i = 0; i < grounds.length - 1; i++) {
          const gapW = grounds[i + 1].x - (grounds[i].x + grounds[i].w);
          if (gapW > 8) gaps.push({ x: grounds[i].x + grounds[i].w, w: gapW });
        }
        const viewLeft = camX - viewW / 2 - 120;
        const viewRight = camX + viewW / 2 + 120;
        const visible = gaps.filter((g) => g.x + g.w >= viewLeft && g.x <= viewRight);
        if (visible.length > 0) {
          const g = visible[Math.floor(Math.random() * visible.length)];
          sx = g.x + Math.random() * g.w;
        }
      }
      if (sx === null) {
        // нет ямы рядом — редкая струйка из случайной точки пола
        sx = px + (Math.random() * 2 - 1) * Math.min(steam.maxDistancePx, viewW * 0.5);
      }
      const sy = groundY - 2;
      const life = steam.lifeMin + Math.random() * (steam.lifeMax - steam.lifeMin);
      this.steamParticles.push({
        x: sx + (Math.random() - 0.5) * 24,
        y: sy,
        vx: (Math.random() - 0.5) * steam.driftX,
        vy: -(steam.riseSpeedMin + Math.random() * (steam.riseSpeedMax - steam.riseSpeedMin)),
        life,
        maxLife: life,
        size: steam.size,
        alpha: steam.alphaMax,
        color: steam.color,
        seed: Math.random() * 10,
      });
    }
    for (let i = this.steamParticles.length - 1; i >= 0; i--) {
      const p = this.steamParticles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy *= Math.exp(-0.35 * dt);
      p.vx += Math.sin(p.seed + p.life * 2) * 2 * dt;
      p.life -= dt;
      if (p.life <= 0 || p.y - p.size > level.deathY) this.steamParticles.splice(i, 1);
    }
    // лимит памяти — не более 80 струек
    if (this.steamParticles.length > 80) this.steamParticles.splice(0, this.steamParticles.length - 80);
  }

  getAmbient(): AmbientState {
    return { steam: this.steamParticles, dust: this.dustParticles };
  }

  update(dt: number, player: PlayerBody, hatId: string | null = null): void {
    const j = CONFIG.juice;
    const speed = Math.hypot(player.vel.x, player.vel.y);
    const fast = speed > j.speedFxThreshold;

    if (fast) {
      this.trail.unshift({ x: player.pos.x, y: player.pos.y });
      if (this.trail.length > j.trailPoints) this.trail.length = j.trailPoints;

      this.ghostTimer -= dt;
      if (this.ghostTimer <= 0) {
        this.ghosts.push({ x: player.pos.x, y: player.pos.y, life: j.ghostLife });
        this.ghostTimer += j.ghostInterval;
      }
    } else {
      this.ghostTimer = 0;
      if (this.trail.length > 0) this.trail.pop();
      if (this.trail.length > 0) this.trail.pop();
    }

    const drag = Math.exp(-j.particleDrag * dt);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      p.vy *= drag;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      this.ghosts[i].life -= dt;
      if (this.ghosts[i].life <= 0) this.ghosts.splice(i, 1);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.y -= j.floatTextRise * dt;
      t.life -= dt;
      if (t.life <= 0) this.texts.splice(i, 1);
    }

    for (const [a, v] of this.anchorPulses) {
      const nv = v * Math.exp(-j.anchorPulseDecay * dt);
      if (nv < 0.02) this.anchorPulses.delete(a);
      else this.anchorPulses.set(a, nv);
    }

    // Cosmic Crown jump trail — звёздный шлейф при прыжках/полёте
    if (hatId === "cosmic_crown") {
      this.cosmicTimer -= dt;
      const isAirborne = !player.grounded;
      const isMoving = Math.hypot(player.vel.x, player.vel.y) > 60;
      const shouldEmit = isAirborne || isMoving;
      if (shouldEmit && this.cosmicTimer <= 0) {
        this.cosmicTimer = 0.06;
        // 1-2 звёздочки за тик
        const count = Math.random() < 0.5 ? 1 : 2;
        for (let i = 0; i < count; i++) {
          const ox = (Math.random() - 0.5) * 6;
          const oy = (Math.random() - 0.5) * 4 - 4;
          const spx = (Math.random() - 0.5) * 30 - player.vel.x * 0.08;
          const spy = (Math.random() - 0.5) * 20 - 20;
const life = 0.45 + Math.random() * 0.35;
      const colors = ["#ff3bf7", "#7ae0ff", "#ffd23f", "#f4f4f4"];
      this.particles.push({
            x: player.pos.x + ox,
            y: player.pos.y - player.halfH + oy,
            vx: spx,
            vy: spy,
            life,
            maxLife: life,
            size: Math.random() < 0.3 ? 2 : 1,
            color: colors[Math.floor(Math.random() * colors.length)],
          });
        }
      }
    } else {
      this.cosmicTimer = 0;
    }

    // Halo — мягкие золотые искры вокруг нимба (реже)
    if (hatId === "halo") {
      this.haloTimer -= dt;
      if (this.haloTimer <= 0) {
        this.haloTimer = 0.22 + Math.random() * 0.28;
        if (!player.grounded || Math.random() < 0.35) {
          const ang = Math.random() * Math.PI * 2;
          const r = 7 + Math.random() * 3;
          const px = player.pos.x + Math.cos(ang) * r * 0.7;
          const py = player.pos.y - player.halfH - 7 + Math.sin(ang) * 3 * 0.5;
          const life = 0.55 + Math.random() * 0.3;
          this.particles.push({
            x: px,
            y: py,
            vx: (Math.random() - 0.5) * 14,
            vy: -12 - Math.random() * 18,
            life,
            maxLife: life,
            size: 1,
            color: Math.random() < 0.6 ? "#ffd23f" : "#fff8d6",
          });
        }
      }
    } else if (hatId !== "cosmic_crown") {
      this.haloTimer = 0;
    }

    // Легендарки — лёгкий след (cowboy пыль, crown золото)
    const isLegend = hatId === "crown" || hatId === "cowboy";
    if (isLegend) {
      this.legendTimer -= dt;
      if (this.legendTimer <= 0) {
        this.legendTimer = 0.18 + Math.random() * 0.12;
        const moving = Math.hypot(player.vel.x, player.vel.y) > 40 || !player.grounded;
        if (moving) {
          const isCounter = Math.random() < 0.5;
          const col = hatId === "crown" ? (isCounter ? "#ffd23f" : "#ffef9c") : (isCounter ? "#c98a3a" : "#8a5a2a");
          const life = 0.35 + Math.random() * 0.25;
          this.particles.push({
            x: player.pos.x + (Math.random() - 0.5) * 8,
            y: player.pos.y - player.halfH + (Math.random() - 0.5) * 4,
            vx: (Math.random() - 0.5) * 12 - player.vel.x * 0.05,
            vy: -8 - Math.random() * 12,
            life,
            maxLife: life,
            size: 1,
            color: col,
          });
        }
      }
    } else {
      this.legendTimer = 0;
    }
  }

  getTrail(): readonly TrailPoint[] {
    return this.trail;
  }

  getGhosts(): readonly Ghost[] {
    return this.ghosts;
  }

  getParticles(): readonly Particle[] {
    return this.particles;
  }

  getTexts(): readonly FloatText[] {
    return this.texts;
  }
}
