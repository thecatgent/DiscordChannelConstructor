import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('masquerade')
    .setDescription('Маски и альтер-эго.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand((s) =>
      s
        .setName('enable')
        .setDescription('Активировать маскарад в текущем канале')
        .addIntegerOption((o) =>
          o
            .setName('duration_hours')
            .setDescription('Длительность в часах (1-24)')
            .setMinValue(1)
            .setMaxValue(24)
            .setRequired(true),
        ),
    )
    .addSubcommand((s) => s.setName('disable').setDescription('Снять маски в канале')),

  async execute(interaction) {
    await interaction.reply({
      embeds: [
        embeds.info({
          title: '🎭 Masquerade',
          description:
            'Полная реализация требует webhook-перехвата сообщений в канале. Заготовка готова — допили `MasqueradeService` для подмены автора через webhook + сохрани mapping user→alias в KV. См. `src/services/`.',
        }),
      ],
      flags: MessageFlags.Ephemeral,
    });
  },
};

export default command;
