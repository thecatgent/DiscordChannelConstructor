import type { StringSelectMenuInteraction } from 'discord.js';
import type { SelectMenuHandler } from '../../types/interaction.js';
import { embeds } from '../../utils/embeds.js';
import { CATEGORIES } from '../../commands/utility/help.js';

const handler: SelectMenuHandler = {
  customId: 'help:category',
  async execute(interaction: StringSelectMenuInteraction) {
    const id = interaction.values[0];
    const cat = CATEGORIES.find((c) => c.id === id);
    if (!cat) return;
    await interaction.update({
      embeds: [
        embeds.info({
          title: `${cat.emoji} ${cat.label}`,
          description: cat.commands.map((c) => `\`${c}\``).join('\n'),
        }),
      ],
    });
  },
};

export default handler;
