import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { topChannels, userStats } from '../../services/AnalyticsService.js';
import { getOrCreate } from '../../database/repositories/levels.js';
import { getBalance } from '../../database/repositories/economy.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('mirror')
    .setDescription('Зеркальный портрет на основе твоей активности.')
    .addSubcommand((s) => s.setName('me').setDescription('Своё зеркало')),

  async execute(interaction) {
    const stats = userStats(interaction.guildId!, interaction.user.id);
    const lvl = getOrCreate(interaction.guildId!, interaction.user.id);
    const balance = getBalance(interaction.guildId!, interaction.user.id);
    const top = topChannels(interaction.guildId!, 30, 3);

    await interaction.reply({
      embeds: [
        embeds.info({
          title: `🪞 Зеркало <@${interaction.user.id}>`,
          fields: [
            { name: 'Сообщений (30д)', value: String(stats.total), inline: true },
            { name: 'Уровень', value: String(lvl.level), inline: true },
            { name: 'Баланс', value: `${balance} 💰`, inline: true },
            {
              name: 'Любимые каналы сервера',
              value: top.map((t) => `<#${t.channel_id}>`).join(' • ') || '—',
            },
          ],
        }),
      ],
      flags: MessageFlags.Ephemeral,
    });
  },
};

export default command;
