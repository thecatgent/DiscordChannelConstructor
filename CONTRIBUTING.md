# Contributing

## Добавить свой пресет

1. Создай `src/presets/my-preset.json` (см. [PRESETS.md](./PRESETS.md))
2. Убедись, что `id` уникален и матчит regex `^[a-z0-9-]+$`
3. `npm run test` — пресет должен пройти zod-валидацию
4. `npm run build && npm run register-commands && npm run dev`

## Добавить новую команду

1. Создай файл в `src/commands/<group>/<name>.ts`, экспортирующий `default` объект `SlashCommand`:

```ts
import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';

const command: SlashCommand = {
  data: new SlashCommandBuilder()
    .setName('mycmd')
    .setDescription('What it does'),
  async execute(interaction) {
    await interaction.reply({ embeds: [embeds.success({ description: 'Hello' })] });
  },
};
export default command;
```

2. `npm run register-commands`

## Добавить interaction handler

Файлы в `src/interactions/{buttons,selectMenus,modals}/` экспортируют `default` с полями `customId` (`string` или `RegExp`) и `execute`. Для строки используется match по точному совпадению или префиксу `prefix:` (см. `events/interactionCreate.ts`).

## Добавить миграцию БД

Дополни `migrations` в `src/database/migrations/index.ts` — у миграции должен быть уникальный `id`. Применённые ID хранятся в `schema_migrations`.

## Тесты

```bash
npm run test
```

## Style

ESLint + Prettier. Запусти `npm run lint` и `npm run format` перед PR.
