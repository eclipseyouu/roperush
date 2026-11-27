import { CONFIG } from "../config";
import type { PlayerBody } from "../physics/PlayerBody";
import type { Tunnel, LevelData } from "../level/types";

/**
 * TunnelDarkZoneController — управляет атмосферным режимом тоннеля:
 * - триггеры входа/выхода (overlap с Tunnel rects)
 * - плавный зум камеры (lerp 0.3-0.5с)
 * - гашение скорости (Clamp maxVelocity)
 * - переключение режимов освещения (darkness / light radius)
 *
 * Физика whitelist: speed clamp + gravity factor (см. AGENTS.md p.3 PHYSICS.md)
 * Рендер: zoom + darkness + coin glow + edge glow читает состояние, не пишет в velocity
 */
export class TunnelDarkZoneController {
  public active = false;
  public progress = 0; // 0..1 for darkness/vignette lerp
  public currentZoom = 1;
  private targetZoom = 1;
  private prevActive = false;

  // For external physics hook (gravity)
  public get gravityFactor(): number {
    if (!CONFIG.tunnelDarkZone.enabled) return 1;
    return this.active ? CONFIG.tunnelDarkZone.gravityFactor : 1;
  }

  public get clampSpeed(): number {
    return CONFIG.tunnelDarkZone.clampSpeed;
  }

  public get darkness(): number {
    // lerp between cave base and darkZone darkness
    const base = (CONFIG as any).cave?.darkness ?? 0.92;
    const dark = CONFIG.tunnelDarkZone.darkness;
    return base + (dark - base) * this.progress;
  }

  public get lightRadius(): number {
    const base: number = (CONFIG as any).cave?.lightRadius ?? 78;
    const darkR: number = CONFIG.tunnelDarkZone.lightRadius;
    return base + (darkR - base) * this.progress;
  }

  public get vignetteAlpha(): number {
    return CONFIG.tunnelDarkZone.vignetteAlpha * this.progress;
  }

  public get edgeGlowAlpha(): number {
    return CONFIG.tunnelDarkZone.edgeGlowAlpha * this.progress;
  }

  public get coinGlowAlpha(): number {
    return CONFIG.tunnelDarkZone.coinGlowAlpha * this.progress;
  }

  public reset(): void {
    this.active = false;
    this.prevActive = false;
    this.progress = 0;
    this.currentZoom = 1;
    this.targetZoom = 1;
  }

  /**
   * Обновляет состояние зоны. Вызывать каждый кадр (dt) до PlayerBody.update,
   * чтобы gravityFactor был актуален, и после — для clamp.
   */
  update(dt: number, player: PlayerBody, level: LevelData): void {
    if (!CONFIG.tunnelDarkZone.enabled) {
      this.active = false;
      this.targetZoom = 1;
      this.lerpZoom(dt);
      this.lerpProgress(dt, 0);
      return;
    }

    const tunnels = (level as any).tunnels as Tunnel[] | undefined;
    let shouldBeInside = false;

    if (tunnels && tunnels.length > 0) {
      // Триггер — overlap AABB игрока с любым Tunnel rect (включая воронку)
      for (const t of tunnels) {
        if (
          player.pos.x + player.halfW > t.x &&
          player.pos.x - player.halfW < t.x + t.w &&
          player.pos.y + player.halfH > t.y &&
          player.pos.y - player.halfH < t.y + t.h
        ) {
          shouldBeInside = true;
          break;
        }
      }
      // Также считаем внутри если PlayerBody.tunnelActive (rail) — на случай если rect уже позади но rail ещё активен
      if ((player as any).tunnelActive) shouldBeInside = true;
    }

    this.prevActive = this.active;
    this.active = shouldBeInside;

    // Свет начинаем возвращать чуть раньше выхода, чтобы на вылете уже было светло (плавное проявление)
    let visualTarget = this.active ? 1 : 0;
    if (this.active && tunnels) {
      const fadeEarly = (CONFIG as any).tunnelDarkZone.fadeEarly ?? 90;
      // Находим ближайший выход тоннеля (endX) для текущего положения
      let endX: number | null = null;
      const pEnd = (player as any).tunnelEnd as number | undefined;
      if ((player as any).tunnelActive && typeof pEnd === "number" && pEnd > 0) {
        endX = pEnd;
      } else {
        // fallback: ищем главный коридор (gap == config gap) где игрок внутри, иначе ближайший впереди
        let bestMain: number | null = null;
        let bestAny = -Infinity;
        for (const t of tunnels) {
          const e = t.x + t.w;
          if (e > bestAny) bestAny = e;
          const isMain = t.h === (CONFIG as any).tunnel.gap;
          const inside = player.pos.x + player.halfW > t.x && player.pos.x - player.halfW < t.x + t.w && player.pos.y + player.halfH > t.y && player.pos.y - player.halfH < t.y + t.h;
          if (isMain && inside) { bestMain = e; break; }
        }
        endX = bestMain !== null ? bestMain : (bestAny > -Infinity ? bestAny : null);
      }
      if (endX !== null) {
        const distToExit = endX - player.pos.x;
        if (distToExit <= fadeEarly && distToExit >= 0) {
          visualTarget = Math.max(0, Math.min(1, distToExit / fadeEarly));
        } else if (distToExit < 0) {
          visualTarget = 0;
        }
      }
    }

    this.targetZoom = 1 + (CONFIG.tunnelDarkZone.zoomIn - 1) * visualTarget;
    // 0.22.11 — выход из тоннеля мгновенный: если visualTarget уменьшается (выход/фейд), снапаем без лерпа, чтобы эффект не висел после тоннеля
    if (visualTarget < this.progress || !this.active) {
      this.currentZoom = this.targetZoom;
      this.progress = visualTarget;
    } else {
      this.lerpZoom(dt);
      this.lerpProgress(dt, visualTarget);
    }
  }

