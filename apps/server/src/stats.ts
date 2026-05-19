import { Router } from 'express';
import { db, getStats } from './db.js';

const router = Router();

// GET /stats - 网络实时统计
router.get('/', (req, res) => {
  const stats = getStats();
  const minted = parseFloat(stats.total_minted);
  const totalSupply = 21_000_000;
  const remaining = Math.max(0, totalSupply - minted);
  const progress = ((minted / totalSupply) * 100).toFixed(1);
  const halvingNumber = Math.floor(minted / 1_000_000);
  const nextHalvingThreshold = (halvingNumber + 1) * 1_000_000;
  const nextHalving = Math.max(0, nextHalvingThreshold - minted).toFixed(0);
  const nextReward = (parseFloat(stats.current_reward) / 2).toFixed(4);
  const nextDifficulty = stats.current_difficulty + 1;

  // 流通量 = 已铸造量（暂未扣除包装量）
  const circulating = minted;
  const transferredRow = db.prepare('SELECT COALESCE(SUM(CAST(amount AS REAL)), 0) as total FROM transfers').get() as any;
  const transferred = parseFloat(transferredRow.total);

  // 统计独立矿工数
  const minersRow = db.prepare('SELECT COUNT(DISTINCT owner_email) as count FROM tokens').get() as any;
  const miners = parseInt(minersRow.count);

  const avgPerMiner = miners > 0 ? (minted / miners).toFixed(0) : '0';

  res.json({
    network_live: true,
    miners,
    minted: minted.toFixed(0),
    circulating: circulating.toFixed(0),
    transferred: transferred.toFixed(0),
    supply_progress: `${progress}%`,
    total_supply: totalSupply.toString(),
    remaining: remaining.toFixed(0),
    difficulty: stats.current_difficulty,
    reward: parseFloat(stats.current_reward).toFixed(3),
    halving: halvingNumber,
    next_halving: nextHalving,
    next_reward: nextReward,
    next_difficulty: nextDifficulty,
    wrapped: '0',
    wrap_rate: '0.0%',
    velocity: '0.0%',
    avg_per_miner: avgPerMiner,
  });
});

export default router;
