# Rope Rush — Development Plan

Статусы: TODO / IN PROGRESS / TESTING / DONE / BLOCKED

## Этап 1 — Technical Prototype — DONE
Создать проект, canvas с pixelated-скейлом, fixed-timestep loop, персонажа с гравитацией и коллизией, камеру с lookahead, input abstraction, debug UI, структуру проекта, документацию.
Критерии: стабильный FPS, ввод одинаков на mouse/touch, билд проходит, доки отражают код.

## Этап 2 — Core Rope Physics — DONE
Anchor, distance constraint (пружинный 0.85/0.1), swing + памп нижней трети дуги, damping, мягкий max speed, release → баллистика, hook (radius 150, coyote buffer, зацеп сквозь платформы), авто-подмотка, tension/relaxation, visual rope sag, debug-оверлей физики.
Закрыт владельцем 2026-08-25 после серии feel-итераций 0.3.15–0.4.2 (мобилка, перезацеп, Game Feel рефакторинг) и 0.4.3–0.4.5 (чистка + flightSlowdown 500/320/6 — замедление в полёте против пролёта нескольких якорей за клик).

## Этап 3 — Gameplay Prototype — DONE
Первый ручной уровень, зона смерти, экран смерти (DISTANCE/BEST/CRYSTALS + REVIVE-заглушка + мгновенный RETRY), distance counter, HUD. Стена огня слева как давление темпа.
Закрыт владельцем 2026-08-25 после итераций 0.5.0–0.5.13 (смерть/рестарт/огонь/HUD/BEST, анти-спам: кулдаун+сгорание якорей+тяга, рикошеты, pity-спасение у огня, фиксы UI/сервера).
Критерии: забег 30–60 сек, рестарт < 300 мс, хочется сразу ещё раз.

## Этап 4 — Core Content — DONE
Участки 3–7 (прогрессия сложности: высоты, выбор траектории), монеты (риск/награда), шипы, движущиеся препятствия, отметки каждые 100 м, near-miss сообщение. Комбо цепочек хуков удалено в 0.9.0 (решение владельца).
Код 0.6.0: уровень расширен до 44540 px (участки 3-7: высоты, пилы, шипастые тропы, вертикальные пилы, финал), кристаллы (сбор/HUD/экран смерти), шипы + движущиеся пилы (смерть), отметки 100 м, near-miss на экране смерти, комбо хуков без касания земли (удалено 0.9.0).
Плейтесты тест2–тест3 (0.8.x–0.10.x): трамплины Rail-Snap, кольца, потолочная зона slow-mo, juice 0.9.x; пилы удалены (0.10.0); отметки — пунктир во весь экран с белой двойной вспышкой (0.10.1–0.10.2).
Закрыт владельцем 2026-08-26 после плейтеста тест3 и правок 0.10.0–0.10.2.

## Этап 5 — Progression — DONE
Save (localStorage), best score, апгрейды (rope length, air control, magnet) за монеты, ежедневные/недельные задания, 2–3 скина — реализовано (см. CHANGELOG 0.11.0–0.19.0).
Ежедневный челлендж (seed дня) + ежедневная награда/стрик — **ОТМЕНЁН по решению владельца** (2026-08-26, был добавлен и полностью откачен).

## Этап 5.5 — Hats & Cases — DONE (0.20.18-0.21.3+)
Шляпы 10 шт (free `miner_hat` + 3×common 60 (Кепка/Военный шлем/Зимняя шапка оранж/бордовая) + 2×rare 150 (Ирокез зелёно-синий / Фокусник) + 3×legendary 400 (Ковбой детал./Нимб пиксельный/Корона бархат+жемчуг+крест) + exclusive `cosmic_crown` 7/7 недельных, `isUnlockedByDefault` для шахтёрской), `HatSocket` 10×10 `y=-halfH` `OnHatChanged` event (`HatManager.equip` → мгновенное `updateVisualHat` в `MainMenu`/`Game` без перезагрузки, `Save hatRandomEnabled`), кейсы Standard 100◉ 80/20 / Elite 3 рекламы 75/25 + текстуры `assets/chests 108px` `assets/icons 64px`, рулетка 45×86 `gap6` `Sliced` `padding 2px`, дубликат 50/100/250 (+exclusive 250), гардероб `ScrollView max-height 62vh` категории `ОБЫЧНЫЕ/РЕДКИЕ/ЛЕГЕНДАРНЫЕ/ЭКСКЛЮЗИВНЫЕ` (шахтёрская в ОБЫЧНЫХ), `Grid 3col gap12` cell `132px` иконка `48px` 50-60%, quick-bar `48px` `❌/🎲` randomizer (`hatRandomEnabled`, `Game.resetRun` рандом из `hatsOwned`), `PlayerContainer` 10×10 квадрат, `coinRadius 11/16` `26.4px` текстура, легендарки `crown/cowboy` `legendTimer 0.18` лёгкий след.

