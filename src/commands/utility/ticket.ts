import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  ChannelType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { db } from '../../database/db.js';

const command: SlashCommand = {
  category: 'ticket',
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Тикеты.')
    .addSubcommand((s) =>
      s
        .setName('setup')
        .setDescription('Создать панель тикетов')
        .addChannelOption((o) =>
          o
            .setName('category')
            .setDescription('Категория')
            .addChannelTypes(ChannelType.GuildCategory)
            .setRequired(true),
        ),
    )
    .addSubcommand((s) => s.setName('close').setDescription('Закрыть текущий тикет')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'setup') return setup(interaction);
    if (sub === 'close') return close(interaction);
  },
};

async function setup(interaction: ChatInputCommandInteraction) {
  const member = interaction.member as { permissions?: { has(p: bigint): boolean } } | null;
  if (!member?.permissions?.has(PermissionFlagsBits.Administrator)) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Только админ.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const category = interaction.options.getChannel('category', true);
  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`ticket:open:${category.id}`)
      .setLabel('🎫 Открыть тикет')
      .setStyle(ButtonStyle.Primary),
  );
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '🎫 Поддержка',
        description: 'Нажми на кнопку ниже, чтобы открыть приватный тикет.',
      }),
    ],
    components: [row],
  });
}

async function close(interaction: ChatInputCommandInteraction) {
  const channel = interaction.channel;
  if (!channel || channel.type !== ChannelType.GuildText) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Эта команда работает только в тикет-канале.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const ticket = db
    .prepare<
      [string],
      { id: number; user_id: string }
    >("SELECT id, user_id FROM tickets WHERE channel_id = ? AND status = 'open'")
    .get(channel.id);
  if (!ticket) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Это не тикет.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  db.prepare("UPDATE tickets SET status = 'closed', closed_at = ? WHERE id = ?").run(
    Date.now(),
    ticket.id,
  );
  await interaction.reply({
    embeds: [embeds.info({ description: 'Тикет закрыт. Канал будет удалён через 10 секунд.' })],
  });
  setTimeout(() => channel.delete().catch(() => undefined), 10_000);
}

export default command;
