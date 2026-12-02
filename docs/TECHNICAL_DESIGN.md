# Rope Rush — Technical Design

Стек: TypeScript + Canvas 2D + Vite. Без игровых движков и runtime-зависимостей.

DECISION: vanilla TS + Canvas 2D, без движка.
REASON: ядро игры — одна кастомная физика (маятник + constraint); чужой физический движок навязывает непредсказуемое поведение; минимальный бандл (~50 KB) критичен для быстрой загрузки в Яндекс Играх; полный контроль над fixed timestep и game feel.
ALTERNATIVES: Phaser (лишний слой поверх единственной важной системы), Matter.js (желейный непредсказуемый constraint), Unity/Godot WebGL (размер бандла, скорость итерации).

## Игровой цикл

`requestAnimationFrame` → аккумулятор → N × `fixedUpdate(1/120)` → `render()`.

- Физика детерминирована, не зависит от частоты монитора.
- Clamp dt 0.25 s + panic-reset аккумулятора при переполнении шагов.
- Интерполяция рендера пока отсутствует (120 Гц физики при 60 FPS рендера визуально гладко) — известное упрощение.

## Рендер

- Виртуальное разрешение 480x270, целочисленный zoom `floor(min(w/480, h/270))`, min 1, `image-rendering: pixelated`. Вид шире базы на больших экранах — без letterbox-полос.
- Трансформация камеры округляется до целого пикселя устройства — картинка не плывёт.
- Ориентация landscape-first, responsive под любые аспекты.

## Модули (реальные, по коду)

