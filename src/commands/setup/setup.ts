import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import {
  findPreset,
  getBuiltInPreset,
  listBuiltInPresets,
  listCustomPresets,
} from '../../services/PresetManager.js';
import { applyPreset } from '../../services/ServerBuilder.js';
import { setAppliedPreset, getGuildConfig } from '../../database/repositories/guildConfig.js';
import { isAdmin } from '../../utils/permissions.js';
import { t } from '../../utils/i18n.js';
import { unixSeconds } from '../../utils/time.js';
import { logger } from '../../utils/logger.js';

const command: SlashCommand = {
  category: 'setup',
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Конструктор сервера: пресеты, мастер настройки, превью.')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) => s.setName('wizard').setDescription('Интерактивный мастер настройки'))
    .addSubcommand((s) =>
      s
        .setName('apply')
        .setDescription('Применить пресет к серверу')
        .addStringOption((o) =>
          o.setName('preset').setDescription('ID пресета').setRequired(true).setAutocomplete(true),
        )
        .addBooleanOption((o) =>
          o.setName('wipe').setDescription('Очистить роли и каналы перед применением'),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('preview')
        .setDescription('Посмотреть, что будет создано')
        .addStringOption((o) =>
          o.setName('preset').setDescription('ID пресета').setRequired(true).setAutocomplete(true),
        ),
    )
    .addSubcommand((s) => s.setName('status').setDescription('Активный пресет на сервере'))
    .addSubcommand((s) => s.setName('undo').setDescription('Откатить последнее применение пресета'))
    .addSubcommand((s) =>
      s.setName('customize').setDescription('Открыть модалку для тонкой настройки'),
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
    if (!interaction.inGuild() || !interaction.guild) {
      await interaction.reply({
        embeds: [embeds.error({ description: t('errors.guild_only') })],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    if (!isAdmin(interaction.member as never)) {
      await interaction.reply({
        embeds: [embeds.error({ description: t('errors.no_permission') })],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const sub = interaction.options.getSubcommand();

    if (sub === 'wizard') return wizard(interaction);
    if (sub === 'apply') return apply(interaction);
    if (sub === 'preview') return preview(interaction);
    if (sub === 'status') return status(interaction);
    if (sub === 'undo') return undo(interaction);
    if (sub === 'customize') return customize(interaction);
  },
};

async function wizard(interaction: ChatInputCommandInteraction) {
  const presets = listBuiltInPresets();
  const select = new StringSelectMenuBuilder()
    .setCustomId('setup:wizard:preset')
    .setPlaceholder(t('setup.wizard_pick_preset'))
    .addOptions(
      presets.slice(0, 25).map((p) => ({
        label: p.name.slice(0, 100),
        value: p.id,
        description: p.description.slice(0, 100),
      })),
    );

  await interaction.reply({
    embeds: [
      embeds.info({
        title: t('setup.wizard_title'),
        description: t('setup.wizard_pick_preset'),
      }),
    ],
    components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select)],
    flags: MessageFlags.Ephemeral,
  });
}

async function apply(interaction: ChatInputCommandInteraction) {
  const id = interaction.options.getString('preset', true);
  const wipe = interaction.options.getBoolean('wipe') ?? false;
  const preset = findPreset(interaction.guildId!, id);
  if (!preset) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('preset.not_found') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.reply({
    embeds: [embeds.loading({ description: t('setup.applying', { name: preset.name }) })],
  });

  try {
    const result = await applyPreset(interaction.guild!, preset, { wipe });
    setAppliedPreset(interaction.guildId!, preset.id, interaction.user.id);
    await interaction.editReply({
      embeds: [
        embeds.success({
          title: t('common.success'),
          description: t('setup.applied', {
            name: preset.name,
            roles: result.rolesCreated,
            channels: result.channelsCreated,
          }),
          fields: result.errors.length
            ? [
                {
                  name: 'Предупреждения',
                  value: result.errors.slice(0, 10).join('\n').slice(0, 1024),
                },
              ]
            : undefined,
        }),
      ],
    });
  } catch (err) {
    logger.error({ err }, 'apply preset failed');
    await interaction.editReply({
      embeds: [embeds.error({ description: t('common.unknown_error') })],
    });
  }
}

async function preview(interaction: ChatInputCommandInteraction) {
  const id = interaction.options.getString('preset', true);
  const preset = findPreset(interaction.guildId!, id);
  if (!preset) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('preset.not_found') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const channelsCount = preset.categories.reduce((sum, c) => sum + c.channels.length, 0);
  const fields = preset.categories.slice(0, 10).map((c) => ({
    name: c.name,
    value:
      c.channels
        .map((ch) => `\`${ch.type}\` ${ch.name}${ch.tempVoice ? ' 🔁' : ''}`)
        .join('\n')
        .slice(0, 1024) || '—',
    inline: false,
  }));

  await interaction.reply({
    embeds: [
      embeds.info({
        title: `${t('setup.preview_title')}: ${preset.name}`,
        description: preset.description,
        fields: [
          { name: 'Роли', value: String(preset.roles.length), inline: true },
          { name: 'Каналы', value: String(channelsCount), inline: true },
          { name: 'Категории', value: String(preset.categories.length), inline: true },
          ...fields,
        ],
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

async function status(interaction: ChatInputCommandInteraction) {
  const cfg = getGuildConfig(interaction.guildId!);
  if (!cfg?.applied_preset) {
    await interaction.reply({
      embeds: [embeds.info({ description: t('setup.no_preset_applied') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const preset = getBuiltInPreset(cfg.applied_preset);
  await interaction.reply({
    embeds: [
      embeds.info({
        description: t('setup.current_status', {
          name: preset?.name ?? cfg.applied_preset,
          ts: unixSeconds(cfg.applied_at ?? 0),
          user: cfg.applied_by ?? '0',
        }),
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

async function undo(interaction: ChatInputCommandInteraction) {
  await interaction.reply({
    embeds: [
      embeds.warning({
        title: 'Откат пресета',
        description:
          'Откат напрямую к структуре до применения возможен только через `/backup restore <id>`. Бот автоматически создаёт snapshot перед wipe-применением — найди его в `/backup list`.',
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

async function customize(interaction: ChatInputCommandInteraction) {
  await interaction.reply({
    embeds: [
      embeds.info({
        description:
          'Кастомизация: используй `/preset save` и затем редактируй JSON (`/preset export`). Импорт обратно — `/preset import`.',
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

export default command;
