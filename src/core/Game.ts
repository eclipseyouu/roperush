import { CONFIG } from "../config";
import { InputManager } from "./InputManager";
import { PlayerBody } from "../physics/PlayerBody";
import { CameraController } from "../systems/CameraController";
import { HookSystem } from "../systems/HookSystem";
import { FireWallSystem } from "../systems/FireWallSystem";
import { TensionSystem } from "../systems/TensionSystem";
import { Renderer } from "../render/Renderer";
import { DebugUI } from "../ui/DebugUI";
import { Hud } from "../ui/Hud";
import { DeathScreen } from "../ui/DeathScreen";
import type { LevelData } from "../level/types";
import { EndlessLevel } from "../level/EndlessLevel";
import { Save } from "./Save";
import { Quests, type TaskDef } from "./Quests";
import { Ads } from "./Ads";
import { MainMenu } from "../ui/MainMenu";
import { TunnelDarkZoneController } from "../systems/TunnelDarkZoneController";
import { HatManager } from "../hats/HatManager";
import { CaseOpener } from "../cases/CaseOpener";
import { SoundManager } from "./Sound";
import { YandexSDK } from "./Yandex";
import { Logger } from "./Logger";
import { guard, NotFoundError, ValidationError } from "./Errors";

type RunState = "menu" | "run" | "dead";
type Cause = "fall" | "fire" | "spike" | "ground" | "restart";

export class Game {
  private input: InputManager;
  private player: PlayerBody;
  private camera: CameraController;
  private hookSystem: HookSystem;
  private tensionSystem: TensionSystem;
  private firewall: FireWallSystem;
  private renderer: Renderer;
  private debug: DebugUI;
  private hud: Hud;
  private deathScreen: DeathScreen;
  private endless: EndlessLevel;
  private level: LevelData;
  private tunnelDarkZone: TunnelDarkZoneController;

  private rafId = 0;
  private running = false;
  private lastTime = 0;
  private accumulator = 0;
  private fps = 60;
  private frameMs = 16.7;
  private frameDt = 1 / 60;
  private elapsed = 0;
  private physSteps = 0;
  private state: RunState = "menu";
  private maxX = 0;
  private hasHooked = false;
  private markerIdx = 0;
  private coins = 0;
  private timeScale = 1;
  private restartLock = 0;
  private save: Save;
  private quests: Quests;
  private ads: Ads;
  private mainMenu: MainMenu;
  private hatManager: HatManager;
  private caseOpener: CaseOpener;
  private sound: SoundManager;
  private yandex: YandexSDK;
  private canRevive = true;
  private reviveGrace = 0;
  private deathX = 0;
  private deathY = 0;
  private deathAnchorX: number | null = null;
  private deathAnchorY: number | null = null;
  private safeX = 0;
  private safeY = 0;
  private checkpointHistory: Array<{ x: number; y: number; t: number; attached: boolean; anchor: { x: number; y: number } | null; groundKind: string | null }> = [];
  private checkpoint: { x: number; y: number; attached: boolean; anchor: { x: number; y: number } | null; groundKind: string | null } | null = null;
  private runRings = 0;
  private runHooks = 0;
  private runBoosts = 0;
  private runMaxFlips = 0;
  private runMaxAttachSec = 0;
  private toastedQuests = new Set<string>();
  private runMagnet = false;
  private angleAccum = 0;
  private prevAngle: number | null = null;
  private curFlips = 0;
  private attachTime = 0;
  private hangReported = false;
  private prevRail = false;
  private debugVisible: boolean = false;
  // mini-tutorial first run
  private tutorialOverlay: HTMLElement | null = null;
  private tutorialStage: "hold" | "release" = "hold";
  private tutorialShownThisRun = false;

  constructor(
    canvas: HTMLCanvasElement,
    debugEl: HTMLElement,
    hudContainer: HTMLElement,
    deathContainer: HTMLElement
  ) {
    this.input = new InputManager(canvas);
    this.player = new PlayerBody();
    this.endless = new EndlessLevel();
    this.level = this.endless.level;
    this.camera = new CameraController(this.level.width, this.level.height, this.level.groundBottom);
    this.hookSystem = new HookSystem();
    this.tensionSystem = new TensionSystem();
    this.firewall = new FireWallSystem();
    this.tunnelDarkZone = new TunnelDarkZoneController();
    this.renderer = new Renderer(canvas);
    this.debug = new DebugUI(debugEl);
    this.hud = new Hud(hudContainer);
    this.deathScreen = new DeathScreen(deathContainer);
    this.save = new Save();
    this.sound = new SoundManager(this.save);
    this.yandex = new YandexSDK(this.save);
    // авто-синк в облако после каждого persist (bestM/coins)
    {
      const _orig = this.save.persist.bind(this.save);
      this.save.persist = () => {
        _orig();
        try {
          this.yandex.syncSaveToCloud();
        } catch {}
      };
    }
    this.quests = new Quests(this.save);
    this.ads = new Ads(this.yandex);
    this.mainMenu = new MainMenu();
    this.mainMenu.setSoundManager(this.sound);
    this.hatManager = new HatManager(this.save);
    this.caseOpener = new CaseOpener(this.save, this.ads);
    this.renderer.setSkin(this.currentSkinFill());
    this.renderer.setHat(this.save.data.hat);

    this.deathScreen.onRetry = () => this.resetRun();
    this.deathScreen.onMenu = () => this.enterMenu();
    this.deathScreen.onRevive = () => this.tryRevive();
    this.hud.onRestart = () => this.requestRestart();
    this.mainMenu.onPlay = () => this.startRun();
    this.mainMenu.onArmMagnet = () => this.watchMagnetAd();
    this.mainMenu.onSkinAction = (id) => this.skinAction(id);
    this.mainMenu.onHatEquip = (id) => this.hatEquip(id);
    this.mainMenu.onHatRemove = () => this.hatRemove();
    this.mainMenu.onHatRandomToggle = () => this.toggleHatRandom();
    this.mainMenu.onStandardCaseCoins = () => this.openStandardCaseCoins();
    this.mainMenu.onStandardCaseAd = () => this.openStandardCaseAd();
    this.mainMenu.onEliteWatch = () => this.watchEliteAd();
    this.mainMenu.onEliteOpen = () => this.openEliteCase();
    this.mainMenu.onFreeChestOpen = () => this.openFreeChest();
    this.mainMenu.onWardrobeOpen = () => this.onWardrobeOpen();
    this.mainMenu.onClaimTask = (kind, i) => this.claimQuest(kind, i);
    // Подписка визуала в игре на глобальное событие смены шляпы — мгновенное обновление без перезагрузки
    HatManager.addHatChangedListener((hatId) => {
      // мгновенно меняем префаб шляпы на персонаже в игре
      this.renderer.setHat(hatId);
      // также синхронизируем меню если оно открыто (MainMenu сам подписан, но на всякий случай)
      // Save уже обновлён в HatManager.equip
    });
    window.addEventListener("resize", this.onResize);
    window.addEventListener("orientationchange", this.onResize);
    window.addEventListener("fullscreenchange", this.onResize);
    window.addEventListener("pointerdown", () => this.sound.unlock());
    window.addEventListener("keydown", () => this.sound.unlock());
    this.ensureTutorialStyles();
  }

  private tutorialPaused = false;

