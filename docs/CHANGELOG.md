# Changelog

## [0.28.0] - Обработка исключений и валидация данных (2026-11-30)

### Added
- `src/core/Errors.ts` — иерархия `GameError` (`ValidationError`, `DataError`, `StorageError`, `NotFoundError`), `toUserMessage()` (безопасный текст) и `guard()` (`try/catch/finally` + логирование).
- `src/core/Validation.ts` — ассерты `assertNonEmptyString`, `assertStringLength`, `assertFiniteNumber`, `assertInteger`, `assertBoolean`, `assertArray`, `assertEnum`, `assertUnique` и бизнес-валидация `validateSaveData`.
- `docs/EXCEPTIONS.md` — описание системы исключений и валидации.

### Changed
- `src/main.ts` — проверка DOM, `try/catch/finally`, пользователю показывается безопасное сообщение, технические детали — в журнал.
- `src/core/Save.ts` — `validateSaveData` при загрузке, `StorageError` при ошибке записи.
- `src/core/Game.ts` — `guard` вокруг `hatEquip` (NotFound/Validation) и `claimQuest` (NotFound).
- `docs/TECHNICAL_DESIGN.md` — раздел «Обработка исключений и валидация».

## [0.27.0] - Атмосфера: частицы пара, многослойный фон, туман у земли (2026-11-25)

### Added
- `src/config.ts:11` `background.far` (parallax `0.06`, колонны `pillarStep 520` / `pillarW 46` / `alpha 0.035`) и `background.near` (parallax `0.35`, балки `beamStep 420` / `beamW 96` / `beamH 3` / `alpha 0.11`).
- `src/config.ts:32` блок `ambient` — `pitSteam` (пар из ям: `spawnInterval 0.55`, `rise 14–26`, `life 2.4–4.2`, `alpha 0.16`, `maxDistancePx 1500`), `dust` (пыль в воздухе: `count 28`, `parallax 0.42`, `alpha 0.08–0.2`, `wobble 0.9`), `groundFog` (туман у земли: `heightAboveGround 26`, `alpha 0.09`, `driftY 4`).
- `src/render/Effects.ts:27` типы `AmbientParticle` / `AirDust` / `AmbientState`, поля `steamParticles` / `dustParticles`, `updateAmbient(dt, player, camX, camY, viewW, viewH, level)` — спавн пара над провалами между сегментами `ground`, дрейф пыли в окне вида с циклическим возвратом (не телепорт), лимит `80` струек; `getAmbient()`; `clear()` сбрасывает их.
- `src/render/Renderer.ts:1001` двухслойный параллакс дальних колонн и ближних балок в `drawMineBackground` (рисуется до зернистости/кладки, чтобы не перекрывать), `drawGroundFog` — градиентная полоса у `groundY` со sway, `drawAmbientSteam` — пиксельные струйки `drawAmbientDust` — пыль с лёгким параллаксом и twinkle.
- `src/core/Game.ts:1150` вызов `effects.updateAmbient(...)` с камерой и уровнем перед `renderer.render`.

### Changed
- `src/render/Renderer.ts:204` порядок: `drawSolids` → `drawGroundFog` → `drawTunnelFunnels`; в `render` в блоке `!hideExternals` добавлены `drawAmbientSteam()` и `drawAmbientDust(cam)` перед `drawParticles()`. В тёмной зоне тоннеля атмосферные слои скрыты (`hideExternals`).

Новые атмосферные слои не меняют `velocity`/физику — только визуал, правило 3 не затронуто. Тюнинг вынесен в `CONFIG.ambient` / `CONFIG.background` (правило 6).

## [0.26.0] - Релиз: Yandex SDK, финал, проверки (2026-08-31)

### Added
- `src/core/Yandex.ts:1` `YandexSDK` — адаптер Яндекса за флагом (`YaGames.init()` + `window.YaGames.init()` литерал, `ysdk.environment.i18n.lang` → `ru` + `RU_LIKE be/kk/uk/uz→ru`, `LoadingAPI.ready()` после `fonts.ready+2×RAF` п.1.19, `GameplayAPI.start/stop`, `adv.showRewardedVideo`/`showFullscreenAdv` `onOpen` `suspend`/`_paused=true`/`pause` + `onClose` `resume`/`_paused=false` п.4.7, `player.getData/setData` `rope-rush-save-v1` `bestM/coins`, `getLeaderboards().setLeaderboardScore` `bestM`). Игра работает без SDK (фолбэк на мок).
- `src/config.ts:356` `yandex { leaderboardName: "bestM" }`.
- `index.html:9` `<script src="/sdk.js">` для Яндекса (фолбэк `https://yandex.ru/games/sdk/v2` в `Yandex.ts:loadScript`).

### Changed
- `src/core/Sound.ts:24` эмбиент `55+110Гц` убран — `startAmbient()` → `return`, `startMenuMusic/startGameMusic` noop (низкочастотный фон по просьбе).
- `src/ui/MainMenu.ts:712` подарок гардероба — `hat-card.gift-highlight` `border #2ecc71` + `gift-card-glow 0.9с` + `gift-equip-hint` `▼ НАДЕТЬ!` `gift-bounce 0.55с` над `ШАХТЁРСКАЯ КАСКА` пока `hat===null` (`isGiftHighlight`), клик по хинту надевает.
- `src/ui/MainMenu.ts:2680` фон меню — `rockLayer` сверху/снизу `40px` отключён (`void this.rockLayer`, фигуры убраны).
- `src/config.ts:356` `debug.visibleByDefault true→false`.
- `src/core/Game.ts:87` `debugVisible = false`, убраны `ensureDevResetButton`/`__ROPE_RUSH_RESET__`/`Ctrl+Shift+R/F10` + `F3/F9/F6/F7/F8` hotkeys (`void this.debugTeleport`), `updateDevResetVisibility` noop; `index.html:11` `hint` без `F3`, `#debug display:none`.
- `src/core/Game.ts:150` `orientationchange` + `fullscreenchange` слушатели `onResize` п.1.6.1.3; `index.html:24` `overscroll-behavior:none` + `-ms-` п.1.10.2.
- `src/core/Sound.ts:27` `AudioContext` экспонируется `window._roperushAudioCtx` для `suspend/resume` в рекламе.
- `src/core/Game.ts:115` `Save.persist` патч → `yandex.syncSaveToCloud()`, `start()` `yandex.init()` асинхронно, `resetRun/doRevive` `gameplayStart()`, `enterMenu/finishRun` `gameplayStop()` + `setLeaderboardScore`.

### Fixed
- Чекер `yandex-games-debug-checker v1.1.0` `3 FAIL 11 WARN 82% → 0 FAIL 2 WARN 98%`: `YaGames.init not found`/`LoadingAPI.ready not found`/`i18n.lang not read` — литералы `YaGames.init(` `LoadingAPI.ready(` `environment.i18n.lang` добавлены; `overscroll-behavior`/`orientationchange`/`Sound paused`/`Game paused` — исправлено.

### Removed
- `public/debugcheck.js` `99KB` и `public/sdk.js` заглушка — тестовый чекер удалён из `dist` перед релизом (был `public/` для проверки, `98%` без него).

## [0.25.0] - First-time UX: бесплатный кейс, подарок гардероба, туториал + фиксы верстки (2026-08-31)

### Added
- `src/core/Save.ts:28` `freeChestClaimed / tutorialCompleted / wardrobeGiftSeen` — first-visit флаги (`DEFAULTS hat:null hatsOwned:["miner_hat"]` — куб без скина при заходе, подарок в гардеробе, `hat: null` остаётся `miner_hat` owned; миграция ветеранам `runCount/best/hat!=null → wardrobeGiftSeen/tutorialCompleted=true`, `freeChestClaimed=false` — ретро-подарок), `wipe()` очищает и их + `hat:null` для проверки.
- `src/assets/icons/icon_gift.png` 128×128 978 Б — пиксел-подарок для хинта гардероба (импорт `iconGiftUrl` в `MainMenu`, инлайн base64 в бандле).
- `src/ui/MainMenu.ts:27,455` хинт гардероба `wardrobe-hint` — `free-case-hint wardrobe-hint` над `ГАРДЕРОБ` с иконкой `icon_gift.png 36×36 pixelated` внутри `free-case-text gift-icon-box 44×44` + стрелка `▼` зелёная `#2ecc71` (`wardrobe-glow`), `updateWardrobeHint()` + `onWardrobeOpen` → `Save.wardrobeGiftSeen=true`.
- `src/ui/MainMenu.ts:227,458` хинт кейсов `free-case-hint` над `КЕЙСЫ` — `БЕСПЛАТНЫЙ КЕЙС!` + `▼` жёлтый `#ffd23f` (`case-glow`), `updateFreeChestHint()` + `onFreeChestOpen` (`Game.openFreeChest`).
- `src/core/Game.ts:139,423,473` `openFreeChest()` — `freeChestClaimed=true` + `persist` + `refreshMenu` (стрелка исчезает) + `closeCaseShop` + `caseOpener.openStandardPaid()` без списания монет/рекламы, `refreshMenu` прокидывает `freeChestClaimed/wardrobeGiftSeen`.
- `src/core/Game.ts:473` `onWardrobeOpen()` — `wardrobeGiftSeen=true` при открытии гардероба.
- `src/core/Game.ts:166,243` туториал первого забега с паузой — `tutorialPaused` + `ensureTutorialStyles` большой центр-модал `560px` `padding 22px 20px` `title 16px` `line 13px` `key 12px` `hint 11px` `btn 13px` `paused` `rgba(8,10,16,0.82) blur(4px)` + стоп-кадр `frame:1130` `else if (tutorialPaused){ accumulator=0; physSteps=0; timeScale=0 }`, `showTutorial()` → `paused` `ИГРАТЬ`, `resumeTutorialPause()` → `hint` `bottom:18px 520px` `ПОНЯТНО`, `hold→release` (`updateTutorialOnHold` `—` → `ОТПУСТИ!` `#7bed9f`) + `completeTutorial` `tutorialCompleted=true`.
- `src/core/Game.ts:189,523` временный сброс прогресса — `ensureDevResetButton` `#dev-reset-btn ♻ СБРОС ПРОГРЕССА (ТЕСТ)` только в `menu` (`updateDevResetVisibility`), `confirmAndResetProgress` + `resetAllProgress` (`Save.wipe` + reload), хоткеи `Ctrl+Shift+R` / `F10` в дебаге + `window.__ROPE_RUSH_RESET__/__resetProgress`.

### Changed
- `src/core/Save.ts:42` `DEFAULTS hat:"miner_hat" → null` — при первом заходе куб без шляпы (подарок `miner_hat` остаётся `owned` но не `equipped`); лоад не форсит `miner_hat` если `hat===null` (ветераны с `hat!=null` сохраняют).
- `src/ui/MainMenu.ts:1949` кейс-магазин: кнопка бесплатного кейса `🎁 ОТКРЫТЬ БЕСПЛАТНО! → ОТКРЫТЬ` (7 букв, вмещается в `50px` `btn-free 13px`), подпись `ПОДАРОК ЗА ПЕРВЫЙ ЗАХОД` сохранена.
- `src/ui/MainMenu.ts:443` `free-badge` `top:-10px;right:-8px → top:8px;right:8px` + `case-card.free-available{overflow:visible}` — плашка `🎁 БЕСПЛАТНО!` теперь внутри карточки, не режется `overflow:hidden` (фикс скринов 1).
- `src/ui/MainMenu.ts:448` рулетка: `.roulette-card .r-title{letter-spacing:1px→0.7px; line-height:1.1→1.35; overflow:hidden→visible; max-width:80→82px; padding-top:1px; display:block}` + `.roulette-card{padding-top:2px}` — верх `50 МОНЕТ` не подрезается (фикс скринов 2).

### Fixed
- Подрезание текста `50 МОНЕТ` в рулетке + плашка `БЕСПЛАТНО` вне карточки (скрины 1-2) — фиксы выше.
- Куб без скина при заходе — теперь `hat:null` + хинт гардероба с иконкой подарка указывает на `miner_hat`.

## [0.24.5] - Звук, иконка, реклама, квесты, сердцебиение, меню-фон (2026-08-31)

### Added
- `src/config.ts:348` `sound { sfxVolume 0.14 / musicVolume 0.16 / fireHum 42/68/0.22 }` — громче эмбиент, heartbeat конфиг.
- `src/core/Sound.ts:10` `SoundManager` — единый WebAudio хаб: `AudioContext` лениво, `sfxGain/musicGain/masterGain`, `sfxEnabled/musicEnabled` из `Save`, `visibilitychange suspend/resume`, `unlock()` на `pointerdown/keydown`. SFX процедурно: `hook 880+1320`, `release 1100→280`, `coin 620+55`, `ring 740+1110`, `ramp 180→520 triangle`, `cracked 220`, `death 520→70`, `uiClick 900`, `rouletteTick 1650+3200`, `heartbeat` `58/72Hz 750→280мс`.
- `src/core/Sound.ts:332` heartbeat: `playHeartbeatOnce(panic)` `sine 58+12/72+14` `vol 0.45+0.35`, `ensureHeartbeat` `interval 750-panic*470` `80мс` старт, `updateFireHum(gap)` `panic=(620-gap)/(620-260)` `src/config.ts:101` `warnGap/nearGap` — гул заменён на ` lub-dub` учащение к огню.
- `src/assets/icons/icon_sound.png` 64×64 `RGBA` — `pngwing.com.png` + `pngwing.com(1).png` + `(2).png` → `crop 56×41` `pad 12` `resize 64 NEAREST` `green→transparent` `gray→white 255` `waves x>32 → white` — белый пиксель-спикер на `transparent`.
- `src/core/Save.ts:25` `sfxEnabled/musicEnabled true + runCount 0` — персист `runCount`, миграция `Number.isFinite`.
- `src/core/Ads.ts:15` `showInterstitial()` — мок `1.8с` `📺 РЕКЛАМА`.
- `src/core/Quests.ts:34` `DAILY_POOL` — каждый из 7 дней теперь содержит `elite_open "Открой 2 элитных кейса" 2` (замена `fall_streak`), `WEEKLY` 7→8 — добавлен `w_elite_open "Открой 4 элитных кейса" 4/60` перед `w_alldaily` (теперь `8/8`), `reportEliteOpen()` `setDaily elite_open +1 / setWeekly w_elite_open +1`, миграция `7->8`.
- `src/core/Game.ts:248` `openEliteCase()` → `notify reportEliteOpen`, `src/core/Game.ts:828` `finishRun` `runCount++ %5==0 → showInterstitial 450мс`.

### Changed
- `src/config.ts:221` `visualRope thicknessMin 2→3 / Max 3→4` — верёвка потолще под шахту.
- `src/render/VisualRope.ts:39` шахтная палитра `wood #6e472e / light #8a5a3a / shadow #4e3220 / taut #a66a40`, контур `1px #111`, тело `fillRect+2`, блик `1px`, плетение `braidDark every 2`.
- `src/ui/MainMenu.ts:1469` `drawBackground` — градиент `#1e1f27→#0f1218` + зерно `256` + пыль `36` `8-18` `sway 2-6` + фонарь `24×24` `chain 2×4` `pulley 20×8` `glass 12×12` `flick 0.85+0.15*sin7` + ореол `0.18` + виньетка `0.58` — боковые стены `wallW 56-140` удалены по просьбе, оставлен только фонарь.
- `src/ui/MainMenu.ts:171` звук: `2× 🔊/🎵 46×34` → `1× 96×68` `img 64×64 icon_sound.png` `pixelated` `on #ffd23f / off opacity 0.72 + red slash`, `setSoundManager` + `updateSoundButtons()` `sfx||music`, `playSuccessJingle/blip` делегируют в `SoundManager`.
- `src/ui/MainMenu.ts:180` `mm-sound-btn 46→96` `mm-soundbar` по центру под `МАГНИТ`.
- `src/core/Sound.ts:271` эмбиент единый для меню и забега `55+110Hz triangle` `vol 0.16` (было `menu 55+110 0.08` + `game saw 65+130 arp`) — `startMenuMusic/startGameMusic` → `startAmbient()`.
- `src/config.ts:348` `musicVolume 0.08→0.16` громче в обоих.
- `src/core/Game.ts:878` `R/Space` в меню отключены — старт только через `ИГРАТЬ` (в `dead` `R/Space→resetRun` сохранено).
- `src/core/Sound.ts:334` heartbeat громче `0.32→0.45` и быстрее `900→750` `520→470` (80→214 уд/мин).

### Fixed
- `src/core/Sound.ts:20` `heartbeatInterval` unused — удалён, `src/ui/MainMenu.ts:105` `SPARK_COLORS`/`rockLayer` unused — `void rockLayer` + `dustCols ...SPARK_COLORS`.

## [0.24.1] - Возрождение: восстановление якорей после огня (2026-08-30)

### Added
- `src/config.ts:331` `revive.anchorRestoreLeft 650 / anchorRestoreRight 260 / anchorRestoreCount 4` — зона восстановления сгоревших якорей при возрождении.
- `src/core/Game.ts:542` `restoreAnchorsAround(reviveX)` — при `showReviveCountdown` и `doRevive` восстанавливает до 4 сгоревших якорей вокруг точки возрождения (приоритет 3 слева +1 вперёд в окне `650 влево / 260 вправо` от `reviveX`, ближайшие к `reviveX`), `a.dead=false` + `pulseAnchor` + доп. откат огня до `minX-burnMargin-24` (с клампом `spawn-120`), чтобы восстановленные сразу не сгорели снова.

### Fixed
- После возрождения у огня не за что ухватиться — сгоревшие якори слева оставались `dead=true` несмотря на откат огня `520` — теперь несколько якорей влево восстанавливаются и огонь отодвигается дополнительно.

## [0.24.0] - Возрождение за рекламу + чекпоинт + магнит-фикс + зум откачен (2026-08-30)

### Added
- `src/config.ts:331` `revive { windowSec 5, pulsePeriod 1.5, pulseScale 0.04, glowMin 5/glowMax 15, decayThreshold 0.30, crumbleThreshold 0.10, emberInterval 0.14, pushBack 520, invulnSec 1.0, minMeters 10, checkpointDelay 1.0 }` — таймер возрождения, пульсация, распад, защита.
- `src/ui/DeathScreen.ts:1` кнопка `ВОЗРОДИТЬСЯ` / `СМОТРЕТЬ РЕКЛАМУ ▶` ретро-пиксель `#4a5a7a` `#ffd23f` `border 3px #111` `3→2px #111` между статистикой и «ЗАНОВО» (`panel` порядок: title/big/plates/nearMiss/revive/actions), icon `18px` `polygon #ffd23f`, fill `revive-fill left:0 width 100%→0%` справа налево темным `rgba(17,17,23,0.46)`, пульсация `scale 1.0→1.04 sin 1.5с` + `glow 5→15`, `decay <30% lerp #5a6488→#ff4444`, `<10%` осыпание `2px` `stone/spark/red`.
- `src/core/Game.ts:62` чекпоинт `checkpointHistory 1с` (`grounded≠ground/cracked` + `attached` + `anchor` + `t=elapsed`, prune `delay+0.25`, `checkpoint = h.t<=now-delay`), `deathAnchorX/Y`, `safeX/Y`, лимит `minMeters 10` (`0-9м` без кнопки), `showReviveCountdown()` `3-2-1 #ffd23f 120px countdown-pop 0.68с` поверх полупрозрачного `rgba(10,10,18,0.38) blur 2px` с висящим кубом `anchor-38/-14` `ropeLength` (не ниже якоря), `doRevive()` телепорт строго на `checkpoint` (не дно) `clamp groundY-halfH-28`, `vel 0/0` как в начале `spawnVelocityX 180` после отсчёта, `camera.snapTo` `y` в центр, `firewall` откат `520` как в начале, `invuln 1.0с` (`reviveGrace`).

