# Rope Rush — Отчёт о модульных тестах (UNIT_TEST_REPORT)

Дата: 03.12.2026. Инструмент: Vitest 2.1.9, окружение `node`.

## 1. Выбранные для автоматизации функции

| ID | Функция | Модуль | Назначение | Причина автоматизации |
|---|---|---|---|---|
| UT-01 | `assertNonEmptyString` | `core/Validation.ts` | Проверка обязательной строки | Много негативных случаев |
| UT-02 | `assertStringLength` | `core/Validation.ts` | Проверка длины строки | Граничные значения |
| UT-03 | `assertFiniteNumber` | `core/Validation.ts` | Проверка числа и диапазона | Возможны NaN/границы |
| UT-04 | `assertInteger`, `assertBoolean`, `assertArray`, `assertEnum`, `assertUnique` | `core/Validation.ts` | Проверка типов/структур/уникальности | Критично для сохранения |
| UT-05 | `validateSaveData` | `core/Validation.ts` | Бизнес-валидация сейва | Критично для данных игрока |
| UT-06 | `GameError`/`toUserMessage`/`guard` | `core/Errors.ts` | Иерархия исключений, безопасный текст, try/catch/finally | Критично для устойчивости |
| UT-07 | `solveRopeConstraint` | `rope/RopeConstraint.ts` | Ограничение верёвки и проекция скорости | Ядро физики, высокий риск ошибок |
| UT-08 | `todayKey`, `yesterdayKey` | `core/Save.ts` | Формирование дат ежедневных наград | Логика стриков |

## 2. Тестовые файлы
- `tests/validation.test.ts` — 25 тестов.
- `tests/errors.test.ts` — 8 тестов.
- `tests/rope.test.ts` — 5 тестов.
- `tests/save.test.ts` — 5 тестов.

Итого: **4 файла, 43 теста**, покрыто **8 функций** (требование: ≥10 тестов, ≥5 функций).

## 3. Результаты выполнения
| Показатель | Значение |
|---|---|
| Test Files | 4 passed |
| Tests | 43 passed |
| Duration | ~0.9 s |

| ID | Проверяемая функция | Ожидаемый результат | Фактический результат | Статус |
|---|---|---|---|---|
| UT-01 | assertNonEmptyString | Пустая/пробельная строка → ValidationError | Ошибка выброшена | Passed |
| UT-02 | assertStringLength | Длина вне диапазона → ошибка | Ошибка выброшена | Passed |
| UT-03 | assertFiniteNumber | NaN/вне диапазона → ошибка | Ошибка выброшена | Passed |
| UT-04 | assertInteger/Boolean/Array/Enum/Unique | Некорректный тип/дубли → ошибка | Ошибка выброшена | Passed |
| UT-05 | validateSaveData | Корректный сейв — без ошибок; битый — ошибка | Совпало | Passed |
| UT-06 | toUserMessage/guard | Безопасный текст; fallback при ошибке | Совпало | Passed |
| UT-07 | solveRopeConstraint | Дистанция ≤ длины; скорость сохраняется | Совпало | Passed |
| UT-08 | todayKey/yesterdayKey | Формат YYYY-MM-DD; вчерашняя дата | Совпало | Passed |

## 4. Найденные и исправленные проблемы тестов
При первом запуске 2 теста упали: ожидание проверяло пользовательский текст (`userMessage`),
тогда как `toThrow(regex)` сопоставляет техническое `message`. Ожидания исправлены на технический
текст (`/пустое/`, `/не целое/`); после повторного запуска — 43/43 Passed. Код проекта корректен,
ошибка была в тестовых ожиданиях.

## 5. Вывод
Настроен Vitest, разработано 43 автоматических теста на реальные функции проекта. Все тесты проходят.
Тесты изолированы (node-окружение, без DOM), воспроизводимы и пригодны для CI.
