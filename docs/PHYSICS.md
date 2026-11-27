# Rope Rush — Physics

Код — источник истины. Все константы в `src/config.ts`. Визуал `0.22.0-0.25.0` (якоря-шкивы `18×4 wood + r6`, ломающиеся `wood`, тоннель `монолит #2c2d35 П-арки y=-40`, пол `рваный 6px #2c2d35`, фон `parallax 0.15 #1e1f27→#0f1218` + зерно baked `256×256` + кладка `64×28` + своды `380/420` + шляпы flip `scale(dir,1)` + иконки `canvas/img` + `icon_gift 128` + возрождение `#4a5a7a #ffd23f` `3-2-1` + first-visit `hat:null` + free-badge `8px` + roulette `0.7/1.35` + tutorial `paused 560px`) — только `Renderer.ts`/`Effects.ts`/`DeathScreen.ts`/`MainMenu.ts`, whitelist `velocity` расширен на `revive` сброс `0/0` + `checkpoint` + `tutorialPaused` (см. AGENTS.md п.3).

## Железные правила

1. `velocity` игрока меняют ТОЛЬКО: gravity, rope constraint projection, drag/damping, rope auto-pump, attach assist (перенаправление скорости + толчок при зацепе + high-speed boost 1.1 / no-damp 0.75с threshold 450 + commit 0.12/0.22 factor 0.85 lerp, HookSystem/PlayerBody, 0.20.7; boosted clamp 11/1050, RopeConstraint 0.20.2), one-time retract (разовое укорочение 15% за 0.25с без потери скорости, PlayerBody, 0.20.1), platform slide (разгон вдоль платформы при натянутой верёвке 900 px/s² / max 520, PlayerBody, 0.20.0), wall climb (подъём вдоль стены/потолка при зацепе side/headHit, 650 px/s, PlayerBody, 0.20.1), ledge correction (corner nudge — позиционный lerp + сохранение vel.x, PlayerBody, 0.20.1), side de-stick (подтяжка наружу после бока 3.5px + 110 px/s, cooldown 0.14с, PlayerBody 0.20.13; без удлинения веревки с 0.21.2), side stuck pull (резкий лерп-подтяг 14px/0.88/0.12с + boost 90 + nearWall 18 + decay, при зависании на боку или рядом со стенкой <90 + isTaut, PlayerBody 0.21.2), flip boost (ускорение +30 за каждый полный оборот, Game, 0.20.6), web drag (замедление в паутине 0.985/кадр, Game, 0.20.4), moving platform carry (40px sin 1.2, Game, 0.20.9; moving≠ground Collision 0.20.10), tunnel rail (узкий 44×26→44 yLerp 12 y=-40 катится по полу, воронка 48×22 (~24.6°), PlayerBody 0.20.15; funnel trigger 88h (44+44), exit ramp 44+24×12 на полу; в тёмной зоне clamp 280, TunnelDarkZoneController 0.20.11; фикс щели y=-40 h+40 0.23.0) + tunnel suck (засасывание при почти попадании 72×36 pull 14/pos 3.2 + expanded entry 12px, PlayerBody 0.20.16), tunnel dark zone (clamp 280 + gravity ×0.35 + fadeEarly 90, TunnelDarkZoneController/Game+PlayerBody, 0.20.14; свет плавно возвращается 0.38с, в норму уже на вылете), checkpoint `0/0` + `reviveGrace 1.0с` + `firewall push 520` + anchorRestore `650/260/4` (Game.restoreAnchorsAround 0.24.1; 3 слева +1 вперёд + `firewall` доп. откат `minX-burnMargin-24`) (Game revive, 0.24.0-0.24.1; телепорт на `checkpoint` строго, `vel 0/0`, `camera.snapTo`, `resetFxState`), heartbeat `750→280` `SoundManager` 0.24.5 — звук, `velocity` не пишет, air control (если будет возвращён), fire pull (тяга стены огня, FireWallSystem, 0.5.5), ramp rail (движение/вылет по рампе, PlayerBody, 0.8.4), boost ring (ускоряющее кольцо, Game.checkRings, 0.8.0), ceiling drag (вязкая зона у потолка экрана 6 drag, Game.fixedUpdate, 0.8.9), collision resolution (slide с zero friction при attached, Collision.ts). Любая другая запись в velocity = баг.
2. Никаких телепортов к якорю. Constraint — позиционная коррекция + проекция скорости.
3. Физический шаг фиксированный: 1/120 c, semi-implicit Euler.

