import { Logger } from "./Logger";

// Коды категорий ошибок приложения
export type ErrorCode =
  | "VALIDATION"
  | "DATA"
  | "STORAGE"
  | "NOT_FOUND"
  | "UNKNOWN";

/**
 * Базовый класс исключений приложения.
 * technical — техническое описание (для журнала), userMessage — безопасный текст для пользователя.
 */
export class GameError extends Error {
  readonly code: ErrorCode;
  readonly userMessage: string;

  constructor(code: ErrorCode, technical: string, userMessage: string) {
    super(technical);
    this.name = new.target.name;
    this.code = code;
    this.userMessage = userMessage;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/** Ошибки проверки входных данных и бизнес-правил */
export class ValidationError extends GameError {
  constructor(technical: string, userMessage = "Некорректные входные данные") {
    super("VALIDATION", technical, userMessage);
  }
}

/** Ошибки структуры данных (например, повреждённое сохранение) */
export class DataError extends GameError {
  constructor(technical: string, userMessage = "Данные повреждены") {
    super("DATA", technical, userMessage);
  }
}

/** Ошибки сохранения/хранилища (localStorage) */
export class StorageError extends GameError {
  constructor(technical: string, userMessage = "Не удалось сохранить данные") {
    super("STORAGE", technical, userMessage);
  }
}

/** Запрашиваемый объект не найден (шляпа, задание, якорь) */
export class NotFoundError extends GameError {
  constructor(technical: string, userMessage = "Объект не найден") {
    super("NOT_FOUND", technical, userMessage);
  }
}

/** Безопасный текст для пользователя: технические детали не раскрываются */
export function toUserMessage(e: unknown): string {
  if (e instanceof GameError) return e.userMessage;
  return "Произошла ошибка. Попробуйте ещё раз.";
}

/**
 * Обёртка выполнения операции: try/catch/finally с записью в журнал.
 * Возвращает результат fn() либо fallback при ошибке.
 */
export function guard<T>(context: string, fn: () => T, fallback?: T): T | undefined {
  try {
    return fn();
  } catch (e) {
    if (e instanceof GameError) {
      Logger.warning(`${context}: ${e.code} — ${e.message}`);
    } else {
      const msg = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
      Logger.error(`${context}: ${msg}`);
    }
    return fallback;
  } finally {
    Logger.debug(`${context}: завершено`);
  }
}