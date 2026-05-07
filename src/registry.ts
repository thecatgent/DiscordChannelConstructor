import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import type { Collection } from 'discord.js';
import type { SlashCommand } from './types/command.js';
import type { EventHandler } from './types/event.js';
import type { ButtonHandler, ModalHandler, SelectMenuHandler } from './types/interaction.js';
import { logger } from './utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function walk(dir: string, exts = ['.ts', '.js']): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const s = statSync(full);
    if (s.isDirectory()) out.push(...walk(full, exts));
    else if (exts.some((e) => entry.endsWith(e)) && !entry.endsWith('.d.ts')) out.push(full);
  }
  return out;
}

export async function loadCommands(
  collection: Collection<string, SlashCommand>,
): Promise<SlashCommand[]> {
  const commandsDir = path.resolve(__dirname, 'commands');
  const files = walk(commandsDir);
  const loaded: SlashCommand[] = [];
  for (const file of files) {
    try {
      const mod = await import(pathToFileURL(file).href);
      const cmd: SlashCommand | undefined = mod.default;
      if (!cmd?.data?.name) continue;
      collection.set(cmd.data.name, cmd);
      loaded.push(cmd);
    } catch (err) {
      logger.error({ err, file }, 'failed to load command');
    }
  }
  logger.info({ count: loaded.length }, 'commands loaded');
  return loaded;
}

export interface InteractionHandlers {
  buttons: ButtonHandler[];
  selects: SelectMenuHandler[];
  modals: ModalHandler[];
}

export async function loadInteractions(): Promise<InteractionHandlers> {
  const dirs = ['buttons', 'selectMenus', 'modals'] as const;
  const handlers: InteractionHandlers = { buttons: [], selects: [], modals: [] };
  for (const dir of dirs) {
    const fullDir = path.resolve(__dirname, 'interactions', dir);
    let files: string[];
    try {
      files = walk(fullDir);
    } catch {
      continue;
    }
    for (const file of files) {
      try {
        const mod = await import(pathToFileURL(file).href);
        const handler = mod.default;
        if (!handler) continue;
        if (dir === 'buttons') handlers.buttons.push(handler);
        else if (dir === 'selectMenus') handlers.selects.push(handler);
        else handlers.modals.push(handler);
      } catch (err) {
        logger.error({ err, file }, 'failed to load interaction handler');
      }
    }
  }
  logger.info(
    {
      buttons: handlers.buttons.length,
      selects: handlers.selects.length,
      modals: handlers.modals.length,
    },
    'interaction handlers loaded',
  );
  return handlers;
}

export async function loadEvents(): Promise<EventHandler[]> {
  const eventsDir = path.resolve(__dirname, 'events');
  const files = walk(eventsDir);
  const events: EventHandler[] = [];
  for (const file of files) {
    try {
      const mod = await import(pathToFileURL(file).href);
      const ev = mod.default;
      if (!ev?.name || !ev?.execute) continue;
      events.push(ev);
    } catch (err) {
      logger.error({ err, file }, 'failed to load event');
    }
  }
  logger.info({ count: events.length }, 'events loaded');
  return events;
}
