import {
  type ChatInputCommandInteraction,
  ChannelType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { setTempVoiceConfig, getTempVoiceOwner } from '../../services/TempVoiceService.js';

const command: SlashCommand = {
  category: 'voice',
  data: new SlashCommandBuilder()
    .setName('voice')
    .setDescription('Голосовые каналы и tempvoice.')
    .addSubcommandGroup((g) =>
      g
        .setName('tempvoice')
        .setDescription('Tempvoice')
        .addSubcommand((s) =>
          s
            .setName('setup')
            .setDescription('Настроить категорию для временных комнат')
            .addChannelOption((o) =>
              o
                .setName('category')
                .setDescription('Категория')
                .addChannelTypes(ChannelType.GuildCategory)
                .setRequired(true),
            )
            .addChannelOption((o) =>
              o
                .setName('trigger')
                .setDescription('Голосовой канал-триггер')
                .addChannelTypes(ChannelType.GuildVoice)
                .setRequired(true),
            ),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('limit')
        .setDescription('Лимит участников своей tempvoice')
        .addIntegerOption((o) =>
          o
            .setName('count')
            .setDescription('0=без лимита')
            .setMinValue(0)
            .setMaxValue(99)
            .setRequired(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('rename')
        .setDescription('Переименовать свою tempvoice')
        .addStringOption((o) => o.setName('name').setDescription('Новое имя').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('lock').setDescription('Закрыть свою tempvoice'))
    .addSubcommand((s) => s.setName('claim').setDescription('Забрать пустую tempvoice')),

  async execute(interaction) {
    const group = interaction.options.getSubcommandGroup(false);
    const sub = interaction.options.getSubcommand();

    if (group === 'tempvoice' && sub === 'setup') {
      const member = interaction.member as { permissions?: { has(p: bigint): boolean } } | null;
      if (!member?.permissions?.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({
          embeds: [embeds.error({ description: 'Только админ.' })],
          flags: MessageFlags.Ephemeral,
        });
        return;
      }
      const category = interaction.options.getChannel('category', true);
      const trigger = interaction.options.getChannel('trigger', true);
      setTempVoiceConfig(interaction.guildId!, category.id, trigger.id);
      await interaction.reply({
        embeds: [embeds.success({ description: 'Tempvoice настроен.' })],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    return ownAction(interaction, sub);
  },
};

async function ownAction(interaction: ChatInputCommandInteraction, sub: string) {
  const member = await interaction.guild!.members.fetch(interaction.user.id);
  const channel = member.voice.channel;
  if (!channel) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Зайди сначала в свою tempvoice.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const owner = getTempVoiceOwner(channel.id);
  if (owner !== interaction.user.id && sub !== 'claim') {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Это не твой канал.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  if (sub === 'limit') {
    const count = interaction.options.getInteger('count', true);
    await channel.setUserLimit(count);
    await interaction.reply({
      embeds: [embeds.success({ description: `Лимит: ${count || 'без лимита'}` })],
      flags: MessageFlags.Ephemeral,
    });
  } else if (sub === 'rename') {
    const name = interaction.options.getString('name', true).slice(0, 100);
    await channel.setName(name);
    await interaction.reply({
      embeds: [embeds.success({ description: `Канал переименован в **${name}**.` })],
      flags: MessageFlags.Ephemeral,
    });
  } else if (sub === 'lock') {
    await channel.permissionOverwrites.edit(interaction.guild!.roles.everyone, {
      Connect: false,
    });
    await interaction.reply({
      embeds: [embeds.success({ description: '🔒 Канал закрыт.' })],
      flags: MessageFlags.Ephemeral,
    });
  } else if (sub === 'claim') {
    if (!owner) {
      await interaction.reply({
        embeds: [embeds.error({ description: 'Это не tempvoice-канал.' })],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    await interaction.reply({
      embeds: [
        embeds.info({ description: 'Claim — TODO: переназначь владельца через DB вручную.' }),
      ],
      flags: MessageFlags.Ephemeral,
    });
  }
}

export default command;
