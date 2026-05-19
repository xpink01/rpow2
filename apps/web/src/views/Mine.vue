<template>
  <div>
    <h2>挖掘 RPOW</h2>
    <div v-if="!sessionToken">
      <p class="error">请先<router-link to="/login">登录</router-link>。</p>
    </div>
    <div v-else>
      <div class="status">
        <p>状态: <strong>{{ mining ? '挖矿中...' : '空闲' }}</strong></p>
        <p>难度: <strong>{{ currentDifficulty }} bits</strong></p>
        <p>奖励: <strong>{{ currentReward }} RPOW</strong></p>
        <p>算力: <strong>{{ hashRate.toLocaleString() }} H/s</strong></p>
        <p>总哈希数: <strong>{{ totalHashes.toLocaleString() }}</strong></p>
        <p>上次铸造: <strong>{{ lastMint || '无' }}</strong></p>
      </div>
      <div class="controls">
        <button @click="startMining" :disabled="mining">开始挖矿</button>
        <button @click="stopMining" :disabled="!mining">停止</button>
      </div>
      <div v-if="minting" class="success">正在提交铸造...</div>
      <div v-if="error" class="error">{{ error }}</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { challenge, mint, stats as statsApi } from '../api'

const sessionToken = ref('')
const mining = ref(false)
const minting = ref(false)
const error = ref('')
const currentDifficulty = ref(20)
const currentReward = ref('50.000')
const hashRate = ref(0)
const totalHashes = ref(0)
const lastMint = ref('')

let hashCount = 0
let lastHashCountTime = 0
let statsInterval: any

onMounted(() => {
  sessionToken.value = localStorage.getItem('rpow_session') || ''
  loadStats()
  statsInterval = setInterval(loadStats, 30000)
})

onUnmounted(() => {
  stopMining()
  if (statsInterval) clearInterval(statsInterval)
})

async function loadStats() {
  try {
    const s = await statsApi.get()
    currentDifficulty.value = s.difficulty
    currentReward.value = s.reward
  } catch {}
}

// 十六进制字符串转字节数组

// 纯 JS SHA256（替代 crypto.subtle，支持 HTTP 环境）
function sha256(message: Uint8Array): Uint8Array {
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]
  const K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2]

  const bitLen = message.length * 8
  const padLen = Math.ceil((bitLen + 65) / 512) * 64
  const padded = new Uint8Array(padLen)
  padded.set(message)
  padded[message.length] = 0x80
  const padView = new DataView(padded.buffer)
  padView.setUint32(padLen - 4, bitLen, false)

  for (let i = 0; i < padLen; i += 64) {
    const w = new Uint32Array(64)
    for (let t = 0; t < 16; t++) w[t] = padView.getUint32(i + t * 4, false)
    for (let t = 16; t < 64; t++) {
      const s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3)
      const s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10)
      w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0
    }
    let [a, b, c, d, e, f, g, h] = H
    for (let t = 0; t < 64; t++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)
      const ch = (e & f) ^ (~e & g)
      const temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)
      const maj = (a & b) ^ (a & c) ^ (b & c)
      const temp2 = (S0 + maj) >>> 0
      h = g; g = f; f = e; e = (d + temp1) >>> 0
      d = c; c = b; b = a; a = (temp1 + temp2) >>> 0
    }
    H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0
    H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0
  }

  const hash = new Uint8Array(32)
  const hashView = new DataView(hash.buffer)
  for (let i = 0; i < 8; i++) hashView.setUint32(i * 4, H[i], false)
  return hash

  function rotr(x: number, n: number): number {
    return (x >>> n) | (x << (32 - n))
  }
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16)
  }
  return bytes
}

// 计算哈希末尾连续零比特数
function trailingZeroBits(hash: Uint8Array): number {
  let bits = 0
  for (let i = hash.length - 1; i >= 0; i--) {
    const byte = hash[i]
    if (byte === 0) {
      bits += 8
      continue
    }
    for (let b = 0; b < 8; b++) {
      if ((byte & (1 << b)) === 0) bits++
      else return bits
    }
    return bits
  }
  return bits
}

// 执行挖矿（SHA-256哈希碰撞）
async function doMine(challengeId: string, noncePrefixHex: string, difficultyBits: number) {
  const prefix = hexToBytes(noncePrefixHex)
  let nonce = 0n
  hashCount = 0
  lastHashCountTime = performance.now()

  while (mining.value) {
    // 每轮迭代10000次哈希，避免阻塞UI
    for (let i = 0; i < 10000; i++) {
      const nonceBuf = new Uint8Array(8)
      const view = new DataView(nonceBuf.buffer)
      view.setBigUint64(0, nonce, true) // 小端序

      const preimage = new Uint8Array(prefix.length + 8)
      preimage.set(prefix, 0)
      preimage.set(nonceBuf, prefix.length)

      const hashBytes = sha256(preimage)

      hashCount++
      totalHashes.value++

      if (trailingZeroBits(hashBytes) >= difficultyBits) {
        // 找到有效nonce！
        const nonceStr = nonce.toString()
        mining.value = false
        await submitMint(challengeId, nonceStr)
        return
      }

      nonce++
    }

    // 更新算力显示
    const now = performance.now()
    const elapsed = (now - lastHashCountTime) / 1000
    if (elapsed > 0) {
      hashRate.value = Math.round(hashCount / elapsed)
    }

    // 让出事件循环，避免UI卡顿
    await new Promise(r => setTimeout(r, 0))
  }
}

// 提交铸造请求
async function submitMint(challengeId: string, nonce: string) {
  minting.value = true
  error.value = ''
  try {
    const result = await mint.submit(challengeId, nonce)
    lastMint.value = `+${result.token.value} RPOW 于 ${new Date().toLocaleTimeString()}`
    minting.value = false
    // 自动开始下一轮挑战
    startMining()
  } catch (e: any) {
    error.value = e.message
    minting.value = false
    mining.value = false
  }
}

// 开始挖矿
async function startMining() {
  if (mining.value) return
  error.value = ''
  mining.value = true

  try {
    const ch = await challenge.get()
    await doMine(ch.challenge_id, ch.nonce_prefix, ch.difficulty_bits)
  } catch (e: any) {
    error.value = e.message
    mining.value = false
  }
}

// 停止挖矿
function stopMining() {
  mining.value = false
}
</script>

<style scoped>
.status {
  background: #0f0f0f;
  border: 1px solid #1a1a1a;
  padding: 15px;
  margin-bottom: 15px;
}
.status p {
  margin: 5px 0;
}
.controls {
  display: flex;
  gap: 10px;
}
</style>