| Модуль | Ответственность | Данные | Зависимости | Не должна |
|---|---|---|---|---|
| `src/config.ts` | Все тюнинг-константы (player 10×10, hats 10 `hat:null` first-visit, cases duplicate 50/100/250+exclusive 250, roulette 45×86 `0.26.0`, weekly 8, collision sideStuck, coinRadius 11/16, magnetMaxCharges 1, yandex bestM, background `overscroll:none`, revive 5с/1.04/push520/min10 + anchorRestore, sound sfx 0.14/music 0.16 heartbeat, visualRope 3→4, Save `wardrobeGiftSeen`+`freeChestClaimed`+`tutorialCompleted`, debug `false`) | — | — | Содержать логику |
| `core/Game.ts` | Цикл MENU/RUN/DEAD (`showReviveCountdown` + `restoreAnchorsAround` 650/260/4), `TunnelDarkZone`, чекпоинт `1с`, `canRevive`/`reviveGrace 1.0`/`minMeters 10`, `YandexSDK` (`YaGames.init`/`LoadingAPI.ready` после `fonts.ready+2RAF` + `i18n.lang RU_LIKE` + `player`/`leaderboard bestM` + `gameplayStart/Stop` + `Save→sync` + `orientationchange/fullscreenchange` + `overscroll:none`), `Ads` делегация + `runCount%5`, first-visit `tutorialPaused 560px` + `gift-highlight ▼ НАДЕТЬ!`, debug скрыт (`F3/F9/F6-8` удалены) | accumulator, timeScale, maxX, save, yandex, checkpoint | все системы | Физика/рендер вне whitelist |
| `core/InputManager.ts` | Единые события mouse/touch/keyboard; hook pressed/released (ЛКМ/палец/ПРОБЕЛ) | keys, held, frame edges | DOM events | Знать про gameplay |
| `core/Ads.ts` | Rewarded + Interstitial делегация в `YandexSDK` (`showRewardedVideo`/`showFullscreenAdv` `suspend`/`_paused`/`pause` п.4.7) + фолбэк мок `1.6с/1.8с` | yandex | Yandex | Выдавать награду без onReward |
| `core/Yandex.ts` | Yandex SDK адаптер за флагом (`YaGames.init()` литерал, `LoadingAPI.ready()` после `fonts.ready+2RAF`, `environment.i18n.lang` + `RU_LIKE`, `GameplayAPI.start/stop`, `adv` `suspend`/`resume`/`_paused`, `player.get/setData` + `leaderboards bestM`) — фолбэк на мок | Save, config | Yandex | Блокировать игру |
| `core/Sound.ts` | WebAudio хаб: `AudioContext` лениво (`_roperushAudioCtx`), `sfxGain/musicGain/masterGain`, `sfxEnabled/musicEnabled` `0.14/0.16`, без эмбиента (убран 0.26.0), `heartbeat 58/72 750→280` `updateFireHum`, `rouletteTick 1650+3200`, `unlock()` | Save, config | Писать velocity |
| `core/Save.ts` | Персистентность: кошелёк, best, скин 1 `amber` + `hat` `null` first-visit (`hatsOwned:["miner_hat"]` подарок) + `hatRandomEnabled` + `eliteAdsWatched` 0..3 + `sfxEnabled/musicEnabled` `true` + `runCount` 0 + first-visit `freeChestClaimed`/`wardrobeGiftSeen`/`tutorialCompleted` (миграция ветеранам `wardrobe/tutorial→true`), `hat:null` куб без скина, `wipe()` для теста. Один ключ `rope-rush-save-v1` (миграция `validIds` + `miner_hat` + `7→8` weekly + `runCount` + `wardrobeGiftSeen`) | data: SaveData | config, localStorage | Содержать игровую логику |
| `core/Quests.ts` | Ежедневные (21, каждый день `elite_open 2`) + недельная цепочка (8, `w_elite_open 4` + `w_alldaily` 8/8 → `cosmic_crown`): `DAILY_POOL` 7×3 `elite_open` + `WEEKLY` 8 `w_elite_open 4/60`, `reportEliteOpen()` `add 1` ежедневно/недельно, миграция `7→8` | ссылка на Save.data | Save, config | Выдавать награды сам |
| `physics/PlayerBody.ts` | Интеграция 10×10 `PlayerContainer` scale 1,1 — `CubeVisual` 40×40 + `HatSocket` siblings (squash на общем контейнере, idle 1,1), автопамп 860/30° (+8°/+15% при <280), slack 0.42 → LOCKED_RIGID, one-time retract 55 px/s к 0.85/0.80 за 0.25с, highSpeed 450/1.1/0.75с*factor + commit 0.12/0.22 max(140,0.85), flipBoost 30, damping 0.012×0.62 (×0.45 <280), platform slide 900/max520, wall climb 650, ledge nudge 12/0.12с, wall shorten, side de-stick 3.5/110/0.14 (без rope с 0.21.2), side stuck pull 14/0.88/0.12 + boost 90 nearWall 18 decay isNearWall, blocked auto-detach, flightSlowdown 700→500/2.2 защита в boost/tunnel, tunnel rail узкий 44×26→44 yLerp 12 катится по полу + funnel 48×22→88h + suck 72×36 pull 14/3.2 expanded 12px + exit ramp на полу (в DarkZone 280), moving treat as platform, darkZone gravity ×0.35 | pos, vel, attached, anchor, ropeLength, isHard, slackTime, ledge*, highSpeed*, tunnel*, darkZoneActive, tunnelFloorY, sideNudgeCooldown | config, Collision, RopeConstraint | Писать velocity вне whitelist |
| `physics/Collision.ts` | AABB move-and-collide по осям, zero-friction slide при attached, ramp X-сквозные, moving≠ground (`moving→moving`), ground `vel.y=0` без отскока (0.23.0) | — | types | Разрешать rope-конфликты жёстко |
| `rope/RopeConstraint.ts` | Distance constraint: пружина 0.88/0.12±0.03 → hard 1.0, slack vs locked, high-speed clamp 6.5/750 → boosted 11/1050 | — | PlayerBody | Пружина/lerp позиции |
| `systems/HookSystem.ts` | Edge-детект удержания, выбор якоря (radius+forward-bias), coyote buffer, micro-cooldown 0.2с + same-anchor 0.2с/штраф 0.35, high-speed boost 1.1 (450/0.35с), attach/detach | buffer state, cooldown, backTaps | config, level, PlayerBody | Автохук при долгом удержании |
| `systems/FireWallSystem.ts` | x-координата стены огня: скорость+рост, резинка через скорость, grace, сжигание якорей (dead-флаг), тяга влево в зоне 150 px (whitelist velocity) | x, speed, active | config, level, PlayerBody | Телепорты; писать velocity вне applyPull |
| `systems/TensionSystem.ts` | tensionTarget из stretch+радиальной скорости; сглаживание current | current, target | config, PlayerBody | Влиять на траекторию |
| `systems/CameraController.ts` | Follow + lookahead по vel.x, clamp к уровню | x, y, viewW/H | config | Влиять на физику |
| `systems/TunnelDarkZoneController.ts` | Триггеры тоннеля (overlap), плавный зум `1→1.65 rate8 0.38с` (DOTween аналог), clamp скорости 280, gravity ×0.35, darkness 0.94/62 + coinGlow/edgeGlow/vignette + fadeEarly 90, exit — возврат (свет в норму уже на вылете) | active, progress, currentZoom, clampSpeed, fadeEarly | config, PlayerBody, LevelData | Писать velocity вне clamp/gravity |
| `level/Level01.ts` | Ручной уровень 44540px, 7 участков | LevelData | types | Логика |
| `level/EndlessLevel.ts` | Бесконечная генерация: нарезка Level01 на 12×3711px, dock 195/±50, starterPool 4, ahead 2500/prune 2000, fixAnchorsForPlatforms (90px/120+10, clampY -30/40), cracked 25% после 15-25м gap2 (0.5с), стены 14×130-135 top/bottom каждые 1-2 с 30м, подвижка 40px 1.2 каждые 2-3 с 50м, тоннель 500-600 gap44 funnel 48×22→88h yLerp 12 + `y=-40 h+40` закрыта щель над тоннелем (0.23.0) + exit ramp 44+24×12, паутина off, breather 2/10 | LevelData (мутируемый + tunnels) | Level01, config | Логика |
| `level/*` | Общие типы LevelData | LevelData | types | Логика |
| `hats/HatManager.ts` | `HatSocket` на `PlayerContainer` `y=-halfH`, `HatData` 10 (`common 4+isUnlockedByDefault miner/rare 2/legendary 3/exclusive 1` 60/150/400/0), `static OnHatChanged` event (`equip` → `emit`), `hat/hatsOwned/hatRandomEnabled` в `Save`, `HAT_RARITY_COLOR` (exclusive `#ff3bf7`), превью `scale 6.0` 1:1 `groundY 140`, `getCasePoolByRarity` (excluded), `tryGrantWeeklyExclusive` | hat, hatsOwned | Save, Config | Писать velocity |
| `hats/HatRenderer.ts` | Пиксельные префабы 10 шляп (miner оранж + baseball + military без ремешков + beanie красная/белый помпон + ИРОКЕЗ зелёно-синий + magician/cowboy детал./halo пиксельный/crown бархат+жемчуг+крест/cosmic glow), `drawHat(ctx,id,cx,cy,scale,time)` glow для `halo/cosmic` + лёгкий `crown/cowboy`, `hatIconSVG` | — | — | Логика физики |
| `cases/CaseOpener.ts` | `standard 80/20` / `elite 75/25`, `pickReward` 40% монеты /60% шляпа (`randomCaseByRarity` excluded), дубликат → `{common:50, rare:100, legendary:250, exclusive:250}`, `roll()` + `tryPay`/`openElite` | reward, compensation | Save, HatManager, EliteCaseManager | Логика UI |
| `cases/EliteCaseManager.ts` | `eliteAdsWatched 0..3`, `watchOne()` / `isReady` / `reset()` | eliteAdsWatched | Save, Ads | Логика |
| `cases/RouletteSpinnerManager.ts` | 45 карт `86×86` `gap6` `Sliced` `padding 2px` `r-title 0.7/1.35 overflow:visible` (фикс 0.25.0 подрезания), win `32-38`, `calcTargetOffset()`, `near-miss` legendary рядом с common, `hatItem` фильтр `excludedFromCases` (miner/cosmic), `spinToItem()` `transition 4.5с` | items, winningIndex | Config | Логика |
| `render/Renderer.ts` | Чтение состояния → canvas; `PlayerContainer` `10×10` `scale 1,1` + `CubeVisual`/`HatSocket` siblings (`drawPlayer` `scale(dir,1)` флип шляпы 0.23.0, squash idle 1,1, glow `halo/cosmic`), `coin 11/26.4` `icon_coin.png`, `drawMineBackground` `parallax 0.15` `gradient #1e1f27→#0f1218` + зерно baked `256×256` + кладка `64×28 alpha 0.015-0.03` + своды `380×62±27/0.09-0.16` + балки `420×3±14/0.11-0.20` + виньетка `0.26` (0.23.0), `drawSolids` `ground #2c2d35 кант 3px #3e3f4a рваный 6px + rockDeep #1f2026` + `platform grayRock h12 rail` + `cracked wood` + `wall сланцевая/ isTunnel монолит y=-40` + `ramp` + `tunnel funnel П-арки` + `pitAbyss`, `drawAnchors` `18×4 wood + шкив r6`, debug; DarkZone: `cave 0.92/78 + darkZone 0.94/62 outerR 1.85` `worldStep 36` + `vignette` + `zoom 1.65` | scale, ctx, facing, zoom, shakeAmp, skinFill, hatId, coinImg, grainTile | read-only модели + TunnelDarkZoneController | Писать в игровое состояние |
| `render/Effects.ts` | Presentation-state juice: хвост скорости, фантомы, частицы (зацеп/монета/звёзды `cosmic_crown` jump-trail + `halo` искры + `crown/cowboy` `legendTimer 0.18` `1px`), тексты «+1», пульс якорей; `update(dt, player, hatId)` | particles, ghosts, trail, texts, pulses, cosmicTimer/haloTimer/legendTimer | config, PlayerBody, hatId | Писать в velocity/игровое состояние |
| `render/VisualRope.ts` | Bezier sag + wave от tensionCurrent | wave state | config | Участвовать в физике |
| `ui/Hud.ts` | DOM HUD: дистанция + best + кнопка рестарта ⟳ | DOM | — | Влиять на игру до клика |
| `ui/DeathScreen.ts` | DOM экран смерти: «НЕУДАЧА!», ДИСТАНЦИЯ/РЕКОРД/МОНЕТЫ, `ВОЗРОДИТЬСЯ` `#4a5a7a #ffd23f` `5с 1.04` `fill` справа налево + `3-2-1` оверлей `120px #ffd23f`, ПРОДОЛЖИТЬ скрыт, ЗАНОВО, В МЕНЮ (пульсация `Math.sin 1.5с`, `decay <30% #ff4444`, `<10%` осыпание) | DOM | — | Влиять на игру до клика |
| `ui/MainMenu.ts` | DOM меню пиксель-стиль: топ-бар `36px`/`icon_coin` + `40px`/`icon_record`, центр `ROPE RUSH` `60×60` `groundY 140` `breathe` (`hat:null` first-visit), `ИГРАТЬ` + `МАГНИТ` + звук `icon_sound 64 96×68` `mm-sound-btn` (1 кнопка), `R/Space` в меню отключены; `BOTTOM` `Задания`·`Гардероб`·`Кейсы` `36px` + first-visit `free-case-hint` + `wardrobe-hint` + `gift-highlight` `▼ НАДЕТЬ!` `0.9с` на `miner_hat`, `wardrobe` `62vh` `Grid 3col` `132px` + `wardrobe-actions 48px`, `case-shop` `108px` `free-badge 8px` | DOM, canvas | config, hats/cases, Sound, HatManager | Самой менять сейв |
| `ui/DebugUI.ts` | Текстовый debug-оверлей физики | — | config | Влиять на игру |

