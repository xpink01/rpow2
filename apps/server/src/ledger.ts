import { Router } from 'express';
import { db } from './db.js';

const router = Router();

// GET /ledger - 公开账本（全局转账记录）
router.get('/', (req, res) => {
  const limit = Math.min(parseInt(req.query.limit as string) || 50, 200);
  const offset = parseInt(req.query.offset as string) || 0;

  const rows = db.prepare(
    'SELECT id, from_email, to_email, amount, created_at FROM transfers ORDER BY created_at DESC LIMIT ? OFFSET ?'
  ).all(limit, offset);

  res.json({ entries: rows });
});

export default router;
