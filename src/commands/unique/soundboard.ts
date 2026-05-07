import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { db } from '../../database/db.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('soundboard')
    .setDescription('Soundboard.')
    .addSubcommand((s) =>
      s
        .setName('upload')
        .setDescription('Зарегистрировать сэмпл по URL')
        .addStringOption((o) => o.setName('name').setDescription('Имя').setRequired(true))
        .addStringOption((o) => o.setName('url').setDescription('URL .mp3/.ogg').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('list').setDescription('Список сэмплов'))
    .addSubcommand((s) =>
      s
        .setName('remove')
        .setDescription('Удалить сэмпл')
        .addStringOption((o) => o.setName('name').setDescription('Имя').setRequired(true)),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guildId!;
    if (sub === 'upload') {
      const name = interaction.options.getString('name', true);
      const url = interaction.options.getString('url', true);
      db.prepare(
        'INSERT OR REPLACE INTO sound_clips (guild_id, name, url, uploader_id) VALUES (?, ?, ?, ?)',
      ).run(guildId, name, url, interaction.user.id);
      await interaction.reply({
        embeds: [embeds.success({ description: `🎵 Сэмпл **${name}** добавлен.` })],
        flags: MessageFlags.Ephemeral,
      });
    } else if (sub === 'list') {
      const all = db
        .prepare<
          [string],
          { name: string; url: string }
        >('SELECT name, url FROM sound_clips WHERE guild_id = ? ORDER BY name')
        .all(guildId);
      await interaction.reply({
        embeds: [
          embeds.info({
            title: '🎵 Soundboard',
            description: all.length ? all.map((c) => `• **${c.name}** — ${c.url}`).join('\n') : '—',
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    } else if (sub === 'remove') {
      const name = interaction.options.getString('name', true);
      db.prepare('DELETE FROM sound_clips WHERE guild_id = ? AND name = ?').run(guildId, name);
      await interaction.reply({
        embeds: [embeds.success({ description: 'Удалено.' })],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};

export default command;
