import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  MessageFlags,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { db } from '../../database/db.js';
import { parseDuration } from '../../utils/time.js';

const command: SlashCommand = {
  category: 'utility',
  data: new SlashCommandBuilder()
    .setName('util')
    .setDescription('Утилиты.')
    .addSubcommand((s) =>
      s
        .setName('userinfo')
        .setDescription('Информация о пользователе')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь')),
    )
    .addSubcommand((s) => s.setName('serverinfo').setDescription('Информация о сервере'))
    .addSubcommand((s) =>
      s
        .setName('roleinfo')
        .setDescription('Информация о роли')
        .addRoleOption((o) => o.setName('role').setDescription('Роль').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('avatar')
        .setDescription('Аватар пользователя')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь')),
    )
    .addSubcommand((s) =>
      s
        .setName('poll')
        .setDescription('Опрос с кнопками')
        .addStringOption((o) => o.setName('question').setDescription('Вопрос').setRequired(true))
        .addStringOption((o) =>
          o.setName('options').setDescription('Варианты через ;').setRequired(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('remind')
        .setDescription('Напомни через')
        .addStringOption((o) => o.setName('duration').setDescription('Напр. 30m').setRequired(true))
        .addStringOption((o) => o.setName('message').setDescription('Текст').setRequired(true)),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'userinfo') return userinfo(interaction);
    if (sub === 'serverinfo') return serverinfo(interaction);
    if (sub === 'roleinfo') return roleinfo(interaction);
    if (sub === 'avatar') return avatar(interaction);
    if (sub === 'poll') return poll(interaction);
    if (sub === 'remind') return remind(interaction);
  },
};

async function userinfo(interaction: ChatInputCommandInteraction) {
  const user = interaction.options.getUser('user') ?? interaction.user;
  const member = await interaction.guild!.members.fetch(user.id).catch(() => null);
  await interaction.reply({
    embeds: [
      embeds.info({
        title: user.tag,
        thumbnail: user.displayAvatarURL({ size: 256 }),
        fields: [
          { name: 'ID', value: user.id, inline: true },
          {
            name: 'Создан',
            value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`,
            inline: true,
          },
          ...(member?.joinedTimestamp
            ? [
                {
                  name: 'Присоединился',
                  value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`,
                  inline: true,
                },
              ]
            : []),
          ...(member
            ? [{ name: 'Ролей', value: String(member.roles.cache.size - 1), inline: true }]
            : []),
        ],
      }),
    ],
  });
}

async function serverinfo(interaction: ChatInputCommandInteraction) {
  const guild = interaction.guild!;
  await interaction.reply({
    embeds: [
      embeds.info({
        title: guild.name,
        thumbnail: guild.iconURL({ size: 256 }) ?? undefined,
        fields: [
          { name: 'ID', value: guild.id, inline: true },
          { name: 'Участников', value: String(guild.memberCount), inline: true },
          {
            name: 'Создан',
            value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`,
            inline: true,
          },
          { name: 'Каналов', value: String(guild.channels.cache.size), inline: true },
          { name: 'Ролей', value: String(guild.roles.cache.size), inline: true },
          { name: 'Boost', value: `Tier ${guild.premiumTier}`, inline: true },
        ],
      }),
    ],
  });
}

async function roleinfo(interaction: ChatInputCommandInteraction) {
  const role = interaction.options.getRole('role', true);
  const target = interaction.guild!.roles.cache.get(role.id)!;
  await interaction.reply({
    embeds: [
      embeds.info({
        title: `Роль ${target.name}`,
        fields: [
          { name: 'ID', value: target.id, inline: true },
          {
            name: 'Цвет',
            value: `#${target.color.toString(16).padStart(6, '0').toUpperCase()}`,
            inline: true,
          },
          { name: 'Участников', value: String(target.members.size), inline: true },
          { name: 'Hoist', value: String(target.hoist), inline: true },
          { name: 'Mentionable', value: String(target.mentionable), inline: true },
        ],
      }),
    ],
  });
}

async function avatar(interaction: ChatInputCommandInteraction) {
  const user = interaction.options.getUser('user') ?? interaction.user;
  await interaction.reply({
    embeds: [embeds.info({ title: user.tag, image: user.displayAvatarURL({ size: 1024 }) })],
  });
}

async function poll(interaction: ChatInputCommandInteraction) {
  const question = interaction.options.getString('question', true);
  const options = interaction.options
    .getString('options', true)
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);
  if (options.length < 2) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Минимум 2 варианта (через `;`).' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    options.map((opt, i) =>
      new ButtonBuilder()
        .setCustomId(`poll:${i}`)
        .setLabel(opt.slice(0, 80))
        .setStyle(ButtonStyle.Primary),
    ),
  );

  await interaction.reply({
    embeds: [
      embeds.info({
        title: '📊 Опрос',
        description: question,
        fields: options.map((o, i) => ({ name: `Вариант ${i + 1}`, value: o, inline: true })),
      }),
    ],
    components: [row],
  });
}

async function remind(interaction: ChatInputCommandInteraction) {
  const dur = parseDuration(interaction.options.getString('duration', true));
  if (!dur) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Невалидная длительность.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const remindAt = Date.now() + dur;
  db.prepare(
    'INSERT INTO reminders (user_id, guild_id, channel_id, message, remind_at) VALUES (?, ?, ?, ?, ?)',
  ).run(
    interaction.user.id,
    interaction.guildId,
    interaction.channelId,
    interaction.options.getString('message', true),
    remindAt,
  );
  await interaction.reply({
    embeds: [embeds.success({ description: `⏰ Напомню <t:${Math.floor(remindAt / 1000)}:R>.` })],
    flags: MessageFlags.Ephemeral,
  });
}

export default command;
