import {
  AttachmentBuilder,
  type ChatInputCommandInteraction,
  EmbedBuilder,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { t } from '../../utils/i18n.js';
import {
  deleteCustomPreset,
  findPreset,
  getBuiltInPreset,
  listBuiltInPresets,
  listCustomPresets,
  parsePresetJson,
  saveCustomPreset,
} from '../../services/PresetManager.js';
import { paginate } from '../../utils/pagination.js';
import { Colors } from '../../utils/colors.js';
import { isAdmin } from '../../utils/permissions.js';
import { snapshotGuild } from '../../services/ServerBuilder.js';
import { logger } from '../../utils/logger.js';

const command: SlashCommand = {
  category: 'preset',
  data: new SlashCommandBuilder()
    .setName('preset')
    .setDescription('Управление пресетами оформления.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => s.setName('list').setDescription('Список пресетов'))
    .addSubcommand((s) =>
      s
        .setName('info')
        .setDescription('Детали пресета')
        .addStringOption((o) =>
          o.setName('name').setDescription('ID пресета').setRequired(true).setAutocomplete(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('save')
        .setDescription('Сохранить текущий сервер как пресет')
        .addStringOption((o) => o.setName('name').setDescription('Имя пресета').setRequired(true))
        .addStringOption((o) =>
          o.setName('description').setDescription('Описание').setRequired(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('export')
        .setDescription('Выгрузить пресет JSON-файлом')
        .addStringOption((o) =>
          o.setName('name').setDescription('ID пресета').setRequired(true).setAutocomplete(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('import')
        .setDescription('Загрузить пресет из аттача')
        .addAttachmentOption((o) =>
          o.setName('file').setDescription('JSON-файл пресета').setRequired(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('delete')
        .setDescription('Удалить кастомный пресет')
        .addStringOption((o) =>
          o.setName('name').setDescription('Имя пресета').setRequired(true).setAutocomplete(true),
        ),
    ),

  async autocomplete(interaction) {
    const focused = interaction.options.getFocused().toLowerCase();
    const builtIn = listBuiltInPresets();
    const custom = interaction.guildId ? listCustomPresets(interaction.guildId) : [];
    const choices = [
      ...builtIn.map((p) => ({ name: p.name, value: p.id })),
      ...custom.map((p) => ({ name: `${p.name} (custom)`, value: p.name })),
    ];
    await interaction.respond(
      choices
        .filter(
          (c) => c.name.toLowerCase().includes(focused) || c.value.toLowerCase().includes(focused),
        )
        .slice(0, 25),
    );
  },

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'list') return list(interaction);
    if (sub === 'info') return info(interaction);
    if (sub === 'save') return save(interaction);
    if (sub === 'export') return doExport(interaction);
    if (sub === 'import') return doImport(interaction);
    if (sub === 'delete') return remove(interaction);
  },
};

async function list(interaction: ChatInputCommandInteraction) {
  const builtIn = listBuiltInPresets();
  const custom = interaction.guildId ? listCustomPresets(interaction.guildId) : [];

  const PAGE = 5;
  const all: { name: string; description: string }[] = [
    ...builtIn.map((p) => ({ name: `${p.name} \`${p.id}\``, description: p.description })),
    ...custom.map((p) => ({ name: `${p.name} \`custom\``, description: 'Кастомный пресет' })),
  ];
  const pages: EmbedBuilder[] = [];
  for (let i = 0; i < all.length; i += PAGE) {
    const slice = all.slice(i, i + PAGE);
    pages.push(
      embeds.info({
        title: t('preset.list_title'),
        fields: slice.map((p) => ({ name: p.name, value: p.description.slice(0, 1024) })),
      }),
    );
  }
  if (pages.length === 0) {
    pages.push(embeds.info({ title: t('preset.list_title'), description: t('errors.not_found') }));
  }
  await paginate(interaction, pages, true);
}

async function info(interaction: ChatInputCommandInteraction) {
  const id = interaction.options.getString('name', true);
  const preset = findPreset(interaction.guildId!, id);
  if (!preset) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('preset.not_found') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const channelsCount = preset.categories.reduce((sum, c) => sum + c.channels.length, 0);
  const color = preset.colorPalette
    ? parseInt(preset.colorPalette.primary.replace('#', ''), 16)
    : Colors.Primary;
  await interaction.reply({
    embeds: [
      embeds.custom(color, {
        title: preset.name,
        description: preset.description,
        thumbnail: preset.icon,
        fields: [
          { name: 'ID', value: `\`${preset.id}\``, inline: true },
          { name: 'Версия', value: preset.version, inline: true },
          { name: 'Ролей', value: String(preset.roles.length), inline: true },
          { name: 'Категорий', value: String(preset.categories.length), inline: true },
          { name: 'Каналов', value: String(channelsCount), inline: true },
          {
            name: 'Reaction Roles',
            value: String(preset.reactionRoles.length),
            inline: true,
          },
          {
            name: 'Правила',
            value: preset.rules.length
              ? preset.rules
                  .map((r) => `• ${r}`)
                  .join('\n')
                  .slice(0, 1024)
              : '—',
          },
        ],
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

async function save(interaction: ChatInputCommandInteraction) {
  if (!isAdmin(interaction.member as never)) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('errors.no_permission') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const name = interaction.options.getString('name', true);
  const description = interaction.options.getString('description', true);

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  try {
    const guild = interaction.guild!;
    await guild.roles.fetch();
    await guild.channels.fetch();

    const slug =
      name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '') || `custom-${Date.now()}`;

    const roles = guild.roles.cache
      .filter((r) => !r.managed && r.id !== guild.id)
      .map((r) => ({
        name: r.name,
        color: `#${r.color.toString(16).padStart(6, '0').toUpperCase()}`,
        hoist: r.hoist,
        mentionable: r.mentionable,
      }));

    const categories = guild.channels.cache
      .filter((c) => c.type === 4)
      .map((cat) => ({
        name: cat.name,
        channels: guild.channels.cache
          .filter((c) => c.parentId === cat.id)
          .map((c) => ({
            name: c.name,
            type: c.isVoiceBased() ? 'voice' : c.isThreadOnly() ? 'forum' : 'text',
          })),
      }));

    const preset = parsePresetJson(
      JSON.stringify({
        id: slug,
        name,
        description,
        version: '1.0.0',
        roles,
        categories,
      }),
    );
    saveCustomPreset(interaction.guildId!, interaction.user.id, preset);
    await interaction.editReply({
      embeds: [embeds.success({ description: t('preset.saved', { name: preset.name }) })],
    });
  } catch (err) {
    logger.error({ err }, 'preset save failed');
    await interaction.editReply({
      embeds: [embeds.error({ description: t('common.unknown_error') })],
    });
  }
}

async function doExport(interaction: ChatInputCommandInteraction) {
  const id = interaction.options.getString('name', true);
  const preset = findPreset(interaction.guildId!, id);
  if (!preset) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('preset.not_found') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const buffer = Buffer.from(JSON.stringify(preset, null, 2), 'utf8');
  const file = new AttachmentBuilder(buffer, { name: `${preset.id}.json` });
  await interaction.reply({
    embeds: [embeds.success({ description: t('preset.exported', { name: preset.name }) })],
    files: [file],
    flags: MessageFlags.Ephemeral,
  });
}

async function doImport(interaction: ChatInputCommandInteraction) {
  if (!isAdmin(interaction.member as never)) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('errors.no_permission') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const att = interaction.options.getAttachment('file', true);
  if (!att.name?.endsWith('.json') || (att.size ?? 0) > 256 * 1024) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Ожидается .json до 256KB' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  try {
    const res = await fetch(att.url);
    const body = await res.text();
    const preset = parsePresetJson(body);
    saveCustomPreset(interaction.guildId!, interaction.user.id, preset);
    await interaction.editReply({
      embeds: [embeds.success({ description: t('preset.imported', { name: preset.name }) })],
    });
  } catch (err) {
    logger.warn({ err }, 'preset import failed');
    await interaction.editReply({
      embeds: [embeds.error({ description: t('preset.invalid_json') })],
    });
  }
}

async function remove(interaction: ChatInputCommandInteraction) {
  if (!isAdmin(interaction.member as never)) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('errors.no_permission') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const name = interaction.options.getString('name', true);
  if (getBuiltInPreset(name)) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Нельзя удалить встроенный пресет.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const ok = deleteCustomPreset(interaction.guildId!, name);
  await interaction.reply({
    embeds: [
      ok
        ? embeds.success({ description: t('preset.deleted', { name }) })
        : embeds.error({ description: t('preset.not_found') }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

export default command;
