import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { db } from '../../database/db.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('federation')
    .setDescription('Cross-server федерация.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('create')
        .setDescription('Создать федерацию (от текущего сервера)')
        .addStringOption((o) => o.setName('name').setDescription('Имя').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('link')
        .setDescription('Зарегистрировать webhook канала в федерации')
        .addStringOption((o) => o.setName('name').setDescription('Имя федерации').setRequired(true))
        .addStringOption((o) =>
          o.setName('webhook').setDescription('URL webhook канала').setRequired(true),
        ),
    )
    .addSubcommand((s) => s.setName('list').setDescription('Все федерации')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'create') {
      const name = interaction.options.getString('name', true);
      const r = db
        .prepare('INSERT OR IGNORE INTO federations (name, owner_guild_id) VALUES (?, ?)')
        .run(name, interaction.guildId!);
      await interaction.reply({
        embeds: [
          r.changes
            ? embeds.success({ description: `Федерация **${name}** создана.` })
            : embeds.error({ description: 'Имя занято.' }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    } else if (sub === 'link') {
      const name = interaction.options.getString('name', true);
      const webhook = interaction.options.getString('webhook', true);
      const fed = db
        .prepare<[string], { id: number }>('SELECT id FROM federations WHERE name = ?')
        .get(name);
      if (!fed) {
        await interaction.reply({
          embeds: [embeds.error({ description: 'Федерация не найдена.' })],
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      db.prepare(
        'INSERT OR REPLACE INTO federation_channels (federation_id, guild_id, channel_id, webhook_url) VALUES (?, ?, ?, ?)',
      ).run(fed.id, interaction.guildId!, interaction.channelId, webhook);
      await interaction.reply({
        embeds: [embeds.success({ description: 'Канал подключён к федерации.' })],
        flags: MessageFlags.Ephemeral,
      });
    } else if (sub === 'list') {
      const rows = db
        .prepare<[], { id: number; name: string }>('SELECT id, name FROM federations')
        .all();
      await interaction.reply({
        embeds: [
          embeds.info({
            title: '🌐 Федерации',
            description: rows.length ? rows.map((r) => `• ${r.name}`).join('\n') : '—',
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};

export default command;
