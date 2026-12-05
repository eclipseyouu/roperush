# Rope Rush — Метрики исходного кода (CODE_METRICS)

Дата: 05.12.2026. Инструменты: TypeScript AST (`typescript`) + скрипт анализа.

## Общие показатели
| Показатель | Значение |
|---|---|
| Файлов `.ts` в `src/` | 38 |
| LOC (строки кода) | 12 089 |
| CLOC (комментарии) | 788 |
| Пустые строки | 1 746 |
| Функций/методов (именованных) | 454 |
| Суммарные строки функций | 12 719 |
| Средний размер функции | 28.02 строк |
| Максимальный размер функции | 682 строк |
| Дублирование (окна 6 строк) | 2.38% |

Средний размер функции: L_avg = L_total / N_functions = 12719 / 454 ≈ 28.02 строк.

## Цикломатическая сложность (ключевые функции)
| Функция | Размер (строк) | V(G) | Оценка |
|---|---|---|---|
| `PlayerBody.update` | 655 | 213 | Очень высокая |
| `Renderer.drawSolids` | 634 | 92 | Очень высокая |
| `Game.fixedUpdate` | 229 | 70 | Высокая |
| `EndlessLevel.spawnTemplate` | 321 | 46 | Высокая |
| `Renderer.drawMineBackground` | 293 | 45 | Высокая |
| `Game.frame` | 172 | 39 | Высокая |
| `Save.load` | 62 | 33 | Средняя |
| `RopeConstraint.solveRopeConstraint` | 68 | 20 | Средняя |

V(G) рассчитана по узлам решений AST (if/for/while/case/catch/тернарные/&&/||) + 1.

## Крупнейшие функции
| Функция | Строк | V(G) |
|---|---|---|
| `MainMenu.constructor` | 682 | 7 |
| `PlayerBody.update` | 655 | 213 |
| `Renderer.drawSolids` | 634 | 92 |
| `HatRenderer.drawHat` | 357 | 26 |
| `EndlessLevel.spawnTemplate` | 321 | 46 |
| `Renderer.drawMineBackground` | 293 | 45 |
| `Game.fixedUpdate` | 229 | 70 |

## Связанность (Coupling)
Fan-out (сколько модулей импортирует файл):
| Файл | Импортов |
|---|---|
| `core/Game.ts` | 24 |
| `ui/MainMenu.ts` | 15 |
| `render/Renderer.ts` | 10 |
| `cases/CaseOpener.ts` | 5 |

Fan-in (сколько модулей импортируют файл):
| Файл | Импортируют |
|---|---|
| `config.ts` | 26 |
| `level/types.ts` | 11 |
| `physics/PlayerBody.ts` | 8 |
| `core/Save.ts` | 7 |

Вывод: `Game` — самый связанный модуль (fan-out 24) и одновременно крупный, что подтверждает риск God Object. `config.ts` — общий центр констант (высокий fan-in ожидаем).

## Анализ
- Дублирование низкое (2.38%) — после рефакторинга дня 11.
- Средний размер функции 28 строк приемлем, но есть экстремальные методы (>600 строк, V(G) > 90).
- Наиболее проблемные участки: `PlayerBody.update`, `Renderer.drawSolids`, `Game.fixedUpdate` — кандидаты на Extract Method/Class.
