import { Router } from 'express';
import { db, getStats } from './db.js';
import { signToken } from './signing.js';
import crypto from 'crypto';

const router = Router();

// 获取当前ISO时间字符串
function nowIso(): string {
  return new Date().toISOString();
}

// 计算哈希末尾连续零比特数
export function trailingZeroBits(hash: Buffer): number {
  let bits = 0;
  for (let i = hash.length - 1; i >= 0; i--) {
    const byte = hash[i];
    if (byte === 0) {
      bits += 8;
      continue;
    }
    for (let b = 0; b < 8; b++) {
      if ((byte & (1 << b)) === 0) bits++;
      else return bits;
    }
    return bits;
  }
  return bits;
}

// 验证工作量证明
export function verifyPoW(noncePrefixHex: string, nonce: string, difficultyBits: number): boolean {
  const prefix = Buffer.from(noncePrefixHex, 'hex');
  const nonceBig = BigInt(nonce);
  const nonceBuf = Buffer.alloc(8);
  nonceBuf.writeBigUInt64LE(nonceBig, 0);
  const preimage = Buffer.concat([prefix, nonceBuf]);
  const hash = crypto.createHash('sha256').update(preimage).digest();
  return trailingZeroBits(hash) >= difficultyBits;
}

// POST /mint - 验证PoW并铸造Token
router.post('/', (req, res) => {
  const { challenge_id, nonce } = req.body;
  const sessionToken = req.headers['x-session-token'] as string;

  if (!challenge_id || !nonce) {
    return res.status(400).json({ error: '缺少challenge_id或nonce' });
  }

  // 验证用户会话
  let userEmail: string;
  if (sessionToken) {
    const row = db.prepare('SELECT u.email FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.token = ? AND s.expires_at > ?').get(sessionToken, nowIso()) as any;
    if (!row) {
      return res.status(401).json({ error: '会话无效' });
    }
    userEmail = row.email;
  } else {
    return res.status(401).json({ error: '铸造Token需要登录' });
  }

  // 数据库事务：原子性验证+铸造
  const transaction = db.transaction(() => {
    // 锁定挑战记录（未使用且未过期）
    const challenge = db.prepare('SELECT * FROM challenges WHERE id = ? AND used_at IS NULL AND expires_at > ?').get(challenge_id, nowIso()) as any;

    if (!challenge) {
      throw new Error('挑战不存在、已被使用或已过期');
    }

    // 验证工作量证明
    if (!verifyPoW(challenge.nonce_prefix, nonce, challenge.difficulty_bits)) {
      throw new Error('工作量证明验证失败');
    }

    // 获取当前奖励
    const stats = getStats();
    const reward = parseFloat(stats.current_reward);

    // 标记挑战已使用
    db.prepare('UPDATE challenges SET used_at = CURRENT_TIMESTAMP WHERE id = ?').run(challenge_id);

    // 铸造Token（显式UUID）
    const issuedAt = nowIso();
    const tokenId = crypto.randomUUID();

    db.prepare(
      `INSERT INTO tokens (id, owner_email, value, issued_at, signature, challenge_id, nonce)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(tokenId, userEmail, reward.toFixed(9), issuedAt, '', challenge_id, nonce);

    // 签名Token
    const signature = signToken(tokenId, userEmail, reward.toFixed(9), issuedAt);
    db.prepare('UPDATE tokens SET signature = ? WHERE id = ?').run(signature, tokenId);

    // 更新全网统计
    const newMinted = parseFloat(stats.total_minted) + reward;
    db.prepare('UPDATE network_stats SET total_minted = ?, updated_at = CURRENT_TIMESTAMP WHERE id = 1').run(newMinted.toFixed(9));

    // 检查是否需要调整难度/奖励（每100万枚减半+1bit）
    const halvingNumber = Math.floor(newMinted / 1_000_000);
    const expectedReward = 50 / Math.pow(2, halvingNumber);
    const expectedDifficulty = 20 + halvingNumber;

    if (Math.abs(parseFloat(stats.current_reward) - expectedReward) > 0.0001 ||
        stats.current_difficulty !== expectedDifficulty) {
      db.prepare('UPDATE network_stats SET current_reward = ?, current_difficulty = ?, last_halving_at = CURRENT_TIMESTAMP WHERE id = 1')
        .run(expectedReward.toFixed(9), expectedDifficulty);
    }

    return { tokenId, reward, issuedAt };
  });

  try {
    const result = transaction();
    res.json({
      token: {
        id: result.tokenId,
        value: result.reward.toFixed(9),
        issued_at: result.issuedAt,
      }
    });
  } catch (e: any) {
    console.error('铸造错误:', e);
    res.status(400).json({ error: e.message || '内部错误' });
  }
});

export default router;
