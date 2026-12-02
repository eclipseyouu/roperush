# Rope Rush — Обработка исключений и валидация данных

Документ описывает систему исключений и валидации, внедрённую в проект.

## Иерархия исключений (`src/core/Errors.ts`)

```
Error
└── GameError (code, userMessage)
    ├── ValidationError   — ошибки проверки входных данных и бизнес-правил
    ├── DataError         — повреждённая структура данных
    ├── StorageError      — ошибки localStorage (квота, приватный режим)
    └── NotFoundError     — запрашиваемый объект не найден
```

- `GameError` хранит `code` (VALIDATION / DATA / STORAGE / NOT_FOUND / UNKNOWN),
  техническое сообщение `message` (только для журнала) и безопасный `userMessage` (для пользователя).
- `toUserMessage(e)` возвращает безопасный текст, не раскрывая стек и служебные данные.
- `guard(context, fn, fallback)` — обёртка `try / catch / finally`: выполняет операцию,
  логирует ошибку по уровню и гарантирует завершающие действия.

## Валидация (`src/core/Validation.ts`)

Функции-ассерты бросают `ValidationError` с понятным сообщением:

| Функция | Проверка |
|---|---|
| `assertNonEmptyString` | обязательное непустое поле |
| `assertStringLength` | тип string и допустимая длина |
| `assertFiniteNumber` | конечное число и диапазон |
| `assertInteger` | целое число и диапазон |
| `assertBoolean` | логический тип |
| `assertArray` | структура-массив |
| `assertEnum` | допустимое значение из перечня |
| `assertUnique` | отсутствие дубликатов |
| `validateSaveData` | бизнес-валидация сохранения целиком |

## Точки интеграции

- `src/main.ts` — проверка DOM, `try / catch / finally`, безопасное сообщение пользователю.
- `src/core/Save.ts` — `validateSaveData` при загрузке, `StorageError` при записи.
- `src/core/Game.ts` — `guard` вокруг `hatEquip` (NotFound/Validation) и `claimQuest` (NotFound).
- `src/core/Logger.ts` — регистрация всех исключений с уровнями WARNING/ERROR/CRITICAL.
