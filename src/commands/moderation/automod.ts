import {
  type ChatInputCommandInteraction,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { getBlockedWords, setAutomodFlag, setBlockedWords } from '../../services/AutomodService.js';

const command: SlashCommand = {
  category: 'automod',
  data: new SlashCommandBuilder()
    .setName('automod')
    .setDescription('Автомодерация.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('antispam')
        .setDescription('Антиспам')
        .addBooleanOption((o) => o.setName('enabled').setDescription('Включить').setRequired(true))
        .addIntegerOption((o) =>
          o.setName('threshold').setDescription('Сообщений за 5с').setMinValue(2),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('antiinvite')
        .setDescription('Удалять инвайты')
        .addBooleanOption((o) => o.setName('enabled').setDescription('Включить').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('antilink')
        .setDescription('Удалять ссылки')
        .addBooleanOption((o) => o.setName('enabled').setDescription('Включить').setRequired(true)),
    )
    .addSubcommandGroup((g) =>
      g
        .setName('blockword')
        .setDescription('Чёрный список слов')
        .addSubcommand((s) =>
          s
            .setName('add')
            .setDescription('Добавить слово')
            .addStringOption((o) => o.setName('word').setDescription('Слово').setRequired(true)),
        )
        .addSubcommand((s) =>
          s
            .setName('remove')
            .setDescription('Убрать слово')
            .addStringOption((o) => o.setName('word').setDescription('Слово').setRequired(true)),
        )
        .addSubcommand((s) => s.setName('list').setDescription('Показать список')),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const group = interaction.options.getSubcommandGroup(false);

    if (group === 'blockword') return blockword(interaction, sub);

    if (sub === 'antispam') {
      const enabled = interaction.options.getBoolean('enabled', true);
      const threshold = interaction.options.getInteger('threshold') ?? 5;
      setAutomodFlag(interaction.guildId!, 'anti_spam_enabled', enabled ? 1 : 0);
      setAutomodFlag(interaction.guildId!, 'anti_spam_threshold', threshold);
      await reply(interaction, `Антиспам: ${enabled ? 'on' : 'off'} (≤${threshold}/5с)`);
      return;
    }
    if (sub === 'antiinvite') {
      setAutomodFlag(
        interaction.guildId!,
        'anti_invite',
        interaction.options.getBoolean('enabled', true) ? 1 : 0,
      );
      await reply(interaction, 'Anti-invite обновлён.');
      return;
    }
    if (sub === 'antilink') {
      setAutomodFlag(
        interaction.guildId!,
        'anti_link',
        interaction.options.getBoolean('enabled', true) ? 1 : 0,
      );
      await reply(interaction, 'Anti-link обновлён.');
    }
  },
};

async function blockword(interaction: ChatInputCommandInteraction, sub: string) {
  const words = getBlockedWords(interaction.guildId!);
  if (sub === 'add') {
    const word = interaction.options.getString('word', true).toLowerCase();
    if (!words.includes(word)) words.push(word);
    setBlockedWords(interaction.guildId!, words);
    await reply(interaction, `Добавлено: \`${word}\``);
  } else if (sub === 'remove') {
    const word = interaction.options.getString('word', true).toLowerCase();
    const next = words.filter((w) => w !== word);
    setBlockedWords(interaction.guildId!, next);
    await reply(interaction, `Удалено: \`${word}\``);
  } else if (sub === 'list') {
    await interaction.reply({
      embeds: [
        embeds.info({
          title: 'Заблокированные слова',
          description: words.length ? words.map((w) => `• \`${w}\``).join('\n') : '—',
        }),
      ],
      flags: MessageFlags.Ephemeral,
    });
  }
}

async function reply(interaction: ChatInputCommandInteraction, description: string) {
  await interaction.reply({
    embeds: [embeds.success({ description })],
    flags: MessageFlags.Ephemeral,
  });
}

export default command;
