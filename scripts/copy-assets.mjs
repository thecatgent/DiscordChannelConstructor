import { cpSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();

mkdirSync(path.join(root, 'dist/presets'), { recursive: true });
cpSync(path.join(root, 'src/presets'), path.join(root, 'dist/presets'), {
  recursive: true,
  filter: (src) => src.endsWith('.json') || !src.includes('.'),
});

mkdirSync(path.join(root, 'dist/locales'), { recursive: true });
cpSync(path.join(root, 'locales'), path.join(root, 'dist/locales'), { recursive: true });

console.log('Assets copied to dist/');
