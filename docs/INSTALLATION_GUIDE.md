# Rope Rush — Инструкция по установке и запуску

Версия: **1.0.0**. Репозиторий: https://github.com/eclipseyouu/roperush

## 1. Системные требования
| Компонент | Требование | Проверено на |
|---|---|---|
| ОС | Windows 10/11, macOS, Linux | Windows 11 (10.0.26100) |
| Node.js | ≥ 18 | v24.18.0 |
| npm | ≥ 9 | 11.16.0 |
| Браузер | современный Chromium/Firefox | Edge 158 |
| Свободное место | ~300 МБ (с node_modules) | — |
| База данных | не требуется | — |

## 2. Необходимые компоненты
- Node.js и npm (входят в установщик Node.js).
- Git (для клонирования репозитория) — опционально, можно скачать ZIP.
- Современный браузер.

## 3. Получение исходного кода
```bash
git clone https://github.com/eclipseyouu/roperush.git
cd roperush
```
Или скачайте ZIP: GitHub → Code → Download ZIP → распакуйте.

## 4. Установка зависимостей
```bash
npm install
```
Основные зависимости (dev): `vite ^5.4.8`, `typescript ^5.5.4`, `vitest ^2.1.9`,
`@vitest/coverage-v8 ^2.1.9`, `eslint ^9`, `typescript-eslint`. Runtime-зависимостей нет.

## 5. Настройка конфигурации
- Все тюнинг-константы — в `src/config.ts` (физика, скорость огня, экономика, шляпы и т.д.).
- Переменные окружения и `.env` не используются.
- База данных не используется; прогресс хранится в `localStorage` браузера.

## 6. Запуск приложения
```bash
npm run dev
```
Откройте http://localhost:5173/ в браузере.

Доступ с телефона в той же сети:
```bash
npm run dev -- --host
```
и откройте адрес из строки `Network`.

## 7. Проверка успешной установки
1. Страница открывается, видно главное меню.
2. Нажмите «ИГРАТЬ» — начинается забег.
3. Автотесты:
```bash
npm run test:run      # ожидается 47 passed
```
4. Production-сборка:
```bash
npm run build         # tsc --noEmit && vite build
npm run preview       # предпросмотр сборки
```
5. Публичная версия (GitHub Pages): https://eclipseyouu.github.io/roperush/

## 8. Обновление приложения
```bash
git pull
npm install
npm run build
```

## 9. Удаление
- Удалите каталог проекта.
- Очистите данные сайта в браузере (localStorage: `rope-rush-save-v1`, `rope-rush-logs-v1`).

## 10. Возможные проблемы
См. `docs/TROUBLESHOOTING.md`.
