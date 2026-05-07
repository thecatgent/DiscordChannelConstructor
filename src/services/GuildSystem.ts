import { ChannelType, type Guild, PermissionFlagsBits } from 'discord.js';
import { hexToInt } from '../utils/colors.js';
import * as repo from '../database/repositories/internalGuilds.js';
import { trySpend } from '../database/repositories/economy.js';

export const GUILD_CREATE_COST = 5000;
export const GUILD_LEVEL_XP_BASE = 1000;

export function xpForGuildLevel(level: number): number {
  return GUILD_LEVEL_XP_BASE * level;
}

export interface CreateGuildResult {
  ok: boolean;
  reason?: 'exists' | 'insufficient' | 'permission' | 'unknown';
  guild?: repo.InternalGuildRow;
}

export async function createInternalGuild(
  guild: Guild,
  leaderId: string,
  name: string,
  color: string,
  emoji: string,
): Promise<CreateGuildResult> {
  if (repo.getByName(guild.id, name)) return { ok: false, reason: 'exists' };
  if (!trySpend(guild.id, leaderId, GUILD_CREATE_COST))
    return { ok: false, reason: 'insufficient' };

  try {
    const role = await guild.roles.create({
      name: `${emoji} ${name}`,
      color: hexToInt(color),
      hoist: true,
      mentionable: true,
      reason: `internal-guild:${name}`,
    });

    const category = await guild.channels.create({
      name: `🛡️ ${name}`,
      type: ChannelType.GuildCategory,
      permissionOverwrites: [
        { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
        {
          id: role.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.Connect,
            PermissionFlagsBits.Speak,
          ],
        },
      ],
    });

    const text = await guild.channels.create({
      name: 'guild-chat',
      type: ChannelType.GuildText,
      parent: category.id,
    });

    const voice = await guild.channels.create({
      name: 'Guild Voice',
      type: ChannelType.GuildVoice,
      parent: category.id,
    });

    const member = await guild.members.fetch(leaderId);
    await member.roles.add(role);

    const created = repo.createGuild({
      guildId: guild.id,
      name,
      leaderId,
      color,
      emoji,
      roleId: role.id,
      categoryId: category.id,
      textChannelId: text.id,
      voiceChannelId: voice.id,
    });
    repo.addMember(guild.id, leaderId, created.id);
    return { ok: true, guild: created };
  } catch {
    return { ok: false, reason: 'unknown' };
  }
}

export async function deleteInternalGuild(
  discordGuild: Guild,
  internal: repo.InternalGuildRow,
): Promise<void> {
  for (const id of [internal.text_channel_id, internal.voice_channel_id, internal.category_id]) {
    if (!id) continue;
    const channel = discordGuild.channels.cache.get(id);
    if (channel?.deletable) await channel.delete().catch(() => undefined);
  }
  if (internal.role_id) {
    const role = discordGuild.roles.cache.get(internal.role_id);
    if (role && role.deletable) await role.delete().catch(() => undefined);
  }
  repo.deleteGuild(internal.id);
}

export async function joinInternalGuild(
  discordGuild: Guild,
  internal: repo.InternalGuildRow,
  userId: string,
): Promise<void> {
  if (internal.role_id) {
    const member = await discordGuild.members.fetch(userId).catch(() => null);
    const role = discordGuild.roles.cache.get(internal.role_id);
    if (member && role) await member.roles.add(role);
  }
  repo.addMember(discordGuild.id, userId, internal.id);
}

export async function leaveInternalGuild(
  discordGuild: Guild,
  internal: repo.InternalGuildRow,
  userId: string,
): Promise<void> {
  if (internal.role_id) {
    const member = await discordGuild.members.fetch(userId).catch(() => null);
    const role = discordGuild.roles.cache.get(internal.role_id);
    if (member && role) await member.roles.remove(role).catch(() => undefined);
  }
  repo.removeMember(discordGuild.id, userId);
}

export interface UpgradeResult {
  leveledUp: boolean;
  level: number;
  treasury: number;
}

export function tryUpgradeGuild(internal: repo.InternalGuildRow): UpgradeResult {
  const cost = xpForGuildLevel(internal.level);
  if (internal.treasury < cost) {
    return { leveledUp: false, level: internal.level, treasury: internal.treasury };
  }
  const newTreasury = internal.treasury - cost;
  const newLevel = internal.level + 1;
  repo.deposit(internal.id, -cost);
  repo.setLevel(internal.id, newLevel);
  return { leveledUp: true, level: newLevel, treasury: newTreasury };
}

export { repo as guildRepo };
