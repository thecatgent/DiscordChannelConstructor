import {
  type ChatInputCommandInteraction,
  ChannelType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import {
  ensureGuildConfig,
  setGuildLanguage,
  setLogsChannel,
  setWelcomeChannel,
  setWelcomeEnabled,
  setWelcomeMessage,
} from '../../database/repositories/guildConfig.js';

const command: SlashCommand = {
  category: 'admin',
  data: new SlashCommandBuilder()
    .setName('config')
    .setDescription('Конфигурация бота на сервере.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('language')
        .setDescription('Сменить язык')
        .addStringOption((o) =>
          o
            .setName('lang')
            .setDescription('ru / en')
            .addChoices({ name: 'Русский', value: 'ru' }, { name: 'English', value: 'en' })
            .setRequired(true),
        ),
    )
    .addSubcommandGroup((g) =>
      g
        .setName('welcome')
        .setDescription('Приветствие')
        .addSubcommand((s) =>
          s
            .setName('channel')
            .setDescription('Канал приветствия')
            .addChannelOption((o) =>
              o
                .setName('channel')
                .setDescription('Канал')
                .addChannelTypes(ChannelType.GuildText)
                .setRequired(true),
            ),
        )
        .addSubcommand((s) =>
          s
            .setName('message')
            .setDescription('Текст приветствия (поддержка {user}, {server}, {memberCount})')
            .addStringOption((o) => o.setName('text').setDescription('Текст').setRequired(true)),
        )
        .addSubcommand((s) =>
          s
            .setName('toggle')
            .setDescription('Включить/выключить')
            .addBooleanOption((o) =>
              o.setName('enabled').setDescription('On/off').setRequired(true),
            ),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('logs')
        .setDescription('Канал для логов модерации')
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('Канал')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true),
        ),
    )
    .addSubcommand((s) => s.setName('view').setDescription('Текущие настройки')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const group = interaction.options.getSubcommandGroup(false);

    if (group === 'welcome') return welcome(interaction, sub);
    if (sub === 'language') return language(interaction);
    if (sub === 'logs') return logs(interaction);
    if (sub === 'view') return view(interaction);
  },
};

async function language(interaction: ChatInputCommandInteraction) {
  const lang = interaction.options.getString('lang', true) as 'ru' | 'en';
  setGuildLanguage(interaction.guildId!, lang);
  await interaction.reply({
    embeds: [embeds.success({ description: `Язык: **${lang}**` })],
    flags: MessageFlags.Ephemeral,
  });
}

async function welcome(interaction: ChatInputCommandInteraction, sub: string) {
  if (sub === 'channel') {
    const channel = interaction.options.getChannel('channel', true);
    setWelcomeChannel(interaction.guildId!, channel.id);
    await interaction.reply({
      embeds: [embeds.success({ description: `Welcome → <#${channel.id}>` })],
      flags: MessageFlags.Ephemeral,
    });
  } else if (sub === 'message') {
    setWelcomeMessage(interaction.guildId!, interaction.options.getString('text', true));
    await interaction.reply({
      embeds: [embeds.success({ description: 'Сообщение обновлено.' })],
      flags: MessageFlags.Ephemeral,
    });
  } else if (sub === 'toggle') {
    setWelcomeEnabled(interaction.guildId!, interaction.options.getBoolean('enabled', true));
    await interaction.reply({
      embeds: [embeds.success({ description: 'Welcome обновлён.' })],
      flags: MessageFlags.Ephemeral,
    });
  }
}

async function logs(interaction: ChatInputCommandInteraction) {
  const channel = interaction.options.getChannel('channel', true);
  setLogsChannel(interaction.guildId!, channel.id);
  await interaction.reply({
    embeds: [embeds.success({ description: `Logs → <#${channel.id}>` })],
    flags: MessageFlags.Ephemeral,
  });
}

async function view(interaction: ChatInputCommandInteraction) {
  const cfg = ensureGuildConfig(interaction.guildId!);
  await interaction.reply({
    embeds: [
      embeds.info({
        title: 'Настройки сервера',
        fields: [
          { name: 'Язык', value: cfg.language, inline: true },
          {
            name: 'Welcome',
            value: cfg.welcome_enabled
              ? cfg.welcome_channel_id
                ? `<#${cfg.welcome_channel_id}>`
                : 'on (без канала)'
              : 'off',
            inline: true,
          },
          {
            name: 'Logs',
            value: cfg.logs_channel_id ? `<#${cfg.logs_channel_id}>` : '—',
            inline: true,
          },
          {
            name: 'Autorole',
            value: cfg.autorole_id ? `<@&${cfg.autorole_id}>` : '—',
            inline: true,
          },
          {
            name: 'Применённый пресет',
            value: cfg.applied_preset ?? '—',
            inline: true,
          },
        ],
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

export default command;
