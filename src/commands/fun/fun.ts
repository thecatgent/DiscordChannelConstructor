import { type ChatInputCommandInteraction, MessageFlags, SlashCommandBuilder } from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';

const QUOTES = [
  'Не сравнивай себя с другими — сравнивай со вчерашним собой.',
  'Маленькие шаги ведут к большим переменам.',
  'Лучшее время посадить дерево было 20 лет назад. Второе лучшее — сегодня.',
  'То, что нельзя измерить, нельзя улучшить.',
  'Сделано лучше, чем идеально.',
];

const command: SlashCommand = {
  category: 'fun',
  data: new SlashCommandBuilder()
    .setName('fun')
    .setDescription('Развлечения.')
    .addSubcommand((s) =>
      s
        .setName('8ball')
        .setDescription('Магический шар')
        .addStringOption((o) => o.setName('question').setDescription('Вопрос').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('roll')
        .setDescription('Бросок кубика NdM')
        .addStringOption((o) => o.setName('dice').setDescription('Напр. 1d20').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('coinflip').setDescription('Монетка'))
    .addSubcommand((s) => s.setName('quote').setDescription('Цитата дня'))
    .addSubcommand((s) =>
      s
        .setName('ship')
        .setDescription('% совместимости')
        .addUserOption((o) => o.setName('user1').setDescription('Первый').setRequired(true))
        .addUserOption((o) => o.setName('user2').setDescription('Второй').setRequired(true)),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === '8ball') return ball(interaction);
    if (sub === 'roll') return roll(interaction);
    if (sub === 'coinflip') return coinflip(interaction);
    if (sub === 'quote') return quote(interaction);
    if (sub === 'ship') return ship(interaction);
  },
};

const BALL = [
  'Да',
  'Нет',
  'Возможно',
  'Спроси позже',
  'Точно да',
  'Скорее всего нет',
  'Сомнительно',
  'Без сомнений',
];

async function ball(interaction: ChatInputCommandInteraction) {
  const q = interaction.options.getString('question', true);
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '🎱 8 Ball',
        description: `**${q}**\n\n${BALL[Math.floor(Math.random() * BALL.length)]}`,
      }),
    ],
  });
}

async function roll(interaction: ChatInputCommandInteraction) {
  const dice = interaction.options.getString('dice', true);
  const m = dice.match(/^(\d+)d(\d+)$/i);
  if (!m) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Формат: NdM (например, 1d20).' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const n = Math.min(20, Math.max(1, parseInt(m[1]!, 10)));
  const sides = Math.min(1000, Math.max(2, parseInt(m[2]!, 10)));
  const rolls = Array.from({ length: n }, () => 1 + Math.floor(Math.random() * sides));
  const sum = rolls.reduce((a, b) => a + b, 0);
  await interaction.reply({
    embeds: [
      embeds.info({
        title: `🎲 ${n}d${sides}`,
        description: `Броски: ${rolls.join(', ')}\nСумма: **${sum}**`,
      }),
    ],
  });
}

async function coinflip(interaction: ChatInputCommandInteraction) {
  await interaction.reply({
    embeds: [embeds.info({ title: '🪙', description: Math.random() < 0.5 ? 'Орёл' : 'Решка' })],
  });
}

async function quote(interaction: ChatInputCommandInteraction) {
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '💭 Цитата',
        description: QUOTES[Math.floor(Math.random() * QUOTES.length)]!,
      }),
    ],
  });
}

async function ship(interaction: ChatInputCommandInteraction) {
  const u1 = interaction.options.getUser('user1', true);
  const u2 = interaction.options.getUser('user2', true);
  const seed = (BigInt(u1.id) ^ BigInt(u2.id)).toString(10);
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) & 0xffffffff;
  const pct = Math.abs(h) % 101;
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '💘 Ship',
        description: `<@${u1.id}> + <@${u2.id}> = **${pct}%**`,
      }),
    ],
  });
}

export default command;
