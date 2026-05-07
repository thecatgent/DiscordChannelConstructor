import {
  type ChatInputCommandInteraction,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
} from 'discord.js';
import type { SlashCommand } from '../../types/command.js';
import { embeds } from '../../utils/embeds.js';
import { hexToInt, isValidHex } from '../../utils/colors.js';
import { setAutorole } from '../../database/repositories/guildConfig.js';

const command: SlashCommand = {
  category: 'role',
  data: new SlashCommandBuilder()
    .setName('role')
    .setDescription('Управление ролями.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((s) =>
      s
        .setName('create')
        .setDescription('Создать роль')
        .addStringOption((o) => o.setName('name').setDescription('Имя').setRequired(true))
        .addStringOption((o) => o.setName('color').setDescription('#RRGGBB')),
    )
    .addSubcommand((s) =>
      s
        .setName('delete')
        .setDescription('Удалить роль')
        .addRoleOption((o) => o.setName('role').setDescription('Роль').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('rename')
        .setDescription('Переименовать роль')
        .addRoleOption((o) => o.setName('role').setDescription('Роль').setRequired(true))
        .addStringOption((o) => o.setName('name').setDescription('Новое имя').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('color')
        .setDescription('Сменить цвет роли')
        .addRoleOption((o) => o.setName('role').setDescription('Роль').setRequired(true))
        .addStringOption((o) => o.setName('hex').setDescription('#RRGGBB').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('add')
        .setDescription('Выдать роль пользователю')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь').setRequired(true))
        .addRoleOption((o) => o.setName('role').setDescription('Роль').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('remove')
        .setDescription('Снять роль с пользователя')
        .addUserOption((o) => o.setName('user').setDescription('Пользователь').setRequired(true))
        .addRoleOption((o) => o.setName('role').setDescription('Роль').setRequired(true)),
    )
    .addSubcommand((s) =>
      s
        .setName('autorole')
        .setDescription('Роль при входе')
        .addRoleOption((o) => o.setName('role').setDescription('Роль (или пусто чтобы убрать)')),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'create') return create(interaction);
    if (sub === 'delete') return remove(interaction);
    if (sub === 'rename') return rename(interaction);
    if (sub === 'color') return recolor(interaction);
    if (sub === 'add') return addRole(interaction);
    if (sub === 'remove') return removeRole(interaction);
    if (sub === 'autorole') return autorole(interaction);
  },
};

async function create(interaction: ChatInputCommandInteraction) {
  const name = interaction.options.getString('name', true);
  const color = interaction.options.getString('color');
  const role = await interaction.guild!.roles.create({
    name,
    color: color && isValidHex(color) ? hexToInt(color) : undefined,
  });
  await interaction.reply({
    embeds: [embeds.success({ description: `Создана роль <@&${role.id}>.` })],
  });
}

async function remove(interaction: ChatInputCommandInteraction) {
  const role = interaction.options.getRole('role', true);
  const target = interaction.guild!.roles.cache.get(role.id);
  if (!target?.deletable) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Не могу удалить эту роль (иерархия?).' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  await target.delete();
  await interaction.reply({
    embeds: [embeds.success({ description: `Роль удалена.` })],
  });
}

async function rename(interaction: ChatInputCommandInteraction) {
  const role = interaction.options.getRole('role', true);
  const target = interaction.guild!.roles.cache.get(role.id)!;
  await target.setName(interaction.options.getString('name', true));
  await interaction.reply({
    embeds: [embeds.success({ description: `Роль переименована.` })],
  });
}

async function recolor(interaction: ChatInputCommandInteraction) {
  const hex = interaction.options.getString('hex', true);
  if (!isValidHex(hex)) {
    await interaction.reply({
      embeds: [embeds.error({ description: 'Невалидный hex.' })],
      flags: MessageFlags.Ephemeral,
    });
    return;
  }
  const role = interaction.options.getRole('role', true);
  const target = interaction.guild!.roles.cache.get(role.id)!;
  await target.setColor(hexToInt(hex));
  await interaction.reply({
    embeds: [embeds.success({ description: 'Цвет обновлён.' })],
  });
}

async function addRole(interaction: ChatInputCommandInteraction) {
  const user = interaction.options.getUser('user', true);
  const role = interaction.options.getRole('role', true);
  const member = await interaction.guild!.members.fetch(user.id);
  await member.roles.add(role.id);
  await interaction.reply({
    embeds: [embeds.success({ description: `<@${user.id}> теперь имеет роль <@&${role.id}>.` })],
  });
}

async function removeRole(interaction: ChatInputCommandInteraction) {
  const user = interaction.options.getUser('user', true);
  const role = interaction.options.getRole('role', true);
  const member = await interaction.guild!.members.fetch(user.id);
  await member.roles.remove(role.id);
  await interaction.reply({
    embeds: [embeds.success({ description: `Роль снята.` })],
  });
}

async function autorole(interaction: ChatInputCommandInteraction) {
  const role = interaction.options.getRole('role');
  setAutorole(interaction.guildId!, role?.id ?? null);
  await interaction.reply({
    embeds: [
      embeds.success({
        description: role ? `Autorole: <@&${role.id}>` : 'Autorole отключён.',
      }),
    ],
    flags: MessageFlags.Ephemeral,
  });
}

export default command;
