import { type ChatInputCommandInteraction, MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { parseDuration } from '../../utils/time.js';
import {
  createPrediction,
  getById,
  listOpen,
  placeBet,
  resolve,
} from '../../services/PredictionService.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('predict')
    .setDescription('Predictions market.')
    .addSubcommand((s) =>
      s
        .setName('create')
        .setDescription('Создать предсказание')
        .addStringOption((o) => o.setName('question').setDescription('Вопрос').setRequired(true))
        .addStringOption((o) =>
          o.setName('options').setDescription('Варианты через ;').setRequired(true),
        )
        .addStringOption((o) => o.setName('duration').setDescription('Напр. 1d').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('list').setDescription('Открытые предсказания'))
    .addSubcommand((s) =>
      s
        .setName('bet')
        .setDescription('Сделать ставку')
        .addIntegerOption((o) => o.setName('id').setDescription('ID').setRequired(true))
        .addStringOption((o) => o.setName('option').setDescription('Вариант').setRequired(true))
        .addIntegerOption((o) =>
          o.setName('amount').setDescription('Ставка').setMinValue(10).setRequired(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('resolve')
        .setDescription('Закрыть предсказание (только автор)')
        .addIntegerOption((o) => o.setName('id').setDescription('ID').setRequired(true))
        .addStringOption((o) =>
          o.setName('outcome').setDescription('Победивший вариант').setRequired(true),
        ),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'create') return create(interaction);
    if (sub === 'list') return list(interaction);
    if (sub === 'bet') return bet(interaction);
    if (sub === 'resolve') return doResolve(interaction);
  },
};

async function create(interaction: ChatInputCommandInteraction) {
  const question = interaction.options.getString('question', true);
  const options = interaction.options
    .getString('options', true)
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);
  const dur = parseDuration(interaction.options.getString('duration', true));
  if (options.length < 2 || !dur) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Минимум 2 варианта и валидная длительность.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const p = createPrediction({
    guildId: interaction.guildId!,
    authorId: interaction.user.id,
    question,
    options,
    endsAt: Date.now() + dur,
  });
  await interaction.reply({
    embeds: [
      embeds.info({
        title: `🔮 Prediction #${p.id}`,
        description: `**${question}**\n\nВарианты: ${options.map((o) => `\`${o}\``).join(', ')}\nЗакончится <t:${Math.floor(p.ends_at / 1000)}:R>`,
      }),
    ],
  });
}

async function list(interaction: ChatInputCommandInteraction) {
  const items = listOpen(interaction.guildId!);
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '🔮 Открытые предсказания',
        description: items.length
          ? items
              .map((p) => `\`${p.id}\` ${p.question} — <t:${Math.floor(p.ends_at / 1000)}:R>`)
              .join('\n')
          : '—',
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

async function bet(interaction: ChatInputCommandInteraction) {
  const id = interaction.options.getInteger('id', true);
  const option = interaction.options.getString('option', true);
  const amount = interaction.options.getInteger('amount', true);
  const ok = placeBet(id, interaction.user.id, interaction.guildId!, option, amount);
  await interaction.reply({
    embeds: [
      ok
        ? embeds.success({ description: `Ставка принята: **${amount}** на \`${option}\`.` })
        : embeds.error({
            description: 'Не удалось поставить (закрыто, неверный вариант или нет средств).',
          }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

async function doResolve(interaction: ChatInputCommandInteraction) {
  const id = interaction.options.getInteger('id', true);
  const p = getById(id);
  if (!p || p.guild_id !== interaction.guildId) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Не найдено.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  if (p.author_id !== interaction.user.id) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Только автор может закрыть предсказание.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const outcome = interaction.options.getString('outcome', true);
  const r = resolve(id, outcome);
  await interaction.reply({
    embeds: [
      embeds.success({
        description: `Победил **${outcome}**. Победителей: ${r.winners}, выплачено: **${r.paid}** 💰.`,
      }),
    ],
  });
}

export default command;
