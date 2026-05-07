import { Events, type Interaction, MessageFlags } from 'discord.js';
import type { EventHandler } from '../types/event.js';
import type { BotClient } from '../client.js';
import { embeds } from '../utils/embeds.js';
import { logger } from '../utils/logger.js';
import { t } from '../utils/i18n.js';

function matchesId(pattern: string | RegExp, id: string): boolean {
  return typeof pattern === 'string'
    ? pattern === id || id.startsWith(`${pattern}:`)
    : pattern.test(id);
}

const handler: EventHandler<Events.InteractionCreate> = {
  name: Events.InteractionCreate,
  async execute(interaction: Interaction) {
    const client = interaction.client as BotClient;

    try {
      if (interaction.isChatInputCommand()) {
        const cmd = client.commands.get(interaction.commandName);
        if (!cmd) return;
        if (cmd.guildOnly !== false && !interaction.inGuild()) {
          await interaction.reply({
            embeds: [embeds.error({ description: t('errors.guild_only') })],
            flags: MessageFlags.Ephemeral,
          });
          return;
        }
        await cmd.execute(interaction);
        return;
      }

      if (interaction.isAutocomplete()) {
        const cmd = client.commands.get(interaction.commandName);
        if (cmd?.autocomplete) await cmd.autocomplete(interaction);
        return;
      }

      if (interaction.isButton()) {
        const handler = client.interactions.buttons.find((h) =>
          matchesId(h.customId, interaction.customId),
        );
        if (handler) await handler.execute(interaction);
        return;
      }

      if (interaction.isStringSelectMenu()) {
        const handler = client.interactions.selects.find((h) =>
          matchesId(h.customId, interaction.customId),
        );
        if (handler) await handler.execute(interaction);
        return;
      }

      if (interaction.isModalSubmit()) {
        const handler = client.interactions.modals.find((h) =>
          matchesId(h.customId, interaction.customId),
        );
        if (handler) await handler.execute(interaction);
        return;
      }
    } catch (err) {
      logger.error({ err, type: interaction.type }, 'interaction handler error');
      const errorEmbed = embeds.error({
        title: t('common.error'),
        description: t('common.unknown_error'),
      });
      try {
        if (interaction.isRepliable()) {
          if (interaction.deferred || interaction.replied) {
            await interaction.followUp({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          } else {
            await interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
          }
        }
      } catch {
        /* ignore secondary error */
      }
    }
  },
};

export default handler;
