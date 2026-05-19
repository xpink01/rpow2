import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// WSL2中 /mnt/ 是Windows挂载盘，SQLite文件锁不兼容
// 自动检测并切换到WSL2本地文件系统
let dbPath: string;
const wslLocalPath = path.join('/tmp', 'rpow2-clone', 'rpow2.db');
const defaultPath = path.resolve(__dirname, '../../rpow2.db');

if (defaultPath.startsWith('/mnt/') && fs.existsSync('/proc/version') && fs.readFileSync('/proc/version', 'utf8').includes('WSL')) {
  fs.mkdirSync(path.dirname(wslLocalPath), { recursive: true });
  dbPath = wslLocalPath;
  console.log('[数据库] 检测到WSL2环境，使用本地路径:', dbPath);
} else {
  dbPath = defaultPath;
}

export const db = new Database(dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      email TEXT UNIQUE NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
      token TEXT UNIQUE NOT NULL,
      expires_at DATETIME NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS challenges (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
      nonce_prefix TEXT NOT NULL,
      difficulty_bits INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      used_at DATETIME,
      expires_at DATETIME NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tokens (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      owner_email TEXT NOT NULL,
      value TEXT NOT NULL,
      issued_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      signature TEXT NOT NULL,
      challenge_id TEXT UNIQUE NOT NULL,
      nonce TEXT NOT NULL,
      minted_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS transfers (
      id TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(16)))),
      from_email TEXT NOT NULL,
      to_email TEXT NOT NULL,
      amount TEXT NOT NULL,
      token_ids TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS network_stats (
      id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
      total_minted TEXT DEFAULT '0',
      total_miners INTEGER DEFAULT 0,
      current_difficulty INTEGER DEFAULT 20,
      current_reward TEXT DEFAULT '50',
      last_halving_at DATETIME,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    INSERT OR IGNORE INTO network_stats (id) VALUES (1);
  `);
  console.log('[数据库] SQLite初始化完成，数据库路径:', dbPath);
}

export function getStats() {
  return db.prepare('SELECT * FROM network_stats WHERE id = 1').get() as any;
}

export function updateStats(difficulty: number, reward: string) {
  db.prepare('UPDATE network_stats SET current_difficulty = ?, current_reward = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1').run(difficulty, reward);
}

export function incrementMinted(amount: number) {
  db.prepare("UPDATE network_stats SET total_minted = CAST((CAST(total_minted AS REAL) + ?) AS TEXT), updated_at = CURRENT_TIMESTAMP WHERE id = 1").run(amount);
}

export function incrementMiners(delta: number) {
  db.prepare('UPDATE network_stats SET total_miners = MAX(0, total_miners + ?), updated_at = CURRENT_TIMESTAMP WHERE id = 1').run(delta);
}
