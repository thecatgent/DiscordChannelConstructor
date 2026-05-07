import {
  type ChatInputCommandInteraction,
  type GuildMember,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { t } from '../../utils/i18n.js';
import {
  addWarn,
  listWarns,
  logAction,
  removeWarn,
} from '../../database/repositories/moderation.js';
import { botCanActOn, isModerator } from '../../utils/permissions.js';
import { parseDuration } from '../../utils/time.js';

const MAX_WARNS = 3;

const command: SlashCommand = {
  category: 'moderation',
  data: new SlashCommandBuilder()
    .setName('mod')
    .setDescription('Команды модерации.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addSubcommand((s) =>
      s
        .setName('ban')
        .setDescription('Забанить пользователя')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь').setRequired(true))
        .addStringOption((o) => o.setName('reason').setDescription('Причина'))
        .addIntegerOption((o) =>
          o
            .setName('delete_days')
            .setDescription('Удалить сообщения за N дней')
            .setMinValue(0)
            .setMaxValue(7),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('kick')
        .setDescription('Кикнуть пользователя')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь').setRequired(true))
        .addStringOption((o) => o.setName('reason').setDescription('Причина')),
    )
    .addSubcommand((s) =>
      s
        .setName('timeout')
        .setDescription('Тайм-аут')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь').setRequired(true))
        .addStringOption((o) =>
          o.setName('duration').setDescription('Длительность (10m, 1h, 1d)').setRequired(true),
        )
        .addStringOption((o) => o.setName('reason').setDescription('Причина')),
    )
    .addSubcommand((s) =>
      s
        .setName('warn')
        .setDescription('Выдать варн')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь').setRequired(true))
        .addStringOption((o) => o.setName('reason').setDescription('Причина')),
    )
    .addSubcommand((s) =>
      s
        .setName('warns')
        .setDescription('Список варнов пользователя')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('unwarn')
        .setDescription('Снять варн')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь').setRequired(true))
        .addIntegerOption((o) => o.setName('id').setDescription('ID варна').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('purge')
        .setDescription('Удалить N сообщений')
        .addIntegerOption((o) =>
          o
            .setName('count')
            .setDescription('1-100')
            .setMinValue(1)
            .setMaxValue(100)
            .setRequired(true),
        )
        .addUserOption((o) => o.setName('user').setDescription('Только от пользователя')),
    )
    .addSubcommand((s) => s.setName('lock').setDescription('Заблокировать канал'))
    .addSubcommand((s) => s.setName('unlock').setDescription('Разблокировать канал'))
    .addSubcommand((s) =>
      s
        .setName('slowmode')
        .setDescription('Slowmode для канала')
        .addIntegerOption((o) =>
          o
            .setName('seconds')
            .setDescription('0-21600')
            .setMinValue(0)
            .setMaxValue(21600)
            .setRequired(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('nick')
        .setDescription('Сменить никнейм')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь').setRequired(true))
        .addStringOption((o) =>
          o.setName('nickname').setDescription('Новый ник').setRequired(true),
        ),
    ),

  async execute(interaction) {
    if (!isModerator(interaction.member as never)) {
      await interaction.reply({
        embeds: [embeds.error({ description: t('errors.no_permission') })],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    const sub = interaction.options.getSubcommand();
    switch (sub) {
      case 'ban':
        return ban(interaction);
      case 'kick':
        return kick(interaction);
      case 'timeout':
        return timeout(interaction);
      case 'warn':
        return warn(interaction);
      case 'warns':
        return warns(interaction);
      case 'unwarn':
        return unwarn(interaction);
      case 'purge':
        return purge(interaction);
      case 'lock':
        return lock(interaction);
      case 'unlock':
        return unlock(interaction);
      case 'slowmode':
        return slowmode(interaction);
      case 'nick':
        return nick(interaction);
    }
  },
};

async function fetchTarget(interaction: ChatInputCommandInteraction): Promise<GuildMember | null> {
  const user = interaction.options.getUser('user', true);
  const member = await interaction.guild!.members.fetch(user.id).catch(() => null);
  if (!member) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('errors.not_found') })],
      flags: MessageFlags.Ephemeral,
    });
    return null;
  }
  if (!botCanActOn(member)) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('errors.bot_no_permission') })],
      flags: MessageFlags.Ephemeral,
    });
    return null;
  }
  return member;
}

async function ban(interaction: ChatInputCommandInteraction) {
  const target = await fetchTarget(interaction);
  if (!target) return;
  const reason = interaction.options.getString('reason') ?? 'No reason';
  const days = interaction.options.getInteger('delete_days') ?? 0;
  await target.ban({ reason, deleteMessageSeconds: days * 86400 });
  logAction(interaction.guildId!, 'ban', target.id, interaction.user.id, reason);
  await interaction.reply({
    embeds: [embeds.success({ description: t('moderation.banned', { user: target.id, reason }) })],
  });
}

async function kick(interaction: ChatInputCommandInteraction) {
  const target = await fetchTarget(interaction);
  if (!target) return;
  const reason = interaction.options.getString('reason') ?? 'No reason';
  await target.kick(reason);
  logAction(interaction.guildId!, 'kick', target.id, interaction.user.id, reason);
  await interaction.reply({
    embeds: [embeds.success({ description: t('moderation.kicked', { user: target.id, reason }) })],
  });
}

