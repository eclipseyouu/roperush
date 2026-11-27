import { CONFIG } from "../config";
import type { Save } from "../core/Save";
import type { Ads } from "../core/Ads";

/**
 * EliteCaseManager — Multi-Ad Wall для Элитного кейса (3 рекламы).
 * Хранит прогресс eliteCaseAdsWatched 0..3 в Save (PlayerPrefs аналог).
 * Кнопка показывает "Смотреть рекламу (0/3)" + прогресс-бар, 3/3 → "ОТКРЫТЬ КЕЙС".
 */
export class EliteCaseManager {
  constructor(
    private save: Save,
    private ads: Ads
  ) {}

  get required(): number {
    return CONFIG.cases.eliteAdsRequired;
  }

  get watched(): number {
    return this.save.data.eliteAdsWatched;
  }

  get progress(): number {
    return this.watched / this.required;
  }

  get isReady(): boolean {
    return this.watched >= this.required;
  }

  get buttonLabel(): string {
    if (this.isReady) return "ОТКРЫТЬ КЕЙС";
    return `СМОТРЕТЬ РЕКЛАМУ (${this.watched}/${this.required})`;
  }

  /** Вызвать просмотр одной рекламы. При успехе колбэка OnRewardedCompleted +1. */
  watchOne(onDone: (nowReady: boolean) => void, onFail?: () => void): void {
    if (this.isReady) {
      onDone(true);
      return;
    }
    this.ads.showRewarded(() => {
      this.save.data.eliteAdsWatched = Math.min(this.required, this.save.data.eliteAdsWatched + 1);
      this.save.persist();
      onDone(this.isReady);
    });
  }

  /** Сброс после открытия кейса */
  reset(): void {
    this.save.data.eliteAdsWatched = 0;
    this.save.persist();
  }
}
