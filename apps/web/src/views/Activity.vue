<template>
  <div>
    <h2>活动记录</h2>
    <div v-if="!sessionToken">
      <p class="error">请先<router-link to="/login">登录</router-link>。</p>
    </div>
    <div v-else>
      <div v-if="loading">加载中...</div>
      <div v-else-if="error" class="error">{{ error }}</div>
      <div v-else>
        <table v-if="items.length">
          <thead>
            <tr><th>类型</th><th>金额</th><th>对方</th><th>时间</th></tr>
          </thead>
          <tbody>
            <tr v-for="item in items" :key="item.id">
              <td>{{ item.type }}</td>
              <td>{{ item.amount }}</td>
              <td>{{ item.counterparty || '-' }}</td>
              <td>{{ formatDate(item.created_at) }}</td>
            </tr>
          </tbody>
        </table>
        <p v-else>暂无活动记录。</p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { wallet, ledger } from '../api'

const loading = ref(true)
const error = ref('')
const items = ref<any[]>([])
const sessionToken = ref('')

function formatDate(d: string) {
  return new Date(d).toLocaleString()
}

onMounted(async () => {
  sessionToken.value = localStorage.getItem('rpow_session') || ''
  if (!sessionToken.value) {
    loading.value = false
    return
  }
  try {
    // 获取用户的Token（铸造事件）和转账记录
    const w = await wallet.get()
    const mintItems = w.tokens.map((t: any) => ({
      id: t.id,
      type: '铸造',
      amount: t.value,
      counterparty: null,
      created_at: t.minted_at,
    }))

    const l = await ledger.get(200, 0)
    const transferItems = l.entries
      .filter((e: any) => e.from_email === w.email || e.to_email === w.email)
      .map((e: any) => ({
        id: e.id,
        type: e.from_email === w.email ? '发送' : '接收',
        amount: e.amount,
        counterparty: e.from_email === w.email ? e.to_email : e.from_email,
        created_at: e.created_at,
      }))

    items.value = [...mintItems, ...transferItems].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})
</script>
