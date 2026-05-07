import type { Client } from 'discord.js';
import { db } from '../database/db.js';
import { embeds } from '../utils/embeds.js';
import { logger } from '../utils/logger.js';

export function setBirthday(guildId: string, userId: string, date: string): void {
  db.prepare('INSERT OR REPLACE INTO birthdays (guild_id, user_id, date) VALUES (?, ?, ?)').run(
    guildId,
    userId,
    date,
  );
}

export function removeBirthday(guildId: string, userId: string): void {
  db.prepare('DELETE FROM birthdays WHERE guild_id = ? AND user_id = ?').run(guildId, userId);
}

export function listBirthdays(guildId: string): { user_id: string; date: string }[] {
  return db
    .prepare<
      [string],
      { user_id: string; date: string }
    >('SELECT user_id, date FROM birthdays WHERE guild_id = ?')
    .all(guildId);
}

export async function tickBirthdays(client: Client): Promise<void> {
  const today = new Date();
  const md = `${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  const rows = db
    .prepare<
      [],
      { guild_id: string; user_id: string; date: string }
    >('SELECT guild_id, user_id, date FROM birthdays')
    .all();

  for (const row of rows) {
    if (!row.date.endsWith(md)) continue;
    try {
      const guild = await client.guilds.fetch(row.guild_id).catch(() => null);
      if (!guild) continue;
      const cfg = db
        .prepare<
          [string],
          { welcome_channel_id: string | null }
        >('SELECT welcome_channel_id FROM guilds_config WHERE guild_id = ?')
        .get(row.guild_id);
      const channelId = cfg?.welcome_channel_id;
      if (!channelId) continue;
      const channel = await guild.channels.fetch(channelId).catch(() => null);
      if (!channel?.isSendable()) continue;
      await channel.send({
        content: `🎂 <@${row.user_id}>`,
        embeds: [
          embeds.success({
            title: '🎂 С Днём Рождения!',
            description: `Поздравляем <@${row.user_id}> с праздником! 🎉`,
          }),
        ],
      });
    } catch (err) {
      logger.warn({ err, row }, 'birthday delivery failed');
    }
  }
}
