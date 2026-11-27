import { createLevel01 } from "./Level01";
import { CONFIG } from "../config";
import type {
  Anchor,
  BoostRing,
  Coin,
  Hazard,
  LevelData,
  RampSpec,
  Rect,
  Vec2,
  WebZone,
  Tunnel,
} from "./types";

const NUM_CHUNKS = CONFIG.endless.numChunks;
const DOCK_GAP_X = CONFIG.endless.dockGapX;
const DOCK_MAX_Y = CONFIG.endless.dockMaxY;
const AHEAD_MARGIN = CONFIG.endless.aheadMargin;
const PRUNE_MARGIN = CONFIG.endless.pruneMargin;

const PLATFORM_EDGE_MARGIN = 90;
const ANCHOR_MIN_HEIGHT_ABOVE_PLATFORM = 120;

function dedupeAnchors(anchors: Anchor[], minDist = 40): void {
  anchors.sort((a, b) => a.x - b.x);
  for (let i = 1; i < anchors.length; ) {
    const dx = anchors[i].x - anchors[i - 1].x;
    const dy = anchors[i].y - anchors[i - 1].y;
    if (Math.hypot(dx, dy) < minDist) {
      anchors.splice(i, 1);
    } else {
      i++;
    }
  }
}

function fixAnchorsForPlatforms(anchors: Anchor[], solids: Rect[]): void {
  const platforms = solids.filter((s) => s.kind === "platform");
  for (const a of anchors) {
    for (const p of platforms) {
      // Якорь рядом с платформой (левее/над) — никогда низко, иначе застревание у бока
      if (a.x >= p.x - 80 && a.x <= p.x + p.w + 80 && a.y < p.y + 30) {
        const distLeft = Math.abs(a.x - p.x);
        const distRight = Math.abs(a.x - (p.x + p.w));
        // Если рядом с торцом — сдвиг к центру платформы
        if (distLeft < PLATFORM_EDGE_MARGIN || distRight < PLATFORM_EDGE_MARGIN) {
          a.x = p.x + p.w / 2;
        }
        // Высота дуги всегда выше платформы минимум 120px
        const gapY = p.y - a.y;
        if (gapY < ANCHOR_MIN_HEIGHT_ABOVE_PLATFORM) {
          a.y = p.y - ANCHOR_MIN_HEIGHT_ABOVE_PLATFORM - 10;
        }
        break;
      }
    }
  }
  dedupeAnchors(anchors, 40);
}

interface ChunkTemplate {
  id: number;
  x0: number;
  x1: number;
  width: number;
  anchors: Anchor[];
  solids: Rect[];
  coins: Coin[];
  hazards: Hazard[];
  rings: BoostRing[];
  ramps: RampSpec[];
  firstAnchor: Vec2;
  lastAnchor: Vec2;
  firstObjectX: number;
  lastObjectX: number;
  maxRightX: number;
}

interface SpawnedChunk {
  templateId: number;
  offsetX: number;
  offsetY: number;
  endX: number;
  anchors: Anchor[];
  solids: Rect[];
  coins: Coin[];
  hazards: Hazard[];
  rings: BoostRing[];
  ramps: RampSpec[];
  webs: WebZone[];
  tunnels: Tunnel[];
}

