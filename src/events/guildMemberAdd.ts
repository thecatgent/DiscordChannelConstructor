import { Events, type GuildMember } from 'discord.js';
import type { EventHandler } from '../types/event.js';
import { getGuildConfig } from '../database/repositories/guildConfig.js';
import { embeds } from '../utils/embeds.js';
import { logger } from '../utils/logger.js';

const handler: EventHandler<Events.GuildMemberAdd> = {
  name: Events.GuildMemberAdd,
  async execute(member: GuildMember) {
    const cfg = getGuildConfig(member.guild.id);
    if (!cfg) return;

    if (cfg.autorole_id) {
      const role = member.guild.roles.cache.get(cfg.autorole_id);
      if (role) {
        await member.roles.add(role).catch((err) => logger.warn({ err }, 'autorole add failed'));
      }
    }

    if (!cfg.welcome_enabled || !cfg.welcome_channel_id) return;
    const channel = member.guild.channels.cache.get(cfg.welcome_channel_id);
    if (!channel?.isTextBased()) return;

    const message = (cfg.welcome_message || 'Добро пожаловать, {user}!')
      .replace('{user}', `<@${member.id}>`)
      .replace('{server}', member.guild.name)
      .replace('{memberCount}', String(member.guild.memberCount));

    await channel
      .send({
        embeds: [embeds.success({ title: '🎉 Новый участник', description: message })],
      })
      .catch((err) => logger.warn({ err }, 'welcome message failed'));
  },
};

export default handler;
