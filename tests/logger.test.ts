import { describe, it, expect } from "vitest";
import { Logger } from "../src/core/Logger";

describe("Logger.redact", () => {
  it("маскирует токены и пароли в тексте сообщения", () => {
    Logger.warning("auth token=SECRET123 password: qwerty");
    const out = Logger.export();
    expect(out).toContain("token=[REDACTED]");
    expect(out).toContain("password=[REDACTED]");
    expect(out).not.toContain("SECRET123");
    expect(out).not.toContain("qwerty");
  });

  it("не изменяет сообщения без секретов", () => {
    Logger.info("Run started");
    expect(Logger.export()).toContain("Run started");
  });
});