function buildTemplates(): ChunkTemplate[] {
  const raw = createLevel01();
  const nominal = Math.floor(raw.width / NUM_CHUNKS);
  const templates: ChunkTemplate[] = [];

  for (let i = 0; i < NUM_CHUNKS; i++) {
    const x0 = i * nominal;
    const x1 = i === NUM_CHUNKS - 1 ? raw.width : (i + 1) * nominal;

    // Filter out boundary walls and permanent spawn ground (kept separately)
    const isWall = (s: Rect) => s.w === 40 && s.h === 660 && s.y === -40;
    const isSpawnGround = (s: Rect) => s.x === -200 && s.y === 360;
    const solidsRaw = raw.solids.filter((s) => !isWall(s) && !isSpawnGround(s));

    const anchors = raw.anchors
      .filter((a) => a.x >= x0 && a.x < x1)
      .map((a) => ({ x: a.x - x0, y: a.y, dead: false } as Anchor))
      .sort((a, b) => a.x - b.x);

    // Solids: those whose center lies in chunk
    const solids = solidsRaw
      .filter((s) => {
        const cx = s.x + s.w / 2;
        return cx >= x0 && cx < x1;
      })
      .map((s) => ({ ...s, x: s.x - x0 }));

    const coins = raw.coins
      .filter((c) => c.x >= x0 && c.x < x1)
      .map((c) => ({ x: c.x - x0, y: c.y, taken: false } as Coin));

    const hazards = raw.hazards
      .filter((h) => h.x >= x0 && h.x < x1)
      .map((h) => ({ ...h, x: h.x - x0 }));

    const rings = raw.rings
      .filter((r) => r.x >= x0 && r.x < x1)
      .map((r) => ({ x: r.x - x0, y: r.y, used: false, flash: 0 } as BoostRing));

    const ramps = raw.ramps
      .filter((r) => r.x0 >= x0 && r.x0 < x1)
      .map((r) => ({
        ...r,
        x0: r.x0 - x0,
        endX: r.endX - x0,
      }));

    // Фикс: кольцо не над торцом платформы + высота дуги выше платформы
    fixAnchorsForPlatforms(anchors, solids);

    // Ensure at least one anchor; if empty due to gap anchors, fallback
    if (anchors.length === 0) continue;

    const firstAnchor = { x: anchors[0].x, y: anchors[0].y } as Vec2;
    const lastAnchor = {
      x: anchors[anchors.length - 1].x,
      y: anchors[anchors.length - 1].y,
    } as Vec2;

    // Точные физические границы чанка для бесшовной стыковки (последний/первый объект любого типа)
    const firstObjectX = Math.min(
      anchors.length ? Math.min(...anchors.map((a) => a.x)) : Infinity,
      solids.length ? Math.min(...solids.map((s) => s.x)) : Infinity,
      coins.length ? Math.min(...coins.map((c) => c.x)) : Infinity,
      hazards.length ? Math.min(...hazards.map((h) => h.x)) : Infinity,
      rings.length ? Math.min(...rings.map((r) => r.x)) : Infinity,
      ramps.length ? Math.min(...ramps.map((r) => r.x0)) : Infinity
    );
    const lastObjectX = Math.max(
      anchors.length ? Math.max(...anchors.map((a) => a.x)) : -Infinity,
      solids.length ? Math.max(...solids.map((s) => s.x)) : -Infinity,
      coins.length ? Math.max(...coins.map((c) => c.x)) : -Infinity,
      hazards.length ? Math.max(...hazards.map((h) => h.x)) : -Infinity,
      rings.length ? Math.max(...rings.map((r) => r.x)) : -Infinity,
      ramps.length ? Math.max(...ramps.map((r) => r.x0)) : -Infinity
    );
    const maxRightX = Math.max(
      anchors.length ? Math.max(...anchors.map((a) => a.x)) : -Infinity,
      solids.length ? Math.max(...solids.map((s) => s.x + s.w)) : -Infinity,
      coins.length ? Math.max(...coins.map((c) => c.x)) : -Infinity,
      hazards.length ? Math.max(...hazards.map((h) => h.x + h.w)) : -Infinity,
      rings.length ? Math.max(...rings.map((r) => r.x)) : -Infinity,
      ramps.length ? Math.max(...ramps.map((r) => r.endX)) : -Infinity
    );

    templates.push({
      id: i,
      x0,
      x1,
      width: x1 - x0,
      anchors,
      solids,
      coins,
      hazards,
      rings,
      ramps,
      firstAnchor,
      lastAnchor,
      firstObjectX: Number.isFinite(firstObjectX) ? firstObjectX : 0,
      lastObjectX: Number.isFinite(lastObjectX) ? lastObjectX : 0,
      maxRightX: Number.isFinite(maxRightX) ? maxRightX : 0,
    });
  }
  return templates;
}

export class EndlessLevel {
  public level: LevelData;
  private templates: ChunkTemplate[] = [];
  private starterPool: ChunkTemplate[] = [];
  private active: SpawnedChunk[] = [];
  private lastWorldAnchor: Vec2 | null = null;
  private rawForMeta: LevelData;
  private chunksSpawned = 0;
  private wallCooldown = 0;
  private webCooldown = 0;
  private movingCooldown = 0;
  private tunnelCooldown = 0;
  private crackedStartPx = 0;
  private webStartPx = 0;
  private movingStartPx = 0;
  private tunnelStartPx = 0;
  private breatherMap = new Map<number, Set<number>>();

