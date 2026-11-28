import { Game } from "./core/Game";
import { Logger } from "./core/Logger";

const canvas = document.getElementById("game") as HTMLCanvasElement | null;
const debugEl = document.getElementById("debug") as HTMLElement | null;

function fatal(label: string, e: unknown): void {
  const msg = e instanceof Error ? `${e.message}\n${e.stack ?? ""}` : String(e);
  Logger.critical(`${label}: ${msg}`);
  if (!debugEl) return;
  debugEl.textContent = `${label}: ${msg}`;
  debugEl.style.color = "#e43b44";
  debugEl.style.maxWidth = "90vw";
  debugEl.style.whiteSpace = "pre-wrap";
}

window.addEventListener("error", (e) => fatal("window.error", e.error ?? e.message));
window.addEventListener("unhandledrejection", (e) => fatal("promise", e.reason));

// Проверка входных данных: обязательные DOM-элементы должны существовать,
// иначе бросаем понятную ошибку вместо неясного падения на null.
if (!canvas) {
  fatal("init", new Error("Не найден элемент <canvas id=\"game\">"));
} else {
  try {
    Logger.init();
    const game = new Game(canvas, debugEl ?? document.createElement("div"), document.body, document.body);
    game.start();
  } catch (e) {
    fatal("init", e);
  }
}
