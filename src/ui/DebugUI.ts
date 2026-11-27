import { CONFIG } from "../config";

export interface DebugData {
  fps: number;
  frameMs: number;
  physSteps: number;
  pos: { x: number; y: number };
  vel: { x: number; y: number };
  speed: number;
  grounded: boolean;
  hookHeld: boolean;
  state: string;
  ropeLen: number;
  anchorDist: number;
  tensionCur: number;
  tensionTarget: number;
  swingAngle: number;
  angularVel: number;
  nextAnchorDist: number | null;
  camX: number;
  camY: number;
  scale: number;
  fwX: number;
  fwGap: number;
  fwActive: boolean;
  hookCd: number;
  sideStuckTime: number;
  sidePullActive: boolean;
}

export class DebugUI {
  constructor(private el: HTMLElement) {}

  setVisible(v: boolean): void {
    this.el.style.display = v ? "block" : "none";
  }

  update(d: DebugData): void {
    this.el.textContent =
      `FPS      ${d.fps.toFixed(0)}\n` +
      `frame    ${d.frameMs.toFixed(2)} ms\n` +
      `phys     x${d.physSteps} @ ${CONFIG.physics.timestep * 1000} ms\n` +
      `scale    x${d.scale}\n` +
      `pos      ${d.pos.x.toFixed(1)}, ${d.pos.y.toFixed(1)}\n` +
      `vel      ${d.vel.x.toFixed(1)}, ${d.vel.y.toFixed(1)}\n` +
      `speed    ${d.speed.toFixed(1)}\n` +
      `state    ${d.state}${d.grounded ? " (grounded)" : ""}\n` +
      `hook     ${d.hookHeld ? "HELD" : "-"}${d.hookCd > 0 ? ` (cd ${d.hookCd.toFixed(2)})` : ""}\n` +
      `rope len ${d.ropeLen.toFixed(1)} (dist ${d.anchorDist.toFixed(1)})\n` +
      `tension  ${d.tensionCur.toFixed(2)} -> ${d.tensionTarget.toFixed(2)}\n` +
      `angle    ${d.swingAngle.toFixed(1)} deg\n` +
      `ang.vel  ${d.angularVel.toFixed(2)} rad/s\n` +
      `next anch ${d.nextAnchorDist === null ? "-" : d.nextAnchorDist.toFixed(0)} px\n` +
      `sideStk  ${d.sideStuckTime.toFixed(3)} ${d.sidePullActive ? "PULL" : ""}\n` +
      `cam      ${d.camX.toFixed(1)}, ${d.camY.toFixed(1)}\n` +
      `fire     x${d.fwX.toFixed(0)} gap ${d.fwGap.toFixed(0)} ${d.fwActive ? "ON" : "grace"}\n`;
  }
}
