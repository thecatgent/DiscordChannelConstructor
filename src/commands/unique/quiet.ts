import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { getQuiet, setQuiet } from '../../services/QuietService.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('quiet')
    .setDescription('Тихий час: slowmode по расписанию.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('schedule')
        .setDescription('Задать тихий час')
        .addIntegerOption((o) =>
          o
            .setName('from')
            .setDescription('С (0-23)')
            .setMinValue(0)
            .setMaxValue(23)
            .setRequired(true),
        )
        .addIntegerOption((o) =>
          o
            .setName('to')
            .setDescription('До (0-23)')
            .setMinValue(0)
            .setMaxValue(23)
            .setRequired(true),
        ),
    )
    .addSubcommand((s) => s.setName('view').setDescription('Текущее расписание')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'schedule') {
      const from = interaction.options.getInteger('from', true);
      const to = interaction.options.getInteger('to', true);
      setQuiet(interaction.guildId!, from, to);
      await interaction.reply({
        embeds: [embeds.success({ description: `🌙 Тихий час: ${from}:00 → ${to}:00` })],
        flags: MessageFlags.Ephemeral,
      });
    } else if (sub === 'view') {
      const r = getQuiet(interaction.guildId!);
      await interaction.reply({
        embeds: [
          embeds.info({
            description: r
              ? `🌙 ${r.from_hour}:00 → ${r.to_hour}:00 (${r.active ? 'активен' : 'не активен'})`
              : 'Расписание не задано.',
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};

export default command;