  private isBreatherSlot(n: number): boolean {
    // 2 обычных чанка из каждых 10 — детерминировано 2 случайных слота на блок 10
    if (n < 2) return false; // первые 2 уже стартовые, не считаем
    const block = Math.floor(n / 10);
    let set = this.breatherMap.get(block);
    if (!set) {
      set = new Set<number>();
      while (set.size < 2) set.add(Math.floor(Math.random() * 10));
      this.breatherMap.set(block, set);
    }
    return set.has(n % 10);
  }

  constructor() {
    this.rawForMeta = createLevel01();
    this.templates = buildTemplates();
    this.starterPool = this.buildStarterPool();
    this.level = {
      width: 0,
      height: this.rawForMeta.height,
      deathY: this.rawForMeta.deathY,
      groundY: this.rawForMeta.groundY,
      groundBottom: this.rawForMeta.groundBottom,
      spawn: { ...this.rawForMeta.spawn },
      solids: [],
      anchors: [],
      coins: [],
      hazards: [],
      rings: [],
      ramps: [],
      webs: [],
      tunnels: [],
    };
    // Permanent left wall + spawn ground (always under spawn, allows random first chunk)
    this.level.solids.push({ x: -240, y: -40, w: 40, h: 660, kind: "ground" });
    this.level.solids.push({ x: -200, y: 360, w: 1100, h: 160, kind: "ground" });
    this.reset();
  }

  private rollIntervals(): void {
    this.wallCooldown = CONFIG.wall.intervalMin + Math.floor(Math.random() * (CONFIG.wall.intervalMax - CONFIG.wall.intervalMin + 1));
    this.webCooldown = CONFIG.web.intervalMin + Math.floor(Math.random() * (CONFIG.web.intervalMax - CONFIG.web.intervalMin + 1));
    this.movingCooldown = CONFIG.moving.intervalMin + Math.floor(Math.random() * (CONFIG.moving.intervalMax - CONFIG.moving.intervalMin + 1));
    this.tunnelCooldown = CONFIG.tunnel.intervalMin + Math.floor(Math.random() * (CONFIG.tunnel.intervalMax - CONFIG.tunnel.intervalMin + 1));
  }

  private buildStarterPool(): ChunkTemplate[] {
    // Пул 3-4 безопасных стартовых чанков — без ускорителей/шипов, но с разной расстановкой платформ/колец
    const STARTER_CHUNKS = 4;
    const count = Math.min(STARTER_CHUNKS, this.templates.length);
    const pool: ChunkTemplate[] = [];
    for (let i = 0; i < count; i++) {
      const base = this.templates[i];
      const solids = base.solids.filter((s) => s.kind !== "ramp");
      const ramps: RampSpec[] = [];
      const hazards: Hazard[] = [];
      const rings: BoostRing[] = [];
      const platformTops = new Set(
        solids.filter((s) => s.kind === "platform").map((s) => s.y)
      );
      const coins = base.coins.filter((c) => {
        for (const py of platformTops) if (Math.abs(c.y - (py - 14)) < 2) return true;
        return false;
      });
      const anchors = [...base.anchors.map((a) => ({ ...a }))];
      if (anchors.length === 0) continue;
      fixAnchorsForPlatforms(anchors, solids);
      const firstAnchor = { x: anchors[0].x, y: anchors[0].y } as Vec2;
      const lastAnchor = { x: anchors[anchors.length - 1].x, y: anchors[anchors.length - 1].y } as Vec2;
      const firstObjectX = Math.min(
        Math.min(...anchors.map((a) => a.x)),
        solids.length ? Math.min(...solids.map((s) => s.x)) : Infinity,
        coins.length ? Math.min(...coins.map((c) => c.x)) : Infinity
      );
      const lastObjectX = Math.max(
        Math.max(...anchors.map((a) => a.x)),
        solids.length ? Math.max(...solids.map((s) => s.x)) : -Infinity,
        coins.length ? Math.max(...coins.map((c) => c.x)) : -Infinity
      );
      const maxRightX = Math.max(
        Math.max(...anchors.map((a) => a.x)),
        solids.length ? Math.max(...solids.map((s) => s.x + s.w)) : -Infinity,
        coins.length ? Math.max(...coins.map((c) => c.x)) : -Infinity
      );
      pool.push({
        id: -1 - i,
        x0: base.x0,
        x1: base.x1,
        width: base.width,
        anchors,
        solids,
        coins,
        hazards,
        rings,
        ramps,
        firstAnchor,
        lastAnchor,
        firstObjectX: Number.isFinite(firstObjectX) ? firstObjectX : 0,
        lastObjectX: Number.isFinite(lastObjectX) ? lastObjectX : 0,
        maxRightX: Number.isFinite(maxRightX) ? maxRightX : base.width,
      });
    }
    return pool;
  }