## Порядок фиксированного шага (PlayerBody.update + Game.fixedUpdate)

1. Tunnel rail (узкий 44×26→44, 0.20.15) + Tunnel Suck (0.20.16) + Tunnel Dark Zone (0.20.11, fadeEarly 0.20.14): если `isInTunnel` — `tunnelSpeedCur += accel 950*dt → target 700` (в тёмной зоне `target = clamp 280`, `TunnelDarkZoneController` + `PlayerBody.darkZoneActive`), `pos.x += cur*dt`, `pos.y` lerp к `floor` (`yLerp 12 катится по полу`, `vel.y≈(yTarget-y)*4.2`); гравитация/damping не применяются. Suck перед входом: если `distToEntrance < 72+48` и `|dy| < 36+funnelH` — `vel.y += dy*14*dt` + `pos.y += dy*3.2*dt` (+260 вперёд при `dist<36`), `expanded entry 12px`. Вход — overlap `tunnels` (воронка `48×22 → 88h` `~24.6°`, коридор `gap44`, expanded 12px, `PlayerBody 0.20.15/0.20.16`) → `isInTunnel=true`, `tunnelSpeedCur = max(vel.x,0.9*|v|,220)` → `700` (darkZone `→ 280` с гашением), `tunnelEndX/floorY` (пол `gapBottom-halfH`). Выход при `pos.x>=endX` → `boosted` + DarkZone exit (zoom 1.65→1, darkness 0.94→0 за 0.38с `fadeEarly 90`, clamp снят, свет в норму уже на вылете).
2. Ramp rail early-out: если `isRidingRamp` — движение по рельсу (`railS += rampSpeed*dt`, `pos` вдоль `flatRun`→`slopeLen`), `vel = dir * rampSpeed`; гравитация/damping не применяются.
3. Ledge correction lerp: если `ledgeNudging` — `pos` lerp `from→to` (easeOutCubic, `nudgeDuration 0.12с`), `vel.x = ledgeSavedVelX` сохраняется, возврат при `t>=1`.
4. `vel.y += gravity * dt` (`gravity ×0.35` в Tunnel Dark Zone, `PlayerBody.darkZoneActive`); clamp maxFallSpeed. Gravity boost `×gravityBoost` только если `attached && isTaut && dY>0 && vel.y>0` (сейчас `1.0` — отключён).
5. `boosted` сбрасывается при `attached||grounded`; `retracting||highSpeedNoDamp>0` — damping пропускается (сохранение скорости).
6. Экспоненциальный damping `exp(-velocityDamping*dt)` на всю velocity; в раскачке `×swingDampingFactor 0.87` когда `dist >= ropeLength-0.5`.
7. Мягкий потолок скорости: если speed > softMaxSpeed → `v *= exp(-overSpeedDamping*dt)`.
8. Flight slowdown (только `!attached && !boosted && speed > 500`): `newSpeed = 320 + (speed-320)*exp(-6*dt)`.
9. Swing auto-pump + slack/LOCKED_RIGID + one-time retract (см. ниже).
10. Интеграция + коллизия (`moveAndCollide` по осям X→Y) → `col = {grounded, sideHit, headHit, groundKind}`.
11. Ledge try: если `sideHit && !grounded` и угловая щель у торца платформы (`threshold 12`, нижняя точка внутри, средняя свободна) → `ledgeNudging=true`, `col.sideHit=false`.
12. Wall shorten: при `attached && (sideHit||headHit)` — `ropeLength` lerp к `dist` (`0.28`), `isHard=true`, `slackTime=0.42`, снимает `retracting`.
13. Side de-stick (0.20.13; без удлинения с 0.21.2): если `attached && sideHit && sideNudgeCooldown<=0` — `pos.x += dir*3.5 + vel.x+=dir*110` (cooldown 0.14с, `dir` наружу от платформы), `blockedTime=0`, пропускает `wall climb` в этом кадре — не залипает.
13b. Side stuck pull (0.21.2): если `attached && isTaut && (sideHit || (isNearWall 18 && speed<90)) && !ledgeNudging` держится >0.05с (decay -dt*2, не мгновенный сброс) → `ropeLength` lerp `14px/0.88` за `0.12с easeOutCubic` к `min(len-14, dist*0.88)` + `boost 90` по касательной (`highSpeedNoDamp` на время рывка), один рывок за раз — выход из маятникового тупика у бока (`sideStk` в дебаге).
14. Blocked auto-detach: если `attached && (grounded||sideHit) && isTaut && vel<30 px/s` дольше `0.1с` (кроме wall-climb `sideHit`) → `onDetach() + vel.x>=80`.
15. Impact события (`lastImpact`) из pre-collision скорости для squash (0.9.2).
16. Ramp activation: `grounded && !attached && kind=platform/ramp/moving` над `ramps` → `isRidingRamp=true`, `railS`, `rampSpeed=800`.
17. Rope constraint solve (последним — без лага ограничения): `isHard ? hard solve (1.0, 3 iter) : slack (depenetrate only)`; после `depenetrate` двойной `solve` для hard. Финальный tighten `0.28` при `sideHit||grounded||headHit`. Wall slide `0.78` (убирает нормальную компоненту) + wall climb (`-650*1.05` по Y, `+0.24*dt` вверх, пропускается при `didSideNudge`) / platform slide (`+160*dt` вдоль платформы, max 520).
18. Depenetrate: если коррекция констрейнта затолкала игрока в solid — выталкивание по минимальной оси (0.3.14, фикс «телепорта» под платформой: подтяжка верёвки обрезается геометрией, куб оттягивается постепенно, а не мгновенно).
19. Game.fixedUpdate дополнения: `TunnelDarkZoneController.update` (триггер overlap + zoom lerp 8, `currentZoom 1→1.65` за 0.38с, `darkness 0.94/light 62`, `coinGlow 14/0.48`, `edge 0.55`) до `PlayerBody.update` (gravity ×0.35, `darkZoneActive`), `HookSystem.update` перед `PlayerBody.update`, `TunnelDarkZoneController.applySpeedClamp` (clamp 280) после `PlayerBody.update` + после `ceiling`, `checkRings`, `TensionSystem.update`, `Camera.update`, `checkpoint` (`grounded≠ground/cracked` или `attached` → `checkpointHistory` `delay 1.0с`), `FireWall.update/applyPull`, `ceiling drag` (`vel.y *= exp(-10*dt) + 600*dt` выше кромки камеры), slow-mo `timeScale 0.75`, `moving carry` (`moving≠ground`), `tunnel funnel` (`drawTunnelFunnels`), `Renderer` darkZone (`drawCaveDarkness 0.94/62` + `coinGlow` + `edgeGlow` + `vignette` + zoom 1.65).

