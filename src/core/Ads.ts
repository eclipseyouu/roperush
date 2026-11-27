import type { YandexSDK } from "./Yandex";

export class Ads {
  constructor(private yandex?: YandexSDK) {}

  setYandex(y: YandexSDK): void {
    this.yandex = y;
  }

  private showMockRewarded(onReward: () => void): void {
    const ov = document.createElement("div");
    ov.id = "ad-mock";
    const box = document.createElement("div");
    box.className = "ad-box";
    box.innerHTML = "🎬 РЕКЛАМА (ЗАГЛУШКА)<br><small>здесь будет rewarded SDK</small>";
    ov.appendChild(box);
    document.body.appendChild(ov);
    window.setTimeout(() => {
      ov.remove();
      onReward();
    }, 1600);
  }

  private showMockInterstitial(onClose?: () => void): void {
    const ov = document.createElement("div");
    ov.id = "ad-mock";
    const box = document.createElement("div");
    box.className = "ad-box";
    box.innerHTML = "📺 РЕКЛАМА<br><small>межстраничная — заглушка</small><br><small style=\"opacity:0.6\">закроется автоматически</small>";
    ov.appendChild(box);
    document.body.appendChild(ov);
    window.setTimeout(() => {
      ov.remove();
      onClose?.();
    }, 1800);
  }

  showRewarded(onReward: () => void): void {
    if (this.yandex?.isAvailable()) {
      this.yandex.showRewarded(onReward, () => this.showMockRewarded(onReward));
    } else {
      this.showMockRewarded(onReward);
    }
  }

  showInterstitial(onClose?: () => void): void {
    if (this.yandex?.isAvailable()) {
      this.yandex.showInterstitial(onClose, () => this.showMockInterstitial(onClose));
    } else {
      this.showMockInterstitial(onClose);
    }
  }
}
