import { CONFIG } from "../config";
import type { HatData, HatRarity } from "../hats/HatManager";

/**
 * RouletteItem — карточка на ленте рулетки.
 * Может быть шляпой или стопкой монет.
 */
export interface RouletteItem {
  id: string;
  title: string;
  rarity: HatRarity;
  type: "hat" | "coins";
  amount?: number; // для coins
  icon: string; // эмодзи
  hatData?: HatData;
}

export interface RouletteStrip {
  items: RouletteItem[];
  winningIndex: number;
}

/**
 * RouletteSpinnerManager — генерация ленты 40-50 карточек + near-miss логика + плавная прокрутка.
 * Использует DOTween-подобный EaseOutCubic: 1 - pow(1 - t, 3)
 */
export class RouletteSpinnerManager {
  private get cfg() {
    return (CONFIG as any).cases.roulette ?? { stripLength: 45, winningIndexMin: 32, winningIndexMax: 38, duration: 4500, cardWidth: 86, cardGap: 6 };
  }

  /** Сгенерировать ленту с выигрышным предметом в центре */
  generateStrip(winning: RouletteItem, caseType: "standard" | "elite"): RouletteStrip {
    const len = this.cfg.stripLength as number; // 45
    const winMin = this.cfg.winningIndexMin as number;
    const winMax = this.cfg.winningIndexMax as number;
    const winningIndex = winMin + Math.floor(Math.random() * (winMax - winMin + 1)); // 32..38

    const items: RouletteItem[] = [];
    for (let i = 0; i < len; i++) {
      if (i === winningIndex) {
        items.push(winning);
      } else {
        items.push(this.randomItem(caseType));
      }
    }

    // Near-Miss: если выигрыш — common (включая 50 монет), рядом обязательно легендарка
    const winRarity = winning.rarity;
    const isCommonWin = winRarity === "common";
    if (isCommonWin) {
      // выбрать 1-2 позиции до или после
      const offset = Math.random() < 0.5 ? -1 : 1;
      // иногда на 2 позиции
      const extra = Math.random() < 0.5 ? offset * 2 : null;
      const positions: number[] = [];
      const pos1 = winningIndex + offset;
      if (pos1 >= 0 && pos1 < len && pos1 !== winningIndex) positions.push(pos1);
      if (extra !== null) {
        const pos2 = winningIndex + extra;
        if (pos2 >= 0 && pos2 < len && pos2 !== winningIndex && !positions.includes(pos2)) positions.push(pos2);
      }
      // гарантировать хотя бы одну легендарку рядом
      if (positions.length === 0) {
        const alt = winningIndex > 0 ? winningIndex - 1 : winningIndex + 1;
        if (alt >= 0 && alt < len) positions.push(alt);
      }
      for (const p of positions) {
        items[p] = this.randomLegendaryItem();
      }
    }

    return { items, winningIndex };
  }

  /** Случайный предмет для заполнения ленты (с учётом кейса) */
  private randomItem(caseType: "standard" | "elite"): RouletteItem {
    // Для ленты используем те же дроп-рейты что и для выигрыша, но с добавлением монет
    const r = Math.random();
    let rarity: HatRarity;
    if (caseType === "standard") {
      rarity = r < 0.8 ? "common" : "rare";
    } else {
      rarity = r < 0.75 ? "rare" : "legendary";
    }
    // 40% шанс — монеты, 60% — шляпа (чтобы монеты часто мелькали)
    const isCoins = Math.random() < 0.4;
    if (isCoins) {
      return this.coinsItem(rarity);
    } else {
      return this.hatItem(rarity);
    }
  }

  private randomLegendaryItem(): RouletteItem {
    // обязательно шляпа легендарка для байта
    return this.hatItem("legendary");
  }

  private hatItem(rarity: HatRarity): RouletteItem {
    const hats = (CONFIG as any).hats.list as HatData[];
    const excluded = new Set<string>((CONFIG as any).cases?.excludedFromCases ?? ["miner_hat", "cosmic_crown"]);
    let pool = hats.filter((h: HatData) => h.rarity === rarity && !excluded.has(h.id) && !(h as any).exclusive && !(h as any).default);
    if (pool.length === 0) pool = hats.filter((h: HatData) => h.rarity === rarity);
    const hat = pool[Math.floor(Math.random() * pool.length)];
    return {
      id: hat.id,
      title: hat.title,
      rarity,
      type: "hat",
      icon: this.hatIcon(hat.id),
      hatData: hat,
    };
  }

  private coinsItem(rarity: HatRarity): RouletteItem {
    const amounts: Record<string, number> = { common: 50, rare: 150, legendary: 250, exclusive: 250 };
    const amount = amounts[rarity as string] ?? 50;
    const titles: Record<string, string> = { common: "50 МОНЕТ", rare: "150 МОНЕТ", legendary: "250 МОНЕТ", exclusive: "250 МОНЕТ" };
    return {
      id: `coins_${amount}`,
      title: titles[rarity as string] ?? "50 МОНЕТ",
      rarity,
      type: "coins",
      amount,
      icon: "◉",
    };
  }

  private hatIcon(id: string): string {
    const map: Record<string, string> = { miner_hat: "⛏️", baseball_cap: "🧢", military_helmet: "🪖", beanie: "🧶", headphones: "🎧", glasses: "😎", hair: "💇", magician_hat: "🎩", cowboy: "🤠", halo: "😇", crown: "👑", cosmic_crown: "👑✨", beret: "🎩", cap_blue: "🧢", viking: "🪖", propeller: "⛑️", dragon: "🐉" };
    return map[id] ?? "🎩";
  }

  /** EaseOutCubic — DOTween / AnimationCurve */
  static easeOutCubic(t: number): number {
    return 1 - Math.pow(1 - t, 3);
  }
  static easeOutQuad(t: number): number {
    return 1 - Math.pow(1 - t, 2);
  }
  static easeOutQuart(t: number): number {
    return 1 - Math.pow(1 - t, 4);
  }
  static easeInQuad(t: number): number {
    return t * t;
  }
  /** Плавная рулетка: быстрый старт без рывка + плавное торможение 4-5с
   *  0-15% — разгон EaseInQuad (5% пути), 15-100% — EaseOutCubic (95% пути)
   *  Даёт ощущение раскрутки и плавной остановки без телепорта на старте.
   */
  static easeRouletteSmooth(t: number): number {
    if (t < 0.12) {
      const tt = t / 0.12;
      return RouletteSpinnerManager.easeInQuad(tt) * 0.06;
    }
    const tt = (t - 0.12) / 0.88;
    return 0.06 + 0.94 * RouletteSpinnerManager.easeOutCubic(tt);
  }

  /** Точный расчёт остановки строго по ТЗ:
   *  TargetPosition.x = -(winningIndex * (itemWidth + spacing)) + (viewportWidth / 2) - (itemWidth / 2);
   *  itemWidth/spacing 1-в-1 с Horizontal Layout Group / CSS gap.
   */
  calcTargetOffset(winningIndex: number, viewportWidth: number): number {
    const itemWidth = this.cfg.cardWidth as number; // 86 — должен совпадать с width в CSS
    const spacing = this.cfg.cardGap as number; // 6 — gap в CSS
    // Строго по формуле ТЗ
    return -(winningIndex * (itemWidth + spacing)) + viewportWidth / 2 - itemWidth / 2;
  }

  /** SpinToItem — детерминированная привязка: сначала выигрыш+индекс, затем точная точка */
  spinToItem(targetIndex: number, viewportWidth: number): number {
    return this.calcTargetOffset(targetIndex, viewportWidth);
  }
}
