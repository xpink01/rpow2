import { Router } from 'express';
import { db, getStats, updateStats } from './db.js';

const router = Router();

// 管理员密钥（简单方案，生产环境建议用JWT或OAuth）
const ADMIN_KEY = process.env.ADMIN_KEY || 'admin123456';

// 验证管理员身份
function isAdmin(req: any): boolean {
  const key = req.headers['x-admin-key'] as string;
  return key === ADMIN_KEY;
}

// GET /admin/dashboard - 仪表盘数据
router.get('/dashboard', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: '无权访问' });

  const stats = getStats();
  const totalUsers = (db.prepare('SELECT COUNT(*) as count FROM users').get() as any).count;
  const totalTokens = (db.prepare('SELECT COUNT(*) as count FROM tokens').get() as any).count;
  const totalTransfers = (db.prepare('SELECT COUNT(*) as count FROM transfers').get() as any).count;
  const activeSessions = (db.prepare("SELECT COUNT(*) as count FROM sessions WHERE expires_at > datetime('now')").get() as any).count;

  res.json({
    stats,
    overview: {
      total_users: totalUsers,
      total_tokens: totalTokens,
      total_transfers: totalTransfers,
      active_sessions: activeSessions,
    }
  });
});

// GET /admin/users - 用户列表
router.get('/users', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: '无权访问' });

  const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
  const offset = parseInt(req.query.offset as string) || 0;

  const users = db.prepare(
    `SELECT u.id, u.email, u.created_at,
      (SELECT COALESCE(SUM(CAST(value AS REAL)), 0) FROM tokens WHERE owner_email = u.email) as balance,
      (SELECT COUNT(*) FROM tokens WHERE owner_email = u.email) as token_count
     FROM users u
     ORDER BY u.created_at DESC
     LIMIT ? OFFSET ?`
  ).all(limit, offset);

  res.json({ users });
});

// GET /admin/miners - 矿工监控
router.get('/miners', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: '无权访问' });

  // 最近24小时的挖矿记录
  const miners = db.prepare(
    `SELECT owner_email, COUNT(*) as mint_count, SUM(CAST(value AS REAL)) as total_mined
     FROM tokens
     WHERE minted_at > datetime('now', '-1 day')
     GROUP BY owner_email
     ORDER BY total_mined DESC`
  ).all();

  // 最近10次挑战
  const recentChallenges = db.prepare(
    `SELECT c.id, c.nonce_prefix, c.difficulty_bits, c.created_at, c.used_at, u.email as user_email
     FROM challenges c
     LEFT JOIN users u ON c.user_id = u.id
     ORDER BY c.created_at DESC
     LIMIT 20`
  ).all();

  res.json({ miners, recent_challenges: recentChallenges });
});

// GET /admin/tokens - Token 审计
router.get('/tokens', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: '无权访问' });

  const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
  const offset = parseInt(req.query.offset as string) || 0;

  const tokens = db.prepare(
    `SELECT t.id, t.owner_email, t.value, t.issued_at, t.minted_at, t.challenge_id, t.nonce
     FROM tokens t
     ORDER BY t.minted_at DESC
     LIMIT ? OFFSET ?`
  ).all(limit, offset);

  res.json({ tokens });
});

// GET /admin/transfers - 转账审计
router.get('/transfers', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: '无权访问' });

  const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
  const offset = parseInt(req.query.offset as string) || 0;

  const transfers = db.prepare(
    `SELECT id, from_email, to_email, amount, token_ids, created_at
     FROM transfers
     ORDER BY created_at DESC
     LIMIT ? OFFSET ?`
  ).all(limit, offset);

  res.json({ transfers });
});

// POST /admin/difficulty - 手动调整难度
router.post('/difficulty', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: '无权访问' });

  const { difficulty_bits, reward } = req.body;
  if (!difficulty_bits || !reward || isNaN(parseFloat(reward))) {
    return res.status(400).json({ error: '参数无效' });
  }

  updateStats(parseInt(difficulty_bits), parseFloat(reward).toFixed(9));
  res.json({ success: true, difficulty_bits, reward });
});

// POST /admin/settings - 系统设置
router.post('/settings', (req, res) => {
  if (!isAdmin(req)) return res.status(403).json({ error: '无权访问' });

  const { test_inbox, difficulty_bits } = req.body;

  if (test_inbox !== undefined) {
    process.env.RPOW_TEST_INBOX = test_inbox ? 'true' : 'false';
  }
  if (difficulty_bits) {
    const stats = getStats();
    updateStats(parseInt(difficulty_bits), stats.current_reward);
  }

  res.json({ success: true, settings: { test_inbox: process.env.RPOW_TEST_INBOX, difficulty_bits: getStats().current_difficulty } });
});

export default router;
