import { Router } from 'express';
import { db } from './db.js';

const router = Router();

// 获取当前ISO时间字符串
function nowIso(): string {
  return new Date().toISOString();
}

// POST /send - 邮箱转账（FIFO Token拆分）
router.post('/', (req, res) => {
  const { to_email, amount } = req.body;
  const sessionToken = req.headers['x-session-token'] as string;

  if (!sessionToken) return res.status(401).json({ error: '未提供会话' });
  if (!to_email || !amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
    return res.status(400).json({ error: '请求参数无效' });
  }

  // 验证发送方会话
  const row = db.prepare('SELECT u.email FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.token = ? AND s.expires_at > ?').get(sessionToken, nowIso()) as any;

  if (!row) return res.status(401).json({ error: '会话无效' });
  const fromEmail = row.email;

  // 禁止转账给自己
  if (fromEmail === to_email) {
    return res.status(400).json({ error: '不能转账给自己' });
  }

  const sendAmount = parseFloat(amount);

  // 数据库事务：原子性转账
  const transaction = db.transaction(() => {
    // 检查余额
    const balRow = db.prepare('SELECT COALESCE(SUM(CAST(value AS REAL)), 0) as balance FROM tokens WHERE owner_email = ?').get(fromEmail) as any;
    const balance = parseFloat(balRow.balance);
    if (balance < sendAmount) {
      throw new Error('余额不足');
    }

    // 按FIFO顺序选取Token（先铸造的先使用）
    const tokenRows = db.prepare('SELECT id, value FROM tokens WHERE owner_email = ? ORDER BY minted_at ASC').all(fromEmail) as any[];

    let remaining = sendAmount;
    const transferredIds: string[] = [];

    for (const token of tokenRows) {
      if (remaining <= 0) break;
      const tokenValue = parseFloat(token.value);

      if (tokenValue <= remaining) {
        // 整个Token转移
        db.prepare('UPDATE tokens SET owner_email = ? WHERE id = ?').run(to_email, token.id);
        transferredIds.push(token.id);
        remaining -= tokenValue;
      } else {
        // Token拆分：更新发送方余额，创建新Token给接收方
        const newValueForSender = tokenValue - remaining;
        db.prepare('UPDATE tokens SET value = ? WHERE id = ?').run(newValueForSender.toFixed(9), token.id);

        const newTokenResult = db.prepare(
          `INSERT INTO tokens (owner_email, value, issued_at, signature, challenge_id, nonce, minted_at)
           SELECT ?, ?, issued_at, signature, challenge_id, nonce, CURRENT_TIMESTAMP FROM tokens WHERE id = ?`
        ).run(to_email, remaining.toFixed(9), token.id);

        transferredIds.push(String(newTokenResult.lastInsertRowid));
        remaining = 0;
      }
    }

    // 记录转账
    db.prepare(
      'INSERT INTO transfers (from_email, to_email, amount, token_ids) VALUES (?, ?, ?, ?)'
    ).run(fromEmail, to_email, sendAmount.toFixed(9), JSON.stringify(transferredIds));

    return { amount: sendAmount, to_email };
  });

  try {
    const result = transaction();
    res.json({ success: true, amount: result.amount.toFixed(9), to_email: result.to_email });
  } catch (e: any) {
    console.error('转账错误:', e);
    res.status(400).json({ error: e.message || '转账失败' });
  }
});

export default router;
