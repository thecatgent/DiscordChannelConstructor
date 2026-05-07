import { db } from '../db.js';
import type { Language } from '../../utils/i18n.js';

export interface GuildConfigRow {
  guild_id: string;
  language: Language;
  welcome_channel_id: string | null;
  welcome_message: string | null;
  welcome_enabled: number;
  logs_channel_id: string | null;
  applied_preset: string | null;
  applied_at: number | null;
  applied_by: string | null;
  autorole_id: string | null;
}

const insertStmt = db.prepare(`
  INSERT OR IGNORE INTO guilds_config (guild_id, language)
  VALUES (?, ?)
`);

const getStmt = db.prepare<[string], GuildConfigRow>(
  'SELECT * FROM guilds_config WHERE guild_id = ?',
);

export function ensureGuildConfig(guildId: string, defaultLang: Language = 'ru'): GuildConfigRow {
  insertStmt.run(guildId, defaultLang);
  return getStmt.get(guildId)!;
}

export function getGuildConfig(guildId: string): GuildConfigRow | undefined {
  return getStmt.get(guildId);
}

export function setGuildLanguage(guildId: string, language: Language): void {
  ensureGuildConfig(guildId);
  db.prepare('UPDATE guilds_config SET language = ? WHERE guild_id = ?').run(language, guildId);
}

export function setWelcomeChannel(guildId: string, channelId: string | null): void {
  ensureGuildConfig(guildId);
  db.prepare('UPDATE guilds_config SET welcome_channel_id = ? WHERE guild_id = ?').run(
    channelId,
    guildId,
  );
}

export function setWelcomeMessage(guildId: string, message: string | null): void {
  ensureGuildConfig(guildId);
  db.prepare('UPDATE guilds_config SET welcome_message = ? WHERE guild_id = ?').run(
    message,
    guildId,
  );
}

export function setWelcomeEnabled(guildId: string, enabled: boolean): void {
  ensureGuildConfig(guildId);
  db.prepare('UPDATE guilds_config SET welcome_enabled = ? WHERE guild_id = ?').run(
    enabled ? 1 : 0,
    guildId,
  );
}

export function setLogsChannel(guildId: string, channelId: string | null): void {
  ensureGuildConfig(guildId);
  db.prepare('UPDATE guilds_config SET logs_channel_id = ? WHERE guild_id = ?').run(
    channelId,
    guildId,
  );
}

export function setAppliedPreset(guildId: string, preset: string, userId: string): void {
  ensureGuildConfig(guildId);
  db.prepare(
    'UPDATE guilds_config SET applied_preset = ?, applied_at = ?, applied_by = ? WHERE guild_id = ?',
  ).run(preset, Date.now(), userId, guildId);
}

export function setAutorole(guildId: string, roleId: string | null): void {
  ensureGuildConfig(guildId);
  db.prepare('UPDATE guilds_config SET autorole_id = ? WHERE guild_id = ?').run(roleId, guildId);
}
