import { createRouter, createWebHistory } from 'vue-router'
import Home from './views/Home.vue'
import Login from './views/Login.vue'
import Wallet from './views/Wallet.vue'
import Mine from './views/Mine.vue'
import Send from './views/Send.vue'
import Activity from './views/Activity.vue'
import Ledger from './views/Ledger.vue'
import Stats from './views/Stats.vue'

const routes = [
  { path: '/', component: Home },
  { path: '/login', component: Login },
  { path: '/wallet', component: Wallet },
  { path: '/mine', component: Mine },
  { path: '/send', component: Send },
  { path: '/activity', component: Activity },
  { path: '/ledger', component: Ledger },
  { path: '/stats', component: Stats },
]

export default createRouter({
  history: createWebHistory(),
  routes,
})
