import type { Database } from 'better-sqlite3';
import { logger } from '../utils/logger.js';
import { migrations } from './migrations/index.js';

export function runMigrations(db: Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at INTEGER NOT NULL
    )
  `);

  const applied = new Set(
    db
      .prepare<[], { id: number }>('SELECT id FROM schema_migrations')
      .all()
      .map((row) => row.id),
  );

  for (const m of migrations) {
    if (applied.has(m.id)) continue;
    logger.info({ migration: m.name }, 'applying migration');
    const apply = db.transaction(() => {
      db.exec(m.up);
      db.prepare('INSERT INTO schema_migrations (id, name, applied_at) VALUES (?, ?, ?)').run(
        m.id,
        m.name,
        Date.now(),
      );
    });
    apply();
  }
}
