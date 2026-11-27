import { CONFIG } from "../config";
import standardChestUrl from "../assets/chests/standard.png";
import eliteChestUrl from "../assets/chests/elite.png";
import iconCoinUrl from "../assets/icons/icon_coin.png";

/**
 * CaseShopUI — горизонтальная сетка 2 крупные карточки (Polish).
 * Левая: Обычный кейс (темная) — иконка 56px, subtitle "Common & Rare", 2 кнопки 54px с иконками.
 * Правая: Элитный кейс (фиолетовая) — 1 интерактивная кнопка с заливкой прогресса внутри.
 */
export class CaseShopUI {
  static render(
    container: HTMLElement,
    data: { coins: number; eliteAdsWatched: number },
    callbacks: {
      onStandardCoins: () => void;
      onStandardAd: () => void;
      onEliteWatch: () => void;
      onEliteOpen: () => void;
    }
  ): void {
    container.textContent = "";
    container.className = "case-shop";
    const stdCost = (CONFIG as any).cases.standardCost ?? 100;
    const eliteNeed = (CONFIG as any).cases.eliteAdsRequired ?? 3;
    const watched = data.eliteAdsWatched ?? 0;
    const isEliteReady = watched >= eliteNeed;

    // Обычный — темная рамка
    const std = document.createElement("div");
    std.className = "case-card standard";
    const stdIcon = document.createElement("div");
    stdIcon.className = "case-icon";
    const stdImg = document.createElement("img");
    stdImg.src = standardChestUrl;
    stdImg.alt = "Обычный кейс";
    stdImg.style.cssText = "width:108px;height:108px;image-rendering:pixelated;image-rendering:crisp-edges;display:block;filter:drop-shadow(0 2px 0 rgba(0,0,0,0.4))";
    stdIcon.appendChild(stdImg);
    std.appendChild(stdIcon);
    const stdTitle = document.createElement("div");
    stdTitle.className = "case-title";
    stdTitle.textContent = "ОБЫЧНЫЙ КЕЙС";
    std.appendChild(stdTitle);
    const stdSub = document.createElement("div");
    stdSub.className = "case-subtitle";
    stdSub.innerHTML = `Содержит: <span class="c-common">Common</span> & <span class="c-rare">Rare</span>`;
    std.appendChild(stdSub);
    const stdActions = document.createElement("div");
    stdActions.className = "case-actions";
    const btnCoins = document.createElement("button");
    btnCoins.className = "px-btn btn-coin";
    btnCoins.innerHTML = `<img src="${iconCoinUrl}" style="width:20px;height:20px;image-rendering:pixelated;display:block;filter:drop-shadow(0 1px 0 rgba(0,0,0,0.4))"><span>100</span>`;
    (btnCoins.style as any).display = "inline-flex";
    (btnCoins.style as any).alignItems = "center";
    (btnCoins.style as any).gap = "6px";
    btnCoins.disabled = data.coins < stdCost;
    btnCoins.addEventListener("pointerdown", (e) => { e.preventDefault(); callbacks.onStandardCoins(); });
    const btnAd = document.createElement("button");
    btnAd.className = "px-btn btn-ad";
    btnAd.innerHTML = `<svg viewBox="0 0 12 12" width="14" height="14"><polygon points="3,2 10,6 3,10" fill="#fff"/></svg><span>БЕСПЛАТНО</span>`;
    btnAd.addEventListener("pointerdown", (e) => { e.preventDefault(); callbacks.onStandardAd(); });
    stdActions.appendChild(btnCoins);
    stdActions.appendChild(btnAd);
    std.appendChild(stdActions);
    container.appendChild(std);

    // Элитный — фиолетовая, 1 кнопка с заливкой
    const elite = document.createElement("div");
    elite.className = "case-card elite";
    const eliteIcon = document.createElement("div");
    eliteIcon.className = "case-icon";
    const eliteImg = document.createElement("img");
    eliteImg.src = eliteChestUrl;
    eliteImg.alt = "Элитный кейс";
    eliteImg.style.cssText = "width:108px;height:108px;image-rendering:pixelated;image-rendering:crisp-edges;display:block;filter:drop-shadow(0 2px 0 rgba(0,0,0,0.4))";
    eliteIcon.appendChild(eliteImg);
    elite.appendChild(eliteIcon);
    const eliteTitle = document.createElement("div");
    eliteTitle.className = "case-title";
    eliteTitle.textContent = "ЭЛИТНЫЙ КЕЙС";
    elite.appendChild(eliteTitle);
    const eliteSub = document.createElement("div");
    eliteSub.className = "case-subtitle";
    eliteSub.innerHTML = `Содержит: <span class="c-rare">Rare</span> & <span class="c-legend">Legendary</span>`;
    elite.appendChild(eliteSub);
    const eliteActions = document.createElement("div");
    eliteActions.className = "case-actions";
    const eliteBtn = document.createElement("button");
    eliteBtn.className = `px-btn case-elite-btn ${isEliteReady ? "ready" : "btn-ad"}`;
    eliteBtn.style.display = "inline-flex";
    eliteBtn.style.alignItems = "center";
    eliteBtn.style.justifyContent = "center";
    const fill = document.createElement("div");
    fill.className = "fill";
    fill.style.width = `${Math.min(100, (watched / eliteNeed) * 100)}%`;
    eliteBtn.appendChild(fill);
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 12 12");
    icon.setAttribute("width", "14");
    icon.setAttribute("height", "14");
    (icon as any).style.flex = "0 0 auto";
    (icon as any).style.position = "relative";
    (icon as any).style.zIndex = "1";
    const poly = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
    poly.setAttribute("points", "3,2 10,6 3,10");
    poly.setAttribute("fill", "#fff");
    icon.appendChild(poly);
    eliteBtn.appendChild(icon);
    const label = document.createElement("span");
    label.style.position = "relative";
    label.style.zIndex = "1";
    label.style.whiteSpace = "nowrap";
    (label.style as any).wordWrap = "normal";
    label.style.overflow = "visible";
    label.style.lineHeight = "1.2";
    label.style.flex = "0 1 auto";
    label.style.minWidth = "0";
    label.style.padding = "5px";
    label.textContent = isEliteReady ? "ОТКРЫТЬ!" : `(${watched}/${eliteNeed})`;
    eliteBtn.appendChild(label);
    if (isEliteReady) {
      eliteBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); callbacks.onEliteOpen(); });
    } else {
      eliteBtn.addEventListener("pointerdown", (e) => { e.preventDefault(); callbacks.onEliteWatch(); });
    }
    eliteActions.appendChild(eliteBtn);
    elite.appendChild(eliteActions);
    container.appendChild(elite);
  }
}