  private ensureTutorialStyles(): void {
    if (document.getElementById("tutorial-styles")) return;
    const st = document.createElement("style");
    st.id = "tutorial-styles";
    st.textContent = `
      /* Пауза-тутор — большой центр-модал с затемнением, затем маленький хинт внизу */
      #tutorial-overlay{position:fixed;inset:0;z-index:8;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-family:var(--pixfont);text-shadow:1px 1px 0 #000;pointer-events:auto; padding:16px; box-sizing:border-box}
      #tutorial-overlay.paused{background:rgba(8,10,16,0.82);backdrop-filter:blur(4px); -webkit-backdrop-filter:blur(4px)}
      #tutorial-overlay.hint{background:transparent; backdrop-filter:none; -webkit-backdrop-filter:none; inset:auto; left:50%; bottom:18px; top:auto; right:auto; transform:translateX(-50%); gap:10px; max-width:min(92vw,520px); width:calc(100vw - 32px); justify-content:flex-end}
      .tut-box{background:rgba(16,18,28,0.96);border:4px solid #ffd23f;padding:22px 20px 18px;box-shadow:inset 4px 4px 0 rgba(255,255,255,0.08), inset -4px -4px 0 rgba(0,0,0,0.35), 0 0 0 4px #111, 0 0 24px rgba(255,210,63,0.45);text-align:center;animation:tut-pulse 1.2s infinite alternate;pointer-events:auto; max-width:min(92vw,560px); width:100%; box-sizing:border-box}
      #tutorial-overlay.hint .tut-box{padding:14px 16px 12px; max-width:520px}
      @keyframes tut-pulse{0%{box-shadow:inset 4px 4px 0 rgba(255,255,255,0.08), inset -4px -4px 0 rgba(0,0,0,0.35), 0 0 0 4px #111, 0 0 16px rgba(255,210,63,0.30)}100%{box-shadow:inset 4px 4px 0 rgba(255,255,255,0.08), inset -4px -4px 0 rgba(0,0,0,0.35), 0 0 0 4px #111, 0 0 28px rgba(255,210,63,0.60)}}
      .tut-title{font-size:16px;letter-spacing:2.5px;color:#ffd23f;margin-bottom:12px; line-height:1.2}
      #tutorial-overlay.hint .tut-title{font-size:12px; margin-bottom:6px}
      .tut-line{font-size:13px;line-height:1.6;color:#eaffff;letter-spacing:0.7px}
      #tutorial-overlay.hint .tut-line{font-size:11px; line-height:1.5}
      .tut-line .tut-key{color:#ffd23f;background:rgba(255,210,63,0.14);border:2px solid rgba(255,210,63,0.40);padding:3px 7px;margin-right:6px;white-space:nowrap; font-size:12px; letter-spacing:0.8px}
      #tutorial-overlay.hint .tut-line .tut-key{font-size:10px; padding:2px 5px; border-width:1px}
      .tut-line .tut-key.release{color:#7bed9f;border-color:rgba(123,237,159,0.50);background:rgba(123,237,159,0.14)}
      .tut-hint{margin-top:12px;font-size:11px;letter-spacing:1px;color:#9db0c9;opacity:0.95; line-height:1.4}
      #tutorial-overlay.hint .tut-hint{margin-top:8px; font-size:8px}
      .tut-arrow{font-size:22px;color:#ffd23f;animation:tut-bounce 0.55s infinite alternate;text-shadow:0 2px 0 #000, 0 0 10px rgba(255,210,63,0.85); pointer-events:none}
      #tutorial-overlay.hint .tut-arrow{font-size:18px}
      @keyframes tut-bounce{0%{transform:translateY(0)}100%{transform:translateY(6px)}}
      .tut-gotit{margin-top:8px;font-family:inherit;font-size:13px;letter-spacing:1.5px;padding:12px 22px;background:#2ecc71;color:#fff;border:3px solid #111;box-shadow:inset 3px 3px 0 #7bed9f, inset -3px -3px 0 #1a5c2a, 0 0 0 3px #111;cursor:pointer;pointer-events:auto; min-width:160px}
      #tutorial-overlay.hint .tut-gotit{font-size:10px; padding:8px 14px; min-width:0; margin-top:2px}
      .tut-gotit:active{transform:translateY(2px)}
    `;
    document.head.appendChild(st);
  }



  // ---- Mini-tutorial first run ----
  private ensureTutorialOverlay(): HTMLElement {
    if (this.tutorialOverlay && this.tutorialOverlay.isConnected) return this.tutorialOverlay;
    let el = document.getElementById("tutorial-overlay") as HTMLElement | null;
    if (!el) {
      el = document.createElement("div");
      el.id = "tutorial-overlay";
      document.body.appendChild(el);
    }
    this.tutorialOverlay = el;
    return el;
  }

  private showTutorial(): void {
    if ((this.save.data as any).tutorialCompleted) return;
    const el = this.ensureTutorialOverlay();
    this.tutorialStage = "hold";
    this.tutorialShownThisRun = true;
    this.tutorialPaused = true;
    el.classList.remove("hint");
    el.classList.add("paused");
    el.style.display = "flex";
    el.innerHTML = "";
    const box = document.createElement("div");
    box.className = "tut-box";
    box.innerHTML = `<div class="tut-title">КАК ИГРАТЬ</div>
      <div class="tut-line"><span class="tut-key">УДЕРЖИВАЙ</span> ЛКМ / ПАЛЕЦ / ПРОБЕЛ — держишься на верёвке</div>
      <div class="tut-line" style="margin-top:8px"><span class="tut-key release">ОТПУСТИ</span> — отпускаешь и летишь дальше</div>
      <div class="tut-hint">Зацепись за шкив, качнись и отпусти в нужный момент!<br>Кадр остановлен — прочитай и нажми ИГРАТЬ</div>`;
    const arrow = document.createElement("div");
    arrow.className = "tut-arrow";
    arrow.textContent = "⬇ УДЕРЖИВАЙ ⬇";
    arrow.id = "tut-arrow";
    const btn = document.createElement("button");
    btn.className = "tut-gotit";
    btn.textContent = "ИГРАТЬ";
    btn.id = "tut-gotit";
    btn.addEventListener("pointerdown", (e) => { e.preventDefault(); this.resumeTutorialPause(); });
    el.appendChild(box);
    el.appendChild(arrow);
    el.appendChild(btn);
  }

  private resumeTutorialPause(): void {
    if (!this.tutorialPaused) return;
    this.tutorialPaused = false;
    const el = this.ensureTutorialOverlay();
    el.classList.remove("paused");
    el.classList.add("hint");
    // поменять кнопку на "ПОНЯТНО" которая скипает тутор
    const btn = document.getElementById("tut-gotit") as HTMLButtonElement | null;
    if (btn) {
      btn.textContent = "ПОНЯТНО";
      // снять старых слушателей клонированием
      const clone = btn.cloneNode(true) as HTMLButtonElement;
      btn.parentNode?.replaceChild(clone, btn);
      clone.addEventListener("pointerdown", (e) => { e.preventDefault(); this.completeTutorial("manual"); });
      clone.id = "tut-gotit";
    }
    // обновить подсказку в хинте
    const hint = el.querySelector(".tut-hint") as HTMLElement | null;
    if (hint) hint.innerHTML = "Зацепись за шкив, качнись и отпусти в нужный момент!";
  }

  private hideTutorial(): void {
    if (this.tutorialOverlay) {
      this.tutorialOverlay.style.display = "none";
      this.tutorialOverlay.classList.remove("paused", "hint");
    }
    this.tutorialShownThisRun = false;
    this.tutorialPaused = false;
  }

  private updateTutorialOnHold(): void {
    if (!this.tutorialShownThisRun || !this.tutorialOverlay) return;
    if (this.tutorialStage !== "hold") return;
    this.tutorialStage = "release";
    const arrow = document.getElementById("tut-arrow");
    if (arrow) {
      arrow.textContent = "⬆ ОТПУСТИ! ⬆";
      arrow.style.color = "#7bed9f";
      arrow.style.textShadow = "0 2px 0 #000, 0 0 8px rgba(123,237,159,0.9)";
    }
    const box = this.tutorialOverlay.querySelector(".tut-box") as HTMLElement | null;
    if (box) {
      box.style.borderColor = "#7bed9f";
      box.style.boxShadow = "inset 3px 3px 0 rgba(255,255,255,0.08), inset -3px -3px 0 rgba(0,0,0,0.35), 0 0 0 3px #111, 0 0 18px rgba(123,237,159,0.35)";
      // highlight release line
      const lines = box.querySelectorAll(".tut-line");
      if (lines[1]) (lines[1] as HTMLElement).style.transform = "scale(1.04)";
    }
  }

  private completeTutorial(reason: "release" | "manual" | "timeout" = "release"): void {
    if ((this.save.data as any).tutorialCompleted) {
      this.hideTutorial();
      return;
    }
    (this.save.data as any).tutorialCompleted = true;
    this.save.persist();
    this.hideTutorial();
    if (reason === "release") this.hud.showNotice("ОТЛИЧНО! ЛЕТИ ДАЛЬШЕ!");
    else if (reason === "manual") this.hud.showNotice("УДАЧИ В ШАХТЕ!");
  }

