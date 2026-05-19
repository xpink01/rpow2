<template>
  <div class="terminal">
    <TerminalHeader />
    <nav class="nav">
      <router-link to="/">首页</router-link>
      <router-link to="/wallet">钱包</router-link>
      <router-link to="/mine">挖矿</router-link>
      <router-link to="/send">转账</router-link>
      <router-link to="/activity">活动</router-link>
      <router-link to="/ledger">账本</router-link>
      <router-link to="/stats">统计</router-link>
      <router-link to="/login">登录</router-link>
    </nav>
    <main class="content">
      <router-view />
    </main>
  </div>
</template>

<script setup lang="ts">
import TerminalHeader from './components/TerminalHeader.vue'
</script>

<style>
.terminal {
  min-height: 100vh;
  background: #0a0a0a;
  color: #00ff41;
  font-family: 'Courier New', 'Consolas', monospace;
  font-size: 14px;
  line-height: 1.6;
}
.nav {
  display: flex;
  gap: 20px;
  padding: 10px 20px;
  border-bottom: 1px solid #1a1a1a;
}
.nav a {
  color: #00ff41;
  text-decoration: none;
}
.nav a:hover {
  color: #fff;
  text-decoration: underline;
}
.nav a.router-link-active {
  color: #ffaa00;
}
.content {
  padding: 20px;
  max-width: 900px;
}
h1, h2, h3 {
  color: #00ff41;
  font-weight: normal;
}
button {
  background: #0a0a0a;
  color: #00ff41;
  border: 1px solid #00ff41;
  padding: 8px 16px;
  font-family: inherit;
  cursor: pointer;
}
button:hover {
  background: #00ff41;
  color: #0a0a0a;
}
button:disabled {
  border-color: #333;
  color: #333;
  cursor: not-allowed;
}
input {
  background: #0a0a0a;
  color: #00ff41;
  border: 1px solid #00ff41;
  padding: 8px;
  font-family: inherit;
  width: 300px;
}
table {
  width: 100%;
  border-collapse: collapse;
}
th, td {
  text-align: left;
  padding: 8px;
  border-bottom: 1px solid #1a1a1a;
}
.error {
  color: #ff4444;
}
.success {
  color: #00ff41;
}
</style>
