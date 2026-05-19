<template>
  <div>
    <h2>发送 RPOW</h2>
    <div v-if="!sessionToken">
      <p class="error">请先<router-link to="/login">登录</router-link>。</p>
    </div>
    <div v-else>
      <p>
        <label>接收方邮箱:</label><br/>
        <input v-model="toEmail" type="email" placeholder="recipient@example.com" />
      </p>
      <p>
        <label>金额:</label><br/>
        <input v-model="amount" type="number" step="0.001" placeholder="0.005" />
      </p>
      <button @click="sendRpow" :disabled="sending">{{ sending ? '发送中...' : '发送' }}</button>
      <p v-if="message" :class="messageType">{{ message }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { send as sendApi } from '../api'

const toEmail = ref('')
const amount = ref('')
const sending = ref(false)
const message = ref('')
const messageType = ref('')
const sessionToken = ref('')

onMounted(() => {
  sessionToken.value = localStorage.getItem('rpow_session') || ''
})

async function sendRpow() {
  if (!toEmail.value.includes('@') || !amount.value || parseFloat(amount.value) <= 0) {
    message.value = '输入无效'
    messageType.value = 'error'
    return
  }
  sending.value = true
  message.value = ''
  try {
    await sendApi.transfer(toEmail.value, amount.value)
    message.value = `已向 ${toEmail.value} 发送 ${amount.value} RPOW`
    messageType.value = 'success'
    toEmail.value = ''
    amount.value = ''
  } catch (e: any) {
    message.value = e.message
    messageType.value = 'error'
  } finally {
    sending.value = false
  }
}
</script>
