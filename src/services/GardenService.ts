import { db } from '../database/db.js';

const STAGES = ['🌱', '🌿', '🌳', '🌳🌸', '🌳🌸🍎'];

interface GardenRow {
  guild_id: string;
  user_id: string;
  plant_type: string;
  growth_stage: number;
  last_watered_at: number;
}

const ensureStmt = db.prepare(
  'INSERT OR IGNORE INTO user_garden (guild_id, user_id, plant_type, growth_stage, last_watered_at) VALUES (?, ?, ?, 0, 0)',
);
const getStmt = db.prepare<[string, string], GardenRow>(
  'SELECT * FROM user_garden WHERE guild_id = ? AND user_id = ?',
);

export function ensurePlant(guildId: string, userId: string): GardenRow {
  ensureStmt.run(guildId, userId, 'oak');
  return getStmt.get(guildId, userId)!;
}

export function water(
  guildId: string,
  userId: string,
): { stage: number; emoji: string; grew: boolean } {
  const row = ensurePlant(guildId, userId);
  const now = Date.now();
  const grew = now - row.last_watered_at >= 6 * 3600_000 && row.growth_stage < STAGES.length - 1;
  const newStage = grew ? row.growth_stage + 1 : row.growth_stage;
  db.prepare(
    'UPDATE user_garden SET growth_stage = ?, last_watered_at = ? WHERE guild_id = ? AND user_id = ?',
  ).run(newStage, now, guildId, userId);
  return { stage: newStage, emoji: STAGES[newStage]!, grew };
}

export function listGarden(guildId: string): GardenRow[] {
  return db
    .prepare<
      [string],
      GardenRow
    >('SELECT * FROM user_garden WHERE guild_id = ? ORDER BY growth_stage DESC LIMIT 30')
    .all(guildId);
}

export function emojiFor(stage: number): string {
  return STAGES[Math.min(stage, STAGES.length - 1)]!;
}