### Changed
- `src/core/Game.ts:430` `resetRun` — `safe/checkpointHistory` сброс, `canRevive true`, `magnet` персист: `finishRun` не списывает `magnetCharges` если `canReviveNow` (`dist>=10`), списание в `resetRun` при `retry` без revive; `doRevive` сохраняет `runMagnet` + `hud.setMagnetActive(true)` — иконка магнита не пропадает после возрождения (фикс видео `2026-08-30 00-31-53`).
- `src/core/Game.ts:565` `die()` — `hidePlayer` сброс `resetFxState()` в `doRevive`/`showReviveCountdown` — куб виден во время `3-2-1`.
- `index.html:264` кнопка посветлела `#222436→#4a5a7a` + золотой акцент `#ffd23f`, убраны квадраты справа и `3с`, прогресс-бар снизу удалён.

### Fixed
- Невидимый куб после возрождения (`hidePlayer` оставался `true`) — `resetFxState` + `effects.clear()` в `doRevive`/`showReviveCountdown`.
- Мгновенная смерть на дне / внутри опасности — `checkpoint` строго безопасная точка за секунду до гибели + `clamp` + `pushBack 520` + `invuln 1.0с`.
- Магнит исчезал после возрождения — отложенное списание.

### Removed
- `src/config.ts:42` `camera.reviveZoomOut/reviveZoomDuration/heightZoomOut/heightThreshold` и `Renderer.ts:123` `reviveZoomT/Dur` + `triggerReviveZoom()` + высотный зум `y<140 → 0.88` — отдаления при прыжках убраны по просьбе (откат 2026-08-30).

## [0.23.0] - Фон разнообразнее + фиксы тоннеля/земли/шляп/иконок + оптимизация (2026-08-29)

### Changed
- `src/render/Renderer.ts:913` `drawMineBackground` — `0.22.12` с `А+Б`: зерно запечено в `256×256` `ensureGrainTile()` (`~6 drawImage` вместо `7000 fillRect`), кладка `64×28 alpha 0.015-0.03 hash>0.35` `parallax 0.15` + своды `320→380 skip 0.35→0.45` `180±27×62±9 alpha 0.09-0.16` и балки `380→420 skip 0.35→0.45` `96±14×3±1 alpha 0.11-0.20` — фон не пустой, не рябит, `52→60 FPS` `phys x3→x1` (`src/core/Game.ts:622`).
- `src/render/Renderer.ts:2308` `drawPlayer` — шляпы теперь `ctx.translate(x,y-halfH); ctx.scale(dir,1); drawHat(...,0,0)` флип вместе с кубом `dir` (`facingRate 8` `facingThreshold 40`), ранее статичны.
- `src/ui/MainMenu.ts:692,985,1097` `src/ui/CaseShopUI.ts:1,51` — гардероб `hat-card` `hat-icon` `48×48 canvas drawHat 2.1`, рулетка `r-icon 48×48` `hat canvas 40×40 drawHat 1.9` / `coins img 36×36 icon_coin.png`, попап `reveal-hat 64×64 drawHat 2.8` / `монета 56×56`, лейблы `ДУБЛИКАТ/ВЫПАЛО` с `img 14×14` вместо `◉`/`emoji`, кнопка `Обычный кейс` `🪙→img 20×20`.

### Fixed
- `src/level/EndlessLevel.ts:608,619` — Тоннель: верхние стены `y=0 h=gapTop` оставляли `40px` щель `y=-40..0` — пролет над тоннелем сквозь текстуру — теперь `y=-40 h=gapTop+40` `funnelTopH+40` сплошной до границы уровня.
- `src/physics/Collision.ts:106` — Земля `groundKind==="ground"` отскакивала `bounce 0.52` (`restitutionTop`) и уходила от `die("ground")` `src/core/Game.ts:643` до `1-2` отскоков — теперь `vel.y=0` без отскока, мгновенная смерть `ПРИЗЕМЛИЛСЯ`.
- `src/render/Renderer.ts:906` `ensureGrainTile` — фон не пустой, оптимизация `Firefox 50→144` на `144Гц`.

## [0.22.14] - Фиксация мирового фона — статичная сетка шахты (2026-08-29)

### Fixed
- `src/render/Renderer.ts:472` — Фон пещеры внутри света `drawCaveDarkness` привязывался к `player.pos` (`player.pos.x - worldRadius` + `hash` + `player.pos` для `wy` и балок) — двигался вместе с кубом/камерой — теперь строго мировые координаты уровня `cam.x/cam.y` (`worldStep 36`, `startWX = floor((cam.x - R)/step)*step`, `beam wy = floor(cam.y/42)*42`), без прямой привязки к игроку, с медленным параллаксом `0.15` для глубины, игрок летит сквозь статичную сетку.
- `src/render/Renderer.ts:1060` — Главный фон `drawMineBackground` уже статичный `parallax 0.15` `cam.x*parallax` с редкими сводами `0.16-0.24` и балками `0.30-0.42`, градиент `#1e1f27→#0f1218` без вертикальных полос — подтверждён как корректный, без изменений.

## [0.22.13] - Детализированный атмосферный фон шахты — каменная кладка и балки (2026-08-29)

### Changed
- `src/render/Renderer.ts:1060` — `drawMineBackground` детализирован 0.22.13: градиент `#1e1f27→#0f1218` + параллакс `0.15` сохранены, добавлена крупная пиксельная кладка `#1e1f27/#16171d` `44×18` `0.22-0.30` шаг `64×32` с мягкой каймой `#111 0.35`, крупные статичные трещины/сколы `18-34px #111` шаг `84×72` + тёмные минеральные вкрапления, своды `180×62 0.16-0.24` и полуразрушенные балки/арки/вертикальные распорки `#4a311d/#6e472e 0.30-0.42` шаг `380` с обломанными краями и подкосами, редкие рубины `2×2 #7a1a1a 0.18-0.30` и мягкая пыль `1px #555869 0.07-0.11` шаг `48×56` — фон глубокий, атмосферный, не пустой, без ряби.

### Fixed
- Пустой фон, отсутствие объёма.

## [0.22.12] - Статичный параллакс-фон пещеры — глубина и объём (2026-08-29)

### Changed
- `src/render/Renderer.ts:1060` — `drawMineBackground` полностью переработан под статичный мир 0.15: градиент `#1e1f27→#0f1218` сохранён, параллакс `0.12→0.15` (мировые координаты `cam.x*parallax`, игрок летит сквозь фон, фон не висит на кубе), убраны резкие повторяющиеся горизонтальные полосы `1px rgba(85,88,105,0.07)` `48px` + `rgba(44,45,53,0.09)` `64px` (рябь/укачивание) — теперь редкие далёкие силуэты каменных сводов `180×62` `0.10-0.16` и деревянных балок `96×3` `0.12-0.20` с шагом `420/520` и `hash`, низкая прозрачность `0.15-0.3` для масштаба, мягкая виньетка `0.34` без резких границ.

### Fixed
- Плавающий фон, резкие паттерны.

## [0.22.11] - Тоннель — мгновенный выход из темноты (2026-08-29)

### Fixed
- `src/systems/TunnelDarkZoneController.ts:133` — Эффект тоннеля висел после выхода: `progress/currentZoom` лерпились `rate 8` (`0.38с`) даже при `visualTarget 0`, `isDarkZone = active || progress>0.01` держал темноту — теперь при `visualTarget < progress` или `!active` снап `progress=visualTarget` / `currentZoom=targetZoom` мгновенно, `active=false` → `progress 0` сразу, без задержки.

## [0.22.10] - Фон пещеры живой + тоннель не пусто + мягкий ореол (2026-08-29)

### Changed
- `src/render/Renderer.ts:414` — Фон пещеры-тоннеля не полностью затемнён: добавлен faint каменный фон на весь экран `rgba(30,31,39,0.22)` + faint пласты `worldStep64` `0.18/0.14` до темноты — вокруг игрока `outerR radius*1.85` мягкий ореол `0:0.42 →0.45:0.18 →0.75:0.06 →1:0` частично стирает темноту, каменная стена `#1e1f27/#2c2d35` видна faint, не пусто.
- `src/render/Renderer.ts:398` — Фон внутри основного света `radius 62/78` поживее 0.22.10: `worldStep 42→36`, пласты `22×10 →20×9` с каймой и сколом, трещины `7→10` с ветвлением, вкрапления `14→18` с минералом `#6e6e80`, балки `beamStep92→68` `44×4→36×4` с тенью и подкосами, всё статичные мировые координаты — игрок движется сквозь шахту, не тащит фон; освещение уже мягкое `0:1 0.22:0.96 0.45:0.68 0.70:0.28 0.88:0.06`.
- `src/render/Renderer.ts:1508` — Наружные стены `isTunnel wall gap44` поживее: крошка `(ww*wh)/180` `1-2px #252631/#3e3f4a`, трещины `18+10→18+10` с изломами, `beams 1→1-2` на стену `ww×3` с болтами и бликом, минеральные вкрапления `1-2px`, следы кирки — камни, неровности, текстуры.

### Fixed
- Пустой фон в пещере-тоннеле, редкие детали стен.

## [0.22.9] - Фон пещеры статичный + мягкая виньетка света (2026-08-29)

### Changed
- `src/render/Renderer.ts:398` — `drawCaveDarkness` архитектура: фоновые текстуры пещеры теперь статичные элементы мира (мировые координаты `cam.x/cam.y`, `worldStep 42`, `worldRadius 62/78`), формируют единую монолитную шахту — игрок и объекты движутся СКВОЗЬ фон, а не тащат его (было `sx±radius*hash` экранные, плавали). Освещение переделано на мягкий `createRadialGradient` `0:1 →0.22:0.96 →0.45:0.68 →0.70:0.28 →0.88:0.06 →1:0` без резкого круга (было `0:1 0.48:1 0.72:0.55 0.88:0.08` с плоским центром `0-0.48`), центр прозрачный, края плавно в темноту `0.92/0.94`. Задник внутри зоны видимости — статичная стена `#1e1f27` + пласты `#2c2d35/#252631` `22+18×10+10` + трещины `#111` `10-14px` + вкрапления `#555869 1-2px` + деревянные балки `#6e472e 44×4` с подкосами, всё по мировым координатам, `clip` по кругу света.
- `src/render/Renderer.ts:615` — `drawDarkZoneVignette` — виньетка теперь мягкая `0:0 0.32:0 0.58:0.32α 0.78:0.72α 1:α` вместо резкой `0:0 0.62:0 1:α`, без жестких границ и дополнительных `14px` полос.

### Fixed
- Плавающий фон, резкий круг света.

## [0.22.8] - Тоннель и пещерный фон — исправление паразитных полос и объём (2026-08-29)

### Changed
- `src/render/Renderer.ts:1431` — Тоннельные стены `isTunnel wall gap44` — убраны светлые/серо-голубые канты `2px #3e3f4a` и горизонтальные прослойки `5×1 #555869` (паразитные полосы, светились в темноте) — теперь монолитный тёмный камень `#2c2d35` контур `#111` с редкими вертикальными трещинками `1×5-7 #111` и редкими деревянными креплениями `6×2 #6e472e` (`1 на стену`), корректно перекрываются общим слоем темноты `0.92/0.94` и не горят автономно.
- `src/render/Renderer.ts:1823` — Воронка тоннеля `48×22→88h` — каменные уступы перекрашены из `grayRock #555869` → `darkStone #2c2d35` (монолит, без светлых полос), диагональные балки `5px wood #6e472e` сохранены.
- `src/render/Renderer.ts:578` — `drawTunnelEdgeGlow` — светлые/серо-голубые линии `rgba(200,210,255)` на верхней/нижней кромке тоннеля убраны — стены не светятся автономно, перекрытие темнотой корректное.
- `src/render/Renderer.ts:398` — `drawCaveDarkness` — внутри зоны видимости `radius 62/78` вместо плоской чёрной заливки теперь проступает каменная стена пещеры `#1e1f27` база + пласты `#2c2d35/#252631` `22-40×10-20` + грубые трещины `10-14px #111` + вкрапления `#555869/#3e3f4a 1-2px` + массивные деревянные опорные балки и распорки `#6e472e` `20×4` с подкосами `2×10` и болтами — объём и ощущение грота, `clip` по кругу света.

### Fixed
- Паразитные светлые полосы на стенках тоннеля в темноте, плоская чернота в зоне света.

## [0.22.7] - Пол и ямы — монолит без мусора, массивные уступы с балками (2026-08-29)

### Changed
- `src/render/Renderer.ts:1538` — Пол `ground` полностью без досок/мусора: убраны случайные разбросанные доски и рельсы `190+70` — теперь прочный скальный массив `#2c2d35` контур `#111` рваный верх `6px hash7` / объёмный кант `3px #3e3f4a` по неровности + нижняя тень `3px #1e1f27`, текстура грубой породы без однообразных полок — хаотичные вертикальные трещины `9-12px #111`, тёмные страты прерывистые пятна `9-10×1-2 #1f2026/#555869` (`w/22`), минеральные вкрапления `1-2px #555869/#3e3f4a` и сколы, боковые рваные кромки `4×3 #111` у стыков с ямами сохранены.
- `src/render/Renderer.ts:953` — Ямы `Abyss` — края теперь массивные обломанные как у платформ `grayRock h12` (рваные сколы `3-5×2-4` на всю глубину + страты `4×1`), на углах обрыва мощная опорная балка `18-23×6 wood #6e472e` контур `#111` (`hl #8a5a3a` / `shadow #4e3220` + болты `4×4` `2 шт` с бликом) и свисающая полуразрушенная доска `4×14-22` с трещиной, стенки ямы — глубокий вертикальный градиент `#2c2d35 → #1f2026 0.35 → #0a0a10 0.75 → #000000` + тени `12px rgba(0,0,0,0.65)` для мощного объёма.

### Fixed
- Убран хаотичный мусор из досок на полу, пол — монолит как у платформ.

## [0.22.6] - Пол и ямы — объём и детализация под стиль платформ (2026-08-29)

### Changed
- `src/render/Renderer.ts:12` — добавлен `groundRockDeep #1f2026` в палитру для многослойных пластов.
- `src/render/Renderer.ts:1463` — Пол `ground` объём: рваный верх `5-6px hash 7` контур `#111` / тело `darkStone #2c2d35` сохранены, добавлены многослойные пласты для массивности: верхний светлый сланец `5×2 #555869` прерывисто `18+8` + нижний глубинный `14× #1f2026` (`y+h-16`) с рваной границей `6×1 #111`, крошка `1-2px` и хаотичные трещины `7-12px #111` сохранены, шахтные элементы на поверхности теперь как на платформах — шпалы `10×3 #6e472e` шаг `18` с пропусками `hash>0.32` и рельсы `#8a5a36` сегментами `36-64` с разрывами `14-28` (`hash>0.28` ~72% покрытия) слегка за края, с обломанными торцами `2×3 #111` — пол не пустая полоса.
- `src/render/Renderer.ts:953` — Ямы `Abyss` объём: градиент углублён `darkStone #2c2d35 → #1f2026 0.45 → #0a0a10` + боковые тени `10px rgba(0,0,0,0.55)` для глубины, рваные края уже на всю глубину, добавлены обрывающиеся скальные уступы со свисающими балками и досками `#6e472e` контур `#111` — левая/правая балка `12-17×4 wood` на кромке `topY+2` + свисающая полуразрушенная доска `4×10-16` с трещиной `1×4 woodShadow` и гвоздём `3×3`, стенки ямы с глубоким теневым градиентом создают мощный эффект пропасти.

### Fixed
- `ground` металлические полки убраны, `Abyss` плоская заливка заменена объёмом.

## [0.22.5] - Пол шахты — скальная порода с рваным верхом и шахтными деталями (2026-08-29)

### Changed
- `src/render/Renderer.ts:1442` — Земля `ground` кардинально переработана: убраны ровные полки-линии `1px #555869` (эффект конвейера) — теперь рваный верх в стиле платформ `grayRock h12` (`hash 5px` шаг `7`, контур `#111` полигон), тело `darkStone #2c2d35` заполнено грубой крошкой `1-2px #555869/#3e3f4a` (`w/18` точек) и хаотичными вертикальными трещинами `#111` с изломами (`7-17px` шаг `28+14`, ветвление) вместо ровных полос, светлый кант `2px #3e3f4a` следует неровности, добавлены редкие шахтные детали на поверхности `~190+70px` — деревянные балки `16-22×3 #6e472e`, вбитые колышки `2×6 #6e472e/#5a5d68`, фрагменты ржавых рельсов `20-28×2 #8a5a36` со шпалами `4×2 wood`, боковые рваные кромки `4×3 #111` сохранены.
- `src/render/Renderer.ts:953` — Ямы `drawPitAbyss` — без изменений (рваные края на всю глубину уже в 0.22.4).

### Fixed
- Металлическое ощущение пола убрано — теперь настоящая скала, гармонирует с уступами-платформами.

## [0.22.4] - Пол шахты — массивный монолит с рваными стыками (2026-08-29)

### Changed
- `src/render/Renderer.ts:1442` — Земля `ground 1100×160 #2c2d35` контур `#111` свет `3px #3e3f4a` / тень `3px #1e1f27` — массивный монолит сохранён, детализация усилена: 2 страты `1px #555869` (`y+10 w-8` + `y+22 w-12` + прерывистая `y+16 6×1`), вертикальные трещинки `1×5-11 #111` шаг `24` + скол `3×1 #555869` + боковые рваные кромки у стыков с ямами `3×2 #111` каждые `7px` (вместо одной линии + редких трещин) — пол не выглядит плоской заливкой и гармонирует с платформами `h12` с рваным низом.
- `src/render/Renderer.ts:953` — Ямы `drawPitAbyss` — контур обрыва теперь на всю глубину `abyssBottom-topY` (`1×h+2 #111`), рваные края распространены с `12px` у кромки на всю глубину шаг `8` — сколы `3-5×2-4` (`outline + darkStone/grayRock` + высвет `1×1 #3e3f4a`) + горизонтальные страты `4×1 #555869` на боковых срезах, следы кирки прерывисто — неровные обломанные края со следами выработки вместо ровных `18px`.

### Fixed
- Физика не тронута (только `Renderer.ts` визуал).

## [0.22.3] - Тоннель — цельная каменная пещера с П-арками (2026-08-29)

### Changed
- `src/render/Renderer.ts:1315` — Тоннельные стены `isTunnel wall` отделены от обычных `wall`: обычные стены остались колонной с опалубкой `3px wood + распорки 32px`, тоннельные — цельный монолит `darkStone #2c2d35` контур `#111` свет/тень `2px #3e3f4a/#1e1f27` + редкие микро-детали вместо частых линий: вертикальные трещинки `1×4-10 #111` + стёртость `4×1 #555869` + горизонтальные прослойки `5×1 #555869` прерывистые `8px` + следы кирки `2×2 #111` (вместо частых `32px` балок) — штрек выглядит единой горной породой.
- `src/render/Renderer.ts:1573` — Внутренний коридор тоннеля `gap44 tW 500-600` — убраны частые горизонтальные `12px` и вертикальные `52px` перемычки, оставлен монолитный градиент `#1a1b22→#0d0e12` + 2 редких потёртости `10×1 rgba(44,45,53)` + массивные П-образные арки шахты в зонах сужения (стойки по бокам + балка сверху `#6e472e` контур `#111`): `drawPArch(tx+8, gap top/bot 44)` и `drawPArch(tx-funnelLen+10, 88)` — поддерживают низкий свод, воронка сохранена (каменные уступы `grayRock` + диагональные балки `5px wood`).

### Fixed
- `wall` `hash midX` неиспользуемая удалена, `drawTunnelFunnels hash` добавлен (TS6133/2304).

## [0.22.2] - Заброшенная Шахта: единый стиль платформ/стен/трамплинов/тоннеля (2026-08-29)

