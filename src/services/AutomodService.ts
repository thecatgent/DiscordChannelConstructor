import { type Message } from 'discord.js';
import { db } from '../database/db.js';

interface AutomodConfigRow {
  guild_id: string;
  anti_spam_enabled: number;
  anti_spam_threshold: number;
  anti_invite: number;
  anti_link: number;
  anti_caps: number;
  anti_caps_threshold: number;
  anti_raid: number;
  captcha: number;
  blocked_words: string;
}

const getConfigStmt = db.prepare<[string], AutomodConfigRow>(
  'SELECT * FROM automod_config WHERE guild_id = ?',
);

const recentMessages = new Map<string, number[]>();

export function getAutomodConfig(guildId: string): AutomodConfigRow | undefined {
  return getConfigStmt.get(guildId);
}

export function setAutomodFlag(
  guildId: string,
  field: keyof AutomodConfigRow,
  value: number,
): void {
  db.prepare(
    `INSERT INTO automod_config (guild_id, ${field}) VALUES (?, ?)
     ON CONFLICT(guild_id) DO UPDATE SET ${field} = excluded.${field}`,
  ).run(guildId, value);
}

export function getBlockedWords(guildId: string): string[] {
  const row = getConfigStmt.get(guildId);
  if (!row) return [];
  try {
    return JSON.parse(row.blocked_words) as string[];
  } catch {
    return [];
  }
}

export function setBlockedWords(guildId: string, words: string[]): void {
  db.prepare(
    `INSERT INTO automod_config (guild_id, blocked_words) VALUES (?, ?)
     ON CONFLICT(guild_id) DO UPDATE SET blocked_words = excluded.blocked_words`,
  ).run(guildId, JSON.stringify(words));
}

export async function runAutomod(message: Message): Promise<boolean> {
  if (!message.inGuild() || message.author.bot) return false;
  const cfg = getAutomodConfig(message.guild.id);
  if (!cfg) return false;

  if (cfg.anti_invite && /(discord\.gg|discord\.com\/invite)\//i.test(message.content)) {
    await message.delete().catch(() => undefined);
    return true;
  }
  if (cfg.anti_link && /https?:\/\//i.test(message.content)) {
    await message.delete().catch(() => undefined);
    return true;
  }

  if (cfg.anti_caps) {
    const letters = message.content.replace(/[^a-zA-Zа-яА-Я]/g, '');
    if (letters.length >= 10) {
      const upper = letters.replace(/[^A-ZА-Я]/g, '').length;
      if ((upper / letters.length) * 100 >= cfg.anti_caps_threshold) {
        await message.delete().catch(() => undefined);
        return true;
      }
    }
  }

  const blocked = getBlockedWords(message.guild.id);
  if (blocked.length) {
    const text = message.content.toLowerCase();
    if (blocked.some((w) => text.includes(w.toLowerCase()))) {
      await message.delete().catch(() => undefined);
      return true;
    }
  }

  if (cfg.anti_spam_enabled) {
    const key = `${message.guild.id}:${message.author.id}`;
    const now = Date.now();
    const arr = (recentMessages.get(key) ?? []).filter((t) => now - t < 5_000);
    arr.push(now);
    recentMessages.set(key, arr);
    if (arr.length > cfg.anti_spam_threshold) {
      await message.member?.timeout(60_000, 'automod: spam').catch(() => undefined);
      await message.delete().catch(() => undefined);
      recentMessages.delete(key);
      return true;
    }
  }

  return false;
}
