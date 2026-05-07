import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  type ChatInputCommandInteraction,
  ComponentType,
  type EmbedBuilder,
  type MessageComponentInteraction,
} from 'discord.js';

export async function paginate(
  interaction: ChatInputCommandInteraction,
  pages: EmbedBuilder[],
  ephemeral = false,
): Promise<void> {
  if (pages.length === 0) return;
  if (pages.length === 1) {
    await interaction.reply({ embeds: [pages[0]!], ephemeral });
    return;
  }

  let index = 0;

  const row = (i: number): ActionRowBuilder<ButtonBuilder> =>
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('page_prev')
        .setLabel('◀')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(i === 0),
      new ButtonBuilder()
        .setCustomId('page_indicator')
        .setLabel(`${i + 1} / ${pages.length}`)
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true),
      new ButtonBuilder()
        .setCustomId('page_next')
        .setLabel('▶')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(i === pages.length - 1),
      new ButtonBuilder().setCustomId('page_close').setLabel('✕').setStyle(ButtonStyle.Danger),
    );

  const reply = await interaction.reply({
    embeds: [pages[index]!],
    components: [row(index)],
    ephemeral,
    fetchReply: true,
  });

  const collector = reply.createMessageComponentCollector({
    componentType: ComponentType.Button,
    time: 120_000,
    filter: (i: MessageComponentInteraction) => i.user.id === interaction.user.id,
  });

  collector.on('collect', async (i) => {
    if (i.customId === 'page_prev') index = Math.max(0, index - 1);
    else if (i.customId === 'page_next') index = Math.min(pages.length - 1, index + 1);
    else if (i.customId === 'page_close') {
      collector.stop('closed');
      await i.update({ components: [] });
      return;
    }
    await i.update({ embeds: [pages[index]!], components: [row(index)] });
  });

  collector.on('end', async () => {
    try {
      await interaction.editReply({ components: [] });
    } catch {
      /* message may have been deleted */
    }
  });
}
