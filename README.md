# Rope Rush

Браузерная 2D пиксельная аркада с физикой верёвки: раскачивайся между крюками, набирай скорость
и отпускай верёвку в нужный момент. Цель — пройти как можно дальше, уходя от стены огня.

**Версия:** 1.0.0 · **Платформа:** браузер (ПК и мобильные, landscape-first) · **Площадка:** Яндекс Игры

## Возможности
- Однотаповое управление: хук → свинг → отпускание → полёт.
- Бесконечный процедурный уровень: трамплины, кольца, подвижные платформы, тоннели, стена огня.
- Монеты, кейсы, 10 шляп, гардероб, ежедневные и недельные задания.
- Магнит и возрождение за rewarded-рекламу, сохранение прогресса, рекорд и лидерборд.

## Технологии
TypeScript, Canvas 2D, Vite, Web Audio API, localStorage, Yandex Games SDK (за флагом).
Без игровых движков и runtime-зависимостей. Тесты — Vitest, CI — GitHub Actions.

## Структура проекта
```
src/
  config.ts    все тюнинг-константы
  main.ts      точка входа
  core/        Game, InputManager, Save, Quests, Sound, Yandex, Ads, Logger, Errors, Validation
  physics/     PlayerBody, Collision
  rope/        RopeConstraint
  systems/     HookSystem, FireWallSystem, TensionSystem, CameraController, TunnelDarkZoneController
  level/       Level01, EndlessLevel, types
  render/      Renderer, Effects, VisualRope
  hats/        HatManager, HatRenderer
  cases/       CaseOpener, EliteCaseManager, RouletteSpinnerManager
  ui/          MainMenu, DeathScreen, Hud, CaseShopUI, DebugUI
docs/          проектная и пользовательская документация
tests/         автотесты Vitest
.github/       CI (GitHub Actions)
```

## Системные требования
- Node.js ≥ 18 (проверено на 24.18.0), npm ≥ 9 (проверено на 11.16.0).
- Современный браузер (Edge/Chrome/Firefox). База данных не требуется.

## Быстрый старт
```bash
npm install
npm run dev        # http://localhost:5173/
```
Доступ с телефона: `npm run dev -- --host`.

Сборка и тесты:
```bash
npm run build      # tsc --noEmit && vite build
npm run preview    # предпросмотр production-сборки
npm run test:run   # автотесты (47)
npm run test:coverage
npm run lint
```

## Документация
- [Руководство пользователя](docs/USER_GUIDE.md)
- [Инструкция по установке](docs/INSTALLATION_GUIDE.md)
- [Устранение неполадок](docs/TROUBLESHOOTING.md)
- [Git Workflow](docs/GIT_WORKFLOW.md)
- [Release Notes](docs/RELEASE_NOTES.md)
- [CHANGELOG](CHANGELOG.md)
- [Техническая документация](docs/TECHNICAL_DESIGN.md), [физика](docs/PHYSICS.md), [дизайн](docs/GAME_DESIGN.md)
- [Стандарты кодирования](docs/CODING_STANDARDS.md)

## Публикация
- GitHub Pages: https://eclipseyouu.github.io/roperush/
- GitHub Release: https://github.com/eclipseyouu/roperush/releases/tag/v1.0.0
