import { Client, Collection, GatewayIntentBits, Partials } from 'discord.js';
import type { SlashCommand } from './types/command.js';
import type { InteractionHandlers } from './registry.js';

export interface BotClient extends Client {
  commands: Collection<string, SlashCommand>;
  interactions: InteractionHandlers;
}

export function createClient(): BotClient {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
      GatewayIntentBits.GuildMessageReactions,
      GatewayIntentBits.GuildVoiceStates,
      GatewayIntentBits.GuildPresences,
      GatewayIntentBits.GuildEmojisAndStickers,
      GatewayIntentBits.GuildInvites,
      GatewayIntentBits.DirectMessages,
    ],
    partials: [Partials.Channel, Partials.Message, Partials.Reaction, Partials.GuildMember],
    allowedMentions: { parse: ['users'], repliedUser: false },
  }) as BotClient;

  client.commands = new Collection();
  client.interactions = { buttons: [], selects: [], modals: [] };

  return client;
}
