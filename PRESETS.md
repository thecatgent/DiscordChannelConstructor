# Пресеты

Все встроенные пресеты находятся в `src/presets/*.json` и валидируются через [`src/presets/schema.ts`](src/presets/schema.ts) при загрузке.

## Список

| ID | Название | Описание |
|---|---|---|
| `gaming` | 🎮 Gaming Community | Лобби, игровые категории, LFG |
| `study` | 📚 Study Group | Учебный сервер: предметы, домашка, экзамены |
| `anime` | 🌸 Anime Club | Аниме-сообщество: тайтлы, watch-party |
| `developer` | 💻 Developer Hub | Языки программирования, code-review, проекты |
| `community` | 🎉 Community Server | Универсальный шаблон |
| `minimal` | ⚪ Minimal | Минимум каналов и ролей |
| `roleplay` | 🎭 Roleplay | Миры, персонажи, лор |
| `streamer` | 📺 Streamer | Donate-каналы, sub-only, анонсы |
| `art-creative` | 🎨 Art & Creative | Галереи, фидбек, заказы |
| `crypto` | ₿ Crypto / Trading | Сигналы, аналитика, портфели |

## Структура пресета

```json
{
  "id": "my-preset",
  "name": "🚀 My Preset",
  "description": "Краткое описание",
  "version": "1.0.0",
  "colorPalette": {
    "primary": "#5865F2",
    "secondary": "#FF73FA",
    "danger": "#ED4245",
    "success": "#57F287"
  },
  "roles": [
    {
      "name": "👑 Owner",
      "color": "#FFD700",
      "permissions": ["Administrator"],
      "hoist": true,
      "mentionable": false
    }
  ],
  "categories": [
    {
      "name": "📋 ИНФОРМАЦИЯ",
      "channels": [
        { "name": "📜-правила", "type": "text", "topic": "..." },
        { "name": "🔊 Lobby", "type": "voice", "userLimit": 10 },
        { "name": "➕ Создать комнату", "type": "voice", "tempVoice": true }
      ]
    }
  ],
  "reactionRoles": [...],
  "automod": {
    "antiInvite": true,
    "antiSpam": { "enabled": true, "messageLimit": 5, "interval": 5 }
  },
  "welcomeMessage": {
    "channel": "🎉-добро-пожаловать",
    "embed": { "title": "...", "description": "...", "color": "#5865F2" },
    "autoRole": "🎮 Gamer"
  },
  "rules": ["..."]
}
```

### Поддерживаемые типы каналов
- `text` — обычный текстовый
- `voice` — голосовой (поддерживает `userLimit`, `bitrate`)
- `announcement` — анонсы
- `forum` — форум
- `stage` — stage-канал

### `tempVoice: true`
Канал станет триггером для автоматического создания временных приватных голосовых комнат (`TempVoiceService`).

### Список разрешений (`permissions`)
См. `RolePermissionSchema` в `src/presets/schema.ts`. Доступны все обычные Discord-permissions.

## Создание своего пресета

1. Сохрани текущий сервер: `/preset save my-preset "Описание"`
2. Экспортируй: `/preset export my-preset`
3. Отредактируй JSON
4. Импортируй: `/preset import` (с аттачем)

Чтобы добавить пресет в основной набор — положи `*.json` в `src/presets/` и пересобери: `npm run build`.
