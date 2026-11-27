import { CONFIG } from "../config";
import { ICON_COIN_URL } from "./icons";
import iconRecordUrl from "../assets/icons/icon_record.png";

export class DeathScreen {
  onRetry: (() => void) | null = null;
  onMenu: (() => void) | null = null;
  onRevive: (() => void) | null = null;

  private el: HTMLElement;
  private titleEl: HTMLElement;
  private bigDistEl: HTMLElement;
  private bestPlate: HTMLElement;
  private bestValueEl: HTMLElement;
  private newBestEl: HTMLElement;
  private coinsEl: HTMLElement;
  private nearMissEl: HTMLElement;

  private reviveBtn: HTMLButtonElement;
  private reviveIcon: HTMLElement;
  private reviveTitle: HTMLElement;
  private reviveSub: HTMLElement;
  private reviveFill: HTMLElement;
  private reviveEmbers: HTMLElement;

  private timer = 0;
  private maxTimer = 5;
  private elapsed = 0;
  private emberTimer = 0;
  private ticking = false;
  private canRevive = false;
  private consumed = false;

  constructor(container: HTMLElement) {
    this.el = document.createElement("div");
    this.el.id = "death-screen";

    const panel = document.createElement("div");
    panel.className = "death-panel";

    this.titleEl = document.createElement("div");
    this.titleEl.className = "death-title";
    this.titleEl.textContent = "НЕУДАЧА!";

    const big = document.createElement("div");
    big.className = "death-big";
    this.bigDistEl = document.createElement("span");
    this.bigDistEl.className = "death-big-num";
    const unit = document.createElement("span");
    unit.className = "death-big-unit";
    unit.textContent = " м";
    big.appendChild(this.bigDistEl);
    big.appendChild(unit);

    const plates = document.createElement("div");
    plates.className = "death-plates";
    this.bestPlate = document.createElement("div");
    this.bestPlate.className = "death-plate";
    this.bestPlate.style.display = "flex";
    this.bestPlate.style.alignItems = "center";
    this.bestPlate.style.gap = "6px";
    const bestIcon = document.createElement("img");
    bestIcon.src = iconRecordUrl;
    bestIcon.alt = "🏆";
    bestIcon.style.cssText = "width:36px;height:36px;image-rendering:pixelated;display:block";
    this.bestPlate.appendChild(bestIcon);
    this.bestPlate.appendChild(document.createTextNode(" РЕКОРД: "));
    this.bestValueEl = document.createElement("span");
    this.bestPlate.appendChild(this.bestValueEl);
    this.newBestEl = document.createElement("span");
    this.newBestEl.className = "death-newbest";
    this.newBestEl.textContent = "NEW!";
    this.bestPlate.appendChild(this.newBestEl);

    const coinsPlate = document.createElement("div");
    coinsPlate.className = "death-plate";
    coinsPlate.style.display = "flex";
    coinsPlate.style.alignItems = "center";
    coinsPlate.style.gap = "6px";
    const coinIcon = document.createElement("img");
    coinIcon.src = ICON_COIN_URL;
    coinIcon.alt = "◉";
    coinIcon.style.cssText = "width:36px;height:36px;image-rendering:pixelated;display:block";
    coinsPlate.appendChild(coinIcon);
    coinsPlate.appendChild(document.createTextNode(" СОБРАНО: "));
    this.coinsEl = document.createElement("span");
    coinsPlate.appendChild(this.coinsEl);
    plates.appendChild(this.bestPlate);
    plates.appendChild(coinsPlate);

    this.nearMissEl = document.createElement("div");
    this.nearMissEl.className = "death-nearmiss";

    // revive button — светлый контрастный индиго + fill-таймер слева направо
    this.reviveBtn = document.createElement("button") as HTMLButtonElement;
    this.reviveBtn.className = "death-btn death-btn-revive";
    this.reviveBtn.type = "button";
    this.reviveBtn.style.display = "none";
    this.reviveBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (!this.canRevive || this.consumed) return;
      this.handleReviveClick();
    });

    // fill overlay — темное напыление слева направо 0%->100%
    this.reviveFill = document.createElement("div");
    this.reviveFill.className = "revive-fill";
    this.reviveFill.style.width = "0%";

    this.reviveIcon = document.createElement("div");
    this.reviveIcon.className = "revive-icon";
    // чистый плей-треугольник без квадрата, по сетке 16px
    this.reviveIcon.innerHTML = '<svg viewBox="0 0 16 16" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><polygon points="4,3 13,8 4,13" fill="#ffd23f"/></svg>';

    const label = document.createElement("div");
    label.className = "revive-label";
    this.reviveTitle = document.createElement("div");
    this.reviveTitle.className = "revive-title";
    this.reviveTitle.textContent = "ВОЗРОДИТЬСЯ";
    this.reviveSub = document.createElement("div");
    this.reviveSub.className = "revive-sub";
    this.reviveSub.textContent = "СМОТРЕТЬ РЕКЛАМУ ▶";
    label.appendChild(this.reviveTitle);
    label.appendChild(this.reviveSub);

    this.reviveEmbers = document.createElement("div");
    this.reviveEmbers.className = "revive-embers";

    this.reviveBtn.appendChild(this.reviveFill);
    this.reviveBtn.appendChild(this.reviveIcon);
    this.reviveBtn.appendChild(label);
    this.reviveBtn.appendChild(this.reviveEmbers);

    const retryBtn = document.createElement("button");
    retryBtn.className = "death-btn death-btn-retry";
    retryBtn.textContent = "ЗАНОВО";
    retryBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.onRetry?.();
    });

    const menuBtn = document.createElement("button");
    menuBtn.className = "death-btn death-btn-menu";
    menuBtn.textContent = "В МЕНЮ";
    menuBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.onMenu?.();
    });

    panel.appendChild(this.titleEl);
    panel.appendChild(big);
    panel.appendChild(plates);
    panel.appendChild(this.nearMissEl);
    panel.appendChild(this.reviveBtn);
    const actions = document.createElement("div");
    actions.className = "death-actions";
    actions.style.display = "flex";
    actions.style.flexDirection = "column";
    actions.style.gap = "12px";
    actions.style.width = "100%";
    actions.style.alignItems = "center";
    actions.appendChild(retryBtn);
    actions.appendChild(menuBtn);
    panel.appendChild(actions);
    this.el.appendChild(panel);
    container.appendChild(this.el);
    this.hide();
  }

  show(
    distanceM: number,
    bestM: number,
    coins: number,
    nearMiss: number | null,
    isNewBest: boolean,
    canRevive: boolean = false
  ): void {
    this.titleEl.textContent = "НЕУДАЧА!";
    this.bigDistEl.textContent = String(distanceM);
    this.bestValueEl.textContent = `${bestM} м`;
    this.coinsEl.textContent = `+${coins}`;
    this.bestPlate.classList.toggle("gold", isNewBest);
    this.newBestEl.style.display = isNewBest ? "inline-block" : "none";
    this.nearMissEl.textContent =
      nearMiss !== null ? `ДО РЕКОРДА ${nearMiss} М!` : "";
    this.nearMissEl.style.display = nearMiss !== null ? "block" : "none";
    this.el.style.display = "flex";

    this.canRevive = canRevive;
    this.consumed = false;
    this.maxTimer = (CONFIG as any).revive?.windowSec ?? 5;
    this.timer = this.maxTimer;
    this.elapsed = 0;
    this.emberTimer = 0;

    if (canRevive) {
      this.reviveBtn.style.display = "flex";
      this.reviveBtn.classList.remove("is-expired", "decay-warn", "decay-critical");
      this.reviveBtn.classList.add("revive-active");
      this.reviveTitle.textContent = "ВОЗРОДИТЬСЯ";
      this.reviveSub.textContent = "СМОТРЕТЬ РЕКЛАМУ ▶";
      this.reviveSub.style.color = "#ffecd0";
      this.reviveFill.style.width = "100%";
      this.reviveFill.style.background = "rgba(17, 17, 23, 0.46)";
      this.reviveBtn.style.transform = "scale(1)";
      this.reviveBtn.style.opacity = "1";
      this.reviveBtn.style.background = "#4a5a7a";
      this.reviveEmbers.textContent = "";
      this.ticking = true;
    } else {
      this.reviveBtn.style.display = "none";
      this.reviveBtn.classList.remove("revive-active", "is-expired", "decay-warn", "decay-critical");
      this.ticking = false;
    }
  }

  hide(): void {
    this.el.style.display = "none";
    this.ticking = false;
  }

  update(dt: number): void {
    if (!this.ticking || !this.canRevive || this.consumed) return;
    this.timer = Math.max(0, this.timer - dt);
    this.elapsed += dt;
    const progress = this.maxTimer > 0 ? this.timer / this.maxTimer : 0;
    const fillPct = progress * 100;

    // fill-timer слева направо — темное напыление
    this.reviveFill.style.width = `${fillPct.toFixed(2)}%`;

    // pulsation scale 1.0 -> 1.04 period 1.5 Math.sin, glow 5->15
    const period = (CONFIG as any).revive?.pulsePeriod ?? 1.5;
    const pulseScale = (CONFIG as any).revive?.pulseScale ?? 0.04;
    const glowMin = (CONFIG as any).revive?.glowMin ?? 5;
    const glowMax = (CONFIG as any).revive?.glowMax ?? 15;
    const pulse = 0.5 + 0.5 * Math.sin((2 * Math.PI * this.elapsed) / period);
    const scale = 1 + pulseScale * pulse;
    const glow = glowMin + (glowMax - glowMin) * pulse;

    // decay handling — без отдельной полоски, цвет кнопки к красному
    let decayPhase: "normal" | "warn" | "critical" = "normal";
    let accentColor: string = "#ffd23f";
    const decayThr = (CONFIG as any).revive?.decayThreshold ?? 0.30;
    const crumbleThr = (CONFIG as any).revive?.crumbleThreshold ?? 0.10;

    if (progress < decayThr) {
      const t = 1 - progress / decayThr;
      accentColor = this.lerpColor("#ffd23f", "#ff4444", Math.min(1, t));
      decayPhase = "warn";
      this.reviveSub.textContent = "время на исходе...";
      this.reviveSub.style.color = accentColor;
      // fill становится красноватым
      this.reviveFill.style.background = this.lerpColor("rgba(17, 17, 23, 0.52)", "rgba(80, 30, 30, 0.58)", Math.min(1, t));
    } else {
      this.reviveSub.textContent = "СМОТРЕТЬ РЕКЛАМУ ▶";
      this.reviveSub.style.color = "#ffecd0";
      this.reviveFill.style.background = "rgba(17, 17, 23, 0.52)";
    }
    if (progress < crumbleThr) {
      decayPhase = "critical";
      this.reviveSub.textContent = "последний шанс...";
      this.emberTimer -= dt;
      if (this.emberTimer <= 0) {
        this.spawnEmber(progress);
        this.emberTimer = ((CONFIG as any).revive?.emberInterval ?? 0.14) + Math.random() * 0.07;
      }
      if (Math.random() < 0.14) this.spawnEmber(progress, true);
    }

    // apply pulsation transform and glow — светлый индиго, без золота
    this.reviveBtn.style.transform = `scale(${scale.toFixed(3)})`;
    const glowColor = decayPhase === "normal" ? "#8a90c0" : accentColor;
    const glowAlpha = decayPhase === "critical" ? 0.34 : 0.28;
    const baseShadow = "inset 1px 1px 0 rgba(255,255,255,0.09), inset -1px -1px 0 rgba(0,0,0,0.28), 0 0 0 2px #111";
    const glowRgba = this.hexToRgba(glowColor, glowAlpha * (0.55 + 0.45 * pulse));
    this.reviveBtn.style.boxShadow = `${baseShadow}, 0 0 ${glow.toFixed(1)}px ${glowRgba}, 0 0 ${(glow * 1.3).toFixed(1)}px ${this.hexToRgba(glowColor, glowAlpha * 0.16)}`;
    if (progress < decayThr) {
      const t = 1 - progress / decayThr;
      this.reviveBtn.style.background = this.lerpColor("#3e4a6b", "#4a3a4a", Math.min(1, t * 0.9));
    } else {
      this.reviveBtn.style.background = "#3e4a6b";
    }

    this.reviveBtn.classList.remove("decay-warn", "decay-critical");
    if (decayPhase === "warn") this.reviveBtn.classList.add("decay-warn");
    if (decayPhase === "critical") this.reviveBtn.classList.add("decay-critical");

    if (progress <= 0) {
      this.expire();
    }
  }

  markReviveConsumed(): void {
    this.canRevive = false;
    this.consumed = true;
    this.ticking = false;
  }

  private expire(): void {
    this.ticking = false;
    this.canRevive = false;
    this.reviveBtn.classList.add("is-expired");
    this.reviveBtn.classList.remove("decay-warn", "decay-critical");
    this.reviveFill.style.width = "100%";
    this.reviveFill.style.background = "rgba(40, 20, 20, 0.62)";
    this.reviveTitle.textContent = "ВРЕМЯ ВЫШЛО";
    this.reviveSub.textContent = "шанс упущен";
    this.reviveSub.style.color = "#6a758a";
    window.setTimeout(() => {
      this.reviveBtn.style.transition = "opacity 0.4s, transform 0.4s";
      this.reviveBtn.style.opacity = "0";
      this.reviveBtn.style.transform = "scale(0.93)";
      window.setTimeout(() => {
        if (!this.canRevive) this.reviveBtn.style.display = "none";
      }, 420);
    }, 500);
    window.setTimeout(() => {
      this.reviveEmbers.textContent = "";
    }, 1000);
  }

  private handleReviveClick(): void {
    if (!this.canRevive || this.consumed) return;
    this.consumed = true;
    this.ticking = false;
    this.reviveBtn.style.transform = "scale(0.97)";
    this.reviveSub.textContent = "загрузка...";
    this.onRevive?.();
  }

  private spawnEmber(progress: number, tiny = false): void {
    const el = document.createElement("div");
    const r = Math.random();
    let cls = "revive-ember";
    if (r < 0.4) cls += " stone";
    else if (r < 0.7) cls += " spark";
    else if (progress < 0.06 && Math.random() < 0.5) cls += " red";
    el.className = cls;
    const xPct = 4 + Math.random() * 88;
    el.style.left = `${xPct}%`;
    el.style.bottom = `${1 + Math.random() * 2}px`;
    const drift = (Math.random() - 0.5) * 10;
    el.style.setProperty("--drift", `${drift.toFixed(1)}px`);
    const size = tiny ? 1 + Math.random() * 0.8 : 1.5 + Math.random() * 1.2;
    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
    el.style.animationDelay = `${(Math.random() * 0.1).toFixed(2)}s`;
    el.style.animationDuration = `${(0.85 + Math.random() * 0.45).toFixed(2)}s`;
    this.reviveEmbers.appendChild(el);
    window.setTimeout(() => el.remove(), 1300);
  }

  private lerpColor(a: string, b: string, t: number): string {
    // support rgba
    if (a.startsWith("rgba") || b.startsWith("rgba")) {
      // simple fallback for rgba strings
      return t < 0.5 ? a : b;
    }
    const ah = this.hexToRgb(a);
    const bh = this.hexToRgb(b);
    if (!ah || !bh) return a;
    const r = Math.round(ah.r + (bh.r - ah.r) * t);
    const g = Math.round(ah.g + (bh.g - ah.g) * t);
    const bl = Math.round(ah.b + (bh.b - ah.b) * t);
    return `rgb(${r},${g},${bl})`;
  }
  private hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    let h = hex.replace("#", "").trim();
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    if (h.length !== 6) return null;
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  }
  private hexToRgba(hex: string, a: number): string {
    const rgb = this.hexToRgb(hex);
    if (!rgb) return hex;
    return `rgba(${rgb.r},${rgb.g},${rgb.b},${a})`;
  }
}