## Состояния забега

MENU / RUN / DEAD (+ `revive-countdown` hang) живут внутри `Game.ts`. DECISION 0.12.0: третье состояние (меню) осталось в той же state-машине — переходов мало (menu↔run↔dead), GameManager не нужен. Revive-поток: `DEAD` → `showReviveCountdown()` (спавн висящего куба `anchor-38/-14` не ниже якоря, `timeScale 0`, оверлей `3-2-1`, `hidePlayer false`) → `doRevive()` (`canRevive false`, `reviveGrace 1.0с`, `checkpoint` строго + `vel 0/0` + `snapTo` + `firewall 520`, `state RUN`).
REASON: правило «не создавать модули ради формальности» (AGENTS.md п.9).
ALTERNATIVES: отдельный GameManager с событиями — при появлении паузы/revive-потока/настроек.

В MENU физика не тикает (фон меню `lantern 24×24` + пыль `36` `drawBackground` `gradient #1e1f27→#0f1218` + `grain 256`). ИГРАТЬ = resetRun(). `R/Space` в меню отключены 0.24.5 — старт только через `ИГРАТЬ` (в `DEAD` `R/Space→resetRun` сохранено).

InputManager принимает canvas в конструкторе: pointer-события хукают только при e.target === canvas — клики по UI (кнопки смерти) не триггерят геймплей.