### Changed
- `src/render/Renderer.ts:1188` — Платформы `platform h12 grayRock #555869` — рельсы теперь слегка выходят за края `railL x-3 / railR x+w+3` (`w+8`) с оборванными концами `3×3 #111` (ранее `x+4 / x+w-4` утоплены) — эффект заброшенных путей.
- `src/render/Renderer.ts:1308` — Стены `wall 14×135` из простого `darkStone #2c2d35` → сланцевая колонна в шахтной опалубке: боковые стойки `3px wood #6e472e` (`hl #8a5a3a` + `shadow #4e3220` + волокно `1px×4`) + горизонтальные распорки `ww×3` каждые `32px` с гвоздями `3×3 metal/rust` + strata `1px #555869` + микро-трещины `3×1 #111`, контур `#111`, свет/тень `2px #3e3f4a/#1e1f27` сохранены.
- `src/render/Renderer.ts:1411` — Трамплины `ramp` — скошенный каменный уступ `grayRock` остался, добавлены рельсы на плоской части `flatRun>=44` (`sleepers 10×3 + rails #8a5a36` с выходом `x-2/x+w+2` как у платформ), стрелки `drawPixChevron` перекрашены из яркого `boostMark #ffd23f` → приглушённый ржаво-золотой `rust #8a5a36` + блик `rustLight #a66a40` (0.22.2, по ТЗ).
- `src/render/Renderer.ts:732 / 960` — Шипы `spike 10-18px` и Ямы `drawPitAbyss` — проверены: уже `grayRock/rust #555869/#8a5a36` контур `#111` блик `1px #fff` и `grad #2c2d35→#0a0a10` + доски `#6e472e` — соответствуют ТЗ, без изменений.
- `src/render/Renderer.ts:1508` — Тоннель `gap44 funnel 48×22→88h` полностью переработан: каменные треугольники `#5e5868/#8a8290` заменены на массивные шахтные распорки — каменные уступы `grayRock #555869` контур `#111` за деревянными диагональными балками `5px #6e472e` (`outline 7px #111` + `hl #8a5a3a 1px`) + горизонтальные кромки `2px wood`, внутренний коридор `tW×gap` — тёмный градиент `#1a1b22→#0d0e12` + штрихи `rgba(44,45,53)` + вертикальные брусья-поддержки `2×4` каждые `52px` на верхней/нижней кромке, логика `suck / yLerp` не тронута.

### Fixed
- Физика не тронута (только `Renderer.ts` визуал) — `PlayerBody/Collision/RopeConstraint/HookSystem` без изменений.

## [0.22.0] - Точки зацепа: деревянные распорки с блоками-шкивами + искры (2026-08-29)

### Changed
- `src/render/Renderer.ts:12` — палитра якорей: `anchorFill/Core/Edge` `#2ecc71→#8f949e` + новые `pulleyMetal/Hl/Shadow/Center/Bolt/Rust/Glow`; `drawAnchors` полностью переписан: вместо зелёных ромбиков (`emerald #2ecc71` glow + `scale`) — старые деревянные распорки `18×4` (`anchorBeam #6e472e` контур `#111` + `hl #8a5a3a` + `shadow #4e3220` + болты `2× #8a5a36`) с потёртым металлическим шкивом `r6` (`metal #8f949e` контур `7`, желоб `4.5`, блик `hl #c2c6d0` + тень, ржавые пятна `0.35` + 3 спицы + ось `r2.5 #3d3f4e` + болт `1px`); dead-якорь — обугленная балка `darkStone` + трещина + заклинивший шкив `#3a3d45` с диагональной трещиной.

### Added
- `src/render/Effects.ts:32` — `HOOK_STONE_COLORS` расширены щепками дерева `#8a5a3a/#6e472e` (60% крошка/щепки 40% искры `HOOK_SPARK_COLORS` + 4 доп. искры вверх) — при зацепе каната выбиваются каменные искорки/щепки (whitelist презентация, `Game.ts:766 onHook` уже вызывался).
- `docs/GAME_DESIGN.md:178` — `Impact` обновлён: `10 щепок + 4 искры (0.22.0) + пульс-масштаб шкива`.
- `src/render/Renderer.ts:1059` — ломающиеся платформы `cracked` переведены в дерево: старый `grayRock #555869` с рваным низом заменён на старые гнилые доски `wood #6e472e / hl #8a5a3a / shadow #4e3220` контур `#111`, стыки досок `~24px` + светлый торец, волокна 1px, гвозди `3×3` (`outline + metal/rust #5a5d68/#8a5a36` + блик), две рваные трещины `8px` + прожилка, при `crackedBreaking` — тряска `1.5` + расшир. щели `1px` + белая пыль `0.14` + крошка `1px×3`; без рельс (в отличие от скальных), визуально отличаются от обычных скальных уступов — игрок сразу видит непрочную опору (0.22.1).

### Fixed
- Воронка/веревка/монеты не тронуты (требование задачи): `VisualRope` и `drawCoins` без изменений.

## [0.21.3+] - Польша шахты: сундуки/иконки/монеты/шляпы/магнит/ежедневка (2026-08-28)

### Added
- `src/assets/chests/standard.png 10.9kB` + `elite.png 18kB` `128×128` `32` → `108px` `image-rendering:pixelated` в `CaseShopUI.ts:2` + `MainMenu.ts:6` `renderCaseShop 108px` (вместо `📦/💎` `72px`), `src/assets/chests/mini_case.png 2.7kB 64×64` `36px` для `ICON_CASE` `MainMenu.ts:40`.
- `src/assets/icons/` 5 иконок `64×64` `5.4kB coin` + `2-3kB` `quests/wardrobe/record/magnet`: `icon_quests/wardrobe/record/magnet/coin.png` `src/ui/MainMenu.ts:40` `36px` BOTTOM, `TOP 36/40px` `icon_coin/rec`, `src/ui/icons.ts:1` `ICON_COIN 18→36` `MainMenu/Hud/DeathScreen` + `src/assets/icons/icon_coin.png` в `Renderer.drawCoins` `11/26.4`.
- `src/types/assets.d.ts` — декларации `*.png`.

### Changed
- `src/config.ts:22` `coinRadius 7.5→11` `coinPickup 14→16` `draw 16.5→26.4` `Renderer 2.4`, `tunnelDarkZoneGlows` теперь `coinImg` поверх свечения.
- `src/config.ts:133` `magnetMaxCharges 3→1` `→ МАГНИТ · ▶ ЗА РЕКЛАМУ` `MainMenu.ts:1294` `3 ЗАБЕГА` убрано, `magnetCharges` 1/1.
- `src/ui/MainMenu.ts:40` `ICON_MAGNET` `svg 12×12` `inline-flex` треугольник центрирован по Y + перенос `magnetBtn` под `play`.
- `src/ui/MainMenu.ts:140,144` `preview 150×150 → groundY 126→140` (корона не клипается), `index.html:532` `ROPE RUSH 52→68px` `clamp`.
- `src/config.ts:148` `hair ВОЛОСЫ→ИРОКЕЗ` зелёно-синий, `src/hats/HatRenderer.ts:114` `miner_hat` оранж `ff901f` + `military` без ремешков + `beanie` красная/белый помпон + `cowboy/crown/halo` детал. (`halo` пиксельный) + `crown` бархат+жемчуг+крест.
- `src/core/Quests.ts:44` ежедневка `4→2` оборота.
- `src/render/Effects.ts:121` `legendTimer 0.18` + `Renderer 1087` `crown/cowboy` лёгкий `1px` след.
- Hats DB `12→10` (`headphones/glasses/diamond_helmet` удалены, `Save.validIds` миграция).

### Fixed
- Тоннель `drawTunnelDarkZoneGlows` — монеты теперь `coinImg` а не `arc 3.5`.

## [0.21.2] - Фикс зависания у бока: side stuck pull + nearWall + decay (2026-08-28)

### Added
- `src/config.ts:269` — `collision.sideStuckThreshold 0.05 / sideStuckPullPx 14 / sideStuckPullFactor 0.88 / sideStuckDuration 0.12 / sideStuckBoost 90 / sideStuckNearDist 18` (тюнинг подтяга).
- `src/physics/PlayerBody.ts:520` — `isNearSideWall(level)` проверка `dist<18px` до торца `platform/cracked/moving/wall` + вертикальный оверлап `±6px`; `sideStuckTime/sidePullActive/sidePullTime` + `sideStuck pull` lerp `14px/0.88` за `0.12с easeOutCubic` к `min(len-14, dist*0.88)` + `boost 90` по касательной (`highSpeedNoDamp` на время рывка, `decay -dt*2`), оба борта симметрично, `sideStk` в дебаге.
- `src/physics/PlayerBody.ts:55` — геттер `sideStuckDebug` + `src/ui/DebugUI.ts:11` `sideStk 0.000 PULL` в F3 оверлее (`Game.ts:716`).

### Changed
- `src/physics/PlayerBody.ts:536` — `side de-stick` теперь только `pos.x+=dir*3.5 + vel.x+=dir*110` без `ropeLength+=2.45` (удлинение убрано с 0.21.2, веревка не ослабляется); подтяг делает `side stuck pull`.

### Fixed
- Зависание в воздухе рядом со стенкой на низкой скорости `5.3 px/s` (`angle -128°` вне `pumpZone`, `speed<90`) — `sideHit` ложно-отрицателен из-за `dx 0.027px`, `sideStk` не рос (`0.000` в видео `2026-08-28 20-39-17` / `20-56-20`); теперь `isNearWall 18 + speed<90 + isTaut` триггерит, `decay` не сбрасывает таймер мгновенно (nudge-отскок 1 кадр), `boost 90` вырывает из тупика.
- Видео `2026-08-28 20-39-17` — вис `138.1` без подтяга → теперь `PULL` после `0.05с`.

## [0.21.1] - Гардероб: Quick-Bar + Randomizer + фикс карточки (2026-08-28)

### Added
- `src/core/Save.ts:10` — `hatRandomEnabled: boolean` в `SaveData` (`DEFAULTS false`, миграция `103`), персист `hatRandomEnabled`.
- `src/core/Game.ts:185` — `applyRandomHatIfEnabled()` рандом из `hatsOwned` в `resetRun:395` перед каждым забегом (`StartGame`), `hatRemove()` / `toggleHatRandom()` + колбэки `onHatRemove/onHatRandomToggle`.
- `src/ui/MainMenu.ts:184` — `wardrobe-actions` `48px` две квадратные кнопки `❌` (Снять) / `🎲` (Randomizer) без текста, `active.random-on` подсветка gold/green, `updateWardrobeActions()`.

### Changed
- `src/config.ts:141` — `miner_hat` перенесён в `common` с `isUnlockedByDefault:true` (доступна сразу, но числится среди ОБЫЧНЫХ).
- `src/ui/MainMenu.ts:199` — карточка `Vertical Layout padding 8/6 spacing 4`: иконка `76→48px` (~50-60% высоты), название `fixed 32px` `wrapping` 2 строки `min 8pt max 11pt`, статус `Preferred Height 20px` внизу, `hat-card height 148→132px` квадратнее, убран текст редкости на карточке (категория уже в заголовке).
- Удалена секция `БЕСПЛАТНЫЕ / СТАРТОВЫЕ` и карточка `БЕЗ ШЛЯПЫ` из сетки — снятие теперь сверху.

### Fixed
- Наложение текста названия на статусную кнопку (`ШАХТЁРСКАЯ КАСКА/ВОЕННЫЙ ШЛЕМ` → `НАДЕТЬ/ЗАКРЫТО`) — `hat-title height 32px` + `hat-status 20px` + `gap 4px`.

## [0.21.0] - Гардероб: ScrollView + категории + крупные иконки (2026-08-28)

### Added
- `src/ui/MainMenu.ts:199` — `ScrollView max-height min(62vh,520px) overflow-y` для `hats-grid`, секции `wardrobe-section` с заголовками цветными (`free/common/rare/legendary/exclusive`).
- `wardrobe-section-grid` `Grid Layout Group 3col gap12` (`2col @520px`), `hat-card 148px` иконка `68px` (было `36px` ×1.9), заголовок секции `count owned/total`.

### Changed
- `hat-card` иконка `36→68px` (позже `76→48` в 0.21.1 под фикс), сетка `3col` крупнее и квадратнее, `hat-card.locked` `🔒` оверлей на иконке.

## [0.20.21] - Баг-фикс: мгновенное обновление скина в меню (2026-08-28)

### Added
- `src/hats/HatManager.ts:48` — `static event Action<HatData> OnHatChanged` (`hatChangedListeners` Set, `add/remove`, `emit` в `equip:105`/`unequip:113` с `Save.persist`).
- `src/ui/MainMenu.ts:92` — подписка `OnEnable: addHatChangedListener` / `OnDisable: remove` (`show:1192` / `hide:1207`) + `updateVisualHat()` мгновенно меняет `data.hat` + `renderHats()` + `drawPreview()` без перезагрузки.
- `src/core/Game.ts:118` — подписка рендера `renderer.setHat` на `OnHatChanged` (синхрон всех UI).

### Fixed
- Смена шляпы в гардеробе/магазине не отражалась в превью `MainMenu` до входа в игру и выхода — теперь `EquipHat` триггерит `OnHatChanged`.

## [0.20.20] - Финальный список шляп + эксклюзив 7/7 (2026-08-28)

### Added
- `src/config.ts:138` — итоговый `hats.list` 12 шт: `miner_hat` `isUnlockedByDefault` + 3×common (`baseball_cap/military_helmet/beanie` 60) + 4×rare (`headphones/glasses/hair/magician_hat` 150) + 3×legendary (`cowboy/halo glow/crown` 400) + `cosmic_crown` `exclusive glow` (только 7/7 недельных). `cases: duplicate 50/100/250 + exclusive 250`, `excludedFromCases`, `weekly 7`.
- `src/core/Save.ts:10` — `hat:"miner_hat"`/`hatsOwned:["miner_hat"]` по умолчанию, миграция `validIds` + dedupe.
- `src/hats/HatManager.ts:16` — `HatRarity exclusive`, `HAT_RARITY_COLOR/BG/LABEL` `#ff3bf7`, `getCasePoolByRarity`/`randomCaseByRarity`, `tryGrantWeeklyExclusive`/`grantCosmicCrown`, `isExclusive/isDefault`.
- `src/hats/HatRenderer.ts:7` — 12 префабов `drawHat(ctx,id,cx,cy,scale,time)` + `halo` неон glow pulse + `cosmic_crown` кристаллы + звёздный шлейф, `hatIconSVG`.
- `src/cases/CaseOpener.ts:104` / `RouletteSpinnerManager.ts:100` — фильтр `excludedFromCases` (miner/cosmic) + `hatItem` pool.
- `src/core/Quests.ts:79` — `WEEKLY` 10→7 (миграция `10→7` сохраняет первые 6 + `w_alldaily`), `isWeeklyProgComplete`/`isWeeklyAllClaimed`/`weeklyClaimedCount`/`tryGrantCosmicReward` авто-выдача `cosmic_crown` при `prog 7/7`.
- `src/core/Game.ts:326` — `checkWeeklyExclusiveReward()` + `refresh/enterMenu` проверки + HUD notice + jingle.
- `src/render/Effects.ts:110` — `update(dt,player,hatId)` `cosmicTimer` jump-trail 1-2 звёзды `0.06с` `hat=="cosmic_crown"` + `haloTimer` искры, `clear` сброс.
- `src/render/Renderer.ts:1038` — `drawPlayer` outer glow `halo` ellipse + `cosmic` radial + `drawHat(...,elapsed)`.
- `src/ui/MainMenu.ts:704` — `drawHatPreview` через `HatRenderer`, `renderHats` секции 4 категории + `renderQuests` hint `⭐ КОСМИЧЕСКАЯ КОРОНА 7/7`.

### Changed
- `src/core/Save.ts:27` `hat:null→"miner_hat"` и т.д., `src/config.ts` hats 9→12.
- `docs/*` синхронизированы под новый БД.

## [0.20.19] - Квадратный куб 10×10 + динамический дубликат + рамки + иерархия (2026-08-28)

### Added
- `config.cases.duplicateCompensation` динамическая: `common 50 / rare 100 / legendary 250` (было 50).

### Changed
- `config.player` `8×10 → 10×10` квадрат (фикс вытяжения), `index.html .skin-cube 32×40→40×40`, `MainMenu.drawPreview 48×66→60×60` `scale 6.0` 1:1 как в забеге.
- `render/Renderer.drawPlayer 0.20.19` `PlayerContainer` `10×10` `scale 1,1,1` + `CubeVisual`/`HatSocket` siblings → общий `scale(sqX,sqY)` на контейнере (в покое `1,1,1`, прыжок squashes оба вместе, шляпа не искажается отдельно).
- `ui/MainMenu.drawPreview 0.20.19` аналогично: общий `scale(breathe)` на `PlayerContainer`, шляпа внутри, старт из квадрата.
- `ui/MainMenu` рамки `Sliced` фикс обрезки снизу: `hats-grid` `padding 2px`, `case-shop` `padding 2px`, `case-card` `background-clip:padding-box` `overflow:hidden` (убран `clip-path` резавший 3px), `roulette-viewport` `padding 2px` + `contain:layout` + `roulette-card` `border-image-slice:3`, `reveal-card` `margin 4px` `box-sizing` + `opening-overlay` `padding 8px`.

### Fixed
- Постоянное вертикальное вытяжение куба в покое (8×10) — теперь квадрат 10×10, `scale` сбрасывается в `Vector3.one` `recoverSquash` `0.002`.
- Обрезка нижней грани золотой рамки у квадратных карточек наград (рулетка/попап/гардероб) — `Mask/RectMask2D` `padding 2-4px` + `Sliced` `background-clip`.

### Changed
- `config.skins` `3→1` (`amber` only, `mint`/`violet` удалены, решение владельца), `MainMenu` гардероб теперь только шляпы (блок `ЦВЕТ КУБА` удалён).
- `ui/MainMenu` превью шляпы `1.4→6.0` — размер 1:1 как в забеге (было мелко).

## [0.20.18] - Шляпы + Кейсы (Lootbox) + Гардероб (2026-08-28)

### Added
- `config.hats` 9 шляп: `beanie/beret/cap_blue` common, `cowboy/viking/propeller` rare, `crown/halo/dragon` legendary (cost 60/150/400).
- `config.cases` `standardCost 100 / duplicate 50 / eliteAds 3 / rates 80-20 / 75-25`.
- `src/hats/HatManager.ts:1` — `HatData {id,title,rarity,cost}` + `HAT_RARITY_COLOR`, `HatSocket` на верхней грани `PlayerBody` (`src/render/Renderer.ts:1038`), инстанцирует шляпу в `HatSocket`, сохраняет `hat/hatsOwned` в `Save`.
- `src/hats/HatRenderer.ts:1` — `drawHat()` пиксельные префабы шляп для `Renderer` и превью.
- `src/cases/EliteCaseManager.ts:1` — `eliteAdsWatched 0..3` в `Save`, `buttonLabel`/`progress`, `watchOne()` +1 по `OnRewardedCompleted`, 3/3 → `ОТКРЫТЬ КЕЙС`, сброс после открытия.
- `src/cases/CaseOpener.ts:1` — `CaseOpener {openStandardPaid/openStandardViaAd/openElite}` рандом по `standard 80/20 / elite 75/25`, suspense 1.5с в `MainMenu`, rarity-подсветка, `equip`/`close`, дубликат → +50 монет.
- `src/core/Save.ts:8` — `hat: string|null / hatsOwned: string[] / eliteAdsWatched: number` + миграция.
- `src/render/Renderer.ts:58` — `setHat()` + `HatSocket` отрисовка в `drawPlayer()` (вращается с кубом, `scale/squash`).
- `src/ui/MainMenu.ts:4` — MenuController обновлён: `ICON_HANGER` (вешалка) вместо скинов, `ICON_CASE` (сундук), нижняя панель `ЗАДАНИЯ · ГАРДЕРОБ · КЕЙСЫ`. `Locker UI` (`hats-grid` с `common/rare/legendary` рамками + `БЕЗ ШЛЯПЫ` + цвета куба), `Case Shop UI` (Standard 100◉/▶1ад + Elite 3/3 прогресс-бар), `showCaseOpening()` тряска 1.5с + вспышка + rarity-цвет + `ЭКИПИРОВАТЬ`/`ЗАКРЫТЬ` + дубликат-компенсация.
- `src/core/Game.ts:16` — интеграция `HatManager/CaseOpener`, `refreshMenu` с `hat/hatsOwned/eliteAdsWatched`, колбэки `onHatEquip/onStandardCaseCoins/onStandardCaseAd/onEliteWatch/onEliteOpen`.

