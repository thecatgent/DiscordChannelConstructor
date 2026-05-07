import type { Client } from 'discord.js';
import { db } from '../database/db.js';
import { embeds } from '../utils/embeds.js';
import { logger } from '../utils/logger.js';

interface ReminderRow {
  id: number;
  user_id: string;
  guild_id: string | null;
  channel_id: string;
  message: string;
  remind_at: number;
}

export async function tickReminders(client: Client): Promise<void> {
  const rows = db
    .prepare<[number], ReminderRow>('SELECT * FROM reminders WHERE remind_at <= ? LIMIT 50')
    .all(Date.now());
  for (const row of rows) {
    try {
      const channel = await client.channels.fetch(row.channel_id).catch(() => null);
      if (channel?.isSendable()) {
        await channel.send({
          content: `<@${row.user_id}>`,
          embeds: [embeds.info({ title: '⏰ Напоминание', description: row.message })],
        });
      } else {
        const user = await client.users.fetch(row.user_id).catch(() => null);
        if (user) {
          await user
            .send({ embeds: [embeds.info({ title: '⏰ Напоминание', description: row.message })] })
            .catch(() => undefined);
        }
      }
    } catch (err) {
      logger.warn({ err, id: row.id }, 'reminder delivery failed');
    } finally {
      db.prepare('DELETE FROM reminders WHERE id = ?').run(row.id);
    }
  }
}
