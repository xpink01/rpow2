import { Router } from 'express';
import { db } from './db.js';
import { Resend } from 'resend';
import crypto from 'crypto';

const router = Router();
// 延迟初始化，确保 .env 已加载
let _resend: any = null;
function getResend() {
  if (!_resend) {
    _resend = new Resend(process.env.RESEND_API_KEY || 're_test');
  }
  return _resend;
}

function generateToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

function nowIso(): string {
  return new Date().toISOString();
}

router.post('/login', async (req, res) => {
  const { email } = req.body;
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: '邮箱格式无效' });
  }

  const token = generateToken();
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  const userStmt = db.prepare('INSERT INTO users (email) VALUES (?) ON CONFLICT(email) DO UPDATE SET email = ? RETURNING id');
  const userId = (userStmt.get(email, email) as any).id;

  db.prepare('INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)').run(userId, token, expiresAt);

  const baseUrl = process.env.MAGIC_LINK_BASE_URL || 'http://localhost:8080';
  const magicLink = `${baseUrl}/auth/complete?token=${token}`;

  if (process.env.RPOW_TEST_INBOX === 'true') {
    console.log(`[测试收件箱] ${email} 的魔法链接: ${magicLink}`);
    return res.json({ success: true, test_link: magicLink });
  }

  try {
    const result = await getResend().emails.send({
      from: process.env.EMAIL_FROM || 'rpow2 <no-reply@rpow2.com>',
      to: email,
      subject: 'RPOW2登录',
      text: `点击链接登录: ${magicLink}\n\n此链接15分钟内有效。`,
    });
    
    console.log('[Resend响应]', JSON.stringify(result));
    
    if (result.error) {
      console.error('Resend返回错误:', result.error);
      return res.status(500).json({ error: '邮件发送失败: ' + result.error.message });
    }
    
    console.log('[邮件已发送]', email, 'ID:', result.data?.id);
    res.json({ success: true });
  } catch (e: any) {
    console.error('邮件发送异常:', e);
    res.status(500).json({ error: '邮件发送失败: ' + e.message });
  }
});

router.get('/complete', (req, res) => {
  const { token } = req.query;
  if (!token || typeof token !== 'string') {
    return res.status(400).json({ error: '缺少令牌' });
  }

  const session = db.prepare('SELECT s.*, u.email FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.token = ? AND s.expires_at > ?').get(token, nowIso()) as any;

  if (!session) {
    return res.status(401).json({ error: '令牌无效或已过期' });
  }

  db.prepare('UPDATE sessions SET expires_at = ? WHERE id = ?').run(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), session.id);

  const webOrigin = process.env.WEB_ORIGIN || 'http://localhost:5173';
  res.redirect(`${webOrigin}/login?session=${session.token}`);
});

router.post('/verify', (req, res) => {
  const { session_token } = req.body;
  if (!session_token) {
    return res.status(401).json({ error: '未提供会话' });
  }

  const row = db.prepare('SELECT s.*, u.email FROM sessions s JOIN users u ON s.user_id = u.id WHERE s.token = ? AND s.expires_at > ?').get(session_token, nowIso()) as any;

  if (!row) {
    return res.status(401).json({ error: '会话无效' });
  }

  res.json({ user: { id: row.user_id, email: row.email } });
});

export default router;
