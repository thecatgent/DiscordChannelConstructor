import { db } from '../db.js';

export interface InternalGuildRow {
  id: number;
  guild_id: string;
  name: string;
  leader_id: string;
  color: string | null;
  emoji: string | null;
  role_id: string | null;
  category_id: string | null;
  text_channel_id: string | null;
  voice_channel_id: string | null;
  treasury: number;
  level: number;
  xp: number;
  created_at: number;
}

export interface InternalGuildMemberRow {
  guild_id: string;
  user_id: string;
  internal_guild_id: number;
  joined_at: number;
}

export function createGuild(input: {
  guildId: string;
  name: string;
  leaderId: string;
  color: string;
  emoji: string;
  roleId: string;
  categoryId: string;
  textChannelId: string;
  voiceChannelId: string;
}): InternalGuildRow {
  const insert = db.prepare(`
    INSERT INTO internal_guilds (
      guild_id, name, leader_id, color, emoji, role_id, category_id,
      text_channel_id, voice_channel_id, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const result = insert.run(
    input.guildId,
    input.name,
    input.leaderId,
    input.color,
    input.emoji,
    input.roleId,
    input.categoryId,
    input.textChannelId,
    input.voiceChannelId,
    Date.now(),
  );
  return getById(Number(result.lastInsertRowid))!;
}

export function getById(id: number): InternalGuildRow | undefined {
  return db
    .prepare<[number], InternalGuildRow>('SELECT * FROM internal_guilds WHERE id = ?')
    .get(id);
}

export function getByName(guildId: string, name: string): InternalGuildRow | undefined {
  return db
    .prepare<
      [string, string],
      InternalGuildRow
    >('SELECT * FROM internal_guilds WHERE guild_id = ? AND name = ? COLLATE NOCASE')
    .get(guildId, name);
}

export function listGuilds(guildId: string): InternalGuildRow[] {
  return db
    .prepare<
      [string],
      InternalGuildRow
    >('SELECT * FROM internal_guilds WHERE guild_id = ? ORDER BY level DESC, treasury DESC')
    .all(guildId);
}

export function getMember(guildId: string, userId: string): InternalGuildMemberRow | undefined {
  return db
    .prepare<
      [string, string],
      InternalGuildMemberRow
    >('SELECT * FROM internal_guild_members WHERE guild_id = ? AND user_id = ?')
    .get(guildId, userId);
}

export function addMember(guildId: string, userId: string, internalGuildId: number): void {
  db.prepare(
    'INSERT OR REPLACE INTO internal_guild_members (guild_id, user_id, internal_guild_id, joined_at) VALUES (?, ?, ?, ?)',
  ).run(guildId, userId, internalGuildId, Date.now());
}

export function removeMember(guildId: string, userId: string): void {
  db.prepare('DELETE FROM internal_guild_members WHERE guild_id = ? AND user_id = ?').run(
    guildId,
    userId,
  );
}

export function listMembers(internalGuildId: number): InternalGuildMemberRow[] {
  return db
    .prepare<
      [number],
      InternalGuildMemberRow
    >('SELECT * FROM internal_guild_members WHERE internal_guild_id = ?')
    .all(internalGuildId);
}

export function deposit(internalGuildId: number, amount: number): number {
  db.prepare('UPDATE internal_guilds SET treasury = treasury + ? WHERE id = ?').run(
    amount,
    internalGuildId,
  );
  return getById(internalGuildId)!.treasury;
}

export function addGuildXp(internalGuildId: number, amount: number): InternalGuildRow {
  db.prepare('UPDATE internal_guilds SET xp = xp + ? WHERE id = ?').run(amount, internalGuildId);
  return getById(internalGuildId)!;
}

export function setLevel(internalGuildId: number, level: number): void {
  db.prepare('UPDATE internal_guilds SET level = ? WHERE id = ?').run(level, internalGuildId);
}

export function deleteGuild(internalGuildId: number): void {
  db.prepare('DELETE FROM internal_guild_members WHERE internal_guild_id = ?').run(internalGuildId);
  db.prepare('DELETE FROM internal_guilds WHERE id = ?').run(internalGuildId);
}

export function setLeader(internalGuildId: number, leaderId: string): void {
  db.prepare('UPDATE internal_guilds SET leader_id = ? WHERE id = ?').run(
    leaderId,
    internalGuildId,
  );
}

export function rename(internalGuildId: number, name: string): void {
  db.prepare('UPDATE internal_guilds SET name = ? WHERE id = ?').run(name, internalGuildId);
}

export function recolor(internalGuildId: number, color: string): void {
  db.prepare('UPDATE internal_guilds SET color = ? WHERE id = ?').run(color, internalGuildId);
}

export function memberCount(internalGuildId: number): number {
  return (
    db
      .prepare<
        [number],
        { c: number }
      >('SELECT COUNT(*) as c FROM internal_guild_members WHERE internal_guild_id = ?')
      .get(internalGuildId)?.c ?? 0
  );
}
