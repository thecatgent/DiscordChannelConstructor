import {
  type ChatInputCommandInteraction,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { t } from '../../utils/i18n.js';
import {
  createBackup,
  deleteBackup,
  getById,
  listBackups,
  parseSnapshot,
} from '../../services/BackupService.js';
import { isAdmin } from '../../utils/permissions.js';
import { unixSeconds } from '../../utils/time.js';

const command: SlashCommand = {
  category: 'backup',
  data: new SlashCommandBuilder()
    .setName('backup')
    .setDescription('Снапшоты структуры сервера.')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) =>
      s
        .setName('create')
        .setDescription('Сохранить snapshot')
        .addStringOption((o) => o.setName('name').setDescription('Имя бэкапа')),
    )
    .addSubcommand((s) => s.setName('list').setDescription('Список бэкапов'))
    .addSubcommand((s) =>
      s
        .setName('restore')
        .setDescription('Просмотр snapshot для ручного восстановления')
        .addIntegerOption((o) => o.setName('id').setDescription('ID').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('delete')
        .setDescription('Удалить бэкап')
        .addIntegerOption((o) => o.setName('id').setDescription('ID').setRequired(true)),
    ),

  async execute(interaction) {
    if (!isAdmin(interaction.member as never)) {
      await interaction.reply({
        embeds: [embeds.error({ description: t('errors.no_permission') })],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    const sub = interaction.options.getSubcommand();
    if (sub === 'create') return create(interaction);
    if (sub === 'list') return list(interaction);
    if (sub === 'restore') return restore(interaction);
    if (sub === 'delete') return remove(interaction);
  },
};

async function create(interaction: ChatInputCommandInteraction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const name = interaction.options.getString('name') ?? undefined;
  const row = await createBackup(interaction.guild!, name);
  await interaction.editReply({
    embeds: [
      embeds.success({
        title: 'Snapshot сохранён',
        description: `**${row.name}**\nID: \`${row.id}\``,
      }),
    ],
  });
}

async function list(interaction: ChatInputCommandInteraction) {
  const items = listBackups(interaction.guildId!);
  if (!items.length) {
    await interaction.reply({
      embeds: [embeds.info({ description: t('errors.not_found') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await interaction.reply({
    embeds: [
      embeds.info({
        title: 'Бэкапы',
        description: items
          .slice(0, 25)
          .map((b) => `\`${b.id}\` **${b.name}** — <t:${unixSeconds(b.created_at)}:R>`)
          .join('\n'),
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

async function restore(interaction: ChatInputCommandInteraction) {
  const id = interaction.options.getInteger('id', true);
  const row = getById(id);
  if (!row || row.guild_id !== interaction.guildId) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('errors.not_found') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const snap = parseSnapshot(row);
  await interaction.reply({
    embeds: [
      embeds.warning({
        title: `Snapshot #${row.id} — ${row.name}`,
        description:
          'Discord не позволяет «откатить» канал/роль на месте — мы можем только отображать состав. Сохрани этот snapshot и пересобери вручную или через кастомный пресет.',
        fields: [
          { name: 'Каналов', value: String(snap.channels.length), inline: true },
          { name: 'Ролей', value: String(snap.roles.length), inline: true },
          { name: 'Сделан', value: `<t:${unixSeconds(snap.capturedAt)}:R>`, inline: true },
        ],
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

async function remove(interaction: ChatInputCommandInteraction) {
  const id = interaction.options.getInteger('id', true);
  const ok = deleteBackup(interaction.guildId!, id);
  await interaction.reply({
    embeds: [
      ok
        ? embeds.success({ description: 'Бэкап удалён.' })
        : embeds.error({ description: t('errors.not_found') }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

export default command;
