export interface Vec2 {
  x: number;
  y: number;
}

export interface Anchor extends Vec2 {
  dead?: boolean;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  kind?: "ground" | "platform" | "ramp" | "wall" | "cracked" | "moving";
  crackedTimer?: number;
  crackedBreaking?: boolean;
  movingBaseX?: number;
  movingAmp?: number;
  movingPhase?: number;
  isTunnel?: boolean;
}

export interface WebZone {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Tunnel {
  x: number;
  y: number;
  w: number;
  h: number;
  gap: number;
}

export interface BoostRing extends Vec2 {
  used: boolean;
  flash: number;
}

export interface RampSpec {
  x0: number;
  y0: number;
  flatRun: number;
  slopeRun: number;
  slopeLen: number;
  rise: number;
  endX: number;
  dirX: number;
  dirY: number;
}

export interface Coin extends Vec2 {
  taken: boolean;
}

export interface Hazard {
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "spike";
}

export interface LevelData {
  width: number;
  height: number;
  deathY: number;
  groundY: number;
  groundBottom: number;
  spawn: Vec2;
  solids: Rect[];
  anchors: Anchor[];
  coins: Coin[];
  hazards: Hazard[];
  rings: BoostRing[];
  ramps: RampSpec[];
  webs: WebZone[];
  tunnels: Tunnel[];
}
