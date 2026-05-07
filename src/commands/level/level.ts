import {
  type ChatInputCommandInteraction,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { t } from '../../utils/i18n.js';
import {
  addLevelReward,
  leaderboard,
  listLevelRewards,
  getOrCreate,
  setXp,
  xpForLevel,
} from '../../database/repositories/levels.js';

const command: SlashCommand = {
  category: 'level',
  data: new SlashCommandBuilder()
    .setName('level')
    .setDescription('Система уровней.')
    .addSubcommand((s) =>
      s
        .setName('rank')
        .setDescription('Карточка уровня')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь')),
    )
    .addSubcommand((s) => s.setName('leaderboard').setDescription('Топ по XP'))
    .addSubcommand((s) => s.setName('rewards').setDescription('Список ролей-наград'))
    .addSubcommand((s) =>
      s
        .setName('addreward')
        .setDescription('(admin) Привязать роль к уровню')
        .addIntegerOption((o) =>
          o.setName('level').setDescription('Уровень').setRequired(true).setMinValue(1),
        )
        .addRoleOption((o) => o.setName('role').setDescription('Роль').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('setxp')
        .setDescription('(admin) Установить XP пользователю')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь').setRequired(true))
        .addIntegerOption((o) =>
          o.setName('xp').setDescription('XP').setRequired(true).setMinValue(0),
        ),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'rank') return rank(interaction);
    if (sub === 'leaderboard') return top(interaction);
    if (sub === 'rewards') return rewards(interaction);
    if (sub === 'addreward') return addReward(interaction);
    if (sub === 'setxp') return doSetXp(interaction);
  },
};

async function rank(interaction: ChatInputCommandInteraction) {
  const user = interaction.options.getUser('user') ?? interaction.user;
  const row = getOrCreate(interaction.guildId!, user.id);
  const next = xpForLevel(row.level);
  await interaction.reply({
    embeds: [
      embeds.info({
        description: t('level.rank', { user: user.id, level: row.level, xp: row.xp, next }),
      }),
    ],
  });
}

async function top(interaction: ChatInputCommandInteraction) {
  const rows = leaderboard(interaction.guildId!, 10);
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '📈 Топ по XP',
        description: rows.length
          ? rows
              .map((r, i) => `**${i + 1}.** <@${r.user_id}> — ур. ${r.level} (${r.xp} XP)`)
              .join('\n')
          : '—',
      }),
    ],
  });
}

async function rewards(interaction: ChatInputCommandInteraction) {
  const items = listLevelRewards(interaction.guildId!);
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '🏅 Награды за уровни',
        description: items.length
          ? items.map((r) => `Ур. **${r.level}** → <@&${r.role_id}>`).join('\n')
          : 'Не настроено.',
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

async function addReward(interaction: ChatInputCommandInteraction) {
  const member = interaction.member as { permissions?: { has(p: bigint): boolean } } | null;
  if (!member?.permissions?.has(PermissionFlagsBits.Administrator)) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('errors.no_permission') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const level = interaction.options.getInteger('level', true);
  const role = interaction.options.getRole('role', true);
  addLevelReward(interaction.guildId!, level, role.id);
  await interaction.reply({
    embeds: [embeds.success({ description: `Уровень **${level}** → <@&${role.id}>` })],
    flags: MessageFlags.Ephemeral,
  });
}

async function doSetXp(interaction: ChatInputCommandInteraction) {
  const member = interaction.member as { permissions?: { has(p: bigint): boolean } } | null;
  if (!member?.permissions?.has(PermissionFlagsBits.Administrator)) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('errors.no_permission') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const user = interaction.options.getUser('user', true);
  const xp = interaction.options.getInteger('xp', true);
  const row = setXp(interaction.guildId!, user.id, xp);
  await interaction.reply({
    embeds: [
      embeds.success({
        description: `<@${user.id}> теперь на уровне **${row.level}** (${row.xp} XP).`,
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

export default command;
