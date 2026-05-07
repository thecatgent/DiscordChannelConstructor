import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { listBirthdays, removeBirthday, setBirthday } from '../../services/BirthdayService.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('birthday')
    .setDescription('Дни рождения.')
    .addSubcommand((s) =>
      s
        .setName('set')
        .setDescription('Установить ДР (YYYY-MM-DD)')
        .addStringOption((o) => o.setName('date').setDescription('YYYY-MM-DD').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('remove').setDescription('Убрать свой ДР'))
    .addSubcommand((s) => s.setName('list').setDescription('Все ДР сервера')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'set') {
      const date = interaction.options.getString('date', true);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        await interaction.reply({
          embeds: [embeds.error({ description: 'Формат: YYYY-MM-DD.' })],
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      setBirthday(interaction.guildId!, interaction.user.id, date);
      await interaction.reply({
        embeds: [embeds.success({ description: `🎂 ДР сохранён: ${date}` })],
        flags: MessageFlags.Ephemeral,
      });
    } else if (sub === 'remove') {
      removeBirthday(interaction.guildId!, interaction.user.id);
      await interaction.reply({
        embeds: [embeds.success({ description: 'ДР удалён.' })],
        flags: MessageFlags.Ephemeral,
      });
    } else if (sub === 'list') {
      const all = listBirthdays(interaction.guildId!);
      await interaction.reply({
        embeds: [
          embeds.info({
            title: '🎂 ДР',
            description: all.length
              ? all.map((b) => `<@${b.user_id}> — ${b.date}`).join('\n')
              : '—',
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};

export default command;
