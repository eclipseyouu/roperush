import { CONFIG } from "../config";
import type { Save } from "../core/Save";

export type HatRarity = "common" | "rare" | "legendary" | "exclusive";

export interface HatData {
  id: string;
  title: string;
  rarity: HatRarity;
  cost: number;
  default?: boolean;
  isUnlockedByDefault?: boolean;
  exclusive?: boolean;
  glow?: boolean;
}

export const HAT_RARITY_COLOR: Record<HatRarity, string> = {
  common: "#8a8f98",
  rare: "#7b5cff",
  legendary: "#ffd23f",
  exclusive: "#ff3bf7",
};

export const HAT_RARITY_BG: Record<HatRarity, string> = {
  common: "rgba(138,143,152,0.18)",
  rare: "rgba(123,92,255,0.18)",
  legendary: "rgba(255,210,63,0.22)",
  exclusive: "rgba(255,59,247,0.22)",
};

export const HAT_RARITY_LABEL: Record<HatRarity, string> = {
  common: "ОБЫЧНАЯ",
  rare: "РЕДКАЯ",
  legendary: "ЛЕГЕНДАРНАЯ",
  exclusive: "ЭКСКЛЮЗИВ",
};

/**
 * HatManager — управляет HatSocket (пустой Transform-узел на верхней грани куба).
 * В Canvas-реализации HatSocket = виртуальная точка (x, y - halfH).
 * При старте инстанцирует выбранный префаб шляпы внутрь HatSocket,
 * сохраняет выбранную шляпу и список купленных в Save.
 *
 * Событие OnHatChanged — мгновенно уведомляет все UI (MainMenu preview, Renderer и т.д.)
 * без перезагрузки сцены. Подписка: HatManager.addHatChangedListener(cb) / remove...
 * Вызывается при каждом Equip/Unequip.
 */
export class HatManager {
  // --- Static event: Action<HatData> OnHatChanged (C# style) ---
  // Подписка: HatManager.addHatChangedListener(cb) / remove...
  // Вызывается при каждом Equip/Unequip: OnHatChanged?.Invoke(newHat)
  private static hatChangedListeners = new Set<(hatId: string | null, hat: HatData | null) => void>();
  static addHatChangedListener(cb: (hatId: string | null, hat: HatData | null) => void): void {
    HatManager.hatChangedListeners.add(cb);
  }
  static removeHatChangedListener(cb: (hatId: string | null, hat: HatData | null) => void): void {
    HatManager.hatChangedListeners.delete(cb);
  }
  private static emitHatChanged(hatId: string | null, hat: HatData | null): void {
    for (const cb of HatManager.hatChangedListeners) {
      try { cb(hatId, hat); } catch { /* ignore listener error */ }
    }
  }

  constructor(private save: Save) {}

  get hats(): HatData[] {
    return CONFIG.hats.list as unknown as HatData[];
  }

  getHat(id: string): HatData | undefined {
    return this.hats.find((h) => h.id === id);
  }

  getOwned(): string[] {
    return this.save.data.hatsOwned;
  }

  getEquipped(): string | null {
    return this.save.data.hat;
  }

  isOwned(id: string): boolean {
    return this.save.data.hatsOwned.includes(id);
  }

  isEquipped(id: string): boolean {
    return this.save.data.hat === id;
  }

  /** Добавить шляпу в инвентарь (если уже есть — вернёт false) */
  addHat(id: string): boolean {
    if (this.isOwned(id)) return false;
    this.save.data.hatsOwned.push(id);
    this.save.persist();
    return true;
  }

  /** Экипировать шляпу (должна быть owned или null для снятия) — вызывает OnHatChanged */
  equip(id: string | null): boolean {
    if (id !== null && !this.isOwned(id)) return false;
    this.save.data.hat = id;
    this.save.persist();
    // мгновенное сохранение + событие для всех UI (MainMenu preview и т.д.)
    const hatData = id ? this.getHat(id) ?? null : null;
    HatManager.emitHatChanged(id, hatData);
    return true;
  }

  /** Снять шляпу — вызывает OnHatChanged(null) */
  unequip(): void {
    this.save.data.hat = null;
    this.save.persist();
    HatManager.emitHatChanged(null, null);
  }

  /** Получить список шляп по редкости */
  getByRarity(rarity: HatRarity): HatData[] {
    return this.hats.filter((h) => h.rarity === rarity);
  }

  /** Только шляпы доступные в кейсах (не default и не exclusive) */
  getCasePoolByRarity(rarity: HatRarity): HatData[] {
    const excluded = new Set<string>((CONFIG as any).cases?.excludedFromCases ?? ["miner_hat", "cosmic_crown"]);
    return this.hats.filter((h) => h.rarity === rarity && !excluded.has(h.id) && !(h as any).exclusive && !(h as any).default);
  }

  /** Случайная шляпа указанной редкости */
  randomByRarity(rarity: HatRarity): HatData {
    const pool = this.getByRarity(rarity);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /** Случайная шляпа указанной редкости ТОЛЬКО из кейс-пула */
  randomCaseByRarity(rarity: HatRarity): HatData {
    const pool = this.getCasePoolByRarity(rarity);
    if (pool.length === 0) return this.getByRarity(rarity)[0];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  isExclusive(id: string): boolean {
    const h = this.getHat(id);
    return !!(h as any)?.exclusive || h?.rarity === "exclusive";
  }

  isDefault(id: string): boolean {
    const h = this.getHat(id);
    return !!(h as any)?.default;
  }

  /** Выдать эксклюзив cosmic_crown если выполнены все недельные (7/7 или 10/10) — prog или claimed */
  tryGrantWeeklyExclusive(): boolean {
    if (this.isOwned("cosmic_crown")) return false;
    // delegate check to Quests via save data — consider both claimed 7/7 and prog 7/7
    // Если все недельные claimed — грант; также если все prog done (авто без claim) — грант
    // Проверка prog через длину и claimed как proxy — реальную проверку делает Quests.tryGrantCosmicReward()
    const weeklyClaimed = this.save.data.weeklyClaimed;
    if (weeklyClaimed.length > 0 && weeklyClaimed.every((v) => v === 1)) {
      this.addHat("cosmic_crown");
      return true;
    }
    return false;
  }

  /** Прямой грант cosmic_crown (вызывается из Quests когда prog 7/7) */
  grantCosmicCrown(): boolean {
    return this.addHat("cosmic_crown");
  }
}
