import { CONFIG } from "../config";

// Уровни журналирования в порядке возрастания важности
export type LogLevel = "DEBUG" | "INFO" | "WARNING" | "ERROR" | "CRITICAL";

const LEVEL_ORDER: Record<LogLevel, number> = {
  DEBUG: 10,
  INFO: 20,
  WARNING: 30,
  ERROR: 40,
  CRITICAL: 50,
};

interface LogEntry {
  t: string;
  level: LogLevel;
  msg: string;
}

// Ключи, значения которых нельзя писать в журнал (безопасность)
const SENSITIVE_KEY = /(token|password|passwd|secret|auth|bearer|cookie|session)/i;

function two(n: number): string {
  return String(n).padStart(2, "0");
}

/** Локальная метка времени вида 2026-11-28 10:15:32 */
function timestamp(d = new Date()): string {
  return (
    `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ` +
    `${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`
  );
}

class LoggerImpl {
  private entries: LogEntry[] = [];
  private started = false;
  private minLevel: LogLevel = (CONFIG.logging.minLevel as LogLevel) ?? "DEBUG";

  /** Инициализация: подписка на глобальные ошибки, стартовое сообщение */
  init(): void {
    if (this.started) return;
    this.started = true;
    this.loadPersisted();
    this.info("Application started");
    // Глобальные обработчики error/unhandledrejection намеренно не дублируются здесь:
    // они уже установлены в main.ts, иначе каждое исключение попадало бы в журнал дважды.
    window.addEventListener("beforeunload", () => {
      this.info("Application closed");
      this.flush();
    });
    // Для ручной проверки через DevTools
    (window as any).__ROPE_LOGS__ = () => this.export();
  }

  // Маскировка конфиденциальных значений в тексте сообщения (token=..., password: ...)
  private redact(message: string): string {
    if (!SENSITIVE_KEY.test(message)) return message;
    return message.replace(
      /(token|password|passwd|secret|auth|bearer|cookie|session)\s*[:=]\s*\S+/gi,
      "$1=[REDACTED]"
    );
  }

  private log(level: LogLevel, message: string): void {
    if (!CONFIG.logging.enabled) return;
    if (LEVEL_ORDER[level] < LEVEL_ORDER[this.minLevel]) return;
    const safeMessage = this.redact(message);
    const entry: LogEntry = { t: timestamp(), level, msg: safeMessage };
    this.entries.push(entry);
    if (this.entries.length > CONFIG.logging.maxEntries) {
      this.entries.splice(0, this.entries.length - CONFIG.logging.maxEntries);
    }
    if (CONFIG.logging.console) {
      const line = `${entry.t} ${level} ${safeMessage}`;
      if (level === "ERROR" || level === "CRITICAL") console.error(line);
      else if (level === "WARNING") console.warn(line);
      else console.log(line);
    }
    // Постоянное хранилище — localStorage (переживает перезагрузку)
    this.flush();
  }

  flush(): void {
    try {
      localStorage.setItem(CONFIG.logging.storageKey, JSON.stringify(this.entries));
    } catch {
      // квота/приватный режим — журнал остаётся только в памяти
    }
  }

  private loadPersisted(): void {
    try {
      const raw = localStorage.getItem(CONFIG.logging.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) this.entries = parsed.slice(-CONFIG.logging.maxEntries);
    } catch {
      this.entries = [];
    }
  }

  debug(msg: string): void { this.log("DEBUG", msg); }
  info(msg: string): void { this.log("INFO", msg); }
  warning(msg: string): void { this.log("WARNING", msg); }
  error(msg: string): void { this.log("ERROR", msg); }
  critical(msg: string): void { this.log("CRITICAL", msg); }

  /** Содержимое журнала в виде текста (формат application.log) */
  export(): string {
    return this.entries.map((e) => `${e.t} ${e.level} ${e.msg}`).join("\n");
  }

  /** Скачать журнал как файл application.log */
  download(): void {
    try {
      const blob = new Blob([this.export()], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = CONFIG.logging.fileName;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      /* нет DOM — ничего не делаем */
    }
  }
}

export const Logger = new LoggerImpl();