Ввод в физику не вмешивается: press/release меняют только факт attachment.

Juice-эффекты (0.9.1: trail/ghosts/squash-stretch, зум/тряска у огня, частицы) — презентация в render-слое (`render/Effects.ts`, `Renderer`): velocity не пишут, порядок шага и константы физики не трогают.

Collision squash & stretch (0.9.2): moveAndCollide дополнительно возвращает флаг headHit (только информация); PlayerBody.lastImpact — презентационное событие {nx, ny, speed} из pre-collision скорости, потребляется Renderer в том же кадре. Разрешение коллизий и velocity не изменены.

## Rope constraint — IMPLEMENTED (`rope/RopeConstraint.ts`, 0.20.1)

Distance constraint — ПРУЖИННЫЙ → ЖЁСТКИЙ LOCKED_RIGID. Верёвка проходит сквозь геометрию.

- При хуке: `ropeLength = dist` — точное фактическое расстояние, без дефолта `100px`. Позиция НЕ меняется. Если `dist<80` и `commitFactor>0` — ставится чуть ниже кольца + импульс вперёд-вниз (`downBias 0.35`, `newVt≥280`).
- При хуке high-speed (`speed>450`, `0.20.7` с `commitFactor`): `fullNewVt = max(vt+100, speed*1.1, 250)`, `newVt = lerp(max(140,0.85*vt), fullNewVt, commitFactor)` (`commitFactor 0 при hold<0.12с, 1 при >0.22с, boosted/<350 игнорит, floor 140 от deadlock 135° 5.9`), `highSpeedNoDamp=0.75с*commitFactor`, `isHard=true`, `slackTime=0.42` (мгновенный жёсткий; при `commit 0` — `max(140,0.85*vt)` и `noDamp 0`, цепочка спама затухает но не виснет).
- Slack фаза `0.42с` (`slackPhaseDuration`): `dist < maxRopeLength` → `tension 0`, свободное падение, `solve` не вызывается (только `depenetrate`). По таймеру или при `dist>=max-0.5` → переход `LOCKED_RIGID`.
- LOCKED_RIGID: `stiffness 1.0` (`hardStiffness`), `tension = 1.00` (форсируется в `TensionSystem`), `rope len` фиксируется (one-time retract к `factor 0.85`/`0.80` если `len>80`), `dist ≡ length ±0.03`, двойной `solve` после `depenetrate`.
- До lock: пружина `0.88/0.12` (`constraintStiffness 0.88`, `damping 0.12`), `±0.03` допуск, `iterations 3` — без микро-удара, плотный канат.
- После solve — `depenetrate` + повторный `solve` для жёсткого.
- One-time retract: с момента зацепа `ropeLength` уменьшается `55 px/s` к `length*0.85` (или `0.80` если `len>80`) за `0.25с`, без потери скорости (damping отключён).

