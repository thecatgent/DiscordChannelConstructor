import { db } from '../database/db.js';

const incrementStmt = db.prepare(`
  INSERT INTO message_stats (guild_id, user_id, channel_id, date, count)
  VALUES (?, ?, ?, ?, 1)
  ON CONFLICT(guild_id, user_id, channel_id, date) DO UPDATE SET count = count + 1
`);

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function incrementMessageStat(guildId: string, userId: string, channelId: string): void {
  incrementStmt.run(guildId, userId, channelId, today());
}

export function topUsersByMessages(
  guildId: string,
  days = 7,
  limit = 10,
): { user_id: string; total: number }[] {
  const since = new Date(Date.now() - days * 86400_000).toISOString().slice(0, 10);
  return db
    .prepare<[string, string, number], { user_id: string; total: number }>(
      `SELECT user_id, SUM(count) as total
       FROM message_stats WHERE guild_id = ? AND date >= ?
       GROUP BY user_id ORDER BY total DESC LIMIT ?`,
    )
    .all(guildId, since, limit);
}

export function topChannels(
  guildId: string,
  days = 7,
  limit = 10,
): { channel_id: string; total: number }[] {
  const since = new Date(Date.now() - days * 86400_000).toISOString().slice(0, 10);
  return db
    .prepare<[string, string, number], { channel_id: string; total: number }>(
      `SELECT channel_id, SUM(count) as total
       FROM message_stats WHERE guild_id = ? AND date >= ?
       GROUP BY channel_id ORDER BY total DESC LIMIT ?`,
    )
    .all(guildId, since, limit);
}

export function userStats(
  guildId: string,
  userId: string,
  days = 30,
): { total: number; channels: number } {
  const since = new Date(Date.now() - days * 86400_000).toISOString().slice(0, 10);
  const row = db
    .prepare<[string, string, string], { total: number; channels: number }>(
      `SELECT COALESCE(SUM(count), 0) as total, COUNT(DISTINCT channel_id) as channels
       FROM message_stats WHERE guild_id = ? AND user_id = ? AND date >= ?`,
    )
    .get(guildId, userId, since);
  return row ?? { total: 0, channels: 0 };
}
