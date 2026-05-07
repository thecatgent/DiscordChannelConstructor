import {
  ActionRowBuilder,
  type ChatInputCommandInteraction,
  MessageFlags,
  SlashCommandBuilder,
  StringSelectMenuBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { t } from '../../utils/i18n.js';

const CATEGORIES: { id: string; label: string; emoji: string; commands: string[] }[] = [
  {
    id: 'setup',
    label: 'Конструктор',
    emoji: '🛠️',
    commands: ['/setup wizard', '/setup apply', '/preset list', '/preset save', '/backup create'],
  },
  {
    id: 'moderation',
    label: 'Модерация',
    emoji: '👮',
    commands: ['/mod ban', '/mod kick', '/mod warn', '/mod timeout', '/mod purge', '/automod ...'],
  },
  {
    id: 'economy',
    label: 'Экономика',
    emoji: '💰',
    commands: [
      '/eco balance',
      '/eco daily',
      '/eco work',
      '/eco gamble',
      '/eco transfer',
      '/eco leaderboard',
    ],
  },
  {
    id: 'level',
    label: 'Уровни',
    emoji: '📈',
    commands: ['/level rank', '/level leaderboard', '/level rewards', '/level addreward'],
  },
  {
    id: 'guild',
    label: 'Гильдии',
    emoji: '🛡️',
    commands: ['/guild create', '/guild info', '/guild deposit', '/guild upgrade', '/guild list'],
  },
  {
    id: 'fun',
    label: 'Развлечения',
    emoji: '🎲',
    commands: ['/fun 8ball', '/fun roll', '/fun coinflip', '/fun ship', '/giveaway start'],
  },
  {
    id: 'utility',
    label: 'Утилиты',
    emoji: '🛠️',
    commands: ['/util userinfo', '/util serverinfo', '/util poll', '/util remind', '/stats server'],
  },
  {
    id: 'unique',
    label: 'Уникальные фичи',
    emoji: '🌟',
    commands: [
      '/garden view',
      '/quests today',
      '/predict create',
      '/birthday set',
      '/wiki view',
      '/masquerade enable',
      '/constitution propose',
    ],
  },
];

const command: SlashCommand = {
  category: 'help',
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Справка по командам.')
    .addStringOption((o) => o.setName('command').setDescription('Имя команды').setRequired(false)),

  async execute(interaction) {
    const cmd = interaction.options.getString('command');
    if (cmd) return single(interaction, cmd);
    return menu(interaction);
  },
};

async function menu(interaction: ChatInputCommandInteraction) {
  const select = new StringSelectMenuBuilder()
    .setCustomId('help:category')
    .setPlaceholder(t('help.select_category'))
    .addOptions(CATEGORIES.map((c) => ({ label: c.label, value: c.id, emoji: c.emoji })));

  await interaction.reply({
    embeds: [
      embeds.info({
        title: t('help.title'),
        description: CATEGORIES.map((c) => `${c.emoji} **${c.label}**`).join('\n'),
      }),
    ],
    components: [new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select)],
    flags: MessageFlags.Ephemeral,
  });
}

async function single(interaction: ChatInputCommandInteraction, name: string) {
  const lookup = name.replace(/^\//, '').split(/\s+/)[0]!.toLowerCase();
  const client = interaction.client;
  type CmdLike = { data: { name: string; description: string } };
  const collection = (client as unknown as { commands: Map<string, CmdLike> }).commands;
  const cmd = collection.get(lookup);
  if (!cmd) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Команда не найдена.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await interaction.reply({
    embeds: [
      embeds.info({
        title: `/${cmd.data.name}`,
        description: cmd.data.description,
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

export { CATEGORIES };
export default command;
