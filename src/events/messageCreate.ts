import { Events, type Message, MessageFlags } from 'discord.js';
import type { EventHandler } from '../types/event.js';
import { addXp } from '../database/repositories/levels.js';
import { logger } from '../utils/logger.js';
import { embeds } from '../utils/embeds.js';
import { runAutomod } from '../services/AutomodService.js';
import { incrementMessageStat } from '../services/AnalyticsService.js';
import { handleQuestProgress } from '../services/QuestService.js';
import { getLevelReward } from '../database/repositories/levels.js';
import { t } from '../utils/i18n.js';

const XP_COOLDOWN_MS = 60_000;
const lastXpAt = new Map<string, number>();

const handler: EventHandler<Events.MessageCreate> = {
  name: Events.MessageCreate,
  async execute(message: Message) {
    if (!message.inGuild() || message.author.bot) return;

    try {
      const automodHit = await runAutomod(message);
      if (automodHit) return;
    } catch (err) {
      logger.warn({ err }, 'automod failed');
    }

    incrementMessageStat(message.guild.id, message.author.id, message.channel.id);

    const key = `${message.guild.id}:${message.author.id}`;
    const last = lastXpAt.get(key) ?? 0;
    if (Date.now() - last >= XP_COOLDOWN_MS) {
      lastXpAt.set(key, Date.now());
      const xpGain = 15 + Math.floor(Math.random() * 10);
      const result = addXp(message.guild.id, message.author.id, xpGain);
      if (result.leveledUp) {
        const reward = getLevelReward(message.guild.id, result.after.level);
        if (reward && message.member) {
          const role = message.guild.roles.cache.get(reward.role_id);
          if (role) await message.member.roles.add(role).catch(() => undefined);
        }
        await message.channel
          .send({
            embeds: [
              embeds.success({
                description: t('level.leveled_up', {
                  user: message.author.id,
                  level: result.after.level,
                }),
              }),
            ],
            flags: MessageFlags.SuppressNotifications,
          })
          .catch(() => undefined);
      }
    }

    await handleQuestProgress(message.guild.id, message.author.id, 'messages', 1).catch(
      () => undefined,
    );
  },
};

export default handler;
