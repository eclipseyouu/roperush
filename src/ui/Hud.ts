import { ICON_COIN_URL } from "./icons";

export class Hud {
  onRestart: (() => void) | null = null;
  private static activeQuestToasts = 0;

  private el: HTMLElement;
  private distanceEl: HTMLElement;
  private bestEl: HTMLElement;
  private crystalsEl: HTMLElement;
  private magnetEl: HTMLElement;
  private coinsRow: HTMLElement;
  private restartBtn: HTMLButtonElement;
  private activeNotices: HTMLElement[] = [];

  constructor(container: HTMLElement) {
    this.el = document.createElement("div");
    this.el.id = "hud";

    this.distanceEl = document.createElement("div");
    this.distanceEl.className = "hud-distance";
    this.bestEl = document.createElement("div");
    this.bestEl.className = "hud-best";
    this.crystalsEl = document.createElement("div");
    this.crystalsEl.className = "hud-crystals";
    this.magnetEl = document.createElement("span");
    this.magnetEl.className = "hud-magnet";
    this.magnetEl.textContent = "🧲";
    this.magnetEl.style.fontSize = "14px";
    this.magnetEl.style.lineHeight = "1";
    this.magnetEl.style.display = "none";
    this.magnetEl.title = "Магнит активен";
    this.coinsRow = document.createElement("div");
    this.coinsRow.style.display = "flex";
    this.coinsRow.style.alignItems = "center";
    this.coinsRow.style.justifyContent = "center";
    this.coinsRow.style.gap = "6px";
    this.coinsRow.appendChild(this.crystalsEl);
    this.coinsRow.appendChild(this.magnetEl);

    this.restartBtn = document.createElement("button");
    this.restartBtn.id = "restart-btn";
    this.restartBtn.textContent = "⟳";
    this.restartBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.onRestart?.();
    });

    this.el.appendChild(this.distanceEl);
    this.el.appendChild(this.bestEl);
    this.el.appendChild(this.coinsRow);
    container.appendChild(this.restartBtn);
    container.appendChild(this.el);
    this.setVisible(false);
  }

  setVisible(v: boolean): void {
    this.el.style.display = v ? "block" : "none";
    this.restartBtn.style.display = v ? "block" : "none";
  }

  setDistance(meters: number): void {
    if (this.distanceEl.textContent !== `${meters} m`) {
      this.distanceEl.textContent = `${meters} m`;
    }
  }

  setBest(meters: number): void {
    this.bestEl.textContent = meters > 0 ? `best ${meters} m` : "";
  }

  setCoins(count: number): void {
    const next = `<img src="${ICON_COIN_URL}" style="width:28px;height:28px;image-rendering:pixelated;display:block"><span class="hud-coins-num">${count}</span>`;
    if (this.crystalsEl.innerHTML !== next) {
      this.crystalsEl.innerHTML = next;
    }
  }

  setMagnetActive(active: boolean): void {
    this.magnetEl.style.display = active ? "inline" : "none";
  }

  showNotice(text: string): void {
    const n = document.createElement("div");
    n.className = "hud-notice";
    n.textContent = text;
    this.activeNotices.push(n);
    document.body.appendChild(n);
    this.layoutNotices();
    window.setTimeout(() => {
      const i = this.activeNotices.indexOf(n);
      if (i >= 0) this.activeNotices.splice(i, 1);
      n.remove();
      this.layoutNotices();
    }, 4200);
  }

  private layoutNotices(): void {
    const baseTop = 90;
    const step = 34;
    this.activeNotices.forEach((el, i) => {
      el.style.top = `${baseTop + i * step}px`;
    });
  }

  showQuestsIntro(
    tasks: Array<{ text: string; prog: number; target: number }>
  ): void {
    if (tasks.length === 0) return;
    const box = document.createElement("div");
    box.className = "quests-intro";
    for (const t of tasks) {
      const line = document.createElement("div");
      line.textContent = `• ${t.text}: ${Math.min(t.prog, t.target)}/${t.target}`;
      box.appendChild(line);
    }
    document.body.appendChild(box);
    window.setTimeout(() => box.remove(), 4100);
  }

  showQuestToast(questText: string): void {
    const index = Hud.activeQuestToasts;
    Hud.activeQuestToasts++;
    const t = document.createElement("div");
    t.className = "quest-toast";
    t.style.top = `${20 + index * 78}px`;

    const icon = document.createElement("div");
    icon.className = "qt-icon";
    icon.innerHTML =
      '<svg viewBox="0 0 8 8" shape-rendering="crispEdges"><path d="M1 4 L3 6 L7 1" stroke="#2ecc71" stroke-width="2" fill="none"/></svg>';

    const col = document.createElement("div");
    col.className = "qt-col";
    const title = document.createElement("div");
    title.className = "qt-title";
    title.textContent = "✓ ЗАДАНИЕ ВЫПОЛНЕНО!";
    const name = document.createElement("div");
    name.className = "qt-name";
    name.textContent = questText;
    col.appendChild(title);
    col.appendChild(name);

    t.appendChild(icon);
    t.appendChild(col);
    document.body.appendChild(t);
    window.setTimeout(() => {
      t.remove();
      Hud.activeQuestToasts--;
    }, 3500);
  }
}
