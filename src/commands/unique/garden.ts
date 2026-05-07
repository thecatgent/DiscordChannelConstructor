import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { ensurePlant, emojiFor, listGarden, water } from '../../services/GardenService.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('garden')
    .setDescription('Виртуальный сад сервера.')
    .addSubcommand((s) => s.setName('view').setDescription('Посмотреть сад'))
    .addSubcommand((s) => s.setName('water').setDescription('Полить своё растение'))
    .addSubcommand((s) => s.setName('me').setDescription('Своё растение')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'view') {
      const all = listGarden(interaction.guildId!);
      await interaction.reply({
        embeds: [
          embeds.info({
            title: '🌳 Сервер-сад',
            description: all.length
              ? all.map((p) => `${emojiFor(p.growth_stage)} <@${p.user_id}>`).join('\n')
              : 'Сад пока пуст. Полей своё растение `/garden water`.',
          }),
        ],
      });
    } else if (sub === 'water') {
      const r = water(interaction.guildId!, interaction.user.id);
      await interaction.reply({
        embeds: [
          embeds.success({
            description: r.grew
              ? `Твоё растение выросло! ${r.emoji}`
              : `Растение довольно. ${r.emoji} (поливать раз в 6 часов)`,
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    } else if (sub === 'me') {
      const row = ensurePlant(interaction.guildId!, interaction.user.id);
      await interaction.reply({
        embeds: [
          embeds.info({
            description: `Твоё: ${emojiFor(row.growth_stage)} (стадия ${row.growth_stage})`,
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};

export default command;