## Этап 6 — Polish — DONE (0.22.0-0.26.0 визуальный оверхол «Заброшенная Шахта» + first-visit + финал)
Пиксель-арт, анимации idle/swing/fly/death, частицы, screen shake (умеренный), camera polish, звуки hook/release/death + музыка, UI polish — **готово**: `0.22.0` якоря `18×4 wood #6e472e + шкив r6 #8f949e` вместо `emerald` + искры `6+4`, `0.22.1` ломающиеся `wood #6e472e` вместо `grayRock`, `0.22.2-0.22.3` платформы `rail x-3/x+w+3` + стены `сланцевая колонна 3px wood` + трамплины `ramp rail + rust #8a5a36` + тоннель `монолит #2c2d35 П-арки y=-40`, `0.22.4-0.22.7` пол `монолит #2c2d35 кант 3px #3e3f4a рваный верх 6px + крошка/трещины + балки` + ямы `градиент #2c2d35→#000000 + балки 18×6`, `0.22.8-0.23.0` параллакс-фон `0.15` `gradient #1e1f27→#0f1218` + зерно baked `256×256` + кладка `64×28` + своды `380/420` + шляпы flip `scale(dir,1)` + иконки `canvas/img` + пещерный свет `worldStep 36`, `0.24.0` возрождение `#4a5a7a #ffd23f fill справа налево + 3-2-1 #ffd23f 120px` + магнит-фикс + чекпоинт, `0.24.1` anchorRestore `650/260/4`, `0.24.2` верёвка `3→4 wood #6e472e braid + контур #111`, `0.24.3` меню-фон `lantern 24×24 + пыль 36 + icon_sound 64 white` (боковины убраны), `0.24.4` звук `SoundManager sfx 0.14/music 0.16 heartbeat 750→280 + rouletteTick` (эмбиент `55+110` убран `0.26.0`), `0.24.5` иконка `96×68 64` + `R/Space` в меню отключены + `daily elite 2` в каждом из 7 дней + `weekly w_elite_open 4` `8/8` + `runCount 5` interstitial, `0.25.0` first-visit: `hat:null` без скина + `freeChestClaimed`/`wardrobeGiftSeen`/`tutorialCompleted` + хинты `БЕСПЛАТНЫЙ КЕЙС!` + `icon_gift.png 36×36 gift-icon-box` + туториал `paused 560px blur(4px)` + `hold→release` + `ОТКРЫТЬ` + `badge 8px` + `roulette 0.7/1.35`, `0.26.0` финал: `эмбиент убран + gift-highlight ▼ НАДЕТЬ! 0.9с` + `rockLayer 40px убран` + `F3/♻ сброс/F6-F8` удалены + `overscroll:none` + `orientationchange` (см. CHANGELOG 0.26.0).

## Этап 7 — Yandex Games / Production — DONE (0.26.0)
Yandex SDK (`src/core/Yandex.ts`) за флагом (`/sdk.js` + `https://yandex.ru/games/sdk/v2` фолбэк, `YaGames.init()` литерал, `LoadingAPI.ready()` после `fonts.ready+2×RAF` п.1.19, `environment.i18n.lang` + `RU_LIKE be/kk/uk/uz→ru` п.2.14, `showRewardedVideo`/`showFullscreenAdv` `suspend`/`_paused`/`pause` п.4.7, `player.get/setData` `rope-rush-save-v1`, `leaderboards bestM` п.1.9), `Ads` делегация с моком 1.6с/1.8с, `Game` `yandex.init` `gameplayStart/Stop` + `Save.persist→sync` + `setLeaderboardScore` `finishRun`, `config.yandex.leaderboardName`. Чекер `yandex-games-debug-checker v1.1.0` `3 FAIL 11 WARN 82% → 0 FAIL 2 WARN 98%` `YaGames.init/LoadingAPI.ready/i18n/overscroll/orientation/sound pause` исправлено. `index.html` только `/sdk.js`, `dist` `24.6KB+264KB` готов к модерации.

## Этап 8 — Endless Generation — DONE (0.20.0, polish 0.20.10, hats 0.21.3+, визуал 0.22.2-0.23.0)

Бесконечный режим из нарезки Level01: `12×3711px` (`maxRightX`), `dock 195/±50` clamp `[-30,40]`, `starterPool 4` без `ramps/hazards/rings` (монеты только на платформах, id -1…-4, `fixAnchorsForPlatforms 90/120+10` повторно на мировых), `ahead 2500/prune 2000` (2 чанка), `level.width` динамический, `Renderer` culling. Физика верёвки `0.88/0.12 ±0.03` + `slack 0.42 → LOCKED_RIGID 1.0` (`tension 1.00`), one-time retract `55 px/s к 0.85/0.80 за 0.25с`, `highSpeed 450/1.1/0.75с*factor (commit 0.12/0.22 floor 140) (boosted clamp 11/1050)`, `autoPump 860/30° (+8°/+15% <280) + ×1.08`, `swingDamping 0.62/0.45 + flipBoost +30/оборот + flight 700→500/2.2 + ceiling 6 + clamp 7.0/820 + cracked 25%/0.5с gap2 (wood #6e472e) + walls 14×135 top/bottom 1-2 с 30м (сланцевая колонна 3px wood) + moving 40px 1.2 2-3 с 50м (moving≠ground) + tunnel 500-600 gap44 funnel 48×22→88h y=-40 220→700 accel 950 / yLerp 12 + suck 72×36 pull 14/3.2 expanded 12px + exit ramp 44+24×12 4-5 с 60-90м + web off + breather 2/10` (бустеры `800/900` intact, `700` плавный), `cave 0.92/78 + darkZone 0.94/62 outerR 1.85` свет `worldStep 36` статичный, `coin 11/26.4` `icon_coin.png` + `hat flip scale(dir,1)` (0.23.0), `ground #2c2d35 кант 3px #3e3f4a рваный 6px + rockDeep #1f2026 + крошка + балки`.

Критерии выполнены: бесконечный забег без просадок, нет непроходимых чанков, память стабильна (2-3 чанка).

**Отмена 2026-08-27 снята — Endless реализован по новому ТЗ 0.20.0. Синхронизация 0.20.1 + буст 0.20.2 + инерция 0.20.3 + diversity 0.20.4 + смягчение 0.20.6.**