Constraint решается ПОСЛЕ коллизии: коллизия приоритетна, ошибка верёвки живёт максимум 1 шаг.

Отклонено: wrap-обкантовка (0.3.20, 0.3.22) — пивотные телепорты. LOS удалена (0.3.23). Slack-cancel (0.4.0→0.4.1) — рвал зацепы; задачу решает пружина `0.88/0.12`. Авто-подмотка `reelSpeed 18 → min 65` заменена на one-time retract (0.20.1) — сохранение рычага без бесконечной намотки.

## Swing — IMPLEMENTED

Маятник + автопамп с forward-bias + attach assist от тангенциальной скорости. Инерция рождается из удержания кнопки, не из ожидания фазы маятника:

- **Attach assist** (`systems/HookSystem.ts:135`, `0.20.8`): `dist = hypot(cube,ring)`, `ropeLength = dist`, при `dist<1e-3` → `pos = anchor+(0,80)`. Скорость раскладывается `vt/vr` по касательной вперёд (`+x`): `fullNewVt = vt+100`, `isHighSpeed ? max(vt', speed*1.1) : vt'`, clamp `≥250` (и `≥280` при `dist<80` с `downBias 0.35`), радиальная `vr→0`. Коммит на раскачку (`0.20.7`): `lastHold = время предыдущего зацепа`, `commitFactor 0 при <0.12с, 1 при >0.22с, lerp между, boosted/<350 игнорит, floor 140`; `newVt = lerp(max(140,0.85*vt), fullNewVt, factor)` (быстрый тап на скорости теряет 15% и без добавки floor 140 от deadlock, в сталле <350 — полный буст), `highSpeedNoDamp = 0.75с*factor` и `isHard` только при `factor>0`. Окно `boosted||highSpeedNoDamp` даёт `boostedMaxAngular 11 / boostedMaxCentrifugal 1050` в `RopeConstraint` (0.20.2) + `flipBoost +30` за оборот (Game, 0.20.6). Касание земли сбрасывает `lastHold`.
- **Автопамп нижней трети дуги** (0.4.0, `autoPumpAccel = 860`, `0.20.8`): угол от вертикали `θ = atan2(|dx|, dy)`; сила действует ТОЛЬКО при `|θ| < pumpZoneDeg = 30°` (+8° при `speed<280` → 38°) И только вдоль ТЕКУЩЕГО направления движения (`sign(vt)`, при почти нуле — по heading) и если `|vt| ≥ 12`. База `×1.15` при `speed<280` (989 в сталле) + множитель `×1.08` (`boostedPumpFactor`) в окне `boosted||highSpeedNoDamp>0` (0.75с). Damping в раскачке `×0.62` (×0.45 при `speed<280` — 28% меньше гашения в сталле, `0.20.8`). Остальные фазы — чистая гравитация.
- **One-time retract** (0.20.1, заменил авто-подмотку 0.3.11): `retractSpeed 55 px/s` к `length*0.85` (`0.80` если `>80`) за `0.25с`, damping отключён, скорость сохраняется. `minRopeLength 0`, `reelSpeed 55` оставлены для совместимости, но не используются.
- **Удлинение при боковом рикошете** (0.5.9, ограничено в 0.5.10): боковое столкновение на верёвке (X-коллизия) удлиняет верёвку `*= impactExtendFactor 1.2` ТОЛЬКО если `ropeLength < 90` — длинному маху не нужно. Затем экспоненциально возвращается (rate 6). Конфликт с retract — retract приоритетнее.
- **Platform slide** (0.20.0/0.20.1): при `attached && grounded && isTaut (dist≥len-8)` — `vel.x += dir*160*dt`, clamp `520 px/s`. При `sideHit||headHit` — wall slide `0.78` (убирает нормаль) + wall climb `vel.y → -682*0.28`, `pos.y -= 650*0.24*dt`, clamp `520`.
- **Ledge correction** (0.20.1, `config.ledge`): при `sideHit && !grounded` у торца платформы (`bottom ∈ [top-12, top+12]`, верх над кромкой, `distLeft/right <6`, нижний проб внутри, средний свободен) → `ledgeNudging` `0.12с` easeOutCubic lerp `from→to` (`nudgeForward 2`, `nudgeUp 8`, clamp к платформе), `vel.x` сохраняется (`ledgeSavedVelX`).
- **Wall shorten** (0.20.1): при `sideHit||headHit` — `ropeLength` lerp к `dist` (`0.28`), `isHard=true`.
- **Ramp Rail-Snap (0.8.4-0.8.8)**: посадка на ПЛАТФОРМУ с рампой (или сразу на рампу) → режим рельса через всю платформу: плоская часть (dir = (1,0)) -> наклонная (dir = normalize(run, rise)). Скорость на рельсе ФИКСИРОВАННАЯ `ramp.launchSpeed = 800`, вылет = dir * 800. После вылета `boosted=true`: flightSlowdown не действует. Зацеп снимает рельс. Whitelist velocity: AGENTS п.3.
- Полный оборот возможен только при v_top² ≥ g·L → на короткой верёвке. Длина динамическая: близкий зацеп = короткая верёвка с быстрыми оборотами, дальний = широкий мах с one-time retract. Каждый оборот (`stretch>0.99`, `2π`) даёт `+30 px/s` по касательной (flipBoost, 0.20.6) — бустеры не тронуты.

