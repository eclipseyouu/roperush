import { describe, it, expect } from "vitest";
import { solveRopeConstraint } from "../src/rope/RopeConstraint";

function makePlayer(x: number, y: number, vx: number, vy: number) {
  return {
    pos: { x, y },
    vel: { x: vx, y: vy },
    boosted: false,
    highSpeedNoDamp: 0,
  } as any;
}

const ANCHOR = { x: 0, y: 0 };

describe("solveRopeConstraint", () => {
  it("ограничивает расстояние длиной верёвки", () => {
    const p = makePlayer(200, 0, 0, 0);
    solveRopeConstraint(p, ANCHOR, 100, 1, 3);
    expect(Math.hypot(p.pos.x, p.pos.y)).toBeCloseTo(100, 0);
  });

  it("не меняет позицию, если верёвка не натянута", () => {
    const p = makePlayer(50, 0, 10, 20);
    const violated = solveRopeConstraint(p, ANCHOR, 100, 1, 3);
    expect(violated).toBe(false);
    expect(p.pos.x).toBe(50);
    expect(p.pos.y).toBe(0);
  });

  it("сохраняет модуль скорости при проекции на касательную", () => {
    const p = makePlayer(200, 0, 0, 100);
    solveRopeConstraint(p, ANCHOR, 100, 1, 3);
    expect(Math.hypot(p.vel.x, p.vel.y)).toBeCloseTo(100, 0);
  });

  it("не даёт NaN, если игрок совпал с якорем", () => {
    const p = makePlayer(0, 0, 0, 0);
    expect(() => solveRopeConstraint(p, ANCHOR, 100, 1, 3)).not.toThrow();
    expect(Number.isFinite(p.pos.x)).toBe(true);
    expect(Number.isFinite(p.vel.x)).toBe(true);
  });

  it("ограничивает чрезмерную скорость (центробежный потолок)", () => {
    const p = makePlayer(200, 0, 0, 5000);
    solveRopeConstraint(p, ANCHOR, 100, 1, 3);
    expect(Math.hypot(p.vel.x, p.vel.y)).toBeLessThanOrEqual(821);
  });

  it("использует повышенный потолок в окне буста", () => {
    const p = makePlayer(200, 0, 0, 5000);
    p.boosted = true;
    solveRopeConstraint(p, ANCHOR, 100, 1, 3);
    const speed = Math.hypot(p.vel.x, p.vel.y);
    expect(speed).toBeGreaterThan(821);
    expect(speed).toBeLessThanOrEqual(1051);
  });
});
