import {
  Events,
  type MessageReaction,
  type PartialMessageReaction,
  type PartialUser,
  type User,
} from 'discord.js';
import type { EventHandler } from '../types/event.js';
import { handleReactionRole } from '../services/ReactionRoleService.js';
import { logger } from '../utils/logger.js';

const handler: EventHandler<Events.MessageReactionRemove> = {
  name: Events.MessageReactionRemove,
  async execute(reaction: MessageReaction | PartialMessageReaction, user: User | PartialUser) {
    if (user.bot) return;
    try {
      if (reaction.partial) await reaction.fetch();
      await handleReactionRole(reaction as MessageReaction, user as User, 'remove');
    } catch (err) {
      logger.warn({ err }, 'reaction role remove failed');
    }
  },
};

export default handler;
