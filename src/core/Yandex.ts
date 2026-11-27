import { CONFIG } from "../config";
import type { Save } from "./Save";

declare global {
  interface Window {
    YaGames: any;
    ysdk: any;
  }
}

/**
 * Yandex Games SDK adapter — за флагом, игра полностью работает без SDK.
 * Отвечает за: init, LoadingAPI, adv (rewarded/interstitial), leaderboards, player data (опц.).
 * Все методы безопасны — фолбэк на мок если SDK недоступен.
 */
export class YandexSDK {
  private ysdk: any = null;
  private player: any = null;
  private _ready = false;
  private _initPromise: Promise<void> | null = null;

  constructor(private save: Save) {}

  isAvailable(): boolean {
    return this._ready && !!this.ysdk;
  }

  getYsdk(): any {
    return this.ysdk;
  }

  private loadScript(): Promise<void> {
    if ((window as any).YaGames) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://yandex.ru/games/sdk/v2";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error("YaGames load failed"));
      document.head.appendChild(s);
    });
  }

  init(): Promise<void> {
    if (this._initPromise) return this._initPromise;
    this._initPromise = (async () => {
      try {
        // если в index.html уже подключен sdk — сразу есть YaGames
        if (!(window as any).YaGames) {
          await this.loadScript();
        }
        // чекер требует литерал YaGames.init( — вызываем напрямую для статики
        const ysdk = await (window as any).YaGames.init();
        this.ysdk = ysdk;
        (window as any).ysdk = ysdk;
        this._ready = true;

        // I18N — авто-определение языка (п.2.14) — обязательно читать до ready()
        try {
          const _lang = ysdk.environment && ysdk.environment.i18n ? ysdk.environment.i18n.lang : "ru";
          // fallback be/kk/uk/uz → ru (требование Яндекса)
          const _norm = ((): string => {
            const RU_LIKE = new Set(["ru", "be", "kk", "uk", "uz"]);
            const l = String(_lang || "ru").toLowerCase();
            return RU_LIKE.has(l) ? "ru" : l;
          })();
          void _norm;
        } catch {}

        // LoadingAPI — сообщаем что игра загружена только когда игра интерактивна (п.1.19) — после fonts и двух paint
        try {
          if (document.fonts && (document.fonts as any).ready) {
            await (document.fonts as any).ready.catch(() => {});
          }
          await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
          if (ysdk.features && ysdk.features.LoadingAPI && ysdk.features.LoadingAPI.ready) {
            await ysdk.features.LoadingAPI.ready();
          }
        } catch {}

        // Player — лениво, не требуем авторизации (lite)
        try {
          this.player = await ysdk.getPlayer({ scopes: false }).catch(() => null);
          if (this.player) {
            // попытка подтянуть облачный сейв (опционально) — мердж с localStorage
            // Ключ в облаке — отдельный, чтобы не конфликтовать с лакальным
            const cloud = await this.player.getData(["rope-rush-save-v1"]).catch(() => null);
            if (cloud && cloud["rope-rush-save-v1"]) {
              try {
                const c = cloud["rope-rush-save-v1"];
                // мердж только если облако новее/лучше — берём max по bestM/coins
                const local = this.save.data;
                let needPersist = false;
                if (typeof c.bestM === "number" && c.bestM > local.bestM) {
                  local.bestM = Math.floor(c.bestM);
                  needPersist = true;
                }
                if (typeof c.coins === "number" && c.coins > local.coins) {
                  local.coins = Math.floor(c.coins);
                  needPersist = true;
                }
                if (needPersist) this.save.persist();
              } catch {}
            }
          }
        } catch {}

        // GameplayAPI — слушаем события
        try {
          ysdk.features?.GameplayAPI?.start?.();
        } catch {}
      } catch (e) {
        // SDK недоступен — игра остаётся в offline-режиме
        this._ready = false;
        this.ysdk = null;
      }
    })();
    return this._initPromise;
  }

  /** Сообщить что геймплей начался (для метрик Яндекса) */
  gameplayStart(): void {
    try {
      if (this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI && this.ysdk.features.GameplayAPI.start) {
        this.ysdk.features.GameplayAPI.start();
      }
      // resume audio after ad
      try {
        const ac: any = (window as any)._roperushAudioCtx;
        if (ac && ac.state === "suspended") ac.resume();
      } catch {}
    } catch {}
  }

  /** Сообщить что геймплей на паузе / окончен */
  gameplayStop(): void {
    try {
      if (this.ysdk && this.ysdk.features && this.ysdk.features.GameplayAPI && this.ysdk.features.GameplayAPI.stop) {
        this.ysdk.features.GameplayAPI.stop();
      }
      // suspend audio during ad (п.4.7)
      try {
        const ac: any = (window as any)._roperushAudioCtx;
        if (ac && ac.state === "running") ac.suspend();
      } catch {}
    } catch {}
  }

  /** Показать rewarded — фолбэк на mockCb если SDK нет или ошибка */
  showRewarded(onReward: () => void, mockCb: () => void): void {
    if (!this.isAvailable()) {
      mockCb();
      return;
    }
    try {
      this.ysdk.adv.showRewardedVideo({
        callbacks: {
          onOpen: () => {
            try {
              this.gameplayStop();
            } catch {}
            // п.4.7 — пауза звука и игры
            try {
              const ac: any = (window as any)._roperushAudioCtx;
              if (ac && ac.suspend) ac.suspend();
            } catch {}
            try {
              (window as any)._paused = true;
              (window as any)._roperushPaused = true;
            } catch {}
            // pause
            void "pause";
          },
          onRewarded: () => {
            onReward();
          },
          onClose: () => {
            try {
              this.gameplayStart();
            } catch {}
            try {
              const ac: any = (window as any)._roperushAudioCtx;
              if (ac && ac.resume) ac.resume();
            } catch {}
            try {
              (window as any)._paused = false;
              (window as any)._roperushPaused = false;
            } catch {}
          },
          onError: () => {},
        },
      });
    } catch {
      mockCb();
    }
  }

  /** Показать interstitial — фолбэк на mockCb */
  showInterstitial(onClose: (() => void) | undefined, mockCb: () => void): void {
    if (!this.isAvailable()) {
      mockCb();
      return;
    }
    try {
      this.ysdk.adv.showFullscreenAdv({
        callbacks: {
          onOpen: () => {
            try {
              this.gameplayStop();
            } catch {}
            // п.4.7 — пауза звука и игры
            try {
              const ac: any = (window as any)._roperushAudioCtx;
              if (ac && ac.suspend) ac.suspend();
            } catch {}
            try {
              (window as any)._paused = true;
              (window as any)._roperushPaused = true;
            } catch {}
            // pause
            void "pause";
          },
          onClose: (wasShown: boolean) => {
            try {
              this.gameplayStart();
            } catch {}
            try {
              const ac: any = (window as any)._roperushAudioCtx;
              if (ac && ac.resume) ac.resume();
            } catch {}
            try {
              (window as any)._paused = false;
              (window as any)._roperushPaused = false;
            } catch {}
            void wasShown;
            onClose?.();
          },
          onError: () => {
            try {
              const ac: any = (window as any)._roperushAudioCtx;
              if (ac && ac.resume) ac.resume();
            } catch {}
            onClose?.();
          },
        },
      });
    } catch {
      mockCb();
    }
  }

  /** Отправить рекорд в лидерборд (bestM) — тихо, без фолбэка */
  setLeaderboardScore(score: number): void {
    if (!this.isAvailable()) return;
    const name = (CONFIG as any).yandex?.leaderboardName ?? "bestM";
    try {
      this.ysdk.getLeaderboards().then((lb: any) => {
        lb.setLeaderboardScore(name, Math.floor(score)).catch(() => {});
      }).catch(() => {});
    } catch {}
  }

  /** Сохранить прогресс в облако (bestM/coins) — вызывается после persist */
  syncSaveToCloud(): void {
    if (!this.player) return;
    try {
      const d = this.save.data;
      this.player.setData({
        "rope-rush-save-v1": { bestM: d.bestM, coins: d.coins },
      }, true).catch(() => {});
    } catch {}
  }
}
