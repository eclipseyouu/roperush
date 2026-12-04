# Rope Rush — Отчёт о рефакторинге (REFACTORING_REPORT)

Дата: 04.12.2026. Ветка: `refactor/code-quality`. Базовый коммит: `76d30eb`.

## 1. Цель
Улучшить читаемость и поддерживаемость кода, не изменяя внешнее поведение игры.

## 2. Выполненные изменения (5 проблем, 4 приёма)

### R-01. Устранение дублирования в `pruneBehind` (EndlessLevel.ts)
**Приём:** Extract Method / Remove Duplicate Code.
Было: 8 одинаковых циклов `indexOf` + `splice` для разных массивов.
Стало: один хелпер `removeAll(arr, items)`.
```ts
function removeAll<T>(arr: T[], items: readonly T[]): void {
  if (items.length === 0) return;
  const set = new Set(items);
  for (let i = arr.length - 1; i >= 0; i--) {
    if (set.has(arr[i])) arr.splice(i, 1);
  }
}
// ...
removeAll(this.level.anchors, first.anchors);
removeAll(this.level.solids, first.solids);
removeAll(this.level.tunnels as Tunnel[], first.tunnels);
```

### R-02. Удаление отладочного `console.log` (EndlessLevel.ts)
**Приём:** Remove Debug Code. Каждый спавн чанка писал в консоль; строка удалена.

### R-03. Extract Method: миграция индекса заданий (Save.ts)
**Приём:** Extract Method. Из длинного `load()` выделен `migrateDailyIndex(data)`
(подбор индекса по `taskIds` для старых сохранений).

### R-04. Extract Method: миграция шляп (Save.ts)
**Приём:** Extract Method. Из `load()` выделен `migrateHats(data)`:
фильтрация удалённых шляп, гарантия `miner_hat`, снятие невалидной, дедупликация.

### R-05. Замена магических fallback-чисел (Game.ts)
**Приём:** Replace Magic Number with Constant / Simplify Conditional.
Было: `(CONFIG as any).revive?.minMeters ?? 10`, `?.invulnSec ?? 1.0`, `?.pushBack ?? 520`,
`?.checkpointDelay ?? 1.0`.
Стало: типизированные `CONFIG.revive.minMeters`, `CONFIG.revive.invulnSec`,
`CONFIG.revive.pushBack`, `CONFIG.revive.checkpointDelay`.

### R-06. Удаление мёртвого кода (MainMenu.ts)
**Приём:** Remove Dead Code. Приватный `openSkins()` не использовался и был скрыт
`@ts-ignore`; метод удалён (используется только `renderSkins()`).

### R-07. prefer-const (EndlessLevel, PlayerBody, VisualRope)
**Приём:** Simplify / Code Style. `let` заменён на `const` для неизменяемых переменных.

## 3. Изменённые файлы
`src/level/EndlessLevel.ts`, `src/core/Save.ts`, `src/core/Game.ts`,
`src/ui/MainMenu.ts`, `src/physics/PlayerBody.ts`, `src/render/VisualRope.ts`,
`eslint.config.js`, `package.json`.

## 4. Сравнение до/после
| Показатель | До | После |
|---|---|---|
| Ошибки ESLint | 4 | 0 |
| Предупреждения ESLint | 296 | 287 |
| Всего замечаний | 300 | 287 |
| Дублирующиеся циклы в pruneBehind | 8 | 1 (хелпер) |
| Отладочные console.log | 1 | 0 |
| Мёртвый код (openSkins) | 1 | 0 |
| Неуспешные тесты | 0 | 0 |

## 5. Проверка после рефакторинга
- `npm run typecheck` — без ошибок.
- `npm run test:run` — 43/43 passed.
- `npm run build` — успешно.
- `npx eslint src` — 0 ошибок.
- Ручная проверка основных сценариев (запуск, забег, хук/свинг, смерть/рестарт) — без изменений.

## 6. Оставшиеся проблемы
- God Object (`Game`, `MainMenu`, `Renderer`) — требует отдельного крупного этапа.
- Long Method (`Game.frame`, `finishRun`) — высокий риск при разбиении, вынесено в план.
- `any` (287 предупреждений) — постепенная типизация.
- Магические числа визуала — вынести в `config.ts` при следующей правке рендера.

## 7. Вывод
Внешнее поведение сохранено (43 теста и сборка проходят), устранены дублирование, мёртвый код,
отладочный вывод и магические числа в ключевых модулях; ESLint-ошибки сведены к нулю.
