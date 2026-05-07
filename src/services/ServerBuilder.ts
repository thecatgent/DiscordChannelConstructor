import {
  ChannelType,
  type Guild,
  PermissionFlagsBits,
  type PermissionResolvable,
} from 'discord.js';
import type { Preset, PresetChannel } from '../presets/schema.js';
import { hexToInt } from '../utils/colors.js';
import { logger } from '../utils/logger.js';
import { db } from '../database/db.js';

export interface BuildResult {
  rolesCreated: number;
  channelsCreated: number;
  errors: string[];
}

const PERMISSION_MAP: Record<string, bigint> = {
  Administrator: PermissionFlagsBits.Administrator,
  ManageGuild: PermissionFlagsBits.ManageGuild,
  ManageRoles: PermissionFlagsBits.ManageRoles,
  ManageChannels: PermissionFlagsBits.ManageChannels,
  ManageMessages: PermissionFlagsBits.ManageMessages,
  ManageNicknames: PermissionFlagsBits.ManageNicknames,
  ManageWebhooks: PermissionFlagsBits.ManageWebhooks,
  ManageEmojisAndStickers: PermissionFlagsBits.ManageEmojisAndStickers,
  KickMembers: PermissionFlagsBits.KickMembers,
  BanMembers: PermissionFlagsBits.BanMembers,
  MuteMembers: PermissionFlagsBits.MuteMembers,
  DeafenMembers: PermissionFlagsBits.DeafenMembers,
  MoveMembers: PermissionFlagsBits.MoveMembers,
  ModerateMembers: PermissionFlagsBits.ModerateMembers,
  MentionEveryone: PermissionFlagsBits.MentionEveryone,
  ViewAuditLog: PermissionFlagsBits.ViewAuditLog,
  ViewChannel: PermissionFlagsBits.ViewChannel,
  SendMessages: PermissionFlagsBits.SendMessages,
  EmbedLinks: PermissionFlagsBits.EmbedLinks,
  AttachFiles: PermissionFlagsBits.AttachFiles,
  AddReactions: PermissionFlagsBits.AddReactions,
  UseExternalEmojis: PermissionFlagsBits.UseExternalEmojis,
  Connect: PermissionFlagsBits.Connect,
  Speak: PermissionFlagsBits.Speak,
  Stream: PermissionFlagsBits.Stream,
  PrioritySpeaker: PermissionFlagsBits.PrioritySpeaker,
  CreatePublicThreads: PermissionFlagsBits.CreatePublicThreads,
  CreatePrivateThreads: PermissionFlagsBits.CreatePrivateThreads,
  SendMessagesInThreads: PermissionFlagsBits.SendMessagesInThreads,
};

function mapChannelType(type: PresetChannel['type']): number {
  switch (type) {
    case 'text':
      return ChannelType.GuildText;
    case 'voice':
      return ChannelType.GuildVoice;
    case 'announcement':
      return ChannelType.GuildAnnouncement;
    case 'forum':
      return ChannelType.GuildForum;
    case 'stage':
      return ChannelType.GuildStageVoice;
  }
}

export async function snapshotGuild(guild: Guild): Promise<unknown> {
  const channels = guild.channels.cache.map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    parentId: c.parentId,
    position: c.position,
  }));
  const roles = guild.roles.cache.map((r) => ({
    id: r.id,
    name: r.name,
    color: r.color,
    permissions: r.permissions.bitfield.toString(),
    position: r.position,
    hoist: r.hoist,
    mentionable: r.mentionable,
  }));
  return { channels, roles, capturedAt: Date.now() };
}

