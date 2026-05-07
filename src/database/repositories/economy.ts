import { db } from '../db.js';

export interface EconomyRow {
  guild_id: string;
  user_id: string;
  balance: number;
  last_daily: number;
  last_weekly: number;
  last_work: number;
  last_rob: number;
}

const ensureStmt = db.prepare(
  `INSERT OR IGNORE INTO user_economy (guild_id, user_id, balance) VALUES (?, ?, 0)`,
);
const getStmt = db.prepare<[string, string], EconomyRow>(
  'SELECT * FROM user_economy WHERE guild_id = ? AND user_id = ?',
);

export function ensureUserEconomy(guildId: string, userId: string): EconomyRow {
  ensureStmt.run(guildId, userId);
  return getStmt.get(guildId, userId)!;
}

export function getBalance(guildId: string, userId: string): number {
  return ensureUserEconomy(guildId, userId).balance;
}

export function addBalance(guildId: string, userId: string, amount: number): number {
  ensureUserEconomy(guildId, userId);
  db.prepare(
    'UPDATE user_economy SET balance = balance + ? WHERE guild_id = ? AND user_id = ?',
  ).run(amount, guildId, userId);
  return getStmt.get(guildId, userId)!.balance;
}

export function trySpend(guildId: string, userId: string, amount: number): boolean {
  ensureUserEconomy(guildId, userId);
  const result = db
    .prepare(
      'UPDATE user_economy SET balance = balance - ? WHERE guild_id = ? AND user_id = ? AND balance >= ?',
    )
    .run(amount, guildId, userId, amount);
  return result.changes > 0;
}

export function transfer(
  guildId: string,
  fromUser: string,
  toUser: string,
  amount: number,
): boolean {
  const tx = db.transaction(() => {
    if (!trySpend(guildId, fromUser, amount)) return false;
    addBalance(guildId, toUser, amount);
    return true;
  });
  return tx();
}

export function setCooldown(
  guildId: string,
  userId: string,
  field: 'last_daily' | 'last_weekly' | 'last_work' | 'last_rob',
  ts: number = Date.now(),
): void {
  ensureUserEconomy(guildId, userId);
  db.prepare(`UPDATE user_economy SET ${field} = ? WHERE guild_id = ? AND user_id = ?`).run(
    ts,
    guildId,
    userId,
  );
}

export function leaderboard(guildId: string, limit = 10): EconomyRow[] {
  return db
    .prepare<
      [string, number],
      EconomyRow
    >('SELECT * FROM user_economy WHERE guild_id = ? ORDER BY balance DESC LIMIT ?')
    .all(guildId, limit);
}
