import { type ChatInputCommandInteraction, MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { t } from '../../utils/i18n.js';
import {
  createInternalGuild,
  deleteInternalGuild,
  joinInternalGuild,
  leaveInternalGuild,
  GUILD_CREATE_COST,
  guildRepo,
  tryUpgradeGuild,
  xpForGuildLevel,
} from '../../services/GuildSystem.js';
import { addBalance, trySpend } from '../../database/repositories/economy.js';
import { isValidHex } from '../../utils/colors.js';

const command: SlashCommand = {
  category: 'guild',
  data: new SlashCommandBuilder()
    .setName('guild')
    .setDescription('Внутренние гильдии сервера.')
    .addSubcommand((s) =>
      s
        .setName('create')
        .setDescription('Создать гильдию')
        .addStringOption((o) => o.setName('name').setDescription('Название').setRequired(true))
        .addStringOption((o) =>
          o.setName('color').setDescription('Hex-цвет (#RRGGBB)').setRequired(true),
        )
        .addStringOption((o) =>
          o.setName('emoji').setDescription('Эмодзи-префикс').setRequired(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('invite')
        .setDescription('Пригласить в гильдию')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('kick')
        .setDescription('Исключить из гильдии')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('leave').setDescription('Покинуть гильдию'))
    .addSubcommand((s) =>
      s
        .setName('info')
        .setDescription('Информация о гильдии')
        .addStringOption((o) => o.setName('name').setDescription('Имя гильдии')),
    )
    .addSubcommand((s) => s.setName('list').setDescription('Список гильдий'))
    .addSubcommand((s) =>
      s
        .setName('deposit')
        .setDescription('Внести в казну гильдии')
        .addIntegerOption((o) =>
          o.setName('amount').setDescription('Сумма').setMinValue(1).setRequired(true),
        ),
    )
    .addSubcommand((s) => s.setName('upgrade').setDescription('Прокачать уровень гильдии'))
    .addSubcommand((s) => s.setName('disband').setDescription('Распустить гильдию (только лидер)')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'create') return create(interaction);
    if (sub === 'invite') return invite(interaction);
    if (sub === 'kick') return kick(interaction);
    if (sub === 'leave') return leave(interaction);
    if (sub === 'info') return info(interaction);
    if (sub === 'list') return list(interaction);
    if (sub === 'deposit') return deposit(interaction);
    if (sub === 'upgrade') return upgrade(interaction);
    if (sub === 'disband') return disband(interaction);
  },
};

async function create(interaction: ChatInputCommandInteraction) {
  const name = interaction.options.getString('name', true);
  const color = interaction.options.getString('color', true);
  const emoji = interaction.options.getString('emoji', true);

  if (!isValidHex(color)) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Цвет должен быть в формате #RRGGBB.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  if (guildRepo.getMember(interaction.guildId!, interaction.user.id)) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Ты уже состоишь в гильдии. Сначала /guild leave.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await interaction.deferReply();
  const result = await createInternalGuild(
    interaction.guild!,
    interaction.user.id,
    name,
    color,
    emoji,
  );

  if (!result.ok) {
    let desc = t('common.unknown_error');
    if (result.reason === 'exists') desc = t('guild.exists');
    else if (result.reason === 'insufficient')
      desc = `${t('economy.insufficient')} (нужно ${GUILD_CREATE_COST} 💰)`;
    await interaction.editReply({ embeds: [embeds.error({ description: desc })] });
    return;
  }

  await interaction.editReply({
    embeds: [
      embeds.success({
        title: t('guild.created', { name: result.guild!.name }),
        description: `Лидер: <@${result.guild!.leader_id}>\nРоль: <@&${result.guild!.role_id}>\nКаналы созданы в категории.`,
      }),
    ],
  });
}

async function invite(interaction: ChatInputCommandInteraction) {
  const target = interaction.options.getUser('user', true);
  const myMembership = guildRepo.getMember(interaction.guildId!, interaction.user.id);
  if (!myMembership) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('guild.not_member') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const internal = guildRepo.getById(myMembership.internal_guild_id)!;
  if (internal.leader_id !== interaction.user.id) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('guild.not_leader') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  if (guildRepo.getMember(interaction.guildId!, target.id)) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Этот пользователь уже состоит в гильдии.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await joinInternalGuild(interaction.guild!, internal, target.id);
  await interaction.reply({
    embeds: [embeds.success({ description: t('guild.invited') })],
  });
}

async function kick(interaction: ChatInputCommandInteraction) {
  const target = interaction.options.getUser('user', true);
  const myMembership = guildRepo.getMember(interaction.guildId!, interaction.user.id);
  if (!myMembership) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('guild.not_member') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const internal = guildRepo.getById(myMembership.internal_guild_id)!;
  if (internal.leader_id !== interaction.user.id) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('guild.not_leader') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const targetMembership = guildRepo.getMember(interaction.guildId!, target.id);
  if (!targetMembership || targetMembership.internal_guild_id !== internal.id) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Пользователь не в твоей гильдии.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  if (target.id === interaction.user.id) {
    await interaction.reply({
      embeds: [
        embeds.error({
          description: 'Лидер не может выгнать сам себя — используй /guild disband.',
        }),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await leaveInternalGuild(interaction.guild!, internal, target.id);
  await interaction.reply({
    embeds: [embeds.success({ description: t('guild.kicked') })],
  });
}

async function leave(interaction: ChatInputCommandInteraction) {
  const myMembership = guildRepo.getMember(interaction.guildId!, interaction.user.id);
  if (!myMembership) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('guild.not_member') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const internal = guildRepo.getById(myMembership.internal_guild_id)!;
  if (internal.leader_id === interaction.user.id) {
    await interaction.reply({
      embeds: [
        embeds.error({
          description: 'Лидер не может покинуть гильдию. Используй /guild disband.',
        }),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await leaveInternalGuild(interaction.guild!, internal, interaction.user.id);
  await interaction.reply({
    embeds: [embeds.success({ description: t('guild.left', { name: internal.name }) })],
    flags: MessageFlags.Ephemeral,
  });
}

async function info(interaction: ChatInputCommandInteraction) {
  const name = interaction.options.getString('name');
  const internal = name
    ? guildRepo.getByName(interaction.guildId!, name)
    : (() => {
        const m = guildRepo.getMember(interaction.guildId!, interaction.user.id);
        return m ? guildRepo.getById(m.internal_guild_id) : undefined;
      })();
  if (!internal) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('guild.not_found') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const memberCount = guildRepo.memberCount(internal.id);
  await interaction.reply({
    embeds: [
      embeds.info({
        title: `${internal.emoji} ${internal.name}`,
        fields: [
          { name: 'Лидер', value: `<@${internal.leader_id}>`, inline: true },
          { name: 'Уровень', value: String(internal.level), inline: true },
          { name: 'Казна', value: `${internal.treasury} 💰`, inline: true },
          { name: 'Участников', value: String(memberCount), inline: true },
          {
            name: 'До след. уровня',
            value: `${xpForGuildLevel(internal.level)} 💰`,
            inline: true,
          },
        ],
      }),
    ],
  });
}

async function list(interaction: ChatInputCommandInteraction) {
  const guilds = guildRepo.listGuilds(interaction.guildId!);
  if (!guilds.length) {
    await interaction.reply({
      embeds: [
        embeds.info({ description: 'На сервере пока нет гильдий. Создай первую — /guild create!' }),
      ],
    });
    return;
  }
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '🛡️ Гильдии сервера',
        description: guilds
          .slice(0, 20)
          .map(
            (g, i) =>
              `**${i + 1}.** ${g.emoji} **${g.name}** — ур. ${g.level}, казна ${g.treasury} 💰`,
          )
          .join('\n'),
      }),
    ],
  });
}

async function deposit(interaction: ChatInputCommandInteraction) {
  const amount = interaction.options.getInteger('amount', true);
  const myMembership = guildRepo.getMember(interaction.guildId!, interaction.user.id);
  if (!myMembership) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('guild.not_member') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  if (!trySpend(interaction.guildId!, interaction.user.id, amount)) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('economy.insufficient') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const total = guildRepo.deposit(myMembership.internal_guild_id, amount);
  await interaction.reply({
    embeds: [
      embeds.success({
        description: t('guild.treasury_deposited', { amount, total }),
      }),
    ],
  });
}

async function upgrade(interaction: ChatInputCommandInteraction) {
  const myMembership = guildRepo.getMember(interaction.guildId!, interaction.user.id);
  if (!myMembership) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('guild.not_member') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const internal = guildRepo.getById(myMembership.internal_guild_id)!;
  if (internal.leader_id !== interaction.user.id) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('guild.not_leader') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const r = tryUpgradeGuild(internal);
  if (!r.leveledUp) {
    await interaction.reply({
      embeds: [
        embeds.error({
          description: `Недостаточно в казне. Нужно ${xpForGuildLevel(internal.level)} 💰.`,
        }),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await interaction.reply({
    embeds: [
      embeds.success({
        description: t('guild.leveled_up', { name: internal.name, level: r.level }),
      }),
    ],
  });
}

async function disband(interaction: ChatInputCommandInteraction) {
  const myMembership = guildRepo.getMember(interaction.guildId!, interaction.user.id);
  if (!myMembership) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('guild.not_member') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const internal = guildRepo.getById(myMembership.internal_guild_id)!;
  if (internal.leader_id !== interaction.user.id) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('guild.not_leader') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  await deleteInternalGuild(interaction.guild!, internal);
  if (internal.treasury > 0)
    addBalance(interaction.guildId!, interaction.user.id, internal.treasury);

  await interaction.reply({
    embeds: [embeds.success({ description: t('guild.disbanded', { name: internal.name }) })],
  });
}

export default command;
