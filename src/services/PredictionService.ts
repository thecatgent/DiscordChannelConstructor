import { db } from '../database/db.js';
import { addBalance, trySpend } from '../database/repositories/economy.js';

interface PredictionRow {
  id: number;
  guild_id: string;
  author_id: string;
  question: string;
  options_json: string;
  ends_at: number;
  resolved: number;
  outcome: string | null;
}

export function createPrediction(input: {
  guildId: string;
  authorId: string;
  question: string;
  options: string[];
  endsAt: number;
}): PredictionRow {
  const r = db
    .prepare(
      'INSERT INTO predictions (guild_id, author_id, question, options_json, ends_at) VALUES (?, ?, ?, ?, ?)',
    )
    .run(
      input.guildId,
      input.authorId,
      input.question,
      JSON.stringify(input.options),
      input.endsAt,
    );
  return getById(Number(r.lastInsertRowid))!;
}

export function getById(id: number): PredictionRow | undefined {
  return db.prepare<[number], PredictionRow>('SELECT * FROM predictions WHERE id = ?').get(id);
}

export function listOpen(guildId: string): PredictionRow[] {
  return db
    .prepare<
      [string],
      PredictionRow
    >('SELECT * FROM predictions WHERE guild_id = ? AND resolved = 0 ORDER BY ends_at')
    .all(guildId);
}

export function placeBet(
  predictionId: number,
  userId: string,
  guildId: string,
  option: string,
  amount: number,
): boolean {
  const p = getById(predictionId);
  if (!p || p.resolved) return false;
  const options: string[] = JSON.parse(p.options_json);
  if (!options.includes(option)) return false;
  if (!trySpend(guildId, userId, amount)) return false;
  db.prepare(
    'INSERT OR REPLACE INTO prediction_bets (prediction_id, user_id, option, amount) VALUES (?, ?, ?, ?)',
  ).run(predictionId, userId, option, amount);
  return true;
}

export function resolve(predictionId: number, outcome: string): { paid: number; winners: number } {
  const p = getById(predictionId);
  if (!p || p.resolved) return { paid: 0, winners: 0 };
  const bets = db
    .prepare<
      [number],
      { user_id: string; option: string; amount: number }
    >('SELECT user_id, option, amount FROM prediction_bets WHERE prediction_id = ?')
    .all(predictionId);
  const winnerBets = bets.filter((b) => b.option === outcome);
  const totalPool = bets.reduce((s, b) => s + b.amount, 0);
  const winnerStake = winnerBets.reduce((s, b) => s + b.amount, 0);

  for (const b of winnerBets) {
    if (winnerStake === 0) continue;
    const payout = Math.floor((b.amount / winnerStake) * totalPool);
    addBalance(p.guild_id, b.user_id, payout);
  }

  db.prepare('UPDATE predictions SET resolved = 1, outcome = ? WHERE id = ?').run(
    outcome,
    predictionId,
  );

  return { paid: totalPool, winners: winnerBets.length };
}
