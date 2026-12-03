import { describe, it, expect } from "vitest";
import {
  GameError,
  ValidationError,
  DataError,
  StorageError,
  NotFoundError,
  toUserMessage,
  guard,
} from "../src/core/Errors";

describe("иерархия исключений", () => {
  it("ValidationError имеет код VALIDATION и безопасный текст", () => {
    const e = new ValidationError("bestM: не число", "Некорректные данные");
    expect(e).toBeInstanceOf(GameError);
    expect(e).toBeInstanceOf(Error);
    expect(e.code).toBe("VALIDATION");
    expect(e.message).toBe("bestM: не число");
    expect(e.userMessage).toBe("Некорректные данные");
  });
  it("DataError / StorageError / NotFoundError имеют свои коды", () => {
    expect(new DataError("x").code).toBe("DATA");
    expect(new StorageError("x").code).toBe("STORAGE");
    expect(new NotFoundError("x").code).toBe("NOT_FOUND");
  });
});

describe("toUserMessage", () => {
  it("возвращает userMessage для GameError", () => {
    expect(toUserMessage(new NotFoundError("internal", "Шляпа не найдена"))).toBe("Шляпа не найдена");
  });
  it("скрывает технические детали для обычной ошибки", () => {
    expect(toUserMessage(new Error("TypeError: secret stack"))).toBe(
      "Произошла ошибка. Попробуйте ещё раз."
    );
  });
  it("обрабатывает не-Error значения", () => {
    expect(toUserMessage("boom")).toBe("Произошла ошибка. Попробуйте ещё раз.");
  });
});

describe("guard", () => {
  it("возвращает результат функции", () => {
    expect(guard("ok", () => 42)).toBe(42);
  });
  it("возвращает fallback при GameError", () => {
    const res = guard(
      "fail",
      () => {
        throw new ValidationError("bad", "Некорректно");
      },
      0
    );
    expect(res).toBe(0);
  });
  it("возвращает fallback при неожиданной ошибке", () => {
    const res = guard(
      "boom",
      () => {
        throw new Error("unexpected");
      },
      "fallback"
    );
    expect(res).toBe("fallback");
  });
});
