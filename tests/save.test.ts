import { describe, it, expect } from "vitest";
import { todayKey, yesterdayKey } from "../src/core/Save";

describe("todayKey", () => {
  it("форматирует дату как YYYY-MM-DD", () => {
    expect(todayKey(new Date(2026, 0, 5))).toBe("2026-01-05");
  });
  it("дополняет месяц и день нулями", () => {
    expect(todayKey(new Date(2026, 8, 9))).toBe("2026-09-09");
  });
  it("возвращает строку формата 10 символов", () => {
    expect(todayKey()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});

describe("yesterdayKey", () => {
  it("возвращает дату предыдущего дня", () => {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    expect(yesterdayKey()).toBe(todayKey(d));
  });
  it("отличается от todayKey", () => {
    expect(yesterdayKey()).not.toBe(todayKey());
  });
});