async function timeout(interaction: ChatInputCommandInteraction) {
  const target = await fetchTarget(interaction);
  if (!target) return;
  const dur = parseDuration(interaction.options.getString('duration', true));
  if (!dur || dur < 5_000) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Длительность должна быть >= 5s.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const reason = interaction.options.getString('reason') ?? 'No reason';
  await target.timeout(dur, reason);
  logAction(interaction.guildId!, 'timeout', target.id, interaction.user.id, reason);
  await interaction.reply({
    embeds: [
      embeds.success({
        description: t('moderation.timed_out', {
          user: target.id,
          duration: interaction.options.getString('duration', true),
          reason,
        }),
      }),
    ],
  });
}

async function warn(interaction: ChatInputCommandInteraction) {
  const target = await fetchTarget(interaction);
  if (!target) return;
  const reason = interaction.options.getString('reason') ?? null;
  addWarn(interaction.guildId!, target.id, interaction.user.id, reason);
  const all = listWarns(interaction.guildId!, target.id);
  logAction(interaction.guildId!, 'warn', target.id, interaction.user.id, reason);

  if (all.length >= MAX_WARNS) {
    await target.ban({ reason: 'Auto-ban: 3+ warns' }).catch(() => undefined);
    await interaction.reply({
      embeds: [
        embeds.warning({
          description: `<@${target.id}> получил ${all.length}-й варн и был автоматически забанен.`,
        }),
      ],
    });
    return;
  }

  await interaction.reply({
    embeds: [
      embeds.success({
        description: t('moderation.warned', {
          user: target.id,
          count: all.length,
          reason: reason ?? '—',
        }),
      }),
    ],
  });
}

async function warns(interaction: ChatInputCommandInteraction) {
  const target = interaction.options.getUser('user', true);
  const all = listWarns(interaction.guildId!, target.id);
  await interaction.reply({
    embeds: [
      embeds.info({
        title: `Варны <@${target.id}>`,
        description: all.length
          ? all
              .slice(0, 25)
              .map(
                (w) => `\`${w.id}\` <t:${Math.floor(w.created_at / 1000)}:R> — ${w.reason ?? '—'}`,
              )
              .join('\n')
          : 'Нет варнов.',
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

async function unwarn(interaction: ChatInputCommandInteraction) {
  const target = interaction.options.getUser('user', true);
  const id = interaction.options.getInteger('id', true);
  const ok = removeWarn(interaction.guildId!, target.id, id);
  await interaction.reply({
    embeds: [
      ok
        ? embeds.success({ description: 'Варн снят.' })
        : embeds.error({ description: t('errors.not_found') }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

async function purge(interaction: ChatInputCommandInteraction) {
  const count = interaction.options.getInteger('count', true);
  const user = interaction.options.getUser('user');
  const channel = interaction.channel;
  if (!channel?.isTextBased() || !('bulkDelete' in channel)) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Канал не поддерживает purge.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const fetched = await channel.messages.fetch({ limit: 100 });
  const filtered = user
    ? fetched.filter((m) => m.author.id === user.id).first(count)
    : fetched.first(count);
  await channel.bulkDelete(filtered, true).catch(() => undefined);
  await interaction.editReply({
    embeds: [embeds.success({ description: t('moderation.purged', { count: filtered.length }) })],
  });
}

async function lock(interaction: ChatInputCommandInteraction) {
  const channel = interaction.channel;
  if (!channel || !('permissionOverwrites' in channel)) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Канал не поддерживает блокировку.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await channel.permissionOverwrites.edit(interaction.guild!.roles.everyone, {
    SendMessages: false,
  });
  await interaction.reply({
    embeds: [embeds.success({ description: '🔒 Канал заблокирован.' })],
  });
}

async function unlock(interaction: ChatInputCommandInteraction) {
  const channel = interaction.channel;
  if (!channel || !('permissionOverwrites' in channel)) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Канал не поддерживает разблокировку.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await channel.permissionOverwrites.edit(interaction.guild!.roles.everyone, {
    SendMessages: null,
  });
  await interaction.reply({
    embeds: [embeds.success({ description: '🔓 Канал разблокирован.' })],
  });
}

async function slowmode(interaction: ChatInputCommandInteraction) {
  const seconds = interaction.options.getInteger('seconds', true);
  const channel = interaction.channel;
  if (!channel || !('setRateLimitPerUser' in channel)) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Канал не поддерживает slowmode.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await channel.setRateLimitPerUser(seconds);
  await interaction.reply({
    embeds: [embeds.success({ description: `Slowmode: ${seconds}s` })],
  });
}

async function nick(interaction: ChatInputCommandInteraction) {
  const target = await fetchTarget(interaction);
  if (!target) return;
  const newNick = interaction.options.getString('nickname', true);
  await target.setNickname(newNick);
  await interaction.reply({
    embeds: [embeds.success({ description: `Никнейм <@${target.id}> изменён на **${newNick}**.` })],
  });
}

export default command;