Отклонённые эксперименты: ручная подкачка A/D, air control, чисто пассивное ядро (0.3.0), двусторонний мах (0.3.6–0.3.7 — владелец вернулся к forward-bias). Auto-reel лебёдка 0.2.2 отклонена; в 0.3.10 возвращена как подтяжка `18→65` и в 0.20.1 заменена на one-time retract.

## Release / Flight — IMPLEMENTED

- Отпускание → attached=false, velocity сохраняется 100%, дальше чистая баллистика.
- Air control отсутствует. Оптимальные точки релиза: низ дуги = дальний горизонтальный бросок; ~20–40° на подъёме = оптимум дальности.

## Hook — IMPLEMENTED (`systems/HookSystem.ts`)

- **Directional anti-spam + micro-cooldown + same-anchor penalty (0.8.3; micro-cd 0.18.1, 0.2 с)**: после отсоединения от якоря СЛЕВА (`anchor.x <= player.x`) повторный зацеп за НЕГО блокирован `0.2 с` (sameAnchorCooldown); другие якоря не блокируются. Плюс глобальный микро-кд `0.2 с` после каждого зацепа (hookCooldown): нажатия в этом окне игнорируются целиком (без detach/буфера). Якорь справа — перезацеп мгновенно (после микро-кд). Плюс последний якорь `+0.35` к score (sameAnchorPenalty). Debug: `hook (cd ...)` = max из двух.
- Триггер — нажатие. Нажатие = перезацеп: если уже висим — отпускаем старую точку и цепляем лучшую в радиусе. Защита от потерянного release: счётчик `hookPressSeq` — клик всегда даёт перезацеп. Долгое удержание НЕ автоприцепливает.
- Кандидаты: живые (`!dead`) anchors с `dist <= hookRadius = 150`, без фильтра направления. Якоря сгорают: `anchor.x < fireWall.x + burnMargin (60)` → `dead = true` (0.5.5). LOS нет — сквозь платформы (0.3.23).
- Выбор: score = `0.7 * angleScore + 0.3 * (dist/hookRadius)`; angleScore = (1 - dot(velocity, dirToAnchor))/2; при speed < 20 ориентир — «вперёд» (+x). Боковой/задний доступен, если лучше других. Жёсткие фильтры запрещены (история dot>0 удалён 0.4.2, dot>0.2 удалён 0.5.12).
- High-speed attach: при `speed>450` (`highSpeedThreshold`, 0.20.8) — `newVt = lerp(0.85*vt, max(speed*1.1, ...), commitFactor)`, `highSpeedNoDamp 0.75с*factor` (`factor 0 при hold<0.12, 1 при >0.22, boosted bypass, <350 bypass`), `isHard=true`; окно `boosted||highSpeedNoDamp` → повышенные клампы `11/1050`; быстрый тап на скорости без коммита не получает буст и теряет 15%, в сталле (<350) — полный.
- Coyote buffer: 120 мс окно, в котором якорь достижим — цепляемся.

