import { CONFIG } from "../config";
import { Logger } from "./Logger";
import { GameError, StorageError } from "./Errors";
import { validateSaveData } from "./Validation";

export interface SaveData {
  v: 1;
  bestM: number;
  coins: number;
  magnetCharges: number;
  skin: string;
  skinsOwned: string[];
  hat: string | null;
  hatsOwned: string[];
  hatRandomEnabled: boolean;
  eliteAdsWatched: number;
  lastDaily: string | null;
  streak: number;
  tasksDate: string | null;
  dailyIndex: number;
  taskIds: string[];
  taskProg: number[];
  taskClaimed: number[];
  weeklyWeek: number | null;
  weeklyProg: number[];
  weeklyClaimed: number[];
  allDailyLast: string | null;
  allDailyStreak: number;
  sfxEnabled: boolean;
  musicEnabled: boolean;
  runCount: number;
  freeChestClaimed: boolean;
  tutorialCompleted: boolean;
  wardrobeGiftSeen: boolean;
}

const DEFAULTS: SaveData = {
  v: 1,
  bestM: 0,
  coins: 0,
  magnetCharges: 0,
  skin: CONFIG.skins.list[0].id,
  skinsOwned: [CONFIG.skins.list[0].id],
  // при первом заходе куб без шляпы — подарок в гардеробе
  hat: null,
  hatsOwned: ["miner_hat"],
  hatRandomEnabled: false,
  eliteAdsWatched: 0,
  lastDaily: null,
  streak: 0,
  tasksDate: null,
  dailyIndex: 0,
  taskIds: [],
  taskProg: [],
  taskClaimed: [],
  weeklyWeek: null,
  weeklyProg: [],
  weeklyClaimed: [],
  allDailyLast: null,
  allDailyStreak: 0,
  sfxEnabled: true,
  musicEnabled: true,
  runCount: 0,
  freeChestClaimed: false,
  tutorialCompleted: false,
  wardrobeGiftSeen: false,
};

export function todayKey(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function yesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return todayKey(d);
}

function cloneDefaults(): SaveData {
  return {
    ...DEFAULTS,
    skinsOwned: [...DEFAULTS.skinsOwned],
    hatsOwned: [...DEFAULTS.hatsOwned],
    taskIds: [],
    taskProg: [],
    taskClaimed: [],
    weeklyProg: [],
    weeklyClaimed: [],
  };
}

export class Save {
  data: SaveData;

  constructor() {
    this.data = this.load();
  }

