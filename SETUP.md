# SETUP

Пошаговая инструкция запуска Discord Server Constructor.

## 1. Создание Discord Application

1. Открой <https://discord.com/developers/applications>
2. **New Application** → введи имя
3. Слева **Bot** → нажми **Reset Token** и сохрани токен (это `DISCORD_TOKEN`)
4. На странице Application скопируй **Application ID** (это `DISCORD_CLIENT_ID`)
5. На вкладке **Bot** включи **Privileged Gateway Intents**:
   - **Server Members Intent**
   - **Message Content Intent**
   - **Presence Intent**

## 2. Окружение

Требования: Node.js 20+, Python (для сборки native-модуля `better-sqlite3`).

```bash
cp .env.example .env
```

Заполни `.env`:

```
DISCORD_TOKEN=...
DISCORD_CLIENT_ID=...
DEV_GUILD_IDS=123,456     # для мгновенной регистрации команд на dev-серверах
DATABASE_PATH=./data/bot.db
DEFAULT_LANGUAGE=ru
OWNER_IDS=                 # твой Discord user ID (через запятую) — обходит permission checks
```

## 3. Установка и инициализация БД

```bash
npm install
npm run db:migrate
```

## 4. Регистрация slash-команд

Если в `DEV_GUILD_IDS` указаны guild ID — регистрация будет guild-specific (мгновенно). Без них — глобально (до 1 часа на синхронизацию).

```bash
npm run register-commands
```

## 5. Запуск

```bash
npm run dev    # tsx watch + pretty логи
# или
npm run build && npm start
```

## 6. Приглашение бота на сервер

OAuth2 → URL Generator → Scopes: `bot` + `applications.commands`. Permissions: для удобства — **Administrator**, либо подбери минимально необходимые: ManageChannels, ManageRoles, ManageMessages, ModerateMembers, KickMembers, BanMembers, ManageGuildExpressions, ViewAuditLog, ManageWebhooks, MoveMembers, MuteMembers.

Открой сгенерированный URL в браузере → выбери сервер.

## 7. Первая настройка сервера

```
/setup wizard
```

Выбери пресет в селекторе → подтверди (с очисткой или без). Бот создаст роли, категории, каналы и сохранит конфиг автомода/welcome.

## Docker

```bash
docker compose up --build -d
```

Volume `./data` хранит SQLite-базу.

## Troubleshooting

- **better-sqlite3 fails to build** — установи build-tools (`apt install python3 make g++` или Xcode CLT на macOS).
- **Команды не появляются** — добавь свой guild ID в `DEV_GUILD_IDS` для мгновенной регистрации.
- **Bot can't apply preset** — проверь, что роль бота выше создаваемых ролей и есть `ManageRoles`/`ManageChannels`.
- **Privileged intents** — после 100 серверов придётся пройти верификацию у Discord.
