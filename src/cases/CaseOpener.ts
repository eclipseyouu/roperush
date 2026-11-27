import { CONFIG } from "../config";
import type { Save } from "../core/Save";
import type { Ads } from "../core/Ads";
import { HatManager, type HatData, type HatRarity } from "../hats/HatManager";
import { EliteCaseManager } from "./EliteCaseManager";

export type CaseType = "standard" | "elite";

export interface Reward {
  type: "hat" | "coins";
  rarity: HatRarity;
  title: string;
  icon: string;
  hat?: HatData;
  amount?: number;
}

export interface CaseResult {
  reward: Reward;
  hat?: HatData; // legacy для шляп
  isDuplicate: boolean;
  compensation: number; // 0 если не дубликат, иначе 50/100/250 по редкости ; для монет compensation 0, amount уже в reward
  caseType: CaseType;
}

/**
 * CaseOpener — основная логика открытия кейсов.
 * Содержит suspense 1.5с, рандом по дроп-рейтам, защиту от дубликатов.
 */
export class CaseOpener {
  private hatManager: HatManager;
  private eliteManager: EliteCaseManager;

  constructor(
    private save: Save,
    private ads: Ads
  ) {
    this.hatManager = new HatManager(save);
    this.eliteManager = new EliteCaseManager(save, ads);
  }

  get elite(): EliteCaseManager {
    return this.eliteManager;
  }

  get hats(): HatManager {
    return this.hatManager;
  }

  /** Попытка оплаты Standard кейса монетами (100). Возвращает true если списалось. */
  tryPayStandardWithCoins(): boolean {
    if (this.save.data.coins < CONFIG.cases.standardCost) return false;
    this.save.data.coins -= CONFIG.cases.standardCost;
    this.save.persist();
    return true;
  }

  /** Открыть Standard кейс за 1 рекламу (без списания монет) */
  openStandardViaAd(onDone: (res: CaseResult) => void): void {
    this.ads.showRewarded(() => {
      const res = this.roll("standard");
      onDone(res);
    });
  }

  /** Открыть Standard кейс (предполагается что оплата уже списана) */
  openStandardPaid(): CaseResult {
    return this.roll("standard");
  }

  /** Открыть Elite кейс (требует 3/3 прогресса). Сбрасывает прогресс после. */
  openElite(): CaseResult | null {
    if (!this.eliteManager.isReady) return null;
    const res = this.roll("elite");
    this.eliteManager.reset();
    return res;
  }

  /** Внутренний ролл с учётом дроп-рейтов, монет и дубликатов */
  private roll(caseType: CaseType): CaseResult {
    const rarity = this.pickRarity(caseType);
    const reward = this.pickReward(rarity);
    if (reward.type === "coins") {
      // Монеты — сразу начисляем
      this.save.data.coins += reward.amount!;
      this.save.persist();
      return { reward, hat: undefined, isDuplicate: false, compensation: 0, caseType };
    } else {
      const hat = reward.hat!;
      const isDuplicate = this.hatManager.isOwned(hat.id);
      let compensation = 0;
      if (isDuplicate) {
        const refund = CONFIG.cases.duplicateCompensation as unknown as Record<HatRarity, number>;
        compensation = typeof refund === "number" ? refund : (refund[rarity] ?? 50);
        this.save.data.coins += compensation;
        this.save.persist();
      } else {
        this.hatManager.addHat(hat.id);
      }
      return { reward, hat, isDuplicate, compensation, caseType };
    }
  }

  private pickReward(rarity: HatRarity): Reward {
    // 40% монеты, 60% шляпа — чтобы монеты часто мелькали в рулетке
    const isCoins = Math.random() < 0.4;
    if (isCoins) {
      const amounts: Record<string, number> = { common: 50, rare: 150, legendary: 250, exclusive: 250 };
      const titles: Record<string, string> = { common: "50 МОНЕТ", rare: "150 МОНЕТ", legendary: "250 МОНЕТ", exclusive: "250 МОНЕТ" };
      return {
        type: "coins",
        rarity,
        title: titles[rarity] ?? "50 МОНЕТ",
        icon: "◉",
        amount: amounts[rarity] ?? 50,
      };
    } else {
      // exclusive never rolls; default excluded via getCasePool
      const hat = this.hatManager.randomCaseByRarity(rarity);
      return {
        type: "hat",
        rarity,
        title: hat.title,
        icon: this.hatIcon(hat.id),
        hat,
      };
    }
  }

  private hatIcon(id: string): string {
    const map: Record<string, string> = { miner_hat: "⛏️", baseball_cap: "🧢", military_helmet: "🪖", beanie: "🧶", headphones: "🎧", glasses: "😎", hair: "💇", magician_hat: "🎩", cowboy: "🤠", halo: "😇", crown: "👑", cosmic_crown: "👑✨", beanie_legacy: "🧶", beret: "🎩", cap_blue: "🧢", viking: "🪖", propeller: "⛑️", dragon: "🐉" };
    return map[id] ?? "🎩";
  }

  private pickRarity(caseType: CaseType): HatRarity {
    const r = Math.random();
    if (caseType === "standard") {
      // 80% common, 20% rare
      return r < CONFIG.cases.standardRates.common ? "common" : "rare";
    } else {
      // 75% rare, 25% legendary
      return r < CONFIG.cases.eliteRates.rare ? "rare" : "legendary";
    }
  }

  /** Экипировать выпавшую шляпу сразу */
  equipHat(id: string): void {
    this.hatManager.equip(id);
  }
}
