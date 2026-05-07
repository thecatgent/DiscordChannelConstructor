import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from '../database/db.js';
import { type Preset, PresetSchema } from '../presets/schema.js';
import { logger } from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const presetsDir = path.resolve(__dirname, '../presets');

const builtIn = new Map<string, Preset>();

function loadBuiltIn(): void {
  for (const entry of readdirSync(presetsDir)) {
    if (!entry.endsWith('.json')) continue;
    const full = path.join(presetsDir, entry);
    try {
      const raw = JSON.parse(readFileSync(full, 'utf8'));
      const parsed = PresetSchema.parse(raw);
      builtIn.set(parsed.id, parsed);
    } catch (err) {
      logger.error({ err, file: entry }, 'invalid preset, skipping');
    }
  }
  logger.info({ count: builtIn.size }, 'built-in presets loaded');
}

loadBuiltIn();

export function listBuiltInPresets(): Preset[] {
  return [...builtIn.values()];
}

export function getBuiltInPreset(id: string): Preset | undefined {
  return builtIn.get(id);
}

export function listCustomPresets(guildId: string): { id: number; name: string }[] {
  return db
    .prepare<
      [string],
      { id: number; name: string }
    >('SELECT id, name FROM custom_presets WHERE guild_id = ? ORDER BY created_at DESC')
    .all(guildId);
}

export function saveCustomPreset(guildId: string, authorId: string, preset: Preset): void {
  const json = JSON.stringify(preset);
  db.prepare(
    `INSERT INTO custom_presets (guild_id, name, json_data, author_id, created_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(guild_id, name) DO UPDATE SET json_data = excluded.json_data`,
  ).run(guildId, preset.name, json, authorId, Date.now());
}

export function getCustomPreset(guildId: string, name: string): Preset | undefined {
  const row = db
    .prepare<
      [string, string],
      { json_data: string }
    >('SELECT json_data FROM custom_presets WHERE guild_id = ? AND name = ?')
    .get(guildId, name);
  if (!row) return undefined;
  try {
    return PresetSchema.parse(JSON.parse(row.json_data));
  } catch (err) {
    logger.warn({ err, name }, 'failed to parse custom preset');
    return undefined;
  }
}

export function deleteCustomPreset(guildId: string, name: string): boolean {
  const r = db
    .prepare('DELETE FROM custom_presets WHERE guild_id = ? AND name = ?')
    .run(guildId, name);
  return r.changes > 0;
}

export function findPreset(guildId: string, idOrName: string): Preset | undefined {
  return getBuiltInPreset(idOrName) ?? getCustomPreset(guildId, idOrName);
}

export function parsePresetJson(input: string): Preset {
  return PresetSchema.parse(JSON.parse(input));
}