## PLANNED модули

- Yandex SDK — DONE `0.26.0` (`Yandex.ts` за флагом, `Ads` делегация, чекер `0 FAIL 98%`).
- Air control как апгрейд — пропущен владельцем (0.11.0): нет ясной однотаповой семантики. Вернуть при появлении механики.
- Челлендж с сидом на УРОВЕНЬ (вариация спавнов Level01) — отложен: сейчас сид дня выбирает только задания.

## Endless-уровень (Этап 8) — IMPLEMENTED (0.20.0, уточнено 0.20.10)

DECISION: `EndlessLevel` имплементирует тот же интерфейс `LevelData`, что и `Level01`; плоские массивы `anchors/solids/coins/hazards/rings/ramps/webs/tunnels` мутируются (`push`/`splice`) при `ensureAhead`/`pruneBehind`. `Game.level` — всегда `EndlessLevel` (единый режим), ветвлений нет. Нарезка `Level01` на `12×3711px` (`37.1м`), `dockGap 195` строго между `lastAnchor/firstAnchor`, `Y ±50` кламп `[-30,40]`, `starterPool 4` безопасных (без `ramps/hazards/rings`, монеты только на платформах, id -1…-4), `fixAnchorsForPlatforms` (`90px` от торца, `120px` высоты +10, центр платформы; повторно на мировых координатах), `breatherMap` `2/10` слотов — `2` случайных из `10` обычные из `starterPool` без `cracked/wall/moving/tunnel`.

