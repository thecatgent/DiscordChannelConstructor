import { Events, type VoiceState } from 'discord.js';
import type { EventHandler } from '../types/event.js';
import { handleVoiceStateUpdate } from '../services/TempVoiceService.js';
import { handleVoiceQuest } from '../services/QuestService.js';
import { logger } from '../utils/logger.js';

const handler: EventHandler<Events.VoiceStateUpdate> = {
  name: Events.VoiceStateUpdate,
  async execute(oldState: VoiceState, newState: VoiceState) {
    try {
      await handleVoiceStateUpdate(oldState, newState);
    } catch (err) {
      logger.warn({ err }, 'tempvoice handler failed');
    }
    try {
      await handleVoiceQuest(oldState, newState);
    } catch (err) {
      logger.warn({ err }, 'voice quest handler failed');
    }
  },
};

export default handler;
