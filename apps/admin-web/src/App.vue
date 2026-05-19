<template>
  <div class="admin-terminal">
    <header class="admin-header">
      <h1>🔐 RPOW2 管理后台</h1>
      <p class="subtitle">系统管理面板 - 仅限授权人员访问</p>
    </header>
    <main class="admin-content">
      <AdminPanel />
    </main>
  </div>
</template>

<script setup lang="ts">
import AdminPanel from './AdminPanel.vue'
</script>

<style>
.admin-terminal {
  min-height: 100vh;
  background: #0a0a0a;
  color: #00ff41;
  font-family: 'Courier New', 'Consolas', monospace;
  font-size: 14px;
  line-height: 1.6;
}
.admin-header {
  padding: 20px;
  border-bottom: 1px solid #1a1a1a;
  text-align: center;
}
.admin-header h1 {
  color: #ffaa00;
  margin: 0;
  font-size: 20px;
}
.subtitle {
  color: #666;
  font-size: 12px;
  margin-top: 5px;
}
.admin-content {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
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
input, select {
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
  font-size: 12px;
}
th, td {
  text-align: left;
  padding: 8px;
  border-bottom: 1px solid #1a1a1a;
}
th {
  color: #ffaa00;
}
.error {
  color: #ff4444;
}
.success {
  color: #00ff41;
}
</style>
