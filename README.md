# Rope Rush

2D pixel-art arcade / physics / skill game для браузера (публикация — Яндекс Игры).

Раскачивайся на верёвке между точками зацепления, набирай скорость и отпускай верёвку в нужный момент. Вся ценность — качество движения: HOOK -> SWING -> TENSION -> MOMENTUM -> RELEASE -> FLIGHT.

- **Жанр:** arcade / physics / skill
- **Платформа:** браузер (PC + mobile, landscape-first), целевая площадка — Яндекс Игры
- **Движок:** без движка — TypeScript + Canvas 2D + Vite
- **Статус:** v0.26.0 релиз, Этап 8 (Endless) — DONE, Шляпы/Кейсы/Гардероб — DONE (10 шляп), First-time UX 0.25.0 — DONE, Этап 6 Polish — DONE (0.22.0-0.26.0 шахта + gift-highlight ▼ НАДЕТЬ! + убран rockLayer + debug убран), Этап 7 Yandex — DONE (SDK `/sdk.js` + `Yandex.ts` `YaGames.init`/`LoadingAPI.ready`/`i18n.lang` + `Ads` `showRewardedVideo`/`FullscreenAdv` `suspend`/`_paused` + `player`/`leaderboard bestM`, чекер `0 FAIL 98%`)

## Запуск

```bash
npm install
npm run dev                  # dev-сервер на localhost
npm run dev -- --host        # доступ с телефона в той же Wi-Fi сети
npm run build                # typecheck + production build в dist/
npm run preview              # предпросмотр production build
```

Телефон: запусти `npm run dev -- --host`, открой на телефоне адрес из строки
`Network` (например `http://192.168.x.x:5173`). Если не открывается —
Windows Firewall блокирует порт, добавь правило для 5173.

## Структура

```
docs/          документация (дизайн, техдизайн, физика, план, changelog) — актуально 0.26.0
src/
  config.ts    все тюнинг-константы (hats 10, weekly 8, hatRandomEnabled, coinRadius 11/16, magnetMaxCharges 1, groundRockDeep #1f2026, tunnel gap44, cave 0.92/78 darkZone 0.94/62, revive 5с/1.04/10м/push520 + anchorRestore 650/260/4, yandex bestM, sound sfx 0.14/music 0.16 heartbeat 750→280, visualRope 3→4; first-visit: freeChestClaimed/wardrobeGiftSeen/tutorialCompleted + hat:null; debug false)
  core/        Game (randomizer StartGame, checkpoint 1с + deathAnchor, revive 3-2-1 hang + fly, magnet persist, runCount %5 interstitial, R/Space в меню отключены, first-visit: openFreeChest/onWardrobeOpen + tutorialPaused 560px pause, Yandex init + gameplayStart/Stop + leaderboard), InputManager, Save (hat:null/miner owned, freeChestClaimed/wardrobeGiftSeen/tutorialCompleted, sfx/music/runCount + wipe()), Quests (8 weekly w_elite_open 4 + daily elite_open 2), Ads (Yandex делегация + мок 1.6с/1.8с), Sound (WebAudio sfx/music heartbeat rouletteTick, эмбиент убран), Yandex (YaGames.init/LoadingAPI.ready/i18n.lang/GameplayAPI/player/leaderboard)
  physics/     PlayerBody (tunnel rail yLerp 12 + suck 72×36), Collision (moving≠ground, nearWall 18)
  rope/        RopeConstraint (0.88/0.12 → hard 1.0)
  systems/     HookSystem (hook 150 + pulley), FireWallSystem, TensionSystem, CameraController (yOffset -24), TunnelDarkZoneController (clamp 280, zoom 1.65, outerR 1.85)
  level/       Level01 (44540) + EndlessLevel (12×3711 dock 195) + types (Tunnel, Rect cracked/moving/wall)
  render/      Renderer (drawMineBackground parallax 0.15 #1e1f27→#0f1218 + кладка, drawSolids ground/platform/cracked/wall/tunnel/pitAbyss, drawAnchors wood+pulley, drawCaveDarkness worldStep 36 outerR 1.85, revive countdown), Effects (hook 6+4, legend 0.18), VisualRope (3→4 wood braid #6e472e)
  hats/        HatManager (OnHatChanged), HatRenderer (10 префабов + glow)
  cases/       CaseOpener (excludedFromCases), EliteCaseManager, RouletteSpinnerManager (rouletteTick 45×86 gap6 overflow:visible)
  ui/          MainMenu (ScrollView+категории+quick-bar + gift-highlight ▼ НАДЕТЬ! 0.9с, icon 64 white 96×68 mm-sound-btn, lantern 24×24 + пыль 36 без rockLayer, chest 108px, first-visit hints: free-case-hint + wardrobe-hint gift 36×36 + case-shop free-badge 8px + btn-free ОТКРЫТЬ), DeathScreen (revive #4a5a7a #ffd23f), Hud (coin 28px + magnet), DebugUI (скрыт)
  assets/chests/ standard 32/108 + elite 32/108 + mini 36, assets/icons/ 7 icons 32-64/128×128 5.4kB+978 Б (icon_sound 64 white + icon_gift 128 gift)
  public/        статика (временно пусто)
```

## Документация

- `AGENTS.md` — правила работы AI agent над проектом
- `docs/GAME_DESIGN.md` — концепция и механики (IMPLEMENTED / PLANNED / IDEA)
- `docs/TECHNICAL_DESIGN.md` — архитектура и решения (DECISION/REASON/ALTERNATIVES)
- `docs/PHYSICS.md` — главный документ физики
- `docs/DEVELOPMENT_PLAN.md` — 7 этапов разработки со статусами
- `docs/CHANGELOG.md` — история изменений
