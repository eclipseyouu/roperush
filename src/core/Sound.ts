import { CONFIG } from "../config";
import type { Save } from "./Save";

/**
 * SoundManager — единый WebAudio-хаб.
 * Раздельные шины SFX / Music с отдельными mute-флагами из Save.
 * Все SFX — процедурно (osc + noise), без внешних файлов, <2KB.
 * Музыка — тихий чип-дрон, лупы на осцилляторах.
 */
export class SoundManager {
  private ctx: AudioContext | null = null;
  private sfxGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private masterGain: GainNode | null = null;

  private musicNodes: OscillatorNode[] = [];
  private musicTimer: number | null = null;
  private musicKind: "menu" | "game" | null = null;
  private heartbeatTimer: number | null = null;
  private lastHeartbeatPanic: number = 0;

  constructor(private save: Save) {}

  private ensure(): AudioContext | null {
    if (this.ctx) return this.ctx;
    try {
      const ac = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.ctx = ac;
      (window as any)._roperushAudioCtx = ac;
      this.masterGain = ac.createGain();
      this.masterGain.gain.value = 1;
      this.masterGain.connect(ac.destination);

      this.sfxGain = ac.createGain();
      this.sfxGain.gain.value = this.save.data.sfxEnabled ? 1 : 0;
      this.sfxGain.connect(this.masterGain);

      this.musicGain = ac.createGain();
      this.musicGain.gain.value = this.save.data.musicEnabled ? (CONFIG as any).sound.musicVolume ?? 0.08 : 0;
      this.musicGain.connect(this.masterGain);

      // авто-пауза при скрытии вкладки (экономия батареи)
      document.addEventListener("visibilitychange", () => {
        if (!this.ctx) return;
        if (document.hidden) {
          if (this.ctx.state === "running") void this.ctx.suspend();
        } else {
          if (this.ctx.state === "suspended") void this.ctx.resume();
        }
      });
      return ac;
    } catch {
      return null;
    }
  }

  /** Разблокировка на первом pointerdown — обязательно для мобильных */
  unlock(): void {
    const ac = this.ensure();
    if (!ac) return;
    if (ac.state === "suspended") void ac.resume();
  }

  private sfxVol(): number {
    return (CONFIG as any).sound?.sfxVolume ?? 0.14;
  }

  // --- enable/mute ---
  isSfxEnabled(): boolean {
    return this.save.data.sfxEnabled;
  }
  isMusicEnabled(): boolean {
    return this.save.data.musicEnabled;
  }
  setSfxEnabled(v: boolean): void {
    this.save.data.sfxEnabled = v;
    this.save.persist();
    if (this.sfxGain) this.sfxGain.gain.value = v ? 1 : 0;
  }
  setMusicEnabled(v: boolean): void {
    this.save.data.musicEnabled = v;
    this.save.persist();
    if (this.musicGain) {
      const target = v ? (CONFIG as any).sound.musicVolume ?? 0.08 : 0;
      this.musicGain.gain.linearRampToValueAtTime(target, this.ctx!.currentTime + 0.12);
      if (!v) this.stopMusic();
      else if (this.musicKind) {
        // рестарт текущей музыки если включили обратно
        const k = this.musicKind;
        this.stopMusic();
        if (k === "menu") this.startMenuMusic();
        else this.startGameMusic();
      } else {
        // если музыка была выключена и kind сброшен — стартуем меню по умолчанию
        this.startMenuMusic();
      }
    }
  }
  toggleSfx(): boolean {
    const v = !this.save.data.sfxEnabled;
    this.setSfxEnabled(v);
    if (v) this.playUiClick();
    return v;
  }
  toggleMusic(): boolean {
    const v = !this.save.data.musicEnabled;
    this.setMusicEnabled(v);
    if (v) this.playUiClick();
    return v;
  }

