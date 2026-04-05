<template>
  <div class="tl-root">
    <div v-if="mobileOpen" class="mob-overlay" @click="mobileOpen = false"></div>
    <aside class="tl-sidebar" :class="{ 'mob-open': mobileOpen }">
      <div class="tl-logo">
        <svg width="24" height="24" viewBox="0 0 40 40" fill="none">
          <rect width="40" height="40" rx="8" fill="#d4601a"/>
          <path d="M10 30L20 10L30 30" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M14 23h12" stroke="white" stroke-width="3" stroke-linecap="round"/>
        </svg>
        <div>
          <div class="tl-brand">AutoTaller</div>
          <div class="tl-tag">Técnico</div>
        </div>
      </div>
      <div class="tl-profile">
        <div class="tl-av">{{ auth.usuario?.nombre?.charAt(0) }}</div>
        <div class="tl-info">
          <div class="tl-name">{{ auth.usuario?.nombre?.split(' ')[0] }}</div>
          <div class="tl-esp">{{ auth.usuario?.especialidad || 'General' }}</div>
        </div>
        <div class="tl-online"></div>
      </div>
      <nav class="tl-nav">
        <RouterLink to="/tecnico" class="tl-item" exact @click="mobileOpen = false">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          Mi tablero
        </RouterLink>
        <RouterLink to="/tecnico/mis-ordenes" class="tl-item" @click="mobileOpen = false">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          Mis órdenes
          <span v-if="activas > 0" class="tl-badge">{{ activas }}</span>
        </RouterLink>
        <RouterLink to="/tecnico/nueva-orden" class="tl-item" @click="mobileOpen = false">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
          Nueva orden
        </RouterLink>
        <RouterLink to="/tecnico/inventario" class="tl-item" @click="mobileOpen = false">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>
          Inventario
        </RouterLink>
        <RouterLink to="/tecnico/clientes" class="tl-item" @click="mobileOpen = false">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
          Clientes
        </RouterLink>
        <RouterLink to="/tecnico/perfil" class="tl-item" @click="mobileOpen = false">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M20 21a8 8 0 10-16 0"/></svg>
          Mi perfil
        </RouterLink>
      </nav>
      <button class="tl-out" @click="salir">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        Cerrar sesión
      </button>
    </aside>
    <div class="tl-main">
      <header class="tl-topbar">
        <button class="tl-burger" @click="mobileOpen = !mobileOpen">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
        </button>
        <div class="tl-tb-right">
          <span class="tl-clock">{{ time }}</span>
          <RouterLink to="/tecnico/nueva-orden" class="btn btn-primary btn-sm">Nueva orden</RouterLink>
        </div>
      </header>
      <main class="tl-content">
        <RouterView v-slot="{ Component }"><Transition name="pf" mode="out-in"><component :is="Component" :key="$route.path" /></Transition></RouterView>
      </main>
    </div>
  </div>
</template>
<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ordenesAPI } from '@/services/api'
const auth = useAuthStore(), router = useRouter()
const mobileOpen = ref(false), time = ref(''), activas = ref(0)
function salir() { auth.logout(); router.push('/login') }
let timer
onMounted(async () => {
  const tick = () => { time.value = new Date().toLocaleTimeString('es-SV', { hour:'2-digit', minute:'2-digit', second:'2-digit' }) }
  tick(); timer = setInterval(tick, 1000)
  try { const o = await ordenesAPI.listar({ tecnico_id: auth.usuario?.id }); activas.value = o.filter(x => !['entregado','cancelado','terminado'].includes(x.estado)).length } catch {}
})
onUnmounted(() => clearInterval(timer))
</script>
<style scoped>
.tl-root { display: flex; min-height: 100vh; }
.mob-overlay { display: none; position: fixed; inset: 0; background: rgba(0,0,0,.6); z-index: 99; }
.tl-sidebar { width: 200px; min-height: 100vh; background: var(--s1); border-right: 1px solid var(--b1); display: flex; flex-direction: column; position: fixed; left: 0; top: 0; bottom: 0; z-index: 100; }
.tl-logo { display: flex; align-items: center; gap: 9px; padding: 13px 12px 11px; border-bottom: 1px solid var(--b1); flex-shrink: 0; }
.tl-brand { font-size: .85rem; font-weight: 800; letter-spacing: -0.01em; line-height: 1; }
.tl-tag { font-size: 8px; font-weight: 700; text-transform: uppercase; letter-spacing: .2em; color: var(--or); }
.tl-profile { display: flex; align-items: center; gap: 8px; padding: 12px; border-bottom: 1px solid var(--b1); position: relative; flex-shrink: 0; }
.tl-av { width: 34px; height: 34px; border-radius: 8px; background: linear-gradient(135deg, var(--or), #b84e14); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 800; flex-shrink: 0; }
.tl-name { font-size: 12px; font-weight: 700; }
.tl-esp { font-size: 10px; color: var(--t3); margin-top: 1px; }
.tl-online { position: absolute; top: 10px; right: 10px; width: 7px; height: 7px; border-radius: 50%; background: var(--green); box-shadow: 0 0 5px var(--green); }
.tl-nav { flex: 1; padding: 10px 8px; display: flex; flex-direction: column; gap: 2px; overflow-y: auto; }
.tl-item { display: flex; align-items: center; gap: 9px; padding: 8px 9px; border-radius: 5px; color: var(--t3); font-size: 12px; font-weight: 600; text-decoration: none; transition: all .12s; position: relative; }
.tl-item:hover { background: var(--s3); color: var(--t2); }
.tl-item.router-link-active { background: var(--or-dim); color: var(--or-2); border: 1px solid var(--or-bdr); }
.tl-badge { margin-left: auto; background: var(--red); color: #fff; font-size: 9px; font-weight: 800; border-radius: 99px; padding: 1px 5px; }
.tl-out { display: flex; align-items: center; gap: 7px; margin: 0 8px 12px; padding: 8px 10px; border-radius: 5px; background: none; border: 1px solid var(--b2); cursor: pointer; color: var(--t3); font-size: 11px; font-weight: 600; transition: all .12s; }
.tl-out:hover { color: var(--red); border-color: rgba(200,75,75,.3); background: var(--red-dim); }
.tl-main { flex: 1; margin-left: 200px; min-height: 100vh; display: flex; flex-direction: column; }
.tl-topbar { height: var(--hh); background: var(--s1); border-bottom: 1px solid var(--b1); display: flex; align-items: center; justify-content: space-between; padding: 0 16px; position: sticky; top: 0; z-index: 50; flex-shrink: 0; }
.tl-burger { display: none; background: none; border: none; cursor: pointer; color: var(--t2); padding: 5px; }
.tl-tb-right { display: flex; align-items: center; gap: 12px; }
.tl-clock { font-family: var(--fm); font-size: 12px; font-weight: 500; color: var(--or-2); letter-spacing: .04em; }
.tl-content { flex: 1; }
@media (max-width: 768px) {
  .tl-burger { display: flex; }
  .mob-overlay { display: block; }
  .tl-sidebar { transform: translateX(-100%); transition: transform .22s ease; }
  .tl-sidebar.mob-open { transform: translateX(0); }
  .tl-main { margin-left: 0; }
}
.pf-enter-active, .pf-leave-active { transition: opacity .15s ease; }
.pf-enter-from, .pf-leave-to { opacity: 0; }
</style>
