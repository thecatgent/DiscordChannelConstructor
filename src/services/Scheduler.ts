import cron, { type ScheduledTask } from 'node-cron';
import type { Client } from 'discord.js';
import { logger } from '../utils/logger.js';
import { tickReminders } from './ReminderService.js';
import { tickGiveaways } from './GiveawayService.js';
import { tickBirthdays } from './BirthdayService.js';
import { tickKindness } from './KindnessService.js';
import { tickQuiet } from './QuietService.js';

const tasks: ScheduledTask[] = [];

export function startScheduler(client: Client): void {
  // Every minute: due reminders, ending giveaways, predictions resolving
  tasks.push(
    cron.schedule('* * * * *', async () => {
      try {
        await tickReminders(client);
        await tickGiveaways(client);
      } catch (err) {
        logger.error({ err }, 'scheduler minute tick failed');
      }
    }),
  );

  // Hourly tick (quiet mode toggle, garden growth)
  tasks.push(
    cron.schedule('0 * * * *', async () => {
      try {
        await tickQuiet(client);
      } catch (err) {
        logger.error({ err }, 'scheduler hourly tick failed');
      }
    }),
  );

  // Daily 09:00 — birthdays + kindness
  tasks.push(
    cron.schedule('0 9 * * *', async () => {
      try {
        await tickBirthdays(client);
        await tickKindness(client);
      } catch (err) {
        logger.error({ err }, 'scheduler daily tick failed');
      }
    }),
  );

  logger.info({ tasks: tasks.length }, 'scheduler started');
}

export function stopScheduler(): void {
  for (const t of tasks) t.stop();
  tasks.length = 0;
}
