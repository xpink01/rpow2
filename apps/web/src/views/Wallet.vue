<template>
  <div>
    <h2>钱包</h2>
    <div v-if="loading">加载中...</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <p>邮箱: <strong>{{ data.email }}</strong></p>
      <p>余额: <strong>{{ data.balance }} RPOW</strong></p>
      <h3>Token列表</h3>
      <table v-if="data.tokens.length">
        <thead>
          <tr><th>ID</th><th>面值</th><th>铸造时间</th></tr>
        </thead>
        <tbody>
          <tr v-for="t in data.tokens" :key="t.id">
            <td>{{ t.id.slice(0, 8) }}...</td>
            <td>{{ t.value }}</td>
            <td>{{ formatDate(t.minted_at) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else>暂无Token。<router-link to="/mine">开始挖矿</router-link></p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { wallet } from '../api'

const loading = ref(true)
const error = ref('')
const data = ref<any>({ email: '', balance: '0', tokens: [] })

function formatDate(d: string) {
  return new Date(d).toLocaleString()
}

onMounted(async () => {
  try {
    data.value = await wallet.get()
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})
</script>
