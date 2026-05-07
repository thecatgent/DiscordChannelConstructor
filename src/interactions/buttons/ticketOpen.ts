import { type ButtonInteraction, ChannelType, MessageFlags, PermissionFlagsBits } from 'discord.js';
import type { ButtonHandler } from '../../types/interaction.js';
import { embeds } from '../../utils/embeds.js';
import { db } from '../../database/db.js';

const handler: ButtonHandler = {
  customId: /^ticket:open:/,
  async execute(interaction: ButtonInteraction) {
    if (!interaction.guild) return;
    const categoryId = interaction.customId.split(':')[2]!;

    const existing = db
      .prepare<
        [string, string],
        { id: number }
      >("SELECT id FROM tickets WHERE guild_id = ? AND user_id = ? AND status = 'open'")
      .get(interaction.guild.id, interaction.user.id);
    if (existing) {
      await interaction.reply({
        embeds: [embeds.error({ description: 'У тебя уже есть открытый тикет.' })],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const channel = await interaction.guild.channels.create({
      name: `ticket-${interaction.user.username}`.toLowerCase().slice(0, 90),
      type: ChannelType.GuildText,
      parent: categoryId,
      permissionOverwrites: [
        { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        {
          id: interaction.user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.AttachFiles,
          ],
        },
      ],
    });
    db.prepare(
      'INSERT INTO tickets (guild_id, channel_id, user_id, status, created_at) VALUES (?, ?, ?, ?, ?)',
    ).run(interaction.guild.id, channel.id, interaction.user.id, 'open', Date.now());

    await channel.send({
      content: `<@${interaction.user.id}>`,
      embeds: [
        embeds.info({
          title: '🎫 Тикет открыт',
          description:
            'Опиши проблему. Команда поддержки скоро ответит. Используй `/ticket close` для закрытия.',
        }),
      ],
    });

    await interaction.reply({
      embeds: [embeds.success({ description: `Тикет создан: <#${channel.id}>` })],
      flags: MessageFlags.Ephemeral,
    });
  },
};

export default handler;
