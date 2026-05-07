import { EmbedBuilder } from 'discord.js';
import { Colors } from './colors.js';

export interface EmbedFactoryOptions {
  title?: string;
  description?: string;
  footer?: string;
  thumbnail?: string;
  image?: string;
  fields?: { name: string; value: string; inline?: boolean }[];
  timestamp?: boolean;
}

function build(color: number, opts: EmbedFactoryOptions): EmbedBuilder {
  const e = new EmbedBuilder().setColor(color);
  if (opts.title) e.setTitle(opts.title);
  if (opts.description) e.setDescription(opts.description);
  if (opts.footer) e.setFooter({ text: opts.footer });
  if (opts.thumbnail) e.setThumbnail(opts.thumbnail);
  if (opts.image) e.setImage(opts.image);
  if (opts.fields?.length) e.addFields(opts.fields);
  if (opts.timestamp ?? true) e.setTimestamp(new Date());
  return e;
}

export const embeds = {
  success: (opts: EmbedFactoryOptions): EmbedBuilder => build(Colors.Success, opts),
  error: (opts: EmbedFactoryOptions): EmbedBuilder => build(Colors.Danger, opts),
  info: (opts: EmbedFactoryOptions): EmbedBuilder => build(Colors.Info, opts),
  warning: (opts: EmbedFactoryOptions): EmbedBuilder => build(Colors.Warning, opts),
  loading: (opts: EmbedFactoryOptions): EmbedBuilder => build(Colors.Loading, opts),
  custom: (color: number, opts: EmbedFactoryOptions): EmbedBuilder => build(color, opts),
};
