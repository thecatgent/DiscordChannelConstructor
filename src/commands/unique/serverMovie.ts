import { SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { topChannels, topUsersByMessages } from '../../services/AnalyticsService.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('movie')
    .setDescription('Месячный отчёт-фильм о сервере.')
    .addSubcommand((s) => s.setName('month').setDescription('Сводка за 30 дней')),

  async execute(interaction) {
    const guildId = interaction.guildId!;
    const users = topUsersByMessages(guildId, 30, 5);
    const channels = topChannels(guildId, 30, 5);

    await interaction.reply({
      embeds: [
        embeds.info({
          title: '🎬 Сервер-фильм за 30 дней',
          description: `Главные герои и события месяца на сервере **${interaction.guild?.name}**.`,
          fields: [
            {
              name: '🎤 Самые громкие голоса',
              value: users.length
                ? users.map((u, i) => `${i + 1}. <@${u.user_id}> — ${u.total} реплик`).join('\n')
                : '—',
            },
            {
              name: '📺 Главные локации',
              value: channels.length
                ? channels.map((c, i) => `${i + 1}. <#${c.channel_id}> — ${c.total}`).join('\n')
                : '—',
            },
          ],
        }),
      ],
    });
  },
};

export default command;
