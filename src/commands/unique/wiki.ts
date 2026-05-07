import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { db } from '../../database/db.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('wiki')
    .setDescription('Серверная вики.')
    .addSubcommand((s) =>
      s
        .setName('create')
        .setDescription('Создать статью')
        .addStringOption((o) => o.setName('title').setDescription('Название').setRequired(true))
        .addStringOption((o) =>
          o.setName('content').setDescription('Содержимое (markdown)').setRequired(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('view')
        .setDescription('Показать статью')
        .addStringOption((o) => o.setName('title').setDescription('Название').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('edit')
        .setDescription('Редактировать статью')
        .addStringOption((o) => o.setName('title').setDescription('Название').setRequired(true))
        .addStringOption((o) =>
          o.setName('content').setDescription('Новое содержимое').setRequired(true),
        ),
    )
    .addSubcommand((s) => s.setName('list').setDescription('Все статьи'))
    .addSubcommand((s) =>
      s
        .setName('search')
        .setDescription('Поиск')
        .addStringOption((o) => o.setName('q').setDescription('Запрос').setRequired(true)),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guildId!;
    if (sub === 'create' || sub === 'edit') {
      const title = interaction.options.getString('title', true);
      const content = interaction.options.getString('content', true);
      db.prepare(
        `INSERT INTO wiki_articles (guild_id, title, content, author_id, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(guild_id, title) DO UPDATE SET content = excluded.content, updated_at = excluded.updated_at`,
      ).run(guildId, title, content, interaction.user.id, Date.now());
      await interaction.reply({
        embeds: [embeds.success({ description: `📜 Статья **${title}** сохранена.` })],
        flags: MessageFlags.Ephemeral,
      });
    } else if (sub === 'view') {
      const title = interaction.options.getString('title', true);
      const row = db
        .prepare<
          [string, string],
          { content: string; author_id: string; updated_at: number }
        >('SELECT content, author_id, updated_at FROM wiki_articles WHERE guild_id = ? AND title = ?')
        .get(guildId, title);
      if (!row) {
        await interaction.reply({
          embeds: [embeds.error({ description: 'Статья не найдена.' })],
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      await interaction.reply({
        embeds: [
          embeds.info({
            title: `📜 ${title}`,
            description: row.content.slice(0, 4000),
            footer: `Автор: ${row.author_id} | Обновлено: ${new Date(row.updated_at).toISOString().slice(0, 10)}`,
          }),
        ],
      });
    } else if (sub === 'list') {
      const all = db
        .prepare<
          [string],
          { title: string }
        >('SELECT title FROM wiki_articles WHERE guild_id = ? ORDER BY title')
        .all(guildId);
      await interaction.reply({
        embeds: [
          embeds.info({
            title: '📜 Wiki',
            description: all.length ? all.map((a) => `• ${a.title}`).join('\n') : '—',
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    } else if (sub === 'search') {
      const q = `%${interaction.options.getString('q', true)}%`;
      const matches = db
        .prepare<
          [string, string, string],
          { title: string }
        >('SELECT title FROM wiki_articles WHERE guild_id = ? AND (title LIKE ? OR content LIKE ?) LIMIT 20')
        .all(guildId, q, q);
      await interaction.reply({
        embeds: [
          embeds.info({
            title: '🔎 Результаты',
            description: matches.length ? matches.map((m) => `• ${m.title}`).join('\n') : '—',
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};

export default command;