  // --- helpers ---
  private osc(
    type: OscillatorType,
    freq: number,
    t0: number,
    dur: number,
    vol: number,
    dest: AudioNode,
    detune = 0
  ): void {
    const ac = this.ctx!;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (detune) o.detune.setValueAtTime(detune, t0);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    o.connect(g);
    g.connect(dest);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  private noiseBurst(t0: number, dur: number, vol: number, dest: AudioNode, band: number = 1800): void {
    const ac = this.ctx!;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.setValueAtTime(band, t0);
    f.Q.setValueAtTime(0.8, t0);
    const g = ac.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(dest);
    src.start(t0);
  }

  // --- SFX ---
  playHook(): void {
    const ac = this.ensure();
    if (!ac || !this.save.data.sfxEnabled) return;
    if (ac.state === "suspended") void ac.resume();
    const t = ac.currentTime + 0.01;
    this.osc("square", 880, t, 0.08, this.sfxVol() * 0.9, this.sfxGain!);
    this.osc("square", 1320, t + 0.02, 0.06, this.sfxVol() * 0.5, this.sfxGain!);
    this.noiseBurst(t, 0.04, this.sfxVol() * 0.18, this.sfxGain!, 2500);
  }

  playRelease(): void {
    const ac = this.ensure();
    if (!ac || !this.save.data.sfxEnabled) return;
    if (ac.state === "suspended") void ac.resume();
    const t = ac.currentTime + 0.01;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(1100, t);
    o.frequency.exponentialRampToValueAtTime(280, t + 0.14);
    g.gain.setValueAtTime(this.sfxVol() * 0.7, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.16);
    o.connect(g);
    g.connect(this.sfxGain!);
    o.start(t);
    o.stop(t + 0.18);
  }

  playCoin(pitchIndex = 0): void {
    const ac = this.ensure();
    if (!ac || !this.save.data.sfxEnabled) return;
    if (ac.state === "suspended") void ac.resume();
    const t = ac.currentTime + 0.005;
    const base = 620 + pitchIndex * 55;
    this.osc("square", base, t, 0.12, this.sfxVol() * 0.6, this.sfxGain!);
    this.osc("square", base * 1.5, t, 0.08, this.sfxVol() * 0.25, this.sfxGain!);
  }

  playRing(): void {
    const ac = this.ensure();
    if (!ac || !this.save.data.sfxEnabled) return;
    if (ac.state === "suspended") void ac.resume();
    const t = ac.currentTime + 0.01;
    this.osc("sine", 740, t, 0.18, this.sfxVol() * 0.5, this.sfxGain!);
    this.osc("sine", 1110, t + 0.06, 0.18, this.sfxVol() * 0.35, this.sfxGain!);
    this.osc("square", 1480, t + 0.02, 0.08, this.sfxVol() * 0.18, this.sfxGain!);
  }

  playRamp(): void {
    const ac = this.ensure();
    if (!ac || !this.save.data.sfxEnabled) return;
    if (ac.state === "suspended") void ac.resume();
    const t = ac.currentTime + 0.01;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(520, t + 0.18);
    g.gain.setValueAtTime(this.sfxVol() * 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.2);
    o.connect(g);
    g.connect(this.sfxGain!);
    o.start(t);
    o.stop(t + 0.22);
    this.noiseBurst(t, 0.06, this.sfxVol() * 0.12, this.sfxGain!, 800);
  }

  playCracked(): void {
    const ac = this.ensure();
    if (!ac || !this.save.data.sfxEnabled) return;
    if (ac.state === "suspended") void ac.resume();
    const t = ac.currentTime + 0.005;
    this.osc("square", 220, t, 0.06, this.sfxVol() * 0.5, this.sfxGain!);
    this.noiseBurst(t + 0.02, 0.12, this.sfxVol() * 0.32, this.sfxGain!, 1200);
  }

  playDeath(): void {
    const ac = this.ensure();
    if (!ac || !this.save.data.sfxEnabled) return;
    if (ac.state === "suspended") void ac.resume();
    const t = ac.currentTime + 0.01;
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(520, t);
    o.frequency.exponentialRampToValueAtTime(70, t + 0.45);
    g.gain.setValueAtTime(this.sfxVol() * 0.7, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + 0.5);
    o.connect(g);
    g.connect(this.sfxGain!);
    o.start(t);
    o.stop(t + 0.55);
    this.noiseBurst(t, 0.32, this.sfxVol() * 0.38, this.sfxGain!, 900);
    this.noiseBurst(t + 0.08, 0.22, this.sfxVol() * 0.22, this.sfxGain!, 1800);
  }

  playUiClick(): void {
    const ac = this.ensure();
    if (!ac || !this.save.data.sfxEnabled) return;
    if (ac.state === "suspended") void ac.resume();
    const t = ac.currentTime + 0.005;
    this.osc("square", 900, t, 0.06, this.sfxVol() * 0.35, this.sfxGain!);
  }

  playUiSuccess(): void {
    const ac = this.ensure();
    if (!ac || !this.save.data.sfxEnabled) return;
    if (ac.state === "suspended") void ac.resume();
    const t0 = ac.currentTime + 0.01;
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      const t = t0 + i * 0.09;
      this.osc("square", f, t, 0.14, this.sfxVol() * 0.45, this.sfxGain!);
    });
  }

  // --- Music — эмбиент отключён (низкочастотный фон убран по просьбе) ---
  startMenuMusic(): void {
    return;
  }

  startGameMusic(): void {
    return;
  }

  // --- Heartbeat — паника при близости огня (заменяет гул) ---
  private playHeartbeatOnce(panic: number): void {
    const ac = this.ensure();
    if (!ac || !this.save.data.sfxEnabled) return;
    if (ac.state === "suspended") void ac.resume();
    const t = ac.currentTime + 0.015;
    const vol = this.sfxVol() * (0.45 + panic * 0.35);
    // первый удар — низкий
    const o1 = ac.createOscillator();
    const g1 = ac.createGain();
    o1.type = "sine";
    o1.frequency.setValueAtTime(58 + panic * 12, t);
    g1.gain.setValueAtTime(vol, t);
    g1.gain.exponentialRampToValueAtTime(0.0008, t + 0.14);
    o1.connect(g1);
    g1.connect(this.sfxGain!);
    o1.start(t);
    o1.stop(t + 0.16);
    // лёгкий клик атаки
    this.noiseBurst(t, 0.02, vol * 0.06, this.sfxGain!, 1200);
    // второй удар через 0.18с чуть выше
    const t2 = t + 0.18;
    const o2 = ac.createOscillator();
    const g2 = ac.createGain();
    o2.type = "sine";
    o2.frequency.setValueAtTime(72 + panic * 14, t2);
    g2.gain.setValueAtTime(vol * 0.85, t2);
    g2.gain.exponentialRampToValueAtTime(0.0008, t2 + 0.12);
    o2.connect(g2);
    g2.connect(this.sfxGain!);
    o2.start(t2);
    o2.stop(t2 + 0.14);
  }

  private ensureHeartbeat(panic: number): void {
    if (this.heartbeatTimer !== null) return;
    this.lastHeartbeatPanic = panic;
    const tick = () => {
      if (!this.save.data.sfxEnabled || this.lastHeartbeatPanic <= 0) {
        this.stopHeartbeat();
        return;
      }
      this.playHeartbeatOnce(this.lastHeartbeatPanic);
      const next = 750 - this.lastHeartbeatPanic * 470;
      this.heartbeatTimer = window.setTimeout(tick, next) as unknown as number;
    };
    this.heartbeatTimer = window.setTimeout(tick, 80) as unknown as number;
  }

  private stopHeartbeat(): void {
    if (this.heartbeatTimer !== null) {
      clearTimeout(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    this.lastHeartbeatPanic = 0;
  }

  updateFireHum(gap: number): void {
    const ac = this.ensure();
    if (!ac) return;
    if (!this.save.data.sfxEnabled) {
      this.stopHeartbeat();
      return;
    }
    const warn = (CONFIG as any).firewall.warnGap ?? 620;
    const near = (CONFIG as any).juice.fireZoomNearGap ?? 260;
    if (gap >= warn) {
      this.stopHeartbeat();
      return;
    }
    const panic = Math.min(1, Math.max(0, (warn - gap) / (warn - near)));
    this.lastHeartbeatPanic = panic;
    if (this.heartbeatTimer === null) this.ensureHeartbeat(panic);
  }

  playRouletteTick(): void {
    const ac = this.ensure();
    if (!ac || !this.save.data.sfxEnabled) return;
    if (ac.state === "suspended") void ac.resume();
    const t = ac.currentTime + 0.005;
    this.osc("square", 1650, t, 0.025, this.sfxVol() * 0.42, this.sfxGain!);
    this.osc("square", 3200, t, 0.015, this.sfxVol() * 0.18, this.sfxGain!);
  }

  stopMusic(): void {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
    for (const n of this.musicNodes) {
      try {
        n.stop();
        n.disconnect();
      } catch {}
    }
    this.musicNodes = [];
    this.musicKind = null;
  }

  // для фонового обновления громкости извне
  sync(): void {
    if (!this.ctx) return;
    if (this.sfxGain) this.sfxGain.gain.value = this.save.data.sfxEnabled ? 1 : 0;
    if (this.musicGain) {
      const v = this.save.data.musicEnabled ? (CONFIG as any).sound.musicVolume ?? 0.08 : 0;
      this.musicGain.gain.value = v;
    }
  }
}
