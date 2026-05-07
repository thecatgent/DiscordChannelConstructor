import { createClient } from './client.js';
import { config } from './config.js';
import { logger } from './utils/logger.js';
import { loadCommands, loadEvents, loadInteractions } from './registry.js';
import { closeDatabase } from './database/db.js';
import { startScheduler, stopScheduler } from './services/Scheduler.js';

async function main() {
  const client = createClient();

  await loadCommands(client.commands);
  client.interactions = await loadInteractions();
  const events = await loadEvents();

  for (const ev of events) {
    if (ev.once) client.once(ev.name, (...args) => Promise.resolve(ev.execute(...args)));
    else client.on(ev.name, (...args) => Promise.resolve(ev.execute(...args)));
  }

  process.on('unhandledRejection', (reason) => {
    logger.error({ reason }, 'unhandled rejection');
  });
  process.on('uncaughtException', (err) => {
    logger.error({ err }, 'uncaught exception');
  });

  const shutdown = async (signal: string) => {
    logger.info({ signal }, 'shutting down');
    stopScheduler();
    try {
      await client.destroy();
    } catch (err) {
      logger.error({ err }, 'error destroying client');
    }
    closeDatabase();
    process.exit(0);
  };

  process.once('SIGINT', () => void shutdown('SIGINT'));
  process.once('SIGTERM', () => void shutdown('SIGTERM'));

  await client.login(config.DISCORD_TOKEN);
  startScheduler(client);
}

main().catch((err) => {
  logger.error({ err }, 'fatal error during startup');
  process.exit(1);
});
