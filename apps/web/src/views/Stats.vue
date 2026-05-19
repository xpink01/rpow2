<template>
  <div>
    <h2>网络统计</h2>
    <div v-if="loading">加载中...</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <pre class="stats-box">
+======================================================================+
|                   RPOW2 - 可复用工作量证明                           |
+======================================================================+

网络在线 · {{ networkAge }}

矿工数
{{ stats.miners.toLocaleString() }}

已铸造
{{ stats.minted.toLocaleString() }}

流通量
{{ stats.circulating.toLocaleString() }}

已转账
{{ stats.transferred.toLocaleString() }}

供应进度 {{ stats.supply_progress }}
{{ stats.minted }} 已铸造
{{ stats.remaining }} 剩余

难度
{{ stats.difficulty }} bits

奖励
{{ stats.reward }} RPOW

减半次数
#{{ stats.halving }}

下次减半
还差 {{ stats.next_halving }} RPOW

下次奖励: {{ stats.next_reward }}
下次难度: {{ stats.next_difficulty }} bits

已包装 (SRPOW)
{{ stats.wrapped }}

包装率
{{ stats.wrap_rate }}

流通速度
{{ stats.velocity }}%

人均持有
{{ stats.avg_per_miner }}
      </pre>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { stats as statsApi } from '../api'

const loading = ref(true)
const error = ref('')
const stats = ref<any>({})

const networkAge = computed(() => '刚刚')

onMounted(async () => {
  try {
    stats.value = await statsApi.get()
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})
</script>

<style scoped>
.stats-box {
  background: #0f0f0f;
  border: 1px solid #1a1a1a;
  padding: 15px;
  font-size: 13px;
  line-height: 1.8;
}
</style>
