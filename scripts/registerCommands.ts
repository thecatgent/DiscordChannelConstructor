import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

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

async function main() {
  const token = process.env.DISCORD_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID;
  if (!token || !clientId) {
    console.error('DISCORD_TOKEN and DISCORD_CLIENT_ID are required.');
    process.exit(1);
  }

  const commandsDir = path.resolve(process.cwd(), 'src/commands');
  const files = walk(commandsDir);

  const data: unknown[] = [];
  for (const file of files) {
    const mod = await import(pathToFileURL(file).href);
    const cmd = mod.default;
    if (cmd?.data?.toJSON) data.push(cmd.data.toJSON());
  }

  const rest = new REST({ version: '10' }).setToken(token);
  const devGuildIds = (process.env.DEV_GUILD_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  if (devGuildIds.length > 0) {
    for (const guildId of devGuildIds) {
      console.log(`Registering ${data.length} commands in guild ${guildId}…`);
      await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: data });
    }
  } else {
    console.log(`Registering ${data.length} commands globally…`);
    await rest.put(Routes.applicationCommands(clientId), { body: data });
  }

  console.log('Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