## Tension — IMPLEMENTED (`systems/TensionSystem.ts`)

Два значения: target (мгновенный) и current (сглаженный).

```
stretch    = dist / ropeLength
radialOut  = dot(v, n)                      # + наружу от якоря
isLocked   = player.isLocked                # LOCKED_RIGID → target=1, current=1
tStretch   = clamp01((stretch - 0.85)/0.15) # верёвка провисла -> 0
tVel       = clamp01(radialOut / 350)       # летит наружу -> натяжение растёт ДО рывка
target     = max(tStretch, tVel)            # airborne -> 0, isLocked → 1
current   += (target - current)*(1-exp(-rate*dt))
rate       = riseRate=30 (натянулась за ~30 мс) | fallRate=8 (расслабляется ~125 мс)
```

При хуке `current` мгновенно = 1. В `LOCKED_RIGID` форсируется `1.00`. Влияет ТОЛЬКО на визуал.

## Visual rope — IMPLEMENTED (`render/VisualRope.ts`)

Quadratic bezier anchor→player с control point в середине + sag:
`sag = min(maxSag=14, 0.09 * (1-tension) * ropeLength)`. Натянута (tension→1) — прямая, расслаблена — провис до 14 px.
Рисуется пиксельными прямоугольниками каждые ~5 px. Толщина 2→3 px от tension, цвет светлеет при tension > 0.75. Wave-дрожь: амплитуда импульсом от резкого изменения tension, затухает exp(-6*dt), envelope t*(1-t).

## Damping и скорость — IMPLEMENTED (0.20.5)

