import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { config } from '../config.js';

export type Language = 'ru' | 'en';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.resolve(__dirname, '../../locales');

const cache: Record<Language, Record<string, unknown>> = {
  ru: load('ru'),
  en: load('en'),
};

function load(lang: Language): Record<string, unknown> {
  return JSON.parse(readFileSync(path.join(localesDir, `${lang}.json`), 'utf8'));
}

function lookup(obj: Record<string, unknown>, keyPath: string): string | undefined {
  const parts = keyPath.split('.');
  let cur: unknown = obj;
  for (const p of parts) {
    if (cur && typeof cur === 'object' && p in (cur as Record<string, unknown>)) {
      cur = (cur as Record<string, unknown>)[p];
    } else {
      return undefined;
    }
  }
  return typeof cur === 'string' ? cur : undefined;
}

function format(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, k) => (k in params ? String(params[k]) : `{${k}}`));
}

export function t(
  key: string,
  params?: Record<string, string | number>,
  lang: Language = config.DEFAULT_LANGUAGE,
): string {
  const localized =
    lookup(cache[lang], key) ?? lookup(cache.en, key) ?? lookup(cache.ru, key) ?? key;
  return format(localized, params);
}

export function setLanguage(_lang: Language): void {
  // Reserved for runtime hot-reload of locale files.
}

export const SUPPORTED_LANGUAGES: Language[] = ['ru', 'en'];
