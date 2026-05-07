import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { getProgress } from '../../services/QuestService.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('quests')
    .setDescription('Ежедневные квесты.')
    .addSubcommand((s) => s.setName('today').setDescription('Текущие квесты дня')),

  async execute(interaction) {
    const items = getProgress(interaction.guildId!, interaction.user.id);
    await interaction.reply({
      embeds: [
        embeds.info({
          title: '🎯 Квесты дня',
          description: items
            .map((i) => {
              const status = i.completed
                ? '✅'
                : `${Math.min(i.progress, i.quest.target)}/${i.quest.target}`;
              const reward = `${i.quest.reward.coins ?? 0}💰 + ${i.quest.reward.xp ?? 0}XP`;
              return `${status} **${i.quest.description}** — ${reward}`;
            })
            .join('\n'),
        }),
      ],
      flags: MessageFlags.Ephemeral,
    });
  },
};

export default command;