  private maybeShowTutorialOnRunStart(): void {
    if ((this.save.data as any).tutorialCompleted) {
      this.hideTutorial();
      return;
    }
    // показываем только в первом забеге (или пока не пройден)
    this.showTutorial();
  }

  private currentSkinFill(): string {
    const s = CONFIG.skins.list.find((x) => x.id === this.save.data.skin);
    return s ? s.fill : CONFIG.skins.list[0].fill;
  }

  private watchMagnetAd(): void {
    if (this.save.data.magnetCharges >= CONFIG.upgrades.magnetMaxCharges)
      return;
    this.ads.showRewarded(() => {
      this.save.data.magnetCharges = CONFIG.upgrades.magnetMaxCharges;
      this.save.persist();
      this.mainMenu.playSuccessJingle();
      this.refreshMenu();
    });
  }

  private skinAction(id: string): void {
    const d = this.save.data;
    const def = CONFIG.skins.list.find((x) => x.id === id);
    if (!def) return;
    if (!d.skinsOwned.includes(id)) {
      if (d.coins < def.cost) return;
      d.coins -= def.cost;
      d.skinsOwned.push(id);
      this.hud.showNotice("НОВЫЙ СКИН!");
    }
    d.skin = id;
    this.save.persist();
    this.renderer.setSkin(this.currentSkinFill());
    this.refreshMenu();
  }

  private hatEquip(id: string | null): void {
    guard("hatEquip", () => {
      if (id !== null) {
        if (!this.hatManager.getHat(id)) {
          throw new NotFoundError(`hatEquip: шляпа ${id} не найдена`, "Шляпа не найдена");
        }
        if (!this.hatManager.isOwned(id)) {
          throw new ValidationError(`hatEquip: шляпа ${id} не разблокирована`, "Шляпа не разблокирована");
        }
      }
      this.hatManager.equip(id);
      this.renderer.setHat(this.save.data.hat);
      this.hud.showNotice(id ? `ШЛЯПА: ${this.hatManager.getHat(id)?.title ?? id}` : "ШЛЯПА СНЯТА");
      this.refreshMenu();
    });
  }

  private hatRemove(): void {
    // Кнопка "Снять шляпу" — снимает текущую шляпу (персонаж без шляпы), мгновенное сохранение
    this.hatManager.unequip();
    this.renderer.setHat(null);
    this.hud.showNotice("ШЛЯПА СНЯТА");
    this.refreshMenu();
  }

  private toggleHatRandom(): void {
    const cur = (this.save.data as any).hatRandomEnabled as boolean;
    (this.save.data as any).hatRandomEnabled = !cur;
    this.save.persist();
    this.refreshMenu();
    this.hud.showNotice(!cur ? "🎲 РАНДОМ ВКЛ" : "🎲 РАНДОМ ВЫКЛ");
  }

  private applyRandomHatIfEnabled(): void {
    if (!(this.save.data as any).hatRandomEnabled) return;
    const owned = this.save.data.hatsOwned;
    if (!owned || owned.length === 0) return;
    // случайная из разблокированных
    const pick = owned[Math.floor(Math.random() * owned.length)];
    // экипируем без лишнего refresh (событие само обновит UI)
    this.hatManager.equip(pick);
    this.renderer.setHat(pick);
  }

  private openStandardCaseCoins(): void {
    // Фаза 1: блок + списание, закрываем магазин до спина
    this.mainMenu.setCaseShopBlocked(true);
    if (!this.caseOpener.tryPayStandardWithCoins()) {
      this.hud.showNotice("НЕ ХВАТАЕТ МОНЕТ!");
      this.mainMenu.setCaseShopBlocked(false);
      return;
    }
    this.mainMenu.closeCaseShop();
    const res = this.caseOpener.openStandardPaid();
    void this.showCaseResult(res);
  }

  private openStandardCaseAd(): void {
    this.mainMenu.setCaseShopBlocked(true);
    // Фаза 1: показываем рекламу как оплату
    this.ads.showRewarded(() => {
      // Фаза 1 → 2: закрываем магазин до генерации и спина
      this.mainMenu.closeCaseShop();
      const res = this.caseOpener.openStandardPaid();
      void this.showCaseResult(res);
    });
  }

  private watchEliteAd(): void {
    this.mainMenu.setCaseShopBlocked(true);
    this.caseOpener.elite.watchOne((ready) => {
      this.mainMenu.setCaseShopBlocked(false);
      this.hud.showNotice(ready ? "ЭЛИТНЫЙ КЕЙС ГОТОВ!" : `ПРОГРЕСС ${this.save.data.eliteAdsWatched}/${(CONFIG as any).cases.eliteAdsRequired}`);
      this.refreshMenu();
      if (ready) this.mainMenu.playSuccessJingle();
    });
  }

  private openEliteCase(): void {
    this.mainMenu.setCaseShopBlocked(true);
    if (!this.caseOpener.elite.isReady) {
      this.hud.showNotice("НУЖНО 3 РЕКЛАМЫ!");
      this.mainMenu.setCaseShopBlocked(false);
      return;
    }
    this.mainMenu.closeCaseShop();
    const res = this.caseOpener.openElite();
    if (!res) {
      this.mainMenu.setCaseShopBlocked(false);
      return;
    }
    this.notifyTaskCompletions(this.quests.reportEliteOpen());
    void this.showCaseResult(res);
  }

  private openFreeChest(): void {
    if ((this.save.data as any).freeChestClaimed) {
      this.hud.showNotice("ПОДАРОК УЖЕ ПОЛУЧЕН!");
      return;
    }
    this.mainMenu.setCaseShopBlocked(true);
    // сразу помечаем как полученный чтобы стрелка исчезла
    (this.save.data as any).freeChestClaimed = true;
    this.save.persist();
    this.refreshMenu();
    this.mainMenu.closeCaseShop();
    const res = this.caseOpener.openStandardPaid();
    void this.showCaseResult(res);
    this.hud.showNotice("🎁 БЕСПЛАТНЫЙ КЕЙС ОТКРЫТ!");
  }

  private onWardrobeOpen(): void {
    if ((this.save.data as any).wardrobeGiftSeen) return;
    (this.save.data as any).wardrobeGiftSeen = true;
    this.save.persist();
    this.refreshMenu();
  }

  private async showCaseResult(res: { reward: { type: "hat" | "coins"; rarity: string; title: string; icon: string; hat?: {id:string,title:string,rarity:string}; amount?: number }, hat?: {id:string,title:string,rarity:string}, isDuplicate: boolean, compensation: number, caseType?: string }): Promise<void> {
    const reward = (res as any).reward ?? (res.hat ? { type: "hat", title: res.hat.title, rarity: res.hat.rarity, icon: "", hat: res.hat } : null);
    const isCoins = reward?.type === "coins";
    // Фаза 2: крутим рулетку (4.5с, CSS transition на композиторе)
    await this.mainMenu.spinRoulette(res as any);
    // Фаза 2 → 3: пауза 0.4с для эффекта остановки
    await new Promise<void>((r) => window.setTimeout(r, 400));
    // Фаза 3: показываем popup ТОЛЬКО сейчас
    this.mainMenu.showRewardPopup(res as any, () => {
      if (!res.isDuplicate && !isCoins) {
        const hatId = reward?.hat?.id ?? (res as any).hat?.id;
        if (hatId) {
          this.hatManager.equip(hatId);
          this.renderer.setHat(hatId);
        }
      }
    }, () => {
      this.mainMenu.setCaseShopBlocked(false);
      this.refreshMenu();
    });
    if (res.isDuplicate) this.hud.showNotice(`ДУБЛИКАТ +${res.compensation} ◉`);
    else if (isCoins) this.hud.showNotice(`ВЫПАЛО: ${reward.title} +${reward.amount} ◉`);
    else this.hud.showNotice(`ВЫПАЛО: ${reward?.title ?? (res as any).hat?.title}`);
  }

