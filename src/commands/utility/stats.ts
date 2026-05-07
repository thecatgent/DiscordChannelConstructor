import { type ChatInputCommandInteraction, MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { topChannels, topUsersByMessages, userStats } from '../../services/AnalyticsService.js';

const command: SlashCommand = {
  category: 'stats',
  data: new SlashCommandBuilder()
    .setName('stats')
    .setDescription('Статистика сервера и пользователей.')
    .addSubcommand((s) => s.setName('server').setDescription('Сводка по серверу'))
    .addSubcommand((s) =>
      s
        .setName('user')
        .setDescription('Статистика пользователя')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь')),
    )
    .addSubcommand((s) =>
      s
        .setName('top')
        .setDescription('Топ')
        .addStringOption((o) =>
          o
            .setName('kind')
            .setDescription('Что считать')
            .addChoices(
              { name: 'messages', value: 'messages' },
              { name: 'channels', value: 'channels' },
            )
            .setRequired(true),
        ),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'server') return server(interaction);
    if (sub === 'user') return user(interaction);
    if (sub === 'top') return top(interaction);
  },
};

async function server(interaction: ChatInputCommandInteraction) {
  const guild = interaction.guild!;
  await interaction.reply({
    embeds: [
      embeds.info({
        title: `📊 ${guild.name}`,
        fields: [
          { name: 'Участников', value: String(guild.memberCount), inline: true },
          { name: 'Каналов', value: String(guild.channels.cache.size), inline: true },
          { name: 'Ролей', value: String(guild.roles.cache.size), inline: true },
        ],
      }),
    ],
  });
}

async function user(interaction: ChatInputCommandInteraction) {
  const target = interaction.options.getUser('user') ?? interaction.user;
  const stats = userStats(interaction.guildId!, target.id);
  await interaction.reply({
    embeds: [
      embeds.info({
        title: `📊 <@${target.id}>`,
        fields: [
          { name: 'Сообщений (30д)', value: String(stats.total), inline: true },
          { name: 'Активных каналов', value: String(stats.channels), inline: true },
        ],
      }),
    ],
  });
}

async function top(interaction: ChatInputCommandInteraction) {
  const kind = interaction.options.getString('kind', true);
  if (kind === 'messages') {
    const rows = topUsersByMessages(interaction.guildId!);
    await interaction.reply({
      embeds: [
        embeds.info({
          title: '📊 Топ по сообщениям (7д)',
          description: rows.length
            ? rows.map((r, i) => `**${i + 1}.** <@${r.user_id}> — ${r.total}`).join('\n')
            : '—',
        }),
      ],
    });
  } else {
    const rows = topChannels(interaction.guildId!);
    await interaction.reply({
      embeds: [
        embeds.info({
          title: '📊 Топ каналов (7д)',
          description: rows.length
            ? rows.map((r, i) => `**${i + 1}.** <#${r.channel_id}> — ${r.total}`).join('\n')
            : '—',
        }),
      ],
    });
  }
}

export default command;