  /**
   * Плавный зум камеры — аналог DOTween / Mathf.Lerp 0.3-0.5с
   * Использует экспоненциальный lerp с rate = zoomLerpRate (≈8 → 96% за 0.38с)
   */
  private lerpZoom(dt: number): void {
    const rate = CONFIG.tunnelDarkZone.zoomLerpRate;
    const k = 1 - Math.exp(-rate * dt);
    this.currentZoom += (this.targetZoom - this.currentZoom) * k;
    // clamp close to target
    if (Math.abs(this.currentZoom - this.targetZoom) < 0.001) {
      this.currentZoom = this.targetZoom;
    }
  }

  private lerpProgress(dt: number, target: number): void {
    const rate = CONFIG.tunnelDarkZone.zoomLerpRate;
    const k = 1 - Math.exp(-rate * dt);
    this.progress += (target - this.progress) * k;
    if (Math.abs(this.progress - target) < 0.005) this.progress = target;
  }

  /**
   * Гашение скорости — Clamp max Velocity до комфортного медленного уровня.
   * Вызывать в fixedUpdate после PlayerBody.update (или до интеграции).
   * Плавное гашение: если speed > clampSpeed, экспоненциально тянем к clampSpeed.
   */
  applySpeedClamp(player: PlayerBody, dt: number): void {
    if (!this.active) return;
    const clamp = this.clampSpeed;
    const speed = Math.hypot(player.vel.x, player.vel.y);
    if (speed <= clamp) return;
    // Мгновенный clamp с лёгким сглаживанием, чтобы не дёргать
    // Используем lerp к clamp за ~0.15с для атмосферности, но не даём превысить clamp
    const rate = 12;
    const k = 1 - Math.exp(-rate * dt);
    const target = clamp + (speed - clamp) * (1 - k);
    // Но гарантируем не выше clamp
    const newSpeed = Math.min(speed, Math.max(clamp, target));
    // Если всё ещё выше clamp, жёстко клампим
    const finalSpeed = speed > clamp ? Math.min(newSpeed, clamp) : newSpeed;
    // Fallback: если экспонента не успевает, жёсткий clamp
    const clampedSpeed = Math.min(speed, clamp);
    // Выбираем более мягкий но не выше clamp
    const useSpeed = clampedSpeed < newSpeed ? clampedSpeed : newSpeed;
    // На самом деле делаем прямой clamp для надёжности, но с сохранением направления
    const scale = (finalSpeed > clamp ? clamp : useSpeed) / speed;
    // Если scale <1, применяем
    if (scale < 1) {
      player.vel.x *= scale;
      player.vel.y *= scale;
    }
    // Жёсткая страховка: если после lerp всё ещё выше clamp — режем
    const after = Math.hypot(player.vel.x, player.vel.y);
    if (after > clamp) {
      const s2 = clamp / after;
      player.vel.x *= s2;
      player.vel.y *= s2;
    }
  }

  /**
   * Проверка входа/выхода для внешних систем (триггер события)
   */
  didEnter(): boolean {
    return this.active && !this.prevActive;
  }
  didExit(): boolean {
    return !this.active && this.prevActive;
  }
}