| Параметр | Значение | Эффект |
|---|---|---|
| velocityDamping | 0.012/с, в раскачке `×0.62 (×0.45 при <280)` | Гашение `38%` снято (`55%` в сталле) — помогает выйти из застревания, на скорости не абузится |
| softMaxSpeed | 1150 px/s | Мягкий потолок: выше — торможение `exp(-1.6*dt)` |
| flightSlowdown (0.4.5, 0.20.5) | порог 700 → цель 500, rate 2.2 | ТОЛЬКО в полёте (`!attached && !boosted && highSpeedNoDamp<=0`): `>700` → `~500` за `~0.6с`; ослаблен (было `500→320 rate6`), в небе почти не гасит |
| fire pull (0.5.5) | pullRadius 150, pullForce 600 | Тяга огня ВЛЕВО `600·t²`, `t=1-gap/150` |
| gravity | 1000 px/s², `×1.0` (boost отключён) | Аркадная |
| maxFallSpeed | 900 px/s | Потолок падения |
| restitution | 0.9 | Рикошет бок/низ `0.9`, мёртвая зона `|v|<20` |
| restitutionTop | 0.52 | Платформа `0.52`, земля `vel.y=0` без отскока (0.23.0) |
| spawnVelocityX | 180 px/s | Старт уже в движении |
| maxAngularVelocity | 7.0 rad/s (boosted `11`) | Кламп пропеллера; база `7.0` (буст `11` не тронут) |
| maxCentrifugalSpeed | 820 px/s (boosted `1050`) | Лимит центробежной `820` (было `900`); буст `1050` не тронут |
| autoPump | `accel 860 (+15% при <280)`, `zone 30° (+8° при <280)`, `×1.08` в бусте | База `860/30` (было `780/28`), в сталле `989/38` — выход из застревания, бустеры `800/900` не тронуты |
| platformSlide | 900 px/s² (логика `160*dt`, max 520) | Скольжение вдоль платформы при натянутой верёвке + wall slide `0.78` |
| wallClimbSpeed | 650 px/s (`×1.05`, `0.28` lerp, `pos.y -= 0.24*dt`) | Подъём вдоль стены/потолка при `sideHit/headHit` на верёвке |
| ledge | `threshold 12`, `nudge 0.12с`, `fwd 2/up 8` | Corner nudge — lerp на платформу с сохранением `vel.x` |
| highSpeed | `threshold 450`, `boost 1.1`, `noDamp 0.75с*commitFactor` + `attachCommit 0.12/0.22 lerp 0.85 (<350 bypass)` | Сохранение скорости при быстром зацепе; окно `11/1050`; без коммита на скорости `-15%`, в сталле полный |
| tunnel | `gap 44, 500-600, funnel 48×22→88h (~24.6°), 60-90м 4-5, 220→700 accel 950 / yLerp 12 катится по полу + suck 72×36 pull 14/3.2 expanded 12px, exit ramp 44+24×12 на полу` | Узкий тоннель в 2 раза уже (44 vs 90), воронка 48×22 `~24.6°` как на `ff.png`, куб катится по полу `yLerp 12` + засасывание при почти попадании `72×36`; в DarkZone `→ clamp 280`, свет fadeEarly 90 |
| tunnelDarkZone | `clamp 280, gravity ×0.35, zoom 1→1.65 0.38с rate8, darkness 0.94/62, coinGlow 14/0.48, edge 0.55, vignette 0.52, fadeEarly 90, свет плавно возвращается 0.38с` | Атмосферный тоннель: скорость гасится до 280, гравитация ×0.35, камера зум 1.65, глубокая темнота кроме света игрока + свечение монет и граней, на выходе свет в норму уже на вылете (fadeEarly 90) |
| flipBoost | `+30 px/s` за оборот | Каждый полный оборот (`stretch>0.99`, `2π`) `+30` (было `45`) — чуть ускоряет, бустеры не тронуты |
| oneTimeRetract | `factor 0.85 (0.80>80)`, `speed 55`, `duration 0.25с` | Разовое укорочение на 15% без потери скорости |
| initialTautBoost | 1.0 | Отключён |
| slackPhaseDuration | 0.42с | Свободное провисание до `LOCKED_RIGID` |
| cave | `darkness 0.92 / lightRadius 78` | Полная темнота кроме `78*zoom` света у куба в `tunnelActive`; в DarkZone `0.94/62` |
| gameplay coin | `radius 11 (было 7.5), pickup 16 (было 14), draw 26.4` | Текстура `icon_coin.png` `32×12` `5.44kB` в т.ч. тоннель `drawTunnelDarkZoneGlows` поверх свечения |
| moving | `amp 40 sin 1.2, kind moving≠ground` | `groundKind moving` не убивает, carry `dx` + монеты едут |

Камера сглажена экспоненциальным lerp (smoothing 6/с) — при вращении рывков нет.

