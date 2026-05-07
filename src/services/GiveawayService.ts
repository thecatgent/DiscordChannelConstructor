import type { Client } from 'discord.js';
import { db } from '../database/db.js';
import { embeds } from '../utils/embeds.js';
import { logger } from '../utils/logger.js';

interface GiveawayRow {
  id: number;
  guild_id: string;
  channel_id: string;
  message_id: string | null;
  prize: string;
  winners: number;
  ends_at: number;
  ended: number;
  host_id: string;
}

export function createGiveaway(input: {
  guildId: string;
  channelId: string;
  prize: string;
  winners: number;
  endsAt: number;
  hostId: string;
}): number {
  const r = db
    .prepare(
      `INSERT INTO giveaways (guild_id, channel_id, prize, winners, ends_at, host_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
    )
    .run(input.guildId, input.channelId, input.prize, input.winners, input.endsAt, input.hostId);
  return Number(r.lastInsertRowid);
}

export function attachMessage(id: number, messageId: string): void {
  db.prepare('UPDATE giveaways SET message_id = ? WHERE id = ?').run(messageId, id);
}

export function listActive(guildId: string): GiveawayRow[] {
  return db
    .prepare<
      [string],
      GiveawayRow
    >('SELECT * FROM giveaways WHERE guild_id = ? AND ended = 0 ORDER BY ends_at')
    .all(guildId);
}

export function addEntry(giveawayId: number, userId: string): boolean {
  return (
    db
      .prepare('INSERT OR IGNORE INTO giveaway_entries (giveaway_id, user_id) VALUES (?, ?)')
      .run(giveawayId, userId).changes > 0
  );
}

function pickWinners(giveawayId: number, count: number): string[] {
  const all = db
    .prepare<
      [number],
      { user_id: string }
    >('SELECT user_id FROM giveaway_entries WHERE giveaway_id = ?')
    .all(giveawayId);
  if (all.length === 0) return [];
  const shuffled = [...all].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((r) => r.user_id);
}

export async function endGiveaway(client: Client, row: GiveawayRow): Promise<void> {
  const winners = pickWinners(row.id, row.winners);
  db.prepare('UPDATE giveaways SET ended = 1 WHERE id = ?').run(row.id);

  try {
    const channel = await client.channels.fetch(row.channel_id).catch(() => null);
    if (channel?.isSendable()) {
      await channel.send({
        embeds: [
          embeds.success({
            title: '🎉 Розыгрыш завершён',
            description: winners.length
              ? `Приз: **${row.prize}**\nПобедители: ${winners.map((id) => `<@${id}>`).join(', ')}`
              : `Никто не участвовал. Приз: **${row.prize}**`,
          }),
        ],
      });
    }
  } catch (err) {
    logger.warn({ err, id: row.id }, 'giveaway announce failed');
  }
}

export async function tickGiveaways(client: Client): Promise<void> {
  const due = db
    .prepare<
      [number],
      GiveawayRow
    >('SELECT * FROM giveaways WHERE ended = 0 AND ends_at <= ? LIMIT 50')
    .all(Date.now());
  for (const row of due) await endGiveaway(client, row);
}
