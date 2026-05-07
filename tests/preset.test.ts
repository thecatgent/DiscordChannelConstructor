import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PresetSchema } from '../src/presets/schema.js';

describe('presets', () => {
  const presetsDir = path.resolve(__dirname, '../src/presets');
  const files = readdirSync(presetsDir).filter((f) => f.endsWith('.json'));

  it('has at least 10 built-in presets', () => {
    expect(files.length).toBeGreaterThanOrEqual(10);
  });

  for (const file of files) {
    it(`parses ${file}`, () => {
      const raw = JSON.parse(readFileSync(path.join(presetsDir, file), 'utf8'));
      const parsed = PresetSchema.parse(raw);
      expect(parsed.id).toBeTruthy();
      expect(parsed.categories.length).toBeGreaterThan(0);
    });
  }
});
