import {
  type ChatInputCommandInteraction,
  type GuildMember,
  PermissionFlagsBits,
  type PermissionResolvable,
} from 'discord.js';
import { config } from '../config.js';

export function isOwner(userId: string): boolean {
  return config.OWNER_IDS.includes(userId);
}

export function memberHasPermission(
  member: GuildMember | null,
  permission: PermissionResolvable,
): boolean {
  if (!member) return false;
  if (isOwner(member.id)) return true;
  return member.permissions.has(permission);
}

export function botHasPermission(
  interaction: ChatInputCommandInteraction,
  permission: PermissionResolvable,
): boolean {
  const me = interaction.guild?.members.me;
  if (!me) return false;
  return me.permissions.has(permission);
}

export function isAdmin(member: GuildMember | null): boolean {
  return memberHasPermission(member, PermissionFlagsBits.Administrator);
}

export function isModerator(member: GuildMember | null): boolean {
  return (
    isAdmin(member) ||
    memberHasPermission(member, PermissionFlagsBits.ManageMessages) ||
    memberHasPermission(member, PermissionFlagsBits.KickMembers) ||
    memberHasPermission(member, PermissionFlagsBits.BanMembers)
  );
}

export function canManageRole(member: GuildMember | null, targetRolePosition: number): boolean {
  if (!member) return false;
  if (isOwner(member.id)) return true;
  if (member.guild.ownerId === member.id) return true;
  return member.roles.highest.position > targetRolePosition;
}

export function botCanActOn(member: GuildMember): boolean {
  const me = member.guild.members.me;
  if (!me) return false;
  if (member.id === member.guild.ownerId) return false;
  return me.roles.highest.position > member.roles.highest.position;
}

export const PERMS = PermissionFlagsBits;
