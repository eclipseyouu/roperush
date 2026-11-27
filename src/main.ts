import { Game } from "./core/Game";

const canvas = document.getElementById("game") as HTMLCanvasElement;
const debugEl = document.getElementById("debug") as HTMLElement;

function fatal(label: string, e: unknown): void {
  const msg = e instanceof Error ? `${e.message}\n${e.stack ?? ""}` : String(e);
  debugEl.textContent = `${label}: ${msg}`;
  debugEl.style.color = "#e43b44";
  debugEl.style.maxWidth = "90vw";
  debugEl.style.whiteSpace = "pre-wrap";
}

window.addEventListener("error", (e) => fatal("window.error", e.error ?? e.message));
window.addEventListener("unhandledrejection", (e) => fatal("promise", e.reason));

try {
  const game = new Game(canvas, debugEl, document.body, document.body);
  game.start();
} catch (e) {
  fatal("init", e);
}