export async function applyPreset(
  guild: Guild,
  preset: Preset,
  options: { wipe?: boolean } = {},
): Promise<BuildResult> {
  const result: BuildResult = { rolesCreated: 0, channelsCreated: 0, errors: [] };

  if (options.wipe) {
    const snapshot = await snapshotGuild(guild);
    db.prepare(
      'INSERT INTO backups (guild_id, name, snapshot_json, created_at) VALUES (?, ?, ?, ?)',
    ).run(guild.id, `pre-wipe-${Date.now()}`, JSON.stringify(snapshot), Date.now());

    const me = guild.members.me;
    for (const channel of guild.channels.cache.values()) {
      if (!me) break;
      if (!channel.deletable) continue;
      try {
        await channel.delete('preset wipe');
      } catch (err) {
        logger.warn({ err, channel: channel.name }, 'failed to delete channel');
      }
    }
    for (const role of guild.roles.cache.values()) {
      if (role.managed || role.id === guild.id) continue;
      if (me && role.position >= me.roles.highest.position) continue;
      try {
        await role.delete('preset wipe');
      } catch (err) {
        logger.warn({ err, role: role.name }, 'failed to delete role');
      }
    }
  }

  const roleByName = new Map<string, string>();
  for (const presetRole of preset.roles) {
    try {
      const existing = guild.roles.cache.find((r) => r.name === presetRole.name);
      if (existing) {
        roleByName.set(presetRole.name, existing.id);
        continue;
      }
      const permissionsBitfield = (presetRole.permissions ?? []).reduce<bigint>(
        (acc, p) => acc | (PERMISSION_MAP[p] ?? 0n),
        0n,
      );
      const role = await guild.roles.create({
        name: presetRole.name,
        color: presetRole.color ? hexToInt(presetRole.color) : undefined,
        hoist: presetRole.hoist,
        mentionable: presetRole.mentionable,
        permissions: permissionsBitfield as PermissionResolvable,
        reason: `preset:${preset.id}`,
      });
      roleByName.set(presetRole.name, role.id);
      result.rolesCreated++;
    } catch (err) {
      logger.warn({ err, role: presetRole.name }, 'failed to create role');
      result.errors.push(`role:${presetRole.name}`);
    }
  }

  for (const cat of preset.categories) {
    let category;
    try {
      category = await guild.channels.create({
        name: cat.name,
        type: ChannelType.GuildCategory,
        reason: `preset:${preset.id}`,
      });
      result.channelsCreated++;
    } catch (err) {
      logger.warn({ err, category: cat.name }, 'failed to create category');
      result.errors.push(`category:${cat.name}`);
      continue;
    }

    const isCommunity = guild.features.includes('COMMUNITY');
    const maxBitrate = guild.maximumBitrate ?? 96000;

    for (const ch of cat.channels) {
      let resolvedType = mapChannelType(ch.type);
      if (
        (resolvedType === ChannelType.GuildAnnouncement || resolvedType === ChannelType.GuildForum) &&
        !isCommunity
      ) {
        resolvedType = ChannelType.GuildText;
      }
      const safeBitrate = ch.bitrate ? Math.min(ch.bitrate, maxBitrate) : undefined;
      try {
        const created = await guild.channels.create({
          name: ch.name,
          type: resolvedType as
            | ChannelType.GuildText
            | ChannelType.GuildVoice
            | ChannelType.GuildAnnouncement
            | ChannelType.GuildForum
            | ChannelType.GuildStageVoice,
          parent: category.id,
          topic: ch.topic,
          rateLimitPerUser: ch.slowmode,
          userLimit: ch.userLimit,
          bitrate: safeBitrate,
          nsfw: ch.nsfw,
          reason: `preset:${preset.id}`,
        });
        result.channelsCreated++;

        if (ch.tempVoice) {
          db.prepare(
            'INSERT OR REPLACE INTO tempvoice_config (guild_id, category_id, trigger_channel_id) VALUES (?, ?, ?)',
          ).run(guild.id, category.id, created.id);
        }
      } catch (err) {
        logger.warn({ err, channel: ch.name }, 'failed to create channel');
        result.errors.push(`channel:${ch.name}`);
      }
    }
  }

  if (preset.welcomeMessage) {
    const welcomeChannel = guild.channels.cache.find(
      (c) => c.name === preset.welcomeMessage!.channel,
    );
    if (welcomeChannel) {
      db.prepare(
        `UPDATE guilds_config SET welcome_channel_id = ?, welcome_enabled = 1,
           welcome_message = ?, autorole_id = ? WHERE guild_id = ?`,
      ).run(
        welcomeChannel.id,
        preset.welcomeMessage.embed.description ?? null,
        preset.welcomeMessage.autoRole
          ? (roleByName.get(preset.welcomeMessage.autoRole) ?? null)
          : null,
        guild.id,
      );
    }
  }

  if (preset.automod) {
    const am = preset.automod;
    db.prepare(
      `INSERT INTO automod_config (
         guild_id, anti_spam_enabled, anti_spam_threshold, anti_invite, anti_caps,
         anti_caps_threshold, blocked_words
       ) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(guild_id) DO UPDATE SET
         anti_spam_enabled = excluded.anti_spam_enabled,
         anti_spam_threshold = excluded.anti_spam_threshold,
         anti_invite = excluded.anti_invite,
         anti_caps = excluded.anti_caps,
         anti_caps_threshold = excluded.anti_caps_threshold,
         blocked_words = excluded.blocked_words`,
    ).run(
      guild.id,
      am.antiSpam?.enabled ? 1 : 0,
      am.antiSpam?.messageLimit ?? 5,
      am.antiInvite ? 1 : 0,
      am.antiCaps?.enabled ? 1 : 0,
      am.antiCaps?.threshold ?? 70,
      JSON.stringify(am.blockedWords ?? []),
    );
  }

  return result;
}
