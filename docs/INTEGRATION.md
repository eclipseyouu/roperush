# Rope Rush — Интеграция модулей и точка входа

Документ описывает, как отдельные программные модули объединяются в единую работающую систему
(результат дня 5 практики).

## Точка входа

`src/main.ts` — единственная точка запуска приложения:

1. Создаёт `InputManager` (единые события mouse/touch/keyboard).
2. Создаёт `Renderer` на `canvas` и `Save` (localStorage).
3. Создаёт `GameManager` (класс `Game`), передавая ему уровень, ввод, рендер и сохранение.
4. Запускает игровой цикл `requestAnimationFrame` (аккумулятор → N × `fixedUpdate(1/120)` → `render`).
5. Инициализирует Яндекс SDK за флагом (`Yandex`) и подписывает `resize`/`orientationchange`.

## Схема взаимодействия модулей

```
main.ts
  ├─ InputManager ──► Game (единственный источник ввода)
  ├─ Renderer ◄────── Game (читает состояние)
  ├─ Save ◄────────── Game (персист прогресса)
  └─ Game
        ├─ level/EndlessLevel (генерация чанков)
        ├─ physics/PlayerBody ──► rope/RopeConstraint, physics/Collision
        ├─ systems/HookSystem ──► PlayerBody
        ├─ systems/TensionSystem ──► VisualRope
        ├─ systems/FireWallSystem ──► PlayerBody (applyPull)
        ├─ systems/CameraController ──► Renderer
        ├─ systems/TunnelDarkZoneController ──► PlayerBody, Renderer
        ├─ core/Quests ──► Save
        ├─ cases/* ──► Save, HatManager
        └─ core/Sound, core/Ads, core/Yandex
```

## Передача данных

- Состояние забега (`pos`, `vel`, `ropeLength`, `attached`) хранит `PlayerBody`; все системы читают его.
- `velocity` меняют только системы из whitelist (гравитация, constraint, damping, auto-pump, attach-assist,
  retract, platform-slide, wall-climb, ledge, de-stick, fire-pull, boost, carry и т.п.).
- `Renderer` получает `level`, `player`, `camera`, `tension`, `firewall`, `darkZone` и не изменяет их.
- `Save` — единственный источник персистентности; UI (`MainMenu`, `DeathScreen`, `Hud`) вызывает методы `Game`.

## Проверенные сценарии интеграции

1. Запуск приложения и переход меню → забег.
2. Хук, свинг с автопампом и отпускание верёвки.
3. Смерть, экран смерти и мгновенный рестарт.
4. Сбор монет и зачисление в постоянный кошелёк.
5. Возрождение за rewarded-рекламу и восстановление якорей.
