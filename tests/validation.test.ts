import { describe, it, expect } from "vitest";
import {
  assertNonEmptyString,
  assertStringLength,
  assertFiniteNumber,
  assertInteger,
  assertBoolean,
  assertArray,
  assertEnum,
  assertUnique,
  validateSaveData,
} from "../src/core/Validation";
import { ValidationError } from "../src/core/Errors";

describe("assertNonEmptyString", () => {
  it("принимает непустую строку", () => {
    expect(assertNonEmptyString("miner_hat", "id")).toBe("miner_hat");
  });
  it("отклоняет пустую строку", () => {
    expect(() => assertNonEmptyString("", "id")).toThrow(ValidationError);
  });
  it("отклоняет строку из пробелов", () => {
    expect(() => assertNonEmptyString("   ", "id")).toThrow(/пустое/);
  });
});

describe("assertStringLength", () => {
  it("принимает длину в диапазоне", () => {
    expect(assertStringLength("abc", "f", 1, 5)).toBe("abc");
  });
  it("отклоняет слишком короткую строку", () => {
    expect(() => assertStringLength("a", "f", 2, 5)).toThrow(ValidationError);
  });
  it("отклоняет слишком длинную строку", () => {
    expect(() => assertStringLength("abcdef", "f", 2, 5)).toThrow(/длина/);
  });
  it("отклоняет не-строку", () => {
    expect(() => assertStringLength(42, "f", 1, 5)).toThrow(ValidationError);
  });
});

describe("assertFiniteNumber", () => {
  it("принимает число в диапазоне", () => {
    expect(assertFiniteNumber(5, "coins", 0, 10)).toBe(5);
  });
  it("принимает граничные значения", () => {
    expect(assertFiniteNumber(0, "coins", 0, 10)).toBe(0);
    expect(assertFiniteNumber(10, "coins", 0, 10)).toBe(10);
  });
  it("отклоняет значение ниже диапазона", () => {
    expect(() => assertFiniteNumber(-1, "coins", 0, 10)).toThrow(ValidationError);
  });
  it("отклоняет значение выше диапазона", () => {
    expect(() => assertFiniteNumber(11, "coins", 0, 10)).toThrow(/диапазон/);
  });
  it("отклоняет NaN и не-число", () => {
    expect(() => assertFiniteNumber(NaN, "coins", 0, 10)).toThrow(ValidationError);
    expect(() => assertFiniteNumber("5", "coins", 0, 10)).toThrow(ValidationError);
  });
});

describe("assertInteger / assertBoolean / assertArray", () => {
  it("принимает целое", () => {
    expect(assertInteger(3, "n", 0, 10)).toBe(3);
  });
  it("отклоняет дробное", () => {
    expect(() => assertInteger(2.5, "n", 0, 10)).toThrow(/не целое/);
  });
  it("проверяет boolean", () => {
    expect(assertBoolean(true, "flag")).toBe(true);
    expect(() => assertBoolean(1, "flag")).toThrow(ValidationError);
  });
  it("проверяет массив", () => {
    expect(assertArray([], "arr")).toEqual([]);
    expect(() => assertArray({}, "arr")).toThrow(ValidationError);
  });
});

describe("assertEnum / assertUnique", () => {
  it("принимает допустимое значение", () => {
    expect(assertEnum("common", ["common", "rare"], "rarity")).toBe("common");
  });
  it("отклоняет недопустимое значение", () => {
    expect(() => assertEnum("epic", ["common", "rare"], "rarity")).toThrow(ValidationError);
  });
  it("отклоняет не-строковое значение", () => {
    expect(() => assertEnum(42, ["common", "rare"], "rarity")).toThrow(ValidationError);
  });
  it("принимает уникальный массив", () => {
    expect(() => assertUnique([1, 2, 3], "arr")).not.toThrow();
  });
  it("отклоняет дубликаты", () => {
    expect(() => assertUnique([1, 1], "arr")).toThrow(/повторяющиеся/);
  });
});

describe("validateSaveData", () => {
  const valid = () => ({
    bestM: 142,
    coins: 37,
    dailyIndex: 2,
    runCount: 5,
    streak: 3,
    hatsOwned: ["miner_hat", "baseball_cap"],
    taskIds: [],
    taskProg: [],
    taskClaimed: [],
    weeklyProg: [],
    weeklyClaimed: [],
    hat: "miner_hat",
  });

  it("принимает корректное сохранение", () => {
    expect(() => validateSaveData(valid())).not.toThrow();
  });
  it("отклоняет строковый bestM", () => {
    const data = valid();
    (data as any).bestM = "abc";
    expect(() => validateSaveData(data)).toThrow(ValidationError);
  });
  it("отклоняет отрицательный coins", () => {
    const data = valid();
    data.coins = -5;
    expect(() => validateSaveData(data)).toThrow(ValidationError);
  });
  it("отклоняет отсутствие массива", () => {
    const data = valid();
    delete (data as any).hatsOwned;
    expect(() => validateSaveData(data)).toThrow(ValidationError);
  });
  it("удаляет дубликаты hatsOwned", () => {
    const data = valid();
    data.hatsOwned = ["miner_hat", "miner_hat"];
    validateSaveData(data);
    expect(data.hatsOwned).toEqual(["miner_hat"]);
  });
});
