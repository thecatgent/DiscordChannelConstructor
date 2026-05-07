const UNIT_MS: Record<string, number> = {
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
  w: 604_800_000,
};

export function parseDuration(input: string): number | null {
  const m = input.trim().match(/^(\d+)\s*(s|m|h|d|w|sec|min|hour|day|week)s?$/i);
  if (!m) {
    const n = Number(input);
    return Number.isFinite(n) && n > 0 ? n * 1000 : null;
  }
  const n = parseInt(m[1]!, 10);
  const unit = m[2]!.toLowerCase()[0]!;
  return n * (UNIT_MS[unit] ?? 1000);
}

export function formatDuration(ms: number): string {
  if (ms < 60_000) return `${Math.round(ms / 1000)}s`;
  if (ms < 3_600_000) return `${Math.round(ms / 60_000)}m`;
  if (ms < 86_400_000) return `${Math.round(ms / 3_600_000)}h`;
  return `${Math.round(ms / 86_400_000)}d`;
}

export function unixSeconds(date: Date | number = Date.now()): number {
  return Math.floor((typeof date === 'number' ? date : date.getTime()) / 1000);
}
