import { ValidationError } from "./Errors";

// Валидация входных и хранимых данных. При нарушении правил бросает ValidationError
// с техническим сообщением (в журнал) и безопасным текстом (пользователю).

export function assertNonEmptyString(v: unknown, field: string): string {
  if (typeof v !== "string" || v.trim().length === 0) {
    throw new ValidationError(`${field}: пустое значение`, `Поле «${field}» обязательно для заполнения`);
  }
  return v;
}

export function assertStringLength(v: unknown, field: string, min: number, max: number): string {
  if (typeof v !== "string") {
    throw new ValidationError(`${field}: ожидается string, получено ${typeof v}`, `Поле «${field}» некорректно`);
  }
  if (v.length < min || v.length > max) {
    throw new ValidationError(
      `${field}: длина ${v.length} вне диапазона [${min}, ${max}]`,
      `Поле «${field}»: допустимая длина ${min}–${max} символов`
    );
  }
  return v;
}

export function assertFiniteNumber(v: unknown, field: string, min: number, max: number): number {
  if (typeof v !== "number" || !Number.isFinite(v)) {
    throw new ValidationError(`${field}: ожидается конечное число, получено ${String(v)}`, `Поле «${field}» должно быть числом`);
  }
  if (v < min || v > max) {
    throw new ValidationError(`${field}: ${v} вне диапазона [${min}, ${max}]`, `Поле «${field}» вне допустимого диапазона`);
  }
  return v;
}

export function assertInteger(v: unknown, field: string, min: number, max: number): number {
  const n = assertFiniteNumber(v, field, min, max);
  if (!Number.isInteger(n)) {
    throw new ValidationError(`${field}: ${n} не целое`, `Поле «${field}» должно быть целым числом`);
  }
  return n;
}

export function assertBoolean(v: unknown, field: string): boolean {
  if (typeof v !== "boolean") {
    throw new ValidationError(`${field}: ожидается boolean, получено ${typeof v}`, `Поле «${field}» некорректно`);
  }
  return v;
}

export function assertArray(v: unknown, field: string): unknown[] {
  if (!Array.isArray(v)) {
    throw new ValidationError(`${field}: ожидается массив, получено ${typeof v}`, "Некорректная структура сохранения");
  }
  return v;
}

export function assertEnum<T extends string>(v: unknown, allowed: readonly T[], field: string): T {
  if (typeof v !== "string" || !allowed.includes(v as T)) {
    throw new ValidationError(`${field}: недопустимое значение ${String(v)}`, `Недопустимое значение поля «${field}»`);
  }
  return v as T;
}

export function assertUnique<T>(arr: readonly T[], field: string): void {
  if (new Set(arr).size !== arr.length) {
    throw new ValidationError(`${field}: повторяющиеся значения`, "Обнаружены повторяющиеся значения");
  }
}

/**
 * Бизнес-валидация сохранения игрока: типы, диапазоны, структура и уникальность.
 * Вызывается при загрузке; при нарушении бросает ValidationError.
 */
export function validateSaveData(data: Record<string, unknown>): void {
  assertFiniteNumber(data.bestM, "bestM", 0, 1_000_000_000);
  assertFiniteNumber(data.coins, "coins", 0, 1_000_000_000_000);
  assertInteger(data.dailyIndex, "dailyIndex", 0, 20);
  assertInteger(data.runCount, "runCount", 0, 1_000_000_000);
  assertInteger(data.streak, "streak", 0, 10_000);

  assertArray(data.hatsOwned, "hatsOwned");
  assertArray(data.taskIds, "taskIds");
  assertArray(data.taskProg, "taskProg");
  assertArray(data.taskClaimed, "taskClaimed");
  assertArray(data.weeklyProg, "weeklyProg");
  assertArray(data.weeklyClaimed, "weeklyClaimed");

  if (data.hat !== null && typeof data.hat !== "string") {
    throw new ValidationError("hat: ожидается string|null", "Некорректное сохранение");
  }
  const owned = [...new Set(data.hatsOwned as string[])];
  assertUnique(owned, "hatsOwned");
  (data as { hatsOwned?: string[] }).hatsOwned = owned;
}