### Changed
- `src/config.ts:135` `skins` intact, добавлены `hats/cases`.
- `src/ui/MainMenu.ts:520` `MenuData` расширен `hat/hatsOwned/eliteAdsWatched`.
- `AGENTS.md / PHYSICS.md / TECHNICAL_DESIGN.md` — whitelist `hats` (презентация, velocity не трогает).

## [0.20.17] - Тоннель: засасывание при почти попадании (2026-08-28)

### Added
- `config.tunnel` `suckRangeX 72 / suckExtraY 36 / suckPull 14 / suckPosRate 3.2` — магнит у входа тоннеля.
- `physics/PlayerBody` `tunnel suck` (0.20.17): перед входом проверка магнит-зоны `72×36` вокруг устья (`funnel 48×22` + `72×36`, `magnetX 72+48, magnetY 36+22`): `vel.y += dy*14*dt` + `pos.y += dy*3.2*dt` (+260 вперёд при `dist<36`), `expanded entry 12px` — почти попадает → засасывает в тоннель, `tunnel rail` уже дотягивает `yLerp 12`.

### Changed
- `AGENTS.md п.3` whitelist `+ tunnel suck (72×36 pull 14/3.2, PlayerBody, 0.20.17)`.
- `docs/PHYSICS.md` железные правила + порядок шага #1 (`Tunnel Suck`) + таблица `tunnel` (`+ suck 72×36`).
- `docs/TECHNICAL_DESIGN.md` `PlayerBody` `+ suck 72×36` + известные упрощения.
- `docs/GAME_DESIGN.md` тоннель `+ suck 72×36`.

## [0.20.16] - Удалены потоки ветра (2026-08-28)

### Removed
- `config.wind` (`start 40 3-4 70×90 force 400`) полностью удалён.
- `level/types` `WindZone` и `LevelData.windZones` — удалены.
- `level/Level01` `windZones: []` — удалено.
- `level/EndlessLevel` — генерация ветродуя (`windCooldown/windStartPx/worldWinds`, блок `40м 3-4`), `push/prune` ветров, очистка в тоннеле — удалена; `breather` теперь `cracked/wall/moving/tunnel` без `wind`.
- `core/Game` — `wind push` (`vel.x += dir*400*dt`) удалён; повторный `clamp` теперь только после `ceiling`.
- `render/Renderer` — `drawWindZones` и вызов удалены.
- Доки: `AGENTS.md p.3` whitelist `wind push` убран, `PHYSICS.md` железные правила + порядок шага #19 (`wind/ceiling` → `ceiling`), `TECHNICAL_DESIGN.md` модули `Game/EndlessLevel/Renderer` (`wind`/`windZones` убраны), `GAME_DESIGN.md` опасности/уровни `ветродуй 40м` убран, `DEVELOPMENT_PLAN.md` `wind 70×90` убран.

## [0.20.14] - Воронка положе + свет в норму уже на вылете (2026-08-28)

### Changed
- `config.tunnel` `funnelLen 42→64 / funnelH 18→12` — воронка положе `~10.6°` (`atan 12/64`, было `23°` `42×18`), триггер `80h→68h` (`44+24`), залет в 2 раза проще.
- `config.tunnelDarkZone` `+ fadeEarly 90` — `TunnelDarkZoneController` начинает `progress 1→0`/`zoom 1.65→1`/`darkness 0.94→0` за `90px` до `endX` (`distToExit/fadeEarly`), к вылету `pos.x>=endX` свет уже в норме (плавное проявление, не моментально).
- `PlayerBody` `tunnelEnd` геттер для `fadeEarly`, доки `AGENTS.md п.3` (`64×12 ~10.6°`, `68h`, `fadeEarly 90`), `PHYSICS.md` (`64×12` + `fadeEarly 90`), `TECHNICAL_DESIGN.md`/`GAME_DESIGN.md`.

## [0.20.15] - Воронка как в `ff.png` 48×22 (~24.6°) (2026-08-28)

### Changed
- `config.tunnel` `funnelLen 64→48 / funnelH 12→22` — воронка `48×22` `~24.6°` как на `ff.png` (устье `88h` `44+44`, в 2 раза шире тоннеля 44), залет ещё проще за счёт широкого устья, а не только пологости.
- Доки: `AGENTS.md п.3` (`48×22 88h`), `PHYSICS.md` (`48×22`), `TECHNICAL_DESIGN.md`, `GAME_DESIGN.md` (`ff.png`).

## [0.20.13] - Фикс залипания на боку платформы: side de-stick (2026-08-28)

### Added
- `config.collision` `sideNudge 3.5 / sideNudgePush 110 / sideNudgeCooldown 0.14 / sideNudgeRope 0.7` (подтяжка наружу после бока).
- `PlayerBody` `sideNudgeCooldown` + `side de-stick` (0.20.13): при `attached && sideHit && cooldown<=0` — `pos.x+=dir*3.5`, `vel.x+=dir*110`, `ropeLength+=2.45`, `blockedTime=0`, пропуск `wall climb` в этом кадре — после первого отскока куб отлипает, не вязнет (фикс видео `2026-08-28 14-21-29`, попытки ранее не удачные — теперь лёгкая подтяжка + ослабление натяжения).

### Changed
- `AGENTS.md п.3` whitelist `+ side de-stick (3.5/110/0.14, PlayerBody, 0.20.13)`.
- `PHYSICS.md` железные правила + порядок шага #13 `Side de-stick` + #17 `wall climb` пропускается при `didSideNudge`.
- `TECHNICAL_DESIGN.md` модули `PlayerBody` (`sideNudgeCooldown`) + известные упрощения `side de-stick`.

## [0.20.12] - Узкий тоннель по полу + плавное возвращение света (2026-08-28)

### Changed
- `config.tunnel` `gap 90→44` (в 2 раза уже), `funnelH 26→18`, `yLerp 9→12` — тоннель узкий `44`, воронка `42×18→80h` (44+36), куб катится по полу `floor = gapBottom-halfH` (`yLerp 12`), а не парит в центре.
- `PlayerBody` `tunnelFloorY` вместо `tunnelCenterY`, `grounded=true` в тоннеле (катится), монеты и выходной трамплин на полу (`gap/2-8` и `gapBottom`).
- `TunnelDarkZoneController` свет плавно возвращается `0.94→0`/`62→78`/`1.65→1` за `0.38с` `exp(-8*dt)` сразу после `pos.x>=endX` (не моментально, а проявляется).
- Доки: `AGENTS.md п.3` (`44×26→44 yLerp 12` катится по полу, `80h (44+36)`, `свет плавно возвращается`), `PHYSICS.md` (`44×26→44 yLerp 12` + таблица `tunnel`/`tunnelDarkZone` + rail по полу + свет 0.20.12), `TECHNICAL_DESIGN.md` (`44×18→80h` `yLerp 12`), `GAME_DESIGN.md` (тоннель узкий, монеты над полом, трамплин на полу).

## [0.20.11] - Tunnel Dark Zone: атмосферный тоннель с замедлением, зумом и темнотой (2026-08-28)

### Added
- `config.tunnelDarkZone` `clamp 280 / gravity ×0.35 / zoom 1→1.65 0.38с rate8 / darkness 0.94 light 62 / coinGlow 14/0.48 / edge 0.55 / vignette 0.52` (аналог Unity `orthographicSize 7→4` за 0.3-0.5с `DOTween/Mathf.Lerp`).
- `systems/TunnelDarkZoneController.ts` — `TunnelDarkZoneController` управляет триггерами входа/выхода (overlap `tunnels` + `tunnelActive`), плавным зумом камеры (`currentZoom 1→1.65` `exp(-8*dt)`), гашением скорости (`Clamp 280` `exp(-12*dt)` + жёсткий ceiling, whitelist `tunnel dark zone`) и переключением освещения (`darkness 0.94/62` + `coinGlow` + `edgeGlow` + `vignette`).
- `PlayerBody` `darkZoneActive` + `tunnelTargetSpeed = clamp 280` в тоннеле (вместо 700, плавное торможение), `gravity ×0.35` в зоне.
- `Renderer` `drawCaveDarkness` теперь с `darkZone` (`0.94/62` vs `0.92/78`), `drawTunnelDarkZoneGlows` (радиальный `coinGlow` поверх темноты), `drawTunnelEdgeGlow` (подсветка верхней/нижней граней тоннеля), `drawDarkZoneVignette` + `updatePanicFx` с `darkZone.progress` (zoom 1.65 поверх `fire 1.07`).

### Changed
- `AGENTS.md п.3` whitelist `tunnel rail ... в тёмной зоне clamp 280` + `tunnel dark zone (clamp 280 + gravity ×0.35, TunnelDarkZoneController/Game+PlayerBody, 0.20.11)`.
- `PHYSICS.md` железные правила + порядок шага #1 (`Tunnel rail + Dark Zone`) + #4 (`gravity ×0.35`) + #18 (`Game` дополнения: `TunnelDarkZoneController` до/после `PlayerBody`) + таблица `tunnel` (`→ clamp 280` в DarkZone) + новая строка `tunnelDarkZone` + `Cave` (`DarkZone 0.94/62`) + описания `Tunnel Dark Zone`.
- `TECHNICAL_DESIGN.md` модули `Game`/`PlayerBody`/`TunnelDarkZoneController`/`Renderer` + известные упрощения `0.20.11`.
- `GAME_DESIGN.md` тоннель (`Dark Zone 0.20.11`) + уровни (`tunnel ... в DarkZone 280 + gravity 0.35 + zoom 1.65 + darkness 0.94/62 + coinGlow + edge`).
- `src/config.ts` + `src/core/Game.ts` + `src/physics/PlayerBody.ts` + `src/render/Renderer.ts` интеграция контроллера.

## [0.20.10] - Плавный тоннель + воронка + фикс движущейся платформы (2026-08-28)

### Added
- `config.tunnel` `funnelLen 42 / funnelH 26 / accel 950 / yLerp 9`, `config.cave` `darkness 0.92 / lightRadius 78` (было `0.55/130`).
- `EndlessLevel` воронка перед тоннелем: 2 короткие стенки `42×26` + диагонали, расширенный триггер `142h` + коридор `90h` (чистка только 10 монет в тоннеле, якорей/платформ/колец/шипов нет), выходной трамплин `44+24×12` (`platform + ramp`) на выходе.
- `PlayerBody` плавный тоннель: `tunnelSpeedCur 220→700` `accel 950`, `pos.y` lerp `yLerp 9` к центру, вход без телепорта (`max(vel.x,0.9|v|,220)` → `700`).
- `Renderer` `drawTunnelFunnels` — диагонали воронки (`#5e5868` треугольники + кромка), `drawCaveDarkness` `0.92` `78*zoom` `destination-out` после `hazards` (полная темнота кроме света).

