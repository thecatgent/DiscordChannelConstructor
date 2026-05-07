import { db } from '../db.js';

export interface LevelRow {
  guild_id: string;
  user_id: string;
  xp: number;
  level: number;
  last_message_at: number;
  voice_minutes: number;
}

const ensureStmt = db.prepare(
  'INSERT OR IGNORE INTO user_levels (guild_id, user_id, xp, level) VALUES (?, ?, 0, 0)',
);
const getStmt = db.prepare<[string, string], LevelRow>(
  'SELECT * FROM user_levels WHERE guild_id = ? AND user_id = ?',
);

export function xpForLevel(level: number): number {
  return 5 * level * level + 50 * level + 100;
}

export function levelFromXp(xp: number): number {
  let level = 0;
  let needed = xpForLevel(level);
  let total = 0;
  while (total + needed <= xp) {
    total += needed;
    level++;
    needed = xpForLevel(level);
  }
  return level;
}

export function getOrCreate(guildId: string, userId: string): LevelRow {
  ensureStmt.run(guildId, userId);
  return getStmt.get(guildId, userId)!;
}

export interface AddXpResult {
  before: LevelRow;
  after: LevelRow;
  leveledUp: boolean;
}

export function addXp(guildId: string, userId: string, amount: number): AddXpResult {
  const before = getOrCreate(guildId, userId);
  const newXp = before.xp + amount;
  const newLevel = levelFromXp(newXp);
  db.prepare(
    'UPDATE user_levels SET xp = ?, level = ?, last_message_at = ? WHERE guild_id = ? AND user_id = ?',
  ).run(newXp, newLevel, Date.now(), guildId, userId);
  const after = getStmt.get(guildId, userId)!;
  return { before, after, leveledUp: newLevel > before.level };
}

export function setXp(guildId: string, userId: string, xp: number): LevelRow {
  getOrCreate(guildId, userId);
  const level = levelFromXp(xp);
  db.prepare('UPDATE user_levels SET xp = ?, level = ? WHERE guild_id = ? AND user_id = ?').run(
    xp,
    level,
    guildId,
    userId,
  );
  return getStmt.get(guildId, userId)!;
}

export function leaderboard(guildId: string, limit = 10): LevelRow[] {
  return db
    .prepare<
      [string, number],
      LevelRow
    >('SELECT * FROM user_levels WHERE guild_id = ? ORDER BY xp DESC LIMIT ?')
    .all(guildId, limit);
}

export function addLevelReward(guildId: string, level: number, roleId: string): void {
  db.prepare(
    'INSERT OR REPLACE INTO level_rewards (guild_id, level, role_id) VALUES (?, ?, ?)',
  ).run(guildId, level, roleId);
}

export function listLevelRewards(guildId: string): { level: number; role_id: string }[] {
  return db
    .prepare<
      [string],
      { level: number; role_id: string }
    >('SELECT level, role_id FROM level_rewards WHERE guild_id = ? ORDER BY level')
    .all(guildId);
}

export function getLevelReward(guildId: string, level: number): { role_id: string } | undefined {
  return db
    .prepare<
      [string, number],
      { role_id: string }
    >('SELECT role_id FROM level_rewards WHERE guild_id = ? AND level = ?')
    .get(guildId, level);
}
