# Rope Rush — Отчёт об инспекции кода (CODE_REVIEW_REPORT)

Дата: 04.12.2026. Базовый коммит инспекции: `76d30eb`. Инструмент: ESLint 9 + typescript-eslint.

## 1. Проверенные файлы
`src/core/Game.ts`, `src/core/Save.ts`, `src/core/Logger.ts`, `src/core/Validation.ts`,
`src/core/Errors.ts`, `src/level/EndlessLevel.ts`, `src/physics/PlayerBody.ts`,
`src/render/VisualRope.ts`, `src/ui/MainMenu.ts`, `src/main.ts` — 10 файлов (требование ≥5).

## 2. Чек-лист
Использован `docs/CODE_REVIEW_CHECKLIST.md` (35 пунктов, 10 категорий).
Итог: выполнено 24, не выполнено 9, не применимо 2.

## 3. Обнаруженные проблемы
| ID | Файл | Проблема | Категория | Приоритет | Статус |
|---|---|---|---|---|---|
| CR-01 | EndlessLevel.ts | 8 копий цикла `indexOf/splice` в `pruneBehind` | Дублирование | Высокий | Исправлено |
| CR-02 | EndlessLevel.ts | Отладочный `console.log` в продакшене | Читаемость | Средний | Исправлено |
| CR-03 | Save.ts | `load()` — длинный метод с миграциями | Long Method | Средний | Исправлено |
| CR-04 | Save.ts | Сложная вложенная миграция шляп | Читаемость | Средний | Исправлено |
| CR-05 | Game.ts | `(CONFIG as any).revive?.x ?? N` — магические fallback-числа | Magic Number | Средний | Исправлено |
| CR-06 | MainMenu.ts | Мёртвый `openSkins`, скрытый `@ts-ignore` | Неиспользуемый код | Средний | Исправлено |
| CR-07 | EndlessLevel/PlayerBody/VisualRope | `let` для неизменяемых переменных (prefer-const) | Читаемость | Низкий | Исправлено |
| CR-08 | Game.ts / MainMenu.ts / Renderer.ts | God Object (огромные классы) | Архитектура | Высокий | Открыто |
| CR-09 | Game.ts | Long Method (`frame`, `finishRun`) | Читаемость | Средний | Открыто |
| CR-10 | Многие файлы | `any` (296 предупреждений) | Типобезопасность | Средний | Частично |
| CR-11 | Renderer.ts / EndlessLevel.ts | Магические числа визуала/спавна | Magic Number | Низкий | Открыто |
| CR-12 | EndlessLevel.ts | Глубокая вложенность при очистке тоннеля | Читаемость | Низкий | Открыто |

Почему это проблемы: CR-01/CR-03/CR-04 повышают риск рассинхронизации при изменении логики;
CR-02 засоряет консоль; CR-05/CR-07 снижают надёжность и читаемость; CR-06 — мёртвый код,
скрытый подавлением ошибки; CR-08/CR-09/CR-10 затрудняют поддержку и тестирование.

## 4. Результаты статического анализа (ESLint)
- Конфигурация: `eslint.config.js`, `@eslint/js` + `typescript-eslint`, `no-explicit-any: warn`,
  `no-console: warn`, `no-empty` с `allowEmptyCatch`, `no-undef` отключён для TypeScript.
- **До рефакторинга:** 300 проблем — **4 ошибки**, 296 предупреждений (exit code 1).
- **После рефакторинга:** 287 проблем — **0 ошибок**, 287 предупреждений (exit code 0).

Разбор ключевых замечаний:
| Замечание | Оценка | Действие |
|---|---|---|
| `prefer-const` (4) | Реальная ошибка стиля | Исправлено |
| `ban-ts-comment` (`@ts-ignore`) | Скрывал мёртвый код | Код удалён |
| `no-console` (EndlessLevel) | Отладочный вывод | Удалён |
| `no-explicit-any` (много) | Технический долг, не баг | Частично, остальное — в план |
| `no-empty` (catch) | Осознанные пустые catch | `allowEmptyCatch` |

## 5. Классификация и приоритеты
- **Высокий:** CR-01 (исправлено), CR-08 (открыто, крупный рефакторинг).
- **Средний:** CR-02…CR-06, CR-09, CR-10.
- **Низкий:** CR-07, CR-11, CR-12.

## 6. Предложения
1. Постепенно разбить `Game`/`MainMenu`/`Renderer` на подсистемы (Extract Class) — отдельный этап.
2. Заменить `any` на конкретные типы в местах с `CONFIG as any`.
3. Вынести оставшиеся визуальные магические числа в `config.ts`.
4. Покрыть `Save` (миграции/persist) unit-тестами с моком `localStorage`.
