import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  ComponentType,
  MessageFlags,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';

const command: SlashCommand = {
  category: 'unique',
  data: new SlashCommandBuilder()
    .setName('game')
    .setDescription('Мини-игры.')
    .addSubcommand((s) =>
      s
        .setName('rps')
        .setDescription('Камень-ножницы-бумага против бота')
        .addStringOption((o) =>
          o
            .setName('choice')
            .setDescription('Выбор')
            .addChoices(
              { name: '🪨 Камень', value: 'rock' },
              { name: '✂️ Ножницы', value: 'scissors' },
              { name: '📄 Бумага', value: 'paper' },
            )
            .setRequired(true),
        ),
    )
    .addSubcommand((s) =>
      s
        .setName('tictactoe')
        .setDescription('Крестики-нолики (одиночная сессия)')
        .addUserOption((o) => o.setName('opponent').setDescription('Соперник').setRequired(true)),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'rps') return rps(interaction);
    if (sub === 'tictactoe') return tictactoe(interaction);
  },
};

async function rps(interaction: ChatInputCommandInteraction) {
  const player = interaction.options.getString('choice', true);
  const choices = ['rock', 'scissors', 'paper'] as const;
  const bot = choices[Math.floor(Math.random() * 3)]!;
  const result =
    player === bot
      ? 'Ничья'
      : (player === 'rock' && bot === 'scissors') ||
          (player === 'scissors' && bot === 'paper') ||
          (player === 'paper' && bot === 'rock')
        ? 'Победа!'
        : 'Поражение';
  await interaction.reply({
    embeds: [
      embeds.info({
        title: '✂️ RPS',
        description: `Ты: \`${player}\`\nБот: \`${bot}\`\n\n**${result}**`,
      }),
    ],
  });
}

const EMPTY = '⬜';

async function tictactoe(interaction: ChatInputCommandInteraction) {
  const opponent = interaction.options.getUser('opponent', true);
  if (opponent.bot || opponent.id === interaction.user.id) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Выбери реального соперника.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }

  const board: string[] = Array(9).fill(EMPTY);
  const symbols = ['❌', '⭕'];
  const players = [interaction.user.id, opponent.id];
  let turn = 0;

  function rows(): ActionRowBuilder<ButtonBuilder>[] {
    const rs: ActionRowBuilder<ButtonBuilder>[] = [];
    for (let r = 0; r < 3; r++) {
      const row = new ActionRowBuilder<ButtonBuilder>();
      for (let c = 0; c < 3; c++) {
        const i = r * 3 + c;
        row.addComponents(
          new ButtonBuilder()
            .setCustomId(`ttt:${i}`)
            .setLabel(board[i]!)
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(board[i] !== EMPTY),
        );
      }
      rs.push(row);
    }
    return rs;
  }

  function checkWinner(): string | null {
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];
    for (const [a, b, c] of lines) {
      if (board[a!] !== EMPTY && board[a!] === board[b!] && board[a!] === board[c!]) {
        return board[a!]!;
      }
    }
    if (board.every((b) => b !== EMPTY)) return 'draw';
    return null;
  }

  const reply = await interaction.reply({
    embeds: [
      embeds.info({
        title: '⭕❌ Крестики-нолики',
        description: `Ход: <@${players[turn]}> (${symbols[turn]})`,
      }),
    ],
    components: rows(),
    fetchReply: true,
  });

  const collector = reply.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: 5 * 60_000,
    filter: (i) => players.includes(i.user.id),
  });

  collector.on('collect', async (i) => {
    if (i.user.id !== players[turn]) {
      await i.reply({
        embeds: [embeds.error({ description: 'Не твой ход.' })],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }
    const idx = parseInt(i.customId.split(':')[1]!, 10);
    if (board[idx] !== EMPTY) return;
    board[idx] = symbols[turn]!;
    const winner = checkWinner();
    if (winner) {
      collector.stop('done');
      await i.update({
        embeds: [
          embeds.success({
            title: '⭕❌ Игра окончена',
            description:
              winner === 'draw'
                ? 'Ничья!'
                : `Победил <@${players[winner === symbols[0] ? 0 : 1]}> (${winner})`,
          }),
        ],
        components: rows(),
      });
      return;
    }
    turn = 1 - turn;
    await i.update({
      embeds: [
        embeds.info({
          title: '⭕❌ Крестики-нолики',
          description: `Ход: <@${players[turn]}> (${symbols[turn]})`,
        }),
      ],
      components: rows(),
    });
  });

  collector.on('end', async () => {
    try {
      await interaction.editReply({ components: [] });
    } catch {
      /* */
    }
  });
}

export default command;
