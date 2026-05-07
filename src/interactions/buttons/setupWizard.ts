import { type ButtonInteraction, ChannelType, MessageFlags } from 'discord.js';
import type { ButtonHandler } from '../../types/interaction.js';
import { findPreset } from '../../services/PresetManager.js';
import { applyPreset } from '../../services/ServerBuilder.js';
import { setAppliedPreset } from '../../database/repositories/guildConfig.js';
import { embeds } from '../../utils/embeds.js';
import { t } from '../../utils/i18n.js';
import { logger } from '../../utils/logger.js';

const apply: ButtonHandler = {
  customId: /^setup:wizard:apply:/,
  async execute(interaction: ButtonInteraction) {
    const parts = interaction.customId.split(':');
    const presetId = parts[3]!;
    const wipe = parts[4] === 'true';

    const preset = findPreset(interaction.guildId!, presetId);
    if (!preset || !interaction.guild) {
      await interaction.reply({
        embeds: [embeds.error({ description: t('preset.not_found') })],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.update({
      embeds: [embeds.loading({ description: t('setup.applying', { name: preset.name }) })],
      components: [],
    });

    let result;
    try {
      result = await applyPreset(interaction.guild, preset, { wipe });
      setAppliedPreset(interaction.guildId!, preset.id, interaction.user.id);
    } catch (err) {
      logger.error({ err }, 'wizard apply failed');
      await safeEdit(interaction, embeds.error({ description: t('common.unknown_error') }), wipe);
      return;
    }

    const successEmbed = embeds.success({
      title: t('common.success'),
      description: t('setup.applied', {
        name: preset.name,
        roles: result.rolesCreated,
        channels: result.channelsCreated,
      }),
    });

    await safeEdit(interaction, successEmbed, wipe);
  },
};

async function safeEdit(
  interaction: ButtonInteraction,
  embed: ReturnType<typeof embeds.success>,
  wipe: boolean,
): Promise<void> {
  try {
    await interaction.editReply({ embeds: [embed] });
  } catch (err) {
    if (!wipe) {
      logger.warn({ err }, 'editReply failed (non-wipe) — bot continues');
      return;
    }
    // Channel was likely deleted by the wipe. Post the result somewhere reachable.
    const guild = interaction.guild;
    if (!guild) return;
    const fallback = guild.channels.cache.find(
      (c) => c.type === ChannelType.GuildText && c.permissionsFor(guild.members.me!)?.has('SendMessages'),
    );
    if (fallback?.isSendable()) {
      await fallback
        .send({ content: `<@${interaction.user.id}>`, embeds: [embed] })
        .catch((err2) => logger.warn({ err2 }, 'fallback channel send failed'));
    }
  }
}

export default apply;
