# Discord Server Constructor Bot

Универсальный конструктор Discord-серверов на TypeScript + discord.js v14. Полнофункциональная сборка с пресетами оформления, системой внутренних гильдий, экономикой, уровнями, модерацией, автомодом и ~14 уникальными фичами.

## Возможности

- 🛠️ **10 встроенных пресетов** оформления (Gaming, Study, Anime, Developer, Community, Minimal, Roleplay, Streamer, Art, Crypto)
- 📦 **Кастомные пресеты** — экспорт/импорт через JSON, валидация zod-схемой
- 🛡️ **Внутренние гильдии** с ролью, категорией, казной, уровнями
- 💰 **Экономика** — daily/weekly/work, рулетка, ограбления, переводы
- 📈 **Уровни** с настраиваемыми ролями-наградами
- 👮 **Модерация** — ban/kick/timeout/warn/purge/lock/slowmode
- 🔐 **Автомод** — antispam, antiinvite, antilink, anticaps, blocked words
- 🎉 **Розыгрыши** через кнопки
- 🎫 **Тикеты** через панель
- 🪞 **Mirror Mode**, 🌳 **Garden**, 🎯 **Daily Quests**, 🔮 **Predictions Market**, 🎂 **Birthdays**, 📜 **Wiki**, 🏛️ **Constitution**, 🌙 **Quiet Mode**, 🎬 **Server Movie**, 🎮 **Mini-games** (RPS, Tic-Tac-Toe), и др.
- 🌐 **Cross-server федерация** через webhook'и (заготовка)
- 🌍 **i18n** ru/en
- 💾 SQLite через `better-sqlite3` с миграциями

## Стек

- TypeScript (strict), discord.js v14
- better-sqlite3, zod, pino, node-cron, dotenv
- vitest для тестов
- ESLint + Prettier
- Docker / docker-compose

## Быстрый старт

См. [SETUP.md](./SETUP.md). TL;DR:

```bash
cp .env.example .env  # заполни DISCORD_TOKEN и DISCORD_CLIENT_ID
npm install
npm run db:migrate
npm run register-commands
npm run dev
```

После добавления бота на сервер: `/setup wizard`.

## Структура проекта

```
src/
├── commands/          # slash-команды по группам
├── events/            # обработчики Discord-событий
├── interactions/      # buttons / selectMenus / modals
├── presets/           # JSON-пресеты + zod-схема
├── services/          # бизнес-логика
├── database/          # репозитории + миграции
├── utils/             # embeds, i18n, colors, permissions, pagination, time
├── types/             # общие типы
├── client.ts
├── config.ts
├── registry.ts
└── index.ts
locales/               # ru.json, en.json
scripts/               # registerCommands.ts, migrate.ts
tests/
```

## Документация

- [SETUP.md](./SETUP.md) — пошаговая установка
- [COMMANDS.md](./COMMANDS.md) — справочник команд
- [PRESETS.md](./PRESETS.md) — описание пресетов
- [CONTRIBUTING.md](./CONTRIBUTING.md) — как добавить свой пресет

## Лицензия

MIT
