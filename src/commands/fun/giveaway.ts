import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { parseDuration } from '../../utils/time.js';
import { attachMessage, createGiveaway, listActive } from '../../services/GiveawayService.js';

const command: SlashCommand = {
  category: 'giveaway',
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Розыгрыши.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand((s) =>
      s
        .setName('start')
        .setDescription('Запустить')
        .addStringOption((o) => o.setName('prize').setDescription('Приз').setRequired(true))
        .addStringOption((o) =>
          o.setName('duration').setDescription('Длительность (1h, 2d)').setRequired(true),
        )
        .addIntegerOption((o) => o.setName('winners').setDescription('Количество').setMinValue(1)),
    )
    .addSubcommand((s) => s.setName('list').setDescription('Активные розыгрыши')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'start') return start(interaction);
    if (sub === 'list') return list(interaction);
  },
};

async function start(interaction: ChatInputCommandInteraction) {
  const prize = interaction.options.getString('prize', true);
  const dur = parseDuration(interaction.options.getString('duration', true));
  const winners = interaction.options.getInteger('winners') ?? 1;
  if (!dur || dur < 60_000) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Длительность не меньше 1 минуты.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const endsAt = Date.now() + dur;
  const id = createGiveaway({
    guildId: interaction.guildId!,
    channelId: interaction.channelId,
    prize,
    winners,
    endsAt,
    hostId: interaction.user.id,
  });

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`giveaway:enter:${id}`)
      .setLabel('🎉 Участвовать')
      .setStyle(ButtonStyle.Success),
  );

  const reply = await interaction.reply({
    embeds: [
      embeds.success({
        title: '🎉 Розыгрыш',
        description: `Приз: **${prize}**\nПобедителей: ${winners}\nЗакончится <t:${Math.floor(endsAt / 1000)}:R>`,
      }),
    ],
    components: [row],
    fetchReply: true,
  });
  attachMessage(id, reply.id);
}

async function list(interaction: ChatInputCommandInteraction) {
  const items = listActive(interaction.guildId!);
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '🎉 Активные розыгрыши',
        description: items.length
          ? items
              .map(
                (g) =>
                  `\`${g.id}\` ${g.prize} — <#${g.channel_id}> — <t:${Math.floor(g.ends_at / 1000)}:R>`,
              )
              .join('\n')
          : '—',
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

export default command;
