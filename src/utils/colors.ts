export const Colors = {
  Primary: 0x5865f2,
  Secondary: 0xff73fa,
  Success: 0x57f287,
  Danger: 0xed4245,
  Warning: 0xfee75c,
  Info: 0x5865f2,
  Loading: 0x99aab5,
  Neutral: 0x2b2d31,
} as const;

export function hexToInt(hex: string): number {
  const cleaned = hex.replace('#', '').trim();
  return parseInt(cleaned, 16);
}

export function intToHex(int: number): string {
  return `#${int.toString(16).padStart(6, '0').toUpperCase()}`;
}

export function isValidHex(input: string): boolean {
  return /^#?[0-9a-fA-F]{6}$/.test(input.trim());
}
