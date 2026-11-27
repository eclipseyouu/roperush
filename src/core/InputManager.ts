const PREVENT_DEFAULT_KEYS = new Set([
  "Space",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
]);

export class InputManager {
  private pressedThisFrame = new Set<string>();
  private pointerHeld = false;
  private spaceHeld = false;
  private hookPressCount = 0;

  constructor(private surface: HTMLCanvasElement) {
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    window.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("pointercancel", this.onPointerUp);
    window.addEventListener("contextmenu", this.onContextMenu);
    window.addEventListener("touchmove", this.onTouchMove, { passive: false });
    window.addEventListener("touchstart", this.onTouchMove, { passive: false });
    window.addEventListener("gesturestart", this.onGesture as EventListener);
    window.addEventListener("gesturechange", this.onGesture as EventListener);
  }

  wasPressed(code: string): boolean {
    return this.pressedThisFrame.has(code);
  }

  hookHeld(): boolean {
    return this.pointerHeld || this.spaceHeld;
  }

  hookPressSeq(): number {
    return this.hookPressCount;
  }

  endFrame(): void {
    this.pressedThisFrame.clear();
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (PREVENT_DEFAULT_KEYS.has(e.code)) e.preventDefault();
    if (e.repeat) return;
    this.pressedThisFrame.add(e.code);
    if (e.code === "Space") {
      this.spaceHeld = true;
      this.hookPressCount++;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (e.code === "Space") this.spaceHeld = false;
  };

  private onBlur = (): void => {
    this.pressedThisFrame.clear();
    this.pointerHeld = false;
    this.spaceHeld = false;
  };

  private onPointerDown = (e: PointerEvent): void => {
    if (e.target !== this.surface) return;
    if (e.button !== 0 && e.pointerType === "mouse") return;
    this.pointerHeld = true;
    this.hookPressCount++;
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    this.pointerHeld = false;
  };

  private onContextMenu = (e: Event): void => {
    e.preventDefault();
  };

  private onTouchMove = (e: TouchEvent): void => {
    if (e.target !== this.surface) return;
    e.preventDefault();
  };

  private onGesture = (e: Event): void => {
    e.preventDefault();
  };
}
