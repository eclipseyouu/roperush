import { CONFIG } from "../config";

import { ICON_COIN } from "./icons";

import { RouletteSpinnerManager } from "../cases/RouletteSpinnerManager";

import { drawHat } from "../hats/HatRenderer";

import { HatManager, type HatData } from "../hats/HatManager";

import type { SoundManager } from "../core/Sound";

import standardChestUrl from "../assets/chests/standard.png";

import eliteChestUrl from "../assets/chests/elite.png";

import miniCaseUrl from "../assets/chests/mini_case.png";

import iconQuestsUrl from "../assets/icons/icon_quests.png";

import iconWardrobeUrl from "../assets/icons/icon_wardrobe.png";

import iconRecordUrl from "../assets/icons/icon_record.png";

import iconCoinUrl from "../assets/icons/icon_coin.png";

import iconSoundUrl from "../assets/icons/icon_sound.png";

import iconGiftUrl from "../assets/icons/icon_gift.png";



export interface QuestRowView {

  text: string;

  prog: number;

  target: number;

  claimed: boolean;

  locked: boolean;

  reward: number;

}



export interface MenuData {

  coins: number;

  bestM: number;

  magnetCharges: number;

  skin: string;

  skinsOwned: string[];

  hat: string | null;

  hatsOwned: string[];

  hatRandomEnabled: boolean;

  eliteAdsWatched: number;

  streak: number;

  dailyDay: number;

  daily: QuestRowView[];

  weekly: QuestRowView[];

  freeChestClaimed?: boolean;

  wardrobeGiftSeen?: boolean;

}



const ICON_QUESTS = `<img src="${iconQuestsUrl}" alt="Задания" style="width:36px;height:36px;image-rendering:pixelated;image-rendering:crisp-edges;display:block;filter:drop-shadow(0 1px 0 rgba(0,0,0,0.5))">`;



const ICON_MAGNET = `<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true"><rect x="2" y="1" width="8" height="2" fill="#e43b44"/><rect x="2" y="2" width="3" height="6" fill="#e43b44"/><rect x="7" y="2" width="3" height="6" fill="#e43b44"/><rect x="2" y="8" width="3" height="2" fill="#f4f4f4"/><rect x="7" y="8" width="3" height="2" fill="#f4f4f4"/></svg>`;



const ICON_HANGER = `<img src="${iconWardrobeUrl}" alt="Гардероб" style="width:36px;height:36px;image-rendering:pixelated;image-rendering:crisp-edges;display:block;filter:drop-shadow(0 1px 0 rgba(0,0,0,0.5))">`;



const ICON_CASE = `<img src="${miniCaseUrl}" alt="Кейсы" style="width:36px;height:36px;image-rendering:pixelated;image-rendering:crisp-edges;display:block;filter:drop-shadow(0 1px 0 rgba(0,0,0,0.5))">`;

const ICON_RECORD_URL = iconRecordUrl;

const ICON_COIN_URL = iconCoinUrl;



export class MainMenu {

  onPlay: (() => void) | null = null;

  onArmMagnet: (() => void) | null = null;

  onSkinAction: ((id: string) => void) | null = null;

  onHatEquip: ((id: string | null) => void) | null = null;

  onHatRemove: (() => void) | null = null;

  onHatRandomToggle: (() => void) | null = null;

  onClaimTask: ((kind: "daily" | "weekly", index: number) => void) | null =

    null;

  onStandardCaseCoins: (() => void) | null = null;

  onStandardCaseAd: (() => void) | null = null;

  onEliteWatch: (() => void) | null = null;

  onEliteOpen: (() => void) | null = null;

  onFreeChestOpen: (() => void) | null = null;

  onWardrobeOpen: (() => void) | null = null;



  private el: HTMLElement;

  private bg: HTMLCanvasElement;

  private bgctx: CanvasRenderingContext2D;

  private topCoins: HTMLElement;

  private topBest: HTMLElement;

  private magnetBtn: HTMLButtonElement;

  private questsBadge: HTMLElement;

  private preview: HTMLCanvasElement;

  private pctx: CanvasRenderingContext2D;



  private questsModal: HTMLElement;

  private questsList: HTMLElement;

  private skinsModal: HTMLElement;

  private skinsGrid: HTMLElement;

  private lockerModal: HTMLElement;

  private hatsGrid: HTMLElement;

  private wardrobeActions: HTMLElement;

  private btnRemoveHat: HTMLButtonElement;

  private btnRandomHat: HTMLButtonElement;

  private caseShopModal: HTMLElement;

  private caseShopBody: HTMLElement;

  private openingOverlay: HTMLElement | null = null;

  private soundBtn: HTMLButtonElement;

  private soundMgr: SoundManager | null = null;



  // Free chest hint (first visit gift)

  private freeChestHint: HTMLElement | null = null;

  private caseIconBtn: HTMLElement | null = null;

  // Wardrobe gift hint (first visit)

  private wardrobeHint: HTMLElement | null = null;

  private wardrobeIconBtn: HTMLElement | null = null;



  private data: MenuData | null = null;

  private rafId = 0;

  private time = 0;

  private lastTs = 0;

  private bgW = 0;

  private bgH = 0;

  private displayedCoins = 0;

  private coinFlight = false;

  private audio: AudioContext | null = null;

  private sparks: Array<{

    x: number;

    y: number;

    vy: number;

    sway: number;

    phase: number;

    size: number;

    color: string;

  }> = [];



  private static readonly SPARK_COLORS = ["#ffd23f", "#eb6b26", "#ffcd75"];



  private menuGrainTile: HTMLCanvasElement | null = null;



  // --- OnHatChanged subscription (Unity OnEnable/OnDisable style) ---

  private readonly boundUpdateVisualHat = (hatId: string | null, _hat: HatData | null) => this.updateVisualHat(hatId, _hat);