  private load(): SaveData {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(CONFIG.daily.saveKey);
    } catch {
      return cloneDefaults();
    }
    if (raw === null) return this.migrateLegacy();
    try {
      const parsed = JSON.parse(raw) as Partial<SaveData> & {
        magnetPending?: boolean;
      };
      const data = { ...cloneDefaults(), ...parsed };
      // Перенос устаревшего флага магнита до валидации
      if ((parsed as any).magnetPending && !Number.isFinite((parsed as any).magnetCharges)) {
        data.magnetCharges = CONFIG.upgrades.magnetMaxCharges;
      }
      // Бизнес-валидация структуры и диапазонов (бросает ValidationError)
      validateSaveData(data as any);
      // Валидация числовых полей: повреждённое/подменённое сохранение не должно давать NaN
      if (!Number.isFinite(data.bestM) || data.bestM < 0) data.bestM = 0;
      if (!Number.isFinite(data.coins) || data.coins < 0) data.coins = 0;
      data.bestM = Math.floor(data.bestM);
      data.coins = Math.floor(data.coins);
      if (!Number.isFinite(data.magnetCharges)) {
        data.magnetCharges = parsed.magnetPending
          ? CONFIG.upgrades.magnetMaxCharges
          : 0;
      }
      if (!Array.isArray((data as any).hatsOwned)) (data as any).hatsOwned = [];
      if (!("hat" in data) || (data as any).hat === undefined) (data as any).hat = null;
      if (typeof (data as any).hatRandomEnabled !== "boolean") (data as any).hatRandomEnabled = false;
      if (!Number.isFinite((data as any).eliteAdsWatched)) (data as any).eliteAdsWatched = 0;
      if (!Number.isFinite((data as any).dailyIndex)) {
        // миграция со старой weekday-системы: пробуем угадать индекс по taskIds
        const ids = (data as any).taskIds as string[] | undefined;
        if (Array.isArray(ids) && ids.length > 0) {
          // DAILY_POOL временно захардкожен для миграции — ищем совпадающий набор
          const pools: string[][] = [
            ["fall_streak","coins_add","rings_run"],
            ["coins_exact","flips","attach"],
            ["dist","boosts","coins_add"],
            ["hooks","rings_run","fire"],
            ["flips","magnet","coins_exact"],
            ["dist","attach","coins_add"],
            ["fall_streak","boosts","rings_add"],
          ];
          const idx = pools.findIndex((p) => p.length === ids.length && p.every((v,i) => v === ids[i]));
          (data as any).dailyIndex = idx >= 0 ? idx : 0;
        } else {
          (data as any).dailyIndex = 0;
        }
      }
      // migrate legacy hats: ensure owned contains equipped
      if (data.hat && !(data.hatsOwned as string[]).includes(data.hat)) {
        // keep equipped hat but not duplicate owned check handled elsewhere
      }
      if (typeof (data as any).sfxEnabled !== "boolean") (data as any).sfxEnabled = true;
      if (typeof (data as any).musicEnabled !== "boolean") (data as any).musicEnabled = true;
      if (!Number.isFinite((data as any).runCount)) (data as any).runCount = 0;
      if (typeof (data as any).freeChestClaimed !== "boolean") (data as any).freeChestClaimed = false;
      if (typeof (data as any).tutorialCompleted !== "boolean") {
        // ветеранам не показываем тутор снова — если уже есть прогресс, считаем пройденным
        const isVeteran = (data as any).runCount > 0 || data.bestM > 0 || data.coins > 0;
        (data as any).tutorialCompleted = isVeteran ? true : false;
      }
      if (typeof (data as any).wardrobeGiftSeen !== "boolean") {
        const isVeteranW = (data as any).runCount > 0 || data.bestM > 0 || (data.hat !== null && data.hat !== undefined);
        (data as any).wardrobeGiftSeen = isVeteranW ? true : false;
      }
      // new hats DB 0.21.0: ensure default miner owned, migrate removed hats
      // Теперь при первом заходе шляпа НЕ надета (null) — подарок в гардеробе, ноOwned остаётся
      {
        const validIds = new Set<string>(((CONFIG as any).hats.list as Array<{id:string}>).map((h) => h.id));
        // filter owned to valid ids (remove legacy beret/viking/propeller/dragon etc)
        const filtered = (data.hatsOwned as string[]).filter((id) => validIds.has(id));
        // ensure default miner_hat owned (но не обязательно надета)
        if (!filtered.includes("miner_hat")) filtered.push("miner_hat");
        // if equipped hat no longer valid (legacy deleted) -> снять (null) чтобы игрок сам выбрал
        if (data.hat && !validIds.has(data.hat)) {
          data.hat = null;
        }
        // НЕ форсим miner_hat если hat === null — это нормальное состояние "без скина" для новичков
        (data as any).hatsOwned = filtered;
        // dedupe
        (data as any).hatsOwned = [...new Set((data as any).hatsOwned as string[])];
      }
      return data;
    } catch (e) {
      if (e instanceof GameError) {
        Logger.warning(`Save: ${e.code} — ${e.message}; используются значения по умолчанию`);
      } else {
        Logger.warning("Save: повреждённый JSON в localStorage — используются значения по умолчанию");
      }
      return cloneDefaults();
    }
  }

  private migrateLegacy(): SaveData {
    const data: SaveData = { ...DEFAULTS, skinsOwned: [...DEFAULTS.skinsOwned], hatsOwned: [...DEFAULTS.hatsOwned] };
    try {
      const raw = localStorage.getItem(CONFIG.gameplay.bestKey);
      const n = raw === null ? NaN : Number(raw);
      if (Number.isFinite(n) && n > 0) data.bestM = Math.floor(n);
    } catch {
      /* нет легаси-best */
    }
    return data;
  }

  persist(): void {
    try {
      localStorage.setItem(CONFIG.daily.saveKey, JSON.stringify(this.data));
    } catch (cause) {
      // Переполнение квоты или приватный режим: не теряем молча — пишем предупреждение
      const err = new StorageError(
        `persist failed: ${cause instanceof Error ? cause.name : "unknown"}`,
        "Не удалось сохранить прогресс"
      );
      Logger.warning(`${err.code} — ${err.message}`);
      try {
        // Фолбэк: сохраняем критичный прогресс, убирая тяжёлые массивы заданий
        const trimmed = {
          ...this.data,
          taskIds: [],
          taskProg: [],
          taskClaimed: [],
          weeklyProg: [],
          weeklyClaimed: [],
        };
        localStorage.setItem(CONFIG.daily.saveKey, JSON.stringify(trimmed));
        Logger.info("Save: прогресс сохранён в урезанном виде (без массивов заданий)");
      } catch {
        Logger.error("Save: резервное сохранение также не удалось");
      }
      return;
    }
  }

  isDailyFresh(): boolean {
    return this.data.lastDaily === todayKey();
  }

  claimDailyReward(): number | null {
    if (this.isDailyFresh()) return null;
    const streak =
      this.data.lastDaily === yesterdayKey() ? this.data.streak + 1 : 1;
    this.data.streak = streak;
    this.data.lastDaily = todayKey();
    const bonusDays = Math.min(streak - 1, CONFIG.daily.rewardStreakCap - 1);
    const amount =
      CONFIG.daily.rewardBase + bonusDays * CONFIG.daily.rewardPerStreak;
    this.data.coins += amount;
    this.persist();
    return amount;
  }

  /** Полный сброс прогресса (временная дебаг-фича для проверки first-time flow) */
  wipe(): void {
    try {
      localStorage.removeItem(CONFIG.daily.saveKey);
      // также чистим легаси ключ
      localStorage.removeItem(CONFIG.gameplay.bestKey);
    } catch {}
    this.data = cloneDefaults();
    this.persist();
  }
}