  private refreshMenu(): void {
    // перед рендером меню проверить эксклюзив (на случай загрузки старого сейва с уже выполненными квестами)
    this.quests.tryGrantCosmicReward();
    this.hatManager.tryGrantWeeklyExclusive();
    const lists = this.quests.list();
    this.mainMenu.refresh({
      coins: this.save.data.coins,
      bestM: this.save.data.bestM,
      magnetCharges: this.save.data.magnetCharges,
      skin: this.save.data.skin,
      skinsOwned: this.save.data.skinsOwned,
      hat: this.save.data.hat,
      hatsOwned: this.save.data.hatsOwned,
      hatRandomEnabled: (this.save.data as any).hatRandomEnabled ?? false,
      eliteAdsWatched: this.save.data.eliteAdsWatched,
      streak: this.save.data.streak,
      dailyDay: this.quests.currentDay(),
      freeChestClaimed: (this.save.data as any).freeChestClaimed ?? false,
      wardrobeGiftSeen: (this.save.data as any).wardrobeGiftSeen ?? false,
      daily: lists.daily.map((q) => ({
        text: q.def.text,
        prog: q.prog,
        target: q.def.target,
        claimed: q.claimed,
        locked: q.locked,
        reward: q.def.reward,
      })),
      weekly: lists.weekly.map((q) => ({
        text: q.def.text,
        prog: q.prog,
        target: q.def.target,
        claimed: q.claimed,
        locked: q.locked,
        reward: q.def.reward,
      })),
    });
  }

  private updateDevResetVisibility(): void {}

  private enterMenu(): void {
    this.state = "menu";
    this.yandex.gameplayStop();
    this.hideTutorial();
    this.player.respawn(this.level.spawn.x, this.level.spawn.y);
    this.hookSystem.reset();
    this.tunnelDarkZone.reset();
    this.renderer.effects.clear();
    this.renderer.resetFxState();
    this.firewall.reset(this.level.spawn.x);
    this.camera.snapTo(this.player);
    this.hud.setVisible(false);
    this.hud.setMagnetActive(false);
    this.deathScreen.hide();
    this.accumulator = 0;
    this.timeScale = 1;
    const reward = this.save.claimDailyReward();
    if (reward !== null) {
      this.hud.showNotice(
        `ЕЖЕДНЕВНАЯ НАГРАДА +${reward}◉ · СТРИК ${this.save.data.streak}`
      );
    }
    this.quests.ensure();
    this.checkWeeklyExclusiveReward();
    this.refreshMenu();
    this.mainMenu.show();
    this.sound.startMenuMusic();
  }

  private startRun(): void {
    this.mainMenu.hide();
    this.sound.startGameMusic();
    Logger.info("Run started");
    this.resetRun();
  }

  private claimQuest(kind: "daily" | "weekly", i: number): void {
    guard("claimQuest", () => {
      const list = this.quests.list()[kind];
      if (!Number.isInteger(i) || i < 0 || i >= list.length) {
        throw new NotFoundError(`claimQuest: ${kind}[${i}] отсутствует`, "Задание не найдено");
      }
      const def = this.quests.claim(kind, i);
      if (!def) return;
      this.save.data.coins += def.reward;
      if (kind === "daily") {
        const daily = this.quests.list().daily;
        if (daily.every((q) => q.claimed)) this.quests.noteAllDailyClaimed();
      }
      this.save.persist();
      this.hud.showNotice(`+${def.reward}◉ ЗА ЗАДАНИЕ`);
      this.checkWeeklyExclusiveReward();
      this.refreshMenu();
    });
  }

  private notifyTaskCompletions(completions: TaskDef[]): void {
    for (const def of completions) {
      if (this.toastedQuests.has(def.id)) continue;
      this.toastedQuests.add(def.id);
      this.hud.showQuestToast(def.text);
    }
    // после любого прогресса — проверить эксклюзив 7/7
    if (completions.length > 0) this.checkWeeklyExclusiveReward();
  }

  private checkWeeklyExclusiveReward(): void {
    const res = this.quests.tryGrantCosmicReward();
    if (res.granted) {
      this.hud.showNotice("⭐ ЭКСКЛЮЗИВ: КОСМИЧЕСКАЯ КОРОНА ПОЛУЧЕНА!");
      this.mainMenu.playSuccessJingle();
      this.refreshMenu();
      return;
    }
    // fallback — если все claimed (на случай если prog уже был done до 0.21.0)
    if (this.hatManager.tryGrantWeeklyExclusive()) {
      this.hud.showNotice("⭐ ЭКСКЛЮЗИВ: КОСМИЧЕСКАЯ КОРОНА ПОЛУЧЕНА!");
      this.mainMenu.playSuccessJingle();
      this.refreshMenu();
    }
  }

