import { db } from '../db.js';

export interface WarnRow {
  id: number;
  guild_id: string;
  user_id: string;
  moderator_id: string;
  reason: string | null;
  created_at: number;
}

export function addWarn(
  guildId: string,
  userId: string,
  moderatorId: string,
  reason: string | null,
): WarnRow {
  const result = db
    .prepare(
      'INSERT INTO warns (guild_id, user_id, moderator_id, reason, created_at) VALUES (?, ?, ?, ?, ?)',
    )
    .run(guildId, userId, moderatorId, reason, Date.now());
  return db
    .prepare<[number], WarnRow>('SELECT * FROM warns WHERE id = ?')
    .get(Number(result.lastInsertRowid))!;
}

export function listWarns(guildId: string, userId: string): WarnRow[] {
  return db
    .prepare<
      [string, string],
      WarnRow
    >('SELECT * FROM warns WHERE guild_id = ? AND user_id = ? ORDER BY created_at DESC')
    .all(guildId, userId);
}

export function removeWarn(guildId: string, userId: string, id: number): boolean {
  const r = db
    .prepare('DELETE FROM warns WHERE guild_id = ? AND user_id = ? AND id = ?')
    .run(guildId, userId, id);
  return r.changes > 0;
}

export function logAction(
  guildId: string,
  action: string,
  targetId: string,
  moderatorId: string,
  reason: string | null,
): void {
  db.prepare(
    'INSERT INTO mod_logs (guild_id, action, target_id, moderator_id, reason, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  ).run(guildId, action, targetId, moderatorId, reason, Date.now());
}
