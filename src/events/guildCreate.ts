import { ChannelType, Events, type Guild, PermissionFlagsBits } from 'discord.js';
import type { EventHandler } from '../types/event.js';
import { ensureGuildConfig } from '../database/repositories/guildConfig.js';
import { embeds } from '../utils/embeds.js';
import { logger } from '../utils/logger.js';

const handler: EventHandler<Events.GuildCreate> = {
  name: Events.GuildCreate,
  async execute(guild: Guild) {
    logger.info({ guildId: guild.id, name: guild.name }, 'joined guild');
    ensureGuildConfig(guild.id);

    const channel = guild.channels.cache.find(
      (c) =>
        c.type === ChannelType.GuildText &&
        c.permissionsFor(guild.members.me!)?.has(PermissionFlagsBits.SendMessages),
    );

    if (channel?.isTextBased()) {
      try {
        await channel.send({
          embeds: [
            embeds.info({
              title: '🛠️ Discord Server Constructor',
              description:
                'Спасибо за добавление меня! Используй `/setup wizard`, чтобы превратить этот сервер в готовое сообщество за пару кликов.\n\nКоманды:\n• `/setup wizard` — мастер настройки\n• `/preset list` — список пресетов\n• `/help` — справка',
            }),
          ],
        });
      } catch (err) {
        logger.warn({ err }, 'failed to send welcome message');
      }
    }
  },
};

export default handler;
