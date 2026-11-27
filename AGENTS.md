# AGENTS.md — правила работы AI coding agent над Rope Rush

## Перед любой задачей

1. Прочитай `docs/DEVELOPMENT_PLAN.md` (текущий этап) и `docs/PHYSICS.md` перед изменением физики.
2. Выполняй только текущий этап. Не реализуй механики будущих этапов.

## Железные правила физики

3. `velocity` игрока имеют право менять ТОЛЬКО: gravity, rope constraint projection, drag/damping, rope auto-pump (swing assist, 860/30° (+8°/+15% при <280) + ×1.08 в окне буста, PlayerBody 0.20.8; damping 0.62/0.45), rope attach assist (минимальная скорость вперёд при зацепе + high-speed boost 1.1 / no-damp 0.75с threshold 450 + commit 0.12/0.22 lerp max(140,0.85) (<350 bypass), HookSystem/PlayerBody, 0.20.8; boosted clamp 11/1050, RopeConstraint 0.20.2), one-time retract (разовое укорочение 15% за 0.25с без потери скорости, PlayerBody, 0.20.1), platform slide (разгон вдоль платформы при натянутой верёвке 900 px/s² / max 520, PlayerBody, 0.20.0), wall climb (подъём вдоль стены/потолка при зацепе side/headHit, 650 px/s, PlayerBody, 0.20.1), ledge correction (corner nudge — позиционный lerp + сохранение vel.x, PlayerBody, 0.20.1), side de-stick (подтяжка наружу после бока 3.5px + 110 px/s, cooldown 0.14с, PlayerBody 0.20.13; без удлинения веревки с 0.21.2), side stuck pull (резкий лерп-подтяг 14px/0.88/0.12с + boost 90 + nearWall 18 + decay, при зависании на боку или рядом со стенкой <90 + isTaut, PlayerBody 0.21.2), flip boost (ускорение +30 за каждый полный оборот, Game, 0.20.6), web drag (замедление в паутине 0.985/кадр, Game, 0.20.4), moving platform carry (40px sin 1.2, Game, 0.20.9; moving≠ground Collision 0.20.10), tunnel rail (узкий 44×26→44 yLerp 12 катится по полу, воронка 48×22 (~24.6°), PlayerBody 0.20.15; funnel trigger 88h (44+44), exit ramp 44+24×12 на полу; в тёмной зоне clamp 280, TunnelDarkZoneController 0.20.11) + tunnel suck (засасывание при почти попадании 72×36 pull 14/pos 3.2 + expanded entry 12px, PlayerBody 0.20.16), tunnel dark zone (clamp 280 + gravity ×0.35 + fadeEarly 90, TunnelDarkZoneController/Game+PlayerBody, 0.20.14; свет плавно возвращается 0.38с, в норму уже на вылете), air control (если будет возвращён), fire pull (тяга стены огня, FireWallSystem, 0.5.5), ramp rail (движение/вылет по рампе, PlayerBody, 0.8.4), boost ring (ускоряющее кольцо, Game.checkRings, 0.8.0), ceiling drag (вязкая зона у потолка экрана 6 drag, Game.fixedUpdate, 0.8.9), collision resolution (slide с zero friction при attached, Collision.ts). Любая другая запись в velocity = баг.
4. Никогда не телепортировать персонажа к anchor. Constraint — позиционная коррекция + проекция скорости, не пружина и не lerp позиции.
5. Не маскировать баги (увеличение hook radius вместо поиска причины, отключение коллизий и т.п.). Сначала причина, потом исправление системы, потом проверка соседних систем.
6. Все тюнинг-константы — только в `src/config.ts`. Не хардкодить числа в системах.

## Архитектура

7. Gameplay-системы не знают про canvas/DOM. Рендер читает состояние, не пишет в него.
8. Input идёт только через `InputManager` (единые события для mouse/touch/keyboard).
9. Не создавать модули ради формальности. Если система маленькая — она живёт внутри существующего модуля.
10. Не менять архитектуру без серьёзной причины; изменение фиксируется в TECHNICAL_DESIGN.md (DECISION / REASON / ALTERNATIVES).

## Дисциплина

11. Не добавлять функции «на всякий случай» и не выдавать планируемое за реализованное (метки IMPLEMENTED / PLANNED / IDEA в GAME_DESIGN.md).
12. После изменений: `npm run build` должен проходить; проверить, что не сломано существующее поведение.
13. После значимых изменений обновить соответствующие .md файлы и CHANGELOG.md. Код — источник истины по IMPLEMENTED функциональности.
14. Монетизация: ТОЛЬКО rewarded реклама (revive). Никаких energy-систем и таймгейтов на активных игроков.
