import { CONFIG } from "../config";
import type { LevelData } from "../level/types";
import type { PlayerBody } from "../physics/PlayerBody";
import type { CameraController } from "../systems/CameraController";
import type { FireWallSystem } from "../systems/FireWallSystem";
import type { TunnelDarkZoneController } from "../systems/TunnelDarkZoneController";
import { VisualRope } from "./VisualRope";
import { Effects } from "./Effects";
import { drawHat } from "../hats/HatRenderer";
import coinTextureUrl from "../assets/icons/icon_coin.png";

const COLORS = {
  // Единый контур 1px для всех объектов
  outline: "#111111",
  bg: "#14131a",
  tick: "#1e1c24",
  // Строгая палитра шахты — чистый пиксельный стиль
  darkStone: "#2c2d35",
  darkStoneLight: "#3e3f4a",
  darkStoneShadow: "#1e1f27",
  grayRock: "#555869",
  grayRockLight: "#6e6e80",
  grayRockShadow: "#3d3f4e",
  wood: "#6e472e",
  woodLight: "#8a5a3a",
  woodShadow: "#4e3220",
  rust: "#8a5a36",
  rustLight: "#a66a40",
  rustShadow: "#6b4630",
  // Мэппинг для платформ/земли — используем строгие цвета
  platformFill: "#555869",
  platformTop: "#6e6e80",
  platformShadow: "#3d3f4e",
  platformRockLight: "#6e6e80",
  platformRockDark: "#3d3f4e",
  platformStrata: "#4a4c5e",
  railDark: "#4e3220",
  railRust: "#8a5a36",
  railHighlight: "#a66a40",
  sleeper: "#6e472e",
  sleeperHl: "#8a5a3a",
  // Земля — тёмный камень — многослойные пласты 0.22.6
  groundFill: "#2c2d35",
  groundTop: "#3e3f4a",
  groundShadow: "#1e1f27",
  groundRock1: "#2c2d35",
  groundRock2: "#555869",
  groundRockDeep: "#1f2026",
  groundCrack: "#1e1f27",
  groundOre: "#6e472e",
  // Якоря — деревянные распорки с металлическим блоком-шкивом (pulley) — 0.22.0
  anchorFill: "#8f949e",
  anchorCore: "#c2c6d0",
  anchorEdge: "#5a5d68",
  anchorDead: "#2c2d35",
  anchorBeam: "#6e472e",
  anchorBeamHl: "#8a5a3a",
  anchorRing: "#8a5a36",
  anchorRingHl: "#a66a40",
  // Pulley metal — потёртый металл шкива
  pulleyMetal: "#8f949e",
  pulleyMetalHl: "#c2c6d0",
  pulleyMetalShadow: "#5a5d68",
  pulleyCenter: "#3d3f4e",
  pulleyBolt: "#1e1f27",
  pulleyRust: "#8a5a36",
  pulleyGlow: "rgba(160,170,185,0.18)",
  crystal: "#2ecc71",
  crystalEdge: "#ecfdf5",
  emerald: "#2ecc71",
  emeraldLight: "#6ee7a0",
  emeraldShadow: "#1a7a3f",
  emeraldGlow: "rgba(46,204,113,0.26)",
  ring: "#7ae0ff",
  ringFlash: "#ffffff",
  boostMark: "#ffd23f",
  coin: "#ffd23f",
  coinEdge: "#a8752a",
  // Шипы — сталагмиты
  spike: "#555869",
  spikeLight: "#7a5c3e",
  spikeTip: "#c2a07a",
  spikeRust: "#7a2e0a",
  spikeRustHl: "#9a4a1a",
  marker: "rgba(90, 74, 50, 0.32)",
  ceilingMarker: "#6ee7a8",
  bestFlag: "rgba(200, 180, 140, 0.55)",
  playerFill: "#ffcd75",
  playerEdge: "#1a1c2c",
  playerEye: "#1a1c2c",
  debugCross: "#f4f4f4",
  debugRadius: "rgba(244, 244, 244, 0.35)",
  debugVelocity: "#6ee7a8",
  fireDeep: "#3a1020",
  fireMid: "#a52a1e",
  fireHot: "#eb6b26",
  fireEdge: "#ffd23f",
};

