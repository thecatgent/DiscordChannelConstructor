import type { Guild } from 'discord.js';
import { db } from '../database/db.js';
import { snapshotGuild } from './ServerBuilder.js';

export interface BackupRow {
  id: number;
  guild_id: string;
  name: string;
  snapshot_json: string;
  created_at: number;
}

export async function createBackup(guild: Guild, name?: string): Promise<BackupRow> {
  const snapshot = await snapshotGuild(guild);
  const finalName = name ?? `backup-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  const r = db
    .prepare('INSERT INTO backups (guild_id, name, snapshot_json, created_at) VALUES (?, ?, ?, ?)')
    .run(guild.id, finalName, JSON.stringify(snapshot), Date.now());
  return getById(Number(r.lastInsertRowid))!;
}

export function listBackups(guildId: string): BackupRow[] {
  return db
    .prepare<
      [string],
      BackupRow
    >('SELECT * FROM backups WHERE guild_id = ? ORDER BY created_at DESC')
    .all(guildId);
}

export function getById(id: number): BackupRow | undefined {
  return db.prepare<[number], BackupRow>('SELECT * FROM backups WHERE id = ?').get(id);
}

export function deleteBackup(guildId: string, id: number): boolean {
  return (
    db.prepare('DELETE FROM backups WHERE guild_id = ? AND id = ?').run(guildId, id).changes > 0
  );
}

export interface BackupSnapshot {
  channels: { id: string; name: string; type: number; parentId: string | null; position: number }[];
  roles: {
    id: string;
    name: string;
    color: number;
    permissions: string;
    position: number;
    hoist: boolean;
    mentionable: boolean;
  }[];
  capturedAt: number;
}

export function parseSnapshot(row: BackupRow): BackupSnapshot {
  return JSON.parse(row.snapshot_json);
}