Коллизия: дискретный AABB по осям, отражение по нормали оси. На скорости 900 px/s шаг = 7.5 px < толщины платформ (12+) — туннелирование невозможно. При `attached` — zero-friction slide (убирает нормальную компоненту), иначе bounce.

Взгляд куба (презентация, Renderer): facing — сглаженное [-1..1], lerp rate 8/с; цель меняется только при `|vel.x|>40` (гистерезис), в полёте при слабом `|vel.x|` — вправо. На физику не влияет.

- **Ceiling drag (0.8.9, 0.20.5)**: выше верхней кромки камеры — `vel.y *= exp(-6*dt) + 600*dt` (было `10`, смягчён), slow-mo `timeScale 0.75` (lerp 8/с) пока падает (`vel.y>-50`); маркер-стрелка на кромке.
- **Tunnel rail (0.20.15)**: узкий `44×26→44` катится по полу — вход overlap `funnel 48×22 (88h ~24.6°) + коридор 44h` → `tunnelSpeedCur = max(vel.x,0.9|v|,220)` → `lerp 950` к `700`, `y` lerp `12` к полу (`floor = gapBottom-halfH`), выход `boosted`, чистка коридора (только 10 монет над полом `gap/2-8` + выходной трамплин `44+24×12` на полу).
- **Cave (0.20.10)**: в `tunnelActive` `Renderer.drawCaveDarkness` `rgba(0,0,0,0.92)` + radial `78*zoom` `destination-out` (0→1,0.48→1,0.72→0.55,0.88→0.08).
- **Tunnel Dark Zone (0.20.11, свет 0.20.12, воронка 0.20.14)**: при входе в триггер тоннеля (`TunnelDarkZoneController` overlap) — clamp `280` (плавное гашение `exp(-12*dt)` + жёсткий ceiling), `gravity ×0.35`, `tunnelTargetSpeed = 280` (вместо 700, дексель до clamp), камера `1→1.65` `rate8` за `0.38с` (аналог DOTween `orthographicSize 7→4`), темнота `0.94/62` + `coinGlow 14/0.48` + `edgeGlow 0.55` + `vignette 0.52` + `fadeEarly 90`; внешние объекты скрыты `rgba(0,0,0,0.94)` кроме точечных светов; выход — `zoom 1.65→1` + `darkness 0.94→0` + `lightRadius 62→78` плавно `exp(-8*dt)` за `0.38с` с `fadeEarly 90` (свет в норму уже на вылете, проявляется зарание).
- **Moving (0.20.10)**: `groundKind moving` (Collision) не `ground` → не смерть, `amp 40 sin 1.2` carry `dx`.

## Таблица тюнинга (влияние на feel)

| Хочу | Крути |
|---|---|
| Быстрее раскрутка / обороты легче | autoPumpAccel ↑, softMaxSpeed ↑, gravity ↓ |
| Верх дуги разгоняется неестественно («пропеллер») | maxAngularVelocity ↓, pumpZoneDeg ↓ |
| Зацеп исподнизу даёт мёртвый/слабый старт | attachMinSpeed ↑, attachBoost ↑, highSpeedBoost ↑ |
| Медленнее и основательнее свинг | autoPumpAccel ↓ |
| Дальше перелёты | gravity ↓, velocityDamping ↓, flightSlowdownRate ↓ / threshold ↑ |
| Короче перелёты | flightSlowdownThreshold ↓, flightSlowdownRate ↑ |
| Проще цепляться | hookRadius ↑, coyoteWindow ↑ |
| Верёвка «живее» | visualRope.sagFactor ↑, tension.fallRate ↓ |
| Стена застревает / залипает | wallClimbSpeed ↑, ledge.threshold ↑, platformSlideAccel ↑ |
| Укорачивание слишком резкое | retractSpeed ↓, oneTimeRetractFactor ↑ (ближе к 1) |

Порядок тюнинга: gravity → ropeLength/hookRadius → автопамп → damping/потолки → hook forgiveness → tension → wall/ledge/retract → визуал → камера → feedback.

Debug-величины: swing angle (deg от вертикали), angular velocity ω = v_tangential / ropeLength, дистанция до ближайшего якоря впереди по ходу.
