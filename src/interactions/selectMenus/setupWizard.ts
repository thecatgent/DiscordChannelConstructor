import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
  type StringSelectMenuInteraction,
} from 'discord.js';
import type { SelectMenuHandler } from '../../types/interaction.js';
import { findPreset } from '../../services/PresetManager.js';
import { embeds } from '../../utils/embeds.js';
import { t } from '../../utils/i18n.js';

const handler: SelectMenuHandler = {
  customId: 'setup:wizard:preset',
  async execute(interaction: StringSelectMenuInteraction) {
    const presetId = interaction.values[0]!;
    const preset = findPreset(interaction.guildId!, presetId);
    if (!preset) {
      await interaction.reply({
        embeds: [embeds.error({ description: t('preset.not_found') })],
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const buttons = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`setup:wizard:apply:${preset.id}:false`)
        .setLabel('Применить')
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId(`setup:wizard:apply:${preset.id}:true`)
        .setLabel('Применить с очисткой')
        .setStyle(ButtonStyle.Danger),
      new ButtonBuilder()
        .setCustomId('setup:wizard:cancel')
        .setLabel(t('common.cancel'))
        .setStyle(ButtonStyle.Secondary),
    );

    await interaction.update({
      embeds: [
        embeds.info({
          title: preset.name,
          description: `${preset.description}\n\n${t('setup.wizard_confirm', { name: preset.name })}\n\n${t('setup.wizard_wipe')}`,
          fields: [
            { name: 'Ролей', value: String(preset.roles.length), inline: true },
            {
              name: 'Каналов',
              value: String(preset.categories.reduce((s, c) => s + c.channels.length, 0)),
              inline: true,
            },
            { name: 'Категорий', value: String(preset.categories.length), inline: true },
          ],
        }),
      ],
      components: [buttons],
    });
  },
};

export default handler;
