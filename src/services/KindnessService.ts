import type { Client } from 'discord.js';
import { db } from '../database/db.js';
import { addBalance } from '../database/repositories/economy.js';
import { embeds } from '../utils/embeds.js';
import { logger } from '../utils/logger.js';

const COMPLIMENTS = [
  'твой вайб делает сервер лучше',
  'спасибо, что ты есть',
  'твоя активность вдохновляет',
  'продолжай в том же духе',
  'без тебя сервер был бы не таким',
];

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export async function tickKindness(client: Client): Promise<void> {
  const guilds = db
    .prepare<
      [string],
      { guild_id: string }
    >('SELECT DISTINCT guild_id FROM message_stats WHERE date = ?')
    .all(todayKey());
  for (const g of guilds) {
    try {
      const top = db
        .prepare<
          [string, string, number],
          { user_id: string }
        >('SELECT user_id FROM message_stats WHERE guild_id = ? AND date = ? ORDER BY count DESC LIMIT ?')
        .all(g.guild_id, todayKey(), 5);
      if (!top.length) continue;
      const winner = top[Math.floor(Math.random() * top.length)]!;
      const guild = await client.guilds.fetch(g.guild_id).catch(() => null);
      if (!guild) continue;
      const cfg = db
        .prepare<
          [string],
          { welcome_channel_id: string | null }
        >('SELECT welcome_channel_id FROM guilds_config WHERE guild_id = ?')
        .get(g.guild_id);
      if (!cfg?.welcome_channel_id) continue;
      const channel = await guild.channels.fetch(cfg.welcome_channel_id).catch(() => null);
      if (!channel?.isSendable()) continue;

      const reward = 200;
      addBalance(g.guild_id, winner.user_id, reward);
      const compliment = COMPLIMENTS[Math.floor(Math.random() * COMPLIMENTS.length)]!;
      await channel.send({
        embeds: [
          embeds.success({
            title: '🎁 Random Act of Kindness',
            description: `Сегодня немножко добра достаётся <@${winner.user_id}> — ${compliment}.\nПодарок: **${reward}** 💰`,
          }),
        ],
      });
    } catch (err) {
      logger.warn({ err, guild: g.guild_id }, 'kindness tick failed');
    }
  }
}