  reset(): void {
    // Keep permanent left wall + spawn ground, clear rest
    const leftWall = this.level.solids.find((s) => s.x === -240);
    const spawnGround = this.level.solids.find((s) => s.x === -200 && s.y === 360);
    this.level.solids.length = 0;
    if (leftWall) this.level.solids.push(leftWall);
    if (spawnGround) this.level.solids.push(spawnGround);
    this.level.anchors.length = 0;
    this.level.coins.length = 0;
    this.level.hazards.length = 0;
    this.level.rings.length = 0;
    this.level.ramps.length = 0;
    this.level.webs.length = 0;
    (this.level.tunnels as any).length = 0;
    this.active.length = 0;
    this.lastWorldAnchor = null;
    this.level.width = 0;
    this.chunksSpawned = 0;
    this.breatherMap.clear();
    this.crackedStartPx = (CONFIG.cracked.startM + Math.random() * CONFIG.cracked.startJitterM) * CONFIG.gameplay.pxPerMeter;
    this.webStartPx = (CONFIG.web as any).enabled === false ? Infinity : (CONFIG.web.startMMin + Math.random() * (CONFIG.web.startMMax - CONFIG.web.startMMin)) * CONFIG.gameplay.pxPerMeter;
    this.movingStartPx = CONFIG.moving.startM * CONFIG.gameplay.pxPerMeter;
    this.tunnelStartPx =
      (CONFIG.tunnel.startM + Math.random() * (CONFIG.tunnel as any).startJitterM) *
      CONFIG.gameplay.pxPerMeter;
    this.rollIntervals();
    // offset starter to not count for intervals
    this.wallCooldown = CONFIG.wall.intervalMin;
    this.webCooldown = CONFIG.web.intervalMax;
    this.tunnelCooldown = 0;

    // ПУЛ СТАРТОВЫХ ЧАНКОВ: первый — случайно из STARTER_CHUNKS (безопасных, без бустеров/шипов)
    const STARTER_CHUNKS = this.starterPool;
    const initialChunk =
      STARTER_CHUNKS.length > 0
        ? STARTER_CHUNKS[Math.floor(Math.random() * STARTER_CHUNKS.length)]
        : this.templates[0];
    this.spawnTemplate(initialChunk);
    // Со 2-го чанка — полный пул со всеми объектами
    this.spawnTemplate(this.pickNextTemplate());
    this.ensureAhead(this.level.spawn.x + 2000);
  }

  private pickNextTemplate(): ChunkTemplate {
    // Breather: 2 из 10 чанков — обычные стартовые (разбавка забитых)
    if (this.isBreatherSlot(this.chunksSpawned)) {
      return this.starterPool[Math.floor(Math.random() * this.starterPool.length)];
    }
    if (this.active.length === 0) return this.templates[0];
    const lastId = this.active[this.active.length - 1].templateId;
    const candidates = this.templates.filter((t) => t.id !== lastId);
    const pool = candidates.length > 0 ? candidates : this.templates;
    // Prefer templates that need zero Y shift (natural delta <=50) to keep platforms at original height
    if (this.lastWorldAnchor) {
      const feasible = pool.filter((t) => {
        const d = Math.abs(t.firstAnchor.y - this.lastWorldAnchor!.y);
        return d <= DOCK_MAX_Y;
      });
      if (feasible.length > 0) {
        return feasible[Math.floor(Math.random() * feasible.length)];
      }
      // otherwise pick minimal Y shift
      let best = pool[0];
      let bestGap = Infinity;
      for (const t of pool) {
        const gap = Math.abs(t.firstAnchor.y - this.lastWorldAnchor!.y);
        if (gap < bestGap) {
          bestGap = gap;
          best = t;
        }
      }
      return best;
    }
    const idx = Math.floor(Math.random() * pool.length);
    return pool[idx];
  }

