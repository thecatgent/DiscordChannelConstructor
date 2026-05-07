import {
  addBalance,
  ensureUserEconomy,
  getBalance,
  setCooldown,
  trySpend,
} from '../database/repositories/economy.js';

const DAILY_MS = 24 * 60 * 60 * 1000;
const WEEKLY_MS = 7 * DAILY_MS;
const WORK_MS = 60 * 60 * 1000;
const ROB_MS = 6 * 60 * 60 * 1000;

export interface ClaimResult {
  ok: boolean;
  amount?: number;
  nextAt?: number;
}

export function claimDaily(guildId: string, userId: string): ClaimResult {
  const row = ensureUserEconomy(guildId, userId);
  const now = Date.now();
  if (now - row.last_daily < DAILY_MS) {
    return { ok: false, nextAt: row.last_daily + DAILY_MS };
  }
  const amount = 200 + Math.floor(Math.random() * 100);
  addBalance(guildId, userId, amount);
  setCooldown(guildId, userId, 'last_daily', now);
  return { ok: true, amount };
}

export function claimWeekly(guildId: string, userId: string): ClaimResult {
  const row = ensureUserEconomy(guildId, userId);
  const now = Date.now();
  if (now - row.last_weekly < WEEKLY_MS) {
    return { ok: false, nextAt: row.last_weekly + WEEKLY_MS };
  }
  const amount = 1500 + Math.floor(Math.random() * 500);
  addBalance(guildId, userId, amount);
  setCooldown(guildId, userId, 'last_weekly', now);
  return { ok: true, amount };
}

export function doWork(guildId: string, userId: string): ClaimResult {
  const row = ensureUserEconomy(guildId, userId);
  const now = Date.now();
  if (now - row.last_work < WORK_MS) {
    return { ok: false, nextAt: row.last_work + WORK_MS };
  }
  const amount = 50 + Math.floor(Math.random() * 150);
  addBalance(guildId, userId, amount);
  setCooldown(guildId, userId, 'last_work', now);
  return { ok: true, amount };
}

export interface RobResult {
  ok: boolean;
  amount?: number;
  failed?: 'cooldown' | 'success_but_caught' | 'no_money' | 'self';
  nextAt?: number;
}

export function tryRob(guildId: string, robberId: string, victimId: string): RobResult {
  if (robberId === victimId) return { ok: false, failed: 'self' };
  const row = ensureUserEconomy(guildId, robberId);
  const now = Date.now();
  if (now - row.last_rob < ROB_MS) {
    return { ok: false, failed: 'cooldown', nextAt: row.last_rob + ROB_MS };
  }
  setCooldown(guildId, robberId, 'last_rob', now);
  const victimBalance = getBalance(guildId, victimId);
  if (victimBalance < 100) return { ok: false, failed: 'no_money' };

  if (Math.random() < 0.5) {
    const fine = Math.min(getBalance(guildId, robberId), 200);
    if (fine > 0) trySpend(guildId, robberId, fine);
    return { ok: false, failed: 'success_but_caught', amount: fine };
  }
  const stolen = Math.floor(victimBalance * (0.05 + Math.random() * 0.15));
  if (!trySpend(guildId, victimId, stolen)) return { ok: false, failed: 'no_money' };
  addBalance(guildId, robberId, stolen);
  return { ok: true, amount: stolen };
}

export function gamble(
  guildId: string,
  userId: string,
  amount: number,
): { ok: true; won: boolean; delta: number } | { ok: false } {
  if (!trySpend(guildId, userId, amount)) return { ok: false };
  if (Math.random() < 0.45) {
    const win = amount * 2;
    addBalance(guildId, userId, win);
    return { ok: true, won: true, delta: amount };
  }
  return { ok: true, won: false, delta: -amount };
}