  constructor() {

    this.el = document.createElement("div");

    this.el.id = "main-menu";



    this.bg = document.createElement("canvas");

    this.bg.className = "mm-bg";

    const bgctx = this.bg.getContext("2d");

    if (!bgctx) throw new Error("Menu background 2D unavailable");

    this.bgctx = bgctx;

    this.el.appendChild(this.bg);



    const topbar = document.createElement("div");

    topbar.className = "mm-topbar";

    this.topCoins = document.createElement("div");

    this.topCoins.className = "mm-plate mm-coins";

    this.topBest = document.createElement("div");

    this.topBest.className = "mm-plate mm-best";

    topbar.appendChild(this.topCoins);

    topbar.appendChild(this.topBest);



    const center = document.createElement("div");

    center.className = "mm-center";



    const logo = document.createElement("div");

    logo.className = "mm-logo";

    logo.textContent = "ROPE RUSH";



    this.preview = document.createElement("canvas");

    this.preview.className = "mm-preview";

    this.preview.width = 198;

    this.preview.height = 150;

    const pctx = this.preview.getContext("2d");

    if (!pctx) throw new Error("Preview canvas 2D unavailable");

    this.pctx = pctx;



    this.magnetBtn = document.createElement("button");

    this.magnetBtn.className = "px-btn mm-magnet";

    this.magnetBtn.addEventListener("pointerdown", (e) => {

      e.preventDefault();

      this.onArmMagnet?.();

    });



    const play = document.createElement("button");

    play.className = "px-btn mm-play";

    play.textContent = "ИГРАТЬ";

    play.addEventListener("pointerdown", (e) => {

      e.preventDefault();

      this.onPlay?.();

    });



    center.appendChild(logo);

    center.appendChild(this.preview);

    center.appendChild(play);

    center.appendChild(this.magnetBtn);



    const soundBar = document.createElement("div");

    soundBar.className = "mm-soundbar";

    this.soundBtn = document.createElement("button");

    this.soundBtn.className = "px-btn mm-sound-btn";

    this.soundBtn.title = "Звук";

    this.soundBtn.setAttribute("aria-label", "Звук");

    const sndImg = document.createElement("img");

    sndImg.src = iconSoundUrl;

    sndImg.alt = "Звук";

    sndImg.style.width = "64px";

    sndImg.style.height = "64px";

    (sndImg.style as any).imageRendering = "pixelated";

    sndImg.style.display = "block";

    sndImg.style.pointerEvents = "none";

    this.soundBtn.appendChild(sndImg);

    this.soundBtn.addEventListener("pointerdown", (e) => {

      e.preventDefault();

      if (!this.soundMgr) return;

      this.soundMgr.unlock();

      const anyOn = this.soundMgr.isSfxEnabled() || this.soundMgr.isMusicEnabled();

      const v = !anyOn;

      this.soundMgr.setSfxEnabled(v);

      this.soundMgr.setMusicEnabled(v);

      this.updateSoundButtons();

      if (v) this.soundMgr.playUiClick();

    });

    soundBar.appendChild(this.soundBtn);

    center.appendChild(soundBar);



    const bottombar = document.createElement("div");

    bottombar.className = "mm-bottombar";

    const questNav = this.navButton(

      ICON_QUESTS,

      "ЗАДАНИЯ",

      () => this.openQuests()

    );

    this.questsBadge = document.createElement("div");

    this.questsBadge.className = "mm-badge";

    questNav.querySelector(".mm-icon")!.appendChild(this.questsBadge);

    bottombar.appendChild(questNav);

    const wardrobeNav = this.navButton(ICON_HANGER, "ГАРДЕРОБ", () => this.openLocker());

    wardrobeNav.classList.add("mm-nav-wardrobe");

    (wardrobeNav as HTMLElement).style.position = "relative";

    this.wardrobeIconBtn = wardrobeNav.querySelector(".mm-icon") as HTMLElement;

    bottombar.appendChild(wardrobeNav);

    {

      const hint = document.createElement("div");

      hint.className = "free-case-hint wardrobe-hint";

      hint.style.display = "none";

      const txt = document.createElement("div");

      txt.className = "free-case-text gift-icon-box";

      const giftImg = document.createElement("img");

      giftImg.src = iconGiftUrl;

      giftImg.alt = "Подарок";

      giftImg.style.width = "36px";

      giftImg.style.height = "36px";

      giftImg.style.imageRendering = "pixelated";

      (giftImg.style as any).imageRendering = "pixelated";

      giftImg.style.display = "block";

      giftImg.style.filter = "drop-shadow(0 1px 0 rgba(0,0,0,0.5))";

      txt.appendChild(giftImg);

      const arrow = document.createElement("div");

      arrow.className = "free-case-arrow";

      arrow.textContent = "▼";

      hint.appendChild(txt);

      hint.appendChild(arrow);

      hint.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); this.openLocker(); });

      hint.addEventListener("click", (e) => { e.preventDefault(); });

      wardrobeNav.appendChild(hint);

      this.wardrobeHint = hint;

    }

    const caseNav = this.navButton(ICON_CASE, "КЕЙСЫ", () => this.openCaseShop());

    caseNav.classList.add("mm-nav-case");

    // for free-chest hint positioning

    (caseNav as HTMLElement).style.position = "relative";

    this.caseIconBtn = caseNav.querySelector(".mm-icon") as HTMLElement;

    bottombar.appendChild(caseNav);

    // free chest arrow hint (hidden by default, shown if freeChestClaimed===false)

    {

      const hint = document.createElement("div");

      hint.className = "free-case-hint";

      hint.style.display = "none";

      const txt = document.createElement("div");

      txt.className = "free-case-text";

      txt.textContent = "БЕСПЛАТНЫЙ КЕЙС!";

      const arrow = document.createElement("div");

      arrow.className = "free-case-arrow";

      arrow.textContent = "▼";

      hint.appendChild(txt);

      hint.appendChild(arrow);

      hint.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); this.openCaseShop(); });

      hint.addEventListener("click", (e) => { e.preventDefault(); });

      caseNav.appendChild(hint);

      this.freeChestHint = hint;

    }



    this.el.appendChild(topbar);

    this.el.appendChild(center);

    this.el.appendChild(bottombar);

    document.body.appendChild(this.el);



    this.questsModal = this.buildModal("ЗАДАНИЯ ДНЯ");

    this.questsList = document.createElement("div");

    this.insertModalBody(this.questsModal, this.questsList);



    // Legacy skins modal (keep for compatibility, hidden)

    this.skinsModal = this.buildModal("СКИНЫ");

    this.skinsGrid = document.createElement("div");

    this.skinsGrid.className = "skin-grid";

    this.insertModalBody(this.skinsModal, this.skinsGrid);



    // Locker (hats wardrobe) — с верхней панелью быстрых действий

    this.lockerModal = this.buildModal("ГАРДЕРОБ");

    this.wardrobeActions = document.createElement("div");

    this.wardrobeActions.className = "wardrobe-actions";

    this.btnRemoveHat = document.createElement("button");

    this.btnRemoveHat.className = "px-btn wardrobe-action-btn";

    this.btnRemoveHat.title = "Снять шляпу";

    this.btnRemoveHat.setAttribute("aria-label", "Снять шляпу");

    this.btnRemoveHat.innerHTML = `❌`;

    this.btnRemoveHat.addEventListener("pointerdown", (e) => { e.preventDefault(); this.onHatRemove?.(); });

    this.btnRandomHat = document.createElement("button");

    this.btnRandomHat.className = "px-btn wardrobe-action-btn";

    this.btnRandomHat.title = "Случайный скин";

    this.btnRandomHat.setAttribute("aria-label", "Случайный скин");

    this.btnRandomHat.innerHTML = `🎲`;

    this.btnRandomHat.addEventListener("pointerdown", (e) => { e.preventDefault(); this.onHatRandomToggle?.(); });

    this.wardrobeActions.appendChild(this.btnRemoveHat);

    this.wardrobeActions.appendChild(this.btnRandomHat);

    this.insertModalBody(this.lockerModal, this.wardrobeActions);

    this.hatsGrid = document.createElement("div");

    this.hatsGrid.className = "hats-grid";

    this.insertModalBody(this.lockerModal, this.hatsGrid);



    // Case Shop

    this.caseShopModal = this.buildModal("КЕЙСЫ");

    this.caseShopBody = document.createElement("div");

    this.caseShopBody.className = "case-shop";

    this.insertModalBody(this.caseShopModal, this.caseShopBody);



    // inject locker/case styles if not present

    if (!document.getElementById("mm-extra-styles")) {

      const st = document.createElement("style");

      st.id = "mm-extra-styles";

      st.textContent = `

        /* Wardrobe Quick Action Bar */

        .wardrobe-actions{display:flex;gap:12px;justify-content:center;align-items:center;padding:8px 6px 6px;margin-bottom:2px}

        .wardrobe-action-btn{width:48px;height:48px;min-width:48px;min-height:48px;display:flex;align-items:center;justify-content:center;font-size:22px;line-height:1;padding:0;background:#2a2e44;color:#c9d4e8;border:3px solid #1a1c2c;box-shadow:inset 2px 2px 0 rgba(255,255,255,0.08), inset -2px -2px 0 rgba(0,0,0,0.35);box-sizing:border-box}

        .wardrobe-action-btn:hover:not(:disabled){filter:brightness(1.12)}

        .wardrobe-action-btn:active:not(:disabled){transform:translateY(2px)}

        .wardrobe-action-btn.active{border-color:#ffd23f;background:#3f8930;color:#eaffdd;box-shadow:inset 3px 3px 0 #63c74d, inset -3px -3px 0 #245c1c, 0 0 0 2px #1a1c2c, 0 0 14px rgba(255,210,63,0.55)}

        .wardrobe-action-btn.active.random-on{border-color:#2ecc71;background:#1e3a2a;color:#b8ffd6;box-shadow:inset 3px 3px 0 #7bed9f, inset -3px -3px 0 #1a5c2a, 0 0 0 2px #1a1c2c, 0 0 14px rgba(46,204,113,0.55)}

        /* Wardrobe ScrollView — вертикальная прокрутка с ограниченной высотой */

        .hats-grid{display:flex;flex-direction:column;gap:18px;padding:6px 4px 12px;max-height:min(62vh,520px);overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:#3a3f5a #1a1c2c}

        .hats-grid::-webkit-scrollbar{width:6px}

        .hats-grid::-webkit-scrollbar-track{background:#1a1c2c}

        .hats-grid::-webkit-scrollbar-thumb{background:#3a3f5a;border:1px solid #1a1c2c}

        /* Section Header — категория редкости */

        .wardrobe-section{display:flex;flex-direction:column;gap:8px}

        .wardrobe-section-header{font-size:10px;letter-spacing:2px;padding:7px 10px;background:rgba(0,0,0,0.22);border-left:4px solid #5a6278;color:#c9d4e8;text-align:left;line-height:1}

        .wardrobe-section-header.common{border-left-color:#8a8f98;background:rgba(138,143,152,0.14);color:#d0d6e2}

        .wardrobe-section-header.rare{border-left-color:#7b5cff;background:rgba(123,92,255,0.14);color:#d4c8ff}

        .wardrobe-section-header.legendary{border-left-color:#ffd23f;background:rgba(255,210,63,0.14);color:#ffe9a0}

        .wardrobe-section-header.exclusive{border-left-color:#ff3bf7;background:rgba(255,59,247,0.14);color:#ffb3f9}

        .wardrobe-section-header.free{border-left-color:#2ecc71;background:rgba(46,204,113,0.12);color:#b8ffd6}

        .wardrobe-section-count{opacity:0.6;font-size:9px;margin-left:6px}

        /* Section Grid — Grid Layout Group: Fixed Column Count 3, Spacing 12px, Cell Size крупные */

        .wardrobe-section-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:2px}

        @media(max-width:520px){.wardrobe-section-grid{grid-template-columns:repeat(2,1fr)}}

        /* Item Card Template — Vertical Layout Group: Padding 8/8/6/6 Spacing 4px, иконка 48px акцент, название 32px, кнопка 20px внизу */

        .hat-card{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:4px;padding:8px 6px 8px;min-height:132px;height:132px;font-size:11px;background:#2a2e44;color:#c9d4e8;border:3px solid #1a1c2c;box-shadow:inset 2px 2px 0 rgba(255,255,255,0.08), inset -2px -2px 0 rgba(0,0,0,0.35);box-sizing:border-box;background-clip:padding-box}

        .hat-card.common{border-color:#5a6278;box-shadow:0 0 0 2px #1a1c2c, inset 2px 2px 0 rgba(255,255,255,0.06);border-image: none; /* Sliced 9-Slice: border inside */}

        .hat-card.rare{border-color:#7b5cff;box-shadow:0 0 0 2px #1a1c2c, 0 0 10px rgba(123,92,255,0.45), inset 2px 2px 0 rgba(255,255,255,0.06)}

        .hat-card.legendary{border-color:#ffd23f;box-shadow:0 0 0 2px #1a1c2c, 0 0 14px rgba(255,210,63,0.55), inset 2px 2px 0 rgba(255,255,255,0.12)}

        .hat-card.exclusive{border-color:#ff3bf7;box-shadow:0 0 0 2px #1a1c2c, 0 0 16px rgba(255,59,247,0.65), inset 2px 2px 0 rgba(255,255,255,0.14);animation:exclusive-pulse 1.6s infinite alternate}

        @keyframes exclusive-pulse{0%{box-shadow:0 0 0 2px #1a1c2c, 0 0 14px rgba(255,59,247,0.45), inset 2px 2px 0 rgba(255,255,255,0.14)}100%{box-shadow:0 0 0 2px #1a1c2c, 0 0 22px rgba(122,224,255,0.7), inset 2px 2px 0 rgba(255,255,255,0.14)}}

        /* Подарок шахтёрской каски — подсветка + галочка-подсказка НАДЕТЬ */
        .hat-card.gift-highlight{border-color:#2ecc71 !important;box-shadow:0 0 0 2px #1a1c2c, 0 0 18px rgba(46,204,113,0.65), inset 2px 2px 0 rgba(123,237,159,0.14) !important;animation:gift-card-glow 0.9s infinite alternate;overflow:visible;z-index:2}
        @keyframes gift-card-glow{0%{box-shadow:0 0 0 2px #1a1c2c, 0 0 12px rgba(46,204,113,0.45), inset 2px 2px 0 rgba(123,237,159,0.14)}100%{box-shadow:0 0 0 2px #1a1c2c, 0 0 24px rgba(46,204,113,0.95), inset 2px 2px 0 rgba(123,237,159,0.18)}}
        .gift-equip-hint{position:absolute;bottom:26px;left:50%;transform:translateX(-50%);background:#2ecc71;color:#fff;font-size:7px;letter-spacing:1.2px;padding:4px 8px;border:2px solid #111;box-shadow:0 2px 0 rgba(0,0,0,0.4), 0 0 10px rgba(46,204,113,0.55);white-space:nowrap;line-height:1;z-index:5;pointer-events:auto;cursor:pointer;animation:gift-bounce 0.55s infinite alternate;text-shadow:1px 1px 0 rgba(0,0,0,0.35)}
        .gift-equip-hint::after{content:"";position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:6px solid #2ecc71;filter:drop-shadow(0 1px 0 #111)}
        @keyframes gift-bounce{0%{transform:translateX(-50%) translateY(0)}100%{transform:translateX(-50%) translateY(4px)}}
        .gift-highlight .hat-status{color:#2ecc71 !important;font-weight:bold;animation:gift-status-pulse 0.85s infinite alternate}
        @keyframes gift-status-pulse{0%{transform:scale(1)}100%{transform:scale(1.07)}}

        .hat-card.active{outline:3px solid #ffd23f;outline-offset:1px}

        .hat-card.owned{opacity:1}

        .hat-card.locked{opacity:0.55;filter:grayscale(0.35)}

        .hat-card.locked .hat-icon{position:relative}

        .hat-card.locked .hat-icon::after{content:"🔒";position:absolute;right:-6px;bottom:-6px;font-size:13px;line-height:1;background:#1a1c2c;border:1px solid rgba(255,255,255,0.12);width:18px;height:18px;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 0 rgba(0,0,0,0.4)}

        .hat-icon{width:48px;height:48px;min-width:48px;min-height:48px;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.25);border:2px solid rgba(255,255,255,0.08);font-size:26px;flex:0 0 auto}

        .hat-title{font-size:10px;letter-spacing:0.8px;text-align:center;line-height:1.25;width:100%;height:32px;min-height:32px;max-height:32px;display:flex;align-items:center;justify-content:center;overflow:hidden;word-wrap:break-word;white-space:normal;padding:0 2px;box-sizing:border-box}

        .hat-status{font-size:9px;text-align:center;line-height:1.2;width:100%;height:20px;min-height:20px;max-height:20px;display:flex;align-items:center;justify-content:center;box-sizing:border-box}

        .hat-rarity{font-size:7px;letter-spacing:1px;opacity:0.85}

        .hat-card.common .hat-rarity{color:#9aa0b0}

        .hat-card.rare .hat-rarity{color:#9d8cff}

        .hat-card.legendary .hat-rarity{color:#ffd23f}

        .hat-card.exclusive .hat-rarity{color:#ff3bf7}

        .case-shop{display:grid;grid-template-columns:1fr 1fr;gap:16px;align-items:stretch;padding:2px}

        @media(max-width:640px){.case-shop{grid-template-columns:1fr}}

        .case-card{background:#1e2136;border:3px solid #2a3048;padding:16px 14px 14px;box-shadow:inset 3px 3px 0 rgba(255,255,255,0.06), inset -3px -3px 0 rgba(0,0,0,0.35);position:relative;display:flex;flex-direction:column;align-items:center;min-height:268px;height:100%;text-align:center;box-sizing:border-box;overflow:hidden;background-clip:padding-box}

        .case-card.elite{border-color:#7b5cff;box-shadow:inset 3px 3px 0 rgba(181,156,255,0.18), inset -3px -3px 0 rgba(0,0,0,0.35), 0 0 18px rgba(123,92,255,0.35); /* Fix: remove clip-path that cut bottom border, keep Sliced border */ border-radius:6px;overflow:hidden;box-sizing:border-box;background-clip:padding-box}

        .case-card.standard{border-color:#3a3f5a;box-sizing:border-box;background-clip:padding-box}

        .case-card .case-icon{font-size:56px;line-height:1;text-align:center;margin:8px 0 10px;filter:drop-shadow(0 2px 0 rgba(0,0,0,0.4))}

        .case-title{font-size:13px;color:#ffd23f;letter-spacing:2px;margin-bottom:6px;text-align:center}

        .case-card.elite .case-title{color:#b49cff}

        .case-subtitle{font-size:10px;letter-spacing:1px;margin-bottom:16px;text-align:center;line-height:1.4;color:#9db0c9}

        .case-subtitle .c-common{color:#9aa0b0}

        .case-subtitle .c-rare{color:#9d8cff}

        .case-subtitle .c-legend{color:#ffd23f}

        /* Вертикальная сетка карточек — идентичная структура (Vertical Layout Group) + выравнивание кнопок по низу */

        .case-actions{margin-top:auto;width:100%;display:flex;gap:10px;flex-wrap:wrap;justify-content:center;align-items:stretch;min-height:56px;box-sizing:border-box}

        .case-card.standard .case-actions{flex-direction:column;height:auto;gap:8px;align-items:stretch}

        .case-card.standard .case-actions .px-btn{width:100%;flex:0 0 auto;height:50px;min-height:50px}

        .case-card.elite .case-actions{height:56px;padding:0;align-items:stretch}

        .case-actions .px-btn{flex:1 1 0;min-height:50px;min-width:0;height:50px;font-size:clamp(10px,1.9vw,12px);padding:5px;display:inline-flex;align-items:center;justify-content:center;gap:8px;line-height:1.2;white-space:nowrap;word-wrap:normal;overflow:hidden;max-width:100%;box-sizing:border-box;text-overflow:ellipsis}

        .case-actions .px-btn svg{width:18px;height:18px;flex:0 0 auto}

        /* Цветовое различие: монета — золото, реклама — зелёный/синий */

        .btn-coin{background:#c9a025 !important;color:#fff8d6 !important;border:3px solid #6b4d13 !important;box-shadow:inset 3px 3px 0 #ffd23f, inset -3px -3px 0 #6b4d13, 0 0 0 3px #111 !important;box-sizing:border-box;background-clip:padding-box}

        .btn-ad{background:#2ecc71 !important;color:#fff !important;border:3px solid #1a5c2a !important;box-shadow:inset 3px 3px 0 #7bed9f, inset -3px -3px 0 #1a5c2a, 0 0 0 3px #111 !important;box-sizing:border-box}

        .btn-ad:disabled,.btn-coin:disabled{background:#5a6278 !important;color:#c9d4e8 !important;border-color:#3a3f4e !important;opacity:0.7;box-shadow:0 0 0 3px #111 !important}

        /* Элитный — Horizontal Stretch: left 0 right 1 + margins 15px, только высота фиксирована + RectMask2D */

        .case-elite-btn{position:relative;flex:1 1 auto;width:auto;min-width:0;height:54px;min-height:54px;margin:0 15px;padding:0 10px;font-size:clamp(10px,1.9vw,16px);letter-spacing:1px;display:inline-flex;align-items:center;justify-content:center;gap:8px;white-space:nowrap;word-wrap:normal;line-height:1.2;max-width:none;box-sizing:border-box;align-self:stretch;border-radius:4px;overflow:hidden;background-clip:padding-box}

        .case-elite-btn .fill{position:absolute;inset:0;width:0%;background:rgba(123,92,255,0.28);transition:width 0.3s;pointer-events:none;border-radius:4px}

        .case-elite-btn.ready{border-color:#ffd23f;background:#3f8930;color:#eaffdd;box-shadow:inset 4px 4px 0 #63c74d, inset -4px -4px 0 #245c1c, 0 0 14px rgba(255,210,63,0.45)}

        .case-elite-btn.ready .fill{background:rgba(255,210,63,0.22)}

        /* Roulette — Fix: viewport padding 2px to prevent border cutoff, Sliced border via box-sizing */

        .roulette-wrap{width:min(92vw,560px);display:flex;flex-direction:column;gap:12px;align-items:center;padding:2px;box-sizing:border-box}

        .roulette-viewport{position:relative;width:100%;height:96px;overflow:hidden;background:#0f1220;border:3px solid #1a1c2c;box-shadow:inset 0 0 0 2px #2a3048;box-sizing:border-box;contain:layout;padding:2px; /* Fix: padding 2px prevents bottom border cut, Sliced */}

        .roulette-strip{position:absolute;top:0;left:0;height:100%;display:flex;gap:6px;align-items:center;will-change:transform;transform:translateZ(0);backface-visibility:hidden}

        .roulette-card{flex:0 0 86px;width:86px;height:86px;background:#1e2136;border:3px solid #2a3048;box-sizing:border-box;background-clip:padding-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;box-shadow:inset 2px 2px 0 rgba(255,255,255,0.06);backface-visibility:hidden;border-image-slice:3; /* Fix: centered, no margin-top */}

        .roulette-card.common{border-color:#5a6278;background:#252a40}

        .roulette-card.rare{border-color:#7b5cff;background:#2a2348}

        .roulette-card.legendary{border-color:#ffd23f;background:#3a3318;box-shadow:0 0 10px rgba(255,210,63,0.35), inset 2px 2px 0 rgba(255,255,255,0.06);border-image-slice:3; /* Sliced */}

        .roulette-card.exclusive{border-color:#ff3bf7;background:#3a1f3a;box-shadow:0 0 12px rgba(255,59,247,0.55), inset 2px 2px 0 rgba(255,255,255,0.06)}

        .roulette-card.coins{border-color:#8a6d2a;background:#2e2612}

        .roulette-card .r-icon{font-size:24px;line-height:1}

        .roulette-card .r-title{font-size:7px;letter-spacing:1px;color:#c9d4e8;text-align:center;line-height:1.1;max-width:80px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}

        .roulette-card.legendary .r-title{color:#ffd23f}

        .roulette-card.rare .r-title{color:#b49cff}

        .roulette-marker{position:absolute;left:50%;top:0;bottom:0;width:4px;transform:translateX(-50%);background:#ffd23f;box-shadow:0 0 8px rgba(255,210,63,0.9);z-index:2}

        .roulette-marker::before{content:"▼";position:absolute;top:-2px;left:50%;transform:translateX(-50%);color:#ffd23f;font-size:12px;text-shadow:0 1px 0 #000}

        .roulette-marker::after{content:"▲";position:absolute;bottom:-2px;left:50%;transform:translateX(-50%);color:#ffd23f;font-size:12px;text-shadow:0 1px 0 #000}

        .opening-overlay{position:fixed;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(8,10,16,0.88);z-index:20;font-family:var(--pixfont);flex-direction:column;gap:18px;padding:8px;box-sizing:border-box}

        .chest-box{width:96px;height:96px;background:#c98a3a;border:4px solid #111;box-shadow:inset 4px 4px 0 #ffd23f, inset -4px -4px 0 #6b4d13;position:relative;display:flex;align-items:center;justify-content:center;font-size:40px;box-sizing:border-box}

        .chest-box.shaking{animation:chest-shake 0.14s infinite}

        @keyframes chest-shake{0%,100%{transform:translateX(0) rotate(0)}25%{transform:translateX(-3px) rotate(-2deg)}75%{transform:translateX(3px) rotate(2deg)}}

        .chest-flash{position:absolute;inset:-12px;background:radial-gradient(circle, rgba(255,255,255,0.9) 0%, rgba(255,210,63,0.55) 45%, transparent 70%);opacity:0;pointer-events:none}

        .chest-flash.on{animation:chest-flash-anim 0.5s forwards}

        @keyframes chest-flash-anim{0%{opacity:0;transform:scale(0.6)}50%{opacity:1;transform:scale(1.1)}100%{opacity:0;transform:scale(1.4)}}

        .reveal-card{background:var(--panel-bg);border:4px solid #2a3048;padding:18px 16px;text-align:center;min-width:260px;box-shadow:inset 4px 4px 0 rgba(255,255,255,0.06), 0 0 0 4px #111;box-sizing:border-box;background-clip:padding-box;margin:4px; /* Fix: margin prevents outer shadow/bottom border cut */}

        .reveal-card.common{border-color:#5a6278;box-shadow:0 0 16px rgba(138,143,152,0.35), inset 4px 4px 0 rgba(255,255,255,0.06), 0 0 0 4px #111;box-sizing:border-box}

        .reveal-card.rare{border-color:#7b5cff;box-shadow:0 0 18px rgba(123,92,255,0.5), inset 4px 4px 0 rgba(255,255,255,0.06), 0 0 0 4px #111}

        .reveal-card.legendary{border-color:#ffd23f;box-shadow:0 0 22px rgba(255,210,63,0.65), inset 4px 4px 0 rgba(255,255,255,0.06), 0 0 0 4px #111;border-image-slice:4}

        .reveal-card.exclusive{border-color:#ff3bf7;box-shadow:0 0 22px rgba(255,59,247,0.7), inset 4px 4px 0 rgba(255,255,255,0.06), 0 0 0 4px #111}

        .reveal-hat{font-size:42px;margin:8px 0}

        .reveal-title{font-size:14px;letter-spacing:2px;margin:6px 0}

        .reveal-rarity{font-size:9px;letter-spacing:1px;margin-bottom:8px}

        .reveal-comp{font-size:11px;color:#ffd23f;margin:6px 0}

        .hat-none-card{grid-column:1 / -1}

        .mm-soundbar{display:flex;gap:8px;justify-content:center;align-items:center;margin-top:2px}

        .mm-sound-btn{width:96px;height:68px;min-width:96px;display:flex;align-items:center;justify-content:center;font-size:14px;line-height:1;padding:0;position:relative}

        .mm-sound-btn.on{color:#ffd23f;border-color:#5a6278;box-shadow:inset 2px 2px 0 rgba(255,255,255,0.08), inset -2px -2px 0 rgba(0,0,0,0.35), 0 0 8px rgba(255,210,63,0.22)}

        .mm-sound-btn.off{color:#6a758a;opacity:0.72}

        .mm-sound-btn.off::after{content:"";position:absolute;left:4px;right:4px;top:50%;height:2px;background:#ff4f30;transform:rotate(-18deg);transform-origin:center;opacity:0.95;pointer-events:none}

        /* FREE CHEST HINT — стрелка к Кейсам + Гардеробу (первый заход) */

        .mm-nav-case{overflow:visible}

        .mm-nav-wardrobe{overflow:visible}

        .free-case-hint{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:0;pointer-events:auto;cursor:pointer;z-index:3;margin-bottom:10px;filter:drop-shadow(0 2px 0 rgba(0,0,0,0.6))}

        .free-case-text{font-size:9px;letter-spacing:1.2px;color:#ffd23f;background:#1a1c2c;border:2px solid #ffd23f;padding:6px 8px;white-space:nowrap;line-height:1;text-shadow:1px 1px 0 #000;box-shadow:inset 2px 2px 0 rgba(255,255,255,0.10), inset -2px -2px 0 rgba(0,0,0,0.35), 0 0 10px rgba(255,210,63,0.55);animation:free-pulse 0.9s infinite alternate}

        .wardrobe-hint .free-case-text{color:#b8ffd6;border-color:#2ecc71;background:#1a2a1e;box-shadow:inset 2px 2px 0 rgba(255,255,255,0.08), inset -2px -2px 0 rgba(0,0,0,0.35), 0 0 10px rgba(46,204,113,0.55)}

        .wardrobe-hint .free-case-text.gift-icon-box{padding:4px; display:flex; align-items:center; justify-content:center; min-width:44px; min-height:44px}

        .free-case-arrow{font-size:20px;line-height:1;color:#ffd23f;text-shadow:0 2px 0 #000, 0 0 8px rgba(255,210,63,0.95);animation:free-bounce 0.55s infinite alternate; margin-top:2px}

        .wardrobe-hint .free-case-arrow{color:#2ecc71;text-shadow:0 2px 0 #000, 0 0 8px rgba(46,204,113,0.9)}

        @keyframes free-bounce{0%{transform:translateY(0)}100%{transform:translateY(6px)}}

        @keyframes free-pulse{0%{box-shadow:inset 2px 2px 0 rgba(255,255,255,0.10), inset -2px -2px 0 rgba(0,0,0,0.35), 0 0 10px rgba(255,210,63,0.55)}100%{box-shadow:inset 2px 2px 0 rgba(255,255,255,0.10), inset -2px -2px 0 rgba(0,0,0,0.35), 0 0 18px rgba(255,210,63,0.95)}}

        .mm-icon.free-available{border-color:#ffd23f !important;animation:case-glow 1.0s infinite alternate; box-shadow:inset 3px 3px 0 #6b78a5, inset -3px -3px 0 #22263c, 0 0 0 3px #111, 0 0 16px rgba(255,210,63,0.7) !important}

        .mm-icon.free-available.wardrobe-gift{border-color:#2ecc71 !important;animation:wardrobe-glow 1.0s infinite alternate; box-shadow:inset 3px 3px 0 #6b78a5, inset -3px -3px 0 #22263c, 0 0 0 3px #111, 0 0 16px rgba(46,204,113,0.7) !important}

        @keyframes case-glow{0%{box-shadow:inset 3px 3px 0 #6b78a5, inset -3px -3px 0 #22263c, 0 0 0 3px #111, 0 0 12px rgba(255,210,63,0.45)}100%{box-shadow:inset 3px 3px 0 #6b78a5, inset -3px -3px 0 #22263c, 0 0 0 3px #111, 0 0 22px rgba(255,210,63,0.95)}}

        @keyframes wardrobe-glow{0%{box-shadow:inset 3px 3px 0 #6b78a5, inset -3px -3px 0 #22263c, 0 0 0 3px #111, 0 0 12px rgba(46,204,113,0.45)}100%{box-shadow:inset 3px 3px 0 #6b78a5, inset -3px -3px 0 #22263c, 0 0 0 3px #111, 0 0 22px rgba(46,204,113,0.95)}}

        /* FREE CHEST badge */

        .free-badge{position:absolute;top:8px;right:8px;background:#ffd23f;color:#111;font-size:8px;letter-spacing:1px;padding:4px 6px;border:2px solid #111;box-shadow:0 2px 0 rgba(0,0,0,0.4);line-height:1;z-index:2;animation:free-pulse 0.9s infinite alternate}

        .case-card.free-available{border-color:#ffd23f !important;box-shadow:inset 3px 3px 0 rgba(255,255,255,0.06), inset -3px -3px 0 rgba(0,0,0,0.35), 0 0 18px rgba(255,210,63,0.45) !important; overflow:visible}

        .btn-free{background:#ffd23f !important;color:#111 !important;border:3px solid #111 !important;box-shadow:inset 3px 3px 0 #fff6a0, inset -3px -3px 0 #8a6d1f, 0 0 0 3px #111, 0 0 14px rgba(255,210,63,0.55) !important;animation:free-pulse 0.9s infinite alternate; letter-spacing:1px; font-size:13px !important; white-space:nowrap; overflow:hidden; text-overflow:ellipsis}

        /* Roulette title fix */

        .roulette-card{padding-top:2px}

        .roulette-card .r-title{font-size:7px;letter-spacing:0.7px;color:#c9d4e8;text-align:center;line-height:1.35;max-width:82px;overflow:visible;white-space:nowrap;text-overflow:ellipsis; padding-top:1px; display:block}

      `;

      document.head.appendChild(st);

    }

  }



  private navButton(

    svg: string,

    label: string,

    onClick: () => void

  ): HTMLElement {

    const wrap = document.createElement("div");

    wrap.className = "mm-nav";

    const b = document.createElement("button");

    b.className = "px-btn mm-icon";

    b.title = label;

    b.setAttribute("aria-label", label);

    b.innerHTML = svg;

    b.addEventListener("pointerdown", (e) => {

      e.preventDefault();

      onClick();

    });

    const cap = document.createElement("div");

    cap.className = "mm-nav-label";

    cap.textContent = label;

    wrap.appendChild(b);

    wrap.appendChild(cap);

    return wrap;

  }



  private buildModal(titleText: string): HTMLElement {

    const modal = document.createElement("div");

    modal.className = "mm-modal";

    const panel = document.createElement("div");

    panel.className = "px-panel";

    const close = document.createElement("button");

    close.className = "px-btn mm-close";

    close.textContent = "✕";

    close.addEventListener("pointerdown", (e) => {

      e.preventDefault();

      modal.style.display = "none";

    });

    const title = document.createElement("div");

    title.className = "mm-title";

    title.textContent = titleText;

    panel.appendChild(close);

    panel.appendChild(title);

    modal.appendChild(panel);

    document.body.appendChild(modal);

    modal.addEventListener("pointerdown", (e) => {

      if (e.target === modal) modal.style.display = "none";

    });

    return modal;

  }



  private insertModalBody(modal: HTMLElement, body: HTMLElement): void {

    const panel = modal.querySelector(".px-panel") as HTMLElement;

    panel.appendChild(body);

  }



  private openQuests(): void {

    this.renderQuests();

    this.questsModal.style.display = "flex";

  }



  // legacy skins modal keep for compatibility — still reachable via internal call

  // @ts-ignore: kept for legacy, may be unused

  private openSkins(): void {

    this.renderSkins();

    this.skinsModal.style.display = "flex";

  }



  private openLocker(): void {

    this.renderHats();

    this.lockerModal.style.display = "flex";

    this.onWardrobeOpen?.();

  }



  private openCaseShop(): void {

    this.renderCaseShop();

    this.caseShopModal.style.display = "flex";

  }



  private questRow(

    q: QuestRowView,

    kind: "daily" | "weekly",

    i: number

  ): HTMLElement {

    const row = document.createElement("div");

    row.className = "quest-row" + (q.claimed ? " done" : "") + (q.locked ? " locked" : "");

    const info = document.createElement("div");

    info.className = "quest-info";

    const name = document.createElement("div");

    name.className = "quest-name";

    name.textContent = `${q.locked ? "[L] " : ""}${q.text} — ${Math.min(q.prog, q.target)}/${q.target}`;

    info.appendChild(name);

    if (!q.locked) {

      const bar = document.createElement("div");

      bar.className = "qbar";

      const fill = document.createElement("div");

      fill.className = "qbar-fill";

      fill.style.width = `${Math.min(100, (q.prog / q.target) * 100)}%`;

      bar.appendChild(fill);

      info.appendChild(bar);

    }

    row.appendChild(info);



    if (q.locked) return row;

    if (q.prog >= q.target && !q.claimed) {

      const btn = document.createElement("button");

      btn.className = "px-btn qt-claim";

       btn.innerHTML = `${ICON_COIN} +${q.reward}`;

      btn.addEventListener("pointerdown", (e) => {

        e.preventDefault();

        btn.disabled = true;

        this.flyCoins(btn, q.reward, () => this.onClaimTask?.(kind, i));

      });

      row.appendChild(btn);

    } else if (q.claimed) {

      const st = document.createElement("div");

      st.className = "quest-status";

      st.textContent = "✓ ЗАБРАНО";

      st.style.opacity = "0.4";

      st.style.color = "#8a8f98";

      st.style.background = "rgba(255,255,255,0.06)";

      st.style.padding = "4px 8px";

      st.style.fontSize = "10px";

      row.appendChild(st);

    }

    return row;

  }



  private renderQuests(): void {

    const d = this.data;

    this.questsList.textContent = "";

    if (!d) return;



    const dailyHead = document.createElement("div");

    dailyHead.className = "shop-section";

    dailyHead.textContent = `ЕЖЕДНЕВНЫЕ — ДЕНЬ ${d.dailyDay ?? 1}/7`;

    this.questsList.appendChild(dailyHead);

    d.daily.forEach((q, i) => this.questsList.appendChild(this.questRow(q, "daily", i)));



    const weeklyHead = document.createElement("div");

    weeklyHead.className = "shop-section";

    const weeklyDone = d.weekly.filter((q) => q.claimed).length;

    const weeklyTotal = d.weekly.length;

    weeklyHead.textContent = `ЗАДАНИЯ НЕДЕЛИ — ${weeklyDone}/${weeklyTotal}`;

    this.questsList.appendChild(weeklyHead);

    d.weekly.forEach((q, i) => this.questsList.appendChild(this.questRow(q, "weekly", i)));

    // Exclusive reward hint — Cosmic Crown for 7/7 weekly (prog-based auto)

    {

      const owned = d.hatsOwned.includes("cosmic_crown");

      const progDone = d.weekly.filter((q) => q.prog >= q.target).length;

      const hint = document.createElement("div");

      hint.style.cssText = `margin-top:12px;padding:10px 8px;font-size:8px;letter-spacing:1px;text-align:center;line-height:1.4;border:2px solid ${owned ? "#2ecc71" : "#ff3bf7"};background:${owned ? "rgba(46,204,113,0.12)" : "rgba(255,59,247,0.10)"};color:${owned ? "#2ecc71" : "#ffb3f9"}`;

      if (owned) {

        hint.textContent = "✨ КОСМИЧЕСКАЯ КОРОНА ПОЛУЧЕНА — ЭКСКЛЮЗИВ 7/7 ✨";

      } else {

        hint.textContent = `⭐ ЭКСКЛЮЗИВ: КОСМИЧЕСКАЯ КОРОНА — АВТО-ВЫДАЧА ЗА 7/7 НЕДЕЛЬНЫХ (${progDone}/${weeklyTotal})`;

      }

      this.questsList.appendChild(hint);

    }

  }



  private flyCoins(from: HTMLElement, amount: number, done: () => void): void {

    const fr = from.getBoundingClientRect();

    const tr = this.topCoins.getBoundingClientRect();

    const sx = fr.left + fr.width / 2 - 6;

    const sy = fr.top + fr.height / 2 - 6;

    const ex = tr.left + tr.width / 2 - 6;

    const ey = tr.top + tr.height / 2 - 6;

    this.coinFlight = true;



    interface FlyCoin {

      el: HTMLDivElement;

      sx: number;

      sy: number;

      p0x: number;

      p0y: number;

      dir: number;

      mag: number;

      flyStart: number;

      arrived: boolean;

    }

    const coins: FlyCoin[] = [];

    const now0 = performance.now();

    for (let i = 0; i < amount; i++) {

      const el = document.createElement("div");

      el.className = "fly-coin";

      el.style.left = `${sx}px`;

      el.style.top = `${sy}px`;

      document.body.appendChild(el);

      coins.push({

        el,

        sx,

        sy,

        p0x: sx,

        p0y: sy,

        dir: Math.random() * Math.PI * 2,

        mag: 30 + Math.random() * 20,

        flyStart: now0 + 200 + i * 40,

        arrived: false,

      });

    }



    let arrived = 0;

    const step = (now: number): void => {

      let pending = false;

      for (const c of coins) {

        if (c.arrived) continue;

        pending = true;

        if (now < c.flyStart - 200) continue;

        if (now < c.flyStart) {

          const bt = (now - (c.flyStart - 200)) / 200;

          const e = 1 - (1 - bt) * (1 - bt);

          c.p0x = sx + Math.cos(c.dir) * c.mag * e;

          c.p0y = sy + Math.sin(c.dir) * c.mag * e;

          c.el.style.transform = `translate(${c.p0x - sx}px, ${c.p0y - sy}px)`;

          continue;

        }

        const ft = Math.min(1, (now - c.flyStart) / 450);

        const k = ft * ft;

        const ctrlX = (c.p0x + ex) / 2;

        const ctrlY = Math.min(c.p0y, ey) - 70;

        const x =

          (1 - k) * (1 - k) * c.p0x + 2 * (1 - k) * k * ctrlX + k * k * ex;

        const y =

          (1 - k) * (1 - k) * c.p0y + 2 * (1 - k) * k * ctrlY + k * k * ey;

        c.el.style.transform = `translate(${x - sx}px, ${y - sy}px)`;

        if (ft >= 1) {

          c.arrived = true;

          c.el.remove();

          arrived++;

          this.displayedCoins++;

          this.topCoins.innerHTML = `${ICON_COIN}<span>${this.displayedCoins}</span>`;

          this.pulseBalance();

          this.blip(arrived);

        }

      }

      if (pending && arrived < amount) {

        requestAnimationFrame(step);

      } else {

        this.coinFlight = false;

        done();

      }

    };

    requestAnimationFrame(step);

  }



  playSuccessJingle(): void {

    if (this.soundMgr) {

      this.soundMgr.unlock();

      this.soundMgr.playUiSuccess();

      return;

    }

    try {

      if (!this.audio) this.audio = new AudioContext();

      if (this.audio.state === "suspended") void this.audio.resume();

      const notes = [523, 659, 784, 1047];

      notes.forEach((f, i) => {

        const t0 = this.audio!.currentTime + i * 0.09;

        const osc = this.audio!.createOscillator();

        const gain = this.audio!.createGain();

        osc.type = "square";

        osc.frequency.setValueAtTime(f, t0);

        gain.gain.setValueAtTime(0.05, t0);

        gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.14);

        osc.connect(gain);

        gain.connect(this.audio!.destination);

        osc.start(t0);

        osc.stop(t0 + 0.15);

      });

    } catch {

      /* без звука не страшно */

    }

  }



  private pulseBalance(): void {

    this.topCoins.classList.remove("mm-plate-pop");

    void this.topCoins.offsetWidth;

    this.topCoins.classList.add("mm-plate-pop");

  }



  private blip(index: number): void {

    if (this.soundMgr) {

      this.soundMgr.unlock();

      this.soundMgr.playCoin(index);

      return;

    }

    try {

      if (!this.audio) this.audio = new AudioContext();

      if (this.audio.state === "suspended") void this.audio.resume();

      const t0 = this.audio.currentTime;

      const osc = this.audio.createOscillator();

      const gain = this.audio.createGain();

      osc.type = "square";

      osc.frequency.setValueAtTime(620 + index * 55, t0);

      gain.gain.setValueAtTime(0.05, t0);

      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.12);

      osc.connect(gain);

      gain.connect(this.audio.destination);

      osc.start(t0);

      osc.stop(t0 + 0.13);

    } catch {

      /* без звука не страшно */

    }

  }



  private renderSkins(): void {

    const d = this.data;

    this.skinsGrid.textContent = "";

    if (!d) return;

    for (const s of CONFIG.skins.list) {

      const owned = d.skinsOwned.includes(s.id);

      const active = d.skin === s.id;

      const card = document.createElement("button");

      card.className = "px-btn skin-card" + (active ? " active" : "");

      const cube = document.createElement("div");

      cube.className = "skin-cube";

      cube.style.background = s.fill;

      card.appendChild(cube);

      const label = document.createElement("div");

      label.textContent = active

        ? "ВЫБРАНО"

        : owned

          ? "ВЫБРАТЬ"

          : `${s.cost} ◉`;

      card.appendChild(label);

      card.disabled = active || (!owned && d.coins < s.cost);

      card.title = active

        ? "Выбрано"

        : owned

          ? "Выбрать"

          : d.coins < s.cost

            ? "Не хватает монет"

            : "Купить";

      card.addEventListener("pointerdown", (e) => {

        e.preventDefault();

        if (!active) this.onSkinAction?.(s.id);

      });

      this.skinsGrid.appendChild(card);

    }

  }



  private renderHats(): void {

    const d = this.data;

    this.hatsGrid.textContent = "";

    if (!d) return;

    const hats = (CONFIG as any).hats.list as Array<{id:string,title:string,rarity:string,cost:number,default?:boolean,isUnlockedByDefault?:boolean,exclusive?:boolean}>;



    // обновить верхнюю панель быстрых действий

    this.updateWardrobeActions();



    const makeCard = (opts: {

      id: string,

      title: string,

      icon: string,

      rarity: string,

      owned: boolean,

      active: boolean,

      isExclusive?: boolean,

      onClick?: () => void

    }): HTMLElement => {

      const card = document.createElement("button");

      const isGiftHighlight = opts.id === "miner_hat" && opts.owned && !opts.active && d.hat === null;
      card.className = `px-btn hat-card ${opts.rarity}` + (opts.active ? " active" : "") + (!opts.owned ? " locked" : "") + (isGiftHighlight ? " gift-highlight" : "");

      // [1] Иконка ~48px — акцент 50-60% высоты карточки

      const icon = document.createElement("div");

      icon.className = "hat-icon";

      icon.style.display = "flex";

      icon.style.alignItems = "center";

      icon.style.justifyContent = "center";

      const c = document.createElement("canvas");

      c.width = 48;

      c.height = 48;

      c.style.width = "48px";

      c.style.height = "48px";

      (c.style as any).imageRendering = "pixelated";

      const cctx = c.getContext("2d");

      if (cctx) {

        cctx.imageSmoothingEnabled = false;

        drawHat(cctx, opts.id, 24, 26, 2.1, 0);

      }

      icon.appendChild(c);

      card.appendChild(icon);

      // [2] Название — фиксированная высота 32px, wrapping, 2 строки не заходят на кнопку

      const title = document.createElement("div");

      title.className = "hat-title";

      title.textContent = opts.title;

      card.appendChild(title);

      // [3] Статус / Кнопка внизу — Preferred Height 20px

      const status = document.createElement("div");

      status.className = "hat-status";

      if (opts.active) {

        status.textContent = "✓ НАДЕТО";

        status.style.color = "#ffd23f";

      } else if (opts.owned) {

        status.textContent = "НАДЕТЬ";

        status.style.color = "#9db0c9";

      } else if (opts.isExclusive) {

        const progDone = d.weekly.filter((q) => q.prog >= q.target).length;

        const total = d.weekly.length || 7;

        status.textContent = `${progDone}/${total} НЕДЕЛЬНЫХ`;

        status.style.color = "#ff3bf7";

        status.style.fontSize = "7px";

        card.disabled = true;

        card.title = "Выполни все недельные квесты 7/7 — награда автоматическая, нельзя выбить из кейсов";

      } else {

        status.textContent = "🔒 ЗАКРЫТО";

        status.style.color = "#6a758a";

        status.style.fontSize = "8px";

        card.disabled = true;

      }

      card.appendChild(status);

      if (isGiftHighlight) {
        const hint = document.createElement("div");
        hint.className = "gift-equip-hint";
        hint.textContent = "▼ НАДЕТЬ!";
        card.appendChild(hint);
        // галочка-подсказка двигается — при клике на подсказку тоже надеваем
        hint.addEventListener("pointerdown", (e) => { e.preventDefault(); e.stopPropagation(); opts.onClick?.(); });
        // статус тоже пульсирует зелёным пока подарок не надет
        status.style.color = "#2ecc71";
      }

      if (opts.owned && !opts.active && opts.onClick) {

        card.addEventListener("pointerdown", (e) => { e.preventDefault(); opts.onClick!(); });

      }

      return card;

    };



    const createSection = (header: string, headerCls: string, hatsInSection: typeof hats): void => {

      const sec = document.createElement("div");

      sec.className = "wardrobe-section";

      const head = document.createElement("div");

      head.className = `wardrobe-section-header ${headerCls}`;

      const ownedCount = hatsInSection.filter(h => d.hatsOwned.includes(h.id)).length;

      const totalCount = hatsInSection.length;

      head.innerHTML = `${header} <span class="wardrobe-section-count">${ownedCount}/${totalCount}</span>`;

      sec.appendChild(head);

      const grid = document.createElement("div");

      grid.className = "wardrobe-section-grid";

      for (const h of hatsInSection) {

        const owned = d.hatsOwned.includes(h.id);

        const active = d.hat === h.id;

        const isExclusive = !!(h as any).exclusive || h.rarity === "exclusive";

        grid.appendChild(makeCard({

          id: h.id, title: h.title, icon: this.hatEmoji(h.id), rarity: h.rarity, owned, active, isExclusive,

          onClick: () => this.onHatEquip?.(h.id)

        }));

      }

      sec.appendChild(grid);

      this.hatsGrid.appendChild(sec);

    };



    // Реорганизация: Шахтёрская каска теперь в ОБЫЧНЫХ (isUnlockedByDefault), категории БЕСПЛАТНЫЕ/карточка БЕЗ ШЛЯПЫ убраны (кнопка сверху)

    const commonHats = hats.filter(h => h.rarity === "common"); // включает miner_hat

    const rareHats = hats.filter(h => h.rarity === "rare");

    const legendaryHats = hats.filter(h => h.rarity === "legendary");

    const exclusiveHats = hats.filter(h => h.rarity === "exclusive" || (h as any).exclusive);



    createSection("ОБЫЧНЫЕ", "common", commonHats);

    createSection("РЕДКИЕ", "rare", rareHats);

    createSection("ЛЕГЕНДАРНЫЕ", "legendary", legendaryHats);

    createSection("ЭКСКЛЮЗИВНЫЕ", "exclusive", exclusiveHats);

  }



  private updateWardrobeActions(): void {

    if (!this.data || !this.wardrobeActions) return;

    const hasHat = this.data.hat !== null;

    // Кнопка "Снять шляпу" — активна только если шляпа надета

    this.btnRemoveHat.disabled = !hasHat;

    this.btnRemoveHat.style.opacity = hasHat ? "1" : "0.45";

    // Кнопка Randomizer — подсвечивается когда режим активен

    const randomOn = !!this.data.hatRandomEnabled;

    if (randomOn) {

      this.btnRandomHat.classList.add("active", "random-on");

      this.btnRandomHat.title = "Случайный скин: ВКЛ (переключится перед забегом)";

    } else {

      this.btnRandomHat.classList.remove("active", "random-on");

      this.btnRandomHat.title = "Случайный скин: ВЫКЛ";

    }

  }



  setSoundManager(s: SoundManager): void {

    this.soundMgr = s;

    this.updateSoundButtons();

  }



  private updateSoundButtons(): void {

    if (!this.soundMgr || !this.soundBtn) return;

    const on = this.soundMgr.isSfxEnabled() || this.soundMgr.isMusicEnabled();

    this.soundBtn.className = "px-btn mm-sound-btn " + (on ? "on" : "off");

    this.soundBtn.title = on ? "Звук: ВКЛ" : "Звук: ВЫКЛ";

    this.soundBtn.setAttribute("aria-label", this.soundBtn.title);

  }

  private rouletteWrap: HTMLElement | null = null;
  private rouletteLabel: HTMLElement | null = null;

  private updateFreeChestHint(): void {
    if (!this.freeChestHint || !this.caseIconBtn) return;
    const show = this.data ? this.data.freeChestClaimed === false : false;
    this.freeChestHint.style.display = show ? "flex" : "none";
    if (show) this.caseIconBtn.classList.add("free-available");
    else this.caseIconBtn.classList.remove("free-available");
  }

  private updateWardrobeHint(): void {
    if (!this.wardrobeHint || !this.wardrobeIconBtn) return;
    const show = this.data ? this.data.wardrobeGiftSeen === false : false;
    this.wardrobeHint.style.display = show ? "flex" : "none";
    if (show) this.wardrobeIconBtn.classList.add("free-available", "wardrobe-gift");
    else this.wardrobeIconBtn.classList.remove("free-available", "wardrobe-gift");
  }

  private hatEmoji(id: string): string {
    const map: Record<string, string> = {
      miner_hat: "⛏️",
      baseball_cap: "🧢",
      military_helmet: "🪖",
      beanie: "🧶",
      headphones: "🎧",
      glasses: "😎",
      hair: "💇",
      magician_hat: "🎩",
      cowboy: "🤠",
      halo: "😇",
      crown: "👑",
      cosmic_crown: "✨",
      beret: "🎩",
      cap_blue: "🧢",
      viking: "🪖",
      propeller: "⛑️",
      dragon: "🐉",
    };
    return map[id] ?? "🎩";
  }

  private renderCaseShop(): void {
    const d = this.data;
    if (!d) return;
    this.caseShopBody.textContent = "";
    const stdCost = (CONFIG as any).cases.standardCost ?? 100;
    const eliteNeed = (CONFIG as any).cases.eliteAdsRequired ?? 3;
    const watched = d.eliteAdsWatched ?? 0;
    const isEliteReady = watched >= eliteNeed;
    const isFree = d.freeChestClaimed === false;

    const std = document.createElement("div");
    std.className = "case-card standard" + (isFree ? " free-available" : "");
    if (isFree) {
      std.style.position = "relative";
      const badge = document.createElement("div");
      badge.className = "free-badge";
      badge.textContent = "🎁 БЕСПЛАТНО!";
      std.appendChild(badge);
    }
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
    stdSub.innerHTML = 'Содержит: <span class="c-common">Common</span> & <span class="c-rare">Rare</span>';
    std.appendChild(stdSub);
    const stdActions = document.createElement("div");
    stdActions.className = "case-actions";
    if (isFree) {
      const btnFree = document.createElement("button");
      btnFree.className = "px-btn btn-free";
      btnFree.textContent = "ОТКРЫТЬ";
      btnFree.title = "Первый кейс бесплатно — без монет и рекламы";
      btnFree.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.onFreeChestOpen?.();
      });
      stdActions.appendChild(btnFree);
      const note = document.createElement("div");
      note.style.fontSize = "8px";
      note.style.letterSpacing = "0.8px";
      note.style.color = "#ffd23f";
      note.style.marginTop = "4px";
      note.style.opacity = "0.95";
      note.textContent = "ПОДАРОК ЗА ПЕРВЫЙ ЗАХОД";
      stdActions.appendChild(note);
    } else {
      const btnCoins = document.createElement("button");
      btnCoins.className = "px-btn btn-coin";
      btnCoins.innerHTML = `<img src="${ICON_COIN_URL}" style="width:20px;height:20px;image-rendering:pixelated;display:block;filter:drop-shadow(0 1px 0 rgba(0,0,0,0.4))"><span>100</span>`;
      (btnCoins.style as any).display = "inline-flex";
      (btnCoins.style as any).alignItems = "center";
      (btnCoins.style as any).gap = "6px";
      btnCoins.disabled = d.coins < stdCost;
      btnCoins.title = d.coins < stdCost ? "Не хватает монет" : `Открыть за ${stdCost} монет`;
      btnCoins.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.onStandardCaseCoins?.();
      });
      const btnAd = document.createElement("button");
      btnAd.className = "px-btn btn-ad";
      btnAd.innerHTML = '<svg viewBox="0 0 12 12" width="16" height="16" style="flex:0 0 auto"><polygon points="3,2 10,6 3,10" fill="#fff"/></svg><span>БЕСПЛАТНО</span>';
      btnAd.title = "Открыть бесплатно за рекламу";
      btnAd.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.onStandardCaseAd?.();
      });
      stdActions.appendChild(btnCoins);
      stdActions.appendChild(btnAd);
    }
    std.appendChild(stdActions);
    this.caseShopBody.appendChild(std);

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
    eliteSub.innerHTML = 'Содержит: <span class="c-rare">Rare</span> & <span class="c-legend">Legendary</span>';
    elite.appendChild(eliteSub);
    const eliteActions = document.createElement("div");
    eliteActions.className = "case-actions";
    const eliteBtn = document.createElement("button");
    eliteBtn.className = `px-btn case-elite-btn ${isEliteReady ? "ready" : "btn-ad"}`;
    eliteBtn.style.display = "inline-flex";
    eliteBtn.style.alignItems = "center";
    eliteBtn.style.justifyContent = "center";
    eliteBtn.style.padding = "0 10px";
    const fill = document.createElement("div");
    fill.className = "fill";
    fill.style.width = `${Math.min(100, (watched / eliteNeed) * 100)}%`;
    eliteBtn.appendChild(fill);
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 12 12");
    icon.setAttribute("width", "14");
    icon.setAttribute("height", "14");
    (icon.style as any).flex = "0 0 auto";
    (icon.style as any).position = "relative";
    (icon.style as any).zIndex = "1";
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
    label.style.overflow = "hidden";
    label.style.textOverflow = "ellipsis";
    label.style.lineHeight = "1.2";
    label.style.flex = "1 1 auto";
    label.style.minWidth = "0";
    label.style.maxWidth = "100%";
    label.style.padding = "0 5px";
    label.style.textAlign = "center";
    (label.style as any).wordBreak = "keep-all";
    label.textContent = isEliteReady ? "ОТКРЫТЬ!" : `РЕКЛАМА (${watched}/${eliteNeed})`;
    eliteBtn.appendChild(label);
    if (isEliteReady) {
      eliteBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.onEliteOpen?.();
      });
    } else {
      eliteBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        this.onEliteWatch?.();
      });
    }
    eliteActions.appendChild(eliteBtn);
    elite.appendChild(eliteActions);
    this.caseShopBody.appendChild(elite);
  }

  closeCaseShop(): void {
    this.caseShopModal.style.display = "none";
  }

  setCaseShopBlocked(v: boolean): void {
    this.caseShopBody.querySelectorAll("button").forEach((b) => {
      (b as HTMLButtonElement).disabled = v;
    });
    if (!v) this.renderCaseShop();
  }

  spinRoulette(res: any): Promise<void> {
    this.hideOpening();
    const overlay = document.createElement("div");
    overlay.className = "opening-overlay";
    overlay.style.flexDirection = "column";
    this.openingOverlay = overlay;

    const reward = res.reward ?? (res.hat ? { type: "hat", title: res.hat.title, rarity: res.hat.rarity, icon: this.hatEmoji(res.hat.id), hat: res.hat } : null);
    const isCoins = reward?.type === "coins";
    const rarity = reward?.rarity ?? res.hat?.rarity ?? "common";
    const title = reward?.title ?? res.hat?.title ?? "???";
    const icon = reward?.icon ?? (res.hat ? this.hatEmoji(res.hat.id) : "◉");

    const wrap = document.createElement("div");
    wrap.className = "roulette-wrap";
    const label = document.createElement("div");
    label.style.fontSize = "12px";
    label.style.color = "#ffd23f";
    label.style.letterSpacing = "2px";
    label.textContent = "РУЛЕТКА КЕЙСА...";
    wrap.appendChild(label);
    this.rouletteWrap = wrap;
    this.rouletteLabel = label;

    const viewport = document.createElement("div");
    viewport.className = "roulette-viewport";
    const strip = document.createElement("div");
    strip.className = "roulette-strip";
    viewport.appendChild(strip);
    const marker = document.createElement("div");
    marker.className = "roulette-marker";
    viewport.appendChild(marker);
    wrap.appendChild(viewport);
    overlay.appendChild(wrap);
    document.body.appendChild(overlay);

    const mgr = new RouletteSpinnerManager();
    const winItem: any = isCoins
      ? { id: `coins_${reward.amount}`, title, rarity, type: "coins", amount: reward.amount, icon }
      : { id: reward?.hat?.id ?? res.hat.id, title, rarity, type: "hat", icon, hatData: reward?.hat ?? res.hat };
    const caseType = (res.caseType ?? "standard") as "standard" | "elite";
    const { items, winningIndex } = mgr.generateStrip(winItem, caseType);

    for (const it of items) {
      const card = document.createElement("div");
      card.className = `roulette-card ${it.rarity}`;
      if (it.type === "coins") card.classList.add("coins");
      const iconEl = document.createElement("div");
      iconEl.className = "r-icon";
      iconEl.style.display = "flex";
      iconEl.style.alignItems = "center";
      iconEl.style.justifyContent = "center";
      iconEl.style.width = "48px";
      iconEl.style.height = "48px";
      if (it.type === "hat" && (it as any).hatData) {
        const c = document.createElement("canvas");
        c.width = 48;
        c.height = 48;
        c.style.width = "40px";
        c.style.height = "40px";
        (c.style as any).imageRendering = "pixelated";
        const ctx = c.getContext("2d");
        if (ctx) {
          ctx.imageSmoothingEnabled = false;
          drawHat(ctx, (it as any).hatData.id, 24, 26, 1.9, 0);
        }
        iconEl.appendChild(c);
      } else {
        const img = document.createElement("img");
        img.src = iconCoinUrl;
        img.alt = "монета";
        img.style.width = "36px";
        img.style.height = "36px";
        (img.style as any).imageRendering = "pixelated";
        img.style.display = "block";
        iconEl.appendChild(img);
      }
      card.appendChild(iconEl);
      const t = document.createElement("div");
      t.className = "r-title";
      t.textContent = it.title;
      card.appendChild(t);
      strip.appendChild(card);
    }

    const vw = viewport.clientWidth || 400;
    const targetOffset = mgr.spinToItem(winningIndex, vw);
    const duration = ((CONFIG as any).cases.roulette?.duration ?? 4500) as number;
    strip.style.willChange = "transform";
    strip.style.transition = "none";
    strip.style.transform = "translate3d(0px,0,0)";
    // force reflow
    void strip.getBoundingClientRect().width;
    strip.style.transition = `transform ${duration}ms cubic-bezier(0.12, 0.85, 0.28, 1)`;
    requestAnimationFrame(() => {
      strip.style.transform = `translate3d(${targetOffset}px,0,0)`;
    });

    {
      let cur = 30;
      const schedule = (delay: number) => {
        window.setTimeout(() => {
          this.soundMgr?.unlock();
          this.soundMgr?.playRouletteTick();
        }, delay);
      };
      while (cur < duration - 80) {
        const prog = cur / duration;
        const interval = 52 + prog * 110 + Math.random() * 10;
        schedule(cur);
        cur += interval;
      }
    }

    return new Promise<void>((resolve) => {
      const onEnd = (e: TransitionEvent) => {
        if (e.propertyName !== "transform") return;
        strip.removeEventListener("transitionend", onEnd);
        strip.style.transition = "none";
        strip.style.transform = `translate3d(${targetOffset}px,0,0)`;
        strip.style.willChange = "auto";
        const winEl = strip.children[winningIndex] as HTMLElement | undefined;
        if (winEl) {
          winEl.style.outline = "3px solid #ffd23f";
          winEl.style.boxShadow = "0 0 14px rgba(255,210,63,0.8)";
        }
        this.rouletteWrap = wrap;
        this.rouletteLabel = label;
        resolve();
      };
      strip.addEventListener("transitionend", onEnd);
      window.setTimeout(() => {
        if (strip.isConnected && strip.style.willChange !== "auto") {
          onEnd({ propertyName: "transform" } as any);
        }
      }, duration + 700);
    });
  }

  showRewardPopup(res: any, onEquip: () => void, onClose: () => void): void {
    const wrap = this.rouletteWrap ?? (this.openingOverlay?.querySelector(".roulette-wrap") as HTMLElement | null);
    const label = this.rouletteLabel;
    if (!wrap || !this.openingOverlay) return;
    const reward = res.reward ?? (res.hat ? { type: "hat", title: res.hat.title, rarity: res.hat.rarity, icon: this.hatEmoji(res.hat.id), hat: res.hat } : null);
    const isCoins = reward?.type === "coins";
    const rarity = reward?.rarity ?? res.hat?.rarity ?? "common";
    const title = reward?.title ?? res.hat?.title ?? "???";
    if (label) {
      if (res.isDuplicate) label.innerHTML = `ДУБЛИКАТ +${res.compensation} <img src="${iconCoinUrl}" style="width:14px;height:14px;image-rendering:pixelated;display:inline-block;vertical-align:middle;margin-left:4px">`;
      else if (isCoins) label.innerHTML = `ВЫПАЛО ${reward.amount} <img src="${iconCoinUrl}" style="width:14px;height:14px;image-rendering:pixelated;display:inline-block;vertical-align:middle;margin-left:4px">`;
      else label.textContent = "ПОБЕДА!";
    }
    const card = document.createElement("div");
    card.className = `reveal-card ${rarity}`;
    const hatEl = document.createElement("div");
    hatEl.className = "reveal-hat";
    hatEl.style.display = "flex";
    hatEl.style.alignItems = "center";
    hatEl.style.justifyContent = "center";
    hatEl.style.minHeight = "72px";
    if (isCoins) {
      const img = document.createElement("img");
      img.src = iconCoinUrl;
      img.alt = "монета";
      img.style.width = "56px";
      img.style.height = "56px";
      (img.style as any).imageRendering = "pixelated";
      img.style.display = "block";
      img.style.filter = "drop-shadow(0 2px 0 rgba(0,0,0,0.4))";
      hatEl.appendChild(img);
      if (reward.amount) {
        const mult = document.createElement("div");
        mult.textContent = `×${reward.amount}`;
        mult.style.fontSize = "18px";
        mult.style.color = "#ffd23f";
        mult.style.marginLeft = "8px";
        hatEl.appendChild(mult);
      }
    } else {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      c.style.width = "64px";
      c.style.height = "64px";
      (c.style as any).imageRendering = "pixelated";
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.imageSmoothingEnabled = false;
        const hatId = reward?.hat?.id ?? res.hat?.id ?? "miner_hat";
        drawHat(ctx, hatId, 32, 36, 2.8, 0);
      }
      hatEl.appendChild(c);
    }
    card.appendChild(hatEl);
    const titleEl = document.createElement("div");
    titleEl.className = "reveal-title";
    titleEl.textContent = title;
    titleEl.style.color = rarity === "common" ? "#c9d4e8" : rarity === "rare" ? "#b49cff" : "#ffd23f";
    card.appendChild(titleEl);
    const rarEl = document.createElement("div");
    rarEl.className = "reveal-rarity";
    if (isCoins) {
      rarEl.textContent = rarity === "common" ? "МОНЕТЫ · ОБЫЧНАЯ" : rarity === "rare" ? "МОНЕТЫ · РЕДКАЯ" : "МОНЕТЫ · ЛЕГЕНДАРНАЯ";
      rarEl.style.color = rarity === "common" ? "#c9a86a" : rarity === "rare" ? "#b49cff" : "#ffd23f";
    } else {
      rarEl.textContent = rarity === "common" ? "ОБЫЧНАЯ" : rarity === "rare" ? "РЕДКАЯ" : "ЛЕГЕНДАРНАЯ";
      rarEl.style.color = rarity === "common" ? "#8a8f98" : rarity === "rare" ? "#7b5cff" : "#ffd23f";
    }
    card.appendChild(rarEl);
    if (isCoins) {
      const comp = document.createElement("div");
      comp.className = "reveal-comp";
      comp.textContent = `+${reward.amount} МОНЕТ НА БАЛАНС!`;
      card.appendChild(comp);
    } else if (res.isDuplicate) {
      const comp = document.createElement("div");
      comp.className = "reveal-comp";
      comp.textContent = `Дубликат! +${res.compensation} монет компенсации`;
      card.appendChild(comp);
    } else {
      const info = document.createElement("div");
      info.style.fontSize = "10px";
      info.style.color = "#9db0c9";
      info.textContent = "Новая шляпа добавлена в гардероб!";
      card.appendChild(info);
    }
    const actions = document.createElement("div");
    actions.style.display = "flex";
    actions.style.gap = "12px";
    actions.style.marginTop = "16px";
    actions.style.justifyContent = "center";
    actions.style.alignItems = "stretch";
    if (!isCoins && !res.isDuplicate) {
      const equipBtn = document.createElement("button");
      equipBtn.className = "px-btn";
      equipBtn.textContent = "ЭКИПИРОВАТЬ СРАЗУ";
      equipBtn.style.flex = "1 1 0";
      equipBtn.style.minHeight = "48px";
      equipBtn.style.height = "48px";
      equipBtn.style.padding = "10px 12px";
      equipBtn.style.fontSize = "14px";
      equipBtn.style.display = "inline-flex";
      equipBtn.style.alignItems = "center";
      equipBtn.style.justifyContent = "center";
      equipBtn.style.textAlign = "center";
      equipBtn.style.whiteSpace = "nowrap";
      equipBtn.style.background = "#2ecc71";
      equipBtn.style.border = "3px solid #1a5c2a";
      equipBtn.style.color = "#fff";
      equipBtn.style.boxShadow = "inset 3px 3px 0 #7bed9f, inset -3px -3px 0 #1a5c2a, 0 0 0 3px #111";
      equipBtn.addEventListener("pointerdown", (e) => {
        e.preventDefault();
        onEquip();
        this.hideOpening();
        onClose();
      });
      actions.appendChild(equipBtn);
    }
    const closeBtn = document.createElement("button");
    closeBtn.className = "px-btn";
    closeBtn.textContent = "ЗАКРЫТЬ";
    closeBtn.style.flex = "1 1 0";
    closeBtn.style.minHeight = "48px";
    closeBtn.style.height = "48px";
    closeBtn.style.margin = "0 20px";
    closeBtn.style.padding = "10px 16px";
    closeBtn.style.fontSize = "16px";
    closeBtn.style.display = "inline-flex";
    closeBtn.style.alignItems = "center";
    closeBtn.style.justifyContent = "center";
    closeBtn.style.textAlign = "center";
    closeBtn.style.whiteSpace = "nowrap";
    closeBtn.style.background = "#1e3a5a";
    closeBtn.style.color = "#fff";
    closeBtn.style.border = "3px solid #ffd23f";
    closeBtn.style.boxShadow = "inset 3px 3px 0 rgba(255,255,255,0.18), inset -3px -3px 0 rgba(0,0,0,0.35), 0 0 0 3px #111, 0 0 14px rgba(255,210,63,0.45)";
    closeBtn.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      this.hideOpening();
      onClose();
    });
    actions.appendChild(closeBtn);
    card.appendChild(actions);
    if (isCoins && reward.amount) {
      window.setTimeout(() => this.flyCoinsFromReveal(card, reward.amount), 200);
    }
    wrap.appendChild(card);
    this.playSuccessJingle();
  }

  private hideOpening(): void {
    if (this.openingOverlay) {
      this.openingOverlay.remove();
      this.openingOverlay = null;
    }
    this.rouletteWrap = null;
    this.rouletteLabel = null;
    if (this.el.style.display !== "none" && this.rafId === 0) {
      this.lastTs = performance.now();
      const loop = (t: number) => {
        if (this.el.style.display === "none" || this.openingOverlay) return;
        const dt = Math.min(0.05, (t - this.lastTs) / 1000);
        this.lastTs = t;
        this.time += dt;
        this.drawBackground(dt);
        this.drawPreview();
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }
  }

  private flyCoinsFromReveal(el: HTMLElement, amount: number): void {
    const fr = el.getBoundingClientRect();
    const tr = this.topCoins.getBoundingClientRect();
    const sx = fr.left + fr.width / 2 - 6;
    const sy = fr.top + fr.height / 2 - 6;
    const ex = tr.left + tr.width / 2 - 6;
    const ey = tr.top + tr.height / 2 - 6;
    const count = Math.min(12, Math.max(5, Math.floor(amount / 12)));
    for (let i = 0; i < count; i++) {
      const coin = document.createElement("div");
      coin.className = "fly-coin";
      coin.style.left = `${sx}px`;
      coin.style.top = `${sy}px`;
      document.body.appendChild(coin);
      const delay = i * 55;
      const dir = Math.random() * Math.PI * 2;
      const mag = 24 + Math.random() * 24;
      window.setTimeout(() => {
        const mx = sx + Math.cos(dir) * mag;
        const my = sy + Math.sin(dir) * mag;
        const anim = coin.animate(
          [
            { transform: "translate(0,0)" },
            { transform: `translate(${mx - sx}px, ${my - sy}px)` },
            { transform: `translate(${ex - sx}px, ${ey - sy}px)` },
          ],
          { duration: 620, easing: "cubic-bezier(0.2,0,0.2,1)", fill: "forwards" }
        );
        (anim as any).onfinish = () => {
          coin.remove();
          this.displayedCoins += Math.floor(amount / count);
          if (i === count - 1) this.pulseBalance();
        };
      }, delay);
    }
  }

  private onEnable(): void {
    HatManager.addHatChangedListener(this.boundUpdateVisualHat);
  }

  private onDisable(): void {
    HatManager.removeHatChangedListener(this.boundUpdateVisualHat);
  }

  private updateVisualHat(hatId: string | null, _hat: HatData | null): void {
    if (this.data) {
      this.data.hat = hatId;
      if (hatId && !this.data.hatsOwned.includes(hatId)) {
        this.data.hatsOwned = [...this.data.hatsOwned, hatId];
      }
    }
    if (this.lockerModal.style.display === "flex") this.renderHats();
    if (this.caseShopModal.style.display === "flex") this.renderCaseShop();
    this.drawPreview();
  }

  show(): void {
    this.el.style.display = "block";
    this.onEnable();
    this.lastTs = performance.now();
    const loop = (t: number) => {
      if (this.el.style.display === "none") return;
      const dt = Math.min(0.05, (t - this.lastTs) / 1000);
      this.lastTs = t;
      this.time += dt;
      this.drawBackground(dt);
      this.drawPreview();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  hide(): void {
    this.onDisable();
    this.el.style.display = "none";
    this.questsModal.style.display = "none";
    this.skinsModal.style.display = "none";
    this.lockerModal.style.display = "none";
    this.caseShopModal.style.display = "none";
    this.hideOpening();
    cancelAnimationFrame(this.rafId);
    this.rafId = 0;
  }

  isOpen(): boolean {
    return this.el.style.display !== "none";
  }

  refresh(data: MenuData): void {
    this.data = data;
    if (!this.coinFlight) {
      this.displayedCoins = data.coins;
      this.topCoins.innerHTML = `<img src="${ICON_COIN_URL}" style="width:36px;height:36px;image-rendering:pixelated;display:block"><span>${data.coins}</span>`;
      this.topCoins.style.display = "flex";
      this.topCoins.style.alignItems = "center";
      this.topCoins.style.gap = "6px";
    }
    this.topBest.innerHTML = `<img src="${ICON_RECORD_URL}" style="width:40px;height:40px;image-rendering:pixelated;display:block"><span> ${data.bestM} м</span>`;
    this.topBest.style.display = "flex";
    this.topBest.style.alignItems = "center";
    this.topBest.style.gap = "6px";
    const charges = data.magnetCharges;
    if (charges > 0) {
      this.magnetBtn.classList.add("armed");
      this.magnetBtn.innerHTML = `${ICON_MAGNET}<span>АКТИВЕН: ${charges}/${(CONFIG as any).upgrades.magnetMaxCharges}</span>`;
      this.magnetBtn.disabled = true;
    } else {
      this.magnetBtn.classList.remove("armed");
      this.magnetBtn.innerHTML = `${ICON_MAGNET}<span style="display:inline-flex;align-items:center;gap:6px">МАГНИТ · <svg viewBox="0 0 12 12" width="12" height="12" style="display:block;flex:0 0 auto" shape-rendering="crispEdges"><polygon points="3,2 10,6 3,10" fill="#fff"/></svg> ЗА РЕКЛАМУ</span>`;
      this.magnetBtn.disabled = false;
    }
    const ready = data.daily.filter((q) => q.prog >= q.target && !q.claimed).length + data.weekly.filter((q) => q.prog >= q.target && !q.claimed && !q.locked).length;
    this.questsBadge.style.display = ready > 0 ? "flex" : "none";
    this.questsBadge.textContent = ready > 0 ? String(ready) : "";
    this.updateSoundButtons();
    this.updateFreeChestHint();
    this.updateWardrobeHint();
    if (this.questsModal.style.display === "flex") this.renderQuests();
    if (this.skinsModal.style.display === "flex") this.renderSkins();
    if (this.lockerModal.style.display === "flex") this.renderHats();
    if (this.caseShopModal.style.display === "flex") this.renderCaseShop();
  }

  private hash(n: number): number {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }

  private ensureMenuGrainTile(): HTMLCanvasElement {
    if (this.menuGrainTile) return this.menuGrainTile;
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    if (!ctx) return c;
    ctx.clearRect(0, 0, 256, 256);
    const h = (n: number) => {
      const s = Math.sin(n * 127.1) * 43758.5453;
      return s - Math.floor(s);
    };
    ctx.fillStyle = "rgba(255,255,255,0.016)";
    for (let x = 0; x < 256; x += 24) for (let y = 0; y < 256; y += 24) if (h(x * 0.71 + y * 0.93) > 0.66) ctx.fillRect(Math.round(x + h(y) * 8), Math.round(y + h(x) * 8), 1, 1);
    ctx.fillStyle = "rgba(180,160,140,0.011)";
    for (let x = 0; x < 256; x += 32) for (let y = 0; y < 256; y += 32) if (h(x * 0.83 + y * 0.71) > 0.72) ctx.fillRect(Math.round(x + h(y * 1.3) * 6), Math.round(y + h(x * 1.3) * 6), 1, 1);
    this.menuGrainTile = c;
    return c;
  }

  private drawBackground(dt: number): void {
    const ctx = this.bgctx;
    const w = this.el.clientWidth;
    const h = this.el.clientHeight;
    if (w === 0 || h === 0) return;
    if (this.bgW !== w || this.bgH !== h) {
      this.bgW = w;
      this.bgH = h;
      this.bg.width = w;
      this.bg.height = h;
    }
    if (this.sparks.length === 0) {
      const colors = ["#555869", "#6e6e80", "#3e3f4a", ...MainMenu.SPARK_COLORS.slice(0, 2)];
      for (let i = 0; i < 36; i++) {
        const isSpark = this.hash(i * 13.7) > 0.7;
        this.sparks.push({
          x: this.hash(i * 3.7) * w,
          y: this.hash(i * 9.1) * h,
          vy: 8 + this.hash(i * 5.3) * 14,
          sway: 2 + this.hash(i * 7.9) * 6,
          phase: this.hash(i * 11.3) * Math.PI * 2,
          size: isSpark ? (this.hash(i * 17.3) < 0.3 ? 3 : 2) : 1,
          color: isSpark ? colors[3 + (i % 2)] : colors[i % 3],
        });
      }
    }
    ctx.imageSmoothingEnabled = false;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#1e1f27");
    grad.addColorStop(1, "#0f1218");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    const grain = this.ensureMenuGrainTile();
    for (let x = 0; x < w; x += 256) for (let y = 0; y < h; y += 256) ctx.drawImage(grain, x, y);
    for (const s of this.sparks) {
      s.y += s.vy * dt;
      s.x += Math.sin(this.time * 1.2 + s.phase) * s.sway * dt;
      if (s.y > h + 8) { s.y = -8; s.x = this.hash(s.phase * 100 + this.time) * w; }
      if (s.x < -8) s.x = w + 8;
      if (s.x > w + 8) s.x = -8;
      const isBright = s.color === "#ffd23f" || s.color === "#eb6b26";
      ctx.globalAlpha = isBright ? 0.55 + 0.35 * Math.sin(this.time * 3 + s.phase) : 0.22 + 0.18 * Math.sin(this.time * 1.7 + s.phase);
      ctx.fillStyle = s.color;
      ctx.fillRect(Math.round(s.x), Math.round(s.y), s.size, s.size);
      if (isBright && s.size >= 2) {
        ctx.globalAlpha = 0.08;
        ctx.fillRect(Math.round(s.x) - 1, Math.round(s.y) - 1, s.size + 2, s.size + 2);
      }
    }
    ctx.globalAlpha = 1;
    const cx = w / 2 + Math.sin(this.time * 0.7) * 4 + Math.sin(this.time * 1.9) * 1.2;
    const cy = h * 0.26 + Math.sin(this.time * 0.9) * 2;
    ctx.fillStyle = "#5a5d68";
    for (let y = 0; y < cy - 20; y += 6) {
      const x = Math.round(w / 2 + Math.sin(this.time * 0.7 + y * 0.04) * 2.5);
      ctx.fillRect(x - 1, Math.round(y), 2, 4);
      ctx.fillStyle = ctx.fillStyle === "#5a5d68" ? "#3d3f4e" : "#5a5d68";
    }
    ctx.fillStyle = "#111";
    ctx.fillRect(Math.round(cx - 10), Math.round(cy - 16), 20, 8);
    ctx.fillStyle = "#8f949e";
    ctx.fillRect(Math.round(cx - 9), Math.round(cy - 15), 18, 6);
    ctx.fillStyle = "#c2c6d0";
    ctx.fillRect(Math.round(cx - 9), Math.round(cy - 15), 18, 1);
    ctx.fillStyle = "#5a5d68";
    ctx.fillRect(Math.round(cx - 2), Math.round(cy - 13), 4, 2);
    ctx.fillStyle = "#111";
    ctx.fillRect(Math.round(cx - 12), Math.round(cy - 8), 24, 24);
    ctx.fillStyle = "#6e472e";
    ctx.fillRect(Math.round(cx - 11), Math.round(cy - 7), 22, 22);
    ctx.fillStyle = "#8a5a3a";
    ctx.fillRect(Math.round(cx - 11), Math.round(cy - 7), 22, 3);
    ctx.fillStyle = "#4e3220";
    ctx.fillRect(Math.round(cx - 11), Math.round(cy + 12), 22, 3);
    ctx.fillStyle = "#111";
    ctx.fillRect(Math.round(cx - 11), Math.round(cy - 2), 3, 3);
    ctx.fillRect(Math.round(cx + 8), Math.round(cy - 2), 3, 3);
    ctx.fillStyle = "#5a5d68";
    ctx.fillRect(Math.round(cx - 10), Math.round(cy - 1), 1, 1);
    ctx.fillRect(Math.round(cx + 9), Math.round(cy - 1), 1, 1);
    const pulse = 0.85 + 0.15 * Math.sin(this.time * 7) + 0.08 * Math.sin(this.time * 13);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = "#ffd23f";
    ctx.fillRect(Math.round(cx - 6), Math.round(cy - 2), 12, 12);
    ctx.fillStyle = "#ffecd0";
    ctx.fillRect(Math.round(cx - 6), Math.round(cy - 2), 12, 3);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(Math.round(cx - 6), Math.round(cy - 2), 2, 12);
    ctx.globalAlpha = 1;
    const glow = ctx.createRadialGradient(cx, cy + 4, 8, cx, cy + 4, Math.max(w, h) * 0.32);
    glow.addColorStop(0, `rgba(255,214,140,${(0.18 * pulse).toFixed(3)})`);
    glow.addColorStop(1, "rgba(255,214,140,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    const vign = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.78);
    vign.addColorStop(0, "rgba(0,0,0,0)");
    vign.addColorStop(0.62, "rgba(0,0,0,0.18)");
    vign.addColorStop(1, "rgba(0,0,0,0.58)");
    ctx.fillStyle = vign;
    ctx.fillRect(0, 0, w, h);
    // фигуры сверху/снизу убраны по просьбе — rockLayer отключён
    void this.rockLayer;
  }

  private rockLayer(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    baseY: number,
    tileW: number,
    color: string,
    offset: number,
    minH: number,
    maxH: number,
    minD: number,
    maxD: number,
    pillars: boolean
  ): void {
    const t = this.time * 0.3;
    const seg = Math.floor(t / tileW);
    const off = t - seg * tileW;
    ctx.fillStyle = color;
    for (let i = -1; i <= Math.ceil(w / tileW) + 1; i++) {
      const s = seg + i;
      const x = Math.round(i * tileW - off);
      const yTop = Math.round(minH + this.hash(s * 3.1 + offset) * (maxH - minH));
      const yBot = Math.round(minD + this.hash(s * 5.7 + offset) * (maxD - minD));
      for (let y = 0; y < yTop; y += 8) {
        const r = Math.round(this.hash(s * 7.7 + y + offset) * 10);
        ctx.fillRect(x + r / 2, y, tileW - 8 - r, 8);
      }
      for (let y = 0; y < yBot; y += 8) {
        const r = Math.round(this.hash(s * 9.3 + y + offset) * 10);
        ctx.fillRect(x + r / 2, h - y - 8, tileW - 8 - r, 8);
      }
    }
  }

  private drawPreview(): void {
    const ctx = this.pctx;
    const w = this.preview.width;
    const h = 140;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, w, this.preview.height);
    const bob = Math.sin(this.time * 2.1) * 7;
    const scale = 1 + Math.sin(this.time * 2.1 + 1.3) * 0.02;
    const shadowW = Math.round(58 - bob * 1.4);
    ctx.globalAlpha = Math.max(0.12, 0.24 - bob * 0.01);
    ctx.fillStyle = "#000000";
    ctx.fillRect(Math.round((w - shadowW) / 2), h - 6, shadowW, 7);
    ctx.globalAlpha = 1;
    const skinFill = this.data ? (CONFIG.skins.list.find((s) => s.id === this.data!.skin)?.fill ?? CONFIG.skins.list[0].fill) : CONFIG.skins.list[0].fill;
    const hatId = this.data?.hat ?? null;
    const pw = 60;
    const ph = 60;
    const px = Math.round((w - pw) / 2);
    const py = Math.round(h - 6 - ph + bob);
    ctx.save();
    ctx.translate(px + pw / 2, py + ph / 2);
    ctx.scale(scale, 2 - scale);
    ctx.fillStyle = "#10121c";
    ctx.fillRect(-pw / 2 - 3, -ph / 2 - 3, pw + 6, ph + 6);
    ctx.fillStyle = skinFill;
    ctx.fillRect(-pw / 2, -ph / 2, pw, ph);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(-pw / 2, -ph / 2, pw, 7);
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(-pw / 2, ph / 2 - 14, pw, 14);
    const blink = this.time % 2.8 > 2.62;
    ctx.fillStyle = "#10121c";
    if (blink) ctx.fillRect(9, -22, 9, 4);
    else ctx.fillRect(9, -26, 9, 15);
    if (hatId) {
      ctx.save();
      ctx.translate(0, -ph / 2);
      ctx.scale(6, 6);
      this.drawHatPreview(ctx, hatId);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawHatPreview(ctx: CanvasRenderingContext2D, hatId: string): void {
    drawHat(ctx, hatId, 0, 0, 1, this.time);
  }
}

