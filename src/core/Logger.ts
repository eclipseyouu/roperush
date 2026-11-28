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
    window.addEventListener("error", (e) => {
      this.error(`window.error: ${e.message ?? String(e.error)}`);
    });
    window.addEventListener("unhandledrejection", (e) => {
      this.error(`unhandledrejection: ${this.safeString(e.reason)}`);
    });
    window.addEventListener("beforeunload", () => {
      this.info("Application closed");
      this.flush();
    });
    // Для ручной проверки через DevTools
    (window as any).__ROPE_LOGS__ = () => this.export();
  }

  private safeString(v: unknown): string {
    if (v instanceof Error) return `${v.name}: ${v.message}`;
    if (typeof v === "object" && v !== null) {
      try {
        return JSON.stringify(v, (k, val) => (SENSITIVE_KEY.test(k) ? "[REDACTED]" : val));
      } catch {
        return "[object]";
      }
    }
    return String(v);
  }

  private log(level: LogLevel, message: string): void {
    if (!CONFIG.logging.enabled) return;
    if (LEVEL_ORDER[level] < LEVEL_ORDER[this.minLevel]) return;
    const entry: LogEntry = { t: timestamp(), level, msg: message };
    this.entries.push(entry);
    if (this.entries.length > CONFIG.logging.maxEntries) {
      this.entries.splice(0, this.entries.length - CONFIG.logging.maxEntries);
    }
    if (CONFIG.logging.console) {
      const line = `${entry.t} ${level} ${message}`;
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
