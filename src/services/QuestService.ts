import type { VoiceState } from 'discord.js';
import { db } from '../database/db.js';
import { addBalance } from '../database/repositories/economy.js';
import { addXp } from '../database/repositories/levels.js';

export interface QuestDef {
  id: string;
  description: string;
  metric: 'messages' | 'voice_minutes';
  target: number;
  reward: { coins?: number; xp?: number };
}

export const TODAY_QUESTS: QuestDef[] = [
  {
    id: 'msg-50',
    description: 'Отправь 50 сообщений',
    metric: 'messages',
    target: 50,
    reward: { coins: 100, xp: 50 },
  },
  {
    id: 'msg-200',
    description: 'Отправь 200 сообщений',
    metric: 'messages',
    target: 200,
    reward: { coins: 500, xp: 200 },
  },
  {
    id: 'voice-30',
    description: 'Проведи 30 минут в голосе',
    metric: 'voice_minutes',
    target: 30,
    reward: { coins: 200, xp: 100 },
  },
];

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getProgress(
  guildId: string,
  userId: string,
): { quest: QuestDef; progress: number; completed: boolean }[] {
  const date = todayKey();
  const rows = db
    .prepare<
      [string, string, string],
      { quest_id: string; progress: number; completed: number }
    >('SELECT quest_id, progress, completed FROM user_quests WHERE guild_id = ? AND user_id = ? AND date = ?')
    .all(guildId, userId, date);
  const map = new Map(rows.map((r) => [r.quest_id, r]));
  return TODAY_QUESTS.map((q) => {
    const row = map.get(q.id);
    return { quest: q, progress: row?.progress ?? 0, completed: !!row?.completed };
  });
}

export async function handleQuestProgress(
  guildId: string,
  userId: string,
  metric: 'messages' | 'voice_minutes',
  delta: number,
): Promise<void> {
  const date = todayKey();
  for (const quest of TODAY_QUESTS) {
    if (quest.metric !== metric) continue;
    const row = db
      .prepare<
        [string, string, string, string],
        { progress: number; completed: number }
      >('SELECT progress, completed FROM user_quests WHERE guild_id = ? AND user_id = ? AND quest_id = ? AND date = ?')
      .get(guildId, userId, quest.id, date);

    const prevProgress = row?.progress ?? 0;
    if (row?.completed) continue;

    const newProgress = prevProgress + delta;
    const completed = newProgress >= quest.target ? 1 : 0;

    db.prepare(
      `INSERT INTO user_quests (guild_id, user_id, quest_id, progress, completed, date)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(guild_id, user_id, quest_id, date) DO UPDATE SET
         progress = excluded.progress, completed = excluded.completed`,
    ).run(guildId, userId, quest.id, newProgress, completed, date);

    if (completed) {
      if (quest.reward.coins) addBalance(guildId, userId, quest.reward.coins);
      if (quest.reward.xp) addXp(guildId, userId, quest.reward.xp);
    }
  }
}

const voiceJoined = new Map<string, number>();

export async function handleVoiceQuest(oldState: VoiceState, newState: VoiceState): Promise<void> {
  const userId = newState.id;
  const guildId = newState.guild.id;
  const key = `${guildId}:${userId}`;

  if (!oldState.channelId && newState.channelId) {
    voiceJoined.set(key, Date.now());
  } else if (oldState.channelId && !newState.channelId) {
    const start = voiceJoined.get(key);
    if (start) {
      const minutes = Math.floor((Date.now() - start) / 60_000);
      voiceJoined.delete(key);
      if (minutes > 0) await handleQuestProgress(guildId, userId, 'voice_minutes', minutes);
    }
  }
}
