<template>
  <div>
    <h2>登录</h2>
    <div v-if="!sessionToken">
      <p>输入邮箱接收魔法链接：</p>
      <input v-model="email" type="email" placeholder="you@example.com" @keyup.enter="sendLink" />
      <button @click="sendLink" :disabled="sending">{{ sending ? '发送中...' : '发送魔法链接' }}</button>
      <p v-if="message" :class="messageType">{{ message }}</p>
      <p v-if="testLink" class="success">测试链接: <a :href="testLink" target="_blank">{{ testLink }}</a></p>
    </div>
    <div v-else>
      <p>已登录为 <strong>{{ userEmail }}</strong></p>
      <button @click="logout">退出登录</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { auth } from '../api'

const email = ref('')
const sending = ref(false)
const message = ref('')
const messageType = ref('')
const testLink = ref('')
const sessionToken = ref('')
const userEmail = ref('')

onMounted(async () => {
  const token = localStorage.getItem('rpow_session')
  const urlToken = new URLSearchParams(window.location.search).get('session')
  if (urlToken) {
    localStorage.setItem('rpow_session', urlToken)
    sessionToken.value = urlToken
    window.history.replaceState({}, '', '/login')
  } else if (token) {
    sessionToken.value = token
  }

  if (sessionToken.value) {
    try {
      const data = await auth.verify(sessionToken.value)
      userEmail.value = data.user.email
    } catch {
      logout()
    }
  }
})

async function sendLink() {
  if (!email.value.includes('@')) {
    message.value = '邮箱格式无效'
    messageType.value = 'error'
    return
  }
  sending.value = true
  message.value = ''
  testLink.value = ''
  try {
    const data = await auth.login(email.value)
    message.value = '魔法链接已发送！请检查邮箱。'
    messageType.value = 'success'
    if (data.test_link) {
      testLink.value = data.test_link
    }
  } catch (e: any) {
    message.value = e.message
    messageType.value = 'error'
  } finally {
    sending.value = false
  }
}

function logout() {
  localStorage.removeItem('rpow_session')
  sessionToken.value = ''
  userEmail.value = ''
}
</script>