### Changed
- `config.tunnel` `60м 5-6 → 60-90м (60+ jitter 30) 4-5 чанков` (воронка облегчает попадание, `tunnelCooldown=0` для первого).
- `AGENTS.md п.3` whitelist `tunnel rail 220→700 accel 950 / yLerp 9 funnel 42×26` + `moving≠ground`.
- `PHYSICS.md` порядок шага (`Tunnel rail` как #1) + раздел `Тоннель/Пещера/Moving`, `DEVELOPMENT_PLAN`/`GAME_DESIGN`/`TECHNICAL_DESIGN` — интервал/воронка/пещера `0.92/78`.

### Fixed
- `physics/Collision.ts` + `PlayerBody` `groundKind "moving"` — `moving≠ground` (`moving` → `moving`, не `ground`) — смерть на движущейся платформе «ПРИЗЕМЛИЛСЯ» исправлена.
- `src/render/Renderer.ts` порядок `drawCaveDarkness` после `hazards/fire` — мир в тоннеле тёмный кроме света, частицы/игрок поверх.

## [0.20.9] - Ветродуй + подвижные платформы + тоннель 700 + шахтный свет + breather 2/10 (2026-08-28)

### Added
- `config.wind` `40м 3-4 чанка 70×90 400 px/s²`, `config.moving` `50м 2-3 чанка amp 40 speed 1.2`, `config.tunnel` `60м 5-6 чанков 500-600 gap 90 700 10 монет`, `config.cave` `darkness 0.65 radius 110`.
- `level/types` `WindZone`, `Tunnel`, `Rect.moving*`, `LevelData.windZones/tunnels`.
- `EndlessLevel` `breather 2/10` из `starterPool`, `wall 30м 1-2 h135 top/bottom`, `cracked 15м 0.25`, `web off`, `wind/moving/tunnel` генерация, `tunnel` 2 стены + триггер + 10 монет.
- `Game` `wind push` + `moving carry` (coin + player), `PlayerBody` `tunnel rail 700` (whitelist), `Renderer` `drawWindZones` + `drawCaveDarkness` (радиальный свет).

### Changed
- `AGENTS.md п.3` whitelist `+ wind/moving/tunnel`.
- `PHYSICS.md` порядок шага + новые секции.

## [0.20.8] - Фикс застревания на раскачке + смягчение коммита в сталле (2026-08-28)

### Changed
- `config.rope` — `autoPump 780→860`, `pumpZone 28→30°`, `swingDamping 0.70→0.62` (в сталле `<280` зона `+8°`→38°, памп `×1.15`→989, damping `×0.72`→0.45) — выход из маятниковой ловушки без разгона на скорости, бустеры `800/900` не тронуты.
- `HookSystem` — `commitFactor` теперь `bypass при speed<350` + `floor 140` — быстрый тап в сталле даёт полный `+100/*1.1/280/noDamp`, на скорости `>350` как `0.20.7` теряет 15% но не ниже 140 (фикс deadlock `135° 5.9`).
- Доки: `PHYSICS.md` (`0.20.8`, pump/damping/highSpeed), `AGENTS.md п.3` (`860/30° +8°/+15% при <280 + 0.62/0.45 + <350 bypass floor 140`).

### Fixed
- Видео `2026-08-28 00-45-08`: на `10м` раскачка `95/75` с углом `~ -44°→7°` глохла на `160-190 px/s`, не могла улететь направо — теперь памп в нижней трети сильнее в сталле.

## [0.20.7] - Коммит на раскачку: фикс абуза длинного пролёта тапами (2026-08-27)

### Added
- `config.rope.attachCommitMin 0.12 / attachCommitFull 0.22` — окно коммита.
- `PlayerBody attachHoldTime / lastAttachHoldTime` — трекинг времени зацепа, сброс на `grounded`.

### Changed
- `HookSystem.attach` — `commitFactor 0 (<0.12с) → 1 (>0.22с) lerp, boosted bypass, <350 bypass`: `newVt = lerp(max(140,0.85*vt), fullNewVt, factor)` (быстрый тап на скорости теряет 15% и без `+100/*1.1/280/noDamp`, floor 140 от deadlock на прямой `135° 5.9 px/s`, в сталле <350 полный), `highSpeedNoDamp 0.75с*factor`, `downBias 0.35` только при `factor>0`. Спам в тайминг не разгоняет и затухает за 3 тапа, нормальный мах `>0.22с` и `boosted` от кольца/рампы — без изменений, воздух `700→500/2.2` не тронут.
- Доки: `PHYSICS.md` (`0.20.7`, attach assist/commit, highSpeed, Damping), `AGENTS.md п.3` (`+ commit 0.12/0.22 lerp 0.85 floor 140 <350 bypass`).

### Fixed
- Абуз из видео `2026-08-27 23-29-37`: цепочка коротких тапов держала `~850 px/s` на `30м+` без кача — теперь без коммита скорость падает (floor 140).
- Зависание на прямой `2026-08-28 00-47-07`: `94.2` `135° 5.9 px/s` вис на прямой — `0.85*vt` давал `5.9`, теперь `max(140,0.85*vt)`.

## [0.20.6] - Снижена скорость раскачки, бустеры не тронуты (2026-08-27)

### Changed
- Только swing: `autoPump 920→780 / zone 30→28 / boosted 1.12→1.08`, `flipBoost 45→30`, `swingDamping 0.60→0.70`, `maxAngular 7.8→7.0 / maxCentrifugal 900→820` — раскачка медленнее, `ramp 800 / ring 900 / boosted 11/1050 / flight 700→500/2.2 / ceiling 6` не тронуты.
- Доки: `PHYSICS.md` (`0.20.6`, `780/28° +30`), `AGENTS.md п.3` (`780/28° + ×1.08, +30`), `TECHNICAL_DESIGN.md`, `GAME_DESIGN.md`.

## [0.20.5] - Убрано искусственное замедление + плавный старт раскачки (2026-08-27)

### Changed
- Ослаблено гашение: `flightSlowdown 500→320/6 → 700→500/2.2` (`motion` 0.20.5) — в небе `900` почти не гасится; `ceiling dragRate 10→6`, `maxAngular 6.5→7.8 / maxCentrifugal 750→900` — 2-й оборот не режется; `swingDamping 0.45→0.60` + `autoPump 1050→920 / zone 35→30 / boosted 1.2→1.12 / flip 70→45` — старт помедленнее, но инерция и круги сохраняются.
- Доки: `PHYSICS.md` (`0.20.5`), `AGENTS.md п.3` (`920/30° + ×1.12`, `+45`, `drag 6`), `TECHNICAL_DESIGN.md`, `GAME_DESIGN.md`.

## [0.20.4] - Diversity: cracked / стены / паутина + интервалы (2026-08-27)

### Added
- `level/types.ts` — `Rect kind "cracked"/"wall"` + `WebZone {x,y,w,h}`, `LevelData.webs`.
- `config.cracked` (`40 + rand30м`, `ratio 0.13`, `breakDelay 0.5с`, `minGap 1`) — потрескавшиеся платформы после `40-70м`, трещины+тряска, ломаются через `0.5с` (таймер идёт даже если сошёл), не кучкуются.
- `config.wall` (`100м`, `interval 2-3` чанка, `12×50-75`, `yOffset 6`) — редкие вертикальные стены, кирпич, рикошет.
- `config.web` (`150-190м rand`, `interval 3-4` чанка, реже стен, `34×48`, `slowFactor 0.985`, `yJitter 18`) — паутина, полупрозрачная + диагонали, `vel*=0.985/кадр` внутри (whitelist `web drag`).
- `level/EndlessLevel.ts` — генерация: `chunksSpawned`, `wallCooldown/webCooldown`, `crackedStartPx/webStartPx` rand, `fixAnchors` после, `wallSpawned` взаимоисключительно с `web`, `prune` для `webs`.
- `physics/Collision.ts` — `groundKind "cracked"/"wall"` (не `ground` → не убивает), `PlayerBody groundKind` расширен.
- `core/Game.ts` — cracked timer + `splice` + `effects.onCoin`, web `for(...webs) vel*=0.985`.
- `render/Renderer.ts` — `drawSolids` cracked (тёмная/тряска/трещины) и стены (кирпич), `drawWebs` (пульс 0.82/0.12, диагонали).

### Changed
- `level/Level01.ts` — `webs: []`.
- Доки: `AGENTS.md п.3` (`+ web drag`), `TECHNICAL_DESIGN.md` (модули, endless `cracked/wall/web`), `GAME_DESIGN.md` (Опасности, Уровни), `DEVELOPMENT_PLAN.md` (`0.20.4`), `PHYSICS.md` whitelist (`web drag`).

## [0.20.3] - Инерция + Flip Boost: каждый оборот ускоряет (2026-08-27)

### Changed
- Инерция сохранена: `swingDampingFactor 0.87 → 0.45` (гашение `-13% → -55%` снято), `highSpeedNoDampTime 0.35 → 0.75с` — первый сильный толчок живёт весь зацеп, не глохнет через `0.35с`.
- Flip boost: `Game` при `flips > curFlips` (кольцо `stretch>0.99`, `2π`) добавляет `+70 px/s` по касательной (`config.rope.flipBoostSpeed 70`) — каждый полный оборот чуть ускоряет.
- Доки: `PHYSICS.md` (`0.20.3`, `0.45/0.75/flipBoost`), `TECHNICAL_DESIGN.md`, `AGENTS.md п.3` (`0.75с`, `flip boost`), `DEVELOPMENT_PLAN.md` (`0.20.3`).

## [0.20.2] - Буст-раскачка: сохранённая скорость после колец/рамп + сильная раскачка (2026-08-27)

### Changed
- Раскачка сильнее (вариант А): `autoPumpAccel 850 → 1050`, `pumpZoneDeg 30 → 35`, `boostedPumpFactor 1.2` в окне `boosted||highSpeedNoDamp>0` — разгон в нижней трети быстрее, после буста ещё сильнее.
- Скорость от колец/рамп сохраняется при зацепе: `highSpeedThreshold 500 → 450`, `highSpeedNoDampTime 0.15 → 0.35с`; `RopeConstraint` в окне `boosted||noDamp` клампы `6.5/750 → 11/1050` (при `L=80` потолок `520 → 880`, кольцо `900` не режется); `flightSlowdown` теперь `!attached && !boosted && highSpeedNoDamp<=0` — `0.35с` после быстрого зацепа не гасится.
- Доки: `PHYSICS.md` (таблица damping, swing/hook 0.20.2), `TECHNICAL_DESIGN.md` (модули, clamp `11/1050`), `AGENTS.md п.3` (`1050/35° + ×1.2`, `450/0.35с`, `11/1050`).

## [0.20.1] - Синхронизация доков с кодом + Ledge/WallClimb/Retract/HighSpeed (2026-08-27)

### Added
- `config.ledge` — Ledge Correction (corner nudge): `threshold 12`, `nudgeDuration 0.12с`, `nudgeForward 2 / nudgeUp 8`, `assistWindow 12` — плавный lerp на платформу с сохранением `vel.x`, без телепорта.
- `config.rope.wallClimbSpeed 650`, `highSpeedThreshold 500 / highSpeedBoost 1.1 / highSpeedNoDampTime 0.15с`, `oneTimeRetractFactor 0.85 (0.80>80) / oneTimeRetractDuration 0.25с / retractSpeed 55`.

### Changed
- `PlayerBody` — `platformSlideMaxSpeed 400 → 520`, логика `160*dt` + `wall climb 650*1.05` (`0.28` lerp, `pos.y -= 0.24*dt`) при `sideHit/headHit`, `wall shorten` `0.28` и `wall slide 0.78`, `ledgeNudging` early-out перед гравитацией, `one-time retract` заменил `reelSpeed 18→65` (замедленная подмотка), `highSpeed` attach (`noDamp + isHard` мгновенно), `gravityBoost/initialTautBoost` зафиксированы `1.0`.
- `EndlessLevel` — `fixAnchorsForPlatforms` уточнено: `90px` от торца + `120px+10` высоты (было `110/85` в доках), `maxRightX` теперь `max(width, maxRightX)`, перманентные `leftWall -240` + `spawnGround -200…900`.
- Доки: `AGENTS.md п.3` whitelist расширен (`one-time retract`, `platform slide 900/520`, `wall climb 650`, `ledge correction`, `high-speed 1.1/0.15с`), `PHYSICS.md` полностью переписан под `PlayerBody.update` порядок + таблицы `0.20.1`, `TECHNICAL_DESIGN.md` модули/упрощения/endless константы, `GAME_DESIGN.md` уровни/endless/juice.
- `HookSystem` — доки актуализированы (`microCd 0.2с + sameAnchor 0.2с/0.35`), high-speed путь описан.

### Fixed
- Рассинхрон доков с кодом после краша (отсутствовал `.git`): константы `fixAnchors`, `minRopeLength/reelSpeed`, `platformSlideMax` не совпадали с `config.ts`.

## [0.20.0] - Endless + Физика верёвки + Safe Starter (2026-08-27)

### Added
- `level/EndlessLevel.ts` — бесконечная генерация из нарезки `Level01` на `12×3711px` (`37.1м`), `dockGap 195px` строго между `lastAnchor/firstAnchor`, `Y ±50px` с клампом `[-30,40]`, `ahead 2500/prune 2000`, пул `3` активных чанка, `console.log('[Endless] Spawned chunk index:')` (`config.endless`).
- `starterPool` (`4` безопасных стартера `id -1…-4` из первых `4` чанков, без `ramps/hazards/rings`, монеты только на платформах) — `reset()` всегда первым спавнит случайный `STARTER_CHUNKS`, со 2-го — полный пул `12` сложных.
- `PlayerBody` — `platformSlideAccel 900 / max 520`, zero-friction скольжение при `ATTACHED` на платформе/стене/потолке + авто-отцеп `30px/s 0.1с`.

### Changed
- Физика верёвки: `stiffness 0.85→0.88`, `damping 0.10→0.12`, `tolerance ±0.03`, `dist>length` строго (провисание `tension 0`), `maxAngular 8.5→6.5`, `softMax 900→1150`, `maxCentrifugal 750` (лимиты пропеллера), `slackPhase 0.42с` → `LOCKED_RIGID` (`hardStiffness 1.0`, `tension 1.00`, `rope len` фиксирован), `initialTautBoost/gravityBoost 1.0` (убраны `1.3×/1.5×`).
- Кольца зацепа: `fixAnchorsForPlatforms` — отступ `≥110px` от торца платформы и высота `≥85px` над ней, центр платформы, иначе скольжение в боковину.
- Визуал верёвки: `sag = 0.09·(1-tension)·length` (провисание близко к кольцу, прямая при `>0.75`).
- `CameraController` — `setLevelWidth()`, `Renderer` — culling `ticks/markers` по камере (бесконечная ширина).
- `Hud` — `🧲` иконка рядом с монетами вместо тоста `МАГНИТ АКТИВЕН!`, `DeathScreen` — `gap 12px` между кнопками, `MainMenu` — `✓ ЗАБРАНО` серо-прозрачная `opacity 0.4`.

### Fixed
- Пустота после `37м` (стык чанков) — `lastObjectX/firstObjectX` + `maxRightX`, `endX = offset+max(width,maxRight)`, перманентная земля `-200…900`.
- Кольцо над левым торцом платформы — центрирование.
- Залипание на платформе с натянутой верёвкой — `ang_vel 11.2→0.12` → скольжение + отцеп.

## [0.19.0] - UX-правки (новички и полиш; запросы владельца)

### Added
- `ui/icons.ts` — `ICON_COIN` (SVG-иконка монеты) вместо эмодзи `🪙`, которое не рендерится пиксельным шрифтом (fallback «куб с ?»). Используется в балансе меню, наградах заданий, «СОБРАНО» на экране смерти и счётчике в забеге.
- `Quests.reportLive()` + `beginRun()`: прогресс заданий (монеты, дистанция, кольца, ускорители, зацепы) обновляется в реальном времени, тосты `showQuestToast` показываются сразу при выполнении в забеге. В `Game` добавлена дедупликация тостов по id (`toastedQuests`), чтобы на экране смерти они не дублировались.

### Changed
- Монеты: `config.gameplay.coinRadius` 5 → 7.5 (увеличены в 1.5 раза).
- Камера: нижняя граница экрана ограничена дном земли (`groundBottom − camera.groundMargin`), при падении в яму камера застывает и не показывает пустоту под картой.
- Уведомления (`Hud.showNotice`): вертикальный стек, новые не накладываются на предыдущие.
- Рампы: авто-запуск при любом приземлении на платформу с ускорением (убрано требование `vel.x > 0`) — новичок, упавший «спиной», сразу едет по трамплину вправо, `facing` разворачивается автоматически.
- Меню заданий: кнопка награды уменьшена (фиксированный размер SVG 14px, убран `min-width`); бейдж заданий теперь пустой квадрат-индикатор без цифры; скрыты системные скроллбары модалки (`scrollbar-width: none` + `::-webkit-scrollbar` 0); текст заданий в начале забега (`.quests-intro`) увеличен 10px → 15px; тости выполнения заданий крупнее и ярче.

## [0.18.2] - Синхронизация документации с кодом (поведение не менялось)

### Docs
- TECHNICAL_DESIGN: модуль DailyTasks -> Quests (0.17); «Известные упрощения» переписаны под Этап 5 (Ads-мок, точечный UI-звук).
- PHYSICS/GAME_DESIGN/TESTING: микро-кд зацепа 0.2 с; пример задания в 11.5 заменён (задание скорости удалено).
- README: статус v0.18.1 / Этап 5 IN PROGRESS; структура src актуализирована.

## [0.18.1] - Микро-кулдаун зацепа (запрос владельца)

### Added
- rope.hookCooldown 0.2 с (0.18.1: 0.1 -> 0.15 -> 0.2 по фидбеку): глобальный микро-кд после каждого зацепа; нажатия в окне игнорируются (без detach и буфера). На выбор якоря/ощущения не влияет — гасит только мгновенные двойные срабатывания. Debug `hook (cd ...)` показывает max(sameCd, microCd).

## [0.18.0] - Магнит за rewarded-рекламу (заглушка; запрос владельца)

### Added
- `core/Ads.ts` — rewarded-адаптер: мок-оверлей «🎬 РЕКЛАМА (ЗАГЛУШКА)» 1.6 c → onReward. Точка замены на Yandex SDK (Этап 7).

### Changed
- Магнит больше НЕ покупается за монеты (config -magnetRoundCost): только за просмотр рекламы → magnetCharges = 3.
- Кнопка меню: заряды 0 → «МАГНИТ (3 ЗАБЕГА) · ▶ ЗА РЕКЛАМУ» (всегда активна); заряды > 0 → золотая «АКТИВЕН: X/3», заблокирована до исчерпания.
- Награда: джингл успеха (4 ноты, MainMenu.playSuccessJingle) + золотое свечение armed-состояния.

## [0.17.0] - Quests System: 21 ежедневное по дням недели + недельная цепочка (запрос владельца)

### Added
- `core/Quests.ts` (заменил DailyTasks.ts): ЕЖЕДНЕВНЫЕ — фиксированные 3 задания на каждый день недели (21 в пуле, награда 10◉): ямы подряд, монеты точные/суммарные, кольца, обороты, секунды на зацепе, дистанция за забег, зацепы за забег, бусты (кольца+трамплины) за забег, смерти от огня, использование магнита.
- НЕДЕЛЬНАЯ ЦЕПОЧКА из 10 прогрессивных заданий (награды 15→150◉, обновление по ISO-неделе с понедельника): суммарные дистанция/монеты/перекруты/кольца/магнит/ямы, дистанция за один забег, «все 3 ежедневных 3 дня подряд» (стрик allDaily). Последовательная разблокировка (🔒), прогресс копится всегда.
- Статистика забега расширена: зацепы, бусты (кольцо/трамплин-рельс через PlayerBody.railActive), дистанция, max оборотов, max секунд на зацепе. Правила: «суммарно» — add между забегами; «за один забег/подряд» — max/streak.
- Модалка заданий: секции ЕЖЕДНЕВНЫЕ/ЗАДАНИЯ НЕДЕЛИ, карточки с пиксельным прогресс-баром и кнопкой [🪙 +reward]; перелёт монет масштабируется на награду (до 150 монет).
- Save: weeklyWeek/weeklyProg/weeklyClaimed, allDailyLast/allDailyStreak; taskIds переведены на строковые id. F9 сбрасывает и недельные.

### Changed
- config.daily урезан до наград входа и taskReward (цели заданий — в определениях пула). Убрано задание «разгонись до 850 px/s».

## [0.16.2] - Дебаг F9: сброс заданий дня

### Added
- F9 (только при открытом F3-дебаге): сброс прогресса и статусов забора заданий дня (набор не меняется — сид от даты), тост-подтверждение. Для тестирования без ожидания следующего дня.

## [0.16.1] - Coin Fly Effect + магнит «покупка = 3 заряда» (запрос владельца)

### Changed
- Забор награды: спавн 10 пиксельных монет у кнопки -> взрыв-разлёт (30-50 px, 0.2 c, easeOutQuad) -> полёт по дуге (безье, easeInQuad) по очереди со stagger 40 мс; каждый прилёт: пульс баланса 1.2x, джингл WebAudio square с ростом тона (+55 Гц/монету), счётчик +1. Баланс во время полёта не перезаписывается из сейва.
- Магнит: покупка = полный набор magnetCharges = 3 (было +1); активный свитч показывает «МАГНИТ: N/3», покупка заблокирована пока заряды > 0. Списание 1/забег — без изменений. Цена осталась 20◉ (решение владельца ранее).

## [0.16.0] - Quests System Polish (запрос владельца)

### Added
- Кумулятивное задание «Собери 50 монет (суммарно)» (config daily.coinsTotalTarget): прогресс копится через забеги, смерть не сбрасывает; пул заданий 6 -> 7.
- Кнопка забора [🪙 +10] в модалке заданий: по клику монета-эмодзи летит в плашку баланса топ-бара (0.55 c), плашка вспульпивает, затем начисление +10◉ и статус «ЗАБРАНО».
- Intro-список заданий на старте каждого забега (Hud.showQuestsIntro): левый верхний угол, прозрачный фон, пиксель-текст с чёрной обводкой, «• Текст: N/M»; появление 0.3 c -> удержание ~3 c -> затухание.

## [0.15.7] - Откат окна поражения к версии 0.15.4 (решение владельца)

### Reverted
- Premium-редизайн 0.15.6 откатён: вернулись вертикальные полупрозрачные плашки РЕКОРД/СОБРАНО, ЗАНОВО 52px (#3f8930, bevel), В МЕНЮ 36px серая (opacity 0.7), заголовок #ff4f30, число 72px #ffcd75. Тёмный оверлей с blur, скрытие HUD/debug и бейдж NEW! — сохранены (появились позже 0.15.4 и правкой не затрагивались).

## [0.15.6] - Game Over Premium: переписана вёрстка окна (запрос владельца)

### Changed
- Вёрстка с нуля: .death-inner фиксированная ширина 264px (мобилка 232), все элементы width:100%, flex-колонка gap 16px.
- Заголовок НЕУДАЧА! — ярко-красный #ff2e2e с чёрной пиксельной обводкой (8-стороняя text-shadow).
- Дистанция: золотое число 64px + «м» 26px на одной базовой линии (flex baseline).
- Статистика — ОДНА плашка-грид 1fr 1fr (фон #12141d, рамка #2a2d3d): слева 🏆 рекорд (+бейдж NEW! в углу ячейки при новом рекорде), справа 🪙 +N; между колонками разделитель.
- ЗАНОВО: 48px, фон #2ecc71, обводка 3px #111, белый текст; В МЕНЮ: без фона/рамки, серый текст #888 (hover светлее). Старые .death-btn*/.death-plate классы удалены.

## [0.15.5] - Quest Toast Redesign (запрос владельца)

### Changed
- Тост выполнения задания — двухстрочная карточка: строка 1 «✓ ЗАДАНИЕ ВЫПОЛНЕНО!» (#2ecc71), строка 2 — название задания белым; «забери в меню» убрано.
- Стиль: фон #181a24, рамка 2px #2ecc71, слева зелёная галочка в пиксельной рамке; top 20px по центру (несколько тостов складываются стопкой с шагом 78px).
- Анимация: вылет сверху с пружиной (ease-out-back overshoot), удержание ~2.5 c, плавный уход вверх (3.5 c всего).

## [0.15.4] - Финальный рефакторинг окна поражения (запрос владельца)

### Changed
- .death-panel: flex-колонка с gap 16px (мобилка 12px), padding 32px 24px 24px — блоки не касаются рамки.
- Debug-оверлей (F3) скрывается при открытии окна смерти, возвращается на resetRun.
- Плашки РЕКОРД/СОБРАНО — вертикально по центру, полупрозрачный фон rgba(255,255,255,0.05) без рамок; бейдж нового рекорда сокращён до [NEW!], золотая подсветка без глоу.
- ЗАНОВО: зелёная, фиксированная высота 52px (мобилка 46), на всю ширину; В МЕНЮ: компактная 36px, не на всю ширину, opacity 0.7 (hover 1).

## [0.15.3] - Redesign окна поражения (запрос владельца)

### Changed
- Оверлей смерти темнее: rgba(10,10,18,0.85) + backdrop blur(4px); игровой HUD и кнопка ⟳ полностью скрываются на время окна (возвращаются в resetRun).
- Иерархия: НЕУДАЧА! (красно-оранжевый) -> КРУПНАЯ дистанция (72px, м мельче) -> две плашки в ряд: «🏆 РЕКОРД: N м» и «🪙 СОБРАНО: +N»; новый рекорд = золотая плашка + пульсирующий бейдж NEW BEST!; near-miss сохранён под плашками.
- Кнопки: ЗАНОВО — основная (зелёная, крупная, обводка 3px #111, bevel), В МЕНЮ — второстепенная (тёмно-серая, мельче). DeathScreen.show принял флаг isNewBest.

## [0.15.2] - Press Start 2P + живой фон-пещера меню (запрос владельца)

### Added
- Шрифт Press Start 2P подключен первым в --pixfont (латиница/цифры); для кириллицы автоматический фолбэк на пиксельный Pixelify Sans (в PS2P нет русских глифов). Глобальная пиксельная тень text-shadow: 2px 2px 0 #000 на меню/модалках/экране смерти.
- Живой пещерный фон меню (canvas .mm-bg внутри MainMenu, общий rAF-цикл): 3 слоя параллакса скал (сталактиты/сталагмиты, скорость 6/14/26 px/с), деревянные крепи в среднем слое, свисающие цепи в ближнем; 46 поднимающихся оранжево-жёлтых искр (Fire Sparks); круговая подсветка за персонажем + виньетка по краям.

### Changed
- Размеры шрифтов меню ужаты под широкие метрики PS2P (топ-бар 28->20, магнит 18->14, лого clamp 26..52).

## [0.15.1] - Main Menu Pixel Polish (запрос владельца)

### Changed
- Шапка: монеты/рекорд сдвинуты к центру (padding 0 10%), каждая в тёмной пиксельной плашке (#1a1c26, border #333), шрифт +27%, иконки 🪙 и 🏆.
- Центр: превью куба x1.5 (198x150, 1:1 пиксель) — idle-покачивание вверх-вниз вместо прыжков, мягкая тень, breathing-скейл; лого и ИГРАТЬ +15-20%; ИГРАТЬ и МАГНИТ получили тёмную обводку 3px #111.
- Магнит куплен -> золотая рамка + текст «АКТИВИРОВАН (N/3)».
- Нижняя панель: плавающие кнопки 64x64 (bottom 40px, gap 24px) с подписями ЗАДАНИЯ/СКИНЫ; иконка скинов = пиксельный сундук; бейдж заданий = зелёный квадрат #2ecc71 с ЧИСЛОМ готовых к забору наград, пульсация, виден только когда >0.

## [0.15.0] - Магнит: 20◉, 3 заряда, счётчик в меню (решение владельца)

### Changed
- Магнит подешевел: 30 -> 20◉.
- Магнит теперь на 3 ЗАБЕГА: заряды копятся (максимум 3, можно докупать), каждый забег с магнитом списывает 1; свитч в меню показывает «ОСТАЛОСЬ N/3» (в активном состоянии заблокирован). SaveData: magnetPending -> magnetCharges (миграция старого флага = 3 заряда).
- Из нижнего бара меню убрана иконка магнита — остались [Задания][Скины]; магнит живёт только в свитче над ИГРАТЬ.
- config: +upgrades.magnetMaxCharges 3.

## [0.14.0] - Pixel-Art Mine UI: редизайн главного меню (запрос владельца)

### Added
- Пиксельный шрифт Pixelify Sans (Google Fonts; выбран вместо Press Start 2P/Silkscreen — единственный с кириллицей), глобальная --pixfont.
- Pixel UI kit: .px-panel/.px-btn — каменные 9-slice плашки и кнопки с bevel-рамками (inset box-shadows, без скруглений), применены к меню, экрану смерти и тостам.
- Главное меню перестроено: TOP BAR (кошелёк ◉ слева / РЕКОРД справа), ЦЕНТР (лого → canvas-превью текущего скина с анимацией прыжка/squash/моргания → золотой свитч магнита «МАГНИТ +56px — 30◉» со свечением в купленном состоянии → массивная ИГРАТЬ), BOTTOM BAR из трёх пиксельных SVG-иконок [Задания][Магнит][Скины] + зелёный бейдж на [Задания], когда есть незабранное.
- Модалка ЗАДАНИЯ ДНЯ: прогресс-строки и кнопка «ЗАБРАТЬ» (+10◉ за задание). Награда больше НЕ выдаётся автоматически по завершении задания — только забором в меню (SaveData += taskClaimed).
- Модалка СКИНЫ: сетка карточек 3×N (цветной куб, цена ◉ или «ВЫБРАНО»).

### Changed
- DailyTasks.list() отдаёт claimed; новый claimTask(index); Game.claimTask начисляет монеты.
- Экран смерти/кнопки переведены на пиксельные рамки; media coarse адаптация нового меню.

## [0.13.0] - Апгрейд радиуса удалён; магнит = приколюха на 1 раунд (решение владельца)

### Removed
- Апгрейд РАДИУС ЗАЦЕПА (3 уровня) удалён полностью: hookRadius — константа ядра (150), HookSystem.radius-поле убрано.
- Уровневый МАГНИТ МОНЕТ (×3) удалён.

### Changed
- Магнит — разовая покупка в меню («ПЕРЕД ЗАБЕГОМ», 30◉): следующий забег собирает монеты радиусом 70 px (+56); списывается по завершении забега; тост «МАГНИТ АКТИВЕН!» на старте; magnetPending хранится в сейве (переживает перезагрузку до старта).
- config: upgrades -> { magnetRoundCost: 30, magnetRunBonus: 56 }; SaveData: hookLevel/magnetLevel -> magnetPending.

## [0.12.0] - Главное меню вместо «Мастерской» (решение владельца)

### Added
- Главное меню (`ui/MainMenu.ts`, состояние MENU в Game): логотип, ▶ ИГРАТЬ (ПРОБЕЛ/R тоже стартуют), РЕКОРД + КОШЕЛЁК, апгрейды, скины, задания дня + стрик — вся прогрессия живёт в меню.
- Фон меню = замороженная сцена уровня за полупрозрачным оверлеем (физика в MENU не тикает, процедурные угольки/мерцания живут от elapsed).

### Changed
- Экран смерти: «МАСТЕРСКАЯ» → «В МЕНЮ» (второстепенная серая); ЗАНОВО остался мгновенным ретраем.
- Ежедневная награда выдаётся при входе в меню (не только на старте страницы); удалён `ui/ShopScreen.ts`.

## [0.11.0] - Этап 5: Progression

### Added
- `core/Save.ts`: сейв одним ключом localStorage (`rope-rush-save-v1`) — кошелёк монет, best (с миграцией старого ключа), уровни апгрейдов, скины, ежедневка+стрик, задания дня.
- Монеты из забега в конце зачисляются в постоянный кошелёк (смерть не отбирает собранное).
- Мастерская (кнопка на экране смерти, `ui/ShopScreen.ts`): апгрейды РАДИУС ЗАЦЕПА (+12 px ×3 уровня, 20/60/150◉) и МАГНИТ МОНЕТ (+26 px радиуса сбора ×3, 15/45/120◉), 3 скина (мятный 50◉, лиловый 150◉) без влияния на gameplay. Air control как апгрейд ПРОПУЩЕН (решение владельца).
- Ежедневная награда: первый вход дня 25◉ + 5◉/стрик (кап 7 дней), пропуск дня сбрасывает стрик.
- Задания дня (`core/DailyTasks.ts`): 3 из пула 6 по сиду даты (умереть в яме 2 забега подряд / ровно 10 монет / 5 перекрутов за один зацеп на натянутой верёвке / 3 кольца / 6 c на одном зацепе / 850 px/s); +10◉ за каждое, тосты, прогресс между забегами. Перекрут = 360° угла при stretch > 0.99 в пределах одного зацепа (Game.fixedUpdate).
- Renderer.setSkin: цвет куба из выбранного скина.

### Changed
- Game: bestM переведён на Save.data; die()/finishRun() приняли причину (fall/fire/spike/ground/restart) для заданий; runRings/runMaxSpeed/перекруты/attachTime собираются за забег; collectCoins использует радиус с магнитом; HookSystem.radius — эффективный радиус (config + апгрейд).
- config: +gameplay.coinPickupRadius, +upgrades.*, +skins.*, +daily.*.

### Docs
- GAME_DESIGN: разделы «Прогрессия» и обновлённые «Монеты»; TECHNICAL_DESIGN: модули Save/DailyTasks/ShopScreen, PLANNED обновлён; TESTING.md: раздел 11.

## [0.10.2] - Отметки 100 м прозрачнее (ревизия владельца)

### Changed
- Цвет линии отметки 100 м: #7b88b8 -> rgba(123,136,184,0.4) — пунктир заметно прозрачнее, вспышка при пересечении не изменена.

## [0.10.1] - Отметки 100 м: пунктир во весь экран + вспышка при пересечении

### Added
- Отметка 100 м = вертикальный ПУНКТИР от верха мира до поверхности земли (level.groundY, на земле не рисуется), платформы перекрывают линию.
- Пересечение линии игроком (maxX в fixedUpdate) -> два коротких белых мигания линии: окна 0..0.11 c и 0.22..0.33 c, общее время 0.5 c. config: +juice.markerFlashTotal/On/Period. types: +LevelData.groundY.

## [0.10.0] - Правки по плейтесту тест3 (Этап 4)

### Removed
- Пилы удалены ПОЛНОСТЬЮ (решение владельца, п. 9.3): объекты уровня (12 шт.), рендер (корпус/зубья), тип Hazard.move + hazardPos(t) — движущихся опасностей в игре нет. Шипы не затронуты.

### Changed
- Отметки 100 м (п. 9.5) подняты из-под земли в воздух: линия y 90..210, подпись на y 84; цвет ярче (#7b88b8).
- Маркер куба за верхним краем (п. 9.11) перекрашен из жёлтого цвета куба/HUD (#ffcd75, сливался с интерфейсом) в голубой #41a6f6.
- Галочки трамплина (п. 9.8) подняты выше (y0-28 вместо y0-15) и получили тёмную тень (+1,+1) — больше не сливаются с золотыми монетами платформы.
- Squash & stretch усилен (п. 9.15): squashAmount 0.4 -> 0.55, полная деформация на 480 px/s (было 700); слабые удары по-прежнему деформируют пропорционально слабо (порог 140 не тронут). Клампы масштаба вынесены в config: juice.squashScaleMin 0.4 / squashScaleMax 1.65.
- Near-miss окно (п. 9.6): 12 -> 25 м (config gameplay.nearMissWindow). П. 9.6 в тесте не воспроизводился не из-за бага: рекорд владельца намного выше тестовых забегов и недобор почти никогда не попадал в узкое окно.

### Docs
- GAME_DESIGN (Опасности — пилы REMOVED; squash-цифры), TECHNICAL_DESIGN (модули level/render), DEVELOPMENT_PLAN (итог плейтеста), TESTING.md (9.3 помечен удалённым, 9.5 уточнён).

## [0.9.9] - Чистка: доки и мёртвый код (поведение не менялось)

### Fixed
- DEVELOPMENT_PLAN.md: удалён дубль «Этап 4 — TODO» (актуальная запись — IN PROGRESS с итогами 0.6.0).
- TESTING.md 1.6: пункт «сквозь платформу не цепляет» противоречил решению 0.3.23 (LOS удалён, зацеп сквозь платформы разрешён) — переписан под актуальное поведение.
- Game.frame: выправлена индентация блока else в ветке RUN; удалён избыточный вложенный `if (this.state === "run")` (всегда истинен внутри ветки).
- DeathScreen: удалён неиспользуемый export type DeathCause (не нужен с 0.9.5).
- .gitignore: +smoke_tmp/.

## [0.9.8] - Документация: Этап 8 «Endless Generation» (решение владельца)

### Added
- Бесконечная процедурная генерация добавлена КАК БУДУЩИЙ ЭТАП 8 (TODO, после запуска на Яндекс Играх), код не затронут: DEVELOPMENT_PLAN (этап + критерии), GAME_DESIGN (полная спецификация владельца: чанки 3-в-памяти с пулом, гарантии проходимости, взвешенный спавн, прогрессия сложности), TECHNICAL_DESIGN (PLANNED модули ChunkManager/LevelGenerator).

## [0.9.7] - UI крупнее и по центру (запрос владельца)

### Changed
- HUD перенесён в верхний центр (left 50% + translateX, text-align center), шрифты увеличены: дистанция 22->32 px (мобилка 18->26), best 11->14, монеты 13->18.
- Кнопка ⟳: рядом с HUD справа от центра (left calc(50% + 130px), мобилка +105), размер 44->52 px.
- Окно смерти крупнее: панель 28x44 -> 40x72 padding, заголовок 26->44 px, статы 15->22 px, кнопки 16->20 px, near-miss 14->20 px; отдельные размеры для coarse-pointer.
- CSS-класс .death-cause удалён (элемент убран ещё в 0.9.5).

## [0.9.6] - Окно смерти сразу при рестарте; R/ПРОБЕЛ в окне; затемнение ⟳ (запрос владельца)

### Changed
- Рестарт в забеге (R / ⟳): death-FX + окно смерти открываются СРАЗУ (пауза restartFxTime удалена).
- В окне смерти ЗАНОВО срабатывает также от R и ПРОБЕЛ. Защита restartLockTime 0.3 c после resetRun: повторные нажатия R не вызывают requestRestart — куб не умирает снова на спавне.
- #restart-btn z-index 20 -> 5: при открытом окне смерти кнопка затемняется оверлеем вместе с игрой и HUD, клик по ней невозможен.
- config: -juice.restartFxTime, +juice.restartLockTime 0.3.

## [0.9.5] - Причина смерти убрана; рестарт завершает забег окном смерти (запрос владельца)

### Changed
- DeathScreen: строка причины удалена (и CAUSE_TEXT, и causeEl) — только «НЕУДАЧА!» + ДИСТАНЦИЯ/РЕКОРД/МОНЕТЫ + near-miss. show() без параметра cause.
- Рестарт в забеге (R / ⟳): после death-FX и паузы 0.35 c теперь finishRun() — обновляется BEST/near-miss и показывается окно смерти с данными забега; ЗАНОВО/R стартует новый. die() без параметра; Game больше не импортирует DeathCause.

## [0.9.4] - Экран смерти по-русски + рестарт с анимацией (запрос владельца)

### Changed
- Экран смерти: заголовок всегда «НЕУДАЧА!», причина строкой ниже (упал / огонь догнал / на шипах / распилен / приземлился), надписи русские: ДИСТАНЦИЯ / РЕКОРД / МОНЕТЫ; кнопки ПРОДОЛЖИТЬ (revive, скрыт) и ЗАНОВО. CSS: +death-cause.
- Рестарт во время забега (R / ⟳): requestRestart() — death-FX (взрыв куба на месте, вспышка, тряска) + пауза restartFxTime 0.35 c, затем resetRun. Физика в паузе не тикает. RETRY/R после смерти мгновенны как прежде (ритм смерти сохранён).
- config: +juice.restartFxTime 0.35.

## [0.9.3] - Death FX, мини-версия (запрос владельца; анимация/звук — Этап 6)

### Added
- Смерть: куб скрывается и взрывается 26 частицами (#ffcd75/#f4f4f4, жизнь ~0.7 c, лёгкий сдвиг вверх), импульсная тряска камеры 4 px с exp-распадом (deathShakeDecay 5), тёплая вспышка экрана 0.3 c (#ffd9a0, alpha до 0.55). Renderer.onDeathFx/resetFxState; Effects.onDeath. resetRun чистит состояние.
- config: +juice.deathBurstCount/deathBurstSpeed/deathParticleLife/deathShakePx/deathShakeDecay/deathFlashLife.

## [0.9.2] - Collision Squash & Stretch (запрос владельца)

### Added
- Сплющивание куба при ударе об опору (платформы/земля/стены/потолок) на скорости > squashMinImpact 140: по нормали удара — горизонталь до scale 1.4/0.6, вертикаль до 0.6/1.4; сила пропорциональна impactVelocity (полная на 700). Плавный возврат к 1:1 exp(-rate*dt), rate 16 ≈ 95% за 0.19 c.
- Только визуал: Collision.moveAndCollide + флаг headHit (информативный), PlayerBody.lastImpact — презентационное событие (pre-collision скорость), гасится в Game.frame -> Renderer.onPlayerImpact. Разрешение коллизий/velocity не изменены.
- config: +juice.squashMinImpact/squashFullImpact/squashAmount/squashRecoveryRate.

## [0.9.1] - Juice / Screen FX (запрос владельца)

### Added
- High-Speed FX при speed > 650 (config.juice.speedFxThreshold): белый хвост из последних позиций (12 точек), фантомные копии куба каждые 0.05 c / жизнь 0.2 c, squash & stretch до +45% по вектору движения.
- Fire Proximity при gap < warnGap: пульсирующая красная виньетка периметра (2.2 Гц, ~gap²), микро-тряска камеры до 1.6 px, зум до x1.07 — только в render-трансформации, логическая камера/потолочная зона не тронуты.
- Impact FX: burst 10 голубых частиц + пульс ромба при зацепе; 8 золотых искр + всплывающий «+1» при монете. resetRun чистит эффекты.
- Новый модуль `render/Effects.ts` (presentation-state: частицы/фантомы/хвост/тексты/пульсы). Константы — `config.juice`. Velocity НЕ пишется — whitelist AGENTS п.3 не менялся.

## [0.9.0] - Удаление комбо (решение владельца)

### Removed
- Комбо-счётчик зацепов (COMBO xN в HUD) удалён полностью: инкремент на новый зацеп и сброс на платформе в Game, элемент .hud-combo + Hud.setCombo. Gameplay-эффекта у комбо не было (множитель очков не вводился).
- Доки синхронизированы: GAME_DESIGN (раздел помечен REMOVED), DEVELOPMENT_PLAN (Этап 4), TESTING (бывший 9.5 удалён, нумерация сдвинута).

## [0.8.9] - High-Altitude Safety Zone: потолочная вязкость, маркер, slow-mo (запрос владельца)

### Added
- Вязкая зона у потолка: выше верхней кромки камеры vel.y гасится exp(-dragRate 10*dt) + доп. гравитация 600 вниз (vel.x не трогается) — траектория закругляется, «в космос» не улететь. Game.fixedUpdate, whitelist AGENTS п.3 (+ceiling drag). config: +ceiling.*.
- Off-screen marker: пока куб выше кромки — жёлтая стрелка на верхнем крае экрана по X игрока (screen-space, clamp к краям).
- Safety slow-mo: timeScale 0.75 (плавный lerp 8/с) пока куб выше кромки и падает (vel.y > -50); аккумулятор физики умножается на timeScale, рендер идёт в реальном времени. config: +ceiling.timeScale.

## [0.8.8] - Фиксированные скорости бустов; трамплин = изгиб платформы (ревизия владельца)

### Changed
- Трамплин: скорость на рельсе и вылете ФИКСИРОВАННАЯ 800 px/s (ramp.launchSpeed; было max(|v|x1.4, 260)). Кольцо: ФИКСИРОВАННЫЕ 900 px/s по вектору движения (rings.boostSpeed; было x1.5).
- boosted-флаг: после трамплина/кольца flightSlowdown НЕ действует (скорость не гасится сама), сброс при зацепе или посадке.
- Трамплин визуально = ИЗГИБ платформы (одна деталь: плоскость -> загиб вверх, постоянная толщина 12), не треугольник поверх. Renderer рисует из level.ramps напрямую (ступени-детекторы невидимы). config: -ramp.minRampSpeed/boostFactor, +ramp.launchSpeed 800; -rings.boostFactor, +rings.boostSpeed 900.

## [0.8.7] - Маркер ускорения в пиксельном стиле (ревизия владельца)

### Changed
- Галочки ускорения перерисованы как два пиксельных двойных шеврона «>> >>» (блоки 3x3, жёлтые) над платформой — по референсу владельца.

## [0.8.6] - Трамплин-губка ×1.4 с галочками; монеты-дуга убраны (ревизия владельца)

### Changed
- Рампа = короткий загиб вверх на конце платформы (губка 24x12 px, ~27°) по скетчу владельца, визуально сплошной клин.
- Ускорение: при входе на рельс скорость x1.4 (ramp.boostFactor; было сохранение без ускорения) — «2 галочки» рисуются жёлтым над платформой.
- Монеты-дуга по направлению вылета УДАЛЕНЫ; на плоской части перед трамплином остаются 1-2 монеты.
- config: -ramp.refLaunchSpeed, +ramp.boostFactor 1.4.

## [0.8.5] - Рельс с платформы, вылет вверх, монеты по дуге (ревизия владельца)

### Changed
- Rail-Snap начинается на ПЛАТФОРМЕ (плоская часть), а не на рампе: путь рельса = плоская часть -> подъём -> вылет. RampSpec: x0 = левый край платформы, +flatRun/slopeRun/slopeLen.
- Вылет чуть вверх (угол рампы ~15°), монеты-дуга перестроены под первые 0.24 с баллистики (t = 0.04 + j*0.05) от refLaunchSpeed 450 — теперь дуга идёт слегка ВВЕРХ и собирается по пути (раньше монеты уходили вниз: t до 0.63 с за пиком).
- config: ramp.refLaunchSpeed 300 -> 450.

## [0.8.4] - Ramp Rail-Snap: рельс по рампе с сохранением скорости (запрос владельца)

### Changed
- Ramp exit impulse (0.8.0) заменён на Rail-Snap: посадка на рампу (vel.x > 0) = режим рельса. rampSpeed = max(|v|, minRampSpeed 260) поддерживается всюду вдоль плоскости (dir = normalize(run, rise)), vel = dir * rampSpeed каждый шаг — гравитация/damping не действуют, микро-отскоки исключены (позиция движется по плоскости, Y прилипает). Вылет за endX: vel = dir * rampSpeed. Зацеп снимает рельс. Движение влево на рампу — обычная физика.
- Дуга монет за рампой считается той же баллистической формулой от refLaunchSpeed 300 — траектория вылета совпадает с монетами.
- Монеты на плоской части рамповой платформы: 1-2 (rng) перед подъёмом.
- config: -ramp.exitBoostX/exitUpFactor, +ramp.minRampSpeed 260 / refLaunchSpeed 300. types: +RampSpec, LevelData.ramps. AGENTS п.3: ramp exit impulse -> ramp rail.

## [0.8.3] - Directional anti-spam + same-anchor penalty (запрос владельца, замена глобального кулдауна)

### Changed
- Глобальный grappleCooldown 0.25 с (0.5.5) УДАЛЁН. Замена:
  - Directional anti-spam: отсоединился от якоря СЛЕВА (anchor.x <= player.x) — повторный зацеп за НЕГО блокирован 0.2 с (sameAnchorCooldown); якорь справа — перезацеп мгновенно.
  - Same-anchor penalty: последний якорь +0.35 к score (sameAnchorPenalty) — альтернативы выигрывают, без альтернатив старая точка всё равно цепляется.
- config: -rope.grappleCooldown, +rope.sameAnchorCooldown 0.2 / sameAnchorPenalty 0.35. findAnchor снова без fireGap (блок near-fire не нужен — штраф работает везде).

## [0.8.2] - Рамповые платформы ×1.5, кольца ×1.5 (ревизия владельца)

### Changed
- Рамповые платформы длиннее в 1.5 раза (рампа по-прежнему в правой половине) — легче попасть на рампу.
- Кольца: радиусы ×1.5 (outer 33, inner 21, trigger 24).

## [0.8.1] - Гладкая рампа + надёжный триггер колец (фиксы по фидбеку владельца)

### Fixed
- Смерть на ступенях рампы: при подъёме (vel.y < 0) перекрытие со следующей ступенью решалось как head-bump и вбивало куба под платформу -> падение на землю -> смерть. Рампа в Y-коллизии теперь решает ТОЛЬКО посадку (dy>0); подъём сквозь ступени свободен, depenetrate толкает вверх.
- Рампа визуально сплошной клин (полигон по группе ступеней), физика — 8 ступеней по 2 px (было 4 по 4) — подъём плавный.
- Кольца срабатывали не всегда: триггер был точечный (< innerRadius в фиксированном шаге) — быстрый пролёт мимо центра не считался. Теперь отрезок движения (prev->cur позиция) пересекается с triggerRadius 16 (config +rings.triggerRadius).

## [0.8.0] - Рампы, сетки монет, ускоряющие кольца (запрос владельца)

### Added
- Ramp Platform: каждая 4-я платформа — правая половина лесенка вверх (4 ступени по 4 px, сквозные сбоку: X-коллизия и depenetrate рампы только вверх). Сход вправо = импульс ×1.2 по X + вверх 0.4×|vel.x| (PlayerBody, rampArmed-эдж). За рампой дуга из 5 монет по вылету. config: +ramp.exitBoostX/exitUpFactor.
- Coin Grid 3×3: редко (~8% широких промежутков между якорями) в воздухе ниже линии якорей.
- Boost Rings: ~15% промежутков, верх карты (y 70-125); пролёт через центр (< innerRadius 14) = ×1.5 скорость по вектору + белая вспышка-волна (ring.flash, затухает в Game). Одноразовые за забег, reset в resetRun. config: +rings.*.
- AGENTS.md п.3 whitelist: +ramp exit impulse (PlayerBody), +boost ring (Game.checkRings).
- Collision: Rect.kind + "ramp" (X-сквозные, depenetrate вверх), CollisionResult.groundKind + "ramp".

## [0.7.4] - Блок той же точки у огня — только если она позади (ревизия владельца)

### Changed
- lastAnchor lockout у огня сужен: та же точка недоступна ТОЛЬКО если она позади игрока (a.x <= player.x); та же точка ВПЕРЕДИ цепляется свободно. Вдали от огня — без ограничений.

## [0.7.3] - Перезацеп за ту же точку: запрет только у огня (ревизия владельца)

### Changed
- lastAnchor lockout (0.6.1) действует ТОЛЬКО у огня (< pityNearGap 250): вдали от огня перезацеп за ту же точку разрешён (раскачка/восстановление), у огня — нет (анти-маятник). findAnchor принял fireGap.

## [0.7.2] - Платформы без шипов (ревизия владельца)

### Changed
- Шипы убраны с платформ полностью — только на земле (сидированный разброс). Платформы = чистая безопасная зона (посадка + монеты).

## [0.7.1] - Земля и платформы раздельно; монеты только на платформах (ревизия владельца)

### Changed
- Rect + kind ("ground" | "platform"): посадка на ЗЕМЛЮ = смерть «ПРИЗЕМЛИЛСЯ», посадка на ПЛАТФОРМУ = безопасна (упругий отскок restitutionTop 0.52 снова активен). CollisionResult + groundKind; PlayerBody + groundKind.
- Монеты: убраны из воздуха (дуги/у точек), теперь ТОЛЬКО на платформах (1-2 на платформу, ~75%, сидированный разброс) — награда за посадку/пролёт.
- Renderer: земля темная (#2e3348), платформы светлее (#4a5578) с яркой кромкой — читаемое различие.
- Комбо обнуляется посадкой на платформу.

## [0.7.0] - Концепция «всегда в воздухе» + монеты + пробел (запрос владельца)

### Added
- Посадка на опору (grounded) = мгновенная смерть «ПРИЗЕМЛИЛСЯ»: персонаж живёт только в воздухе. Боковые/нижние касания остаются упругими (рикошет 0.9, удлинение верёвки). restitutionTop мёртв (ключ оставлен на случай отката).
- Шипы: сидированный разброс (mulberry32) по земле (шаг 240-500, ширина 60-120) и на ~40% платформ — читаемая опасность при низком свинге. Статичный список SPIKE_X удалён.
- Монеты вместо кристаллов: золотые кружки, сидированная генерация — иногда дугой по траектории полёта между точками (ниже линии якорей), иногда у самой точки. Crystal -> Coin, LevelData.crystals -> coins, HUD ◉ золотой, COINS на экране смерти.
- Управление: ПРОБЕЛ = зацеп (наравне с ЛКМ/пальцем). InputManager: pointerHeld || spaceHeld, pressSeq учитывает Space keydown.
- DeathCause + "ground" («ПРИЗЕМЛИЛСЯ»). Комбо теперь живёт до смерти/рестарта (сброс о землю невозможен).

### Changed
- TESTING.md раздел 5 переписан под новую концепцию; подсказка на экране упоминает пробел.

## [0.6.1] - Блокировка перезацепа за только что оставленную точку (запрос владельца)

### Added
- lastAnchor lockout: сразу после отсоединения якорь исключается из выбора до зацепа за другой (identity-сравнение объектов уровня). Причина: при падении вектор скорости вниз-назад делал пройденную точку лучшей по score — куб дёргало назад за «предыдущую точку». Это ограничение повтора точки, не фильтр направления (те запрещены правилом 0.5.12). Pity-спасение (только вперёд) не затронуто; сброс забега снимает блокировку.

## [0.6.0] - Этап 4: Core Content

### Added
- Участки 3-7: уровень расширен 12840 -> 44540 px (~445 м). У3 «высоты» (якоря/платформы выше, первые шипы), У4 «пилы» (вертикальные пилы над ямами), У5 «шипастые тропы» (полосы шипов + горизонтальные пилы), У6 «вертикальные пилы», У7 «финал» (широкие ямы до 450 px, комбинации, богатая рискованная линия кристаллов). Якорная цепь продлена (шаг ~195, якоря над центрами ям).
- Кристаллы: 16 групп на трёх линиях риска (безопасно = мало, опасно = много); сбор в радиусе ~14 px, счёт ◆ в HUD + CRYSTALS на экране смерти (за забег; постоянный сейв — Этап 5). types: +Crystal.taken.
- Опасности: шипы (26 статичных полос, смерть «НА ШИПАХ») и пилы (12 синус-патрулей верт/гориз, смерть «РАСПИЛЕН»). Физика и рендер используют одну формулу hazardPos(t). types: +Hazard/+hazardPos.
- Отметки каждые 100 м: линия + подпись в мире.
- Near-miss: на экране смерти «ДО РЕКОРДА N М!» при недоборе ≤ 12 м.
- Комбо: цепочки хуков без касания земли, COMBO xN в HUD (от x2), касание земли обнуляет.
- DeathCause расширен: fall/fire/spike/saw.

### Changed
- Game.fixedUpdate: комбо инкремент на новый зацеп (wasAttached-эдж); frame: сбор кристаллов, проверка опасностей, сброс комбо на земле.
- Renderer: отрисовка кристаллов/шипов/вращающихся пил/отметок; drawMarkers/drawCrystals/drawHazards.

## [0.5.13] - Dynamic Target Pity: спасательный зацеп вперёд у огня (запрос владельца)

### Added
- Pity-система задних зацепов: у огня (< pityNearGap 250 px) зацеп за точку позади (anchor.x <= player.x) увеличивает backTaps; по достижении случайного лимита (1-2, реролл после спасения) — принудительный зацеп за ближайший живой якорь ВПЕРЕДИ, счётчик и лимит сбрасываются. Передний зацеп / дальний огонь — сброс. Спасение ищет только в hookRadius; если впереди никого — работает обычный выбор.
- config: +rope.pityBackTapsMin 1 / pityBackTapsMax 2, +firewall.pityNearGap 250. HookSystem.update принял fireGap (Game передаёт player.x - firewall.x).

## [0.5.12] - Откат конуса зацепа 0.5.11 (та же проблема «точка в круге»)

### Reverted
- Удалены жёсткий фильтр dot > 0.2 и score = distance/dot (0.5.11) — симптом «точка в круге, а не цепляется» воспроизвёлcя, как и с dot>0 в 0.4.0-0.4.2. Возвращён score 0.7 угол / 0.3 дистанция (0.5.1).
- config: -rope.hookMinDot, +rope.angleWeight 0.7 / distanceWeight 0.3.
- DECISION (окончательное правило): жёсткие фильтры направления зацепа в этой игре ЗАПРЕЩЕНЫ — обе попытки (0.4.0, 0.5.11) ломали восстановительный зацеп. Forward-bias — только мягкий, внутри score. Зафиксировано в PHYSICS.md и GAME_DESIGN.md.

## [0.5.11] - Жёсткий конус зацепа + score = distance/dot (запрос владельца)

### Changed
- Выбор якоря: жёсткий фильтр направления `dot(velocitŷ, dirToAnchor) > hookMinDot 0.2` — точки позади и строго под/над вне курса полёта игнорируются полностью; при speed < 20 ориентир конуса — «вперёд» (+x). Score: `distance / dot`, минимум — точка впереди по курсу всегда перевешивает более близкую вне курса.
- config: -rope.angleWeight/-distanceWeight (не используются), +rope.hookMinDot 0.2.
- DECISION: жёсткий фильтр возвращён владельцем сознательно (вводился 0.4.0, удалялся 0.4.2 из-за «точка в круге, а не цепляется» при движении от якоря). Известный трейд-офф: восстановительный зацеп против хода требует дождаться разворота скорости; порог 0.2 (~78° конус) мягче старого dot>0.

## [0.5.10] - Удлинение верёвки только на коротких зацепах (ревизия владельца)

### Changed
- Rope extension срабатывает ТОЛЬКО при ropeLength < extendIfShorterThan 90 — короткий (близкий) зацеп на рикошете удлиняется ×1.2, длинный мах не трогается. config: +rope.extendIfShorterThan.

## [0.5.9] - Удлинение верёвки при боковом рикошете (запрос владельца)

### Added
- Rope extension on side impact: боковое столкновение на верёвке (X-коллизия) мгновенно увеличивает ropeLength на 20% (impactExtendFactor 1.2), затем длина экспоненциально возвращается к до-ударной (extendReturnRate 6 ≈ 95% за 0.5 с) — импульс отскока не гасится constraint'ом. Конфликт с авто-подмоткой: возврат не удлиняет верёвку короче текущей. config: +rope.impactExtendFactor/extendReturnRate. Collision: moveAndCollide возвращает {grounded, sideHit}.

## [0.5.8] - Рикошет от боков/низа + стабилизация взгляда куба (запрос владельца)

### Added
- restitution (боковые/нижние грани, head-bump) 0.15 -> 0.9: отражение вектора по нормали оси с сохранением ~90% энергии — куб рикошетит от стен обратно. Мёртвая зона <20 px/s удерживает от бесконечного пинг-понга.
- Facing stabilization (Renderer, презентация): facing — плавное значение [-1..1], lerp rate 8/с к цели; цель переключается только при |vel.x| > 40 (гистерезис), в свободном полёте при слабом движении — приоритет взгляда вправо. Убирает дребезг разворотов и «залипание лицом назад». config: +render.facingRate/facingThreshold.

## [0.5.7] - Прыгучесть верхних граней выше (feel-итерация)

### Changed
- restitutionTop 0.38 -> 0.52: отскок ~27% высоты падения (падение с 300 px = подскок ~80 px), серия гасится мёртвой зоной за 4-5 приземлений.

## [0.5.6] - Отскок от верхних граней платформ (запрос владельца)

### Added
- restitutionTop 0.38: посадка на верхнюю грань (dy>0) отражает нормальную скорость с 38% — куб отскакивает от плашек вместо прилипания. Боковые/нижние грани и все X-коллизии — прежние 0.15. Мёртвая зона <20 px/s гасит серию отскоков за ~3-4 приземления. config: +physics.restitutionTop.

## [0.5.5] - Анти-спам у стены огня: кулдаун, сгорание якорей, тяга огня (запрос владельца)

### Added
- Grapple cooldown 0.25 с: после любого отсоединения новый зацеп невозможен; нажатие в кулдауне буферизуется и срабатывает по его истечении (остаток + coyote). Спам-тапы = максимум 1 зацеп / 0.25 с. config: +rope.grappleCooldown. Debug: `hook (cd X.XX)`.
- Burn anchors: якоря левее фронта (`x < fireWall.x + burnMargin 60`) помечаются dead (тёмный ромб, не цепляются); сброс забега оживляет. types: +Anchor.dead. config: +firewall.burnMargin.
- Fire pull: при gap игрока < pullRadius 150 — сила влево `pullForce 600 * t²` (t = 1 - gap/150), применяется в фиксированном шаге после constraint (FireWallSystem.applyPull). Гасит спам-разгон у фронта. config: +firewall.pullRadius/pullForce. AGENTS.md п.3: fire pull добавлен в whitelist velocity-писателей.

### Changed
- FireWallSystem.update принимает level (сжигает якоря); Game.fixedUpdate вызывает applyPull после firewall.update; resetRun оживляет якоря.

## [0.5.4] - Кнопки на pointerdown (клик не доходил)

### Fixed
- ⟳ и RETRY переведены с click на pointerdown + preventDefault: синтетический click в браузере легко подавляется (touch-политика, стек элементов) — на ПК и телефоне кнопки выглядели живыми, но не срабатывали. pointerdown не подавляется, работает от мыши и пальца одинаково. touch-action: manipulation на кнопках, z-index рестарта 20.

## [0.5.3] - Фикс: кнопки UI не работают на тач-экранах

### Fixed
- InputManager делал preventDefault на ВСХ touchstart в window — это подавляло синтетический click, кнопки (⟳ рестарт, RETRY) не получали тапы на телефоне. preventDefault теперь только когда цель — canvas (блок зума/скролла/лупы при игре сохранён, клики по UI проходят).

## [0.5.2] - Правки по плейтесту Этапа 3 (тест2.txt)

### Fixed
- Угольки огня не были видны: рисовались в полосе y 380-680 (под землёй), вне кадра. Теперь поднимаются по всей высоте стены (0..level.height).
- «Огонь подходит дёрганно»: при gap < minGap target скорости переключался ступенчато (x1.0 ↔ x0.35) — замена на непрерывный спад `max(0.35, gap/minGap)`; кромка стены мерцает мягче (±1 px, низкие частоты вместо ±3.5 px @13/29 рад/с) — заодно уходит дрожь за полупрозрачным экраном смерти.

### Added
- Кнопка рестарта ⟳ в правом верхнем углу во время забега (мобайл: R недоступна). Клик по ней хук не триггерит (InputManager игнорирует не-canvas target).

## [0.5.1] - Фикс «застреваю и огонь догоняет»: зацеп всегда вперёд

### Fixed
- Спираль смерти «куб смотрит влево → цепляет левый якорь → assist запускает влево → огонь»: heading attach assist брался из знака vel.x — зацеп при движении влево (верх оборота, отскок, недолёт) разворачивал толчок НАЗАД на 250 px/s. Теперь касательная assist всегда направлена вперёд (+x): полная скорость прибытия разворачивается вперёд (в т.ч. встречная), модуль сохраняется — соответствует декларированному в PHYSICS.md «встречное движение разворачивается вперёд», которое код нарушал.
- Выбор якоря на малой скорости (<20 px/s): раньше angleScore обнулялся и побеждал ближайший якорь, даже сзади. Теперь на малой скорости ориентир угла — «вперёд»: стартовый/восстановительный зацеп не уводит влево. Жёсткий фильтр не возвращён (0.4.2): боковые/задние якоря по-прежнему доступны, просто проигрывают score.

## [0.5.0] - Этап 3: Gameplay Prototype

### Added
- Состояния забега RUN/DEAD внутри Game.ts (без отдельного GameManager — см. TECHNICAL_DESIGN).
- Смерть: падение за deathY уровня или касание стены огня. Песочный auto-respawn (стояние 1.2 c) удалён — его заменила стена огня.
- Экран смерти: причина («УПАЛ» / «ОГОНЬ ДОГНАЛ»), DISTANCE / BEST / CRYSTALS (0 до Этапа 4), RETRY мгновенный (синхронный resetRun), REVIVE-кнопка создана, но скрыта до SDK (Этап 7). R работает как RETRY.
- HUD: счётчик метров + best; дистанция = (maxX - spawn) / pxPerMeter 100.
- Стена огня (FireWallSystem): старт через 3 c grace или первый зацеп; базовая скорость 165 px/s + 0.18 px/s за метр; резинка ЧЕРЕЗ СКОРОСТЬ (gap > maxGap 950 → +320 px/s; gap < minGap 220 → target *0.35) — стоячего игрока догоняет, телепортов нет. DECISION в GAME_DESIGN.md.
- Визуал стены (плейсхолдер): градиентная стена с flicker-кромкой, 36 процедурных угольков, красная виньетка слева при gap < warnGap 620; debug-строка fire x/gap/state.
- Уровень Level01 (~12.6 км): земля с 6 ямами, 16 платформ-восстановлений, цепочка якорей шаг ~195 px с переменной высотой + якоря над центрами ям; правая стена. SandboxLevel удалён.
- BEST в localStorage (gameplay.bestKey); BEST-флаг — пунктирная линия на месте рекорда прямо в уровне.
- InputManager принимает canvas: pointer-хук только по клику в canvas — кнопки UI не триггерят геймплей.

### Changed
- config: -physics.fallRespawnY, -physics.groundIdleRespawn; +gameplay.pxPerMeter/bestKey, +firewall.* (10 констант).
- Renderer: world-transform вынесен в applyWorldTransform (переиспользуется виньеткой); render принял firewall/elapsed/bestX.
- LevelData += deathY.

## [0.4.5] - flightSlowdown ужесточён (feel-итерация)

### Changed
- flightSlowdown: порог 650 -> 500, цель 450 -> 320, rate 3.5 -> 6. Причина: версия 0.4.4 не ощущалась — релиз происходит в нижней точке маха на 800-900 px/s, за первые полсекунды снималось лишь до ~520; гравитация при спуске к якорю снова поднимала скорость выше порога. Теперь с 900 скорость падает до ~350 за 0.5 с.

## [0.4.4] - Замедление в полёте (запрос владельца)

### Added
- flightSlowdown: в полёте (!attached) при speed > 650 скорость экспоненциально тормозится к ~450 за ~0.5 с (rate 3.5). На верёвке не действует — раскачка и обороты не режутся; ниже 650 не опускает. Причина: всю карту можно пролететь за несколько кликов — перелёт 2-3 якорей за один бросок.
- config: +motion.flightSlowdownThreshold 650, +motion.flightSlowdownTarget 450, +motion.flightSlowdownRate 3.5.
- PHYSICS.md: таблица damping и тюнинга дополнены.

## [0.4.3] - Чистка: доки и микропроизводительность (поведение не менялось)

### Changed
- GAME_DESIGN.md «Управление»: убрано устаревшее упоминание LOS при хуке (LOS удалён в 0.3.23 — зацеп сквозь платформы).
- HookSystem.findAnchor: скорость игрока считается один раз вне цикла по якорям (раньше — на каждой итерации).
- Game: расчёт debug-величин (angular velocity, дистанция до ближайшего якоря) и обновление оверлея выполняются только при видимом дебаге (F3) — раньше считались каждый кадр всегда.

## [0.4.2] - Фикс «не цепляется, точка в круге» + плавная камера на дробном зуме

### Fixed
- «Не всегда цепляется, хоть и точка в круге» (ПК и телефон): жёсткий фильтр «строго вперёд» (dot>0) из 0.4.0 молча отбрасывал якоря сбоку/сзади относительно вектора скорости — тот же класс бага, что hookMaxAwaySpeed (0.3.12). Фильтр удалён; предпочтение передних якорей остаётся в score (angle 0.7).
- Дёрганье картинки на телефоне: при дробном scale (1.5) округление трансформа камеры к целым CSS px давало ступенчатость. Теперь округление только при целом scale (ПК — чёткие пиксели), на дробном — субпиксельный transform (плавно, чуть мягче картинка).

## [0.4.1] - Фикс: верёвка больше не обрывается сразу после зацепа

### Fixed
- «Нажимаю — обрывается через мс, цепляется редко». Причина: slack-cancel из 0.4.0 — при зацепе на подъёме/падении к якорю куб летит внутрь круга (верёвка провисает), гравитация заворачивает скорость «от якоря», правило срабатывало через 100-300 мс и рвало нормальный зацеп. Выживали только чисто тангенциальные прилёты.
- Задача «пролетел мимо якоря — не дёрнуло назад» остаётся закрытой пружинным констрейнтом (stiffness 0.85, damping 0.1): натяжение теперь мягкое само по себе.

### Changed
- HookSystem: slack-cancel блок удалён; PHYSICS.md — помечен отклонённым с причиной.

## [0.4.0] - Комплексный Game Feel рефакторинг (запрос владельца, адаптация Unity-ТЗ)

### Changed
- **Поверхности**: friction 0 + restitution 0.15 (physics.restitution). Касание платформы больше не обнуляет ось: нормальная компонента отражается с 15% (мёртвая зона <20 px/s против дрожи покоя), тангенциальная сохраняется — гладкое скольжение по всем граням.
- **Автоприцел строго вперёд**: якоря выбираются только при `dot(vel, dirToAnchor) > 0` (при speed > 20). Якорь сзади/сбоку против движения больше не перехватывает клик.
- **Slack-cancel**: провисшая верёвка + движение от якоря = авто-сброс зацепа. Пролетел мимо точки до натяжения — не тянет назад. На натянутой верёвке не действует.
- **Маятник**: памп только в нижней трети дуги (±30°, pumpZoneDeg) и только по текущему направлению движения; остальное — чистая гравитация. Forward-bias пампа и fade-зона 45°/60° удалены (перекрывают это решение).
- **Пружинная верёвка**: constraintStiffness 1.0 -> 0.85, радиальная наружу скорость на натяжении гасится на 90% (constraintDamping 0.1) — верёвка слегка пружинит вместо резкого дёргания.
- **Damping**: velocityDamping 0.01 -> 0.012 (+20%).
- Уже существовало (без изменений): мягкий потолок скорости (softMaxSpeed 900 + overSpeedDamping), сглаживание камеры экспоненциальным lerp (smoothing 6/с).

### Decision
- ТЗ формулировалось под Unity (PhysicMaterial, Vector3.Lerp) — адаптировано на кастомный стек. Пружинный constraint сознательно отступает от правила «не пружина» (AGENTS/PHYSICS) по прямому запросу владельца; правило в PHYSICS.md переписано.

## [0.3.23] - Откат wrap-ов, зацеп сквозь препятствия (решение владельца)

### Changed
- Удалены обе попытки wrap-обкантовки (0.3.20 точка входа, 0.3.22 угол) — в обоих случаях дискретные переходы пивота телепортировали куба. Constraint — чистый distance, верёвка проходит сквозь геометрию.
- LOS-проверка зацепа удалена: цепляться можно СКВОРОЗЬ платформы (решение владельца). Любой тупик (в т.ч. под платформой) решается перезацепом на якорь в радиусе. config: -rope.losSkin, -rope.wrapSkin, -rope.maxCorrectionPerStep. HookSystem: удалены segIntersectsRect/hasLineOfSight.
- depenetrate (0.3.14) остаётся: констрейнт не оставляет куба внутри геометрии.

### Decision
- Владелец принял трейд-офф: верёвка визуально и физически проходит сквозь платформы, взамен — нулевые тупики и никаких пивотных телепортов. Пиксельный лес (Этап 6) может визуально скрыть проходы верёвки сквозь фон.

## [0.3.22] - Corner-wrap: обкантовка верёвки по углам платформ (вторая попытка)

### Fixed
- «Куб под платформой — не выбраться» без отказа от LOS-правила (цепляние сквозь платформы запрещено и остаётся). Wrap переписан: пивот = ближайший к игроку УГОЛ пересечённой платформы (стабильная точка вместо скользящей точки входа — причина телепортов 0.3.20), тест со кожей wrapSkin=2 (гистерезис), позиционная коррекция ограничена maxCorrectionPerStep=10 px (предохранитель от рывков при любом переходе wrap on/off).

### Changed
- config: +rope.wrapSkin 2, +rope.maxCorrectionPerStep 10.

## [0.3.21] - Откат обкантовки (0.3.20): телепорты куба по сторонам

### Fixed
- Откат wrap-обкантовки 0.3.20. Причина бага: пивот вычисляется дискретно и скачет на углах платформ, эффективная длина верёвки меняется рывком — жёсткий констрейнт (stiffness 1.0, 2 итерации) мгновенно перебрасывал куба к новому пивоту. Constraint возвращён к версии без wrap; depenetrate (0.3.14) остаётся.
- Проблема «куб под платформой — не выбраться» снова открыта. Кандидат-решение: авто-слёт зацепа (если висим на натянутой верёвке и позиция не меняется ~1 c — верёвка соскальзывает, куб падает и перецепляется). Решение требует подтверждения владельца.

### Decision
- Возврат к wrap-теме — только с плавным corner-хендлингом (пивот на углу + ограничение скорости изменения эффективной длины). Зафиксировано в PHYSICS.md.

## [0.3.19] - ПК: возвращена исходная формула масштаба (floor)

### Fixed
- На ПК стало «слишком близко»: в 0.3.15 формула десктопа сменилась floor -> ceil, окно 1920x950 получило 4x вместо прежних 3x (вид 480x238 вместо 640x317). Возвращён floor — десктоп ровно как до мобильных правок.

## [0.3.18] - Мобильный зум 1.5x по выбору владельца

### Changed
- Компактные экраны: фиксированный scale 2 -> 1.5 (config render.mobileZoom) — 2x оказался «слишком близко» после 3x «слишком далеко-мелко»; 1.5x = компромисс (вид ~560x220 в ландшафте).

## [0.3.17] - Мобильный зум зафиксирован на 2x (3x оказался слишком близко)

### Changed
- Компактные экраны (<1024 px): scale фиксирован на 2 (вид ~425-500x165-195 в ландшафте, 195x400 в портрете). mobileBaseWidth/Height удалены из config — формула с целевыми областями давала слишком узкий кадр.

## [0.3.16] - Мобильный зум 3x: отдельная целевая область вида для компактных экранов

### Changed
- Вид всё ещё мелкий на телефоне при 2x (фидбек со скринов iPhone). Renderer.resize: для экранов < 1024 px целевая область вида render.mobileBaseWidth/Height = 340x140 (вместо 480x270) — ландшафтный телефон получает 3x (куб ~24 CSS px, видно ~330x110 мира), портретный 2x (195x400). Десктоп без изменений.
- Известный трейд-офф: вертикальный обзор ~110-140 мира — длинная верёвка (150) может выходить за верх кадра в нижней точке маха; если мешает — крутить mobileBaseHeight.

## [0.3.15] - Мобилка: крупнее вид, убрана iOS-лупа (фидбек со скринов iPhone)

### Fixed
- iOS-лупа при долгом нажатии во время игры: -webkit-touch-callout: none (html/body/canvas), touchstart preventDefault (non-passive) в InputManager — заодно дублирует блок зума.
- Мелкий вид на телефоне (6.4, второй раунд): формула scale = min(ceil(w/480), ceil(h/270)) — ландшафтный телефон получает целый 2x (вид ~425x195) вместо дробного 1.44x; ПК 1080p/4K не изменились (4x/8x), 1366x768 стал ближе (3x, вид 455x256).

## [0.3.14] - Правки по результатам плейтеста 2026-08-24 (чек-лист TESTING.md пройден)

### Fixed
- «Телепорт» куба под платформой (5.5): коррекция констрейнта затягивала игрока сквозь геометрию в натянутое положение верёвки. Фикс: после solveRopeConstraint — depenetrate по минимальной оси; подтяжка обрезается препятствием, куб оттягивается постепенно.
- Зум страницы на мобильном (6.3): touchmove/gesturestart preventDefault в InputManager.
- Debug-оверлей на пол экрана на телефоне (6.1): по умолчанию выключен на coarse pointer (F3 на ПК работает как раньше).
- Мелкий вид на телефоне (6.4): Renderer.resize — дробный scale в диапазоне [1..2) вместо floor до 1 (телефон ~1.4x вместо 1x); на ПК с целым scale ничего не изменилось.

### Changed
- Разгон слабый (2.5, 3.7): rope.autoPumpAccel 650 -> 850.
- TESTING.md: пункт 5.3 уточнён (стена слева за спавном, добирается только намеренным полётом влево).

## [0.3.13] - Фикс перезацепа у препятствия

### Fixed
- Перезацеп «застрял перед препятствием → отпустил-нажал» не срабатывал. Две причины:
  1. Отпускание+нажатие быстрее одного физического шага (8.3 мс) выпадали между сэмплами held — ни releaseEdge, ни pressEdge, куб оставался на старой верёвке. Фикс: нажатия считаются счётчиком hookPressSeq (InputManager), любое новое нажатие = перезацеп (отпустить старую точку + цеплить лучшую в радиусе).
  2. LOS-проверка отклоняла якорь, если луч из центра куба задевал платформу, к которой он прижат вплотную. Фикс: кожа луча rope.losSkin = 3 px — касание своей опоры не блокирует зацеп, луч сквозь толщу платформы по-прежнему запрещён.

### Changed
- config: +rope.losSkin 3.
- InputManager: +hookPressSeq() (счётчик нажатий); HookSystem.update принимает pressSeq.

## [0.3.12] - Фикс «не цепляется, хотя точка в радиусе»

### Fixed
- Восстановительный зацеп в полёте. Причина: фильтр hookMaxAwaySpeed молча отклонял якорь, от которого игрок улетал быстрее 200 px/s — при подлёте к точке на скорости все кандидаты в радиусе отбрасывались, coyote (120 мс) истекал, игрок «держал кнопку, а зацепа не было». Воспроизведено на видео 2026-08-24 (куб застрял на платформе, сорвался влево-вверх ~600 px/s, якорь в 86 px — зацепа нет).

### Changed
- config: rope.hookMaxAwaySpeed удалён. Выбор якоря — только score (angle 0.7 / distance 0.3): нажатие = явное намерение, передний якорь и так выигрывает по углу.

## [0.3.11] - Подмотка медленнее и с жёстким минимумом длины

### Changed
- rope.reelSpeed 55 -> 18 (в 3 раза медленнее): подтяжка дальних зацепов не съедает рычаг маятника.
- Минимальная длина сматывания зафиксирована: rope.minRopeLength = 65 (заменила reelBaseRadius = 90) — верёвка никогда не короче, наматывания на якорь нет.
- RopeConstraint перепроверен: при dist < ropeLength никакой коррекции позиции/скорости нет (ранний break) — провисшая верёвка = чистая парабола под гравитацией; констрейнт включается только при растяжении. Изменений не потребовалось.

## [0.3.10] - Ритм захвата: шире радиус, авто-подмотка, coyote перепроверен

### Changed
- rope.hookRadius 100 -> 150: зоны захвата соседних якорей (шаг ~190 px) перекрываются, мёртвых зон между точками больше нет.
- Авто-подмотка дальних зацепов: если ropeLength > reelBaseRadius = 90, при удержании тапа длина плавно уменьшается со скоростью reelSpeed = 55 px/s до базы. Config: +rope.reelSpeed, +rope.reelBaseRadius.
- Coyote buffer (120 мс) перепроверен по коду: раннее нажатие буферизируется, зацеп срабатывает автоматически в момент входа якоря в зону; отпускание или истечение окна снимает буфер. Изменений не потребовалось.

## [0.3.9] - Зональный автопамп: раскачка только в нижней зоне дуги

### Changed
- Автопамп переписан: ускорение добавляется только в нижней зоне маятника — полная сила при |θ| < 45° от вертикали, линейный спад до нуля к 60°, выше гравитация работает одна. Верх дуги больше не разгоняется принудительно — потенциальная/кинетическая энергия конвертируется естественно, «пропеллер» исчезает.
- config: rope.pumpVerticalTangentMax удалён; добавлены rope.pumpAngleOnsetDeg = 45 и rope.pumpAngleCutoffDeg = 60.

## [0.3.8] - Динамическая длина верёвки при хуке

### Fixed
- Рывок/провис при зацепе вблизи якоря. Причина: ropeLength клампился в [minLength..maxLength], близкий зацеп давал провисшую верёвку — игрок успевал упасть до натяжения, затем следовал рывок позиционной коррекции.

### Changed
- При хуке `ropeLength = dist` (точное расстояние игрок–якорь), без клампов: верёвка натянута сразу, позиция не трогается, телепортов нет.
- config: rope.minLength и rope.maxLength удалены (больше не используются).
- Release перепроверен: при отпускании скорость сохраняется 100% (vx и vy без изменений) — полёт строго равен тангенциальной скорости в кадре отсоединения, гашений по X нет.

## [0.3.5] - Моментальная инерция: forward-bias пампа и ассист от тангенциальной скорости

### Fixed
- «Мёртвые» зацепы исподнизу/на спаде. Причина: автопамп усиливал любое текущее направление вращения, включая обратный мах после неудачной фазы зацепа — раскачаться назад-вперёд было невозможно, а неудачный мах вёл в пол, где коллизия съедала скорость. Теперь памп ускоряет вдоль касательной с передней (+x) составляющей: неудачный зацеп сам разворачивается вперёд и разгоняется.

### Changed
- config: rope.attachBoost 60 -> 100; rope.attachMinSpeed 150 -> 250; rope.autoPumpAccel 420 -> 650; rope.minLength 30 -> 55 (отсекает «волчок» близких зацепов).
- config: rope.autoPumpMinSpeed удалён; добавлен rope.pumpVerticalTangentMax 0.25 — в зоне прохода через верх памп следует за текущим вращением, не ломая полные обороты.
- Энергосохраняющая конверсия наружной радиальной скорости в тангенциальную: `vt' = max(vt', sqrt(|v|² - vrKeep²))` — модуль скорости на зацепе никогда не падает, инерция прибытия сразу работает на мах. Радиальная внутрь сохраняется (whip).
- config: rope.attachBoost 60 -> 100; rope.attachMinSpeed 150 -> 250; rope.autoPumpAccel 420 -> 650; rope.minLength 30 -> 55 (отсекает «волчок» близких зацепов).
- config: rope.autoPumpMinSpeed удалён; добавлен rope.pumpVerticalTangentMax 0.25 — в зоне прохода через верх памп следует за текущим вращением, не ломая полные обороты.

## [0.3.4] - Фикс зацепа выше якоря: скорость сохраняется + толчок

### Fixed
- Зацеп выше уровня якоря больше не гасит скорость и не выбрасывает назад. Причина: радиальная проекция constraint'а съедала скорость летящего над якорем игрока, а assist докупал лишь до 150 px/s — энергии маятника не хватало на проход через верх, игрока разворачивало обратно.

### Changed
- Attach assist переписан: в момент зацепа ПОЛНАЯ текущая скорость перенаправляется вдоль касательной вперёд (по heading), сверху добавляется толчок attachBoost 60 px/s; если итог ниже attachMinSpeed 150 — поднимается до него. Скорость сохраняется + увеличивается от толчка на каждом зацепе.
- config: rope.attachBoost 60 (новая константа).

## [0.3.3] - Разгон темпа по фидбеку «мертво»

### Changed
- attachMinSpeed 70 -> 150: толчок при зацепе стал ощутимым сразу.
- autoPumpAccel 220 -> 420: раскачка до оборотов за доли секунды.
- gravity 1150 -> 1000: длиннее и плавнее перелёты, легче дотягиваться до следующего якоря.
- rope.maxLength 160 -> 170; spawnVelocityX 160 -> 180; спавн выше (56,70), первый якорь (200,180).
- Якоря песочницы: шаг сужен до ~185 px, цепочка от левого края.

## [0.3.2] - Мгновенная раскачка и спавн слева

### Added
- Attach assist: при зацепе гарантируется тангенциальная скорость вперёд (attachMinSpeed 70 px/s, bounded импульс вдоль касательной по heading). Раскачка начинается немедленно после нажатия — инерция из удержания, не из фазы маятника.

### Changed
- Спавн перенесён на левый край уровня (56,120), первый якорь в зоне досягаемости сразу; цепочка якорей перестроена от левого края с шагом ~215.

## [0.3.1] - Автопамп и бесконечная раскачка

### Added
- Автопамп: пока игрок держит верёвку, тангенциальная сила 220 px/s² качает по текущему направлению вращения. Потеря скорости после зацепа восстанавливается сама; долгое удержание разгоняет маятник до полных оборотов (физически возможны на короткой верёвке — v_top² ≥ g·L).

### Changed
- softMaxSpeed 750 -> 900: без этого полные обороты недостижимы; общий темп выше.
- spawnVelocityX 130 -> 160.
- hookRadius 80 -> 100.
- Камера: lookahead 0.22/70 -> 0.26/85 — сильнее ощущение хода вперёд.

### Decision
- Чисто пассивное ядро (0.3.0) отклонено владельцем после feel-теста: забег глох без клавиатуры, ритм вялый. Итоговая схема: hold = автораскачка + обороты, lift = бросок.

## [0.3.0] - Однотаповая чистота: пассивное ядро

### Added
- Debug: угловая скорость ω = v_tangential / ropeLength, дистанция до ближайшего якоря впереди по ходу.
- Авто-respawn при стоянии на платформе без хода дольше 1.2 c (песочная замена смерти).

### Changed
- Ядро полностью пассивное: удалены ручная подкачка A/D, air control и auto-reel лебёдка. Управление = press (зацеп) / hold (маятник) / lift (release). Спавн даёт стартовую скорость 130 px/s.
- InputManager упрощён: остались только hook hold и edge-клавиши R/F3.

### Removed
- config: airControlAccel, swingAcceleration, reelRate, reelMinLength.

## [0.2.2] - Auto-reel: верёвка-лебёдка

### Added
- Auto-reel: пока игрок держит верёвку, ropeLength укорачивается со скоростью reelRate 45 px/s до минимума reelMinLength 28 px. Удержание стало активным решением: рано отпустил = широкий перелёт, поздно = хлёсткий быстрый выстрел после стягивания орбиты (сохранение момента импульса).
- Мёртвая точка больше не тупик: лебёдка сама раскачивает зависшего игрока.

### Changed
- velocityDamping 0.03 -> 0.01: скорость живёт дольше, забег эскалирует сам.

## [0.2.1] - Тюнинг по результатам первого тестирования

### Changed
- gravity 1400 -> 1150: более аркадный, читаемый fall, больше времени на реакцию.
- hookRadius 55 -> 80: прощение зацепа расширено (круг был слишком мал).
- rope.maxLength 150 -> 160: больше энергии за один мах, дальше перелёты.
- airControlAccel 45 -> 60: чуть живее коррекция в полёте.
- Якоря песочницы: шаг между ними ~230 -> ~200, добавлены якоря в хвосте уровня.
- Спавн теперь с горизонтальной скоростью 130 px/s — старт движения без клавиатуры.

### Decision
- Core-цикл обязан работать ТОЛЬКО на tap/hold (mobile-first). A/D (подкачка и air control) — опциональная помощь для экспертов на ПК, не требование.

## [0.2.0] - Этап 2: Core Rope Physics

### Added
- Distance rope constraint: позиционная коррекция + проекция скорости (тангенциальная скорость сохраняется).
- HookSystem: hookRadius 55, LOS-проверка, forward-bias выбор якоря, coyote buffer 120 мс.
- TensionSystem: target из stretch + радиальной скорости, асимметричное сглаживание current.
- VisualRope: bezier sag от tension (до 14 px), пиксельный рендер, wave при резком изменении натяжения.
- Тангенциальная подкачка на верёвке (A/D), ограниченный air control в полёте.
- Мягкий max speed через over-speed damping; глобальный velocity damping.
- Debug: rope length, dist до якоря, tension cur/target, swing angle, state, hook radius circle, velocity vector.

### Changed
- Спавн перенесён в воздух над первым якорем; sandbox-бег и прыжок удалены (не маскировать физику).
- Якоря песочницы перестроены под цепочки свингов.

## [0.1.0] - Этап 1: Technical Prototype

### Added
- Проект Vite + TypeScript + Canvas 2D без runtime-зависимостей.
- Fixed-timestep игровой цикл (120 Гц физики) с clamp dt и panic-reset.
- InputManager: единая абстракция mouse/touch/keyboard, события hook pressed/released.
- PlayerBody: гравитация, sandbox-движение, прыжок с variable height, AABB-коллизия по осям.
- CameraController: follow с lookahead по скорости, clamp к границам уровня.
- Renderer: целочисленный pixelated-скейл 480x270 base, округление трансформации до пикселя.
- Sandbox-уровень: платформы + визуальные заглушки якорей.
- DebugUI: FPS, frame ms, phys steps, pos/vel/speed, grounded, camera, scale; F3.
- Документация v1: GAME_DESIGN, TECHNICAL_DESIGN, PHYSICS, DEVELOPMENT_PLAN.
