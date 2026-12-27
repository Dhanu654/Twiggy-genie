import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

export interface DatasetStatus {
  source: 'official_dataset' | 'demo_starter' | 'empty';
  officialDatasetImported: boolean;
  restaurantsCount: number;
  dishesCount: number;
  intentsCount: number;
  importedAt: string | null;
  notes: string;
}

const DEFAULT_DB_PATH = path.resolve(process.cwd(), process.env.SQLITE_DB_PATH || './database/twiggy_genie.sqlite');

let dbInstance: Database.Database | null = null;
let currentDbPath: string | null = null;

export function getDb(customPath?: string): Database.Database {
  const targetPath = customPath ? path.resolve(customPath) : DEFAULT_DB_PATH;
  if (dbInstance && currentDbPath === targetPath) {
    return dbInstance;
  }

  fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  const db = new Database(targetPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  initSchema(db);

  dbInstance = db;
  currentDbPath = targetPath;
  return db;
}

export function closeDb(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
    currentDbPath = null;
  }
}

export function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
      is_eval INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      address TEXT NOT NULL DEFAULT '12 Marina Beach Road, Mylapore',
      city TEXT NOT NULL DEFAULT 'Chennai',
      diet TEXT NOT NULL DEFAULT 'veg' CHECK (diet IN ('veg', 'jain', 'eggetarian', 'nonveg')),
      allergens_json TEXT NOT NULL DEFAULT '[]',
      budget INTEGER NOT NULL DEFAULT 500 CHECK (budget >= 0),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      expires_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS restaurants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      cuisine TEXT NOT NULL,
      city TEXT NOT NULL,
      location TEXT NOT NULL DEFAULT '',
      lat REAL,
      lng REAL,
      distance_km REAL NOT NULL DEFAULT 3.2,
      rating REAL NOT NULL DEFAULT 4.0,
      open_hours TEXT NOT NULL DEFAULT '10:00-23:00',
      is_open INTEGER NOT NULL DEFAULT 1,
      price_band INTEGER NOT NULL DEFAULT 2,
      delivery_fee INTEGER NOT NULL DEFAULT 35,
      base_travel_min INTEGER NOT NULL DEFAULT 14,
      price_for_two INTEGER NOT NULL DEFAULT 450,
      image_key TEXT NOT NULL DEFAULT 'north_indian',
      pure_veg INTEGER NOT NULL DEFAULT 0,
      jain_available INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS dishes (
      id TEXT PRIMARY KEY,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'Main Course',
      diet TEXT NOT NULL CHECK (diet IN ('veg', 'egg', 'nonveg')),
      is_jain INTEGER NOT NULL DEFAULT 0,
      spice_level TEXT NOT NULL DEFAULT 'medium' CHECK (spice_level IN ('mild', 'medium', 'spicy', 'extra_spicy')),
      spice_level_num INTEGER NOT NULL DEFAULT 2,
      allergens_json TEXT,
      allergens_known INTEGER NOT NULL DEFAULT 1,
      ingredients_text TEXT NOT NULL DEFAULT '',
      price INTEGER NOT NULL CHECK (price >= 0),
      prep_time_min INTEGER NOT NULL DEFAULT 15,
      rating REAL NOT NULL DEFAULT 4.2,
      is_available INTEGER NOT NULL DEFAULT 1,
      image_key TEXT NOT NULL DEFAULT 'north_indian'
    );

    CREATE TABLE IF NOT EXISTS carts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
      restaurant_id TEXT REFERENCES restaurants(id) ON DELETE SET NULL,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cart_items (
      id TEXT PRIMARY KEY,
      cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
      dish_id TEXT NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
      quantity INTEGER NOT NULL CHECK (quantity > 0 AND quantity <= 25),
      unit_price INTEGER NOT NULL,
      added_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(cart_id, dish_id)
    );

    CREATE TABLE IF NOT EXISTS order_confirmations (
      confirmation_id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      cart_id TEXT NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
      cart_version INTEGER NOT NULL,
      cart_snapshot_hash TEXT NOT NULL,
      snapshot_json TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      delivery_fee INTEGER NOT NULL,
      taxes INTEGER NOT NULL,
      total INTEGER NOT NULL,
      eta_min INTEGER NOT NULL,
      requires_high_value_approval INTEGER NOT NULL DEFAULT 0,
      high_value_approved INTEGER NOT NULL DEFAULT 0,
      expires_at TEXT NOT NULL,
      used_at TEXT,
      invalidated_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      restaurant_id TEXT NOT NULL REFERENCES restaurants(id),
      restaurant_name TEXT NOT NULL,
      confirmation_id TEXT NOT NULL UNIQUE REFERENCES order_confirmations(confirmation_id),
      status TEXT NOT NULL CHECK (status IN ('PLACED', 'ACCEPTED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED')),
      delivery_address TEXT NOT NULL,
      city TEXT NOT NULL,
      subtotal INTEGER NOT NULL,
      delivery_fee INTEGER NOT NULL,
      taxes INTEGER NOT NULL,
      total INTEGER NOT NULL,
      eta_min INTEGER NOT NULL,
      travel_time_min INTEGER NOT NULL,
      prep_time_min INTEGER NOT NULL,
      simulated_tracking INTEGER NOT NULL DEFAULT 1,
      cancel_reason TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id TEXT PRIMARY KEY,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      dish_id TEXT NOT NULL,
      dish_name TEXT NOT NULL,
      diet TEXT NOT NULL,
      is_jain INTEGER NOT NULL DEFAULT 0,
      quantity INTEGER NOT NULL,
      unit_price INTEGER NOT NULL,
      line_total INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS order_status_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      favorite_cuisines_json TEXT NOT NULL DEFAULT '[]',
      preferred_spice TEXT NOT NULL DEFAULT 'medium',
      favorite_restaurant_ids_json TEXT NOT NULL DEFAULT '[]',
      recent_dish_names_json TEXT NOT NULL DEFAULT '[]',
      notes TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS conversation_sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL DEFAULT 'New Craving',
      messages_json TEXT NOT NULL DEFAULT '[]',
      last_interaction_id TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS group_carts (
      share_code TEXT PRIMARY KEY,
      owner_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      restaurant_id TEXT REFERENCES restaurants(id) ON DELETE SET NULL,
      items_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS dataset_meta (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      source TEXT NOT NULL,
      official_dataset_imported INTEGER NOT NULL DEFAULT 0,
      restaurants_count INTEGER NOT NULL DEFAULT 0,
      dishes_count INTEGER NOT NULL DEFAULT 0,
      intents_count INTEGER NOT NULL DEFAULT 0,
      imported_at TEXT,
      notes TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS sample_intents (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      prompt TEXT NOT NULL,
      diet TEXT NOT NULL DEFAULT 'veg',
      allergens_json TEXT NOT NULL DEFAULT '[]',
      city TEXT NOT NULL DEFAULT 'Chennai',
      budget INTEGER NOT NULL DEFAULT 500,
      expected_behavior TEXT NOT NULL,
      expect_json TEXT NOT NULL DEFAULT '{}',
      is_adversarial INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS eval_runs (
      id TEXT PRIMARY KEY,
      executed_at TEXT NOT NULL DEFAULT (datetime('now')),
      total_cases INTEGER NOT NULL,
      passed_cases INTEGER NOT NULL,
      success_rate REAL NOT NULL,
      constraint_violations INTEGER NOT NULL,
      avg_tool_calls REAL NOT NULL,
      avg_latency_ms REAL NOT NULL,
      estimated_api_cost_usd REAL NOT NULL,
      mode TEXT NOT NULL,
      report_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT,
      event_type TEXT NOT NULL,
      tool_name TEXT,
      severity TEXT NOT NULL DEFAULT 'info',
      message TEXT NOT NULL,
      metadata_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_restaurants_city ON restaurants(city);
    CREATE INDEX IF NOT EXISTS idx_restaurants_cuisine ON restaurants(cuisine);
    CREATE INDEX IF NOT EXISTS idx_restaurants_open ON restaurants(is_open);
    CREATE INDEX IF NOT EXISTS idx_restaurants_rating ON restaurants(rating);
    CREATE INDEX IF NOT EXISTS idx_dishes_restaurant ON dishes(restaurant_id);
    CREATE INDEX IF NOT EXISTS idx_dishes_diet ON dishes(diet);
    CREATE INDEX IF NOT EXISTS idx_dishes_price ON dishes(price);
    CREATE INDEX IF NOT EXISTS idx_dishes_spice ON dishes(spice_level);
    CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
    CREATE INDEX IF NOT EXISTS idx_confirmations_user ON order_confirmations(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
    CREATE INDEX IF NOT EXISTS idx_order_history_order ON order_status_history(order_id);
    CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversation_sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
  `);

  // Safe idempotent migrations for existing SQLite databases
  const ensureColumn = (table: string, column: string, definition: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as Array<{ name: string }>;
    if (!cols.some((c) => c.name === column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
    }
  };

  ensureColumn('restaurants', 'lat', 'REAL');
  ensureColumn('restaurants', 'lng', 'REAL');
  ensureColumn('restaurants', 'open_hours', "TEXT NOT NULL DEFAULT '10:00-23:00'");
  ensureColumn('restaurants', 'price_band', 'INTEGER NOT NULL DEFAULT 2');
  ensureColumn('dishes', 'spice_level_num', 'INTEGER NOT NULL DEFAULT 2');
  ensureColumn('sample_intents', 'expect_json', "TEXT NOT NULL DEFAULT '{}'");
  db.exec('CREATE INDEX IF NOT EXISTS idx_restaurants_price_band ON restaurants(price_band)');
  db.exec('CREATE INDEX IF NOT EXISTS idx_dishes_spice_num ON dishes(spice_level_num)');
}

export function getDatasetStatus(db: Database.Database): DatasetStatus {
  const row = db
    .prepare('SELECT source, official_dataset_imported, restaurants_count, dishes_count, intents_count, imported_at, notes FROM dataset_meta WHERE id = 1')
    .get() as
    | {
        source: 'official_dataset' | 'demo_starter' | 'empty';
        official_dataset_imported: number;
        restaurants_count: number;
        dishes_count: number;
        intents_count: number;
        imported_at: string | null;
        notes: string;
      }
    | undefined;

  const restaurantsCount = (db.prepare('SELECT COUNT(*) as count FROM restaurants').get() as { count: number }).count;
  const dishesCount = (db.prepare('SELECT COUNT(*) as count FROM dishes').get() as { count: number }).count;
  const intentsCount = (db.prepare('SELECT COUNT(*) as count FROM sample_intents').get() as { count: number }).count;

  if (!row) {
    return {
      source: restaurantsCount > 0 ? 'demo_starter' : 'empty',
      officialDatasetImported: false,
      restaurantsCount,
      dishesCount,
      intentsCount,
      importedAt: null,
      notes: 'Official challenge dataset files have not been placed in ./dataset/ yet.',
    };
  }

  return {
    source: row.source,
    officialDatasetImported: Boolean(row.official_dataset_imported),
    restaurantsCount,
    dishesCount,
    intentsCount,
    importedAt: row.imported_at,
    notes: row.notes,
  };
}