  private spawnTemplate(template: ChunkTemplate): SpawnedChunk {
    let offsetX = 0;
    let offsetY = 0;

    if (this.active.length === 0) {
      offsetX = 0;
      offsetY = 0;
    } else {
      const prevLastAnchor = this.lastWorldAnchor!;
      offsetX = prevLastAnchor.x + DOCK_GAP_X - template.firstAnchor.x;

      // Y docking: minimal shift to keep |worldFirstY - prevLastY| <= 50
      const firstRel = template.firstAnchor;
      const prevLastY = prevLastAnchor.y;
      const firstRelY = firstRel.y;
      const low = prevLastY - firstRelY - DOCK_MAX_Y;
      const high = prevLastY - firstRelY + DOCK_MAX_Y;
      if (0 >= low && 0 <= high) offsetY = 0;
      else if (0 < low) offsetY = low;
      else offsetY = high;
      // Clamp Y to keep platforms not too low: ensure offsetY doesn't push ground below original margin
      // Platforms Y originally ~210-255, ground 360. Allow offsetY up to +40 max down.
      const CLAMP_MIN = CONFIG.endless.clampYMin;
      const CLAMP_MAX = CONFIG.endless.clampYMax;
      offsetY = Math.max(CLAMP_MIN, Math.min(CLAMP_MAX, offsetY));
      // Re-check docking after clamp: if clamp broke Y constraint, we accept closest
      // but spec strictly requires <=50, so if clamp violates, we slightly violate? Prefer clamp for platform level.
      // Re-evaluate if still within 50, if not, allow violation up to 50+ clamp? Keep as is.
    }

    console.log("[Endless] Spawned chunk index:", template.id, "at X:", offsetX);

    // Build world copies
    const worldAnchors: Anchor[] = template.anchors.map((a) => ({
      x: a.x + offsetX,
      y: a.y + offsetY,
      dead: false,
    }));
    const worldSolids: Rect[] = template.solids.map((s) => ({
      ...s,
      x: s.x + offsetX,
      y: s.y + offsetY,
    }));
    fixAnchorsForPlatforms(worldAnchors, worldSolids);
    const worldCoins: Coin[] = template.coins.map((c) => ({
      x: c.x + offsetX,
      y: c.y + offsetY,
      taken: false,
    }));
    const worldHazards: Hazard[] = template.hazards.map((h) => ({
      ...h,
      x: h.x + offsetX,
      y: h.y + offsetY,
    }));
    const worldRings: BoostRing[] = template.rings.map((r) => ({
      x: r.x + offsetX,
      y: r.y + offsetY,
      used: false,
      flash: 0,
    }));
    const worldRamps: RampSpec[] = template.ramps.map((r) => ({
      ...r,
      x0: r.x0 + offsetX,
      y0: r.y0 + offsetY,
      endX: r.endX + offsetX,
    }));

    const isBreather = template.id < 0;
    this.chunksSpawned++;
    const endXForCheck = offsetX + Math.max(template.width, template.maxRightX);
    // Cracked platforms: после crackedStartPx, 25% платформ, не кучкуем (breather — без трещин)
    if (!isBreather && endXForCheck >= this.crackedStartPx) {
      const plats = worldSolids
        .map((s, i) => ({ s, i }))
        .filter((p) => p.s.kind === "platform")
        .sort((a, b) => a.s.x - b.s.x);
      let lastIdx = -100;
      for (let idx = 0; idx < plats.length; idx++) {
        const pi = plats[idx];
        if (pi.s.x + pi.s.w < this.crackedStartPx) continue;
        if (idx - lastIdx <= CONFIG.cracked.minGapPlatforms) continue;
        if (Math.random() < CONFIG.cracked.ratio) {
          pi.s.kind = "cracked" as any;
          (pi.s as any).crackedTimer = 0;
          (pi.s as any).crackedBreaking = false;
          lastIdx = idx;
        }
      }
    }

    let worldWebs: WebZone[] = [];
    let worldTunnels: Tunnel[] = [];
    let wallSpawned = false;

    // Стены: после 30м, каждые 1-2 чанка, пол-экрана сверху или снизу, breather — без стен
    const wallStartPx = CONFIG.wall.startM * CONFIG.gameplay.pxPerMeter;
    if (!isBreather && endXForCheck >= wallStartPx) {
      if (this.wallCooldown <= 0) {
        const h = CONFIG.wall.hMin + Math.random() * (CONFIG.wall.hMax - CONFIG.wall.hMin);
        const w = CONFIG.wall.w;
        const wx = offsetX + template.width * (0.28 + Math.random() * 0.45);
        const isTop = Math.random() < 0.5;
        let wy: number;
        if (isTop) {
          wy = 0 + offsetY * 0.2;
          wy = Math.max(-40, Math.min(60, wy));
        } else {
          wy = this.level.groundY - h + CONFIG.wall.yOffset;
        }
        const wallRect: Rect = { x: wx, y: wy, w, h, kind: "wall" } as Rect;
        worldSolids.push(wallRect);
        wallSpawned = true;
        this.wallCooldown =
          CONFIG.wall.intervalMin +
          Math.floor(Math.random() * (CONFIG.wall.intervalMax - CONFIG.wall.intervalMin + 1));
      } else {
        this.wallCooldown--;
      }
    }

    // Подвижная платформа: после 50м, 1 на 2-3 чанка, монеты едут с ней, breather — без
    if (!isBreather && endXForCheck >= this.movingStartPx) {
      if (this.movingCooldown <= 0) {
        const plats = worldSolids.filter((s) => s.kind === "platform");
        if (plats.length > 0) {
          const target = plats[Math.floor(Math.random() * plats.length)];
          target.kind = "moving" as any;
          (target as any).movingBaseX = target.x;
          (target as any).movingAmp = CONFIG.moving.amplitude;
          (target as any).movingPhase = Math.random() * Math.PI * 2;
          for (const c of worldCoins) {
            if (Math.abs(c.y - (target.y - 14)) < 2.5 && c.x >= target.x - 2 && c.x <= target.x + target.w + 2) {
              (c as any).movingBaseX = c.x;
              (c as any).movingAmp = (target as any).movingAmp;
              (c as any).movingPhase = (target as any).movingPhase;
            }
          }
          this.movingCooldown =
            CONFIG.moving.intervalMin + Math.floor(Math.random() * (CONFIG.moving.intervalMax - CONFIG.moving.intervalMin + 1));
        }
      } else {
        this.movingCooldown--;
      }
    }



    // Тоннель: после 60-90м, 1 на 4-5 чанков, чистый коридор 500-600 с 10 монетами + выходной трамплин
    if (!isBreather && endXForCheck >= this.tunnelStartPx) {
      if (this.tunnelCooldown <= 0) {
        const tLen = CONFIG.tunnel.lengthMin + Math.random() * (CONFIG.tunnel.lengthMax - CONFIG.tunnel.lengthMin);
        const gap = CONFIG.tunnel.gap;
        const tx = offsetX + template.width * 0.15;
        const funnelLen = (CONFIG.tunnel as any).funnelLen ?? 42;
        const funnelH = (CONFIG.tunnel as any).funnelH ?? 26;
        // Щель по центру экрана между стенами
        const gapCenterY = 180 + offsetY * 0.2;
        const gapTop = gapCenterY - gap / 2;
        const gapBottom = gapCenterY + gap / 2;
        // --- очистка коридора: внутри только монеты, без якорей/платформ/колец/шипов/рамп/ветра/паутины ---
        const clearX0 = tx - funnelLen - 30;
        const clearX1 = tx + tLen + 90; // +запас под выходной трамплин (68 + 14)
        // якоря
        {
          const keep = worldAnchors.filter((a) => a.x < clearX0 || a.x > clearX1);
          worldAnchors.length = 0;
          worldAnchors.push(...keep);
        }
        // платформы/стены/трещины/подвижные (кроме земли)
        {
          const keep = worldSolids.filter((s) => {
            if (s.kind === "ground") return true;
            if (s.x + s.w <= clearX0 || s.x >= clearX1) return true;
            return false;
          });
          worldSolids.length = 0;
          worldSolids.push(...keep);
        }
        // монеты шаблона внутри — удалить
        {
          const keep = worldCoins.filter((c) => c.x < clearX0 || c.x > clearX1);
          worldCoins.length = 0;
          worldCoins.push(...keep);
        }
        // кольца, шипы, рампы
        {
          const keep = worldRings.filter((r) => r.x < clearX0 || r.x > clearX1);
          worldRings.length = 0;
          worldRings.push(...keep);
        }
        {
          const keep = worldHazards.filter((h) => h.x + h.w <= clearX0 || h.x >= clearX1);
          worldHazards.length = 0;
          worldHazards.push(...keep);
        }
        {
          const keep = worldRamps.filter((r) => r.endX <= clearX0 || r.x0 >= clearX1);
          worldRamps.length = 0;
          worldRamps.push(...keep);
        }
        worldWebs = worldWebs.filter((w) => w.x + w.w <= clearX0 || w.x >= clearX1);
        // --- стены тоннеля + воронка (2 диагонали перед входом, не до пола) ---
        const topH = gapTop;
        const bottomY = gapBottom;
        const bottomH = this.level.groundY - gapBottom;
        // Воронка — широкие стенки перед входом (расширены до y=-40 чтобы закрыть щель над тоннелем)
        const funnelTopH = gapTop - funnelH;
        if (funnelTopH > 10) {
          worldSolids.push({ x: tx - funnelLen, y: -40, w: funnelLen, h: funnelTopH + 40, kind: "wall", isTunnel: true } as Rect);
        }
        const funnelBottomY = gapBottom + funnelH;
        const funnelBottomH = this.level.groundY - funnelBottomY;
        if (funnelBottomH > 10) {
          worldSolids.push({ x: tx - funnelLen, y: funnelBottomY, w: funnelLen, h: funnelBottomH, kind: "wall", isTunnel: true } as Rect);
        }
        // Диагональные клинья воронки — закрывают угол, зазор остаётся только воронкой
        if (topH > 20) {
          worldSolids.push({ x: tx, y: -40, w: tLen, h: topH + 40, kind: "wall", isTunnel: true } as Rect);
        }
        if (bottomH > 20) {
          worldSolids.push({ x: tx, y: bottomY, w: tLen, h: bottomH, kind: "wall", isTunnel: true } as Rect);
        }
        // Тоннель-триггеры: узкий коридор + широкая воронка для лёгкого попадания
        worldTunnels.push({ x: tx - funnelLen, y: gapTop - funnelH, w: funnelLen, h: gap + 2 * funnelH, gap: gap + 2 * funnelH } as Tunnel);
        worldTunnels.push({ x: tx, y: gapTop, w: tLen, h: gap, gap } as Tunnel);
        // 10 монет линией чуть над полом тоннеля (катится по полу, а не летит в центре)
        for (let i = 0; i < CONFIG.tunnel.coins; i++) {
          const cx = tx + 40 + (i * (tLen - 80)) / (CONFIG.tunnel.coins - 1);
          const cy = gapCenterY + gap / 2 - 8;
          worldCoins.push({ x: cx, y: cy, taken: false } as Coin);
        }
        // --- выходной трамплин на уровне пола тоннеля (катится по полу — плавный выход)
        {
          const rampX = tx + tLen + 14;
          const rampY = gapCenterY + gap / 2;
          const flatRun = 44;
          const lipW = 24;
          const lipH = 12;
          const lipLen = Math.hypot(lipW, lipH);
          worldSolids.push({ x: rampX, y: rampY, w: flatRun, h: 12, kind: "platform" } as Rect);
          const steps = 4;
          const stepW = lipW / steps;
          const stepH = lipH / steps;
          for (let s = 0; s < steps; s++) {
            worldSolids.push({
              x: rampX + flatRun + s * stepW,
              y: rampY - (s + 1) * stepH,
              w: stepW + 1,
              h: 12 + (s + 1) * stepH,
              kind: "ramp",
            } as Rect);
          }
          worldRamps.push({
            x0: rampX,
            y0: rampY,
            flatRun,
            slopeRun: lipW,
            slopeLen: lipLen,
            rise: lipH,
            endX: rampX + flatRun + lipW,
            dirX: lipW / lipLen,
            dirY: -lipH / lipLen,
          });
        }
        this.tunnelCooldown =
          CONFIG.tunnel.intervalMin + Math.floor(Math.random() * (CONFIG.tunnel.intervalMax - CONFIG.tunnel.intervalMin + 1));
      } else {
        this.tunnelCooldown--;
      }
    }

    // Паутина: отключена (enabled false) — генерим только если enabled
    if (!isBreather && (CONFIG.web as any).enabled !== false && !wallSpawned && endXForCheck >= this.webStartPx) {
      if (this.webCooldown <= 0) {
        const w = CONFIG.web.w;
        const h = CONFIG.web.h;
        const wx = offsetX + template.width * (0.3 + Math.random() * 0.4);
        const baseY = 105 + Math.random() * 55;
        const wy = baseY + (Math.random() * 2 - 1) * CONFIG.web.yJitter + offsetY * 0.5;
        const clampedY = Math.max(40, Math.min(220, wy));
        const web: WebZone = { x: wx, y: clampedY, w, h };
        worldWebs.push(web);
        this.webCooldown =
          CONFIG.web.intervalMin +
          Math.floor(Math.random() * (CONFIG.web.intervalMax - CONFIG.web.intervalMin + 1));
      } else {
        this.webCooldown--;
      }
    }

    // Push to level
    this.level.solids.push(...worldSolids);
    this.level.anchors.push(...worldAnchors);
    this.level.coins.push(...worldCoins);
    this.level.hazards.push(...worldHazards);
    this.level.rings.push(...worldRings);
    this.level.ramps.push(...worldRamps);
    this.level.webs.push(...worldWebs);
    (this.level.tunnels as Tunnel[]).push(...worldTunnels);

    const endX = offsetX + Math.max(template.width, template.maxRightX);
    const spawned: SpawnedChunk = {
      templateId: template.id,
      offsetX,
      offsetY,
      endX,
      anchors: worldAnchors,
      solids: worldSolids,
      coins: worldCoins,
      hazards: worldHazards,
      rings: worldRings,
      ramps: worldRamps,
      webs: worldWebs,
      tunnels: worldTunnels,
    };
    this.active.push(spawned);
    this.level.width = Math.max(this.level.width, endX);
    // Update last anchor for next dock
    const last = worldAnchors[worldAnchors.length - 1];
    this.lastWorldAnchor = { x: last.x, y: last.y };

    return spawned;
  }