// MINE_BG удалён — фон теперь монолитный градиент без столбов (гайд п.5)

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private scale = 1;
  private visualRope = new VisualRope();
  readonly effects = new Effects();
  private facing = 1;
  private lastFrameDt = 1 / 60;
  private elapsed = 0;
  private zoom = 1;
  private shakeAmp = 0;
  private sqX = 1;
  private sqY = 1;
  private flashT = 0;
  private impulseShake = 0;
  private hidePlayer = false;
  private markerFlashes = new Map<number, number>();
  private skinFill = COLORS.playerFill;
  private hatId: string | null = null;
  private coinImg: HTMLImageElement | null = null;
  private coinImgLoading = false;
  private grainTile: HTMLCanvasElement | null = null;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;
  }

  resize(): { viewW: number; viewH: number } {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.ctx.imageSmoothingEnabled = false;
    const compact = window.innerWidth < CONFIG.render.mobileMaxScreenWidth;
    this.scale = compact
      ? CONFIG.render.mobileZoom
      : Math.max(
          1,
          Math.floor(
            Math.min(
              this.canvas.width / CONFIG.render.baseWidth,
              this.canvas.height / CONFIG.render.baseHeight
            )
          )
        );
    return {
      viewW: this.canvas.width / this.scale,
      viewH: this.canvas.height / this.scale,
    };
  }

  getScale(): number {
    return this.scale;
  }

  render(
    level: LevelData,
    player: PlayerBody,
    cam: CameraController,
    tension: number,
    frameDt: number,
    debugVisible: boolean,
    firewall: FireWallSystem,
    elapsed: number,
    bestX: number | null,
    darkZone?: TunnelDarkZoneController
  ): void {
    this.lastFrameDt = frameDt;
    this.elapsed += frameDt;
    this.visualRope.update(frameDt, tension);
    this.updatePanicFx(player, firewall, frameDt, darkZone);
    this.recoverSquash(frameDt);
    this.updateDeathFx(frameDt);
    this.updateMarkerFlashes(frameDt);

    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, cw, ch);

    this.applyWorldTransform(cam);

    const dzProgTmp = darkZone ? darkZone.progress : 0;
    const hideExternals = dzProgTmp > 0.25;

    // Пещерный фон с параллаксом — за всем, до маркеров
    if (!hideExternals) {
      this.drawMineBackground(level, cam);
    }

    if (!hideExternals) {
      this.drawTicks(level, cam);
      this.drawMarkers(level, cam);
    }
    // Провалы / ямы — тёмная бездна между сегментами земли
    if (!hideExternals) {
      this.drawPitAbyss(level, cam);
    }
    // В тёмной зоне видны только стены тоннеля и его воронка, внешние платформы/якоря скрыты
    this.drawSolids(level, darkZone);
    if (!hideExternals) {
      this.drawGroundFog(level, cam);
    }
    this.drawTunnelFunnels(level);
    if (!hideExternals) {
      this.drawWebs(level);
    }
    // Монеты: в тёмной зоне база скрыта, видимы только через glow поверх темноты
    if (!hideExternals) {
      this.drawCoins(level);
    }
    if (!hideExternals) {
      this.drawRings(level);
      if (bestX !== null) this.drawBestFlag(bestX, level);
      this.drawAnchors(level, player, debugVisible);
      this.drawHazards(level);
      this.drawFireWall(firewall, level, elapsed);
      this.drawFireVignette(player, cam, firewall);
    }
    // Tunnel Dark Zone: атмосферное затемнение + свет
    const dzActive = darkZone ? darkZone.active : false;
    const dzProgress = darkZone ? darkZone.progress : 0;
    const tunnelActive = (player as any).tunnelActive;
    if (tunnelActive || dzActive || dzProgress > 0.01) {
      this.drawCaveDarkness(player, cam, darkZone);
    }
    // В тёмной зоне — подсветка монет и граней тоннеля поверх темноты (видны вне радиуса игрока)
    if (dzActive || dzProgress > 0.01) {
      this.drawTunnelDarkZoneGlows(level, cam, darkZone!);
      this.drawTunnelEdgeGlow(level, cam, darkZone!);
      this.drawDarkZoneVignette(darkZone!, cam);
    }
    if (!this.hidePlayer) {
      this.drawTrail();
      if (player.attached && player.anchor) {
        this.visualRope.draw(ctx, player.anchor, player.pos, tension, player.ropeLength);
      }
      if (debugVisible) {
        this.drawDebugVectors(player);
      }
      this.drawGhosts(player);
      this.drawPlayer(player);
    }
    if (!hideExternals) {
      this.drawAmbientSteam();
      this.drawAmbientDust(cam);
    }
    this.drawParticles();
    this.drawTexts();
    this.drawOffScreenMarker(player, cam);
    if (this.flashT > 0) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = (this.flashT / CONFIG.juice.deathFlashLife) * 0.55;
      ctx.fillStyle = "#ffd9a0";
      ctx.fillRect(0, 0, cw, ch);
      ctx.globalAlpha = 1;
    }
  }

  onDeathFx(x: number, y: number): void {
    this.effects.onDeath(x, y);
    this.flashT = CONFIG.juice.deathFlashLife;
    this.impulseShake = CONFIG.juice.deathShakePx;
    this.hidePlayer = true;
  }

  resetFxState(): void {
    this.sqX = 1;
    this.sqY = 1;
    this.flashT = 0;
    this.impulseShake = 0;
    this.hidePlayer = false;
    this.markerFlashes.clear();
  }

  onMarkerCross(index: number): void {
    this.markerFlashes.set(index, CONFIG.juice.markerFlashTotal);
  }

  setSkin(fill: string): void {
    this.skinFill = fill;
  }

  setHat(hatId: string | null): void {
    this.hatId = hatId;
  }

  private updateMarkerFlashes(dt: number): void {
    for (const [k, v] of this.markerFlashes) {
      const nv = v - dt;
      if (nv <= 0) this.markerFlashes.delete(k);
      else this.markerFlashes.set(k, nv);
    }
  }

  private updateDeathFx(dt: number): void {
    if (this.flashT > 0) {
      this.flashT = Math.max(0, this.flashT - dt);
    }
    if (this.impulseShake > 0.01) {
      this.impulseShake *= Math.exp(-CONFIG.juice.deathShakeDecay * dt);
    } else {
      this.impulseShake = 0;
    }
  }

  private updatePanicFx(
    player: PlayerBody,
    firewall: FireWallSystem,
    dt: number,
    darkZone?: TunnelDarkZoneController
  ): void {
    const f = CONFIG.firewall;
    const j = CONFIG.juice;
    const gap = player.pos.x - firewall.x;
    let panic = 0;
    if (firewall.active && gap < f.warnGap) {
      panic = (f.warnGap - gap) / (f.warnGap - j.fireZoomNearGap);
      panic = Math.min(1, Math.max(0, panic));
    }
    const k = 1 - Math.exp(-j.fireZoomLerpRate * dt);
    // Fire zoom target
    const fireTarget = 1 + (j.fireZoomMax - 1) * panic;
    // Tunnel Dark Zone zoom имеет приоритет (1.65 vs 1.07)
    if (darkZone && (darkZone.active || darkZone.progress > 0.01)) {
      // Контроллер уже плавно лерпит currentZoom 1→1.65 за 0.38с (аналог DOTween)
      // Рендер напрямую следует за контроллером, без двойного сглаживания
      const dzZoom = darkZone.currentZoom;
      // Плавный переход между fire и darkZone по progress
      const p = darkZone.progress;
      const target = fireTarget * (1 - p) + dzZoom * p;
      // Быстрый lerp к target (rate как у darkZone)
      const dzK = 1 - Math.exp(-(CONFIG as any).tunnelDarkZone.zoomLerpRate * dt);
      this.zoom += (target - this.zoom) * dzK;
    } else {
      this.zoom += (fireTarget - this.zoom) * k;
    }
    this.shakeAmp += (j.fireShakeMaxPx * panic - this.shakeAmp) * k;
  }

  onPlayerImpact(imp: { nx: number; ny: number; speed: number }): void {
    const j = CONFIG.juice;
    let t =
      (imp.speed - j.squashMinImpact) /
      (j.squashFullImpact - j.squashMinImpact);
    t = Math.min(1, Math.max(0, t));
    const a = j.squashAmount * t;
    if (imp.ny !== 0) {
      this.sqX *= 1 + a;
      this.sqY *= 1 - a;
    } else {
      this.sqX *= 1 - a;
      this.sqY *= 1 + a;
    }
    this.sqX = Math.min(
      CONFIG.juice.squashScaleMax,
      Math.max(CONFIG.juice.squashScaleMin, this.sqX)
    );
    this.sqY = Math.min(
      CONFIG.juice.squashScaleMax,
      Math.max(CONFIG.juice.squashScaleMin, this.sqY)
    );
  }

  private recoverSquash(dt: number): void {
    const k = 1 - Math.exp(-CONFIG.juice.squashRecoveryRate * dt);
    this.sqX += (1 - this.sqX) * k;
    this.sqY += (1 - this.sqY) * k;
    if (Math.abs(this.sqX - 1) < 0.002) this.sqX = 1;
    if (Math.abs(this.sqY - 1) < 0.002) this.sqY = 1;
  }

  private drawOffScreenMarker(
    player: PlayerBody,
    cam: CameraController
  ): void {
    const cw = this.canvas.width;
    const effScale = this.scale * this.zoom;
    const top = cam.y - this.canvas.height / effScale / 2;
    if (player.pos.y >= top) return;

    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const sx = (player.pos.x - cam.x) * effScale + cw / 2;
    const mx = Math.max(4 * this.scale, Math.min(cw - 4 * this.scale, sx));
    const hw = 3.5 * this.scale;
    const y0 = 5 * this.scale;
    const y1 = 13 * this.scale;
    ctx.fillStyle = COLORS.ceilingMarker;
    ctx.beginPath();
    ctx.moveTo(mx - hw, y0);
    ctx.lineTo(mx + hw, y0);
    ctx.lineTo(mx, y1);
    ctx.closePath();
    ctx.fill();
    this.applyWorldTransform(cam);
  }

  private drawCaveDarkness(
    player: PlayerBody,
    cam: CameraController,
    darkZone?: TunnelDarkZoneController
  ): void {
    const isDarkZone = darkZone && (darkZone.active || darkZone.progress > 0.01);
    const tunnelActive = (player as any).tunnelActive;
    if (!tunnelActive && !isDarkZone) return;
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const effScale = this.scale * this.zoom;
    // В тёмной зоне — глубокая темнота 0.94 и узкий радиус 62 (атмосферно, только точечный свет)
    const darkness = isDarkZone ? darkZone!.darkness : ((CONFIG as any).cave?.darkness ?? 0.92);
    const worldRadius = isDarkZone
      ? darkZone!.lightRadius
      : ((CONFIG as any).cave?.lightRadius ?? 78);
    const radius = worldRadius * effScale;
    const sx = (player.pos.x - cam.x) * effScale + cw / 2;
    const sy = (player.pos.y - cam.y) * effScale + ch / 2;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Скрываем все внешние объекты вне тоннеля — весь экран заливаем темнотой
    ctx.fillStyle = `rgba(0,0,0,${darkness})`;
    ctx.fillRect(0, 0, cw, ch);
    // Мягкая виньетка освещения 0.22.9 — радиальный градиент без резкого круга, центр прозрачный, края плавно в темноту
    const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
    grad.addColorStop(0, "rgba(0,0,0,1)");
    grad.addColorStop(0.22, "rgba(0,0,0,0.96)");
    grad.addColorStop(0.45, "rgba(0,0,0,0.68)");
    grad.addColorStop(0.70, "rgba(0,0,0,0.28)");
    grad.addColorStop(0.88, "rgba(0,0,0,0.06)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(sx, sy, radius, 0, Math.PI * 2);
    ctx.fill();
    // Внешний мягкий ореол 0.22.10 — вокруг игрока фон не полностью затемнён, каменная стена с текстурой видна faint
    {
      const outerR = radius * 1.85;
      const outerGrad = ctx.createRadialGradient(sx, sy, radius * 0.82, sx, sy, outerR);
      outerGrad.addColorStop(0, "rgba(0,0,0,0.42)");
      outerGrad.addColorStop(0.45, "rgba(0,0,0,0.18)");
      outerGrad.addColorStop(0.75, "rgba(0,0,0,0.06)");
      outerGrad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.arc(sx, sy, outerR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = "source-over";
    this.applyWorldTransform(cam);
  }

  private drawTunnelDarkZoneGlows(
    level: LevelData,
    cam: CameraController,
    darkZone: TunnelDarkZoneController
  ): void {
    // Точечный свет / свечение от монет (Coin Glow) — видно даже вне радиуса игрока
    const ctx = this.ctx;
    const alpha = darkZone.coinGlowAlpha;
    if (alpha <= 0.01) return;
    const radius = (CONFIG as any).tunnelDarkZone.coinGlowRadius ?? 14;
    ctx.save();
    for (const c of level.coins) {
      if (c.taken) continue;
      // В тёмной зоне светятся только монеты внутри тоннеля
      const tunnels = (level as any).tunnels as import("../level/types").Tunnel[] | undefined;
      let insideTunnel = false;
      if (tunnels) {
        for (const t of tunnels) {
          if (c.x >= t.x && c.x <= t.x + t.w && c.y >= t.y && c.y <= t.y + t.h) {
            insideTunnel = true;
            break;
          }
        }
      }
      if (!insideTunnel) continue;
      // Проверяем видимость в камере чтобы не рисовать за экраном
      const dx = c.x - cam.x;
      const dy = c.y - cam.y;
      if (Math.abs(dx) > cam.viewW / 2 + 40 || Math.abs(dy) > cam.viewH / 2 + 40) continue;
      const sx = c.x;
      const sy = c.y;
      // Внешнее мягкое свечение
      const grad = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius);
      grad.addColorStop(0, `rgba(255, 210, 63, ${alpha})`);
      grad.addColorStop(0.35, `rgba(255, 210, 63, ${alpha * 0.45})`);
      grad.addColorStop(0.7, `rgba(255, 210, 63, ${alpha * 0.12})`);
      grad.addColorStop(1, "rgba(255, 210, 63, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
      // Внутреннее ядро — монета (текстура), поверх свечения
      const useImg = this.coinImg && this.coinImg.complete && this.coinImg.naturalWidth > 0;
      if (useImg) {
        const r = CONFIG.gameplay.coinRadius;
        const size = r * 2.4;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.coinImg!, sx - size / 2, sy - size / 2, size, size);
      } else {
        ctx.fillStyle = `rgba(255, 240, 140, ${Math.min(0.95, alpha + 0.28)})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawTunnelEdgeGlow(
    level: LevelData,
    cam: CameraController,
    darkZone: TunnelDarkZoneController
  ): void {
    // 0.22.8 — светлые/серо-голубые канты убраны, стены монолит #2c2d35 контур #111, не горят автономно
    // Оставлена только тень, чтобы границы не светились в темноте; перекрытие темнотой корректное
    const ctx = this.ctx;
    const alpha = darkZone.edgeGlowAlpha;
    if (alpha <= 0.01) return;
    // Ранее здесь рисовались светлые линии rgba(200,210,255) на верхней/нижней кромке — убраны по ТЗ
    // Теперь стены тоннеля — монолитный тёмный камень #2c2d35 с редкими деревянными креплениями #6e472e (см. isTunnelWall)
    // и корректно перекрываются общим слоем темноты (drawCaveDarkness), без автономного свечения
    void level;
    void cam;
    void ctx;
    void alpha;
  }

  private drawDarkZoneVignette(darkZone: TunnelDarkZoneController, cam?: CameraController): void {
    const alpha = darkZone.vignetteAlpha;
    if (alpha <= 0.01) return;
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    // Мягкая виньетка 0.22.9 — радиальный градиент центр прозрачный → края плавно в темноту, без резких границ
    const grad = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.18, cw / 2, ch / 2, Math.max(cw, ch) * 0.82);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(0.32, "rgba(0,0,0,0)");
    grad.addColorStop(0.58, `rgba(0,0,0,${alpha * 0.32})`);
    grad.addColorStop(0.78, `rgba(0,0,0,${alpha * 0.72})`);
    grad.addColorStop(1, `rgba(0,0,0,${alpha})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
    if (cam) this.applyWorldTransform(cam);
  }

  private drawTrail(): void {
    const tr = this.effects.getTrail();
    if (tr.length < 2) return;
    const ctx = this.ctx;
    for (let i = 0; i < tr.length - 1; i++) {
      const a = 1 - i / tr.length;
      ctx.strokeStyle = `rgba(244, 244, 244, ${(a * a * 0.5).toFixed(3)})`;
      ctx.lineWidth = Math.max(1, 3 * a);
      ctx.beginPath();
      ctx.moveTo(tr[i].x, tr[i].y);
      ctx.lineTo(tr[i + 1].x, tr[i + 1].y);
      ctx.stroke();
    }
    ctx.lineWidth = 1;
  }

  private drawGhosts(player: PlayerBody): void {
    const ghosts = this.effects.getGhosts();
    if (ghosts.length === 0) return;
    const ctx = this.ctx;
    const j = CONFIG.juice;
    for (const g of ghosts) {
      const a = (g.life / j.ghostLife) ** 1.5 * j.ghostAlpha;
      ctx.fillStyle = `rgba(179, 227, 255, ${a.toFixed(3)})`;
      ctx.fillRect(
        g.x - player.halfW,
        g.y - player.halfH,
        player.halfW * 2,
        player.halfH * 2
      );
    }
  }

  private drawParticles(): void {
    const particles = this.effects.getParticles();
    if (particles.length === 0) return;
    const ctx = this.ctx;
    for (const p of particles) {
      ctx.globalAlpha = p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawAmbientSteam(): void {
    const amb = CONFIG.ambient;
    if (!amb.enabled || !amb.pitSteam.enabled) return;
    const steam = this.effects.getAmbient().steam;
    if (steam.length === 0) return;
    const ctx = this.ctx;
    for (const p of steam) {
      const t = p.life / p.maxLife;
      const fadeIn = Math.min(1, (1 - t) * 6);
      const a = p.alpha * fadeIn * t * 0.9;
      if (a <= 0.003) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawAmbientDust(cam: CameraController): void {
    const amb = CONFIG.ambient;
    if (!amb.enabled || !amb.dust.enabled) return;
    const dust = this.effects.getAmbient().dust;
    if (dust.length === 0) return;
    const ctx = this.ctx;
    const d = amb.dust;
    const effScale = this.scale * this.zoom;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    // Легкий параллакс к камере: смещение точки относительно мира
    const px = cam.x * (1 - d.parallax);
    const py = cam.y * (1 - d.parallax);
    for (const p of dust) {
      const sx = (p.x - px - cam.x) * effScale + cw / 2;
      const sy = (p.y - py - cam.y) * effScale + ch / 2;
      if (sx < -8 || sx > cw + 8 || sy < -8 || sy > ch + 8) continue;
      const twinkle = 0.7 + 0.3 * Math.sin(this.elapsed * 1.6 + p.wobblePhase);
      ctx.globalAlpha = p.alpha * twinkle;
      ctx.fillStyle = d.color;
      ctx.fillRect(Math.round(sx), Math.round(sy), d.size, d.size);
    }
    ctx.globalAlpha = 1;
  }

  private drawGroundFog(level: LevelData, cam: CameraController): void {
    const fog = CONFIG.ambient.groundFog;
    if (!CONFIG.ambient.enabled || !fog.enabled) return;
    const ctx = this.ctx;
    const gy = level.groundY;
    const h = fog.heightAboveGround;
    if (gy < cam.y - cam.viewH || gy - h > cam.y + cam.viewH) return;
    const sway = Math.sin(this.elapsed * 0.7) * fog.driftY;
    const grad = ctx.createLinearGradient(0, gy - h - sway, 0, gy);
    grad.addColorStop(0, `rgba(143,133,121,${fog.topAlpha})`);
    grad.addColorStop(0.55, `rgba(143,133,121,${(fog.alpha * 0.45).toFixed(3)})`);
    grad.addColorStop(1, `rgba(143,133,121,${fog.alpha.toFixed(3)})`);
    ctx.fillStyle = grad;
    const left = cam.x - cam.viewW / 2 - 40;
    const right = cam.x + cam.viewW / 2 + 40;
    ctx.fillRect(left, gy - h - sway, right - left, h + sway);
  }

  private drawTexts(): void {
    const texts = this.effects.getTexts();
    if (texts.length === 0) return;
    const j = CONFIG.juice;
    const ctx = this.ctx;
    ctx.font = "8px monospace";
    for (const t of texts) {
      ctx.globalAlpha = t.life / j.floatTextLife;
      ctx.fillStyle = COLORS.coin;
      ctx.fillText("+1", t.x - 4, t.y);
    }
    ctx.globalAlpha = 1;
  }

  private drawMarkers(level: LevelData, cam: CameraController): void {
    const ctx = this.ctx;
    const step = 100 * CONFIG.gameplay.pxPerMeter;
    const j = CONFIG.juice;
    ctx.font = "8px monospace";
    const hw = cam.viewW / 2 + 600;
    const viewLeft = cam.x - hw;
    const viewRight = cam.x + hw;
    const startIdx = Math.max(
      1,
      Math.ceil((viewLeft - level.spawn.x) / step)
    );
    const endIdx = Math.floor((viewRight - level.spawn.x) / step);
    const end = Math.min(endIdx, Math.floor((level.width - level.spawn.x) / step));
    for (let i = startIdx; i <= end; i++) {
      const x = level.spawn.x + i * step;
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = COLORS.marker;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, level.groundY);
      ctx.stroke();

      const flashLeft = this.markerFlashes.get(i);
      if (flashLeft !== undefined) {
        const e = j.markerFlashTotal - flashLeft;
        const on =
          e < j.markerFlashOn ||
          (e >= j.markerFlashPeriod &&
            e < j.markerFlashPeriod + j.markerFlashOn);
        if (on) {
          ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, level.groundY);
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);
      ctx.fillStyle = COLORS.marker;
      ctx.fillText(
        `${Math.round((x - level.spawn.x) / CONFIG.gameplay.pxPerMeter)}m`,
        x + 4,
        84
      );
    }
    ctx.lineWidth = 1;
  }

  private ensureCoinImg(): void {
    if (this.coinImg || this.coinImgLoading) return;
    this.coinImgLoading = true;
    const img = new Image();
    img.src = coinTextureUrl;
    (img as any).decoding = "async";
    img.onload = () => { this.coinImg = img; };
    img.onerror = () => { this.coinImgLoading = false; };
    // force load even if cached
    if (img.complete && img.naturalWidth) this.coinImg = img;
  }
  private drawCoins(level: LevelData): void {
    this.ensureCoinImg();
    const ctx = this.ctx;
    const r = CONFIG.gameplay.coinRadius;
    const useImg = this.coinImg && this.coinImg.complete && this.coinImg.naturalWidth > 0;
    const size = r * 2.4; // coins 11 -> ~26.4 world px (x1.6 к 0.19.0)
    for (const c of level.coins) {
      if (c.taken) continue;
      if (useImg) {
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(this.coinImg!, c.x - size / 2, c.y - size / 2, size, size);
      } else {
        ctx.fillStyle = COLORS.coin;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = COLORS.coinEdge;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = COLORS.coinEdge;
        ctx.fillRect(c.x - r * 0.2, c.y - r * 0.6, r * 0.4, r * 0.4);
        ctx.lineWidth = 1;
      }
    }
  }

  private drawRings(level: LevelData): void {
    const ctx = this.ctx;
    const outer = CONFIG.rings.outerRadius;
    const inner = CONFIG.rings.innerRadius;
    for (const r of level.rings) {
      if (r.used && r.flash <= 0) continue;
      const alpha = r.used ? r.flash : 0.45 + Math.sin(this.elapsed * 3 + r.x) * 0.15;
      ctx.strokeStyle = r.used
        ? `rgba(255, 255, 255, ${alpha})`
        : `rgba(122, 224, 255, ${alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(r.x, r.y, outer, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(122, 224, 255, ${alpha * 0.4})`;
      ctx.beginPath();
      ctx.arc(r.x, r.y, inner, 0, Math.PI * 2);
      ctx.stroke();
      if (r.flash > 0) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${r.flash * 0.8})`;
        ctx.beginPath();
        ctx.arc(r.x, r.y, outer + (1 - r.flash) * 20, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.lineWidth = 1;
    }
  }

  private drawHazards(level: LevelData): void {
    const ctx = this.ctx;
    const hash = (n: number): number => {
      const s = Math.sin(n * 127.1) * 43758.5453;
      return s - Math.floor(s);
    };
    for (const h of level.hazards) {
      const teeth = Math.max(2, Math.floor(h.w / 10));
      const tw = h.w / teeth;
      for (let i = 0; i < teeth; i++) {
        const x0 = h.x + i * tw;
        const cx = x0 + tw / 2;
        const hVar = hash(h.x * 0.3 + i * 19.7);
        const peakH = 10 + hVar * 8; // 10-18px
        const baseY = h.y + h.h;
        const tipY = h.y - (peakH - h.h);
        const baseW = tw * 0.86;
        const tipX = cx;

        // Выбор: 60% сталагмит (серая порода), 40% ржавая пика
        const isRust = hash(h.x * 0.5 + i * 47.3) > 0.6;
        const baseCol = isRust ? COLORS.rust : COLORS.grayRock;
        const lightCol = isRust ? COLORS.rustLight : COLORS.grayRockLight;
        const shadowCol = isRust ? COLORS.rustShadow : COLORS.grayRockShadow;

        // Контур 1px #111 вокруг всего шипа
        ctx.fillStyle = COLORS.outline;
        ctx.beginPath();
        ctx.moveTo(x0 + (tw - baseW) * 0.5 - 1, baseY + 1);
        ctx.lineTo(tipX, tipY - 1);
        ctx.lineTo(x0 + (tw + baseW) * 0.5 + 1, baseY + 1);
        ctx.closePath();
        ctx.fill();

        // Тело
        ctx.fillStyle = baseCol;
        ctx.beginPath();
        ctx.moveTo(x0 + (tw - baseW) * 0.5, baseY);
        ctx.lineTo(tipX, tipY);
        ctx.lineTo(x0 + (tw + baseW) * 0.5, baseY);
        ctx.closePath();
        ctx.fill();

        // Светлый верх 20% — плоская верхушка
        const hlH = Math.max(2, Math.ceil(peakH * 0.2));
        ctx.fillStyle = lightCol;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(tipX - 1.5, tipY + hlH);
        ctx.lineTo(tipX + 1.5, tipY + hlH);
        ctx.closePath();
        ctx.fill();

        // Теневой низ 20%
        ctx.fillStyle = shadowCol;
        ctx.fillRect(x0 + (tw - baseW) * 0.5, baseY - 2, baseW, 2);

        // 1px блик на острие
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(tipX, tipY, 1, 1);
      }
    }
  }

  private drawBestFlag(bestX: number, level: LevelData): void {
    const ctx = this.ctx;
    const top = level.deathY - 320;
    ctx.strokeStyle = COLORS.bestFlag;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(bestX, top);
    ctx.lineTo(bestX, level.deathY - 240);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = COLORS.bestFlag;
    ctx.font = "8px monospace";
    ctx.fillText("BEST", bestX + 3, top - 3);
  }

  private drawFireWall(
    fw: FireWallSystem,
    level: LevelData,
    elapsed: number
  ): void {
    const f = CONFIG.firewall;
    const ctx = this.ctx;
    const w = f.visualWidth;
    const x1 = fw.x;
    const x0 = x1 - w;
    const flicker = Math.sin(elapsed * 7) + Math.sin(elapsed * 13) * 0.5;

    const grad = ctx.createLinearGradient(x0, 0, x1, 0);
    grad.addColorStop(0, COLORS.fireDeep);
    grad.addColorStop(0.55, COLORS.fireMid);
    grad.addColorStop(0.85, COLORS.fireHot);
    grad.addColorStop(1, COLORS.fireEdge);
    ctx.fillStyle = grad;
    ctx.fillRect(x0, 0, w + flicker, level.height);

    for (let i = 0; i < 42; i++) {
      const seed = i * 97.31;
      const life = (seed * 13.7 + elapsed * (30 + (i % 5) * 18)) % level.height;
      const ex = x1 - ((seed * 7.9) % (w * 0.7));
      const ey = level.height - life;
      const size = i % 3 === 0 ? 2 : 1;
      ctx.fillStyle = i % 4 === 0 ? COLORS.fireEdge : COLORS.fireHot;
      ctx.fillRect(ex, ey, size, size);
    }

    ctx.fillStyle = COLORS.fireEdge;
    ctx.fillRect(x1 - 2 + flicker * 0.5, 0, 2, level.height);
  }

  private drawFireVignette(
    player: PlayerBody,
    cam: CameraController,
    fw: FireWallSystem
  ): void {
    const gap = player.pos.x - fw.x;
    const warn = CONFIG.firewall.warnGap;
    if (!fw.active || gap >= warn) return;

    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const panic = Math.min(1, Math.max(0, (1 - gap / warn)));
    const alpha = Math.min(0.55, panic * 0.55);

    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const grad = ctx.createLinearGradient(0, 0, cw * 0.35, 0);
    grad.addColorStop(0, `rgba(228, 59, 44, ${alpha})`);
    grad.addColorStop(1, "rgba(228, 59, 44, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw * 0.35, ch);

    const j = CONFIG.juice;
    const pulse =
      0.72 + 0.28 * Math.sin(this.elapsed * Math.PI * 2 * j.fireVignettePulseHz);
    const rim = Math.min(0.65, panic * panic * 0.7 * pulse);
    if (rim > 0.01) {
      const vg = ctx.createRadialGradient(
        cw / 2,
        ch / 2,
        Math.min(cw, ch) * 0.32,
        cw / 2,
        ch / 2,
        Math.max(cw, ch) * 0.62
      );
      vg.addColorStop(0, "rgba(110, 10, 18, 0)");
      vg.addColorStop(1, `rgba(150, 16, 26, ${rim.toFixed(3)})`);
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, cw, ch);
    }

    this.applyWorldTransform(cam);
  }

  private applyWorldTransform(cam: CameraController): void {
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const effScale = this.scale * this.zoom;
    const shakeTotal = this.shakeAmp + this.impulseShake;
    const shx =
      (Math.sin(this.elapsed * CONFIG.juice.fireShakeFreq) * 0.6 +
        Math.sin(this.elapsed * CONFIG.juice.fireShakeFreq * 2.13 + 1.7) * 0.4) *
      shakeTotal;
    const shy =
      (Math.cos(this.elapsed * CONFIG.juice.fireShakeFreq * 1.31) * 0.6 +
        Math.cos(this.elapsed * CONFIG.juice.fireShakeFreq * 2.71 + 0.9) * 0.4) *
      shakeTotal;
    const pixelSnap =
      Number.isInteger(this.scale) && this.zoom === 1 && shakeTotal < 0.01;
    const tx = -cam.x * effScale + cw / 2 + shx * this.scale;
    const ty = -cam.y * effScale + ch / 2 + shy * this.scale;
    this.ctx.setTransform(
      effScale,
      0,
      0,
      effScale,
      pixelSnap ? Math.round(tx) : tx,
      pixelSnap ? Math.round(ty) : ty
    );
  }

  private ensureGrainTile(): HTMLCanvasElement {
    if (this.grainTile) return this.grainTile;
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, 256, 256);
    const h = (n: number): number => {
      const s = Math.sin(n * 127.1) * 43758.5453;
      return s - Math.floor(s);
    };
    ctx.fillStyle = "rgba(255,255,255,0.016)";
    for (let x = 0; x < 256; x += 24) {
      for (let y = 0; y < 256; y += 24) {
        if (h(x * 0.71 + y * 0.93) > 0.66) ctx.fillRect(Math.round(x + h(y) * 8), Math.round(y + h(x) * 8), 1, 1);
      }
    }
    ctx.fillStyle = "rgba(180,160,140,0.011)";
    for (let x = 0; x < 256; x += 32) {
      for (let y = 0; y < 256; y += 32) {
        if (h(x * 0.83 + y * 0.71) > 0.72) ctx.fillRect(Math.round(x + h(y * 1.3) * 6), Math.round(y + h(x * 1.3) * 6), 1, 1);
      }
    }
    this.grainTile = c;
    return c;
  }

  private drawMineBackground(level: LevelData, cam: CameraController): void {
    // 0.22.12 — без тайла
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const grad = ctx.createLinearGradient(0, 0, 0, ch);
    grad.addColorStop(0, "#1e1f27");
    grad.addColorStop(1, "#0f1218");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);
    // grain — запечённый тайл (было 7000 fillRect/кадр)
    const grain = this.ensureGrainTile();
    ctx.imageSmoothingEnabled = false;
    for (let gx = 0; gx < cw; gx += 256) {
      for (let gy = 0; gy < ch; gy += 256) {
        ctx.drawImage(grain, gx, gy);
      }
    }
    const parallax = 0.15;
    const effScale = this.scale * this.zoom;
    const bgWorldX = cam.x * parallax;
    const viewW = cw / effScale;
    const hash = (n: number): number => {
      const s = Math.sin(n * 127.1) * 43758.5453;
      return s - Math.floor(s);
    };
    // Дальний слой — крупные тени колонн/сводов, медленный параллакс
    {
      const bg = CONFIG.background.far;
      const layerX = cam.x * bg.parallax;
      const step = bg.pillarStep;
      const firstK = Math.floor((layerX - viewW / 2 - step) / step);
      const lastK = Math.ceil((layerX + viewW / 2 + step) / step);
      for (let k = firstK; k <= lastK; k++) {
        if (hash(k * 3.07) < 0.4) continue;
        const xWorld = k * step + (hash(k * 1.37) - 0.5) * 90;
        const w = bg.pillarW + (hash(k * 0.77) - 0.5) * 16;
        const screenX = (xWorld - layerX) * effScale + cw / 2;
        if (screenX < -w * effScale || screenX > cw + w * effScale) continue;
        const alpha = bg.pillarAlpha * (0.7 + hash(k * 2.19) * 0.6);
        ctx.fillStyle = `rgba(24,24,34,${alpha.toFixed(3)})`;
        ctx.fillRect(Math.round(screenX - (w / 2) * effScale), 0, Math.round(w * effScale), ch);
        ctx.fillStyle = `rgba(44,46,60,${(alpha * 0.5).toFixed(3)})`;
        ctx.fillRect(Math.round(screenX - (w / 2) * effScale), 0, Math.round(1 * effScale), ch);
      }
    }
    // тихая кладка 64×28 alpha 0.015-0.03 — заполняет пустоту, почти градиент
    {
      const texStep = 64;
      const texH = 28;
      const firstTX = Math.floor((bgWorldX - viewW / 2 - texStep) / texStep) * texStep;
      const lastTX = Math.ceil((bgWorldX + viewW / 2 + texStep) / texStep) * texStep;
      for (let tx = firstTX; tx < lastTX; tx += texStep) {
        for (let ty = 0; ty < ch; ty += texH) {
          if (hash(tx * 0.21 + ty * 0.33) < 0.35) continue;
          const alpha = 0.015 + hash(tx * 0.7 + ty * 0.31) * 0.015;
          const screenX = (tx - bgWorldX) * effScale + cw / 2;
          if (screenX < -80 || screenX > cw + 80) continue;
          ctx.fillStyle = `rgba(68,66,78,${alpha.toFixed(3)})`;
          ctx.fillRect(Math.round(screenX), Math.round(ty), Math.round(texStep * effScale), Math.round(texH * effScale));
          ctx.fillStyle = `rgba(90,88,100,${(alpha * 0.32).toFixed(3)})`;
          ctx.fillRect(Math.round(screenX), Math.round(ty), Math.round(texStep * effScale), Math.round(1 * effScale));
        }
      }
    }
    // своды — оптимизировано
    {
      const step = 380;
      const firstK = Math.floor((bgWorldX - viewW / 2 - step) / step);
      const lastK = Math.ceil((bgWorldX + viewW / 2 + step) / step);
      for (let k = firstK; k <= lastK; k++) {
        if (hash(k * 1.71) < 0.45) continue;
        const xWorld = k * step + (hash(k * 2.31) - 0.5) * 60;
        const alpha = 0.09 + hash(k * 0.71) * 0.07;
        const w = 180 + (hash(k * 1.51) - 0.5) * 54;
        const h = 62 + (hash(k * 1.73) - 0.5) * 18;
        const screenX = (xWorld - bgWorldX) * effScale + cw / 2;
        const screenY = ch * 0.28 + hash(k * 1.91) * ch * 0.22;
        if (screenX < -200 || screenX > cw + 200) continue;
        ctx.fillStyle = `rgba(60,62,78,${alpha.toFixed(3)})`;
        ctx.fillRect(Math.round(screenX - (w / 2) * effScale), Math.round(screenY), Math.round(w * effScale), Math.round(h * effScale));
        ctx.fillStyle = `rgba(80,82,98,${(alpha * 0.35).toFixed(3)})`;
        ctx.fillRect(Math.round(screenX - (w / 2) * effScale), Math.round(screenY), Math.round(w * effScale), Math.round(1 * effScale));
      }
    }
    {
      const step = 420;
      const firstK = Math.floor((bgWorldX - viewW / 2 - step) / step);
      const lastK = Math.ceil((bgWorldX + viewW / 2 + step) / step);
      for (let k = firstK; k <= lastK; k++) {
        if (hash(k * 1.93) < 0.45) continue;
        const xWorld = k * step + (hash(k * 2.13) - 0.5) * 50;
        const alpha = 0.11 + hash(k * 0.93) * 0.09;
        const w = 96 + (hash(k * 1.61) - 0.5) * 28;
        const hh = 3 + Math.floor((hash(k * 1.83) - 0.5) * 2);
        const screenX = (xWorld - bgWorldX) * effScale + cw / 2;
        const screenY = ch * 0.52 + hash(k * 1.33) * ch * 0.18;
        if (screenX < -130 || screenX > cw + 130) continue;
        ctx.fillStyle = `rgba(110,71,46,${alpha.toFixed(3)})`;
        ctx.fillRect(Math.round(screenX - (w / 2) * effScale), Math.round(screenY), Math.round(w * effScale), Math.round(hh * effScale));
        ctx.fillStyle = `rgba(138,90,58,${(alpha * 0.45).toFixed(3)})`;
        ctx.fillRect(Math.round(screenX - (w / 2) * effScale), Math.round(screenY), Math.round(w * effScale), Math.round(1 * effScale));
      }
    }
    // Ближний слой — тёмные балки/кабели, быстрый параллакс, чуть выше середины экрана
    {
      const bg = CONFIG.background.near;
      const layerX = cam.x * bg.parallax;
      const step = bg.beamStep;
      const firstK = Math.floor((layerX - viewW / 2 - step) / step);
      const lastK = Math.ceil((layerX + viewW / 2 + step) / step);
      for (let k = firstK; k <= lastK; k++) {
        if (hash(k * 1.83 + 5.1) < 0.4) continue;
        const xWorld = k * step + (hash(k * 2.29) - 0.5) * 70;
        const w = bg.beamW + (hash(k * 1.13) - 0.5) * 34;
        const hh = bg.beamH;
        const screenX = (xWorld - layerX) * effScale + cw / 2;
        const screenY = ch * 0.1 + hash(k * 1.47) * ch * 0.12;
        if (screenX < -w * effScale || screenX > cw + w * effScale) continue;
        const alpha = bg.beamAlpha * (0.6 + hash(k * 3.31) * 0.8);
        ctx.fillStyle = `rgba(16,15,22,${alpha.toFixed(3)})`;
        ctx.fillRect(Math.round(screenX - (w / 2) * effScale), Math.round(screenY), Math.round(w * effScale), Math.round(hh * effScale));
        ctx.fillStyle = `rgba(58,56,72,${(alpha * 0.55).toFixed(3)})`;
        ctx.fillRect(Math.round(screenX - (w / 2) * effScale), Math.round(screenY), Math.round(w * effScale), Math.round(1 * effScale));
      }
    }

    const vig = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.50, cw / 2, ch / 2, Math.max(cw, ch) * 0.92);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(0,0,0,0.26)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, cw, ch);
    ctx.restore();
    this.applyWorldTransform(cam);
  }

  private drawPitAbyss(level: LevelData, cam: CameraController): void {
    const ctx = this.ctx;
    const grounds = level.solids
      .filter((s) => s.kind === "ground")
      .sort((a, b) => a.x - b.x);
    if (grounds.length < 2) return;
    const viewLeft = cam.x - cam.viewW / 2 - 100;
    const viewRight = cam.x + cam.viewW / 2 + 100;
    const hash = (n: number): number => {
      const s = Math.sin(n * 127.1) * 43758.5453;
      return s - Math.floor(s);
    };
    for (let i = 0; i < grounds.length - 1; i++) {
      const cur = grounds[i];
      const nxt = grounds[i + 1];
      const gapLeft = cur.x + cur.w;
      const gapRight = nxt.x;
      const gapW = gapRight - gapLeft;
      if (gapW < 8) continue;
      if (gapRight < viewLeft || gapLeft > viewRight) continue;
      const topY = level.groundY;
      const abyssBottom = level.groundBottom + 60;
      // Глубокий вертикальный теневой градиент 0.22.7 — от #2c2d35 через #1f2026 к абсолютной черноте #000000 для мощного объёма
      const grad = ctx.createLinearGradient(0, topY, 0, abyssBottom);
      grad.addColorStop(0, COLORS.darkStone);
      grad.addColorStop(0.35, (COLORS as any).groundRockDeep ?? "#1f2026");
      grad.addColorStop(0.75, "#0a0a10");
      grad.addColorStop(1, "#000000");
      ctx.fillStyle = grad;
      ctx.fillRect(gapLeft, topY, gapW, abyssBottom - topY);
      // Внутренняя тень у стенок ямы — 12px для глубины
      const shadeGradL = ctx.createLinearGradient(gapLeft, 0, gapLeft + 12, 0);
      shadeGradL.addColorStop(0, "rgba(0,0,0,0.65)");
      shadeGradL.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = shadeGradL;
      ctx.fillRect(gapLeft, topY, 12, abyssBottom - topY);
      const shadeGradR = ctx.createLinearGradient(gapRight - 12, 0, gapRight, 0);
      shadeGradR.addColorStop(0, "rgba(0,0,0,0)");
      shadeGradR.addColorStop(1, "rgba(0,0,0,0.65)");
      ctx.fillStyle = shadeGradR;
      ctx.fillRect(gapRight - 12, topY, 12, abyssBottom - topY);
      // Контур обрыва 1px #111 слева/справа — массивный срез породы
      ctx.fillStyle = COLORS.outline;
      ctx.fillRect(gapLeft - 1, topY - 1, 1, abyssBottom - topY + 2);
      ctx.fillRect(gapRight, topY - 1, 1, abyssBottom - topY + 2);
      // Рваные обломанные края со следами горной выработки 0.22.4 — гармонирует с платформами
      for (let y = topY; y < abyssBottom - 8; y += 8) {
        // Левая кромка — сколы породы 2-4px с контуром
        if (hash(gapLeft * 0.7 + y * 1.1) > 0.55) {
          const chipW = 3 + Math.floor(hash(y * 1.7) * 3); // 3-5px
          const chipH = 2 + Math.floor(hash(y * 2.1) * 3); // 2-4px
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(gapLeft - 1, y, chipW + 1, chipH + 1);
          ctx.fillStyle = hash(y) > 0.5 ? COLORS.darkStone : COLORS.grayRock;
          ctx.fillRect(gapLeft, y + 1, chipW - 1, chipH - 1);
          // след кирки 1×1 высветление
          if (hash(gapLeft + y * 0.9) > 0.65) {
            ctx.fillStyle = COLORS.darkStoneLight;
            ctx.fillRect(gapLeft + 1, y + 1, 1, 1);
          }
        }
        // Правая кромка
        if (hash(gapRight * 0.7 + y * 1.3 + 17) > 0.55) {
          const chipW = 3 + Math.floor(hash(y * 1.9 + 31) * 3);
          const chipH = 2 + Math.floor(hash(y * 2.4 + 13) * 3);
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(gapRight - chipW, y, chipW + 1, chipH + 1);
          ctx.fillStyle = hash(y + 19) > 0.5 ? COLORS.darkStone : COLORS.grayRock;
          ctx.fillRect(gapRight - chipW + 1, y + 1, chipW - 1, chipH - 1);
          if (hash(gapRight + y) > 0.65) {
            ctx.fillStyle = COLORS.darkStoneLight;
            ctx.fillRect(gapRight - 1, y + 1, 1, 1);
          }
        }
        // Горизонтальные страты на боковых срезах — 1px #555869 прерывисто (как на полу)
        if (y % 24 < 2 && hash(y + gapLeft) > 0.45) {
          ctx.fillStyle = COLORS.grayRock;
          ctx.fillRect(gapLeft + 2, y, 4, 1);
          ctx.fillRect(gapRight - 6, y, 4, 1);
        }
      }
      // Обрывающиеся скальные уступы 0.22.7 — массивные обломанные, как у платформ, с мощной опорной балкой #6e472e с болтами на углах обрыва
      if (gapW >= 12) {
        // Левая мощная балка на углу обрыва
        {
          const bx = gapLeft - 3;
          const by = topY + 1;
          const bw = 18 + Math.floor(hash(gapLeft * 0.9) * 6); // 18-23 массивная
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(bx - 1, by - 1, bw + 2, 8);
          ctx.fillStyle = COLORS.wood;
          ctx.fillRect(bx, by, bw, 6);
          ctx.fillStyle = COLORS.woodLight;
          ctx.fillRect(bx, by, bw, 2);
          ctx.fillStyle = COLORS.woodShadow;
          ctx.fillRect(bx, by + 4, bw, 2);
          // Болты 2 шт по краям балки
          for (const gbx of [bx + 2, bx + bw - 4]) {
            ctx.fillStyle = COLORS.outline;
            ctx.fillRect(gbx - 1, by + 1, 4, 4);
            ctx.fillStyle = COLORS.pulleyMetalShadow;
            ctx.fillRect(gbx, by + 2, 2, 2);
            ctx.fillStyle = "#ffffff";
            ctx.globalAlpha = 0.45;
            ctx.fillRect(gbx, by + 2, 1, 1);
            ctx.globalAlpha = 1;
          }
          // Полуразрушенная доска, свисающая вниз с конца балки (обломанный пролом)
          const dx = bx + bw - 4;
          const dh = 14 + Math.floor(hash(gapLeft * 1.3) * 8);
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(dx - 1, by + 6 - 1, 6, dh + 2);
          ctx.fillStyle = COLORS.wood;
          ctx.fillRect(dx, by + 6, 4, dh);
          ctx.fillStyle = COLORS.woodLight;
          ctx.fillRect(dx, by + 6, 1, dh);
          ctx.fillStyle = COLORS.woodShadow;
          ctx.fillRect(dx + 2, by + 8, 1, 5);
          // Гвоздь на доске
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(dx, by + 3, 3, 3);
          ctx.fillStyle = COLORS.pulleyMetalShadow;
          ctx.fillRect(dx + 1, by + 4, 1, 1);
        }
        // Правая мощная балка — зеркально
        {
          const bw = 18 + Math.floor(hash(gapRight * 0.9) * 6);
          const bx = gapRight - bw + 3;
          const by = topY + 1;
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(bx - 1, by - 1, bw + 2, 8);
          ctx.fillStyle = COLORS.wood;
          ctx.fillRect(bx, by, bw, 6);
          ctx.fillStyle = COLORS.woodLight;
          ctx.fillRect(bx, by, bw, 2);
          ctx.fillStyle = COLORS.woodShadow;
          ctx.fillRect(bx, by + 4, bw, 2);
          for (const gbx of [bx + 2, bx + bw - 4]) {
            ctx.fillStyle = COLORS.outline;
            ctx.fillRect(gbx - 1, by + 1, 4, 4);
            ctx.fillStyle = COLORS.pulleyMetalShadow;
            ctx.fillRect(gbx, by + 2, 2, 2);
            ctx.fillStyle = "#ffffff";
            ctx.globalAlpha = 0.45;
            ctx.fillRect(gbx, by + 2, 1, 1);
            ctx.globalAlpha = 1;
          }
          const dx = bx;
          const dh = 14 + Math.floor(hash(gapRight * 1.7) * 8);
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(dx - 1, by + 6 - 1, 6, dh + 2);
          ctx.fillStyle = COLORS.wood;
          ctx.fillRect(dx, by + 6, 4, dh);
          ctx.fillStyle = COLORS.woodLight;
          ctx.fillRect(dx, by + 6, 1, dh);
          ctx.fillStyle = COLORS.woodShadow;
          ctx.fillRect(dx + 2, by + 8, 1, 5);
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(dx, by + 3, 3, 3);
          ctx.fillStyle = COLORS.pulleyMetalShadow;
          ctx.fillRect(dx + 1, by + 4, 1, 1);
        }
      }
      // Полуразрушенный настил — дерево #6e472e, контур #111, двухтоновый
      if (gapW < 320) {
        const plankY = topY - 2;
        let px = gapLeft;
        let idx = 0;
        while (px < gapRight) {
          const pw = 14 + Math.floor(hash(gapLeft + idx * 37) * 8);
          const aw = Math.min(pw, gapRight - px);
          const broken = hash(gapLeft + idx * 91) > 0.78;
          if (!broken) {
            // Контур доски
            ctx.fillStyle = COLORS.outline;
            ctx.fillRect(px - 1, plankY - 1, aw + 2, 6);
            // Тело
            ctx.fillStyle = COLORS.wood;
            ctx.fillRect(px, plankY, aw, 4);
            // Светлый верх 1px
            ctx.fillStyle = COLORS.woodLight;
            ctx.fillRect(px, plankY, aw, 1);
            // Тень низ 1px
            ctx.fillStyle = COLORS.woodShadow;
            ctx.fillRect(px, plankY + 3, aw, 1);
          } else {
            // Обломанный — два куска с контуром
            ctx.fillStyle = COLORS.outline;
            ctx.fillRect(px - 1, plankY - 1, 7, 6);
            ctx.fillRect(px + aw - 6, plankY - 1, 7, 6);
            ctx.fillStyle = COLORS.wood;
            ctx.fillRect(px, plankY, 5, 4);
            ctx.fillRect(px + aw - 5, plankY, 5, 4);
          }
          px += pw + 4;
          idx++;
        }
      }
    }
  }

  private drawTicks(level: LevelData, cam: CameraController): void {
    // Убрано по гайду 5 — вертикальные полосы вызывали укачивание
    // Оставлено пустым для сохранения вызова, фон теперь монолитный
    void level;
    void cam;
  }

  private drawSolids(level: LevelData, darkZone?: TunnelDarkZoneController): void {
    const ctx = this.ctx;
    const hideExternals = darkZone ? darkZone.progress > 0.25 : false;
    const isRampFlat = (s: (typeof level.solids)[number]): boolean =>
      s.kind === "platform" &&
      level.ramps.some((r) => r.x0 === s.x && r.y0 === s.y);

    const hash = (n: number): number => {
      const s = Math.sin(n * 127.1) * 43758.5453;
      return s - Math.floor(s);
    };

    // Чистый пиксельный уступ — контур 1px #111 + двухтоновое затенение 20%
    const drawRockPlatform = (s: typeof level.solids[number], isCracked: boolean, isMoving: boolean): void => {
      const breaking = isCracked ? (s as any).crackedBreaking : false;
      const t = isCracked ? ((s as any).crackedTimer ?? 0) : 0;
      const shake = breaking ? Math.sin(t * 45) * Math.min(1.5, t * 2.5) : 0;
      if (breaking) {
        ctx.save();
        ctx.translate(shake, 0);
      }
      const x = s.x;
      const y = s.y;
      const w = s.w;
      const h = s.h;
      const outline = COLORS.outline;

      // --- 0.22.0: Ломающаяся платформа — старая деревянная подмостья (гнилые доски) ---
      if (isCracked) {
        // Контур 1px #111 — плоская доска с чуть рваным низом (щепки) + боковые сколы
        ctx.fillStyle = outline;
        ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
        // Тело — дерево #6e472e (старое, потёртое)
        ctx.fillStyle = COLORS.wood;
        ctx.fillRect(x, y, w, h);
        // Светлый верх 2px — выцветшее дерево #8a5a3a (20% высветлено)
        ctx.fillStyle = COLORS.woodLight;
        ctx.fillRect(x, y, w, 2);
        // Тёмный низ 2px — тень/гниль #4e3220
        ctx.fillStyle = COLORS.woodShadow;
        ctx.fillRect(x, y + h - 2, w, 2);
        // Продольные волокна — 1px горизонтальные штрихи по доскам (хаотично)
        ctx.fillStyle = COLORS.woodShadow;
        for (let fy = y + 4; fy < y + h - 2; fy += 3) {
          if (hash(x * 0.7 + fy * 1.3) > 0.62) {
            const fx = x + 4 + Math.floor(hash(fy * 0.9) * (w - 12));
            const fw = 6 + Math.floor(hash(fy * 1.7) * 8);
            ctx.fillRect(fx, fy, Math.min(fw, x + w - fx - 2), 1);
          }
        }
        // Вертикальные стыки досок — тёмные щели 1px + светлый торец (доски по ~22-28px)
        const plankStep = 24;
        for (let px = x + 20; px < x + w - 8; px += plankStep + (hash(px * 0.31) - 0.5) * 6) {
          const ix = Math.round(px);
          // Щепа-тень 1px
          ctx.fillStyle = COLORS.woodShadow;
          ctx.fillRect(ix, y + 1, 1, h - 2);
          // Светлый торец доски справа 1px
          ctx.fillStyle = COLORS.woodLight;
          ctx.fillRect(ix + 1, y + 2, 1, h - 4);
          // Гвозди у стыка — 2 шт (верх/низ доски)
          for (const gy of [y + 2, y + h - 4]) {
            // контур гвоздя 3x3
            ctx.fillStyle = outline;
            ctx.fillRect(ix - 3, gy, 3, 3);
            // шляпка — потёртый металл #5a5d68 / ржавчина
            ctx.fillStyle = hash(ix + gy) > 0.5 ? COLORS.pulleyMetalShadow : COLORS.pulleyRust;
            ctx.fillRect(ix - 2, gy + 1, 1, 1);
            // блик 1px
            ctx.fillStyle = "#ffffff";
            ctx.globalAlpha = 0.45;
            ctx.fillRect(ix - 2, gy + 1, 1, 1);
            ctx.globalAlpha = 1;
          }
        }
        // Дополнительные гвозди по краям платформы (по 1 с каждой стороны)
        for (const gx of [x + 4, x + w - 6]) {
          ctx.fillStyle = outline;
          ctx.fillRect(gx, y + 3, 3, 3);
          ctx.fillStyle = COLORS.pulleyMetalShadow;
          ctx.fillRect(gx + 1, y + 4, 1, 1);
          ctx.fillStyle = "#ffffff";
          ctx.globalAlpha = 0.35;
          ctx.fillRect(gx + 1, y + 4, 1, 1);
          ctx.globalAlpha = 1;
        }
        // Трещины — две рваные 1px линии #111 с изломом + внутренняя тень #4e3220
        ctx.strokeStyle = outline;
        ctx.lineWidth = 1;
        ctx.beginPath();
        const cx = x + w * (0.32 + hash(x * 0.21) * 0.14);
        ctx.moveTo(cx, y + 2);
        ctx.lineTo(cx + 3, y + h * 0.38);
        ctx.lineTo(cx + 6, y + h * 0.62);
        ctx.lineTo(cx + 8, y + h - 1);
        ctx.stroke();
        // вторая трещина
        ctx.beginPath();
        const c2 = x + w * 0.68;
        ctx.moveTo(c2, y + 3);
        ctx.lineTo(c2 - 3, y + h * 0.45);
        ctx.lineTo(c2 - 1, y + h - 2);
        ctx.stroke();
        // Внутренняя тёмная прожилка трещины (глубина)
        ctx.strokeStyle = COLORS.woodShadow;
        ctx.beginPath();
        ctx.moveTo(cx + 1, y + 3);
        ctx.lineTo(cx + 4, y + h * 0.38 + 1);
        ctx.stroke();
        // При тряске (breaking) — усиливаем эффект: белая пыль 0.18 + расширение щели на 1px + падающие щепки
        if (breaking) {
          ctx.fillStyle = "#ffffff";
          ctx.globalAlpha = 0.14 + Math.min(0.12, t * 0.06);
          ctx.fillRect(x, y, w, 1);
          // расширенная щель в центре
          ctx.fillStyle = COLORS.woodShadow;
          ctx.globalAlpha = 0.9;
          ctx.fillRect(cx + 3, y + 2, 1, h - 3);
          ctx.globalAlpha = 1;
          // мелкая крошка под доской (2-3 пикселя)
          if (t > 0.18) {
            ctx.fillStyle = COLORS.woodLight;
            for (let k = 0; k < 3; k++) {
              const rx = x + w * (0.3 + k * 0.2) + (hash(t + k) - 0.5) * 6;
              const ry = y + h + 2 + k * 2;
              ctx.fillRect(Math.round(rx), ry, 1, 1);
            }
          }
        }
        if (breaking) ctx.restore();
        return;
      }

      // Контур 1px #111 вокруг всего уступа (с учётом рваного низа) — для обычных скальных платформ
      // Рисуем контур как полигон с рваным низом
      ctx.fillStyle = outline;
      ctx.beginPath();
      ctx.moveTo(x - 1, y - 1);
      ctx.lineTo(x + w + 1, y - 1);
      ctx.lineTo(x + w + 1, y + h + 1);
      let curX = x + w + 1;
      while (curX > x - 1) {
        const j = (hash(curX * 0.31 + y * 0.7) - 0.5) * 4;
        ctx.lineTo(curX, y + h + 1 + j);
        curX -= 6;
      }
      ctx.lineTo(x - 1, y + h + 1);
      ctx.closePath();
      ctx.fill();

      // Тело породы — серая скала #555869
      ctx.fillStyle = COLORS.grayRock;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.lineTo(x + w, y + h);
      curX = x + w;
      while (curX > x) {
        const j = (hash(curX * 0.31 + y * 0.7) - 0.5) * 4;
        ctx.lineTo(curX, y + h + j);
        curX -= 6;
      }
      ctx.lineTo(x, y + h);
      ctx.closePath();
      ctx.fill();

      // Светлый верх 20% — 2px для h=12
      const hlH = Math.max(2, Math.ceil(h * 0.2));
      ctx.fillStyle = COLORS.grayRockLight;
      ctx.fillRect(x, y, w, hlH);
      // Теневой низ 20%
      ctx.fillStyle = COLORS.grayRockShadow;
      // Нижняя тень — узкая полоса вдоль рваного края
      for (let px = x; px < x + w; px += 6) {
        const j = (hash((px + 3) * 0.31 + y * 0.7) - 0.5) * 4;
        ctx.fillRect(px, y + h - 2 + j, 6, 2);
      }

      // Рельсы — только если ширина позволяет — ржавые, слегка заходят за края (оборваны) 0.22.2
      const showRails = w >= 44;
      if (showRails) {
        const railY1 = y - 3;
        const railY2 = y - 6;
        // Шпалы остаются на платформе
        const sleeperL = x + 4;
        const sleeperR = x + w - 4;
        // Рельсы слегка выходят за края на 3px — эффект оборванных путей шахты
        const railL = x - 3;
        const railR = x + w + 3;
        // Шпалы — дерево #6e472e с контуром #111 и двухтоновым
        const sleeperStep = 18;
        for (let sx = sleeperL; sx < sleeperR; sx += sleeperStep) {
          const sw = 10;
          const ax = sx;
          const aw = Math.min(sw, sleeperR - sx);
          // Контур шпалы
          ctx.fillStyle = outline;
          ctx.fillRect(ax - 1, y - 2, aw + 2, 5);
          // Тело — дерево
          ctx.fillStyle = COLORS.wood;
          ctx.fillRect(ax, y - 1, aw, 3);
          // Светлый верх 1px
          ctx.fillStyle = COLORS.woodLight;
          ctx.fillRect(ax, y - 1, aw, 1);
          // Тень низ 1px
          ctx.fillStyle = COLORS.woodShadow;
          ctx.fillRect(ax, y + 1, aw, 1);
        }
        // Рельсы — ржавый металл #8a5a36 с контуром и двухтоновым
        for (const ry of [railY1, railY2]) {
          // Контур рельса
          ctx.fillStyle = outline;
          ctx.fillRect(railL - 1, ry - 1, railR - railL + 2, 3);
          // Тело ржавчины
          ctx.fillStyle = COLORS.rust;
          ctx.fillRect(railL, ry, railR - railL, 1);
          // Светлый верх рельса (блик)
          ctx.fillStyle = COLORS.rustLight;
          ctx.fillRect(railL, ry, railR - railL, 1);
          // Нижняя тень рельса уже в контуре, добавим 1px тени внутри
          ctx.fillStyle = COLORS.rustShadow;
          ctx.fillRect(railL, ry + 1, railR - railL, 1);
        }
        // Обломанные концы — 1-2 пикселя скола
        if (hash(x * 0.41) > 0.65) {
          ctx.fillStyle = outline;
          ctx.fillRect(railL - 2, railY1 - 1, 3, 3);
          ctx.fillRect(railL - 2, railY2 - 1, 3, 3);
          ctx.fillStyle = COLORS.rustShadow;
          ctx.fillRect(railL - 1, railY1, 2, 1);
        }
        if (hash((x + w) * 0.41) > 0.65) {
          ctx.fillStyle = COLORS.rustShadow;
          ctx.fillRect(railR - 1, railY1 - 1, 2, 3);
        }
      }

      // Трещинка — тонкая 1px линия #111 с лёгким изломом, без альфы — для скальных платформ (декор)
      ctx.strokeStyle = outline;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const cx = x + w * (0.35 + hash(x * 0.21) * 0.1);
      ctx.moveTo(cx, y + 2);
      ctx.lineTo(cx + 4, y + h * 0.5);
      ctx.lineTo(cx + 7, y + h - 1);
      ctx.stroke();
      if (isMoving) {
        // Индикатор движения — две белые точки на рельсе, чистые пиксели без альфы
        ctx.fillStyle = "#ffffff";
        const t2 = this.elapsed * 2.4;
        for (let i = 0; i < 2; i++) {
          const dx = ((t2 * 20 + i * 18) % (w - 8));
          ctx.fillRect(x + 4 + dx, y - 5, 2, 1);
        }
      }
      if (breaking) ctx.restore();
    };

    for (const s of level.solids) {
      if (hideExternals && !(s as any).isTunnel) continue;
      if (s.kind === "ramp") continue;
      if (isRampFlat(s)) continue;
      const isPlatform = s.kind === "platform";
      const isCracked = s.kind === "cracked";
      const isWall = s.kind === "wall";
      const isMoving = (s as any).kind === "moving";
      if (isWall) {
        const isTunnelWall = !!(s as any).isTunnel;
        const wx = s.x, wy = s.y, ww = s.w, wh = s.h;
        if (isTunnelWall) {
          // Тоннельные стены 0.22.10 — монолитный тёмный камень #2c2d35 контур #111, поживее: камни, неровности, редкие балки #6e472e
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);
          ctx.fillStyle = COLORS.darkStone;
          ctx.fillRect(wx, wy, ww, wh);
          // Каменная текстура — крупные неровности и вкрапления
          // Грубая каменная крошка #252631 / #2c2d35
          for (let i = 0; i < Math.floor((ww * wh) / 180); i++) {
            const rx = wx + 2 + Math.floor(hash(wx + i * 37 + wy) * (ww - 4));
            const ry = wy + 4 + Math.floor(hash(wy + i * 53) * (wh - 8));
            if (hash(rx + ry) > 0.55) {
              ctx.fillStyle = hash(rx) > 0.5 ? "#252631" : COLORS.darkStoneLight;
              const sz = hash(rx * 1.7 + ry) > 0.6 ? 2 : 1;
              ctx.fillRect(rx, ry, sz, sz);
              if (hash(ry) > 0.68) {
                ctx.fillStyle = COLORS.outline;
                ctx.fillRect(rx + 1, ry + 1, 1, 1);
              }
            }
          }
          // Хаотичные трещины #111 с изломами — поживее
          ctx.strokeStyle = COLORS.outline;
          ctx.lineWidth = 1;
          for (let ty = wy + 10; ty < wy + wh - 10; ty += 18 + Math.floor(hash(ty * 0.5 + wx) * 10)) {
            if (hash(ty * 0.7 + wx) > 0.45) {
              const tx2 = wx + 2 + Math.floor(hash(ty) * (ww - 4));
              const len = 6 + Math.floor(hash(ty * 1.4) * 10);
              ctx.beginPath();
              ctx.moveTo(tx2, ty);
              ctx.lineTo(tx2 + (hash(ty * 2.1) - 0.5) * 3, ty + len * 0.45);
              ctx.lineTo(tx2 + (hash(ty * 2.7) - 0.5) * 4, ty + len);
              ctx.stroke();
            }
          }
          // Минеральные вкрапления #555869 1-2px
          for (let k = 0; k < 2; k++) {
            const rx = wx + 2 + Math.floor(hash(wx + k * 41) * (ww - 4));
            const ry = wy + 8 + Math.floor(hash(wy + k * 59) * (wh - 16));
            if (hash(rx + ry) > 0.5) {
              ctx.fillStyle = hash(rx) > 0.5 ? COLORS.grayRock : COLORS.darkStoneLight;
              const sz = hash(k * 1.7) > 0.5 ? 2 : 1;
              ctx.fillRect(rx, ry, sz, sz);
            }
          }
          // Редкие деревянные крепления #6e472e — 1-2 балки на стену, поживее
          const beams = wh > 90 ? 2 : 1;
          for (let b = 0; b < beams; b++) {
            if (hash(wx + wy + b * 91) < 0.42) continue;
            const by = wy + 14 + b * Math.floor((wh - 28) / beams) + Math.floor(hash(wx + b) * 6);
            ctx.fillStyle = COLORS.outline;
            ctx.fillRect(wx - 1, by - 1, ww + 2, 5);
            ctx.fillStyle = COLORS.wood;
            ctx.fillRect(wx, by, ww, 3);
            ctx.fillStyle = COLORS.woodLight;
            ctx.fillRect(wx, by, ww, 1);
            ctx.fillStyle = COLORS.woodShadow;
            ctx.fillRect(wx, by + 2, ww, 1);
            for (const gbx of [wx + 2, wx + ww - 4]) {
              ctx.fillStyle = COLORS.outline;
              ctx.fillRect(gbx - 1, by, 3, 3);
              ctx.fillStyle = COLORS.pulleyMetalShadow;
              ctx.fillRect(gbx, by + 1, 1, 1);
              ctx.fillStyle = "#ffffff";
              ctx.globalAlpha = 0.35;
              ctx.fillRect(gbx, by + 1, 1, 1);
              ctx.globalAlpha = 1;
            }
          }
          // Следы кирки — выбоины 2×2 #111
          for (let k = 0; k < 1; k++) {
            if (hash(wx + wy + k * 47) > 0.62) {
              const px2 = wx + 3 + Math.floor(hash(wx + k * 91) * (ww - 6));
              const py2 = wy + 10 + Math.floor(hash(wy + k * 73) * (wh - 20));
              ctx.fillStyle = COLORS.outline;
              ctx.fillRect(px2, py2, 2, 2);
              ctx.fillStyle = COLORS.darkStoneLight;
              ctx.fillRect(px2, py2, 1, 1);
            }
          }
          continue;
        }
        // Стена шахты 0.22.2 — сланцевая колонна #2c2d35 обрамлённая деревянными балками #6e472e, контур #111 (обычные стены, не тоннель)
        // Общий контур
        ctx.fillStyle = COLORS.outline;
        ctx.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);
        // Тело колонны — тёмный сланец #2c2d35
        ctx.fillStyle = COLORS.darkStone;
        ctx.fillRect(wx, wy, ww, wh);
        // Вертикальные деревянные стойки по бокам колонны 3px — #6e472e с двухтоновым
        for (const px of [wx, wx + ww - 3]) {
          ctx.fillStyle = COLORS.wood;
          ctx.fillRect(px, wy, 3, wh);
          // Светлый торец 1px слева
          ctx.fillStyle = COLORS.woodLight;
          ctx.fillRect(px, wy, 1, wh);
          // Тень 1px справа
          ctx.fillStyle = COLORS.woodShadow;
          ctx.fillRect(px + 2, wy, 1, wh);
          // Горизонтальное волокно — 1px штрихи хаотично
          ctx.fillStyle = COLORS.woodShadow;
          for (let fy = wy + 6; fy < wy + wh - 6; fy += 12) {
            if (hash(px * 0.4 + fy * 0.7) > 0.62) {
              ctx.fillRect(px + 1, fy, 1, 4);
            }
          }
        }
        // Горизонтальные распорки-балки каждые ~32px — #6e472e 3px высотой, с контуром
        for (let by = wy + 18; by < wy + wh - 14; by += 32) {
          // контур распорки
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(wx - 1, by - 1, ww + 2, 5);
          // тело балки
          ctx.fillStyle = COLORS.wood;
          ctx.fillRect(wx, by, ww, 3);
          // светлый верх 1px
          ctx.fillStyle = COLORS.woodLight;
          ctx.fillRect(wx, by, ww, 1);
          // тень низ 1px
          ctx.fillStyle = COLORS.woodShadow;
          ctx.fillRect(wx, by + 2, ww, 1);
          // гвозди по краям балки 2 шт
          for (const gx of [wx + 2, wx + ww - 4]) {
            ctx.fillStyle = COLORS.outline;
            ctx.fillRect(gx, by, 3, 3);
            ctx.fillStyle = hash(gx + by) > 0.5 ? COLORS.pulleyMetalShadow : COLORS.pulleyRust;
            ctx.fillRect(gx + 1, by + 1, 1, 1);
            ctx.fillStyle = "#ffffff";
            ctx.globalAlpha = 0.4;
            ctx.fillRect(gx + 1, by + 1, 1, 1);
            ctx.globalAlpha = 1;
          }
        }
        // Верхняя подсветка колонны 2px #3e3f4a (чуть высветлено как у земли)
        ctx.fillStyle = COLORS.darkStoneLight;
        ctx.fillRect(wx + 3, wy, ww - 6, 2);
        // Нижняя тень 2px
        ctx.fillStyle = COLORS.darkStoneShadow;
        ctx.fillRect(wx + 3, wy + wh - 2, ww - 6, 2);
        // Слои сланца — горизонтальные прослойки 1px #555869 в центральной части (между стойками)
        ctx.fillStyle = COLORS.grayRock;
        for (let sy = wy + 10; sy < wy + wh - 10; sy += 18 + Math.floor(hash(sy * 0.3) * 8)) {
          const sx = wx + 4;
          const sw = ww - 8;
          if (sw > 4) ctx.fillRect(sx, sy, sw, 1);
          // микро-трещинка 1px #111 у слоя
          if (hash(sy * 1.1) > 0.68) {
            ctx.fillStyle = COLORS.outline;
            ctx.fillRect(sx + 2 + Math.floor(hash(sy) * (sw - 4)), sy + 1, 3, 1);
            ctx.fillStyle = COLORS.grayRock;
          }
        }
        continue;
      }
      if (isMoving) { drawRockPlatform(s, false, true); continue; }
      if (isCracked) { drawRockPlatform(s, true, false); continue; }
      if (isPlatform) { drawRockPlatform(s, false, false); continue; }
      // Земля 0.22.7 — монолитный скальный массив #2c2d35 контур #111, объёмный кант 3px #3e3f4a, без мусора досок
      const x = s.x; const y = s.y; const w = s.w; const h = s.h;
      // Рваный верх в стиле платформ — контур #111 с выступами 6px
      ctx.fillStyle = COLORS.outline;
      ctx.beginPath();
      ctx.moveTo(x - 1, y + h + 1);
      ctx.lineTo(x - 1, y - 1);
      let curTX = x - 1;
      while (curTX < x + w + 1) {
        const j = (hash(curTX * 0.33 + y * 0.51) - 0.5) * 6;
        ctx.lineTo(curTX, y - 1 + j);
        curTX += 7;
      }
      ctx.lineTo(x + w + 1, y - 1 + (hash((x + w) * 0.33 + y) - 0.5) * 6);
      ctx.lineTo(x + w + 1, y + h + 1);
      ctx.closePath();
      ctx.fill();
      // Тело — плотный тёмный камень #2c2d35 с тем же рваным верхом
      ctx.fillStyle = COLORS.darkStone;
      ctx.beginPath();
      ctx.moveTo(x, y + h);
      ctx.lineTo(x, y);
      curTX = x;
      while (curTX < x + w) {
        const j = (hash(curTX * 0.33 + y * 0.51) - 0.5) * 6;
        ctx.lineTo(curTX, y + j);
        curTX += 7;
      }
      ctx.lineTo(x + w, y + (hash((x + w) * 0.33 + y) - 0.5) * 6);
      ctx.lineTo(x + w, y + h);
      ctx.closePath();
      ctx.fill();
      // Объёмный верхний кант 3px #3e3f4a по рваному верху (следует неровности)
      ctx.fillStyle = COLORS.darkStoneLight;
      curTX = x;
      while (curTX < x + w) {
        const j = (hash(curTX * 0.33 + y * 0.51) - 0.5) * 6;
        const segW = Math.min(7, x + w - curTX);
        ctx.fillRect(curTX, y + j, segW, 3);
        curTX += 7;
      }
      // Нижняя тень 3px #1e1f27
      ctx.fillStyle = COLORS.darkStoneShadow;
      ctx.fillRect(x, y + h - 3, w, 3);
      // Текстура грубой горной породы — хаотичные вертикальные трещины, вкрапления минералов и тёмные страты без однообразных полос 0.22.7
      // Тёмные страты — прерывистые пятна #1f2026 / #555869, не полосы
      for (let i = 0; i < w / 22; i++) {
        const rx = x + 10 + Math.floor(hash(x + i * 47 + y) * (w - 20));
        const ry = y + 14 + Math.floor(hash(y + i * 61) * (h - 30));
        if (hash(rx + ry * 0.7) > 0.58) {
          ctx.fillStyle = hash(rx) > 0.5 ? (COLORS as any).groundRockDeep ?? "#1f2026" : COLORS.grayRock;
          const fw = 9 + Math.floor(hash(rx * 1.4) * 10);
          const fh = 1 + Math.floor(hash(ry) * 2);
          ctx.fillRect(rx, ry, Math.min(fw, x + w - rx - 4), fh);
        }
      }
      // Минеральные вкрапления — 1-2px #3e3f4a / #555869 хаотично
      for (let i = 0; i < w / 20; i++) {
        const rx = x + 8 + Math.floor(hash(x + i * 37 + y + 13) * (w - 16));
        const ry = y + 10 + Math.floor(hash(y + i * 53 + 7) * (h - 20));
        if (hash(rx + ry) > 0.54) {
          ctx.fillStyle = hash(rx) > 0.5 ? COLORS.grayRock : COLORS.darkStoneLight;
          const sz = hash(rx * 1.7 + ry) > 0.6 ? 2 : 1;
          ctx.fillRect(rx, ry, sz, sz);
          if (hash(ry) > 0.72) {
            ctx.fillStyle = COLORS.outline;
            ctx.fillRect(rx + 1, ry + 1, 1, 1);
          }
        }
      }
      // Хаотичные вертикальные трещины #111 с изломами
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 1;
      for (let tx = x + 20; tx < x + w - 20; tx += 26 + Math.floor(hash(tx) * 14)) {
        if (hash(tx * 0.7 + y) > 0.5) {
          const ty = y + 6 + Math.floor(hash(tx) * 8);
          const len = 9 + Math.floor(hash(tx * 1.9) * 12);
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(tx + (hash(tx * 2.1) - 0.5) * 3, ty + len * 0.4);
          ctx.lineTo(tx + (hash(tx * 2.7) - 0.5) * 4, ty + len);
          ctx.stroke();
          if (hash(tx * 1.4) > 0.55) {
            ctx.fillStyle = COLORS.grayRock;
            ctx.fillRect(tx + 1, ty + 4, 3, 1);
          }
        }
      }
      // Боковые рваные кромки у стыков с ямами — обломанные края со следами выработки
      for (let ey = y + 6; ey < y + 22; ey += 7) {
        if (hash(x + ey * 1.1) > 0.55) {
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(x - 1, ey, 4, 3);
          ctx.fillStyle = hash(ey) > 0.5 ? COLORS.darkStone : COLORS.grayRock;
          ctx.fillRect(x, ey + 1, 2, 1);
          if (hash(ey * 1.7) > 0.6) {
            ctx.fillStyle = COLORS.darkStoneLight;
            ctx.fillRect(x + 1, ey + 1, 1, 1);
          }
        }
        if (hash((x + w) + ey * 1.3) > 0.55) {
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(x + w - 2, ey, 4, 3);
          ctx.fillStyle = hash(ey * 1.3) > 0.5 ? COLORS.darkStone : COLORS.grayRock;
          ctx.fillRect(x + w - 1, ey + 1, 2, 1);
          if (hash(ey * 2.1) > 0.6) {
            ctx.fillStyle = COLORS.darkStoneLight;
            ctx.fillRect(x + w - 1, ey + 1, 1, 1);
          }
        }
      }
    }
    for (const r of level.ramps) {
      // Контур 1px #111 вокруг трамплина
      ctx.fillStyle = COLORS.outline;
      ctx.beginPath();
      ctx.moveTo(r.x0 - 1, r.y0 - 1);
      ctx.lineTo(r.x0 + r.flatRun + 1, r.y0 - 1);
      ctx.lineTo(r.endX + 1, r.y0 - r.rise - 1);
      ctx.lineTo(r.endX + 1, r.y0 - r.rise + 13);
      ctx.lineTo(r.x0 + r.flatRun + 1, r.y0 + 13);
      ctx.lineTo(r.x0 - 1, r.y0 + 13);
      ctx.closePath();
      ctx.fill();
      // Тело — серая порода #555869
      ctx.fillStyle = COLORS.grayRock;
      ctx.beginPath();
      ctx.moveTo(r.x0, r.y0);
      ctx.lineTo(r.x0 + r.flatRun, r.y0);
      ctx.lineTo(r.endX, r.y0 - r.rise);
      ctx.lineTo(r.endX, r.y0 - r.rise + 12);
      ctx.lineTo(r.x0 + r.flatRun, r.y0 + 12);
      ctx.lineTo(r.x0, r.y0 + 12);
      ctx.closePath();
      ctx.fill();
      // Светлый верх 20% (2px)
      ctx.fillStyle = COLORS.grayRockLight;
      ctx.beginPath();
      ctx.moveTo(r.x0, r.y0);
      ctx.lineTo(r.x0 + r.flatRun, r.y0);
      ctx.lineTo(r.endX, r.y0 - r.rise);
      ctx.lineTo(r.endX, r.y0 - r.rise + 2);
      ctx.lineTo(r.x0 + r.flatRun, r.y0 + 2);
      ctx.lineTo(r.x0, r.y0 + 2);
      ctx.closePath();
      ctx.fill();
      // Ржавые рельсы на плоской части трамплина — как на платформах, слегка за края (оборваны) 0.22.2
      if (r.flatRun >= 44) {
        const railY1 = r.y0 - 3;
        const railY2 = r.y0 - 6;
        const railL = r.x0 - 2;
        const railR = r.x0 + r.flatRun + 2;
        const sleeperL = r.x0 + 4;
        const sleeperR = r.x0 + r.flatRun - 4;
        // Шпалы
        for (let sx = sleeperL; sx < sleeperR; sx += 18) {
          const aw = Math.min(10, sleeperR - sx);
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(sx - 1, r.y0 - 2, aw + 2, 5);
          ctx.fillStyle = COLORS.wood;
          ctx.fillRect(sx, r.y0 - 1, aw, 3);
          ctx.fillStyle = COLORS.woodLight;
          ctx.fillRect(sx, r.y0 - 1, aw, 1);
          ctx.fillStyle = COLORS.woodShadow;
          ctx.fillRect(sx, r.y0 + 1, aw, 1);
        }
        // Рельсы
        for (const ry of [railY1, railY2]) {
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(railL - 1, ry - 1, railR - railL + 2, 3);
          ctx.fillStyle = COLORS.rust;
          ctx.fillRect(railL, ry, railR - railL, 1);
          ctx.fillStyle = COLORS.rustLight;
          ctx.fillRect(railL, ry, railR - railL, 1);
          ctx.fillStyle = COLORS.rustShadow;
          ctx.fillRect(railL, ry + 1, railR - railL, 1);
        }
      }
      // Стрелки буста — приглушённый ржаво-золотой #8a5a36 (вместо яркого #ffd23f) 0.22.2
      const drawPixChevron = (ax: number, cy: number) => {
        const h = 8;
        const d = 6;
        const steps = 5;
        for (let i = 0; i <= steps; i++) {
          const t = i / steps;
          const bx = Math.round(ax - d + d * t) - 1;
          const by1 = Math.round(cy - h + h * t) - 1;
          const by2 = Math.round(cy + h - h * t) - 1;
          ctx.fillStyle = COLORS.playerEdge;
          ctx.fillRect(bx + 1, by1 + 1, 3, 3);
          ctx.fillRect(bx + 1, by2 + 1, 3, 3);
          // приглушённый — ржавчина #8a5a36 с бликом #a66a40, вместо #ffd23f
          ctx.fillStyle = COLORS.rust;
          ctx.fillRect(bx, by1, 3, 3);
          ctx.fillRect(bx, by2, 3, 3);
          ctx.fillStyle = COLORS.rustLight;
          ctx.fillRect(bx, by1, 2, 1);
          ctx.fillRect(bx, by2, 2, 1);
        }
      };
      const gx = r.x0 + r.flatRun - 72;
      const gy = r.y0 - 28;
      drawPixChevron(gx, gy);
      drawPixChevron(gx + 7, gy);
      drawPixChevron(gx + 20, gy);
      drawPixChevron(gx + 27, gy);
    }
  }

  private drawTunnelFunnels(level: LevelData): void {
    const tunnels = (level as any).tunnels as import("../level/types").Tunnel[] | undefined;
    if (!tunnels || tunnels.length === 0) return;
    const funnelLen = (CONFIG.tunnel as any).funnelLen ?? 42;
    const funnelH = (CONFIG.tunnel as any).funnelH ?? 26;
    const ctx = this.ctx;
    const hash = (n: number): number => {
      const s = Math.sin(n * 127.1) * 43758.5453;
      return s - Math.floor(s);
    };
    for (const t of tunnels) {
      if (t.h !== CONFIG.tunnel.gap) continue; // только основной тоннель
      const tx = t.x;
      const gapTop = t.y;
      const gapBottom = t.y + t.h;
      const tW = t.w;
      // Внутренний проход — цельный штрек #1a1b22 → #0d0e12 монолит 0.22.3 (без частых линий)
      const grad = ctx.createLinearGradient(0, gapTop, 0, gapBottom);
      grad.addColorStop(0, "#1a1b22");
      grad.addColorStop(1, "#0d0e12");
      ctx.fillStyle = grad;
      ctx.fillRect(tx, gapTop, tW, t.h);
      // Редкие микро-потёртости вместо частых полос — 1px #2c2d35
      ctx.fillStyle = "rgba(44,45,53,0.30)";
      for (let k = 0; k < 2; k++) {
        if (hash(tx + k * 97 + gapTop) > 0.55) {
          const yy = gapTop + 12 + Math.floor(hash(tx * 0.3 + k * 53) * (t.h - 24));
          const rx = tx + 18 + Math.floor(hash(k * 73) * (tW - 36));
          ctx.fillRect(rx, yy, 10, 1);
        }
      }
      // П-образные массивные арки шахты в зонах сужения — стойки по бокам + балка сверху 0.22.3 (вместо случайных полос)
      const drawPArch = (ax: number, topY: number, botY: number) => {
        const archH = botY - topY;
        // Верхняя балка — 22×4 #6e472e
        ctx.fillStyle = COLORS.outline;
        ctx.fillRect(ax - 1, topY - 4, 22, 5);
        ctx.fillStyle = COLORS.wood;
        ctx.fillRect(ax, topY - 3, 20, 3);
        ctx.fillStyle = COLORS.woodLight;
        ctx.fillRect(ax, topY - 3, 20, 1);
        ctx.fillStyle = COLORS.woodShadow;
        ctx.fillRect(ax, topY - 1, 20, 1);
        // Стойки по бокам арки — 3×archH
        for (const sx of [ax, ax + 18]) {
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(sx - 1, topY - 1, 4, archH + 2);
          ctx.fillStyle = COLORS.wood;
          ctx.fillRect(sx, topY, 2, archH);
          ctx.fillStyle = COLORS.woodLight;
          ctx.fillRect(sx, topY, 1, archH);
          ctx.fillStyle = COLORS.woodShadow;
          ctx.fillRect(sx + 1, topY, 1, archH);
          // Гвозди
          for (const gy of [topY + 2, botY - 5]) {
            ctx.fillStyle = COLORS.outline;
            ctx.fillRect(sx - 1, gy, 3, 3);
            ctx.fillStyle = COLORS.pulleyMetalShadow;
            ctx.fillRect(sx, gy + 1, 1, 1);
          }
        }
      };
      // Арка в портале (узкий свод 44) и арка в устье воронки (широкий 88) — поддерживают низкий свод в сужении
      drawPArch(tx + 8, gapTop, gapBottom);
      drawPArch(tx - funnelLen + 10, gapTop - funnelH, gapBottom + funnelH);
      // Воронка — массивные деревянные распорки #6e472e + каменные уступы #2c2d35 контур #111 0.22.8 (монолит, без светлых полос)
      // Каменный треугольник-уступ за балкой — тёмный монолит #2c2d35
      ctx.fillStyle = COLORS.outline;
      ctx.beginPath();
      ctx.moveTo(tx - funnelLen - 1, gapTop - funnelH - 1);
      ctx.lineTo(tx + 1, gapTop - 1);
      ctx.lineTo(tx + 1, gapTop - funnelH - 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLORS.darkStone;
      ctx.beginPath();
      ctx.moveTo(tx - funnelLen, gapTop - funnelH);
      ctx.lineTo(tx, gapTop);
      ctx.lineTo(tx, gapTop - funnelH);
      ctx.closePath();
      ctx.fill();
      // Каменный низ — тёмный камень
      ctx.fillStyle = COLORS.outline;
      ctx.beginPath();
      ctx.moveTo(tx - funnelLen - 1, gapBottom + funnelH + 1);
      ctx.lineTo(tx + 1, gapBottom + 1);
      ctx.lineTo(tx + 1, gapBottom + funnelH + 1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = COLORS.darkStone;
      ctx.beginPath();
      ctx.moveTo(tx - funnelLen, gapBottom + funnelH);
      ctx.lineTo(tx, gapBottom + funnelH);
      ctx.lineTo(tx, gapBottom);
      ctx.closePath();
      ctx.fill();
      // Диагональные деревянные балки поверх камня — 5px с контуром #111
      // Верхняя балка
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(tx - funnelLen, gapTop - funnelH);
      ctx.lineTo(tx, gapTop);
      ctx.stroke();
      ctx.strokeStyle = COLORS.wood;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(tx - funnelLen, gapTop - funnelH);
      ctx.lineTo(tx, gapTop);
      ctx.stroke();
      ctx.strokeStyle = COLORS.woodLight;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx - funnelLen + 2, gapTop - funnelH - 0.5);
      ctx.lineTo(tx - 2, gapTop - 0.5);
      ctx.stroke();
      // Нижняя балка
      ctx.strokeStyle = COLORS.outline;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(tx - funnelLen, gapBottom + funnelH);
      ctx.lineTo(tx, gapBottom);
      ctx.stroke();
      ctx.strokeStyle = COLORS.wood;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(tx - funnelLen, gapBottom + funnelH);
      ctx.lineTo(tx, gapBottom);
      ctx.stroke();
      ctx.strokeStyle = COLORS.woodLight;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(tx - funnelLen + 2, gapBottom + funnelH + 0.5);
      ctx.lineTo(tx - 2, gapBottom + 0.5);
      ctx.stroke();
      ctx.lineWidth = 1;
      // Верхняя/нижняя горизонтальная кромка воронки — деревянная 2px с контуром
      ctx.fillStyle = COLORS.outline;
      ctx.fillRect(tx - funnelLen - 1, gapTop - funnelH - 1, funnelLen + 1, 3);
      ctx.fillRect(tx - funnelLen - 1, gapBottom + funnelH - 1, funnelLen + 1, 3);
      ctx.fillStyle = COLORS.wood;
      ctx.fillRect(tx - funnelLen, gapTop - funnelH, funnelLen, 2);
      ctx.fillRect(tx - funnelLen, gapBottom + funnelH - 1, funnelLen, 2);
      ctx.fillStyle = COLORS.woodLight;
      ctx.fillRect(tx - funnelLen, gapTop - funnelH, funnelLen, 1);
      ctx.fillRect(tx - funnelLen, gapBottom + funnelH - 1, funnelLen, 1);
    }
  }

  private drawWebs(level: LevelData): void {
    const ctx = this.ctx;
    for (const w of level.webs) {
      const pulse = 0.82 + Math.sin(this.elapsed * 2.3 + w.x * 0.01) * 0.12;
      ctx.fillStyle = `rgba(210, 214, 230, ${0.22 * pulse})`;
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.strokeStyle = `rgba(190, 196, 220, ${0.45 * pulse})`;
      ctx.lineWidth = 1;
      ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);
      ctx.beginPath();
      ctx.moveTo(w.x, w.y);
      ctx.lineTo(w.x + w.w, w.y + w.h);
      ctx.moveTo(w.x + w.w, w.y);
      ctx.lineTo(w.x, w.y + w.h);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w.x + w.w / 2, w.y);
      ctx.lineTo(w.x + w.w / 2, w.y + w.h);
      ctx.moveTo(w.x, w.y + w.h / 2);
      ctx.lineTo(w.x + w.w, w.y + w.h / 2);
      ctx.stroke();
      ctx.fillStyle = `rgba(255,255,255,${0.1 * pulse})`;
      ctx.fillRect(w.x + 4, w.y + 6, 2, 2);
      ctx.fillRect(w.x + w.w - 8, w.y + w.h - 12, 2, 2);
    }
  }

  private drawAnchors(level: LevelData, player: PlayerBody, debugVisible: boolean): void {
    const ctx = this.ctx;
    for (const a of level.anchors) {
      const pulse = this.effects.getAnchorPulse(a);
      const isDead = !!a.dead;
      const scale = 1 + pulse * 0.18;

      if (isDead) {
        // Сгоревшая распорка — обугленное дерево + заклинивший тёмный шкив
        ctx.save();
        // Деревянная балка — тёмная обугленная
        ctx.fillStyle = COLORS.outline;
        ctx.fillRect(a.x - 10, a.y - 12, 20, 6);
        ctx.fillStyle = COLORS.darkStone;
        ctx.fillRect(a.x - 9, a.y - 11, 18, 4);
        // Трещина обугливания 1px
        ctx.fillStyle = COLORS.darkStoneShadow;
        ctx.fillRect(a.x - 3, a.y - 10, 6, 1);
        // Шкив — тёмный заклинивший металл, без блика
        ctx.fillStyle = COLORS.outline;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#3a3d45";
        ctx.beginPath();
        ctx.arc(a.x, a.y, 6, 0, Math.PI * 2);
        ctx.fill();
        // Трещина на шкиве
        ctx.strokeStyle = COLORS.outline;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x - 4, a.y - 3);
        ctx.lineTo(a.x + 4, a.y + 3);
        ctx.stroke();
        ctx.fillStyle = COLORS.darkStoneShadow;
        ctx.beginPath();
        ctx.arc(a.x, a.y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(a.x, a.y);
        ctx.scale(scale, scale);

        // Свечение — мягкий холодный отблеск металла (вместо изумрудного)
        ctx.save();
        ctx.globalAlpha = 0.13 + pulse * 0.20;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 16);
        grad.addColorStop(0, "rgba(160,170,185,0.35)");
        grad.addColorStop(0.45, "rgba(160,170,185,0.14)");
        grad.addColorStop(1, "rgba(160,170,185,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // --- Деревянная распорка (горизонтальная балка над шкивом) ---
        // Контур 1px #111
        ctx.fillStyle = COLORS.outline;
        ctx.fillRect(-10, -12, 20, 6);
        // Тело балки — дерево #6e472e
        ctx.fillStyle = COLORS.anchorBeam;
        ctx.fillRect(-9, -11, 18, 4);
        // Светлый верх 1px — #8a5a3a
        ctx.fillStyle = COLORS.anchorBeamHl;
        ctx.fillRect(-9, -11, 18, 1);
        // Тень низ 1px — #4e3220
        ctx.fillStyle = COLORS.woodShadow;
        ctx.fillRect(-9, -8, 18, 1);
        // Вертикальная прожилка дерева 1px
        ctx.fillStyle = COLORS.woodShadow;
        ctx.fillRect(-1, -10, 1, 2);
        // Болты-скобы на концах балки (2 шт) — ржавый металл с бликом
        for (const bx of [-7, 5]) {
          // контур болта 3x3
          ctx.fillStyle = COLORS.outline;
          ctx.fillRect(bx, -10, 3, 3);
          // тело — ржавчина #8a5a36
          ctx.fillStyle = COLORS.anchorRing;
          ctx.fillRect(bx + 1, -9, 1, 1);
          // блик 1px
          ctx.fillStyle = COLORS.anchorRingHl;
          ctx.fillRect(bx + 1, -9, 1, 1);
          ctx.fillStyle = "#ffffff";
          ctx.globalAlpha = 0.55;
          ctx.fillRect(bx + 1, -9, 1, 1);
          ctx.globalAlpha = 1;
        }

        // --- Металлический блок-шкив (pulley wheel) ---
        // Внешний контур шкива 1px #111 — радиус 7
        ctx.fillStyle = COLORS.outline;
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        // Тело шкива — потёртый металл #8f949e
        ctx.fillStyle = COLORS.pulleyMetal;
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        // Внутренний желоб для каната — тёмная канавка по окружности (кольцо толщиной 1px на радиусе ~4.5)
        ctx.strokeStyle = COLORS.pulleyMetalShadow;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.stroke();
        // Светлый блик сверху на ободе — дуга 1px #c2c6d0
        ctx.strokeStyle = COLORS.pulleyMetalHl;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, 6, -Math.PI * 0.85, -Math.PI * 0.15);
        ctx.stroke();
        // Нижняя тень на ободе
        ctx.strokeStyle = COLORS.pulleyMetalShadow;
        ctx.beginPath();
        ctx.arc(0, 0, 6, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
        // Ржавые потёртости — 2 маленьких пятна
        ctx.fillStyle = COLORS.pulleyRust;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(-2.5, 2, 1, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(2.8, -1.5, 0.9, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        // Спицы — 3 луча от центра к ободу (тёмный металл)
        ctx.strokeStyle = COLORS.pulleyMetalShadow;
        ctx.lineWidth = 1;
        for (let k = 0; k < 3; k++) {
          const ang = (k * Math.PI * 2) / 3 - Math.PI / 2;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * 1.8, Math.sin(ang) * 1.8);
          ctx.lineTo(Math.cos(ang) * 4.8, Math.sin(ang) * 4.8);
          ctx.stroke();
        }
        // Центральная ось — тёмный круг с болтом
        ctx.fillStyle = COLORS.pulleyCenter;
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = COLORS.outline;
        ctx.beginPath();
        ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
        ctx.stroke();
        // Болт оси — светлый металлический блик 1px
        ctx.fillStyle = COLORS.pulleyMetalHl;
        ctx.fillRect(-0.5, -0.5, 1, 1);
        ctx.fillStyle = "#ffffff";
        ctx.globalAlpha = 0.85;
        ctx.fillRect(-0.5, -0.5, 1, 1);
        ctx.globalAlpha = 1;

        // Подвес балки к шкиву — две тонкие скобы по бокам от центра (1px вертикаль)
        ctx.fillStyle = COLORS.pulleyMetalShadow;
        ctx.fillRect(-1, -6, 1, 2);
        ctx.fillRect(0, -6, 1, 2);

        ctx.restore();
      }

      if (debugVisible && !isDead) {
        ctx.strokeStyle = COLORS.debugCross;
        ctx.beginPath();
        ctx.moveTo(a.x - 7, a.y);
        ctx.lineTo(a.x + 7, a.y);
        ctx.moveTo(a.x, a.y - 7);
        ctx.lineTo(a.x, a.y + 7);
        ctx.stroke();
      }
    }
  }

  private drawDebugVectors(player: PlayerBody): void {
    const ctx = this.ctx;

    ctx.strokeStyle = COLORS.debugRadius;
    ctx.beginPath();
    ctx.arc(player.pos.x, player.pos.y, CONFIG.rope.hookRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = COLORS.debugVelocity;
    ctx.beginPath();
    ctx.moveTo(player.pos.x, player.pos.y);
    ctx.lineTo(player.pos.x + player.vel.x * 0.15, player.pos.y + player.vel.y * 0.15);
    ctx.stroke();
  }

  private drawPlayer(p: PlayerBody): void {
    const ctx = this.ctx;
    const th = CONFIG.render.facingThreshold;
    let target = this.facing;
    if (p.vel.x > th) target = 1;
    else if (p.vel.x < -th) target = -1;
    else if (!p.attached) target = 1;
    const k = 1 - Math.exp(-CONFIG.render.facingRate * this.lastFrameDt);
    this.facing += (target - this.facing) * k;
    const dir = this.facing >= 0 ? 1 : -1;

    const j = CONFIG.juice;
    const speed = Math.hypot(p.vel.x, p.vel.y);

    // PlayerContainer — общий контейнер для CubeVisual и HatSocket, squash & stretch на общем уровне, база (1,1,1)
    ctx.save();
    ctx.translate(p.pos.x, p.pos.y);
    ctx.scale(this.sqX, this.sqY);
    // Легендарки outer glow — лёгкий, за кубом
    if (this.hatId === "halo") {
      const pulse = 0.65 + 0.35 * Math.sin(this.elapsed * 3.2);
      ctx.save();
      ctx.globalAlpha = 0.18 * pulse;
      ctx.fillStyle = "#ffd23f";
      ctx.shadowColor = `rgba(255,210,63,${0.6 * pulse})`;
      ctx.shadowBlur = 10 * pulse;
      ctx.beginPath();
      ctx.ellipse(0, -p.halfH - 7, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    } else if (this.hatId === "crown") {
      const pulse = 0.7 + 0.3 * Math.sin(this.elapsed * 3.0);
      ctx.save();
      ctx.globalAlpha = 0.16 * pulse;
      ctx.fillStyle = "#ffd23f";
      ctx.shadowColor = `rgba(255,210,63,${0.5 * pulse})`;
      ctx.shadowBlur = 10 * pulse;
      ctx.beginPath();
      ctx.ellipse(0, -p.halfH - 4, 8, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    } else if (this.hatId === "cowboy") {
      const pulse = 0.7 + 0.3 * Math.sin(this.elapsed * 2.4);
      ctx.save();
      ctx.globalAlpha = 0.12 * pulse;
      ctx.fillStyle = "#c98a3a";
      ctx.shadowColor = `rgba(201,138,58,${0.4 * pulse})`;
      ctx.shadowBlur = 8 * pulse;
      ctx.beginPath();
      ctx.ellipse(0, -p.halfH - 2, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    } else if (this.hatId === "cosmic_crown") {
      const pulse = 0.7 + 0.3 * Math.sin(this.elapsed * 4.0);
      ctx.save();
      ctx.globalAlpha = 0.28 * pulse;
      const grad = ctx.createRadialGradient(0, -p.halfH - 4, 0, 0, -p.halfH - 4, 18);
      grad.addColorStop(0, `rgba(255,59,247,${0.55 * pulse})`);
      grad.addColorStop(0.35, `rgba(122,224,255,${0.32 * pulse})`);
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, -p.halfH - 4, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    if (speed > j.speedFxThreshold) {
      const s = j.stretchMax * Math.min(1, speed / j.stretchRefSpeed);
      ctx.rotate(Math.atan2(p.vel.y, p.vel.x));
      ctx.scale(1 + s, Math.max(0.4, 1 - s * 0.7));
      ctx.fillStyle = COLORS.playerEdge;
      ctx.fillRect(-p.halfW - 1, -p.halfH - 1, p.halfW * 2 + 2, p.halfH * 2 + 2);
      ctx.fillStyle = this.skinFill;
      ctx.fillRect(-p.halfW, -p.halfH, p.halfW * 2, p.halfH * 2);
      ctx.fillStyle = COLORS.playerEye;
      ctx.fillRect(p.halfW - 3, -2, 2, 3);
      // HatSocket — внутри общего контейнера, наследует общий squash/rotate
      if (this.hatId) drawHat(ctx, this.hatId, 0, -p.halfH, 1, this.elapsed);
    } else {
      const x = Math.round(p.pos.x) - p.pos.x;
      const y = Math.round(p.pos.y) - p.pos.y;
      ctx.fillStyle = COLORS.playerEdge;
      ctx.fillRect(x - p.halfW - 1, y - p.halfH - 1, p.halfW * 2 + 2, p.halfH * 2 + 2);
      ctx.fillStyle = this.skinFill;
      ctx.fillRect(x - p.halfW, y - p.halfH, p.halfW * 2, p.halfH * 2);
      ctx.fillStyle = COLORS.playerEye;
      ctx.fillRect(x + dir * 2 - 1, y - 2, 2, 3);
      if (this.hatId) {
        ctx.save();
        ctx.translate(x, y - p.halfH);
        ctx.scale(dir, 1);
        drawHat(ctx, this.hatId, 0, 0, 1, this.elapsed);
        ctx.restore();
      }
    }
    ctx.restore(); // end PlayerContainer
  }
}
