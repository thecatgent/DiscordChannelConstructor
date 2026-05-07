import type { Client } from 'discord.js';
import { db } from '../database/db.js';
import { logger } from '../utils/logger.js';

interface QuietRow {
  guild_id: string;
  from_hour: number;
  to_hour: number;
  active: number;
}

export function setQuiet(guildId: string, fromHour: number, toHour: number): void {
  db.prepare(
    'INSERT OR REPLACE INTO quiet_schedule (guild_id, from_hour, to_hour, active) VALUES (?, ?, ?, 0)',
  ).run(guildId, fromHour, toHour);
}

export function getQuiet(guildId: string): QuietRow | undefined {
  return db
    .prepare<[string], QuietRow>('SELECT * FROM quiet_schedule WHERE guild_id = ?')
    .get(guildId);
}

function inWindow(now: Date, from: number, to: number): boolean {
  const h = now.getHours();
  if (from === to) return false;
  if (from < to) return h >= from && h < to;
  return h >= from || h < to;
}

export async function tickQuiet(client: Client): Promise<void> {
  const rows = db.prepare<[], QuietRow>('SELECT * FROM quiet_schedule').all();
  const now = new Date();
  for (const r of rows) {
    const shouldBeActive = inWindow(now, r.from_hour, r.to_hour);
    if (shouldBeActive === !!r.active) continue;
    db.prepare('UPDATE quiet_schedule SET active = ? WHERE guild_id = ?').run(
      shouldBeActive ? 1 : 0,
      r.guild_id,
    );
    try {
      const guild = await client.guilds.fetch(r.guild_id).catch(() => null);
      if (!guild) continue;
      for (const channel of guild.channels.cache.values()) {
        if (!('setRateLimitPerUser' in channel)) continue;
        await channel.setRateLimitPerUser(shouldBeActive ? 30 : 0).catch(() => undefined);
      }
    } catch (err) {
      logger.warn({ err, guild: r.guild_id }, 'quiet tick failed');
    }
  }
}