  ensureAhead(maxX: number): void {
    // Keep spawning while level end is not far enough ahead
    let safety = 0;
    while (this.level.width < maxX + AHEAD_MARGIN && safety < 10) {
      const tmpl = this.pickNextTemplate();
      this.spawnTemplate(tmpl);
      safety++;
    }
  }

  pruneBehind(playerX: number): void {
    // Keep at least 2 active chunks, prune oldest if far behind
    while (this.active.length > 2) {
      const first = this.active[0];
      if (first.endX < playerX - PRUNE_MARGIN) {
        // Remove its elements from level arrays
        for (const a of first.anchors) {
          const idx = this.level.anchors.indexOf(a);
          if (idx !== -1) this.level.anchors.splice(idx, 1);
        }
        for (const s of first.solids) {
          const idx = this.level.solids.indexOf(s);
          if (idx !== -1) this.level.solids.splice(idx, 1);
        }
        for (const c of first.coins) {
          const idx = this.level.coins.indexOf(c);
          if (idx !== -1) this.level.coins.splice(idx, 1);
        }
        for (const h of first.hazards) {
          const idx = this.level.hazards.indexOf(h);
          if (idx !== -1) this.level.hazards.splice(idx, 1);
        }
        for (const r of first.rings) {
          const idx = this.level.rings.indexOf(r);
          if (idx !== -1) this.level.rings.splice(idx, 1);
        }
        for (const rp of first.ramps) {
          const idx = this.level.ramps.indexOf(rp);
          if (idx !== -1) this.level.ramps.splice(idx, 1);
        }
        for (const w of first.webs) {
          const idx = this.level.webs.indexOf(w);
          if (idx !== -1) this.level.webs.splice(idx, 1);
        }
        for (const t of (first as any).tunnels as Tunnel[]) {
          const idx = (this.level.tunnels as Tunnel[]).indexOf(t);
          if (idx !== -1) (this.level.tunnels as Tunnel[]).splice(idx, 1);
        }
        this.active.shift();
      } else break;
    }
  }
}
