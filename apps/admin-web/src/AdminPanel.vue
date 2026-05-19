<template>
  <div>
    <div v-if="!authenticated">
      <div class="login-box">
        <h2>管理员登录</h2>
        <p>请输入管理员密钥：</p>
        <input 
          v-model="adminKey" 
          type="password" 
          placeholder="管理员密钥" 
          @keyup.enter="login"
        />
        <button @click="login">进入后台</button>
        <p v-if="error" class="error">{{ error }}</p>
      </div>
    </div>
    <div v-else>
      <div class="admin-nav">
        <button 
          v-for="t in tabs" 
          :key="t.key"
          @click="tab = t.key; loadTab()"
          :class="{active: tab === t.key}"
        >
          {{ t.label }}
        </button>
        <button @click="logout" class="logout">退出</button>
      </div>

      <!-- 仪表盘 -->
      <div v-if="tab === 'dashboard'" class="panel">
        <h3>📊 数据概览</h3>
        <div v-if="loading">加载中...</div>
        <div v-else class="grid">
          <div class="card">
            <div class="label">总用户数</div>
            <div class="value">{{ dashboard.overview?.total_users || 0 }}</div>
          </div>
          <div class="card">
            <div class="label">总 Token 数</div>
            <div class="value">{{ dashboard.overview?.total_tokens || 0 }}</div>
          </div>
          <div class="card">
            <div class="label">总转账数</div>
            <div class="value">{{ dashboard.overview?.total_transfers || 0 }}</div>
          </div>
          <div class="card">
            <div class="label">活跃会话</div>
            <div class="value">{{ dashboard.overview?.active_sessions || 0 }}</div>
          </div>
          <div class="card">
            <div class="label">已铸造总量</div>
            <div class="value">{{ dashboard.stats?.total_minted || 0 }}</div>
          </div>
          <div class="card">
            <div class="label">当前难度</div>
            <div class="value">{{ dashboard.stats?.current_difficulty || 0 }} bits</div>
          </div>
          <div class="card">
            <div class="label">当前奖励</div>
            <div class="value">{{ dashboard.stats?.current_reward || 0 }} RPOW</div>
          </div>
          <div class="card">
            <div class="label">矿工数</div>
            <div class="value">{{ dashboard.stats?.total_miners || 0 }}</div>
          </div>
        </div>
      </div>

      <!-- 用户管理 -->
      <div v-if="tab === 'users'" class="panel">
        <h3>👥 用户列表</h3>
        <div v-if="loading">加载中...</div>
        <table v-else>
          <thead>
            <tr><th>邮箱</th><th>余额</th><th>Token数</th><th>注册时间</th></tr>
          </thead>
          <tbody>
            <tr v-for="u in users" :key="u.id">
              <td>{{ u.email }}</td>
              <td>{{ u.balance }}</td>
              <td>{{ u.token_count }}</td>
              <td>{{ formatDate(u.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 挖矿监控 -->
      <div v-if="tab === 'miners'" class="panel">
        <h3>⛏️ 矿工监控（24小时）</h3>
        <div v-if="loading">加载中...</div>
        <div v-else>
          <h4>活跃矿工</h4>
          <table>
            <thead>
              <tr><th>邮箱</th><th>铸造次数</th><th>总挖矿量</th></tr>
            </thead>
            <tbody>
              <tr v-for="m in miners" :key="m.owner_email">
                <td>{{ m.owner_email }}</td>
                <td>{{ m.mint_count }}</td>
                <td>{{ m.total_mined }}</td>
              </tr>
            </tbody>
          </table>
          <h4>最近挑战</h4>
          <table>
            <thead>
              <tr><th>ID</th><th>用户</th><th>难度</th><th>状态</th><th>时间</th></tr>
            </thead>
            <tbody>
              <tr v-for="c in recentChallenges" :key="c.id">
                <td>{{ c.id.slice(0,8) }}...</td>
                <td>{{ c.user_email || '匿名' }}</td>
                <td>{{ c.difficulty_bits }} bits</td>
                <td>{{ c.used_at ? '已使用' : '待使用' }}</td>
                <td>{{ formatDate(c.created_at) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Token 审计 -->
      <div v-if="tab === 'tokens'" class="panel">
        <h3>🪙 Token 审计</h3>
        <div v-if="loading">加载中...</div>
        <table v-else>
          <thead>
            <tr><th>ID</th><th>持有者</th><th>面值</th><th>铸造时间</th><th>挑战ID</th></tr>
          </thead>
          <tbody>
            <tr v-for="t in tokens" :key="t.id">
              <td>{{ t.id.slice(0,8) }}...</td>
              <td>{{ t.owner_email }}</td>
              <td>{{ t.value }}</td>
              <td>{{ formatDate(t.minted_at) }}</td>
              <td>{{ t.challenge_id.slice(0,8) }}...</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 转账审计 -->
      <div v-if="tab === 'transfers'" class="panel">
        <h3>💸 转账审计</h3>
        <div v-if="loading">加载中...</div>
        <table v-else>
          <thead>
            <tr><th>发送方</th><th>接收方</th><th>金额</th><th>时间</th></tr>
          </thead>
          <tbody>
            <tr v-for="tr in transfers" :key="tr.id">
              <td>{{ tr.from_email }}</td>
              <td>{{ tr.to_email }}</td>
              <td>{{ tr.amount }}</td>
              <td>{{ formatDate(tr.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 系统设置 -->
      <div v-if="tab === 'settings'" class="panel">
        <h3>⚙️ 系统设置</h3>
        <div class="settings-form">
          <p>
            <label>挖矿难度 (bits):</label><br/>
            <input v-model="settings.difficulty" type="number" />
          </p>
          <p>
            <label>挖矿奖励 (RPOW):</label><br/>
            <input v-model="settings.reward" type="number" step="0.001" />
          </p>
          <p>
            <label>测试收件箱模式:</label><br/>
            <select v-model="settings.testInbox">
              <option :value="true">开启（链接打印到控制台）</option>
              <option :value="false">关闭（发送真实邮件）</option>
            </select>
          </p>
          <button @click="saveSettings" :disabled="saving">{{ saving ? '保存中...' : '保存设置' }}</button>
          <p v-if="settingsMessage" :class="settingsType">{{ settingsMessage }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'

const adminKey = ref('')
const authenticated = ref(false)
const error = ref('')
const tab = ref('dashboard')
const loading = ref(false)

const tabs = [
  { key: 'dashboard', label: '📊 仪表盘' },
  { key: 'users', label: '👥 用户管理' },
  { key: 'miners', label: '⛏️ 挖矿监控' },
  { key: 'tokens', label: '🪙 Token审计' },
  { key: 'transfers', label: '💸 转账审计' },
  { key: 'settings', label: '⚙️ 系统设置' },
]

const dashboard = ref<any>({})
const users = ref<any[]>([])
const miners = ref<any[]>([])
const recentChallenges = ref<any[]>([])
const tokens = ref<any[]>([])
const transfers = ref<any[]>([])

const settings = ref({ difficulty: 20, reward: 50, testInbox: true })
const saving = ref(false)
const settingsMessage = ref('')
const settingsType = ref('')

function formatDate(d: string) {
  return new Date(d).toLocaleString()
}

async function api(path: string, options: RequestInit = {}) {
  const res = await fetch(`/api/admin${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Admin-Key': adminKey.value,
      ...(options.headers || {}),
    },
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: '请求失败' }))
    throw new Error(err.error || `HTTP ${res.status}`)
  }
  return res.json()
}

async function login() {
  if (!adminKey.value) {
    error.value = '请输入密钥'
    return
  }
  try {
    await api('/dashboard')
    authenticated.value = true
    error.value = ''
    sessionStorage.setItem('rpow_admin_key', adminKey.value)
    loadTab()
  } catch (e: any) {
    error.value = e.message
    authenticated.value = false
  }
}

function logout() {
  authenticated.value = false
  adminKey.value = ''
  sessionStorage.removeItem('rpow_admin_key')
}

async function loadTab() {
  if (!authenticated.value) return
  loading.value = true
  try {
    if (tab.value === 'dashboard') {
      dashboard.value = await api('/dashboard')
    } else if (tab.value === 'users') {
      const data = await api('/users')
      users.value = data.users
    } else if (tab.value === 'miners') {
      const data = await api('/miners')
      miners.value = data.miners
      recentChallenges.value = data.recent_challenges
    } else if (tab.value === 'tokens') {
      const data = await api('/tokens')
      tokens.value = data.tokens
    } else if (tab.value === 'transfers') {
      const data = await api('/transfers')
      transfers.value = data.transfers
    }
  } catch (e: any) {
    console.error('加载失败:', e)
  } finally {
    loading.value = false
  }
}

async function saveSettings() {
  saving.value = true
  settingsMessage.value = ''
  try {
    await api('/difficulty', {
      method: 'POST',
      body: JSON.stringify({
        difficulty_bits: parseInt(settings.value.difficulty.toString()),
        reward: parseFloat(settings.value.reward.toString()).toFixed(9),
      }),
    })
    await api('/settings', {
      method: 'POST',
      body: JSON.stringify({ test_inbox: settings.value.testInbox }),
    })
    settingsMessage.value = '设置已保存'
    settingsType.value = 'success'
  } catch (e: any) {
    settingsMessage.value = e.message
    settingsType.value = 'error'
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  const saved = sessionStorage.getItem('rpow_admin_key')
  if (saved) {
    adminKey.value = saved
    login()
  }
})
</script>

<style scoped>
.login-box {
  max-width: 400px;
  margin: 100px auto;
  padding: 30px;
  border: 1px solid #00ff41;
  text-align: center;
}
.login-box h2 {
  color: #ffaa00;
  margin-top: 0;
}
.login-box input {
  width: 100%;
  margin-bottom: 15px;
  box-sizing: border-box;
}
.admin-nav {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
  flex-wrap: wrap;
  border-bottom: 1px solid #1a1a1a;
  padding-bottom: 10px;
}
.admin-nav button {
  background: #0a0a0a;
  color: #666;
  border: 1px solid #333;
}
.admin-nav button.active {
  color: #00ff41;
  border-color: #00ff41;
}
.admin-nav button.logout {
  margin-left: auto;
  color: #ff4444;
  border-color: #ff4444;
}
.panel {
  background: #0f0f0f;
  border: 1px solid #1a1a1a;
  padding: 20px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 15px;
}
.card {
  background: #0a0a0a;
  border: 1px solid #1a1a1a;
  padding: 15px;
  text-align: center;
}
.card .label {
  color: #666;
  font-size: 12px;
  margin-bottom: 8px;
}
.card .value {
  color: #00ff41;
  font-size: 24px;
  font-weight: bold;
}
.settings-form {
  max-width: 400px;
}
.settings-form label {
  color: #666;
  font-size: 12px;
}
.settings-form input,
.settings-form select {
  width: 100%;
  margin-bottom: 15px;
  box-sizing: border-box;
}
</style>
