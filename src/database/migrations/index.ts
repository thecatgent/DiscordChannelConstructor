export interface Migration {
  id: number;
  name: string;
  up: string;
}

export const migrations: Migration[] = [
  {
    id: 1,
    name: '001_initial',
    up: `
      CREATE TABLE IF NOT EXISTS guilds_config (
        guild_id TEXT PRIMARY KEY,
        language TEXT DEFAULT 'ru',
        welcome_channel_id TEXT,
        welcome_message TEXT,
        welcome_enabled INTEGER DEFAULT 0,
        logs_channel_id TEXT,
        applied_preset TEXT,
        applied_at INTEGER,
        applied_by TEXT,
        autorole_id TEXT
      );

      CREATE TABLE IF NOT EXISTS user_economy (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        balance INTEGER NOT NULL DEFAULT 0,
        last_daily INTEGER DEFAULT 0,
        last_weekly INTEGER DEFAULT 0,
        last_work INTEGER DEFAULT 0,
        last_rob INTEGER DEFAULT 0,
        PRIMARY KEY (guild_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS user_inventory (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        item_id TEXT NOT NULL,
        quantity INTEGER NOT NULL DEFAULT 1,
        PRIMARY KEY (guild_id, user_id, item_id)
      );

      CREATE TABLE IF NOT EXISTS shop_items (
        guild_id TEXT NOT NULL,
        item_id TEXT NOT NULL,
        name TEXT NOT NULL,
        price INTEGER NOT NULL,
        type TEXT NOT NULL,
        role_id TEXT,
        description TEXT,
        stock INTEGER DEFAULT -1,
        PRIMARY KEY (guild_id, item_id)
      );

      CREATE TABLE IF NOT EXISTS user_levels (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        xp INTEGER NOT NULL DEFAULT 0,
        level INTEGER NOT NULL DEFAULT 0,
        last_message_at INTEGER DEFAULT 0,
        voice_minutes INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS level_rewards (
        guild_id TEXT NOT NULL,
        level INTEGER NOT NULL,
        role_id TEXT NOT NULL,
        PRIMARY KEY (guild_id, level)
      );

      CREATE TABLE IF NOT EXISTS internal_guilds (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        name TEXT NOT NULL,
        leader_id TEXT NOT NULL,
        color TEXT,
        emoji TEXT,
        role_id TEXT,
        category_id TEXT,
        text_channel_id TEXT,
        voice_channel_id TEXT,
        treasury INTEGER NOT NULL DEFAULT 0,
        level INTEGER NOT NULL DEFAULT 1,
        xp INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL,
        UNIQUE (guild_id, name)
      );

      CREATE TABLE IF NOT EXISTS internal_guild_members (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        internal_guild_id INTEGER NOT NULL,
        joined_at INTEGER NOT NULL,
        PRIMARY KEY (guild_id, user_id),
        FOREIGN KEY (internal_guild_id) REFERENCES internal_guilds(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS guild_wars (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_a_id INTEGER NOT NULL,
        guild_b_id INTEGER NOT NULL,
        started_at INTEGER NOT NULL,
        ends_at INTEGER NOT NULL,
        score_a INTEGER NOT NULL DEFAULT 0,
        score_b INTEGER NOT NULL DEFAULT 0,
        resolved INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS guild_alliances (
        guild_a_id INTEGER NOT NULL,
        guild_b_id INTEGER NOT NULL,
        formed_at INTEGER NOT NULL,
        PRIMARY KEY (guild_a_id, guild_b_id)
      );

      CREATE TABLE IF NOT EXISTS warns (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        moderator_id TEXT NOT NULL,
        reason TEXT,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS mod_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        action TEXT NOT NULL,
        target_id TEXT NOT NULL,
        moderator_id TEXT NOT NULL,
        reason TEXT,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS custom_presets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        name TEXT NOT NULL,
        json_data TEXT NOT NULL,
        author_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        UNIQUE (guild_id, name)
      );

      CREATE TABLE IF NOT EXISTS backups (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        name TEXT NOT NULL,
        snapshot_json TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS reaction_roles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
        channel_id TEXT NOT NULL,
        emoji TEXT NOT NULL,
        role_id TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tickets (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        channel_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'open',
        created_at INTEGER NOT NULL,
        closed_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS user_quests (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        quest_id TEXT NOT NULL,
        progress INTEGER NOT NULL DEFAULT 0,
        completed INTEGER NOT NULL DEFAULT 0,
        date TEXT NOT NULL,
        PRIMARY KEY (guild_id, user_id, quest_id, date)
      );

      CREATE TABLE IF NOT EXISTS predictions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        author_id TEXT NOT NULL,
        question TEXT NOT NULL,
        options_json TEXT NOT NULL,
        ends_at INTEGER NOT NULL,
        resolved INTEGER NOT NULL DEFAULT 0,
        outcome TEXT
      );

      CREATE TABLE IF NOT EXISTS prediction_bets (
        prediction_id INTEGER NOT NULL,
        user_id TEXT NOT NULL,
        option TEXT NOT NULL,
        amount INTEGER NOT NULL,
        PRIMARY KEY (prediction_id, user_id),
        FOREIGN KEY (prediction_id) REFERENCES predictions(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS birthdays (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        date TEXT NOT NULL,
        PRIMARY KEY (guild_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS reminders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        guild_id TEXT,
        channel_id TEXT NOT NULL,
        message TEXT NOT NULL,
        remind_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS wiki_articles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        author_id TEXT NOT NULL,
        updated_at INTEGER NOT NULL,
        UNIQUE (guild_id, title)
      );

      CREATE TABLE IF NOT EXISTS user_garden (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        plant_type TEXT NOT NULL DEFAULT 'seed',
        growth_stage INTEGER NOT NULL DEFAULT 0,
        last_watered_at INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, user_id)
      );

      CREATE TABLE IF NOT EXISTS federations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        owner_guild_id TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS federation_channels (
        federation_id INTEGER NOT NULL,
        guild_id TEXT NOT NULL,
        channel_id TEXT NOT NULL,
        webhook_url TEXT NOT NULL,
        PRIMARY KEY (federation_id, guild_id),
        FOREIGN KEY (federation_id) REFERENCES federations(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS tempvoice_config (
        guild_id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL,
        trigger_channel_id TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS tempvoice_active (
        channel_id TEXT PRIMARY KEY,
        owner_id TEXT NOT NULL,
        guild_id TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );

      CREATE TABLE IF NOT EXISTS automod_config (
        guild_id TEXT PRIMARY KEY,
        anti_spam_enabled INTEGER DEFAULT 0,
        anti_spam_threshold INTEGER DEFAULT 5,
        anti_invite INTEGER DEFAULT 0,
        anti_link INTEGER DEFAULT 0,
        anti_caps INTEGER DEFAULT 0,
        anti_caps_threshold INTEGER DEFAULT 70,
        anti_raid INTEGER DEFAULT 0,
        captcha INTEGER DEFAULT 0,
        blocked_words TEXT DEFAULT '[]'
      );

      CREATE TABLE IF NOT EXISTS giveaways (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        channel_id TEXT NOT NULL,
        message_id TEXT,
        prize TEXT NOT NULL,
        winners INTEGER NOT NULL DEFAULT 1,
        ends_at INTEGER NOT NULL,
        ended INTEGER NOT NULL DEFAULT 0,
        host_id TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS giveaway_entries (
        giveaway_id INTEGER NOT NULL,
        user_id TEXT NOT NULL,
        PRIMARY KEY (giveaway_id, user_id),
        FOREIGN KEY (giveaway_id) REFERENCES giveaways(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS sound_clips (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        name TEXT NOT NULL,
        url TEXT NOT NULL,
        uploader_id TEXT NOT NULL,
        UNIQUE (guild_id, name)
      );

      CREATE TABLE IF NOT EXISTS quiet_schedule (
        guild_id TEXT PRIMARY KEY,
        from_hour INTEGER NOT NULL,
        to_hour INTEGER NOT NULL,
        active INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS constitution_rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        text TEXT NOT NULL,
        ratified_at INTEGER
      );

      CREATE TABLE IF NOT EXISTS constitution_proposals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        guild_id TEXT NOT NULL,
        proposal TEXT NOT NULL,
        author_id TEXT NOT NULL,
        message_id TEXT,
        channel_id TEXT,
        votes_yes INTEGER NOT NULL DEFAULT 0,
        votes_no INTEGER NOT NULL DEFAULT 0,
        ends_at INTEGER NOT NULL,
        resolved INTEGER NOT NULL DEFAULT 0
      );

      CREATE TABLE IF NOT EXISTS message_stats (
        guild_id TEXT NOT NULL,
        user_id TEXT NOT NULL,
        channel_id TEXT NOT NULL,
        date TEXT NOT NULL,
        count INTEGER NOT NULL DEFAULT 0,
        PRIMARY KEY (guild_id, user_id, channel_id, date)
      );

      CREATE TABLE IF NOT EXISTS embed_templates (
        guild_id TEXT NOT NULL,
        name TEXT NOT NULL,
        json_data TEXT NOT NULL,
        author_id TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        PRIMARY KEY (guild_id, name)
      );

      CREATE INDEX IF NOT EXISTS idx_warns_user ON warns(guild_id, user_id);
      CREATE INDEX IF NOT EXISTS idx_modlogs_guild ON mod_logs(guild_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_user_levels_xp ON user_levels(guild_id, xp DESC);
      CREATE INDEX IF NOT EXISTS idx_user_economy_balance ON user_economy(guild_id, balance DESC);
      CREATE INDEX IF NOT EXISTS idx_giveaways_active ON giveaways(ended, ends_at);
      CREATE INDEX IF NOT EXISTS idx_reminders_due ON reminders(remind_at);
      CREATE INDEX IF NOT EXISTS idx_message_stats_date ON message_stats(guild_id, date);
    `,
  },
];
