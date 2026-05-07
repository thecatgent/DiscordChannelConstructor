import { z } from 'zod';

const HEX_RE = /^#?[0-9a-fA-F]{6}$/;

export const RolePermissionSchema = z.enum([
  'Administrator',
  'ManageGuild',
  'ManageRoles',
  'ManageChannels',
  'ManageMessages',
  'ManageNicknames',
  'ManageWebhooks',
  'ManageEmojisAndStickers',
  'KickMembers',
  'BanMembers',
  'MuteMembers',
  'DeafenMembers',
  'MoveMembers',
  'ModerateMembers',
  'MentionEveryone',
  'ViewAuditLog',
  'ViewChannel',
  'SendMessages',
  'EmbedLinks',
  'AttachFiles',
  'AddReactions',
  'UseExternalEmojis',
  'Connect',
  'Speak',
  'Stream',
  'PrioritySpeaker',
  'CreatePublicThreads',
  'CreatePrivateThreads',
  'SendMessagesInThreads',
]);

export const PresetRoleSchema = z.object({
  name: z.string().min(1).max(100),
  color: z.string().regex(HEX_RE).optional(),
  permissions: z.array(RolePermissionSchema).optional(),
  hoist: z.boolean().optional(),
  mentionable: z.boolean().optional(),
  position: z.number().int().optional(),
});

export const PresetChannelSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.enum(['text', 'voice', 'announcement', 'forum', 'stage']),
  topic: z.string().max(1024).optional(),
  slowmode: z.number().int().min(0).max(21600).optional(),
  userLimit: z.number().int().min(0).max(99).optional(),
  bitrate: z.number().int().optional(),
  nsfw: z.boolean().optional(),
  tempVoice: z.boolean().optional(),
});

export const PresetCategorySchema = z.object({
  name: z.string().min(1).max(100),
  channels: z.array(PresetChannelSchema).default([]),
});

export const PresetReactionRoleSchema = z.object({
  channel: z.string(),
  title: z.string(),
  description: z.string().optional(),
  options: z
    .array(
      z.object({
        emoji: z.string(),
        role: z.string(),
        description: z.string().optional(),
      }),
    )
    .min(1),
});

export const PresetAutomodSchema = z.object({
  antiInvite: z.boolean().optional(),
  antiSpam: z
    .object({
      enabled: z.boolean(),
      messageLimit: z.number().int().min(2).max(20).optional(),
      interval: z.number().int().min(1).max(60).optional(),
    })
    .optional(),
  blockedWords: z.array(z.string()).optional(),
  antiCaps: z
    .object({
      enabled: z.boolean(),
      threshold: z.number().int().min(10).max(100).optional(),
    })
    .optional(),
});

export const PresetWelcomeSchema = z.object({
  channel: z.string(),
  embed: z.object({
    title: z.string().optional(),
    description: z.string().optional(),
    color: z.string().regex(HEX_RE).optional(),
  }),
  autoRole: z.string().optional(),
});

export const PresetSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1).max(100),
  description: z.string().min(1).max(500),
  version: z.string().default('1.0.0'),
  icon: z.string().url().optional(),
  colorPalette: z
    .object({
      primary: z.string().regex(HEX_RE),
      secondary: z.string().regex(HEX_RE),
      danger: z.string().regex(HEX_RE),
      success: z.string().regex(HEX_RE),
    })
    .optional(),
  roles: z.array(PresetRoleSchema).default([]),
  categories: z.array(PresetCategorySchema).default([]),
  reactionRoles: z.array(PresetReactionRoleSchema).default([]),
  automod: PresetAutomodSchema.optional(),
  welcomeMessage: PresetWelcomeSchema.optional(),
  rules: z.array(z.string()).default([]),
});

export type PresetRole = z.infer<typeof PresetRoleSchema>;
export type PresetChannel = z.infer<typeof PresetChannelSchema>;
export type PresetCategory = z.infer<typeof PresetCategorySchema>;
export type PresetReactionRole = z.infer<typeof PresetReactionRoleSchema>;
export type PresetAutomod = z.infer<typeof PresetAutomodSchema>;
export type PresetWelcome = z.infer<typeof PresetWelcomeSchema>;
export type Preset = z.infer<typeof PresetSchema>;
