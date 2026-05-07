import type { MessageReaction, User } from 'discord.js';
import { db } from '../database/db.js';

export interface ReactionRoleRow {
  id: number;
  guild_id: string;
  message_id: string;
  channel_id: string;
  emoji: string;
  role_id: string;
}

export function addReactionRole(
  guildId: string,
  messageId: string,
  channelId: string,
  emoji: string,
  roleId: string,
): void {
  db.prepare(
    'INSERT INTO reaction_roles (guild_id, message_id, channel_id, emoji, role_id) VALUES (?, ?, ?, ?, ?)',
  ).run(guildId, messageId, channelId, emoji, roleId);
}

export function listReactionRoles(guildId: string): ReactionRoleRow[] {
  return db
    .prepare<[string], ReactionRoleRow>('SELECT * FROM reaction_roles WHERE guild_id = ?')
    .all(guildId);
}

export function deleteReactionRole(guildId: string, id: number): boolean {
  return (
    db.prepare('DELETE FROM reaction_roles WHERE guild_id = ? AND id = ?').run(guildId, id)
      .changes > 0
  );
}

const findStmt = db.prepare<[string, string], ReactionRoleRow>(
  'SELECT * FROM reaction_roles WHERE message_id = ? AND emoji = ?',
);

export async function handleReactionRole(
  reaction: MessageReaction,
  user: User,
  action: 'add' | 'remove',
): Promise<void> {
  if (!reaction.message.guildId) return;
  const emojiKey = reaction.emoji.id ?? reaction.emoji.name ?? '';
  const row = findStmt.get(reaction.message.id, emojiKey);
  if (!row) return;
  const guild = reaction.message.guild;
  if (!guild) return;
  const member = await guild.members.fetch(user.id).catch(() => null);
  if (!member) return;
  const role = guild.roles.cache.get(row.role_id);
  if (!role) return;
  if (action === 'add') await member.roles.add(role).catch(() => undefined);
  else await member.roles.remove(role).catch(() => undefined);
}
