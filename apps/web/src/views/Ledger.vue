<template>
  <div>
    <h2>公开账本</h2>
    <div v-if="loading">加载中...</div>
    <div v-else-if="error" class="error">{{ error }}</div>
    <div v-else>
      <table v-if="entries.length">
        <thead>
          <tr><th>发送方</th><th>接收方</th><th>金额</th><th>时间</th></tr>
        </thead>
        <tbody>
          <tr v-for="e in entries" :key="e.id">
            <td>{{ e.from_email }}</td>
            <td>{{ e.to_email }}</td>
            <td>{{ e.amount }}</td>
            <td>{{ formatDate(e.created_at) }}</td>
          </tr>
        </tbody>
      </table>
      <p v-else>暂无转账记录。</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { ledger } from '../api'

const loading = ref(true)
const error = ref('')
const entries = ref<any[]>([])

function formatDate(d: string) {
  return new Date(d).toLocaleString()
}

onMounted(async () => {
  try {
    const data = await ledger.get(100, 0)
    entries.value = data.entries
  } catch (e: any) {
    error.value = e.message
  } finally {
    loading.value = false
  }
})
</script>
