import type {
  Anchor,
  BoostRing,
  Coin,
  Hazard,
  LevelData,
  RampSpec,
  Rect,
} from "./types";

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GROUND_Y = 360;
const GROUND_H = 160;

const GROUND_SEGMENTS: Array<[number, number]> = [
  [-200, 1100],
  [1150, 1300],
  [2750, 1450],
  [4480, 1750],
  [6580, 1850],
  [8760, 2000],
  [11180, 1660],
  [12840, 1400],
  [14560, 1500],
  [16400, 1400],
  [18150, 1400],
  [19900, 1500],
  [21750, 1500],
  [23600, 1500],
  [25450, 1500],
  [27300, 1600],
  [29250, 1600],
  [31200, 1600],
  [33150, 1700],
  [35250, 1700],
  [37350, 1700],
  [39500, 1700],
  [41650, 1800],
  [43800, 700],
];

const PLATFORMS: Array<[number, number, number]> = [
  [430, 250, 90],
  [930, 255, 70],
  [1660, 240, 80],
  [2560, 245, 80],
  [3350, 230, 90],
  [4310, 250, 80],
  [5200, 235, 90],
  [5950, 255, 80],
  [6330, 240, 90],
  [7250, 230, 100],
  [8050, 250, 80],
  [8520, 240, 90],
  [9500, 235, 90],
  [10300, 250, 90],
  [10890, 240, 100],
  [11900, 230, 90],
  [13100, 220, 90],
  [13900, 210, 90],
  [14800, 225, 90],
  [15600, 215, 90],
  [16700, 230, 90],
  [17400, 220, 90],
  [18300, 225, 90],
  [19000, 215, 90],
  [20150, 225, 100],
  [21000, 210, 90],
  [22000, 220, 100],
  [22900, 210, 90],
  [23850, 225, 100],
  [24700, 215, 90],
  [25700, 220, 100],
  [26600, 210, 90],
  [27600, 225, 100],
  [28500, 215, 90],
  [29500, 220, 100],
  [30400, 210, 90],
  [31450, 225, 100],
  [32300, 215, 90],
  [33400, 220, 100],
  [34300, 210, 90],
  [35500, 220, 100],
  [36400, 210, 90],
  [37600, 225, 100],
  [38500, 215, 90],
  [39750, 220, 100],
  [40600, 210, 90],
  [41900, 225, 100],
  [42800, 215, 90],
];

const HEIGHT_PATTERN = [55, 0, 45, 10, 60, 20, 50, 5];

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

function buildAnchors(width: number): Anchor[] {
  const anchors: Anchor[] = [];
  for (let x = 200; x <= width - 500; x += 195) {
    const i = Math.floor((x - 200) / 195);
    anchors.push({ x, y: 125 + HEIGHT_PATTERN[i % HEIGHT_PATTERN.length] });
  }
  for (let i = 0; i < GROUND_SEGMENTS.length - 1; i++) {
    const end = GROUND_SEGMENTS[i][0] + GROUND_SEGMENTS[i][1];
    const start = GROUND_SEGMENTS[i + 1][0];
    if (start > end) {
      anchors.push({ x: (end + start) / 2, y: 150 });
    }
  }
  dedupeAnchors(anchors, 40);
  return anchors;
}

function buildHazards(): Hazard[] {
  const rng = mulberry32(90210);
  const hazards: Hazard[] = [];

  for (let i = 1; i < GROUND_SEGMENTS.length; i++) {
    const [sx, sw] = GROUND_SEGMENTS[i];
    let x = sx + 120 + rng() * 120;
    while (x < sx + sw - 160) {
      if (rng() < 0.55) {
        hazards.push({
          x,
          y: GROUND_Y - 12,
          w: 60 + rng() * 60,
          h: 12,
          kind: "spike",
        });
      }
      x += 240 + rng() * 260;
    }
  }
  return hazards;
}

const LIP_W = 24;
const LIP_H = 12;

function buildCoins(anchors: Anchor[]): Coin[] {
  const rng = mulberry32(20260825);
  const coins: Coin[] = [];
  for (let i = 0; i < PLATFORMS.length; i++) {
    const [px, py, pw0] = PLATFORMS[i];
    if (i % 4 === 3) {
      const flatRun = Math.round(pw0 * 1.5) - LIP_W;
      const n = 1 + Math.floor(rng() * 2);
      for (let j = 0; j < n; j++) {
        coins.push({
          x: px + 15 + rng() * (flatRun - 30),
          y: py - 14,
          taken: false,
        });
      }
    } else {
      if (rng() < 0.75) {
        const n = 1 + Math.floor(rng() * 2);
        for (let j = 0; j < n; j++) {
          coins.push({
            x: px + pw0 / 2 + (j - (n - 1) / 2) * 18,
            y: py - 14,
            taken: false,
          });
        }
      }
    }
  }
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (b.x - a.x > 300 && rng() < 0.08) {
      const cx = (a.x + b.x) / 2;
      const cy = Math.max(a.y, b.y) + 50;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 3; c++) {
          coins.push({ x: cx + (c - 1) * 26, y: cy + (r - 1) * 26, taken: false });
        }
      }
    }
  }
  return coins;
}

function buildRings(anchors: Anchor[]): BoostRing[] {
  const rng = mulberry32(777);
  const rings: BoostRing[] = [];
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i];
    const b = anchors[i + 1];
    if (rng() < 0.15) {
      rings.push({ x: (a.x + b.x) / 2, y: 70 + rng() * 55, used: false, flash: 0 });
    }
  }
  return rings;
}

export function createLevel01(): LevelData {
  const width = 44540;
  const solids: Rect[] = [
    { x: -240, y: -40, w: 40, h: 660, kind: "ground" },
  ];
  for (const [x, w] of GROUND_SEGMENTS) {
    solids.push({ x, y: GROUND_Y, w, h: GROUND_H, kind: "ground" });
  }
  const coins: Coin[] = [];
  const ramps: RampSpec[] = [];
  for (let i = 0; i < PLATFORMS.length; i++) {
    const [x, y, w0] = PLATFORMS[i];
    if (i % 4 === 3) {
      const w = Math.round(w0 * 1.5);
      const flatRun = w - LIP_W;
      const steps = 4;
      const stepW = LIP_W / steps;
      const stepH = LIP_H / steps;
      solids.push({ x, y, w: flatRun, h: 12, kind: "platform" });
      for (let s = 0; s < steps; s++) {
        solids.push({
          x: x + flatRun + s * stepW,
          y: y - (s + 1) * stepH,
          w: stepW + 1,
          h: 12 + (s + 1) * stepH,
          kind: "ramp",
        });
      }
      const len = Math.hypot(LIP_W, LIP_H);
      ramps.push({
        x0: x,
        y0: y,
        flatRun,
        slopeRun: LIP_W,
        slopeLen: len,
        rise: LIP_H,
        endX: x + w,
        dirX: LIP_W / len,
        dirY: -LIP_H / len,
      });
    } else {
      solids.push({ x, y, w: w0, h: 12, kind: "platform" });
    }
  }
  solids.push({ x: 44500, y: -40, w: 40, h: 660, kind: "ground" });

  const anchors: Anchor[] = buildAnchors(width);
  coins.push(...buildCoins(anchors));

  return {
    width,
    height: 620,
    deathY: 680,
    groundY: GROUND_Y,
    groundBottom: GROUND_Y + GROUND_H,
    spawn: { x: 56, y: 70 },
    solids,
    anchors,
    coins,
    hazards: buildHazards(),
    rings: buildRings(anchors),
    ramps,
    webs: [],
    tunnels: [],
  };
}
