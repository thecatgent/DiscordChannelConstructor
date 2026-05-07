import Database from 'better-sqlite3';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';
import { runMigrations } from './migrate.js';

mkdirSync(path.dirname(config.DATABASE_PATH), { recursive: true });

export const db = new Database(config.DATABASE_PATH);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.pragma('synchronous = NORMAL');

logger.info({ path: config.DATABASE_PATH }, 'database opened');

runMigrations(db);

export function closeDatabase(): void {
  try {
    db.close();
  } catch (err) {
    logger.error({ err }, 'error closing database');
  }
}
