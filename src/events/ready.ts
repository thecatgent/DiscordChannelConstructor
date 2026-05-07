import { ActivityType, Events, type Client } from 'discord.js';
import type { EventHandler } from '../types/event.js';
import { logger } from '../utils/logger.js';

const handler: EventHandler<Events.ClientReady> = {
  name: Events.ClientReady,
  once: true,
  async execute(client: Client) {
    logger.info(
      {
        user: client.user?.tag,
        guilds: client.guilds.cache.size,
      },
      'bot ready',
    );

    client.user?.setPresence({
      activities: [{ name: '/setup wizard', type: ActivityType.Listening }],
      status: 'online',
    });
  },
};

export default handler;
