import { ChannelType, PermissionFlagsBits, type VoiceState } from 'discord.js';
import { db } from '../database/db.js';

interface TempVoiceConfig {
  guild_id: string;
  category_id: string;
  trigger_channel_id: string;
}

interface ActiveTempVoice {
  channel_id: string;
  owner_id: string;
  guild_id: string;
  created_at: number;
}

const getCfg = db.prepare<[string], TempVoiceConfig>(
  'SELECT * FROM tempvoice_config WHERE guild_id = ?',
);
const getActive = db.prepare<[string], ActiveTempVoice>(
  'SELECT * FROM tempvoice_active WHERE channel_id = ?',
);

export function setTempVoiceConfig(guildId: string, categoryId: string, triggerId: string): void {
  db.prepare(
    'INSERT OR REPLACE INTO tempvoice_config (guild_id, category_id, trigger_channel_id) VALUES (?, ?, ?)',
  ).run(guildId, categoryId, triggerId);
}

export function getTempVoiceOwner(channelId: string): string | undefined {
  return getActive.get(channelId)?.owner_id;
}

export async function handleVoiceStateUpdate(
  oldState: VoiceState,
  newState: VoiceState,
): Promise<void> {
  const guildId = newState.guild.id;
  const cfg = getCfg.get(guildId);
  if (!cfg) return;

  if (
    newState.channelId === cfg.trigger_channel_id &&
    newState.member &&
    !newState.member.user.bot
  ) {
    const guild = newState.guild;
    const channel = await guild.channels.create({
      name: `🎤 ${newState.member.displayName}`,
      type: ChannelType.GuildVoice,
      parent: cfg.category_id,
      permissionOverwrites: [
        {
          id: newState.member.id,
          allow: [
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.MoveMembers,
            PermissionFlagsBits.MuteMembers,
            PermissionFlagsBits.DeafenMembers,
          ],
        },
      ],
    });
    db.prepare(
      'INSERT INTO tempvoice_active (channel_id, owner_id, guild_id, created_at) VALUES (?, ?, ?, ?)',
    ).run(channel.id, newState.member.id, guildId, Date.now());
    await newState.member.voice.setChannel(channel).catch(() => undefined);
  }

  if (oldState.channelId && oldState.channelId !== newState.channelId) {
    const active = getActive.get(oldState.channelId);
    if (active) {
      const channel = oldState.guild.channels.cache.get(oldState.channelId);
      if (channel && 'members' in channel && channel.members.size === 0) {
        await channel.delete('tempvoice empty').catch(() => undefined);
        db.prepare('DELETE FROM tempvoice_active WHERE channel_id = ?').run(oldState.channelId);
      }
    }
  }
}
