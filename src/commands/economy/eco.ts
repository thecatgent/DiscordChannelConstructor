import { type ChatInputCommandInteraction, MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { t } from '../../utils/i18n.js';
import {
  addBalance,
  getBalance,
  leaderboard,
  transfer,
} from '../../database/repositories/economy.js';
import { claimDaily, claimWeekly, doWork, gamble, tryRob } from '../../services/EconomySystem.js';
import { unixSeconds } from '../../utils/time.js';

const command: SlashCommand = {
  category: 'economy',
  data: new SlashCommandBuilder()
    .setName('eco')
    .setDescription('Экономика сервера.')
    .addSubcommand((s) =>
      s
        .setName('balance')
        .setDescription('Баланс')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь')),
    )
    .addSubcommand((s) => s.setName('daily').setDescription('Ежедневная награда'))
    .addSubcommand((s) => s.setName('weekly').setDescription('Еженедельная награда'))
    .addSubcommand((s) => s.setName('work').setDescription('Поработать'))
    .addSubcommand((s) =>
      s
        .setName('rob')
        .setDescription('Попытаться ограбить')
        .addUserOption((o) => o.setName('user').setDescription('Жертва').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('gamble')
        .setDescription('Сыграть в рулетку')
        .addIntegerOption((o) =>
          o.setName('amount').setDescription('Ставка').setMinValue(10).setRequired(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('transfer')
        .setDescription('Передать средства')
        .addUserOption((o) => o.setName('user').setDescription('Кому').setRequired(true))
        .addIntegerOption((o) =>
          o.setName('amount').setDescription('Сумма').setMinValue(1).setRequired(true),
        ),
    )
    .addSubcommand((s) => s.setName('leaderboard').setDescription('Топ по балансу'))
    .addSubcommand((s) => s.setName('shop').setDescription('Магазин (placeholder)'))
    .addSubcommand((s) => s.setName('inventory').setDescription('Инвентарь')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'balance') return balance(interaction);
    if (sub === 'daily') return daily(interaction);
    if (sub === 'weekly') return weekly(interaction);
    if (sub === 'work') return work(interaction);
    if (sub === 'rob') return rob(interaction);
    if (sub === 'gamble') return doGamble(interaction);
    if (sub === 'transfer') return doTransfer(interaction);
    if (sub === 'leaderboard') return top(interaction);
    if (sub === 'shop') return shop(interaction);
    if (sub === 'inventory') return inventory(interaction);
  },
};

async function balance(interaction: ChatInputCommandInteraction) {
  const user = interaction.options.getUser('user') ?? interaction.user;
  const amount = getBalance(interaction.guildId!, user.id);
  await interaction.reply({
    embeds: [embeds.info({ description: t('economy.balance', { user: user.id, amount }) })],
  });
}

async function daily(interaction: ChatInputCommandInteraction) {
  const r = claimDaily(interaction.guildId!, interaction.user.id);
  if (!r.ok) {
    await interaction.reply({
      embeds: [
        embeds.warning({
          description: t('economy.daily_wait', { ts: unixSeconds(r.nextAt!) }),
        }),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await interaction.reply({
    embeds: [embeds.success({ description: t('economy.daily_claimed', { amount: r.amount! }) })],
  });
}

async function weekly(interaction: ChatInputCommandInteraction) {
  const r = claimWeekly(interaction.guildId!, interaction.user.id);
  if (!r.ok) {
    await interaction.reply({
      embeds: [
        embeds.warning({ description: t('economy.daily_wait', { ts: unixSeconds(r.nextAt!) }) }),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await interaction.reply({
    embeds: [embeds.success({ description: t('economy.weekly_claimed', { amount: r.amount! }) })],
  });
}

async function work(interaction: ChatInputCommandInteraction) {
  const r = doWork(interaction.guildId!, interaction.user.id);
  if (!r.ok) {
    await interaction.reply({
      embeds: [
        embeds.warning({ description: t('economy.daily_wait', { ts: unixSeconds(r.nextAt!) }) }),
      ],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await interaction.reply({
    embeds: [embeds.success({ description: t('economy.work_result', { amount: r.amount! }) })],
  });
}

async function rob(interaction: ChatInputCommandInteraction) {
  const target = interaction.options.getUser('user', true);
  const r = tryRob(interaction.guildId!, interaction.user.id, target.id);
  if (r.ok) {
    await interaction.reply({
      embeds: [
        embeds.success({
          description: `🦹 Ты украл **${r.amount}** 💰 у <@${target.id}>!`,
        }),
      ],
    });
    return;
  }
  if (r.failed === 'cooldown') {
    await interaction.reply({
      embeds: [
        embeds.warning({ description: t('economy.daily_wait', { ts: unixSeconds(r.nextAt!) }) }),
      ],
      flags: MessageFlags.Ephemeral,
    });
  } else if (r.failed === 'success_but_caught') {
    await interaction.reply({
      embeds: [embeds.error({ description: `🚨 Тебя поймали! Штраф **${r.amount}** 💰.` })],
    });
  } else if (r.failed === 'self') {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Себя обокрасть нельзя.' })],
      flags: MessageFlags.Ephemeral,
    });
  } else {
    await interaction.reply({
      embeds: [embeds.error({ description: 'У жертвы нет денег.' })],
      flags: MessageFlags.Ephemeral,
    });
  }
}

async function doGamble(interaction: ChatInputCommandInteraction) {
  const amount = interaction.options.getInteger('amount', true);
  const r = gamble(interaction.guildId!, interaction.user.id, amount);
  if (!r.ok) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('economy.insufficient') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await interaction.reply({
    embeds: [
      r.won
        ? embeds.success({ description: `🎰 Победа! +${r.delta} 💰` })
        : embeds.error({ description: `🎰 Проигрыш. ${r.delta} 💰` }),
    ],
  });
}

async function doTransfer(interaction: ChatInputCommandInteraction) {
  const target = interaction.options.getUser('user', true);
  const amount = interaction.options.getInteger('amount', true);
  if (target.id === interaction.user.id || target.bot) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Невалидный получатель.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  if (!transfer(interaction.guildId!, interaction.user.id, target.id, amount)) {
    await interaction.reply({
      embeds: [embeds.error({ description: t('economy.insufficient') })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await interaction.reply({
    embeds: [
      embeds.success({ description: t('economy.transferred', { amount, user: target.id }) }),
    ],
  });
}

async function top(interaction: ChatInputCommandInteraction) {
  const rows = leaderboard(interaction.guildId!, 10);
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '💰 Топ по балансу',
        description:
          rows.length === 0
            ? '—'
            : rows.map((r, i) => `**${i + 1}.** <@${r.user_id}> — **${r.balance}** 💰`).join('\n'),
      }),
    ],
  });
}

async function shop(interaction: ChatInputCommandInteraction) {
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '🛒 Магазин',
        description:
          'Магазин-конструктор: добавь товары через `/eco shop add` (TODO в этой сборке) или используй `addBalance/createItem` репозитория. Бот создаст ID-роли по покупке.',
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

async function inventory(interaction: ChatInputCommandInteraction) {
  await interaction.reply({
    embeds: [embeds.info({ title: 'Инвентарь', description: 'Пока пусто.' })],
    flags: MessageFlags.Ephemeral,
  });
}

// re-export for symmetry
export { addBalance };
export default command;
