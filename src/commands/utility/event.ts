import {
  type ChatInputCommandInteraction,
  GuildScheduledEventEntityType,
  GuildScheduledEventPrivacyLevel,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';

const command: SlashCommand = {
  category: 'event',
  data: new SlashCommandBuilder()
    .setName('event')
    .setDescription('События сервера.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents)
    .addSubcommand((s) =>
      s
        .setName('create')
        .setDescription('Создать событие')
        .addStringOption((o) => o.setName('name').setDescription('Название').setRequired(true))
        .addStringOption((o) =>
          o.setName('date').setDescription('ISO дата (2026-05-01T18:00:00Z)').setRequired(true),
        )
        .addStringOption((o) =>
          o.setName('description').setDescription('Описание').setRequired(true),
        )
        .addStringOption((o) =>
          o.setName('location').setDescription('Место (текст)').setRequired(true),
        ),
    )
    .addSubcommand((s) => s.setName('list').setDescription('Активные события')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'create') return create(interaction);
    if (sub === 'list') return list(interaction);
  },
};

async function create(interaction: ChatInputCommandInteraction) {
  const name = interaction.options.getString('name', true);
  const date = new Date(interaction.options.getString('date', true));
  const description = interaction.options.getString('description', true);
  const location = interaction.options.getString('location', true);

  if (Number.isNaN(date.getTime())) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Невалидная дата.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const event = await interaction.guild!.scheduledEvents.create({
    name,
    description,
    scheduledStartTime: date,
    privacyLevel: GuildScheduledEventPrivacyLevel.GuildOnly,
    entityType: GuildScheduledEventEntityType.External,
    entityMetadata: { location },
    scheduledEndTime: new Date(date.getTime() + 60 * 60 * 1000),
  });

  await interaction.reply({
    embeds: [embeds.success({ description: `Событие создано: ${event.url}` })],
  });
}

async function list(interaction: ChatInputCommandInteraction) {
  const events = await interaction.guild!.scheduledEvents.fetch();
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '📅 События',
        description: events.size
          ? events
              .map((e) => `**${e.name}** — ${e.url}`)
              .join('\n')
              .slice(0, 4000)
          : '—',
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

export default command;