REASON: все потребители (`HookSystem`, `Collision`, `Renderer` (+tunnel/cave), `collectCoins`, `checkRings`, `hazardHit`, `resetRun`) работают с плоскими массивами; нулевой diff в gameplay, минимальный риск регрессий. Камера `setLevelWidth()` расширяется, `Renderer` culling по `cam.viewW`.

Гарантии: шаг якорей `195` ≤ `hookRadius 150` с `dock 195`, минимум `1` якорь на чанк, чистые зоны после трамплинов, `pruneMargin 2000`, держит `2` чанка (active>2 + endX < playerX-2000), `ground` перманентный `-200…900` + левый забор `-240…`, `moving/tunnel` взаимоисключительно с `breather`.

## Известные упрощения (актуально 0.26.0)

- Нет интерполяции рендера между фиксированными шагами.
- LOS-проверка зацепа удалена (0.3.23): цепляться можно сквозь платформы.
- Constraint: `0.88/0.12` + `±0.03`, `slack 0.42с` → `LOCKED_RIGID 1.0` (`tension 1.00`), one-time retract `55 px/s` к `0.85/0.80 за 0.25с`, `dist>length` строго; `depenetrate` + повторный `solve`; high-speed clamp `7/820` → boosted `11/1050` (окно `boosted||noDamp 0.75с*factor` + commit 0.12/0.22 floor 140), autoPump `860/30°` (+8°/+15% <280), damping `0.62 (0.45 <280)`.
- Collision: `attached` → `zero friction` slide по касательной (`0.78`), ramp X-сквозные + tunnel rail узкий 44×26→44 yLerp 12 катится по полу (`funnel 48×22→88h ~24.6°` + suck 72×36 pull 14/3.2 expanded 12px 0.20.16 + exit ramp 44+24×12 на полу; в DarkZone 280), side de-stick `3.5px + 110px/s cooldown 0.14` (0.20.13; без rope с 0.21.2, `PlayerBody`) + side stuck pull `14px/0.88/0.12с + boost 90 + nearWall 18 + decay isNearWall` (0.21.2, `PlayerBody`, `Collision.isNearSideWall`), tunnel dark zone `clamp 280 / gravity ×0.35 / zoom 1→1.65 rate8 0.38с / darkness 0.94/62 + coinGlow 14/0.48 + vignette 0.52 + fadeEarly 90 + outerR 1.85 + worldStep 36` + мгновенный выход `снап` (0.22.11); `wallClimb 650` (`×1.05, 0.28`), `platformSlide 900/max520 (160*dt)`, `ledge nudge 12/0.12с (fwd2/up8)` (platform+moving); `blocked 30px/s 0.1с` → авто-отцеп; moving `amp 40 sin 1.2, moving≠ground`.
- Player: `10×10` `PlayerContainer` `1,1,1` + `CubeVisual` `40×40`/`60×60` + `HatSocket` siblings (`OnHatChanged` event, `hatRandomEnabled` randomizer, `hat:null` first-visit), `Sliced` `padding 2px` `background-clip`, hats 10 (common `isUnlockedByDefault` miner + exclusive cosmic) duplicate `50/100/250` (+exclusive 250 `excludedFromCases`), `assets/icons 64px + gift 128` `assets/chests 108/36`; якоря `18×4 wood #6e472e + шкив r6 #8f949e` (0.22.0).
- Рендер: `drawMineBackground` `parallax 0.15` `gradient #1e1f27→#0f1218` + зерно `256` + кладка `64×28` + своды `380/420` + виньетка `0.26` + `lantern 24×24` + пыль `36` без `rockLayer`; `drawPlayer` `scale(dir,1)`; `VisualRope` `3→4 wood braid`; `drawSolids` `ground/platform/cracked/wall/tunnel/pitAbyss`; `drawAnchors` `wood+pulley` + `drawCaveDarkness` `worldStep 36`; `MainMenu` `icon_sound 64` + `icon_gift 128` + `gift-highlight ▼ НАДЕТЬ!` + `free-badge 8px`; `tutorial` `paused 560px`.
- Стена огня: резинка регулирует СКОРОСТЬ (при gap < minGap target *= 0.35), не позицию; визуал — плейсхолдер.
- Реклама — `Yandex SDK` (`Yandex.ts` `YaGames.init`/`LoadingAPI.ready`/`i18n.lang`/`GameplayAPI`/`adv` `suspend`/`_paused` + фолбэк мок `1.6с/1.8с` `runCount%5`, чекер `0 FAIL`).
- Звук — `SoundManager` `sfx 0.14/music 0.16` без эмбиента (убран 0.26.0) + `heartbeat 58/72` + `SFX hook/release/coin/ring/ramp/cracked/death/rouletteTick`, `AudioContext` `_roperushAudioCtx` `suspend/resume` в `visibilitychange` и рекламе.
- Пещера: `cave 0.92/78` + `darkZone 0.94/62` `outerR 1.85` `worldStep 36` + `zoom 1.65`; `web off`; `overscroll:none` + `orientationchange/fullscreenchange` п.1.10.2/1.6.1.3; debug скрыт (`visibleByDefault false`, `F3/F9/F6-8` удалены).


## Обработка исключений и валидация (0.28.0)

DECISION: единая иерархия GameError (ValidationError / DataError / StorageError / NotFoundError) + модуль ассертов Validation.
REASON: разные категории проблем требуют разной реакции (валидация — отказ, хранилище — фолбэк, отсутствие объекта — сообщение), но пользователю нельзя показывать стек.
Модули: core/Errors.ts (GameError, 	oUserMessage, guard try/catch/finally), core/Validation.ts (alidateSaveData, ассерты длины/диапазона/типа/уникальности).
Интеграция: main.ts (DOM-guard + безопасное сообщение), Save.ts (validateSaveData + StorageError), Game.ts (guard вокруг hatEquip/claimQuest).