  start(): void {
    if (this.running) return;
    const view = this.renderer.resize();
    this.camera.setViewport(view.viewW, view.viewH);
    this.debug.setVisible(this.debugVisible);
    this.enterMenu();

    // Yandex SDK — асинхронно, не блокирует запуск (фолбэк на мок если offline)
    void this.yandex.init().then(() => {
      // после инициализации — обновить меню (синк облака мог подтянуть bestM/coins)
      try {
        this.refreshMenu();
      } catch {}
    });

    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.rafId);
  }

  private metersAt(x: number): number {
    return Math.max(
      0,
      Math.round((x - this.level.spawn.x) / CONFIG.gameplay.pxPerMeter)
    );
  }

  private debugTeleport(meters: number): void {
    if (this.state !== "run") {
      this.hud.showNotice("ТЕЛЕПОРТ ТОЛЬКО В ЗАБЕГЕ (F3)");
      return;
    }
    const dx = meters * CONFIG.gameplay.pxPerMeter;
    this.player.pos.x += dx;
    // Немного вверх чтобы не застрять в платформе после телепорта
    this.player.pos.y = Math.min(this.player.pos.y, this.level.spawn.y - 20);
    this.player.vel.x = Math.max(this.player.vel.x, CONFIG.motion.spawnVelocityX);
    // Сбрасываем зацеп чтобы не висеть на старой веревке
    if (this.player.attached) {
      this.player.onDetach();
      this.hookSystem.reset();
    }
    this.maxX = Math.max(this.maxX, this.player.pos.x);
    this.endless.ensureAhead(this.maxX);
    this.camera.setLevelWidth(this.level.width);
    this.camera.snapTo(this.player);
    this.hud.showNotice(`ТЕЛЕПОРТ +${meters}м → ${this.metersAt(this.maxX)}м`);
  }

  private resetRun(): void {
    // if previous run died revivable with magnet but player pressed retry without revive, consume now
    if (this.state === "dead" && this.runMagnet && this.canRevive) {
      const distPrev = this.metersAt(this.maxX);
      const minPrev = CONFIG.revive.minMeters;
      if (distPrev >= minPrev) {
        this.save.data.magnetCharges = Math.max(0, this.save.data.magnetCharges - 1);
        this.save.persist();
        this.notifyTaskCompletions(this.quests.reportMagnetUse());
      }
    }
    // Randomizer: перед каждым новым забегом случайно экипируем одну из разблокированных
    this.applyRandomHatIfEnabled();
    this.endless.reset();
    this.camera.setLevelWidth(this.level.width);
    this.state = "run";
    this.sound.startGameMusic();
    this.yandex.gameplayStart();
    this.canRevive = true;
    this.reviveGrace = 0;
    this.deathAnchorX = null;
    this.deathAnchorY = null;
    this.restartLock = CONFIG.juice.restartLockTime;
    this.hasHooked = false;
    this.markerIdx = 0;
    this.maxX = this.level.spawn.x;
    this.coins = 0;
    this.runRings = 0;
    this.runHooks = 0;
    this.runBoosts = 0;
    this.runMaxFlips = 0;
    this.runMaxAttachSec = 0;
    this.runMagnet = this.save.data.magnetCharges > 0;
    this.hud.setMagnetActive(this.runMagnet);
    this.angleAccum = 0;
    this.prevAngle = null;
    this.curFlips = 0;
    this.attachTime = 0;
    this.hangReported = false;
    this.prevRail = false;
    this.toastedQuests.clear();
    this.quests.beginRun();
    for (const a of this.level.anchors) a.dead = false;
    for (const c of this.level.coins) c.taken = false;
    for (const r of this.level.rings) {
      r.used = false;
      r.flash = 0;
    }
    this.hookSystem.reset();
    this.tunnelDarkZone.reset();
    this.renderer.effects.clear();
    this.renderer.resetFxState();
    this.player.respawn(this.level.spawn.x, this.level.spawn.y);
    this.player.vel.x = CONFIG.motion.spawnVelocityX;
    this.safeX = this.level.spawn.x;
    this.safeY = this.level.spawn.y;
    this.checkpointHistory.length = 0;
    this.checkpoint = null;
    this.firewall.reset(this.level.spawn.x);
    this.camera.snapTo(this.player);
    this.hud.setDistance(0);
    this.hud.setBest(this.save.data.bestM);
    this.hud.setCoins(0);
    this.hud.setVisible(true);
    this.debug.setVisible(this.debugVisible);
    this.hud.showQuestsIntro(
      this.quests
        .list()
        .daily.filter((q) => !q.claimed)
        .map((q) => ({
          text: q.def.text,
          prog: q.prog,
          target: q.def.target,
        }))
    );
    this.deathScreen.hide();
    this.mainMenu.hide();
    this.accumulator = 0;
    this.updateDevResetVisibility();
    this.maybeShowTutorialOnRunStart();
  }

  private requestRestart(): void {
    if (this.state !== "run" || this.restartLock > 0) return;
    this.hideTutorial();
    this.updateDevResetVisibility();
    this.player.attached = false;
    this.player.anchor = null;
    this.renderer.onDeathFx(this.player.pos.x, this.player.pos.y);
    this.finishRun("restart");
  }

  private die(cause: Exclude<Cause, "restart">): void {
    if (this.reviveGrace > 0) return;
    this.hideTutorial();
    // keep dev reset hidden during dead to avoid misclick, will show again on menu
    this.updateDevResetVisibility();
    // remember anchor where rope was at death for "перед веревкой" spawn
    if (this.player.attached && this.player.anchor) {
      this.deathAnchorX = this.player.anchor.x;
      this.deathAnchorY = this.player.anchor.y;
    } else {
      this.deathAnchorX = null;
      this.deathAnchorY = null;
    }
    this.state = "dead";
    this.player.attached = false;
    this.player.anchor = null;
    this.accumulator = 0;
    this.deathX = this.player.pos.x;
    this.deathY = this.player.pos.y;
    this.renderer.onDeathFx(this.player.pos.x, this.player.pos.y);
    this.sound.playDeath();
    this.sound.stopMusic();
    this.finishRun(cause);
  }

  private tryRevive(): void {
    if (!this.canRevive) return;
    this.deathScreen.markReviveConsumed();
    this.ads.showRewarded(() => {
      this.showReviveCountdown(() => this.doRevive());
    });
  }

  private restoreAnchorsAround(reviveX: number): void {
    const cfg = (CONFIG as any).revive;
    const left = cfg?.anchorRestoreLeft ?? 650;
    const right = cfg?.anchorRestoreRight ?? 260;
    const maxCount = cfg?.anchorRestoreCount ?? 4;
    const burnMargin = CONFIG.firewall.burnMargin;
    const candidates: typeof this.level.anchors = [];
    for (const a of this.level.anchors) {
      if (!a.dead) continue;
      if (a.x < reviveX - left || a.x > reviveX + right) continue;
      candidates.push(a);
    }
    if (candidates.length === 0) return;
    // Приоритет — несколько слева, как просил владелец, + один вперёд чтобы не застрять
    const leftCands = candidates
      .filter((a) => a.x <= reviveX)
      .sort((a, b) => Math.abs(a.x - reviveX) - Math.abs(b.x - reviveX));
    const rightCands = candidates
      .filter((a) => a.x > reviveX)
      .sort((a, b) => Math.abs(a.x - reviveX) - Math.abs(b.x - reviveX));
    const toRestore: typeof candidates = [];
    // 3 слева + 1 справа (или сколько есть) — покрывает запрос «несколько влево»
    const leftTake = Math.min(3, leftCands.length, maxCount - 1);
    for (let i = 0; i < leftTake; i++) toRestore.push(leftCands[i]);
    const rightTake = Math.min(rightCands.length, maxCount - toRestore.length);
    for (let i = 0; i < rightTake; i++) toRestore.push(rightCands[i]);
    // добираем ближайшими если осталось место
    if (toRestore.length < maxCount) {
      const remaining = candidates
        .filter((a) => !toRestore.includes(a))
        .sort((a, b) => Math.abs(a.x - reviveX) - Math.abs(b.x - reviveX));
      for (const a of remaining) {
        if (toRestore.length >= maxCount) break;
        toRestore.push(a);
      }
    }
    for (const a of toRestore) {
      a.dead = false;
      try {
        this.renderer.effects.pulseAnchor(a as any);
      } catch {}
    }
    if (toRestore.length > 0) {
      const minX = Math.min(...toRestore.map((a) => a.x));
      const neededFireX = minX - burnMargin - 24;
      const minFx = this.level.spawn.x - 120;
      const clamped = Math.max(minFx, neededFireX);
      if (this.firewall.x > clamped) this.firewall.x = clamped;
    }
  }

  private showReviveCountdown(cb: () => void): void {
    // prepare hanging cube immediately so it's visible behind countdown
    this.renderer.resetFxState();
    this.renderer.effects.clear();
    this.deathScreen.hide();
    // checkpoint — строго безопасная точка за секунду до гибели
    let hangX: number | null = null;
    let hangY: number | null = null;
    let hangAnchor: { x: number; y: number } | null = null;
    let hangAttached = false;
    if (this.checkpoint) {
      hangX = this.checkpoint.x;
      hangY = this.checkpoint.y;
      hangAnchor = this.checkpoint.anchor;
      hangAttached = this.checkpoint.attached;
    } else {
      let anchor: { x: number; y: number } | null = null;
      if (this.deathAnchorX !== null && this.deathAnchorY !== null) {
        anchor = { x: this.deathAnchorX, y: this.deathAnchorY };
      } else {
        let best: any = null;
        let bestDist = 1e9;
        for (const a of this.level.anchors) {
          if ((a as any).dead) continue;
          const d = Math.hypot(a.x - this.deathX, a.y - this.deathY);
          if (d < bestDist && a.x > this.deathX - 120 && a.x < this.deathX + 200) {
            bestDist = d;
            best = a;
          }
        }
        if (best) anchor = { x: best.x, y: best.y };
      }
      if (anchor) {
        hangX = anchor.x - 38;
        hangY = anchor.y - 14;
        hangAnchor = anchor;
        hangAttached = true;
      } else {
        hangX = this.safeX && this.safeX > this.level.spawn.x ? this.safeX : this.deathX;
        hangY = this.safeY && isFinite(this.safeY) ? this.safeY : this.deathY;
        hangAnchor = null;
        hangAttached = false;
      }
    }
    if (hangX !== null) this.restoreAnchorsAround(hangX);
    // ensure not below anchor
    if (hangAnchor && hangY !== null && hangY > hangAnchor.y) {
      hangY = hangAnchor.y - 14;
    }
    if (hangAnchor && hangAttached && hangX !== null && hangY !== null) {
      this.player.pos.x = hangX;
      this.player.pos.y = hangY;
      this.player.vel.x = 0;
      this.player.vel.y = 0;
      (this.player as any).angularVelocity = 0;
      this.player.attached = true;
      this.player.anchor = { x: hangAnchor.x, y: hangAnchor.y };
      (this.player as any).ropeLength = Math.hypot(hangX - hangAnchor.x, hangY - hangAnchor.y);
      this.player.grounded = false;
      (this.player as any).ledgeNudging = false;
      (this.player as any).isInTunnel = false;
      this.hookSystem.reset();
      this.tunnelDarkZone.reset();
      this.state = "dead";
      this.accumulator = 0;
      this.timeScale = 0;
      this.hud.setVisible(false);
      this.camera.snapTo(this.player);
    } else if (hangX !== null && hangY !== null) {
      const cy = Math.min(hangY, this.level.groundY - this.player.halfH - 28);
      this.player.pos.x = hangX;
      this.player.pos.y = isFinite(cy) ? cy : hangY;
      this.player.vel.x = 0;
      this.player.vel.y = 0;
      (this.player as any).angularVelocity = 0;
      this.player.attached = false;
      this.player.anchor = null;
      this.player.grounded = false;
      (this.player as any).ledgeNudging = false;
      (this.player as any).isInTunnel = false;
      this.hookSystem.reset();
      this.tunnelDarkZone.reset();
      this.state = "dead";
      this.accumulator = 0;
      this.timeScale = 0;
      this.hud.setVisible(false);
      this.camera.snapTo(this.player);
    }

    const overlay = document.createElement("div");
    overlay.id = "revive-countdown";
    overlay.style.display = "flex";
    const num = document.createElement("div");
    num.id = "revive-countdown-num";
    overlay.appendChild(num);
    document.body.appendChild(overlay);
    let count = 3;
    const tick = () => {
      if (count > 0) {
        num.textContent = String(count);
        num.style.animation = "none";
        void num.offsetWidth;
        num.style.animation = "countdown-pop 0.68s ease-out";
        count--;
        window.setTimeout(tick, 700);
      } else {
        overlay.remove();
        cb();
      }
    };
    tick();
  }

  private doRevive(): void {
    this.canRevive = false;
    Logger.info("Revive used (rewarded ad)");
    this.reviveGrace = CONFIG.revive.invulnSec;
    this.deathScreen.hide();
    // must reset renderer death fx — otherwise cube stays invisible (hidePlayer)
    this.renderer.resetFxState();
    this.renderer.effects.clear();
    // spawn strictly to checkpoint (1 sec before death), not bottom
    let reviveX: number;
    let reviveY: number;
    if (this.checkpoint) {
      reviveX = this.checkpoint.x;
      reviveY = this.checkpoint.y;
      if (this.checkpoint.anchor && reviveY > this.checkpoint.anchor.y) {
        reviveY = this.checkpoint.anchor.y - 12;
      }
    } else if (this.deathAnchorX !== null && this.deathAnchorY !== null) {
      reviveX = this.deathAnchorX - 72;
      reviveY = this.deathAnchorY - 10;
    } else if (this.safeX && this.safeX > this.level.spawn.x) {
      reviveX = this.safeX;
      reviveY = this.safeY;
    } else {
      reviveX = this.deathX - 64;
      reviveY = this.deathY - 18;
    }
    const push = CONFIG.revive.pushBack;
    const minFx = this.level.spawn.x - 120;
    this.firewall.x = Math.min(this.firewall.x, Math.max(minFx, reviveX - push));
    this.restoreAnchorsAround(reviveX);
    const clampedY = Math.min(reviveY, this.level.groundY - this.player.halfH - 28);
    this.player.pos.x = reviveX;
    this.player.pos.y = isFinite(clampedY) ? clampedY : reviveY;
    // летит как в начале — с начальной скоростью вперед
    this.player.vel.x = CONFIG.motion.spawnVelocityX;
    this.player.vel.y = 0;
    (this.player as any).angularVelocity = 0;
    this.player.attached = false;
    this.player.anchor = null;
    this.player.grounded = false;
    (this.player as any).ledgeNudging = false;
    (this.player as any).isInTunnel = false;
    this.hookSystem.reset();
    this.tunnelDarkZone.reset();
    this.state = "run";
    this.sound.startGameMusic();
    this.yandex.gameplayStart();
    this.accumulator = 0;
    this.timeScale = 1;
    this.hud.setVisible(true);
    this.hud.setMagnetActive(this.runMagnet);
    if (this.debugVisible) this.debug.setVisible(true);
    this.camera.snapTo(this.player);
    this.hud.showNotice("ВОЗРОЖДЕНИЕ!");
    this.sound.playUiSuccess();
    this.endless.ensureAhead(this.maxX);
    this.camera.setLevelWidth(this.level.width);
  }

  private finishRun(cause: Cause): void {
    this.state = "dead";
    this.hud.setVisible(false);
    this.hud.setMagnetActive(false);
    if (this.debugVisible) this.debug.setVisible(false);
    const dist = this.metersAt(this.maxX);
    Logger.info(`Run finished: cause=${cause}, distance=${dist}m`);
    const bestRef = this.save.data;
    const isNewBest = dist > bestRef.bestM;
    let nearMiss: number | null = null;
    if (isNewBest) {
      bestRef.bestM = dist;
    } else if (
      bestRef.bestM - dist > 0 &&
      bestRef.bestM - dist <= CONFIG.gameplay.nearMissWindow
    ) {
      nearMiss = bestRef.bestM - dist;
    }

    bestRef.coins += this.coins;
    const minM = CONFIG.revive.minMeters;
    const canReviveNow = this.canRevive && dist >= minM;
    if (this.runMagnet && !canReviveNow) {
      bestRef.magnetCharges = Math.max(0, bestRef.magnetCharges - 1);
      this.notifyTaskCompletions(this.quests.reportMagnetUse());
    }
    this.notifyTaskCompletions(
      cause === "fall"
        ? this.quests.reportFallDeath(false)
        : this.quests.reportFallDeath(true)
    );
    this.notifyTaskCompletions(
      this.quests.reportRunEnd({
        cause,
        coins: this.coins,
        meters: this.metersAt(this.maxX),
        rings: this.runRings,
        hooks: this.runHooks,
        boosts: this.runBoosts,
        magnetUsed: this.runMagnet,
        maxFlips: this.runMaxFlips,
        maxAttachSec: this.runMaxAttachSec,
      })
    );
    this.save.persist();
    this.yandex.syncSaveToCloud();
    // лидерборд Яндекса — лучший результат
    try {
      this.yandex.setLeaderboardScore(bestRef.bestM);
    } catch {}
    this.yandex.gameplayStop();

    this.deathScreen.show(dist, bestRef.bestM, this.coins, nearMiss, isNewBest, canReviveNow);
    // Реклама после каждой 5 попытки
    const sc: any = this.save.data as any;
    sc.runCount = (sc.runCount ?? 0) + 1;
    this.save.persist();
    this.yandex.syncSaveToCloud();
    if (sc.runCount % 5 === 0) {
      window.setTimeout(() => this.ads.showInterstitial(), 450);
    }
  }

  private onResize = (): void => {
    const view = this.renderer.resize();
    this.camera.setViewport(view.viewW, view.viewH);
  };

  private frame = (now: number): void => {
    if (!this.running) return;

    let dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (dt > 0.25) dt = 0.25;
    this.frameDt = dt;
    this.fps += (1 / Math.max(dt, 1e-4) - this.fps) * 0.05;
    this.frameMs += (dt * 1000 - this.frameMs) * 0.05;
    this.elapsed += dt;

    if (this.restartLock > 0) this.restartLock -= dt;
    if (this.reviveGrace > 0) this.reviveGrace = Math.max(0, this.reviveGrace - dt);

    // debug hotkeys убраны для релиза (F3/F9/F6/F7/F8 отключены)
    void this.debugTeleport;
    // R/Space в меню отключены — старт только через ИГРАТЬ (по просьбе)
    if (this.state === "dead") {
      this.deathScreen.update(dt);
      if (this.input.wasPressed("KeyR") || this.input.wasPressed("Space")) {
        this.resetRun();
      }
    }

    if (this.state === "run") {
      if (this.input.wasPressed("KeyR")) {
        this.requestRestart();
      } else if (this.tutorialPaused) {
        // пауза на первом забеге — кадр остановлен, игрок читает тутор
        // UX: закрыть туториал можно клавишей Space или Escape, не только кнопкой
        if (this.input.wasPressed("Space") || this.input.wasPressed("Escape")) {
          this.resumeTutorialPause();
        }
        this.accumulator = 0;
        this.physSteps = 0;
        this.timeScale = 0;
        // не тикаем физику/огонь/монеты пока пауза
      } else {
        let targetScale = 1;
        const ceiling = this.camera.y - this.camera.viewH / 2;
        if (this.player.pos.y < ceiling && this.player.vel.y > -50) {
          targetScale = CONFIG.ceiling.timeScale;
        }
        this.timeScale +=
          (targetScale - this.timeScale) * (1 - Math.exp(-8 * dt));
        this.accumulator += dt * this.timeScale;
        let steps = 0;
        while (
          this.accumulator >= CONFIG.physics.timestep &&
          steps < CONFIG.physics.maxStepsPerFrame
        ) {
          this.fixedUpdate(CONFIG.physics.timestep);
          this.accumulator -= CONFIG.physics.timestep;
          steps++;
        }
        if (steps >= CONFIG.physics.maxStepsPerFrame) this.accumulator = 0;
        this.physSteps = steps;
        this.sound.updateFireHum(this.player.pos.x - this.firewall.x);

        if (this.player.lastImpact) {
          this.renderer.onPlayerImpact(this.player.lastImpact);
          this.player.lastImpact = null;
        }

        const p = this.player;
        if (p.pos.y > this.level.deathY) {
          this.die("fall");
        } else if (p.pos.x - p.halfW <= this.firewall.x) {
          this.die("fire");
        } else if (p.grounded && p.groundKind === "ground") {
          this.die("ground");
        } else if (this.hazardHit(p)) {
          this.hud.setDistance(this.metersAt(this.maxX));
        } else {
          this.collectCoins(p);
          for (const ring of this.level.rings) {
            if (ring.flash > 0) {
              ring.flash = Math.max(0, ring.flash - dt * 2.5);
            }
          }
          this.hud.setDistance(this.metersAt(this.maxX));
        }
      }
    }
    if (this.state !== "run") this.sound.updateFireHum(1e9);
    this.input.endFrame();

    this.renderer.effects.update(dt, this.player, this.save.data.hat);
    this.renderer.effects.updateAmbient(
      dt,
      this.player,
      this.camera.x,
      this.camera.y,
      this.camera.viewW,
      this.camera.viewH,
      this.level
    );

    const p = this.player;
    const bestX =
      this.save.data.bestM > 0
        ? this.level.spawn.x + this.save.data.bestM * CONFIG.gameplay.pxPerMeter
        : null;
    this.renderer.render(
      this.level,
      p,
      this.camera,
      this.tensionSystem.current,
      this.frameDt,
      this.debugVisible,
      this.firewall,
      this.elapsed,
      bestX,
      this.tunnelDarkZone
    );

    if (this.debugVisible) {
      let angularVel = 0;
      if (p.attached && p.anchor) {
        const dx = p.pos.x - p.anchor.x;
        const dy = p.pos.y - p.anchor.y;
        const dist = Math.max(1e-6, Math.hypot(dx, dy));
        const nx = dx / dist;
        const ny = dy / dist;
        const vr = p.vel.x * nx + p.vel.y * ny;
        angularVel =
          Math.hypot(p.vel.x - vr * nx, p.vel.y - vr * ny) / dist;
      }

      const speed = Math.hypot(p.vel.x, p.vel.y);
      const fx = speed > 20 ? p.vel.x / speed : 1;
      const fy = speed > 20 ? p.vel.y / speed : 0;
      let nextAnchorDist: number | null = null;
      for (const a of this.level.anchors) {
        const ax = a.x - p.pos.x;
        const ay = a.y - p.pos.y;
        if (ax * fx + ay * fy <= 0) continue;
        const d = Math.hypot(ax, ay);
        if (nextAnchorDist === null || d < nextAnchorDist)
          nextAnchorDist = d;
      }

      this.debug.update({
        fps: this.fps,
        frameMs: this.frameMs,
        physSteps: this.physSteps,
        pos: p.pos,
        vel: p.vel,
        speed,
        grounded: p.grounded,
        hookHeld: this.input.hookHeld(),
        hookCd: this.hookSystem.cooldownLeft(),
        state: this.state === "dead" ? "DEAD" : p.attached ? "ATTACHED" : "AIRBORNE",
        ropeLen: p.ropeLength,
        anchorDist:
          p.attached && p.anchor
            ? Math.hypot(p.pos.x - p.anchor.x, p.pos.y - p.anchor.y)
            : 0,
        tensionCur: this.tensionSystem.current,
        tensionTarget: this.tensionSystem.target,
        swingAngle: this.swingAngleDeg(),
        angularVel,
        nextAnchorDist,
        sideStuckTime: (p as any).sideStuckDebug?.time ?? 0,
        sidePullActive: (p as any).sideStuckDebug?.active ?? false,
        camX: this.camera.x,
        camY: this.camera.y,
        scale: this.renderer.getScale(),
        fwX: this.firewall.x,
        fwGap: this.maxX - this.firewall.x,
        fwActive: this.firewall.active,
      });
    }

    this.rafId = requestAnimationFrame(this.frame);
  };

  private swingAngleDeg(): number {
    const p = this.player;
    if (!p.attached || !p.anchor) return 0;
    const dx = p.pos.x - p.anchor.x;
    const dy = p.pos.y - p.anchor.y;
    return (Math.atan2(dx, -dy) * 180) / Math.PI;
  }

  private fixedUpdate(dt: number): void {
    // Tunnel Dark Zone: обновляем триггер до физики, чтобы gravityFactor был актуален
    this.tunnelDarkZone.update(dt, this.player, this.level);
    this.player.setDarkZoneActive(this.tunnelDarkZone.active);

    const wasAttached = this.player.attached;
    this.hookSystem.update(
      dt,
      this.input.hookHeld(),
      this.input.hookPressSeq(),
      this.player,
      this.level,
      this.player.pos.x - this.firewall.x
    );
    if (!wasAttached && this.player.attached && this.player.anchor) {
      const ax = this.player.anchor.x;
      const ay = this.player.anchor.y;
      this.renderer.effects.onHook(ax, ay);
      const levelAnchor = this.level.anchors.find(
        (a) => a.x === ax && a.y === ay
      );
      if (levelAnchor) this.renderer.effects.pulseAnchor(levelAnchor);
      this.sound.playHook();
      // tutorial: first hold done -> ask to release
      if (this.tutorialShownThisRun && this.tutorialStage === "hold") {
        this.updateTutorialOnHold();
      }
    }
    if (wasAttached && !this.player.attached) {
      this.sound.playRelease();
      this.quests.reportHang(this.attachTime);
      this.runMaxAttachSec = Math.max(this.runMaxAttachSec, this.attachTime);
      this.angleAccum = 0;
      this.prevAngle = null;
      this.curFlips = 0;
      this.attachTime = 0;
      this.hangReported = false;
      // tutorial: first release completes tutorial
      if (this.tutorialShownThisRun && this.tutorialStage === "release") {
        this.completeTutorial("release");
      }
    }
    if (this.player.attached && this.player.anchor) {
      this.runHooks++;
      const dx = this.player.pos.x - this.player.anchor.x;
      const dy = this.player.pos.y - this.player.anchor.y;
      const dist = Math.max(1e-6, Math.hypot(dx, dy));
      const ang = Math.atan2(dx, -dy);
      if (this.prevAngle !== null) {
        let dAng = ang - this.prevAngle;
        if (dAng > Math.PI) dAng -= Math.PI * 2;
        if (dAng < -Math.PI) dAng += Math.PI * 2;
        if (dist / this.player.ropeLength > 0.99) this.angleAccum += dAng;
        const flips = Math.floor(Math.abs(this.angleAccum) / (Math.PI * 2));
        if (flips > this.curFlips) {
          this.curFlips = flips;
          if (flips > this.runMaxFlips) this.runMaxFlips = flips;
          this.notifyTaskCompletions(this.quests.reportFlips(flips));
          // Flip boost: каждый полный оборот чуть ускоряет по инерции
          const boost = (CONFIG.rope as any).flipBoostSpeed ?? 70;
          const dxb = this.player.pos.x - (this.player.anchor!.x);
          const dyb = this.player.pos.y - (this.player.anchor!.y);
          const distb = Math.max(1e-6, Math.hypot(dxb, dyb));
          const nxb = dxb / distb;
          const nyb = dyb / distb;
          let txb = -nyb;
          let tyb = nxb;
          const vtb = this.player.vel.x * txb + this.player.vel.y * tyb;
          if (vtb < 0) {
            txb = -txb;
            tyb = -tyb;
          }
          this.player.vel.x += txb * boost;
          this.player.vel.y += tyb * boost;
        }
      }
      this.prevAngle = ang;
      this.attachTime += dt;
      const hangTarget = this.quests.hangTarget();
      if (
        !this.hangReported &&
        hangTarget !== null &&
        this.attachTime >= hangTarget
      ) {
        this.hangReported = true;
        this.notifyTaskCompletions(this.quests.reportHang(this.attachTime));
      }
    }
    if (this.player.railActive && !this.prevRail) {
      this.runBoosts++;
      this.sound.playRamp();
    }
    this.prevRail = this.player.railActive;
    if (this.player.attached) this.hasHooked = true;

    // Moving platforms: update x = base + sin(elapsed*speed+phase)*amp, carry player and coins
    for (const s of this.level.solids) {
      if ((s as any).movingBaseX !== undefined) {
        const baseX = (s as any).movingBaseX as number;
        const amp = (s as any).movingAmp as number;
        const phase = (s as any).movingPhase as number;
        const prevSX = s.x;
        s.x = baseX + Math.sin(this.elapsed * CONFIG.moving.speed + phase) * amp;
        const dx = s.x - prevSX;
        if (dx !== 0) {
          // Move coins that sit on this platform
          for (const c of this.level.coins) {
            if ((c as any).movingBaseX !== undefined) {
              const cBase = (c as any).movingBaseX as number;
              const cAmp = (c as any).movingAmp as number;
              const cPhase = (c as any).movingPhase as number;
              (c as any).x = cBase + Math.sin(this.elapsed * CONFIG.moving.speed + cPhase) * cAmp;
            }
          }
          // Carry player if grounded on this moving platform
          if (
            this.player.grounded &&
            Math.abs(this.player.pos.y + this.player.halfH - s.y) < 2.5 &&
            this.player.pos.x + this.player.halfW > Math.min(prevSX, s.x) &&
            this.player.pos.x - this.player.halfW < Math.max(prevSX, s.x) + s.w
          ) {
            this.player.pos.x += dx;
          }
        }
      }
    }

    const prevX = this.player.pos.x;
    const prevY = this.player.pos.y;
    this.player.update(dt, this.level);
    // Tunnel Dark Zone: гашение скорости после обновления игрока (clamp)
    this.tunnelDarkZone.applySpeedClamp(this.player, dt);
    // Cracked platforms: 0.5с после касания ломаются
    for (let i = this.level.solids.length - 1; i >= 0; i--) {
      const s = this.level.solids[i];
      if (s.kind !== "cracked") continue;
      const onTop =
        this.player.grounded &&
        (this.player.groundKind === "cracked" || this.player.groundKind === "platform") &&
        Math.abs(this.player.pos.y + this.player.halfH - s.y) < 2.5 &&
        this.player.pos.x + this.player.halfW > s.x &&
        this.player.pos.x - this.player.halfW < s.x + s.w;
      if (onTop && ((s as any).crackedTimer ?? 0) === 0) {
        (s as any).crackedTimer = 0.001;
      }
      if (((s as any).crackedTimer ?? 0) > 0) {
        (s as any).crackedTimer! += dt;
        if ((s as any).crackedTimer! > 0.12) (s as any).crackedBreaking = true;
        if ((s as any).crackedTimer! >= CONFIG.cracked.breakDelay) {
          this.level.solids.splice(i, 1);
          this.renderer.effects.onCoin(s.x + s.w / 2, s.y);
          this.sound.playCracked();
        }
      }
    }
    // Web zones: mild slow (whitelist velocity: web drag)
    for (const w of this.level.webs) {
      if (
        this.player.pos.x + this.player.halfW > w.x &&
        this.player.pos.x - this.player.halfW < w.x + w.w &&
        this.player.pos.y + this.player.halfH > w.y &&
        this.player.pos.y - this.player.halfH < w.y + w.h
      ) {
        const f = (CONFIG.web as any).slowFactor ?? 0.985;
        this.player.vel.x *= f;
        this.player.vel.y *= f;
      }
    }
    const ceiling = this.camera.y - this.camera.viewH / 2;
    if (this.player.pos.y < ceiling) {
      this.player.vel.y *= Math.exp(-CONFIG.ceiling.dragRate * dt);
      this.player.vel.y += CONFIG.ceiling.extraGravity * dt;
    }
    // Повторный clamp после ceiling чтобы гарантировать лимит в тёмной зоне
    if (this.tunnelDarkZone.active) this.tunnelDarkZone.applySpeedClamp(this.player, dt);
    this.checkRings(prevX, prevY);
    this.tensionSystem.update(dt, this.player);
    this.camera.update(dt, this.player);
    // checkpoint — last stable position ~1 sec before death
    const isStable = (this.player.grounded && this.player.groundKind !== "ground" && this.player.groundKind !== "cracked") || (this.player.attached && this.player.anchor);
    if (isStable) {
      const now = this.elapsed;
      const yOff = this.player.grounded ? 18 : 0;
      const entry = { x: this.player.pos.x, y: this.player.pos.y - yOff, t: now, attached: !!this.player.attached, anchor: this.player.anchor ? { x: this.player.anchor.x, y: this.player.anchor.y } : null, groundKind: (this.player as any).groundKind ?? null };
      this.checkpointHistory.push(entry as any);
      const delay = CONFIG.revive.checkpointDelay;
      while (this.checkpointHistory.length > 0 && now - this.checkpointHistory[0].t > delay + 0.25) {
        this.checkpointHistory.shift();
      }
      const targetT = now - delay;
      let best = this.checkpointHistory[0];
      for (const h of this.checkpointHistory) {
        if (h.t <= targetT) best = h;
        else break;
      }
      if (best) this.checkpoint = { x: best.x, y: best.y, attached: (best as any).attached, anchor: (best as any).anchor, groundKind: (best as any).groundKind };
      this.safeX = this.player.pos.x;
      this.safeY = this.player.pos.y - yOff;
    }
    if (this.player.pos.x > this.maxX) this.maxX = this.player.pos.x;
    const idx = Math.floor(
      (this.maxX - this.level.spawn.x) /
        (100 * CONFIG.gameplay.pxPerMeter)
    );
    if (idx > this.markerIdx) {
      this.markerIdx = idx;
      this.renderer.onMarkerCross(idx);
    }
    this.firewall.update(dt, this.hasHooked, this.maxX, this.level);
    this.firewall.applyPull(this.player, dt);

    // Endless: spawn ahead / prune behind + sync camera width
    const prevWidth = this.level.width;
    this.endless.ensureAhead(this.maxX);
    this.endless.pruneBehind(this.player.pos.x);
    if (this.level.width !== prevWidth) {
      this.camera.setLevelWidth(this.level.width);
    }

    this.notifyTaskCompletions(
      this.quests.reportLive({
        coins: this.coins,
        meters: this.metersAt(this.maxX),
        rings: this.runRings,
        boosts: this.runBoosts,
        hooks: this.runHooks,
      })
    );
  }

  private checkRings(prevX: number, prevY: number): void {
    const p = this.player;
    const r = CONFIG.rings.triggerRadius;
    const segX = p.pos.x - prevX;
    const segY = p.pos.y - prevY;
    const len2 = segX * segX + segY * segY;
    for (const ring of this.level.rings) {
      if (ring.used) continue;
      let hit: boolean;
      if (len2 < 1e-6) {
        const ex = p.pos.x - ring.x;
        const ey = p.pos.y - ring.y;
        hit = ex * ex + ey * ey < r * r;
      } else {
        let t = ((ring.x - prevX) * segX + (ring.y - prevY) * segY) / len2;
        t = Math.max(0, Math.min(1, t));
        const cx = prevX + segX * t - ring.x;
        const cy = prevY + segY * t - ring.y;
        hit = cx * cx + cy * cy < r * r;
      }
      if (hit) {
        ring.used = true;
        ring.flash = 1;
        this.runRings++;
        this.runBoosts++;
        this.notifyTaskCompletions(this.quests.reportRingsRun(this.runRings));
        this.sound.playRing();
        const sp = Math.hypot(p.vel.x, p.vel.y);
        if (sp > 1e-3) {
          const k = CONFIG.rings.boostSpeed / sp;
          p.vel.x *= k;
          p.vel.y *= k;
        }
        p.boosted = true;
      }
    }
  }

  private hazardHit(p: PlayerBody): boolean {
    for (const h of this.level.hazards) {
      if (
        p.pos.x + p.halfW > h.x &&
        p.pos.x - p.halfW < h.x + h.w &&
        p.pos.y + p.halfH > h.y &&
        p.pos.y - p.halfH < h.y + h.h
      ) {
        this.die("spike");
        return true;
      }
    }
    return false;
  }

  private collectCoins(p: PlayerBody): void {
    const r =
      CONFIG.gameplay.coinPickupRadius +
      (this.runMagnet ? CONFIG.upgrades.magnetRunBonus : 0);
    const r2 = r * r;
    for (const c of this.level.coins) {
      if (c.taken) continue;
      const dx = c.x - p.pos.x;
      const dy = c.y - p.pos.y;
      if (dx * dx + dy * dy < r2) {
        c.taken = true;
        this.coins++;
        this.hud.setCoins(this.coins);
        this.renderer.effects.onCoin(c.x, c.y);
        this.sound.playCoin(this.coins % 7);
      }
    }
  }
}
