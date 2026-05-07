import {
  type ChatInputCommandInteraction,
  ChannelType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds as embedFactory } from '../../utils/embeds.js';
import { hexToInt, isValidHex } from '../../utils/colors.js';

const command: SlashCommand = {
  category: 'embed',
  data: new SlashCommandBuilder()
    .setName('embed')
    .setDescription('Конструктор Embed-сообщений.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addSubcommand((s) =>
      s
        .setName('send')
        .setDescription('Отправить кастомный embed')
        .addStringOption((o) => o.setName('title').setDescription('Заголовок'))
        .addStringOption((o) =>
          o.setName('description').setDescription('Описание (\\n для перевода строки)'),
        )
        .addStringOption((o) => o.setName('color').setDescription('#RRGGBB'))
        .addStringOption((o) => o.setName('image').setDescription('URL картинки'))
        .addChannelOption((o) =>
          o
            .setName('channel')
            .setDescription('Канал назначения')
            .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
        ),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'send') return send(interaction);
  },
};

async function send(interaction: ChatInputCommandInteraction) {
  const title = interaction.options.getString('title') ?? undefined;
  const description = (interaction.options.getString('description') ?? undefined)?.replace(
    /\\n/g,
    '\n',
  );
  const color = interaction.options.getString('color');
  const image = interaction.options.getString('image') ?? undefined;
  const channel = interaction.options.getChannel('channel') ?? interaction.channel;

  if (!title && !description) {
    await interaction.reply({
      embeds: [embedFactory.error({ description: 'Нужен title или description.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const colorInt = color && isValidHex(color) ? hexToInt(color) : undefined;
  const embed = embedFactory.custom(colorInt ?? 0x5865f2, { title, description, image });

  if (!channel || !('send' in channel)) {
    await interaction.reply({
      embeds: [embedFactory.error({ description: 'Не могу отправить в этот канал.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await channel.send({ embeds: [embed] });
  await interaction.reply({
    embeds: [embedFactory.success({ description: 'Отправлено.' })],
    flags: MessageFlags.Ephemeral,
  });
}

export default command;
