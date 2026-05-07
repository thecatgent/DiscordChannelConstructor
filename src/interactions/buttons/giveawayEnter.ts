import { type ButtonInteraction, MessageFlags } from 'discord.js';
import type { ButtonHandler } from '../../types/interaction.js';
import { addEntry } from '../../services/GiveawayService.js';
import { embeds } from '../../utils/embeds.js';

const handler: ButtonHandler = {
  customId: /^giveaway:enter:/,
  async execute(interaction: ButtonInteraction) {
    const id = parseInt(interaction.customId.split(':')[2]!, 10);
    const added = addEntry(id, interaction.user.id);
    await interaction.reply({
      embeds: [
        added
          ? embeds.success({ description: '🎉 Ты в розыгрыше!' })
          : embeds.info({ description: 'Ты уже участвуешь.' }),
      ],
      flags: MessageFlags.Ephemeral,
    });
  },
};

export default handler;
