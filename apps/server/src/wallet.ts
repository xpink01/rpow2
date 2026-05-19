import { Router } from 'express';
import { db } from './db.js';

const router = Router();

// 获取当前ISO时间字符串
function nowIso(): string {
  return new Date().toISOString();
}

// GET /wallet - 查询用户钱包余额和Token列表
router.get('/', (req, res) => {
  const sessionToken = req.headers['x-session-token'] as string;
  if (!sessionToken) {
    return res.status(401).json({ error: '未提供会话' });
  }

  // 验证会话有效性
  const row = db.prepare('SELECT u.email FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.token = ? AND s.expires_at > ?').get(sessionToken, nowIso()) as any;

  if (!row) {
    return res.status(401).json({ error: '会话无效' });
  }

  const email = row.email;

  // 计算总余额
  const balanceRow = db.prepare('SELECT COALESCE(SUM(CAST(value AS REAL)), 0) as balance FROM tokens WHERE owner_email = ?').get(email) as any;

  // 查询所有Token
  const tokens = db.prepare(
    'SELECT id, value, issued_at, signature, challenge_id, nonce, minted_at FROM tokens WHERE owner_email = ? ORDER BY minted_at DESC'
  ).all(email);

  res.json({
    email,
    balance: balanceRow.balance,
    tokens,
  });
});

export default router;
