import { MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { db } from '../../database/db.js';
import { parseDuration } from '../../utils/time.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('constitution')
    .setDescription('Конституция сервера.')
    .addSubcommand((s) =>
      s
        .setName('propose')
        .setDescription('Предложить пункт')
        .addStringOption((o) => o.setName('text').setDescription('Текст пункта').setRequired(true))
        .addStringOption((o) =>
          o.setName('duration').setDescription('Срок голосования (по умолчанию 24h)'),
        ),
    )
    .addSubcommand((s) => s.setName('view').setDescription('Все ратифицированные пункты'))
    .addSubcommand((s) => s.setName('proposals').setDescription('Открытые предложения')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guildId = interaction.guildId!;
    if (sub === 'propose') {
      const text = interaction.options.getString('text', true);
      const dur = parseDuration(interaction.options.getString('duration') ?? '24h') ?? 86_400_000;
      const r = db
        .prepare(
          `INSERT INTO constitution_proposals (guild_id, proposal, author_id, ends_at)
           VALUES (?, ?, ?, ?)`,
        )
        .run(guildId, text, interaction.user.id, Date.now() + dur);
      await interaction.reply({
        embeds: [
          embeds.info({
            title: `🏛️ Предложение #${r.lastInsertRowid}`,
            description: `${text}\n\nГолосуйте через \`/constitution proposals\` (кнопки появятся после implement-фазы).`,
          }),
        ],
      });
    } else if (sub === 'view') {
      const rules = db
        .prepare<
          [string],
          { id: number; text: string }
        >('SELECT id, text FROM constitution_rules WHERE guild_id = ? ORDER BY id')
        .all(guildId);
      await interaction.reply({
        embeds: [
          embeds.info({
            title: '🏛️ Конституция',
            description: rules.length
              ? rules.map((r) => `**${r.id}.** ${r.text}`).join('\n')
              : 'Пока ничего не ратифицировано.',
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    } else if (sub === 'proposals') {
      const props = db
        .prepare<
          [string],
          { id: number; proposal: string; ends_at: number }
        >('SELECT id, proposal, ends_at FROM constitution_proposals WHERE guild_id = ? AND resolved = 0 ORDER BY ends_at')
        .all(guildId);
      await interaction.reply({
        embeds: [
          embeds.info({
            title: '🏛️ Предложения',
            description: props.length
              ? props
                  .map((p) => `**#${p.id}** ${p.proposal} — <t:${Math.floor(p.ends_at / 1000)}:R>`)
                  .join('\n')
              : '—',
          }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};

export default command;
