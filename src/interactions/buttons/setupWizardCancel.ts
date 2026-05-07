import type { ButtonInteraction } from 'discord.js';
import type { ButtonHandler } from '../../types/interaction.js';
import { embeds } from '../../utils/embeds.js';
import { t } from '../../utils/i18n.js';

const handler: ButtonHandler = {
  customId: 'setup:wizard:cancel',
  async execute(interaction: ButtonInteraction) {
    await interaction.update({
      embeds: [embeds.info({ description: t('common.cancel') })],
      components: [],
    });
  },
};

export default handler;
