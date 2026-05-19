import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../.env');

// Node 22 原生 API，绕过 tsx/esbuild 干扰
try {
  (process as any).loadEnvFile(envPath);
  console.log('[环境变量] 已从以下路径加载:', envPath);
console.log('[环境变量] RESEND_API_KEY:', process.env.RESEND_API_KEY);
} catch (e: any) {
  console.error('[环境变量] 加载 .env 失败:', e.message);
}

import express from 'express';
import cors from 'cors';
import { initDb } from './db.js';
import authRouter from './auth.js';
import challengeRouter from './challenge.js';
import mintRouter from './mint.js';
import walletRouter from './wallet.js';
import sendRouter from './send.js';
import ledgerRouter from './ledger.js';
import statsRouter from './stats.js';
import adminRouter from './admin.js';

const app = express();
const PORT = process.env.PORT || 8080;

// 跨域配置
app.use(cors({
  origin: process.env.WEB_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());

// 路由注册
app.use('/auth', authRouter);
app.use('/challenge', challengeRouter);
app.use('/mint', mintRouter);
app.use('/wallet', walletRouter);
app.use('/send', sendRouter);
app.use('/ledger', ledgerRouter);
app.use('/stats', statsRouter);
app.use('/admin', adminRouter);

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: '正常', timestamp: new Date().toISOString() });
});

// 404 处理
app.use((req, res) => {
  res.status(404).json({ error: '接口不存在' });
});

async function main() {
  await initDb();
  app.listen(PORT, () => {
    console.log(`[RPOW2 服务器] 运行于 http://localhost:${PORT}`);
    console.log(`[RPOW2 服务器] 挖矿难度: ${process.env.DIFFICULTY_BITS || 20} bits`);
    console.log(`[RPOW2 服务器] 测试收件箱: ${process.env.RPOW_TEST_INBOX || 'false'}`);
    console.log(`[RPOW2 服务器] 后台管理: http://localhost:${PORT}/admin/dashboard (密钥: ${process.env.ADMIN_KEY || 'admin123456'})`);
  });
}

main().catch(console.error);
