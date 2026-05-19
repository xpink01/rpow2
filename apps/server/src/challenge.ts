import { Router } from 'express';
import { db, getStats } from './db.js';
import crypto from 'crypto';

const router = Router();

// 生成16字节随机nonce前缀（32位十六进制）
export function generateNoncePrefix(): string {
  return crypto.randomBytes(16).toString('hex');
}

// 获取当前ISO时间字符串
function nowIso(): string {
  return new Date().toISOString();
}

// POST /challenge - 发放挖矿挑战
router.post('/', (req, res) => {
  const sessionToken = req.headers['x-session-token'] as string;
  let userId: string | null = null;

  // 如有会话，关联到用户
  if (sessionToken) {
    const row = db.prepare('SELECT user_id FROM sessions WHERE token = ? AND expires_at > ?').get(sessionToken, nowIso()) as any;
    if (row) userId = row.user_id;
  }

  const stats = getStats();
  const difficulty = stats.current_difficulty;
  const noncePrefix = generateNoncePrefix();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5分钟有效期
  const challengeId = crypto.randomUUID(); // 显式生成UUID，避免lastInsertRowid不匹配

  db.prepare('INSERT INTO challenges (id, user_id, nonce_prefix, difficulty_bits, expires_at) VALUES (?, ?, ?, ?, ?)')
    .run(challengeId, userId, noncePrefix, difficulty, expiresAt);

  res.json({
    challenge_id: challengeId,
    nonce_prefix: noncePrefix,
    difficulty_bits: difficulty,
  });
});

export default router;
